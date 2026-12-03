/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

// 배포마다 바뀌는 빌드 id. Vercel이면 커밋 SHA, 아니면 빌드 시각
const BUILD_ID = process.env.VERCEL_GIT_COMMIT_SHA || Date.now().toString(36)

// dist/version.json 에 빌드 id를 써 둔다. 켜져 있는 앱이 이 파일을 다시 받아 새 배포인지 확인한다 (useAppUpdate)
function versionFile(): Plugin {
  return {
    name: 'bbus-version-file',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ buildId: BUILD_ID }) })
    },
  }
}

// 로그인 화면에서 가장 큰 그림(LCP)인 사진은 원래 JS를 받아 화면을 그린 뒤에야 받기 시작한다.
// HTML을 읽는 즉시 미리 받아 둔다. 로그인 화면이 뜰 때(로그인 전 · / 또는 /login)만 받아 다른 화면에서는 낭비하지 않는다.
// srcset · sizes는 LoginPage의 사진과 같아야 브라우저가 같은 파일로 보고 한 번만 받는다
const LOGIN_PHOTO_WIDTHS = { 'login-photo-302.webp': 302, 'login-photo-604.webp': 604, 'login-photo.webp': 906 }
const LOGIN_PHOTO_SIZES = '(max-width: 362px) calc(100vw - 60px), 302px'
const AUTH_STORAGE_KEY = 'bbus.auth' // src/api/auth.ts TOKEN_KEY

function loginPhotoPreload(): Plugin {
  return {
    name: 'bbus-login-photo-preload',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle }) {
        if (!bundle) return
        const candidates: string[] = []
        for (const [name, width] of Object.entries(LOGIN_PHOTO_WIDTHS)) {
          const asset = Object.values(bundle).find((output) => output.type === 'asset' && output.names.includes(name))
          // 사진이 없는 빌드(Storybook 등)에서는 넣지 않는다
          if (!asset) return
          candidates.push(`/${asset.fileName} ${width}w`)
        }
        const script = `(function(){var u=location.pathname,p=u==='/'||u==='/login'||u==='/login/',t=null;try{t=localStorage.getItem(${JSON.stringify(AUTH_STORAGE_KEY)})}catch(e){}if(!p||t)return;var l=document.createElement('link');l.rel='preload';l.as='image';l.setAttribute('imagesrcset',${JSON.stringify(candidates.join(', '))});l.setAttribute('imagesizes',${JSON.stringify(LOGIN_PHOTO_SIZES)});l.setAttribute('fetchpriority','high');document.head.appendChild(l)})()`
        // 스타일시트 뒤에 두면 CSS를 다 받을 때까지 실행이 미뤄지므로 <title> 바로 뒤(스타일시트 앞)에 넣는다
        return html.replace('</title>', `</title>\n    <script>${script}</script>`)
      },
    },
  }
}

// 앱은 시작하자마자 서버 확인(GET /health)을 마쳐야 화면을 그린다. 서버와의 연결(TLS)을 HTML을 읽는 동안 미리 맺어 둔다
function apiPreconnect(apiBaseUrl: string | undefined): Plugin {
  return {
    name: 'bbus-api-preconnect',
    apply: 'build',
    transformIndexHtml(html) {
      if (!apiBaseUrl) return
      return html.replace('</title>', `</title>\n    <link rel="preconnect" href="${new URL(apiBaseUrl).origin}" crossorigin />`)
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // 로컬에서 실서버에 붙을 때만 쓴다. 백엔드 CORS가 localhost를 허용하지 않아서
  // 개발 서버가 /api 요청을 대신 보내면서 Origin · Cookie 헤더를 떼어 낸다 (.env.example 참고)
  const env = loadEnv(mode, process.cwd(), '')
  const proxyTarget = env.API_PROXY_TARGET

  return {
    plugins: [react(), versionFile(), loginPhotoPreload(), apiPreconnect(env.VITE_API_BASE_URL)],
    define: { __BUILD_ID__: JSON.stringify(BUILD_ID) },
    // 외부 서비스(카카오 등)에 웹 도메인으로 localhost:5173을 등록해 두었다.
    // 포트가 사용 중이면 다른 포트로 넘어가지 않고 실패하게 해서 도메인 불일치를 막는다
    server: {
      port: 5173,
      strictPort: true,
      proxy: proxyTarget
        ? {
            '/api': {
              target: proxyTarget,
              changeOrigin: true,
              configure: (proxy) => {
                // localhost 에 쌓인 다른 개발용 쿠키까지 넘기면 nginx가 헤더가 너무 크다며 거절한다 (백엔드는 쿠키를 쓰지 않는다)
                proxy.on('proxyReq', (request) => {
                  request.removeHeader('origin')
                  request.removeHeader('cookie')
                })
              },
            },
          }
        : undefined,
    },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              // 모든 화면이 쓰는 React · 라우터는 따로 묶는다. 앱 코드만 바뀐 배포에서는 이 파일을 브라우저 캐시에서 그대로 쓴다
              { name: 'react-vendor', test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/ },
            ],
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    test: {
      environment: 'jsdom',
      setupFiles: './src/test/setup.ts',
      include: ['src/**/*.test.{ts,tsx}'],
      // .env.local 에 서버 주소가 있어도 테스트는 언제나 목 데이터로 돈다
      env: { VITE_API_BASE_URL: '' },
    },
    css: {
      preprocessorOptions: {
        scss: {
          // 모든 scss 파일에서 color(), gradient(), typo() 등을 import 없이 사용
          additionalData: `@use "@/styles/abstracts" as *;\n`,
        },
      },
    },
  }
})

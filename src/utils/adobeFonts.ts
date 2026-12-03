// Adobe Fonts 킷 (210 Mamablock — 홈의 D+일수). 동적 서브셋 킷이라 스크립트로만 붙일 수 있다.
// 킷 스크립트(약 135KB)와 글꼴(약 210KB)을 받고 처리하는 일이 무거워서, 글꼴을 쓰지 않는 로그인 화면에서는 받지 않는다.
// 이 글꼴을 쓰는 화면이 열릴 때 부른다. 여러 번 불러도 한 번만 붙인다
const KIT_ID = 'upw8sqh'
const KIT_SRC = `https://use.typekit.net/${KIT_ID}.js`
// 킷이 이 시간 안에 오지 않으면 기본 글꼴로 둔다 (Adobe 기본 임베드 코드와 같은 값)
const SCRIPT_TIMEOUT = 3000

interface TypekitGlobal {
  load: (config: { kitId: string; scriptTimeout: number; async: boolean }) => void
}

export function loadAdobeFonts(doc: Document = document) {
  // Storybook은 preview-head.html에서 이미 붙인다
  if (doc.querySelector(`script[src="${KIT_SRC}"]`)) return

  const config = { kitId: KIT_ID, scriptTimeout: SCRIPT_TIMEOUT, async: true }
  const root = doc.documentElement
  root.classList.add('wf-loading')
  const timeout = setTimeout(() => {
    root.classList.remove('wf-loading')
    root.classList.add('wf-inactive')
  }, SCRIPT_TIMEOUT)

  const script = doc.createElement('script')
  script.src = KIT_SRC
  script.async = true
  script.onload = () => {
    clearTimeout(timeout)
    try {
      ;(window as unknown as { Typekit: TypekitGlobal }).Typekit.load(config)
    } catch {
      // 글꼴을 못 붙여도 기본 글꼴로 그대로 보인다
    }
  }
  doc.head.appendChild(script)
}

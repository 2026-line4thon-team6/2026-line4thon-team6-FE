import kakaoIcon from '@/assets/icons/kakao.svg'
import logoText from '@/assets/images/onboarding/logo-text.webp'
import loginPhoto from '@/assets/images/onboarding/login-photo.webp'
import loginPhoto302 from '@/assets/images/onboarding/login-photo-302.webp'
import loginPhoto604 from '@/assets/images/onboarding/login-photo-604.webp'
import styles from './LoginPage.module.scss'

// 사진은 화면 폭에서 좌우 여백(30px씩)을 뺀 만큼, 최대 302px로 그린다. 화면 밀도에 맞는 크기만 받는다.
// index.html이 이 사진을 미리 받을 때(vite.config.ts loginPhotoPreload)와 srcset · sizes가 같아야 한 번만 받는다
const PHOTO_SRCSET = `${loginPhoto302} 302w, ${loginPhoto604} 604w, ${loginPhoto} 906w`
const PHOTO_SIZES = '(max-width: 362px) calc(100vw - 60px), 302px'

interface LoginPageProps {
  status: 'idle' | 'loading'
  error: string | null
  // 탈퇴를 마치고 돌아왔을 때 등 알림 (오류가 아님)
  notice?: string | null
  onKakaoLogin: () => void
}

// L1 로그인 메인. 앱 로그인은 카카오만 제공한다 (API 확정 정책 D09 · Figma의 Google 버튼은 넣지 않음)
function LoginPage({ status, error, notice = null, onKakaoLogin }: LoginPageProps) {
  const loading = status === 'loading'

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <div className={styles.intro}>
          <h1 className={styles.logo}>
            {/* 스플래시의 ‘붕붕어스’ 글자가 이 자리로 이어진다 (Splash) */}
            <img src={logoText} alt="붕붕어스" width={128} height={31} data-splash-logo />
          </h1>
          <p className={styles.description}>
            둘만의 드라이브를 더욱
            <br />
            특별하게 만드는 공간
          </p>
          {/* 로그인 화면에서 가장 큰 그림(LCP)이라 먼저 받는다 */}
          <img
            className={styles.photo}
            src={loginPhoto}
            srcSet={PHOTO_SRCSET}
            sizes={PHOTO_SIZES}
            alt=""
            width={302}
            height={252}
            fetchPriority="high"
          />
        </div>

        <div className={styles.actions}>
          <button type="button" className={styles.kakao} disabled={loading} onClick={onKakaoLogin}>
            <img className={styles.kakaoIcon} src={kakaoIcon} alt="" />
            {loading ? '로그인 중' : '카카오로 3초 만에 시작하기'}
          </button>
          {notice && !error && (
            <p className={styles.notice} role="status">
              {notice}
            </p>
          )}
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
        </div>
      </div>
    </main>
  )
}

export default LoginPage

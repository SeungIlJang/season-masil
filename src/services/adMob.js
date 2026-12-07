import { Capacitor } from '@capacitor/core'
import {
  AdMob,
  AdmobConsentStatus,
  BannerAdPluginEvents,
  BannerAdPosition,
  BannerAdSize,
  InterstitialAdPluginEvents,
  MaxAdContentRating,
} from '@capacitor-community/admob'

const TEST_BANNER_ID = 'ca-app-pub-3940256099942544/6300978111'
const PRODUCTION_BANNER_ID = 'ca-app-pub-9017259597860535/8999977836'

const configuredBannerId = import.meta.env.VITE_ADMOB_BANNER_ID?.trim()
const liveAdsEnabled = import.meta.env.PROD && import.meta.env.VITE_ADMOB_TEST_MODE !== 'true'

const bannerId = liveAdsEnabled ? configuredBannerId || PRODUCTION_BANNER_ID : TEST_BANNER_ID

// 전면 광고: 상세 브라우저를 닫고 목록으로 돌아온 직후에만, 드물게 띄운다.
// 운영 단위 ID 를 비우면 실광고 빌드에서는 전면 광고가 아예 동작하지 않는다.
const TEST_INTERSTITIAL_ID = 'ca-app-pub-3940256099942544/1033173712'
const PRODUCTION_INTERSTITIAL_ID = 'ca-app-pub-9017259597860535/3051491431'
const configuredInterstitialId = import.meta.env.VITE_ADMOB_INTERSTITIAL_ID?.trim()
const interstitialId = liveAdsEnabled
  ? configuredInterstitialId || PRODUCTION_INTERSTITIAL_ID
  : TEST_INTERSTITIAL_ID
const DETAIL_RETURNS_PER_INTERSTITIAL = 3
const INTERSTITIAL_COOLDOWN_MS = 10 * 60 * 1000
// 불러온 전면 광고는 1시간 뒤 만료된다. 여유를 두고 50분까지만 쓴다.
const INTERSTITIAL_MAX_AGE_MS = 50 * 60 * 1000
const LAST_INTERSTITIAL_KEY = 'season-masil-last-interstitial-at'
const LAUNCH_COUNT_KEY = 'season-masil-launch-count'

// 테스트 기기: 여기에 등록된 기기는 실광고 빌드에서도 테스트 광고만 받으므로
// 실수로 탭해도 무효 트래픽이 되지 않는다. 기기 ID 는 Logcat 의
// `Use RequestConfiguration.Builder().setTestDeviceIds(Arrays.asList("...")) to get test ads` 줄에서 확인한다.
const TEST_DEVICE_IDS = []
const testDeviceIds = [
  ...TEST_DEVICE_IDS,
  ...(import.meta.env.VITE_ADMOB_TEST_DEVICE_IDS || '').split(','),
].map((id) => id.trim()).filter(Boolean)
// 광고 재개 (2026-12-04). 2026-11-03 ~ 12-04 동안 AdMob 계정이 무효 트래픽으로 정지돼
// 광고 요청 자체를 끊어 뒀다. 12-04 에 AdSense 폴리시 센터가 "No current issues" 로 바뀌고
// AdMob 콘솔도 리다이렉트 없이 열리는 것을 확인한 뒤 되살렸다(UMP 동의 메시지 1건 활성 확인).
// ⚠️ 추가 위반이면 영구 정지다. 실광고 빌드에서 광고를 절대 탭하지 말 것 — 테스터에게도 같은 안내가 필요하다.
// 개발자·테스터 기기는 위 TEST_DEVICE_IDS 에 등록해 둔다(등록돼도 탭하지 않는 것이 원칙).
// 이 앱은 프로덕션 전용이라 실 ID 를 쓴다. 테스트 트랙 앱은 광고를 아예 띄우지 않는 것이 규칙이다.
const ADS_ENABLED = true
const isAndroidApp = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'

let initialized = false

// 제스처 바(홈 인디케이터) 높이. viewport-fit=cover 가 있어야 값이 잡힌다.
const readBottomInset = () => {
  const probe = document.createElement('div')
  probe.style.cssText =
    'position:fixed;left:0;bottom:0;width:0;height:env(safe-area-inset-bottom,0px);' +
    'visibility:hidden;pointer-events:none'
  document.body.appendChild(probe)
  const inset = Math.round(probe.getBoundingClientRect().height)
  probe.remove()
  return inset
}

let bottomInset = 0

const setBannerSpace = (height = 0) => {
  const total = height > 0 ? height + bottomInset : 0
  document.documentElement.style.setProperty('--admob-banner-height', `${Math.max(0, total)}px`)
  document.body.classList.toggle('admob-banner-visible', total > 0)
}

// 배너는 "광고 요청 가능 + 콘텐츠 표시됨 + 키보드 닫힘" 일 때만 보인다.
// - 로딩 화면처럼 콘텐츠가 없는 화면 위의 광고는 AdMob 정책 위반이다.
// - 키보드 바로 위에 붙은 배너는 입력 중 오탭(무효 트래픽)을 만든다.
let adsReady = false
let contentReady = false
let keyboardOpen = false
let bannerCreated = false
let bannerHidden = false
let bannerHeight = 0
let bannerQueue = Promise.resolve()

const applyBannerState = async () => {
  const wanted = adsReady && contentReady && !keyboardOpen

  if (wanted && !bannerCreated) {
    bannerCreated = true
    try {
      await AdMob.showBanner({
        adId: bannerId,
        adSize: BannerAdSize.ADAPTIVE_BANNER,
        position: BannerAdPosition.BOTTOM_CENTER,
        margin: bottomInset,
        isTesting: !liveAdsEnabled,
      })
    } catch {
      bannerCreated = false
      setBannerSpace()
    }
  } else if (wanted && bannerHidden) {
    bannerHidden = false
    await AdMob.resumeBanner().catch(() => {})
    setBannerSpace(bannerHeight)
  } else if (!wanted && bannerCreated && !bannerHidden) {
    bannerHidden = true
    setBannerSpace()
    await AdMob.hideBanner().catch(() => {})
  }
}

// 상태 변화가 겹쳐도 네이티브 호출 순서가 뒤섞이지 않게 직렬화한다.
const syncBanner = () => {
  bannerQueue = bannerQueue.then(applyBannerState)
  return bannerQueue
}

const isTextEntry = (element) =>
  element instanceof HTMLTextAreaElement
  || (element instanceof HTMLInputElement
    && !['button', 'checkbox', 'radio', 'range', 'submit', 'reset', 'file', 'color'].includes(element.type))

const KEYBOARD_MIN_HEIGHT = 150

const watchKeyboard = () => {
  const viewport = window.visualViewport
  const currentHeight = () => viewport?.height ?? window.innerHeight
  let baseWidth = window.innerWidth
  let baseHeight = currentHeight()

  const setKeyboardOpen = (open) => {
    if (keyboardOpen === open) return
    keyboardOpen = open
    void syncBanner()
  }

  const onResize = () => {
    const height = currentHeight()
    // 화면 회전 등으로 폭이 바뀌면 기준 높이를 다시 잡는다.
    if (window.innerWidth !== baseWidth) {
      baseWidth = window.innerWidth
      baseHeight = height
    } else {
      baseHeight = Math.max(baseHeight, height)
    }
    setKeyboardOpen(baseHeight - height > KEYBOARD_MIN_HEIGHT)
  }

  viewport?.addEventListener('resize', onResize)
  window.addEventListener('resize', onResize)
  // 키보드가 올라오기 전에 먼저 숨긴다. 뒤로가기로 키보드만 닫은 경우는 resize 가 되살린다.
  document.addEventListener('focusin', ({ target }) => {
    if (isTextEntry(target)) setKeyboardOpen(true)
  })
  document.addEventListener('focusout', ({ target }) => {
    if (isTextEntry(target)) setKeyboardOpen(false)
  })
}

// 실제 콘텐츠(목록)가 화면에 나온 뒤 호출한다.
export const markAdContentReady = () => {
  contentReady = true
  return syncBanner()
}

export const initializeAds = async () => {
  if (!ADS_ENABLED) return false
  if (!isAndroidApp || initialized) return false

  bottomInset = readBottomInset()

  try {
    await AdMob.initialize({
      // 플러그인은 initializeForTesting 이 true 일 때만 testingDevices 를 적용한다.
      // 이 값은 기기 등록 여부만 정하며, 등록되지 않은 기기의 실광고에는 영향이 없다.
      initializeForTesting: !liveAdsEnabled || testDeviceIds.length > 0,
      testingDevices: testDeviceIds,
      maxAdContentRating: MaxAdContentRating.General,
    })

    let consentInfo = await AdMob.requestConsentInfo()
    if (consentInfo.isConsentFormAvailable && consentInfo.status === AdmobConsentStatus.REQUIRED) {
      consentInfo = await AdMob.showConsentForm()
    }

    initialized = true
    const privacyOptionsRequired = consentInfo.privacyOptionsRequirementStatus === 'REQUIRED'
    if (!consentInfo.canRequestAds) return privacyOptionsRequired

    await AdMob.addListener(BannerAdPluginEvents.SizeChanged, ({ height }) => {
      // 숨기는 동안 오는 0 높이 이벤트로 저장해 둔 높이를 덮어쓰지 않는다.
      if (bannerHidden) return
      bannerHeight = height
      setBannerSpace(height)
    })
    await AdMob.addListener(BannerAdPluginEvents.FailedToLoad, () => {
      bannerHeight = 0
      setBannerSpace()
    })

    await AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => { interstitialShowing = false })
    await AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, () => { interstitialShowing = false })

    watchKeyboard()
    adsReady = true
    void syncBanner()

    return privacyOptionsRequired
  } catch {
    setBannerSpace()
    return false
  }
}

const readStoredNumber = (key) => Number(localStorage.getItem(key)) || 0

// 설치 후 첫 실행에서는 전면 광고를 띄우지 않는다.
const launchCount = readStoredNumber(LAUNCH_COUNT_KEY) + 1
if (isAndroidApp) localStorage.setItem(LAUNCH_COUNT_KEY, String(launchCount))
const isFirstLaunch = launchCount <= 1

let detailReturnCount = 0
let interstitialLoadedAt = 0
let interstitialLoading = false
let interstitialShowing = false

const interstitialIsFresh = () =>
  interstitialLoadedAt > 0 && Date.now() - interstitialLoadedAt < INTERSTITIAL_MAX_AGE_MS

// 실패해도 바로 다시 요청하지 않는다. 다음 복귀 때 한 번 더 시도할 뿐이다.
const loadInterstitial = async () => {
  if (interstitialLoading || interstitialIsFresh()) return
  interstitialLoading = true
  try {
    await AdMob.prepareInterstitial({ adId: interstitialId, isTesting: !liveAdsEnabled })
    interstitialLoadedAt = Date.now()
  } catch {
    interstitialLoadedAt = 0
  } finally {
    interstitialLoading = false
  }
}

// 오클릭 방지 게이트: 손가락이 모두 떨어지고 800ms 조용할 때만 전면 광고를 띄운다.
// 탭 직후에 바로 띄우면 이어지는 탭이 광고에 꽂혀 무효 트래픽이 된다.
const TOUCH_QUIET_MS = 800
// 이 시간 안에 조용해지지 않으면 그 기회는 버린다. 한참 뒤에 불쑥 띄우지 않기 위해서다.
const TOUCH_QUIET_MAX_WAIT_MS = 4000

let activeTouches = 0
let lastActivityAt = 0
let interstitialQueued = false

if (isAndroidApp) {
  const onTouch = (event) => {
    activeTouches = event.touches.length
    lastActivityAt = Date.now()
  }
  const onActivity = () => { lastActivityAt = Date.now() }
  const options = { capture: true, passive: true }
  for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) {
    window.addEventListener(type, onTouch, options)
  }
  window.addEventListener('keydown', onActivity, options)
  // 앱으로 막 돌아온 순간도 입력으로 본다. 화면 전환 직후의 탭이 광고에 꽂히지 않게 한다.
  document.addEventListener('visibilitychange', () => {
    activeTouches = 0
    onActivity()
  })
}

// 손가락이 모두 떨어지고 800ms 조용해지면 true. 제한 시간 안에 조용해지지 않으면 false.
const waitForTouchQuiet = async () => {
  const deadline = Date.now() + TOUCH_QUIET_MAX_WAIT_MS
  for (;;) {
    const now = Date.now()
    const remaining = activeTouches > 0 ? Infinity : Math.max(0, lastActivityAt + TOUCH_QUIET_MS - now)
    if (remaining === 0) return true
    if (now >= deadline) return false
    await new Promise((resolve) => setTimeout(resolve, Math.min(remaining, 100, deadline - now) || 1))
  }
}

// 상세 브라우저가 닫혀 목록으로 돌아왔을 때 호출한다.
// 복귀 3회마다 1번, 마지막 노출 후 10분이 지났을 때만 띄운다.
export const showInterstitialOnDetailReturn = async () => {
  if (!interstitialId || !adsReady || !contentReady || isFirstLaunch || interstitialShowing) return
  if (interstitialQueued) return

  detailReturnCount += 1
  const cooldownComplete = Date.now() - readStoredNumber(LAST_INTERSTITIAL_KEY) >= INTERSTITIAL_COOLDOWN_MS
  if (!cooldownComplete) return

  // 보여 줄 차례 직전 복귀에서 미리 불러 둔다. 안 쓸 광고를 요청하지 않기 위해서다.
  if (detailReturnCount < DETAIL_RETURNS_PER_INTERSTITIAL || !interstitialIsFresh()) {
    if (detailReturnCount >= DETAIL_RETURNS_PER_INTERSTITIAL - 1) void loadInterstitial()
    return
  }

  // 브라우저 닫기 버튼은 웹뷰 밖에서 눌리므로, 돌아온 이 순간을 마지막 입력으로 잡는다.
  // 게이트를 통과하지 못하면 횟수를 지우지 않아 다음 복귀 때 다시 시도한다.
  interstitialQueued = true
  lastActivityAt = Date.now()
  const quiet = await waitForTouchQuiet()
  interstitialQueued = false
  if (!quiet || document.hidden || interstitialShowing || !interstitialIsFresh()) return

  detailReturnCount = 0
  interstitialLoadedAt = 0
  interstitialShowing = true
  localStorage.setItem(LAST_INTERSTITIAL_KEY, String(Date.now()))
  try {
    await AdMob.showInterstitial()
  } catch {
    interstitialShowing = false
  }
}

export const showAdPrivacyOptions = async () => {
  if (!isAndroidApp || !initialized) return
  await AdMob.showPrivacyOptionsForm()
}

export const adsAreInTestMode = !liveAdsEnabled

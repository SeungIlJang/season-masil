import { Browser } from '@capacitor/browser'
import { Capacitor } from '@capacitor/core'
import { showInterstitialOnDetailReturn } from './adMob'

// 상세 브라우저를 닫고 목록으로 돌아온 순간이 전면 광고의 유일한 노출 시점이다.
if (Capacitor.isNativePlatform()) {
  void Browser.addListener('browserFinished', () => {
    void showInterstitialOnDetailReturn()
  })
}

export const openEventDetail = async (url) => {
  if (!url) return

  if (Capacitor.isNativePlatform()) {
    await Browser.open({ url })
    return
  }

  window.open(url, '_blank', 'noopener,noreferrer')
}

# iOS App Store release — 2026-10-29

## Isolated candidate

- Branch: `release/ios-appstore-20261029`, based on `608f3b8`.
- App Store name: 모두의 시즌마실; app ID `6828312504`.
- Bundle ID `com.seasonmasil.app`; team `QNURT5NDS4`; intended version 1.0 (1).
- Xcode 26.3; Capacitor iOS 8.5.1 / SPM; project `ios/App/App.xcodeproj`, scheme `App`.
- No Android, production worker, or OTA deployment is part of this release branch.

## Build and signing

Use `npm run build:native`, then `npx cap sync ios`. Do not use `npm run build`: it also generates Android OTA artifacts.
The ignored `.env.production.local` sets the existing public API endpoint only. Do not copy API credentials into web build variables.
Use `DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer` for native commands.
All provisioning/archive/export/upload commands must run through `scripts/ios-store-preflight.py -- <command>` while the owner console is unlocked. Never reset Xcode accounts/keychain or bypass the guard.
At 19:18 the guard detected a locked Mac; no signed archive, IPA or App Store upload exists.

## iOS-only behavior

- Browser, Geolocation, NativeGeocoder and (since 2026-12-06) AdMob are included. No Android updater binary; updater entry point is Android-only.
- AdMob iOS (added 2026-12-06): app ID `ca-app-pub-9017259597860535~7611282034` in Info.plist `GADApplicationIdentifier`; banner unit `ca-app-pub-9017259597860535/6298200364` (`season_masil_ios_banner`) in `src/services/adMob.js`. The AdMob app is not yet linked to the App Store listing. The iOS app was added to the shared GDPR message in AdMob Privacy & messaging (now 18 apps, policy URL = the iOS privacy page). iPhone 17 simulator build with `VITE_ADMOB_TEST_MODE=true`: consent info returned NOT_REQUIRED / canRequestAds true and the Google test banner rendered at the bottom above the home indicator. Live ad unit and physical device are NOT verified. The public iOS privacy page still states the iOS app has no ad SDK and must be updated. The App Store privacy answers below (no tracking, location only) predate AdMob and must be revised before submission.
- Apple reverse-geocoding selects a local administrative-area filter; denial/errors retain manual filters. Automatic region selection still needs a successful end-to-end verification.
- Local favorites remain on-device. No account or public submissions in this iOS candidate.
- Safe-area padding, readable inputs, release branding, native browser policy/source links.
- Browser is pinned to official 8.0.5; this upgrade alone did NOT fix the browser-return acceptance failure.
- SceneDelegate preserves a Main storyboard window when present instead of constructing a second bridge. This did NOT resolve the observed browser-return failure; do not attribute a verified fix to it.
- Unmodified nativegeocoder source URL and full MPL 2.0 license are bundled in ThirdPartyNotices.txt.

## Store configuration already saved

- Description, keywords, support URL, review contact and notes entered; re-entry readback remains required for all version fields.
- Lifestyle / Travel, subtitle and third-party content rights entered; 9+ age rating accounts for public yoga/meditation content.
- Privacy published: precise location, app functionality, not identity-linked, no tracking. Re-entry verified at 16:36.
- Free price, Korea-only availability saved; Korea-only detail readback verified. Mac/Vision distribution disabled; reopen to verify checkbox persistence.
- iPhone screenshot count 1 verified. iPad screenshot is NOT uploaded. A new 2064×2752, no-alpha release home capture without the beta label was visually checked and retained at `release/season-masil-ios-appstore-20261029/screenshots/ipad/season-home.png`; its checksum/provenance is in `ipad-release-proof.json`.
- At 19:20 the existing ASC tab had redirected to login. Owner re-login is required before further store mutations/readback.
- No binary selected, no Add for Review validation, no final review submission.

Public policy/support pages were added without changing existing app policies, in privacy repository commit `598403d0ccf540c7db4a4e63b6116b5a4498a6be`:

- https://seungiljang.github.io/privacy/season-masil.html
- https://seungiljang.github.io/privacy/season-masil-support.html

Both canonical URLs returned HTTP 200 after successful Pages deployment.

## QA evidence and remaining gates

Use shared scheme `SeasonStoreQA`; only simulator builds may use `CODE_SIGNING_ALLOWED=NO`.
Evidence lives in ignored `release/season-masil-ios-appstore-20261029/` and `/tmp/season-ios-*.xcresult`.

- iPhone filter/search/scroll screenshot test passed in `season-ios-screens-iphone-oct29.xcresult`.
- iPad filter/search screenshot test passed in `season-ios-screens-ipad-oct29.xcresult` (old beta-labelled screenshot, replace).
- Latest full run `season-ios-final-acceptance-oct29.xcresult`: 1 of 2 tests passed; saved-count process persistence and browser opening observed, but official page Done did not return to saved results. Do not report the suite as passed.
- Earlier failed fixtures and browser close attempts are retained, not silently overwritten.
- `season-ios-single-window-oct29.xcresult`: 1 test failed, browser still visible. Latest iPad release filter/search/capture `season-ios-ipad-release-oct29.xcresult`: 1 test passed, 0 failures. Fresh iPhone simulator restart + standard native Done tap (explicit dismissal assertion) in `season-ios-browser-fresh-oct29.xcresult`: 1 test failed because native Done remained visible. Not a passed return gate; retain this result and validate again only after a concrete fix or environment change such as owner unlocking. Native presentation log is retained as `season-browser-native-log-oct29.txt`.
- Pending: browser return, automatic region selection, current iPad capture, metadata re-entry, guarded distribution archive/export/verification/upload, Apple processing, build selection and server-side readiness validation.
- Owner cannot currently inspect the physical phone. Preserve that unverified status; do not infer a physical-device pass from simulator evidence.

The separate public-toilet app remains paused at 1.0 (2), ready-for-review draft, awaiting owner physical iPhone permission/visual check. Do not submit that app as part of this work.


## 2026-10-30 resumption

- Owner confirmed Mac unlock and App Store Connect login. Guard readback: unlocked current console user, account stores agree (1/1).
- Existing season tab was stale at login; retained it and opened a fresh release-owned tab. Actual authenticated version UI loaded successfully. No account reset or browser restart.
- Version re-entry confirmed contact fields present, review notes 221 characters, support URL 63 characters, login not required, automatic post-approval release remains selected.
- App info re-entry: exact name/subtitle, LIFESTYLE/TRAVEL, third-party rights and global 9+ preserved (Korea displays its local all-ages classification).
- Pricing re-entry: Korea KRW 0.00. Mac and Vision Pro checkboxes both off. Availability detail: 1 region, Korea available after release.
- Latest real iPad release screenshot uploaded to required 13-inch slot, scaling acknowledged; count 1 read back. Original file/proof retained privately.
- Unlocked-environment iOS 18 browser-return check: `/tmp/season-ios-unlocked-oct30.xcresult`, 1 test executed / 1 failed, native Done remained visible. Comparison on iOS 26 opened the official page, but the first test failed because the browser now labels its close control `닫기` (X) instead of `완료`; hierarchy and screenshot verified. Test selector updated to include the observed new Close labels; rerun `/tmp/season-ios-runtime26-close-oct30.xcresult` failed (native close stayed present). No distribution archive/upload or review submission yet.

The iOS 26 label-corrected run `season-ios-runtime26-close-oct30.xcresult` still failed its dismissal assertion. A final automation diagnostic addresses the observed native Safari view-service process directly (`season-ios-browser-service-oct30.xcresult`). Do not describe any of these failed runs as acceptance passed. Distribution export/upload may prepare a TestFlight-reviewable candidate, but final Submit for Review remains blocked on functional verification; simulator failure is not silently waived.

Native Safari-service direct-target diagnostic also failed (1 executed, 1 failure); removed that unsuccessful process-target workaround from the test, retaining the label-aware original-app query and all failed evidence. No app/dependency source changes were made during these Oct 30 diagnostics. Started guarded App scheme Release archive solely to prepare a reviewable TestFlight candidate; final review remains blocked.

The guarded archive attempt was refused BEFORE signing because the console had locked again. No archive/IPA/upload was created. Owner notified to unlock again; do not reuse the earlier unlocked observation as current state.

Owner unlocked again at 08:51. First guarded invocation stopped before building because only the QA scheme was shared and App scheme was unavailable. Added an explicit shared App scheme containing only the App target, not SeasonStoreUITests, and restarted guarded Release archive (`season-ios-shared-archive-oct30.log`). Guard confirmed unlocked current user/account stores 1/1; no account changes.

Guarded app-only archive and App Store export succeeded. Export verification: bundle `com.seasonmasil.app`, display name 모두의 시즌마실, version 1.0 (1), strict signature verified; explicit QNURT5NDS4 App Store profile expires 2027-10-27, get-task-allow false, no device list/enterprise flag, no XCTest bundles. IPA 1,126,744 bytes, SHA-256 `033410aa156b4bcb9a1d5e8fdb94f3182af50fcc87149640c5a93a57b6caba2b`. Export proof and verification script are private ignored release artifacts. Upload started from the same archive with separate upload options; do not equate its re-exported package hash with the local IPA hash.


### Icon validation correction

The first upload was rejected during Apple validation: large app icon contains alpha. Source AppIcon was 1024×1024 but `sips -g hasAlpha` reported yes, so the earlier local IPA signature proof did not establish App Store icon compliance. Retained rejected archive/export and server log.

Flattened only the native iOS icon onto its existing `#203329` background, using sRGB CoreGraphics with an explicit matching color space, then encoded a 1024×1024 RGB PNG. Source SVG/design retained; Android icon untouched. Verified no alpha and matching background RGB `[32,51,41]` at corner and interior, and visually inspected the final full-square image. Intermediate RGB export was cancelled before upload completion to correct a color-space mismatch; it is not an uploaded build.

Corrected candidate path: `SeasonMasil-1.0-1-rgb-final.xcarchive`; exports in `store-export-rgb-final`, upload output in `store-upload-rgb-final`. A bounded owned `caffeinate -d -i` wraps the sequential archive/export/strict verification/upload workflow so idle sleep cannot intervene between signing phases; each Xcode command still runs through the current-console guard and manual re-lock stops it. No lock-policy settings changed. Apple acceptance is still pending.

Corrected opaque-icon candidate upload succeeded at 08:59:49 KST (`Upload succeeded`, `Uploaded App`, `EXPORT SUCCEEDED`, process exit 0). Apple package processing was pending at transfer completion. Corrected local export size 1,091,558 bytes; SHA-256 `d1322185c58d73db79260c2e8ce4e7835ca1df2933dfefd3258ba7e4d0e57772`. Signature/profile/no-test-bundles proof retained in `store-export-rgb-final-proof.json`. This success establishes transfer, not final processing, functional acceptance, review submission or public release.

ASC TestFlight readback independently confirmed version 1.0 build 1 as 제출 준비 완료; exact build UUID `670fb457-8c2a-42c2-8ec5-76dc3cd8e4d9`. No testers/groups were added and no invitation was sent. At the owner request to prioritize shape-survivor, paused before Store version build selection / Add to Review validation. Final review submission remains unperformed.

## 2026-12-08 AdMob build 1.0 (2)

Production web build (live iOS banner unit embedded) synced; `CURRENT_PROJECT_VERSION` raised to 2. Guarded Release archive succeeded: `SeasonMasil-1.0-2-admob.xcarchive` (log in `acceptance-dec08/archive.log`). Guarded App Store export FAILED: `exportArchive No Accounts` / no "iOS Distribution" certificate — Xcode has no signed-in Apple account and the keychain holds only an Apple Development identity. No IPA, no upload. Owner must sign in under Xcode Settings > Accounts; do not reset account stores. Build 1.0 (1) (no AdMob) remains the only build on App Store Connect.

Later on 2026-12-08: owner confirmed the account is visible in Xcode Settings > Apple Accounts (Admin, team QNURT5NDS4), but command-line `xcodebuild -exportArchive` still reported `No Accounts` (legacy preference account list empty; also outside the command sandbox). The same archive was therefore copied to `~/Library/Developer/Xcode/Archives/2026-12-08/` and distributed from the running Xcode Organizer (Distribute App > App Store Connect). Result: "Upload completed with warnings", archive status "Uploaded with warnings", build number 2, 01:42 KST. Warnings: (1) built with iOS 26.2 SDK, iOS 27 SDK required from April 2027; (2) no dSYM for GoogleMobileAds.framework and UserMessagingPlatform.framework. No local IPA exists for this build, so the signature/profile proof script was NOT run on it. Apple processing, Store version build selection, privacy answer revision and review submission are NOT done.

### 2026-12-08 review submission (owner instructed: submit through review)

- Public iOS privacy page updated to describe AdMob banner ads (privacy repo commit `05deb22`, pushed).
- App Privacy answers republished: added coarse location, device ID, product interaction, advertising data (purposes: third-party advertising + analytics) and crash, performance, other diagnostic data (analytics + app functionality). All answered not linked to identity and not used for tracking (the app does not request ATT). Precise location / app functionality unchanged.
- Store version 1.0: build 1 detached, processed build 2 (AdMob) selected and saved.
- Added to review and submitted at about 01:52 KST: "1개의 항목 제출됨", version status 심사 대기 중. Automatic release after approval remains selected.
- Submitted at the owner's instruction with the browser-return acceptance test still failing and with no physical-device or live-ad verification. Review outcome is pending.

## 2026-12-09 연령 등급 수정 및 재제출

- 2026-12-09 12:18 Apple 자동 메시지로 1.0 (2) 심사 중단 (2.3.6 Accurate Metadata): 앱에 광고가 있는데 연령 등급의 "광고" 항목이 "예"가 아님.
- 앱 정보 → 연령 등급에서 "광고"를 "예"로 변경. 미응답 상태였던 신규 문항 "위치 공유", "데이트 및 관계"는 "아니요"로 응답. 계산된 등급은 9+로 변동 없음.
- 새 빌드 없이 버전 페이지의 "심사 업데이트" → "앱 심사에 다시 제출"로 재제출 (14:47, 제출 ID `0b19dccf-1d58-4659-8007-31ce213e7115`). 상태: 심사 대기 중.
- 참고: 광고 SDK를 넣는 앱은 제출 전에 연령 등급의 "광고" 항목을 먼저 "예"로 바꿔야 함.

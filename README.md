# 더블후 툴즈 (doublehoo-tools)

사업자·생활 도구를 한곳에 모은 무료 웹 계산기 허브입니다.
서버·DB·로그인 없이 정적 파일만으로 동작하며, 계산기 입력값은 방문자 브라우저의
`localStorage`에만 저장되고 어디로도 전송되지 않습니다. 페이지 이용 통계만
Google Analytics 4(`G-MB9FM0SHN8`, 배달 마진기)로 수집하며, 광고 기능·Google 신호는
비활성화되어 있습니다.

## 배포된 툴

| 경로 | 툴 | 설명 |
|---|---|---|
| `/` | 더블후 툴즈 허브 | 온라인 셀러용 · 배달 음식점용 · 생활 보조 도구로 나눈 랜딩 |
| `/delivery-margin/` | 1인 가게 배달 마진기 v1.3 | 배민·쿠팡이츠·요기요 수수료, 부가세 10%, 쿠폰 기준, 일반·간이과세 공헌이익과 BEP 계산 |
| `/heating-cashback/` | 도시가스 캐시백 계산기 | 지난 동절기 고지서 4장으로 2026~27 동절기 절약 캐시백과 난방비 절감액 계산 |
| `/midnight-school/` | 《자정의 폐교동》 웹 풀버전 v2.1 | 브라우저에서 바로 플레이하는 실사 1인칭 공포 탈출 게임 — DOORS 리부트 · 30개 문 · 전 8구역 · 에셋 58개(WebP 54컷 · CC0 효과음 4종) · 외부 연결 0 |

> `/seller-margin/` (온라인 셀러 마진 계산기 v2.0)은 아직 배포 전입니다. 허브와 배달 마진기의 해당 링크는 "오픈 준비 중" 안내만 표시합니다.

## 구조

```
index.html                     허브 랜딩 (HTML + CSS + 안내 스크립트)
delivery-margin/index.html     배달 마진기 v1.3 (단일 파일, 인라인 CSS/JS)
heating-cashback/index.html    도시가스 캐시백 계산기 화면 (HTML + CSS + UI 스크립트)
heating-cashback/calc.js       캐시백 계산 로직 (ES module, 브라우저에서 직접 import)
midnight-school/               《자정의 폐교동》 웹 풀버전 v2.1 — DOORS 리부트 · 30개 문 · 전 8구역 · 에셋 58개 (정적 HTML5 게임 · 상대 경로 ./assets/)
.nojekyll                      GitHub Pages Jekyll 처리 비활성화
```

빌드 단계가 없습니다. 파일을 그대로 올리면 GitHub Pages가 서빙합니다.

## 측정 (GA4)

- 배달 마진기(`/delivery-margin/`)에만 GA4 측정 ID `G-MB9FM0SHN8`(속성 `doublehoo-tools`)이 연결되어 있습니다.
- `gtag('set')`·`gtag('config')`에서 `allow_google_signals: false`, `allow_ad_personalization_signals: false`로 광고 기능·Google 신호·광고 개인화를 비활성화합니다(이벤트 수집 요청에서 `ngs=1`·`npa=1` 확인).
- 이벤트: `page_view`(GA4 자동 수집) · `calc_start`(첫 입력·프리셋·구간 선택 시 세션당 1회) · `calc_complete`(입력 후 1.5초 디바운스 결과 도출) · `cta_click_littly` / `cta_click_kmong`
- 판매가·재료비 등 입력값은 이벤트 파라미터로 전송하지 않습니다(프리셋·플랫폼·과세유형 ID만 전송).

## 계산 근거 (난방비 캐시백, 2026-12-17 확인)

- 시행기간 2026.12 ~ 2027.3, 신청은 2027.3까지 (K-가스캐시백 「26년 동절기 시행 알림」, 2026-12-01)
- 지급단가 3%~10%미만 50원/㎥, 10%~20%미만 100원/㎥, 20%~30% 200원/㎥ (30% 한도, 10원 단위 절사)
- 대상: 주택난방용(개별·중앙난방) 요금제. 취사용 제외, 중앙난방은 단체 가입 필요
- 기온보정: 평균기온 1℃ 상승 시 5%p (최저 기준 3→8%, 단가 기준 10/20→15/25%) — 지역별 최종 보정값은 미공지
- 계산기 화면의 금액은 참고용 추정이며, 실제 지급 여부·금액은 K-가스캐시백 공식 산정 결과를 따릅니다.

출처: [K-가스캐시백 안내](https://k-gascashback.or.kr/ko/intro/cashback) · [제도 소개](https://k-gascashback.or.kr/ko/intro/about)

## 표기

- 난방비 계산기 페이지에는 쿠팡 파트너스 제휴 링크가 포함되어 있으며, 화면 하단에 대가성 문구를 고정 표기합니다.
- 제도·단가가 바뀌면 `heating-cashback/calc.js`의 `CASHBACK_CONFIG`와 화면의 기준일만 갱신하면 됩니다.

# 생활비 키트 (lifemoneykit)

생활비·세금·절약을 계산하는 무료 정적 웹사이트입니다.
프리랜서 원천징수(3.3%·2.2%·8.8%), 연봉 실수령액, 지역화폐·온누리상품권 절약액, 예적금 만기 수령액·대출 이자를 계산할 수 있습니다.

- 배포 주소: https://seain17.github.io/lifemoneykit/
- 저장소: https://github.com/Seain17/lifemoneykit

## 구성

| 파일 | 설명 |
| --- | --- |
| `index.html` | 메인 페이지 — 계산기 4종(탭), 추천 슬롯, 가이드 목록, FAQ |
| `guide-freelancer-tax.html` | 프리랜서 원천징수 3.3%·2.2%·8.8% 가이드 |
| `guide-salary.html` | 2026년 연봉 실수령액·4대보험 가이드 |
| `guide-local-currency.html` | 지역화폐·온누리상품권 비교 가이드 |
| `guide-savings-loan.html` | 예적금·대출 이자 계산 가이드 |
| `guide-year-end-tax.html` | 2026년 귀속 연말정산 환급 체크리스트·공제 한도 가이드 |
| `guide-2027-pension.html` | 2027년 국민연금·4대보험 달라지는 점 가이드 (보험료율 10%·크레딧·건강보험·장기요양) |
| `guide-2027-realestate-tax.html` | 2027년 부동산·세금 달라지는 점 총정리 (양도세·종부세·취득세·전세대출·월세 공제) |
| `about.html` / `privacy.html` | 사이트 소개 / 개인정보처리방침 |
| `config.js` | **광고(AdSense)·쿠팡파트너스·원탭 프리셋 설정 파일** |
| `calc.js` | 계산 로직 (순수 함수, `window.LifeCalc`) |
| `app.js` | 화면 동작·탭·원탭 프리셋·비율 막대·광고/제휴 자리 렌더링 |
| `styles.css` | 공통 스타일 (모바일 대응) |
| `robots.txt` / `sitemap.xml` / `ads.txt` | 검색·광고용 파일 (AI 크롤러 포함 전면 허용) |
| `llms.txt` | AI 검색(GEO/AEO)용 사이트·계산기·가이드·기준 수치 요약 (마크다운) |
| `404.html` | GitHub Pages 404 페이지 |

### AI 검색(GEO/AEO) 대응

- `llms.txt`: 사이트 소개, 계산기 4종·가이드 7편 링크, 2026·2027년 핵심 기준 수치 요약.
- 구조화 데이터(JSON-LD): `index.html`에 `WebSite` + `WebApplication` + `FAQPage`, 각 `guide-*.html`에 `Article`.
- `robots.txt`: `User-agent: *` `Allow: /` 및 주요 AI 크롤러(GPTBot·OAI-SearchBot·PerplexityBot·ClaudeBot 등) 명시 허용 + Sitemap.

## 애드센스·쿠팡파트너스 설정 방법

### 1) Google AdSense

`config.js`의 `ADSENSE_CLIENT_ID`와 `ADSENSE_SLOTS` 값만 채우면 됩니다.

```js
ADSENSE_CLIENT_ID: "ca-pub-1234567890123456", // 애드센스 게시자 ID

ADSENSE_SLOTS: {
  topBanner: "1111111111", // 상단 배너 (계산기 상단 · 가이드 상단)
  midBanner: "2222222222", // 중간 배너 (계산기 아래 · 가이드와 FAQ 사이)
  inFeed: "3333333333",    // 인피드 (계산기 탭 4개 결과 아래 · 가이드 본문 중간)
  bottom: "4444444444",    // 하단 반응형 (푸터 위)
  sideLeft: "5555555555",  // 좌측 세로 배너 160×600 (1440px 이상에서만 표시)
  sideRight: "6666666666"  // 우측 세로 배너 160×600 (1440px 이상에서만 표시)
},
```

- `ADSENSE_CLIENT_ID`와 각 슬롯이 모두 채워진 자리는 `app.js`가 자동으로 `<ins class="adsbygoogle">` 광고 코드로 바꾸고, `<head>`에 애드센스 스크립트를 추가합니다.
- 값을 비워 두면 화면에는 “광고 영역 · 준비 중” 자리 표시가 그대로 남습니다.
- 애드센스 승인 후 `ads.txt`의 주석을 풀고 `pub-0000000000000000`을 실제 게시자 ID로 바꿔 주세요.
- 도메인 소유 확인용 스니펫을 직접 넣어야 한다면 각 HTML의 `<head>` 주석 위치를 사용하세요.

### 2) 쿠팡파트너스

`config.js`의 `COUPANG_ITEMS[].url`에 파트너스 링크를 넣으면 됩니다.

```js
COUPANG_ENABLED: false, // 링크 없이 대가성 문구만 먼저 표시하려면 true
COUPANG_DISCLOSURE: "이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.",
COUPANG_ITEMS: [
  { id: "coupang-1", tag: "가계부", title: "…", desc: "…", url: "https://link.coupang.com/a/…" },
  …
]
```

- `url`이 있는 카드는 실제 링크 카드(새 창, `rel="sponsored nofollow noopener"`)로 바뀌고, 페이지 하단의 대가성 문구가 자동으로 표시됩니다.
- 아이템이 1개면 카드가 한 줄을 꽉 채우는 가로형 배너로 펼쳐지고, 아이템이 없는 나머지 자리는 숨겨집니다(0개면 추천 그리드 전체 숨김).

### 3) 첫 화면 원탭 프리셋 · 결과 CTA

`config.js`의 `QUICK_PRESETS`와 `RESULT_CTA_TEXT`로 첫 화면 프리셋 칩과 결과 아래 CTA 문구를 바꿀 수 있습니다.

```js
QUICK_PRESETS: {
  freelancer: [{ label: "300만", value: 3000000 }, …],
  salary: [{ label: "연봉 5,000만", value: 50000000 }, …],
  local: [{ label: "월 50만", value: 500000 }, …],
  savings: {
    deposit: [{ label: "예금 1,000만", value: 10000000 }, …],
    loan: [{ label: "대출 3,000만", value: 30000000, hero: true }, …] // hero: true → 첫 화면 프리셋 줄에도 표시
  }
},
RESULT_CTA_TEXT: "아낀 돈·실수령액, 이렇게 굴려 보세요",
```

- 각 계산기 안의 ‘빠른 금액’ 칩과 첫 화면 ‘원탭 프리셋’ 줄이 같은 설정을 쓰므로 한 곳만 고치면 됩니다.
- 결과 카드의 컬러 비율 막대와 핵심 비교 한 줄은 `app.js`가 `calc.js` 결과로 자동 계산합니다.

## 로컬에서 확인하기

정적 파일이므로 아무 정적 서버로 열면 됩니다.

```bash
python3 -m http.server 8080
# http://localhost:8080/
```

계산 로직은 Node에서도 바로 불러와 검증할 수 있습니다.

```bash
node -e "const c = require('./calc.js'); console.log(c.freelanceFromGross(3000000, 'business2026'));"
```

## 기준 시점과 주의

- 기준: 2026년 12월 (2026년 귀속 세율, 2026년 4대보험료율, 2026-12-22 공포 소득세법 개정 반영)
- 모든 계산 결과는 참고용 추정치이며 세무·법률·투자 자문이 아닙니다.
- 제도가 바뀌면 `calc.js` 상단 상수(`RATES_2026`, `TAX_BRACKETS`, `FREELANCE_TYPES`, `SAVINGS_TAX_RATE`)와 각 가이드 본문을 함께 수정하세요.

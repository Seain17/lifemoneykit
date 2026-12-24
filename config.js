/*!
 * 생활비 키트 — 사이트 설정
 * ---------------------------------------------------------------
 * 광고·제휴 설정은 이 파일 하나만 수정하면 됩니다.
 *  1) Google AdSense : ADSENSE_CLIENT_ID / ADSENSE_SLOTS
 *  2) 쿠팡파트너스   : COUPANG_ITEMS[].url
 * 값을 비워 두면 해당 광고 자리는 방문자 화면에서 완전히 숨겨집니다.
 * ---------------------------------------------------------------
 */
window.SITE_CONFIG = {
  SITE_NAME: "생활비 키트",
  SITE_URL: "https://seain17.github.io/lifemoneykit/",
  CONTACT_EMAIL: "hello@lemonade-studio.com",

  /* ── Google AdSense ──────────────────────────────────────────
   * 1) 애드센스 승인 후 ADSENSE_CLIENT_ID에 "ca-pub-1234567890123456" 형식의
   *    게시자 ID를 넣습니다.
   * 2) 애드센스에서 광고 단위를 만들어 ADSENSE_SLOTS에 data-ad-slot 숫자를 넣습니다.
   *    (예: topBanner: "1234567890")
   * 3) CLIENT_ID와 해당 SLOT이 모두 비어 있지 않으면:
   *    - <head>에 애드센스 스크립트가 자동으로 추가되고
   *    - [data-ad] 자리에 .ad-live가 붙어 숨겨져 있던 자리가 실제 광고 코드로 바뀌며 노출됩니다.
   *    한쪽이라도 비어 있으면 그 자리는 화면에 보이지 않습니다.
   *
   * 배치 안내
   *  topBanner : 모든 페이지 상단 (계산기 상단 · 가이드 본문 위)
   *  midBanner : 섹션 사이 가로 배너 (계산기 ↔ 추천 아이템, 가이드 ↔ FAQ)
   *  inFeed    : 인피드 (계산기 탭 4개 각각의 결과 아래 · 가이드 4편 본문 중간)
   *  bottom    : 모든 페이지 하단 (푸터 위)
   *  sideLeft / sideRight : 1440px 이상 넓은 PC 화면 좌우 160×600 세로 배너
   */
  ADSENSE_CLIENT_ID: "ca-pub-6306330835207722",

  ADSENSE_SLOTS: {
    topBanner: "1850886566", // 상단 배너 — index.html 상단 · 가이드 상단
    midBanner: "1850886566", // 중간 배너 — 계산기 아래 · 가이드와 FAQ 사이
    inFeed: "1850886566",    // 인피드 — 계산기 탭 4개 결과 아래 · 가이드 본문 중간
    bottom: "1850886566",    // 하단 반응형 — 모든 페이지 footer 위
    sideLeft: "1850886566",  // 좌측 세로 배너(160×600) — 1440px 이상에서만 표시
    sideRight: "1850886566"  // 우측 세로 배너(160×600) — 1440px 이상에서만 표시
  },

  /* ── 쿠팡파트너스 ────────────────────────────────────────────
   * 1) 쿠팡파트너스 승인 후 파트너스 링크를 COUPANG_ITEMS[].url에 넣습니다.
   *    (예: "https://link.coupang.com/a/abcdefg")
   * 2) url이 하나라도 채워지면:
   *    - 해당 카드가 실제 링크 카드(새 창 + rel="sponsored nofollow")로 바뀌고
   *    - 페이지 하단의 공식 대가성 문구가 자동으로 표시됩니다.
   * 3) COUPANG_ENABLED를 true로 바꾸면 링크가 비어 있어도 대가성 문구를 표시합니다.
   *    (쿠팡파트너스는 링크가 실제로 걸린 상태에서만 문구가 표시되면 됩니다.)
   */
  COUPANG_ENABLED: true,

  COUPANG_DISCLOSURE: "이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.",

  /* ── 원탭 프리셋 (첫 화면 · 각 계산기 '빠른 금액' 칩) ─────────
   * label: 버튼에 보이는 금액, value: 실제 입력되는 원 단위 값
   * savings 에서 hero: true 를 붙인 항목은 첫 화면 원탭 프리셋 줄에도 함께 표시됩니다.
   */
  QUICK_PRESETS: {
    freelancer: [
      { label: "100만", value: 1000000 },
      { label: "300만", value: 3000000 },
      { label: "500만", value: 5000000 },
      { label: "1,000만", value: 10000000 }
    ],
    salary: [
      { label: "연봉 4,000만", value: 40000000 },
      { label: "연봉 5,000만", value: 50000000 },
      { label: "연봉 7,000만", value: 70000000 },
      { label: "연봉 1억", value: 100000000 }
    ],
    local: [
      { label: "월 30만", value: 300000 },
      { label: "월 50만", value: 500000 },
      { label: "월 100만", value: 1000000 }
    ],
    savings: {
      deposit: [
        { label: "예금 100만", value: 1000000 },
        { label: "예금 1,000만", value: 10000000 },
        { label: "예금 3,000만", value: 30000000 }
      ],
      loan: [
        { label: "대출 1,000만", value: 10000000 },
        { label: "대출 3,000만", value: 30000000, hero: true },
        { label: "대출 1억", value: 100000000 }
      ]
    }
  },

  /* 계산 결과 아래 '추천 아이템' 전환 CTA 칩 문구 */
  RESULT_CTA_TEXT: "아낀 돈·실수령액, 이렇게 굴려 보세요",

  COUPANG_ITEMS: [
    {
      id: "coupang-1",
      tag: "가계부",
      title: "2027년 가계부 부자되기 프로젝트",
      desc: "수입·지출·저축 흐름을 한눈에 정리하는 2027년 스프링형 가계부",
      url: "https://link.coupang.com/a/jJGKcUEm6u"
    },
    {
      id: "coupang-2",
      tag: "재테크",
      title: "초절약 살림법: 1년에 1000만원 모은다!",
      desc: "고정비와 식비·생활비를 줄여 목돈을 모으는 현실적인 살림·절약 노하우",
      url: "https://link.coupang.com/a/jJGMbiJ4bA"
    },
    {
      id: "coupang-3",
      tag: "저축 챌린지",
      title: "퇴근중독 행운가득 현금 모으는 다이어리 500만원 챌린지 바인더",
      desc: "하루하루 모은 현금을 채워 500만 원 목돈에 도전하는 챌린지 바인더. 모은 돈이 눈에 보여 꾸준히 저축하기 좋아요.",
      url: "https://link.coupang.com/a/jJGN5HaTRY"
    }
  ]
};

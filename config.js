/*!
 * 생활비 키트 — 사이트 설정
 * ---------------------------------------------------------------
 * 광고·제휴 설정은 이 파일 하나만 수정하면 됩니다.
 *  1) Google AdSense : ADSENSE_CLIENT_ID / ADSENSE_SLOTS
 *  2) 쿠팡파트너스   : COUPANG_ITEMS[].url
 * 값을 비워 두면 화면에는 깔끔한 "준비 중" 자리 표시가 나옵니다.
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
   *    - [data-ad] 자리의 "광고 영역 · 준비 중" 표시가 실제 광고 코드로 바뀝니다.
   *    한쪽이라도 비어 있으면 그 자리는 준비 중 표시 그대로 남습니다.
   */
  ADSENSE_CLIENT_ID: "ca-pub-6306330835207722",

  ADSENSE_SLOTS: {
    topBanner: "", // 상단 배너 — index.html 상단
    inFeed: "",    // 계산기 결과 아래 인피드 — index.html 계산기 패널 안
    bottom: ""     // 하단 반응형 — 모든 페이지 footer 위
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
      title: "사회초년생·프리랜서 재테크 입문서",
      desc: "연봉 실수령액, 원천징수, 종합소득세를 공부할 때 함께 보면 좋은 절세·저축 입문 도서.",
      url: ""
    },
    {
      id: "coupang-3",
      tag: "생활용품",
      title: "장보기·주방 절약 생활용품",
      desc: "집밥 비중을 늘려 식비를 줄일 때 요긴한 밀폐용기·주방 소모품과 알뜰 장보기 아이템.",
      url: ""
    }
  ]
};

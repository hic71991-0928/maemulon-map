// 홈페이지 가입 화면의 주소 검색 (매물on-20, 2026-12-17). 보이지 않는 작은 화면으로 떼어 놓았다
//   까닭: 가입 화면의 join.js 에 kakao 라는 이름이 있어 카카오 지도 프로그램과 겹친다.
//   열쇠는 지도 화면(roadview.html)에 이미 공개한 것이고, 답의 모양은 매물ON의 background.js 와 같다.
(function () {
  "use strict";
  const KAKAO_JS_KEY = "04fee5ca8c58b6d47d78a373007e8854";
  let sdk = null;
  const ready = () => sdk || (sdk = new Promise((ok, no) => {
    const s = document.createElement("script");
    s.src = "https://dapi.kakao.com/v2/maps/sdk.js?appkey=" + KAKAO_JS_KEY + "&libraries=services&autoload=false";
    s.onerror = no; s.onload = () => window.kakao.maps.load(ok);
    document.head.appendChild(s);
  }).catch((e) => { sdk = null; throw e; }));
  async function find(q) {
    await ready();
    const S = window.kakao.maps.services, good = (r, st) => (st === S.Status.OK && Array.isArray(r) ? r : []);
    const [a, b] = await Promise.all([
      new Promise((ok) => new S.Geocoder().addressSearch(q, (r, st) => ok(good(r, st)))),
      new Promise((ok) => new S.Places().keywordSearch(q, (r, st) => ok(good(r, st)))),
    ]);
    return [...a.map((d) => ({ title: d.address_name, subtitle: d.road_address ? "도로명 · " + d.road_address.address_name : "지번 주소", category: "주소" })),
      ...b.map((d) => ({ title: d.place_name, subtitle: d.road_address_name || d.address_name || "", category: d.category_group_name || "건물/장소" }))].slice(0, 8);
  }
  addEventListener("message", (e) => {
    if (e.origin !== location.origin || e.source !== parent || !e.data || typeof e.data.q !== "string") return;
    const n = e.data.n, say = (results) => parent.postMessage({ n, results }, location.origin);
    find(e.data.q.slice(0, 100)).then(say, () => say([]));
  });
  parent.postMessage({ ready: true }, location.origin);
})();

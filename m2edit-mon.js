/* 매물ON 관리자 편집 모드 (m2edit-mon.js · v2.365 매물on-29 · 12-20 사장님 「매물ON에도 편집 화면 넣어줘」)
   v2.386 (12-21 사장님 「글씨 굵게, 테두리 굵게」): 6070 m2edit.js v2.5 의 변경분(글씨 굵기·테두리 굵기 줄, 창 폭 580, 편집 중 클릭을 앱보다 먼저 받기)을 합침
   v2.388 (12-21 사장님 「편집에 테두리 굵기가 또 빠졌어」 「테두리 크기 조정도 … 가로, 세로.」): 제목·소제목·도움말·색 글씨에도 테두리 굵기(bw) + 테두리 크기 가로(bx)·세로(by) = 글씨와 테두리 사이 한쪽 여유(px).
     글씨 테두리는 ::after 로 겹쳐 그림(자리는 안 밀림) · 옆 글씨·창 밖으로는 안 넘어가게 frames() 가 줄임 · 끄는 손잡이도 같은 bx·by
   6070 의 /_myall2/m2edit.js (v2.3, 지금은 v2.5까지) 를 그대로 옮기고, 저장하는 곳만 매물ON 창고로 바꿨다.
   의도 글 docs/intent/관리자편집모드_v1.0.md 맨 아래 「12-20 아침 사장님」
   다시 만들지 말 것(v2.370~v2.374에 손으로 더한 것이 빠짐). 6070 새 변경분은 git merge-file 로 세 갈래 합치기: m2edit-mon.js ← 6070 앞 판 → 6070 새 판

   붙이는 법 (확장 화면 html 맨 아래):
     <script src="m2edit-mon.js" data-page="mon_list" data-name="매물ON 목록 창"></script>

   다른 점
     1. 관리자 = 매물ON 사장님 아이디(CloudSync.amISuper) · 저장·되돌리기는 background.js 가 창고에 씀
        (창고 규칙: help 자리는 사장님만 쓰기 · 사무실 사람만 읽기 → 다른 사람은 서버가 거절)
     2. [저장]하면 모든 사무실 자리에 같이 써서 모든 사용자에게 보임
     3. 확장 창은 모두 PC 화면이라 폭 600 이상이면 [✏️ 편집] (수정 창 폭 800 때문)
     4. v2.392: 개인 글(매물 주소·금액·메모, 고객 이름·전화)은 편집에서 빼고 저장도 막음(PRIV · guard)
        [수정 목록]에 「개인 글로 보이는 줄」 개수(관리자만 · 내용은 클릭해야 보임 · 삭제하지 않음)
   하는 일 자세한 설명은 6070 m2edit.js 맨 위. */
(function () {
  "use strict";
  if (window.M2Edit) return;
  var me = document.currentScript;
  /* v2.370 (12-20 사장님 「매물 등록 버튼을 클릭하는 데는 지금 편집 기능이 안 들어가 있어」): 네이버 위 「매물등록」 창처럼
     내용 스크립트로 붙일 때는 self.__M2E_CFG = { page, name, root } — root(창) 안 글씨만 고친다. 다시 만들기 때 이 덧붙임도 옮길 것 */
  var CFG = (!me && self.__M2E_CFG) || null;
  var ROOTSEL = (CFG && CFG.root) || "";
  var PAGE = (me && me.getAttribute("data-page")) || (CFG && CFG.page) || "";
  /* v2.372: [사장님 12-20 「매물 수정에 있는 편집 이거는 필요 없고 저 중개사 1에만 편집 기능을 넣어줘」] 파란 번호 창 [매물 수정] 안에는 [✏️ 편집]을 붙이지 않음 */
  if (PAGE === "mon_edit" && /[?&]embed=1/.test(location.search)) return;
  var NAME = (me && me.getAttribute("data-name")) || (CFG && CFG.name) || PAGE;
  /* v2.372: 편집할 자리를 여러 곳으로(쉼표) — 네이버 위에서는 매물ON이 붙인 창·단추·띠만 */
  function rootEls() { if (!ROOTSEL) return [document.body]; return Array.prototype.filter.call(document.querySelectorAll(ROOTSEL), function (r) { return r.offsetWidth; }); }
  function rootEl() { return rootEls()[0] || null; }
  /* v2.372: [사장님 12-20 「입력 자체가 안 돼」] 글 넣는 칸은 편집이 켜져 있어도 늘 글을 넣을 수 있게 — 편집이 가로채지 않음 */
  function typing(el) { return !!(el && el.closest && el.closest("[data-m2-pass],textarea,select,[contenteditable=true],[contenteditable=''],input:not([type=button]):not([type=submit]):not([type=reset]):not([type=checkbox]):not([type=radio])")); }   /* v2.373: data-m2-pass = 편집이 켜져도 원래대로 눌리는 단추([수정]·[저장]) */
  if (!/^[a-z0-9_]{1,40}$/.test(PAGE)) return;
  var HERE = me && me.src ? me.src.replace(/[^\/]*$/, "") : (CFG && self.chrome && chrome.runtime && chrome.runtime.getURL ? chrome.runtime.getURL("") : "/_myall2/");
  var CACHE = "m2edit_mon_v1_" + PAGE;
  /* v2.374 (12-20 사장님 「매물은 지도화면 두 곳의 편집 단추. 올려줘.」): 깃허브 maemulon-map 의 지도 창(kakao-map.html?ext=확장번호)은
     확장 밖 홈페이지라 확장 번호를 붙여 매물ON에 묻는다(background.js onMessageExternal · 지도 창 mon_map 만 받음) */
  var EXT = location.protocol === "chrome-extension:" || CFG ? "" : (new URLSearchParams(location.search).get("ext") || "");
  if (EXT && !/^[a-p]{32}$/.test(EXT)) EXT = "";
  var PC = "(min-width:600px)";
  var Z = CFG ? 2147483647 : 2147482000;   /* v2.370: 매물등록 창(맨 위 층)보다 아래로 숨지 않게 */
  var AVOID = (me && me.getAttribute("data-avoid")) || (CFG && CFG.avoid) || ROOTSEL.split(",")[0].trim();   /* v2.372: 자리가 여럿이면 첫 자리(매물등록 창)만 피함 */   /* v2.370: 매물등록 창과 겹치면 [✏️ 편집]을 그 창 위로 */   /* v2.3: 이 창(예: 쇼츠 작은 창)과 겹치면 [✏️ 편집]을 그 창 위로 */

  /* ── 정해진 값 (스킬 myall2-design 색 · 크기 단계) ── */
  var COLORS = [
    ["본문 검정", "#1A1E23"], ["설명 회색", "#3C4450"], ["☞. 도움말 색", "#44566B"], ["안내 글 회색", "#8A96A5"],
    ["진한 올리브", "#3F5139"], ["머리줄 올리브", "#697A60"], ["마이ALL 주황", "#E0701E"], ["주황 글씨", "#C24F0E"],
    ["주황 숫자", "#C85A12"], ["빨강(오름)", "#D0201B"], ["파랑(내림)", "#1D4FA8"], ["진한 푸른", "#2457B7"],
    ["진한 남색", "#143665"], ["흰색", "#FFFFFF"]
  ];
  var BGS = [
    ["흰색", "#FFFFFF"], ["항목 바탕", "#FFFEFB"], ["연한 올리브", "#F1F3EA"], ["연한 하늘", "#E6F0FC"],
    ["띠 색", "#E2E6D3"], ["메뉴 단추 색", "#DDE3CF"], ["연한 주황", "#FFF4EC"], ["마이ALL 주황", "#E0701E"],
    ["진한 올리브", "#3F5139"], ["진한 푸른", "#2457B7"]
  ];
  var SIZES = { title: [18.5, 20, 21, 23, 25, 26], other: [13, 14, 15, 16, 17, 18] };
  var GAPS = [["없음", "0"], ["반 줄", "0.5em"], ["한 줄", "1em"], ["한 줄 반", "1.5em"], ["두 줄", "2em"]];
  var LINES = [["120%", "1.2"], ["140%", "1.4"], ["160%", "1.6"], ["180%", "1.8"]];
  var BTNS = [["작게", 28], ["보통", 32], ["크게", 36], ["아주 크게", 40]];
  var WTS = [["보통", 400], ["굵게", 700], ["아주 굵게", 900]];                 /* v2.5 글씨 굵기 */
  var BWS = [["없음", 0], ["1", 1], ["2", 2], ["3", 3]];                        /* v2.5 단추 테두리 굵기(px) */
  var BXS = [["좁게", 4], ["보통", 10], ["넓게", 20], ["아주 넓게", 40]];        /* v2.388 글씨 테두리 크기: 가로 여유(한쪽 px) · 원래 = 6 */
  var BYS = [["좁게", 1], ["보통", 5], ["넓게", 10], ["아주 넓게", 18]];         /* 세로 여유(한쪽 px) · 원래 = 3 */
  var KIND = { title: "큰 제목", sub: "소제목", help: "☞. 도움말", ph: "입력 안내 글", btn: "단추", part: "색 글씨 부분", pos: "자리 하나" };

  /* ── 상태 ── */
  var edits = {};        /* ekey → { kind, orig, props } */
  var isAdmin = false, editOn = false, terms = null;
  var dlg = null;        /* 열린 편집 창 { el, key, kind, orig, draft } */
  var ownBack = 0;       /* 내가 부른 history.back() 수 */

  /* v2.8: 개인 글은 편집하지 않음 — 저장하면 원래 글씨가 모든 손님이 받는 자료(ekey · orig)에 들어가기 때문.
     ① 목록 자리(아래 표 · 새 화면은 그 자리에 data-m2noedit) = 점선도 안 생김
     ② 그 밖의 글씨 = 이 화면의 공개 파일(html · js)에 그대로 적혀 있는 글씨만 편집 창이 열림(이름 · 날짜 · 개수처럼 사람마다 다른 글은 안 열림)
     ③ 저장 직전(db)에 ①②를 한 번 더 봄 */
  /* 매물ON: 매물 주소·금액·메모, 고객 이름·전화, 사무실 사람 이름이 나오는 자리 */
  var PRIV = "[data-m2noedit],[role=status],[role=listbox],.toast,#toast" + ({
    mon_list: ",#boxModeName,#authChip,#summary,#rangeInfo,#cloudStatus,#dataBody,.no-result,#inlineEditor,#attachListItems,#attachDragHandle,#attachCount,#pubFillState,#regionBreadcrumb,#regionGrid,#xlUpFile,#xlUpTable,#xlUpMgr,#bmTitle,#bmDates,.bm-pane,#bmNotes,#bmFoot,.rv-list",
    mon_cust: ",#ctool,#cn,#clist tbody,#cdet,#ask",
    mon_reco: ",#recoList,#recoMsg,#recoAskText",
    mon_delete: ",dd,#msg",
    mon_edit: ",.attach-list,.attach-item,#editError,#editCol1 small,#editCol2 small,#editCol3 small,#efNotes",
    mon_join: ",#ar,#or,#emMsg,#ofMsg,#bnMsg,#car,#cnt,#err",
    mon_login: ",#who,#saWho,#jsText,#msg",
    mon_staff: ",#hEmail,#hSub,#tipBox,#hSecond,#joinList,#codeList,#officeList,#dangerBody,#jViewH,#jViewB,#jOkB,#jNoB,#progPhase,.msg",
    mon_report: ",#pages,#barTitle,.fname,#savedMsg",
    mon_map: ",#listPanel,#map,#roadviewInner,#miniEditor,#attachPopupTitle,#attachPopupList,#regionBreadcrumb,#regionGrid,#scopeNoticeText,#status,.measure-label,.segment-label",
    mon_register: ",.nls-panel-header,.nls-already-header,#nls-jibun-drop,#nls-attach-list,#nls-attach-count,#nls-final-confirm-preview,#nls-panel-already-banner,#nls-panel-error,#nls-keep-view"
  }[PAGE] || "");
  /* 그 자리 안에서도 늘 같은 글씨(소제목·단추·사진 칸 안내)는 전처럼 편집. 글은 openDlg·guard 가 한 번 더 봄 */
  var FIX = { mon_report: "#pages h2,#pages .hint,#pages .addrow,#pages .slot>button", mon_cust: "#cdet .head h2,#cdet .head button,#cdet .act button,#cdet>.help,#ask button", mon_staff: "#hSecond>span,#joinList button,#officeList button,#codeList button", mon_list: "#inlineEditor button", mon_reco: "#recoList .reco-btns button", mon_map: "#listPanel .list-card-edit-btn", mon_join: "#emMsg,#bnMsg,#ofMsg" }[PAGE] || "";
  function priv(el) { return !!(el && el.closest && el.closest(PRIV) && !(FIX && el.closest(FIX))); }
  function privIn(el) { return priv(el) || !!(el && el.querySelectorAll && [].some.call(el.querySelectorAll(PRIV), priv)); }
  /* 이 화면의 공개 파일 글 (편집을 켤 때 한 번만 읽음) */
  var ANON = "(개인 글)", labOf = {}, srcTx = null, srcP = null, NOTPUB = "사람마다 다르거나 자주 바뀌는 글씨는 편집하지 않습니다";
  function flat(s) { return String(s || "").replace(/\s+/g, ""); }
  function clean(t) { return flat(t.replace(/['"]\s*\+\s*['"]/g, "").replace(/\\n/g, " ").replace(/<!--[\s\S]*?-->/g, "").replace(/(^|\s)\/\*[\s\S]*?\*\//g, "$1").replace(/^\s*\/\/.*$/gm, "").replace(/([;{}),]\s*)\/\/ .*$/gm, "$1").replace(/\\u([0-9a-fA-F]{4})/g, function (m, h) { return String.fromCharCode(parseInt(h, 16)); }).replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&").replace(/\\(["'`])/g, "$1")); }
  function loadSrc() {
    if (srcP) return srcP;
    var urls = {}; urls[location.pathname] = 1;
    [].forEach.call(document.scripts, function (s) { if (s.src && s.src.indexOf(location.origin + "/") === 0) urls[s.src] = 1; });
    try { performance.getEntriesByType("resource").forEach(function (x) { if (x.name.indexOf(location.origin + "/") === 0 && /\.js(\?|$)/.test(x.name)) urls[x.name] = 1; }); } catch (e) {}
    var list = Object.keys(urls).filter(function (u) { return !/\/((cloud-|drive-)?config|region-db|join-terms|xlsx[^\/]*|jszip[^\/]*)\.js(\?|$)/.test(u); });   /* 동 이름 자료·열쇠 파일은 보지 않음 */
    /* 네이버 위 창은 확장 파일을 직접 못 읽어 background.js 에 물음 */
    srcP = (CFG ? bg("src").then(function (r) { return [String(r.text || "")]; }) : Promise.all(list.map(function (u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u); return r.text(); }); }))).then(function (a) {
      if (!a.join("").trim()) throw new Error("empty");
      /* 코드 설명 글(주석)에 적힌 매물 주소 같은 예는 공개 글로 치지 않음 */
      srcTx = clean(a.join("\n"));
      return srcTx;
    });
    srcP.catch(function () { srcP = null; });   /* 못 읽으면 저장도 안 됨 · 다음 클릭에 다시 */
    return srcP;
  }
  function inSrc(s) { s = flat(s).replace(/^(☞\.?|▶)/, ""); if (/\d{3}/.test(s) && !/[A-Za-z가-힣]{2}/.test(s)) return false;   /* 번지·금액·전화 */ return !s || (srcTx != null && srcTx.indexOf(s) >= 0); }
  /* 이 글의 원래 글자 조각들 (편집 창에서 미리 바꿔 본 글자가 아니라 원래 글자) */
  function piecesOf(el, kind) {
    if (kind === "ph") return [el.hasAttribute("data-m2o") ? el.getAttribute("data-m2o") : el.getAttribute("placeholder")];
    if (el.tagName === "INPUT") return [el.hasAttribute("data-m2o") ? el.getAttribute("data-m2o") : el.value];
    var was = [], out = [], tn, w = document.createTreeWalker(el, 4);
    [el].concat([].slice.call(el.querySelectorAll("[data-m2o]"))).forEach(function (x) { if (x.__m2save) was = was.concat(x.__m2save); });
    while ((tn = w.nextNode())) { var v = tn.nodeValue; for (var i = 0; i < was.length; i++) if (was[i][0] === tn) v = was[i][1]; out.push(v); }
    return out;
  }
  /* 이름표(ekey)에 옛 글이 남아 있으면(안쪽 글자만 바뀐 때) 막음 */
  function sameKey(el, p) { var k = String(el.__m2key || ""), i = k.indexOf("|"); k = flat(k.slice(i + 1)); return !el.__m2key || flat(p.join("")).indexOf(k) === 0; }
  function isPublic(el, kind) { var p = piecesOf(el, kind); return !privIn(el) && p.every(inSrc) && sameKey(el, p); }
  /* 크기 · 줄 맞춤을 저장할 때 붙는 자리 이름: 공개 파일에 없는 글은 넣지 않음 */
  function safeLabel(s) { return String(s || "").split(" · ").map(function (x) { var q = labOf[x]; return x === ANON || /^(input|textarea|select|button)$/.test(x) || (q ? !q.priv && q.p.every(inSrc) : inSrc(x)) ? x : ANON; }).join(" · "); }
  var okKeys = {};
  function guard(b) {
    var bad = function () { throw new Error(NOTPUB + "."); };
    if (!b || srcTx == null) bad();
    if (b.kind === "pos") { var pe = resolve(String(b.ekey).slice(2)); if (!pe || priv(pe) || safeLabel(b.orig) !== String(b.orig || "")) bad(); return; }
    var L = [].filter.call(document.querySelectorAll('[data-m2k="' + hash(b.ekey) + '"]'), function (x) { return x.__m2key === b.ekey; });
    if (L.length ? !L.some(function (x) { return isPublic(x, x.getAttribute("data-m2c")); }) : !okKeys[b.ekey]) bad();
  }

  function norm(s) { return String(s || "").replace(/\s+/g, " ").trim(); }
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function mine(el) { return !!(el && el.closest && el.closest(".m2e-ui")); }

  /* ── 1. 고칠 수 있는 글씨 스스로 찾기 (이름표 = 종류 + 원래 글씨) ── */
  var INLINE = /^(B|STRONG|SPAN|I|EM|SMALL|BR|U|MARK|SUP|SUB)$/;
  function ownText(el) { var t = ""; for (var n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3) t += n.nodeValue; return norm(t); }
  function inlineOnly(el) { for (var c = el.firstElementChild; c; c = c.nextElementSibling) if (!INLINE.test(c.tagName)) return false; return true; }
  function looksButton(el, cs) {
    var t = el.tagName;
    if (t === "BUTTON" || el.getAttribute("role") === "button") return true;
    if (t === "INPUT") return /^(button|submit)$/.test(el.type);
    if (t === "A" || t === "LABEL") { cs = cs || getComputedStyle(el); return cs.borderStyle !== "none" && parseFloat(cs.borderTopWidth) > 0 && parseFloat(cs.paddingLeft) >= 4; }
    return false;
  }
  function classify(el) {
    if (mine(el) || privIn(el) || el.closest("svg,select,option,table,[contenteditable]")) return null;
    var t = el.tagName;
    if ((t === "INPUT" || t === "TEXTAREA") && el.getAttribute("placeholder") && !/^(button|submit|hidden|checkbox|radio|file)$/.test(el.type)) return "ph";
    if (looksButton(el)) return el.textContent.trim() || el.value ? "btn" : null;
    if (isPart(el)) return "part";
    var inBtn = el.closest("button,[role=button]");
    if (inBtn && (inBtn === el || target(inBtn))) return null;   /* 단추 글씨는 단추가 맡음 · 여러 줄 카드 단추만 안쪽 글씨를 따로 */
    var tx = ownText(el);
    if (!tx || tx.length > 300 || norm(el.textContent).length < 2 || !inlineOnly(el)) return null;
    if (/^☞/.test(norm(el.textContent)) || /(^|\s)(hlp|ahelp|help|hint|pbox)(\s|$)/.test(el.className || "")) return "help";
    if (inBtn) { var ib = getComputedStyle(el); return (parseInt(ib.fontWeight, 10) || 400) >= 600 ? "sub" : "help"; }
    if (/^H[1-6]$/.test(t) || norm(el.textContent).length <= 40) {
      var cs = getComputedStyle(el), fw = parseInt(cs.fontWeight, 10) || 400, fs = parseFloat(cs.fontSize) || 0;
      if (cs.display === "none" || cs.visibility === "hidden") return null;
      if (/^H[1-6]$/.test(t) || (fw >= 600 && fs >= 15.5)) return fs >= 19.5 ? "title" : "sub";
    }
    return null;
  }
  /* v1.1 한 글 안에서 색·굵기·크기가 다른 부분(주황 괄호 · 단추 안 숫자 · 소제목 옆 작은 설명) = 따로 고치는 글씨 */
  var PART = /^(SPAN|B|STRONG|EM|I|SMALL|MARK|U)$/;
  function isPart(el) {
    var p = el.parentElement; if (!p || !PART.test(el.tagName) || !tnodes(p).length || !inlineOnly(el)) return false;
    var tx = norm(el.textContent); if (!/[0-9A-Za-z가-힣]/.test(tx) || tx.length > 300 || tx === norm(p.textContent)) return false;
    var a = getComputedStyle(el), b = getComputedStyle(p);
    if (a.display === "none" || a.visibility === "hidden") return false;
    return a.color !== b.color || Math.abs((parseInt(a.fontWeight, 10) || 400) - (parseInt(b.fontWeight, 10) || 400)) >= 200 || Math.abs(parseFloat(a.fontSize) - parseFloat(b.fontSize)) >= 1;
  }
  /* 편집 창 [글자] 칸: 이 글의 글자 조각 + 색이 다른 부분(원래 색 그대로 · 이 창에서는 안 바뀜)을 차례대로 */
  function segsOf(el) {
    if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") return null;
    var save = el.__m2save ? el.__m2save.map(function (x) { return x[0]; }) : null, out = [], chips = 0, texts = 0;
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) { if (save ? save.indexOf(n) >= 0 : n.nodeValue.trim()) { out.push({ node: n, i: texts++ }); } }
      else if (n.nodeType === 1 && norm(n.textContent)) { var pt = n.getAttribute("data-m2c") === "part" || isPart(n); out.push({ chip: n, part: pt }); if (pt) chips++; }
    }
    return chips && texts ? out : null;
  }
  function origParts(el) {
    if (el.__m2save) return el.__m2save.map(function (x) { return x[1]; });
    return tnodes(el).map(function (n) { return n.nodeValue; });
  }
  /* 글자를 바꿀 자리 = 이 글의 글자 조각(아이콘·굵은 글씨 같은 꾸밈은 그대로) · 여러 조각이면 글자는 못 바꿈(모양만) */
  function tnodes(el) { var a = []; for (var n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && n.nodeValue.trim()) a.push(n); return a; }
  function target(el, depth) {
    depth = depth || 0;
    var a = tnodes(el); if (a.length) return a;
    if (depth > 3) return null;
    var kids = [].filter.call(el.children, function (c) { return norm(c.textContent); });
    return kids.length === 1 ? target(kids[0], depth + 1) : null;
  }
  function editText(el, kind) {   /* 원래 글자(바꾸기 전) */
    if (kind === "ph") return el.hasAttribute("data-m2o") ? el.getAttribute("data-m2o") : norm(el.getAttribute("placeholder"));
    if (el.tagName === "INPUT") return el.hasAttribute("data-m2o") ? el.getAttribute("data-m2o") : norm(el.value);
    if (el.__m2save) return norm(el.__m2save.map(function (x) { return x[1]; }).join(" "));
    var t = target(el); return t ? norm(t.map(function (n) { return n.nodeValue; }).join(" ")) : null;
  }
  function origOf(el, kind) {
    if (el.hasAttribute("data-m2o")) return el.getAttribute("data-m2o");
    if (kind === "ph") return norm(el.getAttribute("placeholder")).slice(0, 280);
    if (el.tagName === "INPUT") return norm(el.value).slice(0, 280);
    return norm(origText(el)).slice(0, 280);
  }
  /* 원래 글씨: 안쪽에서 이미 고친 부분은 그 원래 글씨로 셈(다시 열어도 같은 이름표) */
  function origText(el) {
    var s = "";
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) s += n.nodeValue;
      else if (n.nodeType === 1) s += n.hasAttribute("data-m2o") && n.tagName !== "INPUT" && n.tagName !== "TEXTAREA" ? n.getAttribute("data-m2o") : origText(n);
    }
    return s;
  }
  /* 이름표(자료실 줄 이름) = 묶음 + 원래 글씨. 묶음은 단추 · 안내 글 · 글(제목·소제목·도움말) 세 가지만
     — 글씨 크기·굵기로 정하지 않음(휴대전화 폭·크기 수정 뒤에도 같은 이름표) */
  /* 이 글 자신의 글자(안쪽 색 부분 글자는 빼고) — 앱이 스스로 글자를 바꿨는지 볼 때 씀 */
  function sig(el) {
    var t = el.tagName;
    if (t === "INPUT" || t === "TEXTAREA") return (el.getAttribute("placeholder") || "") + "" + (t === "INPUT" ? el.value : "");
    var s = ""; for (var n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3) s += n.nodeValue;
    if (s.trim()) return s;
    var t = target(el); if (t) return "" + t.map(function (n) { return n.nodeValue; }).join("");
    return "" + noParts(el);
  }
  function noParts(el) { var s = ""; for (var n = el.firstChild; n; n = n.nextSibling) { if (n.nodeType === 3) s += n.nodeValue; else if (n.nodeType === 1 && n.getAttribute("data-m2c") !== "part") s += noParts(n); } return s; }
  function grp(kind) { return kind === "ph" ? "ph" : kind === "btn" ? "btn" : "x"; }
  function keyOf(kind, orig) { return grp(kind) + "|" + orig; }
  /* 저장된 수정과 맞는 글씨인지(계산 없이 빠르게) */
  function savedKind(el, tc) {
    var o = el.getAttribute("data-m2o"), t = el.tagName;
    if (t === "INPUT" || t === "TEXTAREA") {
      if (el.getAttribute("placeholder") != null && edits["ph|" + (o != null ? o : norm(el.getAttribute("placeholder")).slice(0, 280))]) return "ph";
      if (t === "INPUT" && edits["btn|" + (o != null ? o : norm(el.value).slice(0, 280))] && looksButton(el)) return "btn";
      return null;
    }
    if (o == null && !tnodes(el).length && t !== "BUTTON") {   /* 글자 조각이 없는 감싸개는 단추만 */
      if (el.getAttribute("role") !== "button" && t !== "A" && t !== "LABEL") return null;
    }
    var orig = o != null ? o : norm(tc).slice(0, 280);
    if (edits["btn|" + orig] && looksButton(el)) return "btn";
    var x = edits["x|" + orig];
    if (x && (o != null || tnodes(el).length) && !el.closest("svg,select,option,table,[contenteditable]")) return x.kind || "sub";
    return null;
  }
  var CAND = "button,[role=button],input,textarea,a,label,h1,h2,h3,h4,h5,h6,div,p,span,b,strong,li,dt,dd,legend,summary";
  var ver = 0;   /* 저장된 수정·편집 켜기가 바뀌면 다시 판단 */
  function scan() {
    var roots = rootEls(); if (!roots.length) return [];
    var list = [], found = [], v = (editOn ? "e" : "q") + ver;
    roots.forEach(function (r) { if (r !== document.body && r.matches && r.matches(CAND)) list.push(r); Array.prototype.push.apply(list, r.querySelectorAll(CAND)); });
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (el.__m2ui || (el.__m2ui = mine(el) ? 1 : 0)) continue;
      var tc = sig(el);
      if (el.__m2t !== undefined && el.__m2t !== tc && el.__m2w !== tc) {   /* 앱이 스스로 글자를 바꿈 → 내 표시는 버림 */
        el.__m2save = null; if (el.hasAttribute("data-m2o")) el.removeAttribute("data-m2o"); el.__m2w = null; el.__m2v = null; el.__m2orig0 = null;
      }
      var kind = el.__m2k;
      if (el.__m2v !== v || el.__m2t !== tc) {
        kind = savedKind(el, el.hasAttribute("data-m2o") ? "" : (el.__m2orig0 != null ? el.__m2orig0 : origText(el)));
        if (kind && privIn(el)) kind = null;   /* v2.392: 공통 글씨의 수정이 같은 글자의 개인 글에 입혀지지 않게 */
        if (!kind && editOn && !el.hasAttribute("data-m2o") && !typing(el)) kind = classify(el);   /* v2.372: 글 넣는 칸은 새로 점선으로 잡지 않음(이미 저장한 안내 글 수정만 입힘) */
        el.__m2k = kind; el.__m2v = v; el.__m2t = tc;
        if (kind && el.__m2orig0 == null) el.__m2orig0 = origOf(el, kind);   /* 처음 본 글씨(안쪽 색 부분을 고쳐도 바깥 이름표는 그대로) */
      }
      if (!kind) { if (el.hasAttribute("data-m2o")) { restoreText(el, el.getAttribute("data-m2c") || "x", el.getAttribute("data-m2o")); el.removeAttribute("data-m2o"); el.__m2w = el.__m2t = sig(el); el.__m2orig0 = null; el.__m2v = null; later(); }   /* 되돌리기로 저장이 없어진 글자 = 바로 원래 글자로 */
        if (el.hasAttribute("data-m2c")) { el.removeAttribute("data-m2c"); el.removeAttribute("data-m2k"); } continue; }
      if (kind !== "btn" && kind !== "ph" && kind !== "part") { var up = el.parentElement && el.parentElement.closest("[data-m2c]"); if (up && up.getAttribute("data-m2c") !== "btn") continue; }
      var orig = el.hasAttribute("data-m2o") ? el.getAttribute("data-m2o") : (el.__m2orig0 != null ? el.__m2orig0 : origOf(el, kind)); if (!orig) continue;
      var key = keyOf(kind, orig), h = hash(key);
      if (el.getAttribute("data-m2k") !== h) el.setAttribute("data-m2k", h);
      if (el.getAttribute("data-m2c") !== kind) el.setAttribute("data-m2c", kind);
      el.__m2key = key; el.__m2orig = orig;
      found.push(el);
    }
    return found;
  }

  /* ── 2. 저장된 수정 입히기 ── */
  var styleEl = null;
  /* 자료실 값은 정해진 값만 씀(아무 글자나 스타일에 들어가지 않게) */
  function okHex(v) { return /^#[0-9A-Fa-f]{6}$/.test(String(v || "")); }
  function inList(v, list) { for (var i = 0; i < list.length; i++) if (String(list[i][1]) === String(v)) return true; return false; }
  function safe(p) {
    p = p || {}; var o = {};
    if (okHex(p.color)) o.color = p.color;
    if (okHex(p.bg)) o.bg = p.bg;
    if (SIZES.title.concat(SIZES.other).indexOf(Number(p.size)) >= 0) o.size = Number(p.size);
    if (p.gap != null && inList(p.gap, GAPS)) o.gap = String(p.gap);
    if (p.line != null && inList(p.line, LINES)) o.line = String(p.line);
    if (p.bsize != null && inList(p.bsize, BTNS)) o.bsize = Number(p.bsize);
    if (p.wt != null && inList(p.wt, WTS)) o.wt = Number(p.wt);
    if (p.bw != null && inList(p.bw, BWS)) o.bw = Number(p.bw);
    if (p.bx != null && p.bx !== "" && Number(p.bx) >= 0 && Number(p.bx) <= 600) o.bx = Math.round(Number(p.bx));
    if (p.by != null && p.by !== "" && Number(p.by) >= 0 && Number(p.by) <= 120) o.by = Math.round(Number(p.by));
    return o;
  }
  function cssFor(h, kind, p) {
    p = safe(p); if (!/^[0-9a-z]+$/.test(h)) return "";
    var sel = '[data-m2k="' + h + '"]', ph = kind === "ph" ? "::placeholder" : "", any = [], pc = [];
    if (p.color) any.push(sel + ph + "{color:" + p.color + " !important}");
    if (p.bg && kind === "btn") any.push(sel + "{background:" + p.bg + " !important}");
    if (p.size) pc.push(sel + ph + "{font-size:" + p.size + "px !important}");
    var no = ":not(#m2e-0)", hi = sel + no + no + no, lo = sel + no + no;   /* v2.5: 앱이 !important 로 정한 테두리·굵기보다 앞서게 */
    if (p.wt) any.push(hi + ph + (kind === "btn" ? "," + lo + " *" : "") + "{font-weight:" + p.wt + " !important" + (p.wt === 900 ? ";-webkit-text-stroke:.35px currentColor" : "") + "}");   /* 맑은 고딕은 700까지뿐 → 아주 굵게는 글자 선을 조금 더 */
    /* 테두리는 단추 안쪽으로 그림 → 굵게 해도 단추 크기·옆 자리가 그대로 (색·원래 그림자는 tagBorder 가 잰 값) */
    var ctl = kind === "btn" || kind === "ph";   /* 단추·입력 칸 = 자기 테두리 · 그 밖의 글씨 = 글씨를 두르는 테두리 */
    if (p.bw === 0) any.push(hi + (ctl ? "" : "[data-m2bb]") + "{border-color:transparent !important}");
    if (p.bw && ctl) any.push(hi + "[data-m2bt]{border-color:var(--m2bc) !important;box-shadow:inset 0 0 0 var(--m2bi) var(--m2bc),var(--m2bs) !important}" + hi + '[data-m2bt="thin"]{border-width:' + p.bw + "px !important}");
    if (p.bw && !ctl) {
      any.push(hi + "[data-m2br]{position:relative !important}" + hi + "[data-m2bb]{border-color:transparent !important}" + hi + '[data-m2bf="o"]{outline:' + p.bw + "px solid var(--m2bc) !important;outline-offset:2px !important}");
      ["after", "before"].forEach(function (s) {
        any.push(hi + '[data-m2bf="' + s + '"]::' + s + '{content:"" !important;display:block !important;position:absolute !important;box-sizing:border-box !important;left:var(--m2fl) !important;top:var(--m2ft) !important;right:auto !important;bottom:auto !important;width:var(--m2fw) !important;height:var(--m2fh) !important;min-width:0 !important;max-width:none !important;margin:0 !important;padding:0 !important;border:' + p.bw + "px solid var(--m2bc) !important;border-radius:var(--m2fr) !important;background:none !important;box-shadow:none !important;transform:none !important;opacity:1 !important;pointer-events:none}");
      });
    }
    if (p.gap != null && p.gap !== "") pc.push(sel + "{margin-top:" + p.gap + " !important}");
    if (p.line) pc.push(sel + "{line-height:" + p.line + " !important}");
    if (p.bsize && kind === "btn") pc.push(sel + "{height:auto !important;min-height:" + p.bsize + "px !important;padding-left:" + Math.round(p.bsize / 2.7) + "px !important;padding-right:" + Math.round(p.bsize / 2.7) + "px !important}");
    return any.join("") + (pc.length ? "@media " + PC + "{" + pc.join("") + "}" : "");
  }
  function writeCss(extra) {
    if (!styleEl) { styleEl = document.createElement("style"); styleEl.id = "m2e-css"; (document.head || document.documentElement).appendChild(styleEl); }
    var out = "";
    Object.keys(edits).forEach(function (k) {
      var e = edits[k];
      if (e.kind === "pos") { if (!(posPrev && posPrev[k])) out += cssPos(hash(k), e.props || {}); return; }
      if (extra && dlg && dlg.key === k) return; out += cssFor(hash(k), e.kind, e.props || {});
    });
    if (posPrev) Object.keys(posPrev).forEach(function (k) { out += cssPos(hash(k), posPrev[k]); });
    styleEl.textContent = out + (extra || "");
  }
  function setText(el, kind, txt) {
    if (kind === "ph") { if (el.getAttribute("placeholder") !== txt) el.setAttribute("placeholder", txt); return; }
    if (el.tagName === "INPUT") { if (el.value !== txt) el.value = txt; return; }
    if (!el.__m2save) { var t = target(el); if (!t) return; el.__m2save = t.map(function (n) { return [n, n.nodeValue]; }); }
    var sv = el.__m2save, first = sv[0][1], lead = first.match(/^\s*/)[0], tail = sv[sv.length - 1][1].match(/\s*$/)[0];
    var want = sv.length === 1 ? lead + txt + first.match(/\s*$/)[0] : lead + txt + tail;
    if (sv[0][0].nodeValue === want && sv.every(function (x, i) { return i === 0 || x[0].nodeValue === ""; })) return;
    sv[0][0].nodeValue = want; for (var i = 1; i < sv.length; i++) sv[i][0].nodeValue = "";
  }
  function setParts(el, parts) {
    if (!el.__m2save) { var t = tnodes(el); if (!t.length) return; el.__m2save = t.map(function (n) { return [n, n.nodeValue]; }); }
    var sv = el.__m2save; if (sv.length !== parts.length) return;   /* 앱 글 모양이 달라졌으면 글자는 그대로 둠(순서가 섞이지 않게) */
    for (var i = 0; i < sv.length; i++) { var o = sv[i][1], w = o.match(/^\s*/)[0] + String(parts[i]).trim() + o.match(/\s*$/)[0]; if (!String(parts[i]).trim()) w = ""; if (sv[i][0].nodeValue !== w) sv[i][0].nodeValue = w; }
  }
  function restoreText(el, kind, orig) {
    if (kind === "ph") { if (el.getAttribute("placeholder") !== orig) el.setAttribute("placeholder", orig); return; }
    if (el.tagName === "INPUT") { if (el.value !== orig) el.value = orig; return; }
    if (el.__m2save) { el.__m2save.forEach(function (x) { x[0].nodeValue = x[1]; }); el.__m2save = null; }
  }
  /* v2.5 테두리 굵기: 원래 테두리 색·굵기·그림자를 재어 둠. 테두리가 없거나 바탕과 같은 색이라 안 보이면 글자 색으로 */
  function clear0(c) { return !c || c === "transparent" || /^rgba\(.*,\s*0\)$|\/\s*0\)$/.test(c); }
  function tagBorder(el, bw) {
    if (!bw) { if (el.hasAttribute("data-m2bt")) { el.removeAttribute("data-m2bt"); ["--m2bc", "--m2bi", "--m2bs"].forEach(function (k) { el.style.removeProperty(k); }); el.__m2bs = null; } return; }
    if (el.hasAttribute("data-m2bt") && el.style.getPropertyValue("--m2bc")) {
      if (editOn && el.matches(":hover")) return;   /* 편집 중 마우스를 올린 바탕 색은 재지 않음 */
    }
    var tr = el.style.getPropertyValue("transition"), tp = el.style.getPropertyPriority("transition");
    el.style.setProperty("transition", "none", "important"); el.removeAttribute("data-m2bt");
    var cs = getComputedStyle(el), w = cs.borderTopStyle === "none" ? 0 : parseFloat(cs.borderTopWidth) || 0, c = cs.borderTopColor;
    if (!w || clear0(c) || c === cs.backgroundColor) c = cs.color;
    var sh = cs.boxShadow; if (!sh || sh === "none") sh = "0 0 0 0 transparent";
    el.style.setProperty("--m2bc", c); el.style.setProperty("--m2bi", Math.max(0, bw - w) + "px"); el.style.setProperty("--m2bs", sh);
    el.setAttribute("data-m2bt", w > bw ? "thin" : "on"); void cs.borderTopColor;
    if (tr) el.style.setProperty("transition", tr, tp); else el.style.removeProperty("transition");
  }
  /* v2.388 글씨 테두리: 글씨 둘레를 재어 ::after(앱이 쓰고 있으면 ::before)로 겹쳐 그림 → 글씨·옆·아래 자리는 그대로.
     여유(bx·by)는 옆 글씨 · 칸 테두리 · 창 밖에 닿기 전까지만 */
  var framed = [], fprev = null, fsave = false, fro = null, FV = ["--m2bc", "--m2fl", "--m2ft", "--m2fw", "--m2fh", "--m2fr"], FA = ["data-m2bf", "data-m2br", "data-m2bb"];
  function boxed(cs) { return ["Top", "Right", "Bottom", "Left"].every(function (d) { return cs["border" + d + "Style"] !== "none" && parseFloat(cs["border" + d + "Width"]) > 0 && !clear0(cs["border" + d + "Color"]); }); }
  function textRects(node) { var g = document.createRange(); g.selectNodeContents(node); return [].filter.call(g.getClientRects(), function (r) { return r.width > 0.5 && r.height > 0.5; }); }
  function room(el, base, memo) {   /* 네 쪽으로 얼마나 넓힐 수 있나(화면 px) */
    var de = document.documentElement, b = { l: -window.scrollX, t: -window.scrollY }; b.r = b.l + Math.max(de.scrollWidth, de.clientWidth); b.b = b.t + Math.max(de.scrollHeight, de.clientHeight);
    function cut(l, t, r, bt) { b.l = Math.max(b.l, l); b.t = Math.max(b.t, t); b.r = Math.min(b.r, r); b.b = Math.min(b.b, bt); }
    var top = el.parentElement, open = true, hc = null;
    for (var a = el, i = 0; a && a !== document.body && a !== de; a = a.parentElement, i++) {
      var cs = getComputedStyle(a), q = a.getBoundingClientRect(), inl = cs.display === "inline", bx = boxed(cs);
      if (!inl && (cs.overflowX !== "visible" || cs.overflowY !== "visible")) {
        var bl = q.left + (parseFloat(cs.borderLeftWidth) || 0), bt = q.top + (parseFloat(cs.borderTopWidth) || 0), sx = /auto|scroll/.test(cs.overflowX), sy = /auto|scroll/.test(cs.overflowY);
        var hr = sx ? bl - a.scrollLeft + a.scrollWidth : bl + a.clientWidth, hb = sy ? bt - a.scrollTop + a.scrollHeight : bt + a.clientHeight, hl = sx ? bl - a.scrollLeft : bl, ht = sy ? bt - a.scrollTop : bt;
        hc = hc ? { l: Math.max(hc.l, hl), t: Math.max(hc.t, ht), r: Math.min(hc.r, hr), b: Math.min(hc.b, hb) } : { l: hl, t: ht, r: hr, b: hb };
        cut(sx ? bl - a.scrollLeft : bl, sy ? bt - a.scrollTop : bt, sx ? bl - a.scrollLeft + a.scrollWidth : bl + a.clientWidth, sy ? bt - a.scrollTop + a.scrollHeight : bt + a.clientHeight); if (a !== el) open = false;
      }
      if (a !== el && !inl && (bx || !clear0(cs.backgroundColor) || a.tagName === "BUTTON")) { cut(q.left + 2, q.top + 2, q.right - 2, q.bottom - 2); open = false; }
      if (a !== el && open && i < 8) top = a.parentElement || a; else if (a !== el && i <= 8 && !top.contains(a)) top = a;
      if (cs.position === "fixed") { cut(0, 0, window.innerWidth, window.innerHeight); break; }
    }
    if (hc) { var hx = { left: Math.max(base.left, hc.l), top: Math.max(base.top, hc.t), right: Math.min(base.right, hc.r), bottom: Math.min(base.bottom, hc.b) }; if (hx.right - hx.left > 4 && hx.bottom - hx.top > 4) Object.assign(base, hx); }   /* 말줄임(…)처럼 잘린 글은 보이는 만큼만 두름 */
    for (var y = el; y && y !== document.body; y = y.parentElement) { var yq = y.getBoundingClientRect(); if (getComputedStyle(y).display !== "inline" && yq.width >= base.right - base.left + 80) { cut(yq.left - 6, b.t, yq.right + 6, b.b); break; } }   /* 그 글이 놓인 단(왼쪽·오른쪽 단)을 넘지 않게 */
    var got = null; memo.forEach(function (x) { if (x.top === top) got = x.list; });
    if (!got) {   /* 같은 자리의 글씨는 한 번만 잼 */
      got = []; var c = 0, seen = 0, w = document.createTreeWalker(top, NodeFilter.SHOW_TEXT), tn;
      while ((tn = w.nextNode()) && c < 800 && seen++ < 6000) { if (!tn.nodeValue.trim() || !tn.parentElement || /^(SCRIPT|STYLE)$/.test(tn.parentElement.tagName) || mine(tn.parentElement)) continue; var tr = textRects(tn); if (tr.length) { c++; got.push({ n: tn, r: tr }); } }
      [].slice.call(top.querySelectorAll("img,input,button,select,textarea,canvas,svg,iframe,video"), 0, 300).forEach(function (x) { if (mine(x)) return; var q = x.getBoundingClientRect(); if (q.width && q.height) got.push({ n: x, r: [q] }); });
      memo.push({ top: top, list: got });
    }
    var obs = []; got.forEach(function (x) { if (!el.contains(x.n) && !x.n.contains(el)) Array.prototype.push.apply(obs, x.r); });
    var m = { l: base.left - b.l, t: base.top - b.t, r: b.r - base.right, b: b.b - base.bottom };
    obs.forEach(function (o) {
      if (o.top < base.bottom - 2 && o.bottom > base.top + 2) { if (o.left >= base.right - 2) m.r = Math.min(m.r, o.left - base.right - 1); else if (o.right <= base.left + 2) m.l = Math.min(m.l, base.left - o.right - 1); }
    });
    m.obs = obs; return m;
  }
  function frames(list) {
    var old = framed; framed = list.map(function (x) { return x.el; });
    old.concat(framed).forEach(function (el) { FA.forEach(function (k) { el.removeAttribute(k); }); });
    old.forEach(function (el) { if (framed.indexOf(el) < 0) { FV.forEach(function (k) { el.style.removeProperty(k); }); if (!el.getAttribute("style")) el.removeAttribute("style"); el.__m2fr = null; if (fro) fro.unobserve(el); el.__m2ro = 0; } });
    var trs = list.map(function (x) { var t = [x.el, x.el.style.getPropertyValue("transition"), x.el.style.getPropertyPriority("transition")]; x.el.style.setProperty("transition", "none", "important"); return t; }), memo = [];   /* 색이 천천히 바뀌는 중에는 재지 않게 */
    var out = list.map(function (x) {
      var el = x.el, cs = getComputedStyle(el), bd = boxed(cs), q = el.getBoundingClientRect(), base = null;
      if (!q.width || !q.height) return null;
      if (!x.bw) return { el: el, bd: bd, none: true };
      if (bd) base = { left: q.left, top: q.top, right: q.right, bottom: q.bottom };
      else textRects(el).forEach(function (r) { if (!base) base = { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; else { base.left = Math.min(base.left, r.left); base.top = Math.min(base.top, r.top); base.right = Math.max(base.right, r.right); base.bottom = Math.max(base.bottom, r.bottom); } });
      if (!base) return null;
      var k = el.offsetWidth ? q.width / el.offsetWidth : 1; if (!(k > 0.05)) k = 1;
      var px = (x.bx != null ? x.bx : bd ? 0 : 6) * k, py = (x.by != null ? x.by : bd ? 0 : 3) * k, m = room(el, base, memo);
      var f0 = el.getClientRects()[0], ox = f0.left + (parseFloat(cs.borderLeftWidth) || 0) * k, oy = f0.top + (parseFloat(cs.borderTopWidth) || 0) * k;
      var be = getComputedStyle(el, "::before"), af = getComputedStyle(el, "::after"), has = function (z) { return z.content !== "none" && z.content !== "normal"; };
      if (!bd) {   /* 글씨 앞 막대·점은 테두리 밖에 */
        if (parseFloat(cs.borderLeftWidth) > 0 && cs.borderLeftStyle !== "none" && !clear0(cs.borderLeftColor)) m.l = Math.min(m.l, base.left - ox - 1);
        if (has(be) && be.position === "static") m.l = Math.min(m.l, ((/flex|grid/.test(cs.display) ? parseFloat(cs.columnGap) || 0 : 0) + (parseFloat(be.marginRight) || 0)) * k - 2);
        if (cs.display === "list-item") m.l = Math.min(m.l, 3 * k);
      }
      var l = Math.max(0, Math.min(px, m.l)), r = Math.max(0, Math.min(px, m.r)), L = base.left - l, R = base.right + r, mid = (base.top + base.bottom) / 2;
      m.obs.forEach(function (o) { if (o.right <= L + 1 || o.left >= R - 1) return; if (o.bottom > base.bottom && (o.top + o.bottom) / 2 > mid) m.b = Math.min(m.b, o.top - base.bottom); else if (o.top < base.top) m.t = Math.min(m.t, base.top - o.bottom); });
      var t = Math.max(0, Math.min(py, m.t)), b = Math.max(0, Math.min(py, m.b));
      var c = bd && cs.borderTopColor !== cs.backgroundColor ? cs.borderTopColor : cs.color, z = function (v) { return Math.round(v / k * 100) / 100 + "px"; };
      var ab = function (z) { return /absolute|fixed/.test(z.position); }, rel = cs.position === "static";
      var stuck = rel && ((has(be) && ab(be)) || (has(af) && ab(af)) || [].some.call(el.children, function (ch) { return ab(getComputedStyle(ch)); }));   /* 기준 자리를 바꾸면 움직일 것이 있으면 바깥 줄로만 */
      return { el: el, bd: bd, rel: rel, slot: stuck ? "o" : !has(af) ? "after" : !has(be) ? "before" : "o", v: [c, z(L - ox), z(base.top - t - oy), z(R - L), z(base.bottom + b - base.top + t), bd ? cs.borderTopLeftRadius : "5px"], fr: { r: r / k, b: b / k, k: k, bx: Math.round(px / k), by: Math.round(py / k), dx: R - f0.left, dy: base.bottom + b - f0.top } };
    });
    out.forEach(function (o) {
      if (!o) return; if (o.bd) o.el.setAttribute("data-m2bb", ""); if (o.none) return;
      FV.forEach(function (k, i) { o.el.style.setProperty(k, o.v[i]); });
      if (o.rel && o.slot !== "o") o.el.setAttribute("data-m2br", ""); o.el.setAttribute("data-m2bf", o.slot); o.el.__m2fr = o.fr;
    });
    trs.forEach(function (t) { void getComputedStyle(t[0]).borderTopColor; if (t[1]) t[0].style.setProperty("transition", t[1], t[2]); else t[0].style.removeProperty("transition"); });
    if (window.ResizeObserver) { if (!fro) fro = new ResizeObserver(function () { later(); }); framed.forEach(function (el) { if (!el.__m2ro) { el.__m2ro = 1; fro.observe(el); } }); }   /* 숨어 있다 보일 때·폭이 바뀔 때 다시 잼 */
  }
  var applying = false;
  function apply() {
    if (applying) return; applying = true;
    var fl = [];
    try {
      applyPos();
      if (!Object.keys(edits).length && !editOn && !document.querySelector("[data-m2o]")) return;
      var els = scan();
      for (var i = 0; i < els.length; i++) {
        var el = els[i], key = el.__m2key, e = edits[key], kind = el.getAttribute("data-m2c");
        var pr = safe(dlg && dlg.key === key ? dlg.draft : (e && e.props));
        if (kind === "btn" || kind === "ph") tagBorder(el, pr.bw);
        else { if (el.hasAttribute("data-m2bt")) tagBorder(el, 0); if (pr.bw != null) { if (fprev && fprev.key === key) { if (fprev.bx != null) pr.bx = fprev.bx; if (fprev.by != null) pr.by = fprev.by; } fl.push({ el: el, bw: pr.bw, bx: pr.bx, by: pr.by }); } }
        var mineD = dlg && dlg.key === key, want = mineD ? dlg.draft.text : (e && e.props && e.props.text);
        var wantP = mineD ? dlg.draft.parts : (e && e.props && Array.isArray(e.props.parts) ? e.props.parts : null);
        var otext = editText(el, kind);
        var okP = wantP && wantP.length && norm(wantP.join(" ")) && norm(wantP.join(" ")) !== otext;
        if (otext != null && (okP || (want != null && norm(want) && norm(want) !== otext))) {
          if (!el.hasAttribute("data-m2o")) el.setAttribute("data-m2o", el.__m2orig);
          if (okP) setParts(el, wantP); else setText(el, kind, want);
          el.__m2w = el.__m2t = sig(el);
        } else if (el.hasAttribute("data-m2o")) {
          restoreText(el, kind, el.getAttribute("data-m2o"));
          el.removeAttribute("data-m2o"); el.__m2w = el.__m2t = sig(el);
        }
      }
    } finally { try { if (fl.length || framed.length) frames(fl); } finally { applying = false; } }
  }
  var raf = 0;
  function later() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; apply(); }); }
  function setEdits(rows) {
    var n = {}; (rows || []).forEach(function (r) { if (r && r.ekey) n[r.ekey] = { kind: r.kind, orig: r.orig, props: r.props || {}, at: r.updated_at }; });
    edits = n; ver++; writeCss(dlg ? previewCss() : ""); later();
  }

  /* ── 3. 매물ON 창고 (background.js → CloudSync.uiEdits) ── */
  async function bg(op, data) {
    if (op === "save") { await loadSrc(); guard(data); }   /* v2.392: 개인 글은 저장하는 자리에서도 막음 */
    return new Promise(function (res, rej) {
      var m = Object.assign({ type: "maemulon-ui-edits", op: op, page: PAGE }, data || {});
      try {
        var send = EXT ? function (cb) { chrome.runtime.sendMessage(EXT, m, cb); } : function (cb) { chrome.runtime.sendMessage(m, cb); };
        send(function (r) {
          if (chrome.runtime.lastError || !r) { rej(new Error("매물ON이 응답하지 않습니다. 창을 닫았다가 다시 열어 보세요.")); return; }
          if (!r.ok) { rej(new Error(r.why || "저장하지 못했습니다.")); return; }
          res(r);
        });
      } catch (e) { rej(new Error("매물ON이 새로 고쳐졌습니다. 창을 닫았다가 다시 열어 보세요.")); }
    });
  }
  function loadCache() { try { var c = JSON.parse(localStorage.getItem(CACHE) || "null"); if (c && Array.isArray(c.rows)) setEdits(c.rows); } catch (e) {} }
  function saveCache(rows) { try { localStorage.setItem(CACHE, JSON.stringify({ at: Date.now(), rows: rows })); } catch (e) {} }
  async function loadFresh() {
    try { var r = await bg("load"); if (Array.isArray(r.rows)) { saveCache(r.rows); setEdits(r.rows); } } catch (e) { /* 로그인 전·인터넷이 끊겨도 이 기기 사본으로 보임 */ }
  }
  /* 저장·되돌리기 = 창고에서 받은 새 목록으로 바꿔 낌 */
  function took(r) { if (Array.isArray(r.rows)) { var n = {}; r.rows.forEach(function (x) { if (x && x.ekey) n[x.ekey] = { kind: x.kind, orig: x.orig, props: x.props || {}, at: x.updated_at }; }); edits = n; ver++; saveCache(rowsNow()); } return r; }
  function rowsNow() { return Object.keys(edits).map(function (k) { var e = edits[k]; return { ekey: k, kind: e.kind, orig: e.orig, props: e.props, updated_at: e.at }; }); }

  /* ── 4. 관리자 확인 · [✏️ 편집] 단추 ── */
  var bar = null;
  function pcWide() { return window.innerWidth >= 600 || location.protocol === "chrome-extension:"; }   /* v2.372: 매물ON 창(로그인 480 폭 등)은 PC 크롬에서만 열리니 폭과 상관없이 */
  async function checkAdmin() {
    var was = isAdmin;
    try { isAdmin = !!(await bg("who")).admin; } catch (e) { isAdmin = false; }
    if (was && !isAdmin && editOn) setEdit(false);
    drawBar();
  }
  /* v2.3: 화면 안에 열린 앱(같은 주소 iframe)에 [✏️ 편집]이 따로 있으면 바깥 단추는 숨김 (두 개가 겹쳐 헷갈리지 않게) */
  function innerHas() {
    var fs = document.querySelectorAll("iframe");
    for (var i = 0; i < fs.length; i++) {
      var r = fs[i].getBoundingClientRect(); if (r.width < 200 || r.height < 150 || (fs[i].checkVisibility && !fs[i].checkVisibility({ visibilityProperty: true, opacityProperty: true }))) continue;
      try { var w = fs[i].contentWindow; if (w && w.M2Edit && w.document.querySelector(".m2e-bar") && w.getComputedStyle(w.document.querySelector(".m2e-bar")).display !== "none") return true; } catch (e) {}
    }
    return false;
  }
  function placeBar() {
    if (!bar || !AVOID) return;
    var b = 14, x = document.querySelector(AVOID);
    if (x) { var r = x.getBoundingClientRect(); if (r.width && r.height && getComputedStyle(x).visibility !== "hidden" && r.left < innerWidth - 14 - 60 && r.right > innerWidth - 300 && r.bottom > innerHeight - 60) b = Math.max(14, Math.round(innerHeight - r.top + 8)); }
    if (b + 40 > innerHeight) b = 14;
    bar.style.bottom = b + "px";
    dodge();
  }
  /* v2.372: [✏️ 편집]이 화면의 단추·글 칸([수정]·[저장] 등)을 덮으면 왼쪽 아래로 비켜 남 (사장님 PC에서 [수정] 대신 [편집]이 눌려 글이 안 들어가던 일) */
  function covers() {
    if (!bar || bar.style.display === "none") return false;
    var r = bar.getBoundingClientRect(); if (!r.width) return false;
    var pts = [];   /* 띠 전체를 촘촘히(가로 16·세로 3줄) 살핌 */
    for (var yy = r.top + 3; yy <= r.bottom - 3; yy += Math.max(4, (r.height - 6) / 2)) for (var xx = r.left + 3; xx <= r.right - 3; xx += 16) pts.push([xx, yy]);
    var old = bar.style.pointerEvents; bar.style.pointerEvents = "none";
    try {
      for (var i = 0; i < pts.length; i++) {
        var els = document.elementsFromPoint(pts[i][0], pts[i][1]);
        for (var j = 0; j < els.length; j++) { var el = els[j]; if (mine(el)) continue; if (el.closest && el.closest("button,a,input,textarea,select,[role=button],iframe")) return true; break; }
      }
    } finally { bar.style.pointerEvents = old; }
    return false;
  }
  function dodge() {
    if (!bar) return;
    var tip = bar.querySelector(".m2e-tip");
    bar.style.left = ""; bar.style.right = ""; if (tip) tip.style.display = "";
    if (bar.style.display === "none" || (CFG && ROOTSEL) || !covers()) return;
    if (!AVOID) bar.style.bottom = "";   /* 늘 처음 자리에서 다시 따짐(한 번 비킨 뒤 그대로 떠 있지 않게) */
    var base = bar.style.bottom;
    var tries = [function () {}, function () { if (tip) tip.style.display = "none"; }];
    for (var i = 0; i < tries.length; i++) {
      tries[i]();
      bar.style.left = ""; bar.style.right = ""; bar.style.bottom = base; if (!covers()) return;
      bar.style.right = "auto"; bar.style.left = "14px"; if (!covers()) return;
      bar.style.left = ""; bar.style.right = "";
      for (var up = 56; up < innerHeight - 60; up += 44) { bar.style.bottom = up + "px"; if (!covers()) return; }
    }
    bar.style.bottom = base;   /* 비킬 자리가 없으면 원래 자리(편집 끄기 단추는 늘 보임) */
  }
  var barT = 0;
  function barTick() { if (isAdmin && pcWide()) drawBar(); else { clearInterval(barT); barT = 0; } }
  function drawBar() {
    var show = isAdmin && pcWide() && !innerHas() && !!rootEl() && !document.documentElement.hasAttribute("data-m2e-off");   /* v2.372: 앱이 잠시 끄라고 하면(파란 번호 창 [중개사 2]·[매물 수정]) 숨김 */
    if (show && !barT) barT = setInterval(barTick, 700);
    if (isAdmin && pcWide() && !show && !barT) barT = setInterval(barTick, 700);
    if (!show) { if (bar) bar.style.display = "none"; if (editOn) setEdit(false); return; }
    if (!bar) {
      bar = document.createElement("div"); bar.className = "m2e-ui m2e-bar";
      bar.innerHTML = '<span class="m2e-tip">☞. 점선 글씨를 클릭하면 수정 창이 열립니다 · 다른 화면으로 가려면 [편집 끄기] 뒤 이동</span>' +
        '<button type="button" class="m2e-b" data-m2a="list">📋 수정 목록</button><button type="button" class="m2e-b m2e-main" data-m2a="toggle">✏️ 편집</button>';
      document.body.appendChild(bar);
      bar.addEventListener("click", function (e) {
        var b = e.target.closest("[data-m2a]"); if (!b) return;
        if (b.getAttribute("data-m2a") === "toggle") setEdit(!editOn); else openList();
      });
    }
    bar.style.display = "";
    bar.classList.toggle("on", editOn);
    var tg = bar.querySelector('[data-m2a="toggle"]'), tt = editOn ? "✏️ 편집 끄기" : "✏️ 편집"; if (tg.textContent !== tt) tg.textContent = tt;   /* 새 눈 1: 같은 글자는 다시 쓰지 않음 (0.7초마다 화면 감시가 깨지 않게) */
    if (AVOID) placeBar(); else dodge();   /* v2.372: 글자·켜짐이 정해진 뒤 자리 잡기 */
  }
  function setEdit(on) {
    editOn = !!on && isAdmin && pcWide();
    document.documentElement.classList.toggle("m2e-on", editOn); ver++;
    if (!editOn && dlg) closeDlg();
    if (!editOn) { clearSel(); hideHandle(); closeIcon(); }
    if (editOn) apply();
    if (bar) drawBar();
  }

  /* v2.386: 꺼진(흐린) 단추([목록] 지금 화면 · 삭제 창 [삭제])는 크롬이 클릭을 알려 주지 않음 → 편집 중에만 클릭을 지나가게 하고(아래 CSS) 그 자리의 꺼진 단추를 찾음 */
  function offAt(e) {
    if (e.clientX == null) return null;
    var t = e.target, L = t && t.querySelectorAll ? t.querySelectorAll("button[data-m2c]:disabled,input[data-m2c]:disabled") : [];
    for (var i = 0; i < L.length; i++) { var r = L[i].getBoundingClientRect(); if (r.width && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom && !mine(L[i]) && !typing(L[i])) return L[i]; }
    return null;
  }
  /* 편집 중에는 점선 글씨 클릭 = 수정 창 (앱 단추가 움직이지 않게 먼저 가로챔) */
  function hit(e) {
    if (!editOn || dlg || mine(e.target) || typing(e.target)) return null;
    var el = e.target.closest && e.target.closest("[data-m2c]"), off = offAt(e);
    if (off) return off;
    return el && !mine(el) ? el : null;
  }
  /* v2.5: 편집 중 클릭은 앱보다 먼저 받음 — 첫 화면은 앱이 단추 클릭을 먼저 가져가 메뉴·앱이 열리고 수정 창이 안 떴음.
     앱이 window 에서 받는 화면(첫 화면)은 머리에 한 줄(__m2eEarly)을 두어 그 자리를 씀 */
  function early(ev, fn) { if (window.__m2eEarly && window.__m2eEarly[ev] !== undefined) window.__m2eEarly[ev] = fn; else window.addEventListener(ev, fn, true); }
  ["pointerdown", "mousedown", "pointerup", "mouseup", "focusin"].forEach(function (ev) {
    early(ev, function (e) { if (hit(e)) { if (ev === "pointerdown") mqDown(e); else if (ev === "pointerup") mqEnd(e); /* 네모 선택은 점선 글씨 위에서 시작·끝나도 됨 */ e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); } });
  });
  early("click", function (e) {
    if (editOn && !dlg && !mine(e.target)) {
      if (eatNext && Date.now() - eatNext < 700) { eatNext = 0; e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); return; }
      if (e.shiftKey) { var tg = selTarget(offAt(e) || e.target); if (tg) { e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); toggleSel(tg); return; } }
      var ic = iconOf(e.target);
      if (ic) { e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); openIcon(ic); return; }
    }
    var el = hit(e); if (!el) return;
    e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    if (el.blur) el.blur();
    openDlg(el);
  });

  /* ── 5. 편집 창 (정중앙 · [되돌리기] 왼쪽 아래 · [닫기][저장] 오른쪽 아래) ── */
  var mask = null, box = null;
  function previewCss() { if (!dlg) return ""; return cssFor(hash(dlg.key), dlg.kind, dlg.draft); }
  function same(el) { return document.querySelectorAll('[data-m2k="' + hash(el.__m2key) + '"]').length; }
  function steps(name, list, cur) {
    return list.map(function (x) { var v = x[1], on = String(cur == null ? "" : cur) === String(v); return '<button type="button" class="m2e-s' + (on ? " on" : "") + '" data-m2p="' + name + '" data-v="' + esc(v) + '">' + esc(x[0]) + "</button>"; }).join("");
  }
  function swatches(name, list, cur) {
    return '<button type="button" class="m2e-s' + (!cur ? " on" : "") + '" data-m2p="' + name + '" data-v="">원래</button>' +
      list.map(function (x) { var on = String(cur || "").toUpperCase() === x[1]; return '<button type="button" class="m2e-c' + (on ? " on" : "") + '" data-m2p="' + name + '" data-v="' + x[1] + '" title="' + esc(x[0] + " " + x[1]) + '" aria-label="' + esc(x[0]) + '" style="background:' + x[1] + '"></button>'; }).join("");
  }
  function body() {
    var d = dlg.draft, k = dlg.kind, n = same(dlg.el), saved = edits[dlg.key];
    var sizes = (k === "title" ? SIZES.title : SIZES.other).map(function (s) { return [String(s), s]; });
    var kl = k === "help" && !/^☞/.test(dlg.orig) ? "설명 글" : KIND[k];
    var h = '<div class="m2e-tag">' + esc(NAME) + " · " + esc(kl) + " · 원래 글씨 「" + esc(dlg.orig.length > 60 ? dlg.orig.slice(0, 60) + "…" : dlg.orig) + "」" + (n > 1 ? ' · <b>지금 화면에 같은 글씨 ' + n + "곳</b>" : "") + "</div>" + '<div class="m2e-help">☞. 이 화면(' + esc(NAME) + ') 안의 같은 글씨는 다른 메뉴·창에 있어도 모두 함께 바뀝니다</div>';
    if (dlg.segs) h += '<div class="m2e-h">글자</div><div class="m2e-segs"></div><div class="m2e-help">☞. 색이 다른 부분(테두리 상자)은 그대로 둡니다 · 그 부분은 화면에서 따로 클릭해 글자·색을 수정합니다</div>';
    else if (dlg.otext != null) h += '<div class="m2e-h">글자</div><textarea class="m2e-t" rows="' + (dlg.otext.length > 40 ? 3 : 2) + '" maxlength="2000">' + esc(d.text != null ? d.text : dlg.otext) + "</textarea>";
    else h += '<div class="m2e-help">☞. 이 글은 여러 조각이라 글자는 여기서 수정할 수 없습니다 · 안쪽 글씨를 클릭하면 그 글자를 수정합니다</div>';
    h += '<div class="m2e-h">글자 색</div><div class="m2e-row">' + swatches("color", COLORS, d.color) + "</div>";
    if (k === "btn") h += '<div class="m2e-h">단추 바탕 색</div><div class="m2e-row">' + swatches("bg", BGS, d.bg) + "</div>";
    h += '<div class="m2e-h">글씨 크기</div><div class="m2e-row">' + steps("size", [["원래", ""]].concat(sizes), d.size) + "</div>";
    h += '<div class="m2e-h">글씨 굵기</div><div class="m2e-row">' + steps("wt", [["원래", ""]].concat(WTS), d.wt) + "</div>";
    if (k === "btn") h += '<div class="m2e-h">단추 크기 (높이)</div><div class="m2e-row">' + steps("bsize", [["원래", ""]].concat(BTNS), d.bsize) + "</div>";
    h += '<div class="m2e-h">테두리 굵기</div><div class="m2e-row">' + steps("bw", [["원래", ""]].concat(BWS), d.bw) + "</div>";
    if (k === "btn") h += '<div class="m2e-help m2e-hs">☞. 단추 테두리의 크기는 단추 크기와 같습니다 · 세로는 「단추 크기 (높이)」' + (dlg.pkey ? ", 가로는 「안쪽 여백」" : "") + "에서 선택합니다</div>";
    else if (k === "ph") h += '<div class="m2e-help m2e-hs">☞. 가로·세로 크기는 입력 칸 오른쪽 아래 주황 손잡이를 끌어 조정합니다</div>';
    else {
      var free = function (list, v) { return v == null || inList(v, list) ? list : list.concat([["끌어서 " + v, v]]); };
      h += '<div class="m2e-h">테두리 크기</div><div class="m2e-row"><span class="m2e-dl">가로</span>' + steps("bx", [["원래", ""]].concat(free(BXS, d.bx)), d.bx) + '</div><div class="m2e-row m2e-r2"><span class="m2e-dl">세로</span>' + steps("by", [["원래", ""]].concat(free(BYS, d.by)), d.by) + "</div>";
      h += '<div class="m2e-help m2e-hs">☞. 저장한 뒤 화면에서 테두리 오른쪽 아래 주황 손잡이를 끌어도 됩니다 · 옆 글씨에 닿으면 멈춥니다 · 휴대전화에도 적용됩니다</div>';
    }
    if (dlg.pkey) {
      var pd = dlg.pdraft || {};
      h += '<div class="m2e-h">이 단추 하나만 (PC 화면)</div><div class="m2e-sub">안쪽 여백</div><div class="m2e-row">' + psteps("pl", [["원래", ""], ["좁게 4", "4"], ["보통 8", "8"], ["넓게 12", "12"], ["아주 넓게 16", "16"]], pd.pl) + "</div>";
      h += '<div class="m2e-sub">그림-글씨 간격</div><div class="m2e-row">' + psteps("gp", [["원래", ""], ["붙임 0", "0"], ["3", "3"], ["6", "6"], ["10", "10"]], pd.gp) + "</div>";
      h += '<div class="m2e-help">☞. 단추 크기는 단추 오른쪽 아래 주황 손잡이를 끌어 조정합니다 · 그림은 그림을 클릭해 조정합니다</div>';
    }
    h += '<div class="m2e-h">위 여백</div><div class="m2e-row">' + steps("gap", [["원래", ""]].concat(GAPS), d.gap) + "</div>";
    if (k !== "btn" && k !== "ph") h += '<div class="m2e-h">줄 간격 (두 줄 이상일 때)</div><div class="m2e-row">' + steps("line", [["원래", ""]].concat(LINES), d.line) + "</div>";
    h += '<div class="m2e-help">☞. 크기·여백·줄 간격·단추 크기는 PC 화면에만 적용됩니다 (휴대전화는 원래대로)</div>';
    h += '<div class="m2e-warn" hidden></div>';
    h += '<div class="m2e-foot"><button type="button" class="m2e-b" data-m2a="undo"' + (saved || (dlg.pkey && edits[dlg.pkey]) ? "" : " disabled") + ' title="저장한 것을 한 단계 앞 모양으로 (맨 앞은 원래 모양)">↩ 되돌리기</button><span class="m2e-sp"></span><button type="button" class="m2e-b" data-m2a="close">닫기</button><button type="button" class="m2e-b m2e-main" data-m2a="save">저장</button></div>';
    return h;
  }
  function draw() {
    box.querySelector(".m2e-bd").innerHTML = body();
    var sg = box.querySelector(".m2e-segs");
    if (sg && dlg.segs) {
      var op = origParts(dlg.el), cur = dlg.draft.parts || (dlg.draft.text != null && op.length === 1 ? [dlg.draft.text] : null);
      dlg.segs.forEach(function (x) {
        if (x.chip) {
          var c = document.createElement("span"), cs = getComputedStyle(x.chip);
          c.className = x.part ? "m2e-chip" : "m2e-chip m2e-chip0"; c.textContent = norm(x.chip.textContent); c.style.color = cs.color; c.style.fontWeight = cs.fontWeight; c.title = x.part ? "색이 다른 부분 — 화면에서 따로 클릭해 수정" : "이 창에서는 바뀌지 않는 글";
          sg.appendChild(c);
        } else {
          var t = document.createElement("textarea"); t.className = "m2e-t m2e-tp"; t.maxLength = 2000; t.setAttribute("data-i", x.i);
          var v = cur && cur[x.i] != null ? cur[x.i] : norm(op[x.i] || ""); t.value = norm(v); t.rows = t.value.length > 34 ? 2 : 1;
          sg.appendChild(t);
        }
      });
    }
    writeCss(previewCss()); apply();
  }
  function ensureBox() {
    if (box) return;
    mask = document.createElement("div"); mask.className = "m2e-ui m2e-mask";
    box = document.createElement("div"); box.className = "m2e-ui m2e-dlg"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
    box.innerHTML = '<div class="m2e-hd"><span>✏️ 글씨 수정</span><button type="button" class="m2e-x" data-m2a="close" title="닫기">×</button></div><div class="m2e-bd"></div>';
    document.body.appendChild(mask); document.body.appendChild(box);
    mask.addEventListener("click", function () { closeDlg(); });
    box.addEventListener("click", function (e) {
      var pp = e.target.closest("[data-m2pp]");
      if (pp && dlg) { var pn = pp.getAttribute("data-m2pp"), pv = pp.getAttribute("data-v"); dlg.pdraft = Object.assign({}, dlg.pdraft || {}); if (pv === "") delete dlg.pdraft[pn]; else dlg.pdraft[pn] = Number(pv); if (pn === "pl") { if (pv === "") delete dlg.pdraft.pr; else dlg.pdraft.pr = Number(pv); } keepText(); posPrev = {}; posPrev[dlg.pkey] = dlg.pdraft; applyPos(true); draw(); return; }
      var p = e.target.closest("[data-m2p]");
      if (p) { var name = p.getAttribute("data-m2p"), v = p.getAttribute("data-v"); dlg.draft[name] = v === "" ? null : (/^(size|bsize|wt|bw|bx|by)$/.test(name) ? Number(v) : v);
        if (name === "bw" && !dlg.draft.bw) dlg.draft.bx = dlg.draft.by = null;   /* 테두리를 없애면 크기도 원래대로 */
        if (/^b[xy]$/.test(name) && v !== "" && !dlg.draft.bw) { var ec = getComputedStyle(dlg.el); dlg.draft.bw = Math.max(1, Math.min(3, Math.round(parseFloat(ec.borderTopWidth)) || 1)); }   /* 테두리가 없는데 크기를 선택하면 굵기 1부터 보이게 */
        dlg.warned = false; keepText(); draw(); return; }
      var a = e.target.closest("[data-m2a]"); if (!a) return;
      var act = a.getAttribute("data-m2a");
      if (act === "close") closeDlg(); else if (act === "save") save(); else if (act === "undo") undo();
    });
    box.addEventListener("input", function (e) { if (e.target.classList.contains("m2e-t")) { keepText(); dlg.warned = false; writeCss(previewCss()); apply(); } });
    /* 창 끌어 옮기기 (머리 줄) */
    var drag = null;
    box.querySelector(".m2e-hd").addEventListener("pointerdown", function (e) { if (e.target.closest("button")) return; var r = box.getBoundingClientRect(); drag = { x: e.clientX - r.left, y: e.clientY - r.top }; box.style.transform = "none"; box.style.left = r.left + "px"; box.style.top = r.top + "px"; });
    document.addEventListener("pointermove", function (e) { if (!drag) return; box.style.left = Math.max(0, Math.min(window.innerWidth - 60, e.clientX - drag.x)) + "px"; box.style.top = Math.max(0, Math.min(window.innerHeight - 40, e.clientY - drag.y)) + "px"; });
    document.addEventListener("pointerup", function () { drag = null; });
  }
  function keepText() {
    if (dlg && dlg.segs) {
      var tas = box.querySelectorAll(".m2e-tp"); if (!tas.length) return;
      var vals = [].map.call(tas, function (t) { return t.value.replace(/\s+$/, ""); });
      var same = norm(vals.join(" ")) === dlg.otext;
      if (vals.length === 1) { dlg.draft.text = same ? null : vals[0]; dlg.draft.parts = null; }
      else { dlg.draft.parts = same ? null : vals; dlg.draft.text = null; }
      return;
    }
    var t = box.querySelector(".m2e-t"); if (t) { var v = t.value.replace(/\s+$/, ""); dlg.draft.text = norm(v) === dlg.otext ? null : v; }
  }
  function openDlg(el) {
    if (srcTx == null) { loadSrc().then(function () { if (editOn && !dlg && !listOpen && el.isConnected) openDlg(el); }, function () { toast("☞. 화면 글씨를 확인하지 못했습니다. 창을 닫았다가 다시 열어 보세요."); }); return; }
    if (isPublic(el, el.getAttribute("data-m2c"))) okKeys[el.__m2key] = 1;
    else if (!edits[el.__m2key]) { toast("☞. " + NOTPUB); return; }   /* 이미 수정한 글은 창이 열려야 [되돌리기]를 쓸 수 있음 · 저장은 guard 가 막음 */
    if (fsave) { toast("저장하는 중입니다 · 잠시 뒤 다시 클릭하세요"); return; }
    ensureBox();
    var key = el.__m2key, kind = el.getAttribute("data-m2c"), saved = edits[key];
    var props = saved && saved.props ? saved.props : {};
    dlg = { el: el, key: key, kind: kind, orig: el.__m2orig, otext: editText(el, kind), segs: kind === "ph" ? null : segsOf(el), draft: {
      parts: Array.isArray(props.parts) ? props.parts.slice() : null, text: props.text != null ? props.text : null, color: props.color || null, bg: props.bg || null, size: props.size || null, gap: props.gap != null ? props.gap : null, line: props.line || null, bsize: props.bsize || null, wt: props.wt || null, bw: props.bw != null ? props.bw : null, bx: props.bx != null ? props.bx : null, by: props.by != null ? props.by : null } };
    var bEl = kind === "btn" ? el : el.closest("button,[role=button]");   /* 단추 안 글씨를 클릭해도 그 단추 하나의 여백·간격 */
    if (bEl && !mine(bEl)) { var pk = posKey(bEl); if (pk) { dlg.pkey = pk; dlg.plabel = labelOf(bEl); dlg.pdraft = Object.assign({}, edits[pk] && edits[pk].props || {}); } }
    if (dlg.segs && dlg.draft.text != null && !dlg.draft.parts) {   /* v1.0에서 한 칸으로 저장한 글: 보이는 그대로 칸에 */
      var tc = dlg.segs.filter(function (x) { return !x.chip; }).length;
      if (tc > 1) { dlg.draft.parts = [dlg.draft.text]; for (var j = 1; j < tc; j++) dlg.draft.parts.push(""); dlg.draft.text = null; }
    }
    hideHandle(); closeIcon(); if (tb) tb.style.display = "none";
    box.style.left = "50%"; box.style.top = "50%"; box.style.transform = "translate(-50%,-50%)";
    mask.classList.add("show"); box.classList.add("show");
    draw();
    try { var st = Object.assign({}, history.state || {}); st.m2e = 1; history.pushState(st, "", location.href); dlg.pushed = true; } catch (e) {}   /* 크롬 [뒤로] = 이 창만 닫힘 */
    var t = box.querySelector(".m2e-t"); if (t) setTimeout(function () { t.focus(); }, 0);
  }
  function closeDlg(fromBack) {
    if (!dlg) return;
    var pushed = dlg.pushed;
    dlg = null; posPrev = null; if (sel.length) drawTb();
    if (box) { box.classList.remove("show"); mask.classList.remove("show"); }
    writeCss(""); apply();
    if (pushed && !fromBack && history.state && history.state.m2e) { ownBack++; history.back(); }
  }
  /* 크롬 [뒤로]: 이 창이 쌓은 한 칸은 여기서 처리하고 앱(뒤로 도구)에는 넘기지 않음 */
  window.addEventListener("popstate", function (e) {
    if (ownBack > 0) { ownBack--; e.stopImmediatePropagation(); return; }
    if (dlg && dlg.pushed) { e.stopImmediatePropagation(); closeDlg(true); }
    else if (listOpen && listPushed) { e.stopImmediatePropagation(); closeList(true); }
  }, true);
  document.addEventListener("keydown", function (e) { if (e.key !== "Escape" || (!dlg && !listOpen)) return; e.preventDefault(); e.stopImmediatePropagation(); if (dlg) closeDlg(); else closeList(); }, true);

  function warn(msg, bad) { var w = box.querySelector(".m2e-warn"); if (!w) return; w.hidden = !msg; w.innerHTML = msg || ""; w.classList.toggle("bad", !!bad); }
  async function loadTerms() {
    if (terms) return terms;
    try { var r = await fetch(HERE + "m2edit-terms.json", { cache: "no-cache" }); var j = await r.json(); terms = j.list || []; } catch (e) { terms = []; }
    return terms;
  }
  async function termHits(text) {
    var list = await loadTerms(), out = [];
    list.forEach(function (x) {
      var re = null; try { re = x.p ? new RegExp(x.p, "u") : null; } catch (e) {}
      if (re ? re.test(text) : text.indexOf(x.m) >= 0) out.push("「" + x.m + "」 → 「" + x.r + "」");
    });
    return out;
  }
  function cleanProps(d) {
    var p = {}; ["text", "color", "bg", "size", "gap", "line", "bsize", "wt", "bw", "bx", "by"].forEach(function (k) { if (d[k] != null && d[k] !== "") p[k] = d[k]; });
    if (Array.isArray(d.parts) && d.parts.length) { p.parts = d.parts.slice(0, 30).map(function (x) { return String(x).slice(0, 2000); }); delete p.text; }
    return p;
  }
  async function save() {
    keepText();
    var d = dlg, props = cleanProps(d.draft);
    if (d.pkey) {
      var sk = function (o) { return JSON.stringify(o, Object.keys(o).sort()); };
      var before = sk(safePos(edits[d.pkey] && edits[d.pkey].props || {})), now = sk(safePos(d.pdraft || {}));
      if (before !== now) { try { warn("저장하는 중…"); await saveRow(d.pkey, "pos", d.plabel, safePos(d.pdraft || {})); } catch (e) { warn("☞. " + esc(e.message || "저장하지 못했습니다."), true); return; } }
    }
    var allText = props.parts ? props.parts.join(" ") : props.text;
    if (allText != null) {
      if (!norm(allText)) { warn("☞. 글자가 비어 있습니다. 글자를 넣거나 [닫기]를 클릭하세요.", true); return; }
      if (!d.warned) { var hits = await termHits(allText); if (hits.length) { d.warned = true; warn("☞. 쓰지 않을 말이 있습니다: " + esc(hits.join(" · ")) + "<br>☞. 고쳐서 [저장]하거나, 그대로 두려면 [저장]을 한 번 더 클릭하세요.", true); return; } }
    }
    warn("저장하는 중…");
    try {
      if (!Object.keys(props).length && !edits[d.key]) { closeDlg(); writeCss(""); apply(); toast("저장했습니다 · 모든 사용자 화면에 바로 보입니다"); return; }
      var r = took(await bg("save", { ekey: d.key, kind: d.kind, orig: d.orig, props: props }));
      closeDlg(); writeCss(""); apply(); toast("저장했습니다 · 모든 사용자 화면에 바로 보입니다" + (r.failed ? " (" + r.failed + "곳은 다음에 다시)" : ""));
    } catch (e) { warn("☞. " + esc(e.message || "저장하지 못했습니다."), true); }
  }
  async function undo() {
    var d = dlg; warn("되돌리는 중…");
    try {
      var pe = d.pkey && edits[d.pkey], te = edits[d.key];
      if (pe && (!te || String(pe.at || "") >= String(te.at || ""))) { await undoRow(d.pkey); closeDlg(); writeCss(""); apply(); return; }
      var r = took(await bg("undo", { ekey: d.key }));
      toast(r.state === "prev" ? "앞 모양으로 되돌렸습니다" : "원래 모양으로 되돌렸습니다");
      closeDlg(); writeCss(""); apply();
    } catch (e) { warn("☞. " + esc(e.message || "되돌리지 못했습니다."), true); }
  }

  /* ── 6. 수정 목록 (관리자만 · 나중에 Claude가 프로그램 파일에 옮겨 굳힐 때 씀) ── */
  function describe(p) {
    var a = [];
    if (p.text != null) a.push("글자 「" + p.text + "」");
    if (p.parts) a.push("글자 「" + p.parts.join(" … ") + "」");
    if (p.w != null) a.push("가로 " + p.w); if (p.h != null) a.push("세로 " + p.h);
    if (p.pl != null) a.push("안쪽 여백 " + p.pl); if (p.gp != null) a.push("그림-글씨 간격 " + p.gp);
    if (p.ml) a.push("줄 맞춤 " + p.ml); if (p.mr) a.push("간격 " + p.mr); if (p.isz) a.push("그림 " + p.isz + "%");
    if (p.color) a.push("색 " + (COLORS.filter(function (c) { return c[1] === p.color; })[0] || [p.color])[0]);
    if (p.bg) a.push("바탕 " + (BGS.filter(function (c) { return c[1] === p.bg; })[0] || [p.bg])[0]);
    if (p.size) a.push("크기 " + p.size);
    if (p.bsize) a.push("단추 높이 " + p.bsize);
    if (p.wt) a.push("글씨 굵기 " + (WTS.filter(function (g) { return g[1] === Number(p.wt); })[0] || [p.wt])[0]);
    if (p.bw != null) a.push("테두리 굵기 " + (BWS.filter(function (g) { return g[1] === Number(p.bw); })[0] || [p.bw])[0]);
    if (p.bx != null) a.push("테두리 가로 " + (BXS.filter(function (g) { return g[1] === Number(p.bx); })[0] || [p.bx])[0]);
    if (p.by != null) a.push("테두리 세로 " + (BYS.filter(function (g) { return g[1] === Number(p.by); })[0] || [p.by])[0]);
    if (p.gap != null) a.push("위 여백 " + (GAPS.filter(function (g) { return g[1] === p.gap; })[0] || [p.gap])[0]);
    if (p.line) a.push("줄 간격 " + Math.round(p.line * 100) + "%");
    return a.join(" · ");
  }
  function when(at) { var d = new Date(at || ""); if (isNaN(d)) return ""; function z(n) { return (n < 10 ? "0" : "") + n; } return (d.getMonth() + 1) + "-" + z(d.getDate()) + " " + z(d.getHours()) + ":" + z(d.getMinutes()); }
  /* v2.392: 「개인 글로 보이는 줄」 — 화면 이름과 개수만 보이고, 내용은 클릭해야 보임. 삭제하지 않음 */
  var SCREENS = { mon_list: "목록 창", mon_edit: "매물 정보 수정 창", mon_report: "매물 보고서 창", mon_reco: "나의 추천매물 창", mon_cust: "고객 관리 창", mon_delete: "삭제 창", mon_join: "가입 신청 창", mon_login: "로그인 창", mon_staff: "설정 창", mon_owner_guide: "사장님 안내 창", mon_map: "지도 창", mon_register: "네이버 위 매물등록 창" };
  var OWN = "popup.html popup.js edit.html edit.js report.html report.js reco.html reco.js cust.html cust.js delete.html delete.js join.html join.js login.html login.js staff.html staff.js staff-extra.js staff-agree.js owner-guide.html kakao-map.html content.js naver-keep.js attach-util.js excel-upload-ui.js public-fill-ui.js drive-panel.js update-check.js gate.js search-match.js m2edit-mon.js".split(" ");
  var INEXT = location.protocol === "chrome-extension:", ownTx = null;
  async function ownSrc() {
    if (ownTx) return ownTx;
    var t = INEXT ? clean((await Promise.all(OWN.map(function (u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u); return r.text(); }); }))).join("\n")) : await loadSrc();
    return (ownTx = [t, t.replace(/<[^<>]*>/g, "")]);
  }
  function looksPriv(e) {
    if (!ownTx) return true;
    var np = e.props || {}, nt = [np.text].concat(np.parts || []).join(" ");
    if (/01\d[- .]?\d{3,4}[- .]?\d{4}|[\w.]+@[\w-]+\.|[가-힣][동리로길] ?(산 ?)?\d+(-\d+)?/.test(nt)) return true;
    return String(e.orig || "").split(e.kind === "pos" ? " · " : "\n").some(function (x) {
      x = flat(x).replace(/^(☞\.?|▶)/, ""); if (!x || x === flat(ANON)) return false;
      if (/\d{3}/.test(x) && !/[A-Za-z가-힣]{2}/.test(x)) return true;
      return ownTx[0].indexOf(x) < 0 && ownTx[1].indexOf(x) < 0;
    });
  }
  async function fillPriv() {
    var el = box.querySelector(".m2e-pv"), my = el; if (!el) return;
    try { await ownSrc(); } catch (e) { ownTx = null; }
    if (box.querySelector(".m2e-pv") !== my) return;
    /* 위 표: 개인 글로 보이는 줄은 [보기]를 클릭해야 내용이 나옴 */
    box.querySelectorAll("tr[data-pk]").forEach(function (tr) {
      var e = edits[tr.getAttribute("data-pk")], a = tr.children[2], b = tr.children[3]; if (!e) return;
      function put() { a.textContent = e.orig || ""; b.textContent = describe(e.props || {}); }
      if (!looksPriv(e)) { put(); return; }
      a.innerHTML = '개인 글로 보임 <button type="button" class="m2e-s">보기</button>'; b.textContent = ""; a.querySelector("button").onclick = put;
    });
    if (!ownTx) { el.innerHTML = '<div class="m2e-help">☞. 프로그램 글씨를 읽지 못해 세지 못했습니다. 창을 닫고 다시 열어 보세요.</div>'; return; }
    var pages = INEXT ? Object.keys(SCREENS) : [PAGE], got = {}, bad = [];
    for (var i = 0; i < pages.length; i++) {
      try { var r = pages[i] === PAGE ? { rows: rowsNow() } : await bg("load", { page: pages[i] }); if (!Array.isArray(r.rows)) throw 0; got[pages[i]] = r.rows.filter(looksPriv); } catch (e) { bad.push(pages[i]); }
    }
    if (box.querySelector(".m2e-pv") !== my) return;
    var hit = pages.filter(function (p) { return got[p] && got[p].length; }), n = hit.reduce(function (x, p) { return x + got[p].length; }, 0);
    el.innerHTML = '<div class="m2e-help">☞. ' + (n ? "프로그램에 없는 글씨 " + n + "줄 · 화면 이름을 클릭하면 내용이 보임 · 옛 판 글씨도 셀 수 있음" : (INEXT ? "모든 화면" : "이 화면") + (bad.length ? "에서 확인한 곳에는" : "에") + " 없습니다") + "</div>" +
      (bad.length ? '<div class="m2e-help">☞. 확인하지 못한 화면: ' + esc(bad.map(function (p) { return SCREENS[p]; }).join(", ")) + "</div>" : "") +
      (hit.length ? '<div class="m2e-tw"><table class="m2e-tb"><tr><th>화면</th><th>개수</th></tr>' + hit.map(function (p) { return '<tr><td><button type="button" class="m2e-s" data-pp="' + p + '" aria-expanded="false">' + esc(SCREENS[p] || p) + "</button></td><td>" + got[p].length + "</td></tr>"; }).join("") + "</table></div>" : "");
    el.querySelectorAll("[data-pp]").forEach(function (b) {
      b.onclick = function () {
        var tr = b.closest("tr"), open = b.getAttribute("aria-expanded") === "true";
        b.setAttribute("aria-expanded", String(!open));
        if (open) { tr.nextElementSibling.remove(); return; }
        var x = document.createElement("tr"), td = document.createElement("td"); td.colSpan = 2; x.appendChild(td);
        got[b.getAttribute("data-pp")].forEach(function (e) { var d = document.createElement("div"); d.textContent = (KIND[e.kind] || e.kind) + ": " + (e.orig || "") + " → " + describe(e.props || {}); td.appendChild(d); });
        tr.after(x);
      };
    });
  }
  function openList() {
    ensureBox();
    var keys = Object.keys(edits).sort(function (x, y) { return String(edits[y].at || "").localeCompare(String(edits[x].at || "")); });
    var rows = keys.map(function (k, i) { var e = edits[k]; return '<tr data-pk="' + esc(k) + '"><td>' + (i + 1) + "</td><td>" + esc(KIND[e.kind] || e.kind) + "</td><td>…</td><td></td><td>" + esc(when(e.at)) + "</td></tr>"; }).join("");
    dlg = null;
    box.querySelector(".m2e-hd span").textContent = "📋 " + NAME + " 수정 목록";
    box.querySelector(".m2e-bd").innerHTML = (keys.length ? '<div class="m2e-help">☞. 이 화면에서 수정한 ' + keys.length + "곳 · 최근 것이 위</div>" + '<div class="m2e-tw"><table class="m2e-tb"><tr><th>번호</th><th>종류</th><th>원래 글씨</th><th>변경 내용</th><th>저장 시각</th></tr>' + rows + "</table></div>" : '<div class="m2e-help">☞. 아직 수정한 것이 없습니다</div>') +
      '<div class="m2e-h">개인 글로 보이는 줄</div><div class="m2e-pv"><div class="m2e-help">☞. 확인하는 중입니다</div></div>' +
      '<div class="m2e-foot"><span class="m2e-sp"></span><button type="button" class="m2e-b m2e-main" data-m2a="lclose">닫기</button></div>';
    box.style.left = "50%"; box.style.top = "50%"; box.style.transform = "translate(-50%,-50%)";
    mask.classList.add("show"); box.classList.add("show", "list");
    box.querySelector('[data-m2a="lclose"]').onclick = function () { closeList(); };
    box.querySelector(".m2e-x").onclick = function () { closeList(); };
    mask.onclick = function () { closeList(); };
    listOpen = true; fillPriv();
    try { var st = Object.assign({}, history.state || {}); st.m2e = 1; history.pushState(st, "", location.href); listPushed = true; } catch (e) { listPushed = false; }
  }
  var listOpen = false, listPushed = false;
  function closeList(fromBack) {
    if (!listOpen) return; listOpen = false;
    if (listPushed && !fromBack && history.state && history.state.m2e) { ownBack++; history.back(); }
    listPushed = false;
    box.classList.remove("show", "list"); mask.classList.remove("show");
    box.querySelector(".m2e-hd span").textContent = "✏️ 글씨 수정";
    box.querySelector(".m2e-x").onclick = null; mask.onclick = null;
  }

  var tEl = null, tT = 0;
  function toast(msg) {
    if (!tEl) { tEl = document.createElement("div"); tEl.className = "m2e-ui m2e-toast"; tEl.setAttribute("role", "status"); document.body.appendChild(tEl); }
    tEl.textContent = msg; tEl.classList.add("show"); clearTimeout(tT); tT = setTimeout(function () { tEl.classList.remove("show"); }, 2600);
  }

  /* ── 7. 모양 (myall2-design · myall-help-text 값) ── */
  var UI_CSS =
    ".m2e-bar{position:fixed;right:14px;bottom:14px;z-index:" + Z + ";display:flex;align-items:center;gap:6px;font-family:Pretendard,'Malgun Gothic',sans-serif}" +
    ".m2e-bar .m2e-tip{display:none;background:#FFFEFB;border:1px solid #B7BEAC;border-radius:8px;padding:4px 10px;font-size:15px;color:#44566B;box-shadow:0 2px 8px rgba(0,0,0,.12)}" +
    ".m2e-bar.on .m2e-tip{display:inline-block}" +
    ".m2e-bar [data-m2a=list]{display:none}.m2e-bar.on [data-m2a=list]{display:inline-flex}" +
    ".m2e-b{height:30px;padding:0 12px;border:1px solid #9CA690;border-radius:8px;background:#fff;color:#1A1E23;font:500 15px Pretendard,'Malgun Gothic',sans-serif;cursor:pointer;display:inline-flex;align-items:center;gap:4px;white-space:nowrap}" +
    ".m2e-b:hover{background:#F6EDDC}.m2e-b[disabled]{opacity:.45;cursor:default;background:#fff}" +
    ".m2e-b.m2e-main{background:#3F5139;border-color:#3F5139;color:#fff}.m2e-b.m2e-main:hover{background:#2F3F2A}" +
    ".m2e-bar .m2e-b{box-shadow:0 2px 8px rgba(0,0,0,.18)}.m2e-bar.on .m2e-main{background:#E0701E;border-color:#E0701E;font-weight:700;text-shadow:0 1px 1px rgba(90,40,0,.35)}" +
    "html.m2e-on [data-m2c]{outline:2px dashed #E0701E !important;outline-offset:2px;cursor:pointer !important}" +
    "html.m2e-on button[data-m2c]:disabled,html.m2e-on input[data-m2c]:disabled{pointer-events:none !important}" +
    "html.m2e-on [data-m2c]:hover{outline-style:solid !important;background-color:rgba(224,112,30,.08)}" +
    'html.m2e-on [data-m2bf="after"]::after,html.m2e-on [data-m2bf="before"]::before{pointer-events:auto !important}' +
    ".m2e-dl{font-size:15px;color:#44566B;width:32px}.m2e-r2{margin-top:5px}.m2e-hs{margin-top:6px}" +
    ".m2e-mask{position:fixed;inset:0;z-index:" + (Z + 1) + ";background:rgba(26,30,35,.28);display:none}.m2e-mask.show{display:block}" +
    ".m2e-dlg{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:" + (Z + 2) + ";display:none;width:min(580px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;background:#FFFEFB;border:1px solid #9CA690;border-radius:12px;box-shadow:0 10px 32px rgba(0,0,0,.25);font-family:Pretendard,'Malgun Gothic',sans-serif;color:#1A1E23;text-align:left;line-height:1.45}" +
    ".m2e-dlg.show{display:block}.m2e-dlg.list{width:min(800px,calc(100vw - 24px))}" +
    ".m2e-hd{display:flex;align-items:center;justify-content:space-between;height:44px;padding:0 8px 0 18px;background:#E2E6D3;border-radius:12px 12px 0 0;font-size:17.5px;font-weight:600;cursor:move;user-select:none}" +
    ".m2e-x{width:32px;height:32px;border:0;background:none;font-size:24px;line-height:1;color:#3C4450;cursor:pointer;border-radius:6px}.m2e-x:hover{background:#D3D9C2}" +
    ".m2e-bd{padding:10px 20px 16px}" +
    ".m2e-tag{font-size:14px;color:#3C4450;background:#F1F3EA;border-radius:6px;padding:6px 10px;word-break:keep-all}.m2e-tag b{color:#C85A12;font-weight:600}" +
    ".m2e-h{font-size:16px;font-weight:600;margin:14px 0 6px}" +
    ".m2e-t{width:100%;box-sizing:border-box;border:1px solid #9CA690;border-radius:6px;padding:6px 8px;font:400 16px Pretendard,'Malgun Gothic',sans-serif;color:#1A1E23;resize:vertical;background:#fff}" +
    ".m2e-segs{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.m2e-segs .m2e-t{flex:1 1 300px;width:auto}" +
    ".m2e-chip0{border-color:transparent !important;padding-left:0;padding-right:0}.m2e-chip{display:inline-block;border:1px dashed #9CA690;border-radius:6px;padding:4px 8px;font-size:16px;background:#FFFEFB;max-width:100%}" +
    ".m2e-row{display:flex;flex-wrap:wrap;gap:5px;align-items:center}" +
    ".m2e-s{height:28px;padding:0 10px;border:1px solid #9CA690;border-radius:6px;background:#fff;font:500 15px Pretendard,'Malgun Gothic',sans-serif;color:#1A1E23;cursor:pointer}" +
    ".m2e-s:hover{background:#F6EDDC}.m2e-s.on{background:#3F5139;border-color:#3F5139;color:#fff}" +
    ".m2e-c{width:28px;height:28px;border:1px solid #9CA690;border-radius:6px;cursor:pointer;padding:0}.m2e-c.on{outline:3px solid #E0701E;outline-offset:1px}" +
    ".m2e-help{font-size:15px;color:#44566B;margin:12px 0 0}" +
    ".m2e-warn{font-size:15px;color:#44566B;margin:10px 0 0;padding:6px 10px;border-radius:6px;background:#F1F3EA}.m2e-warn.bad{color:#D0201B;background:#FFF4EC}" +
    ".m2e-foot{display:flex;align-items:center;gap:6px;margin-top:16px;position:sticky;bottom:0;z-index:1;background:#FFFEFB;padding:8px 0 10px}.m2e-sp{flex:1}" +
    ".m2e-tw{max-height:60vh;overflow:auto;margin-top:8px;border:1px solid #B7BEAC;border-radius:8px}" +
    ".m2e-tb{border-collapse:collapse;width:100% !important;min-width:0 !important;table-layout:auto !important;font-size:14px}.m2e-tb th,.m2e-tb td{width:auto !important;min-width:0 !important;max-width:none !important;white-space:normal !important;overflow-wrap:anywhere}.m2e-tb th{white-space:nowrap !important}.m2e-tb .m2e-s{white-space:nowrap}.m2e-tb th{background:#E2E6D3;font-weight:600;position:sticky;top:0}.m2e-tb th,.m2e-tb td{padding:5px 8px;border-bottom:1px solid #EDEFE2;text-align:left;vertical-align:top}" +
    ".m2e-hdl{position:fixed;z-index:" + (Z + 4) + ";width:12px;height:12px;background:#E0701E;border:2px solid #fff;border-radius:3px;box-shadow:0 0 0 1px #C24F0E;cursor:nwse-resize;display:none;touch-action:none}" +
    "html.m2e-on [data-m2s]{outline:2px solid #2457B7 !important;outline-offset:2px;background-color:rgba(36,87,183,.08) !important}" +
    "html.m2e-noselect,html.m2e-noselect *{user-select:none !important}" +
    ".m2e-mq{position:fixed;z-index:" + (Z + 4) + ";border:2px dashed #2457B7;background:rgba(36,87,183,.08);pointer-events:none}" +
    ".m2e-tb2,.m2e-icp{position:fixed;z-index:" + (Z + 3) + ";display:none;align-items:center;gap:5px;flex-wrap:wrap;background:#FFFEFB;border:1px solid #9CA690;border-radius:10px;padding:6px 10px;box-shadow:0 4px 14px rgba(0,0,0,.18);font:400 15px Pretendard,'Malgun Gothic',sans-serif;color:#1A1E23}" +
    ".m2e-tb2{left:50%;bottom:58px;transform:translateX(-50%);max-width:780px}.m2e-tb2 b{font-weight:600;margin-right:4px}.m2e-tbl,.m2e-ict{color:#44566B;margin-left:6px}" +
    ".m2e-sub{font-size:15px;color:#44566B;margin:8px 0 4px}" +
    ".m2e-toast{position:fixed;left:50%;bottom:64px;transform:translateX(-50%);z-index:" + (Z + 3) + ";background:#3F5139;color:#fff;border-radius:8px;padding:8px 16px;font:500 15px Pretendard,'Malgun Gothic',sans-serif;opacity:0;pointer-events:none;transition:opacity .2s}.m2e-toast.show{opacity:1}";

  function start() {
    var st = document.createElement("style"); st.id = "m2e-ui-css"; st.textContent = UI_CSS; document.head.appendChild(st);
    loadCache();
    apply();
    loadFresh();
    new MutationObserver(function (ms) {
      if (applying) return;
      for (var i = 0; i < ms.length; i++) { var t = ms[i].target; if (!mine(t.nodeType === 1 ? t : t.parentElement)) { later(); return; } }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["placeholder"] });
    /* v2.5 선택됨/안 됨처럼 색만 바뀐 단추(글자는 그대로)는 위 감시에 안 걸림 → 클릭 뒤 테두리 색을 다시 잼 */
    window.addEventListener("click", function () { if (document.querySelector("[data-m2bt],[data-m2bf]")) { later(); setTimeout(later, 350); } }, true);
    /* 마우스를 올렸을 때 색이 저장되어 남지 않게, 벗어나면 다시 잼 */
    document.addEventListener("pointerout", function (e) { var b = e.target.closest && e.target.closest("[data-m2bt],[data-m2bf]"); if (b && !(e.relatedTarget && b.contains(e.relatedTarget))) { later(); setTimeout(later, 350); } }, true);
    checkAdmin();
    window.addEventListener("resize", function () { drawBar(); if (framed.length) later(); });
    try { document.fonts.ready.then(function () { if (framed.length) later(); }); } catch (e) {}
    window.addEventListener("storage", function (e) { if (e.key === CACHE) loadCache(); });
    try { chrome.storage.onChanged.addListener(function (ch, area) { if (area === "local" && ch.nls_auth) checkAdmin(); }); } catch (e) {}   /* 로그인·로그아웃하면 다시 확인 */
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") { checkAdmin(); loadFresh(); } });
  }
  /* ── 8. v2.0 「이 자리 하나만」 수정 (사장님 12-07 · 양도세 입력 화면) ──
     1. 입력 칸·선택 상자·단추: 오른쪽 아래 주황 손잡이를 끌어 가로·세로 크기
     2. 단추: 편집 창에서 안쪽 여백 · 그림-글씨 간격
     3. 단추 안 그림: 그림 클릭 → [작게] [조금 작게] [원래] [조금 크게] [크게]
     4. 여러 개 선택: Shift+클릭 또는 빈 곳에서 마우스로 네모 → 간격 · 크기 · [줄 맞춤] 한꺼번에
     5. 이름표 = 화면 안 자리(길) · 같은 글씨라도 그 자리 하나만 · PC 화면에만 적용 */
  var posPrev = null, eatNext = 0, posTagged = [];
  function n(v) { return typeof v === "number" ? v : parseFloat(v); }
  function rng(v, a, b) { v = n(v); return isFinite(v) && v >= a && v <= b ? Math.round(v) : null; }
  function safePos(p) {
    p = p || {}; var o = {}, x;
    if ((x = rng(p.w, 16, 1200)) != null) o.w = x;
    if ((x = rng(p.h, 12, 300)) != null) o.h = x;
    if ((x = rng(p.pl, 0, 40)) != null) o.pl = x;
    if ((x = rng(p.pr, 0, 40)) != null) o.pr = x;
    if ((x = rng(p.gp, 0, 40)) != null) o.gp = x;
    if ((x = rng(p.ml, -60, 600)) != null && x !== 0) o.ml = x;
    if ((x = rng(p.mr, -20, 80)) != null && x !== 0) o.mr = x;
    if ((x = rng(p.isz, 50, 200)) != null && x !== 100) o.isz = x;
    return o;
  }
  function cssPos(h, p) {
    p = safePos(p); var sel = '[data-m2q~="' + h + '"]', r = [];
    if (p.w != null || p.h != null) r.push("box-sizing:border-box !important");
    if (p.w != null) r.push("width:" + p.w + "px !important;min-width:0 !important;max-width:none !important;flex:0 0 auto !important");
    if (p.h != null) r.push("height:" + p.h + "px !important;min-height:0 !important");
    if (p.pl != null) r.push("padding-left:" + p.pl + "px !important");
    if (p.pr != null) r.push("padding-right:" + p.pr + "px !important");
    if (p.gp != null) r.push("gap:" + p.gp + "px !important");
    if (p.ml != null) r.push("margin-left:" + p.ml + "px !important");
    if (p.mr != null) r.push("margin-right:" + p.mr + "px !important");
    if (p.isz != null) r.push("font-size:" + p.isz + "% !important;display:inline-block");
    return r.length ? "@media " + PC + "{" + sel + "{" + r.join(";") + "}}" : "";
  }
  /* 자리(길): 가장 가까운 id 칸부터 「태그.첫 클래스:몇째」 */
  function stepOf(el) {
    var c = (el.classList && el.classList[0]) || "", i = 0;
    for (var x = el.parentElement.firstElementChild; x && x !== el; x = x.nextElementSibling) if (x.tagName === el.tagName && ((x.classList && x.classList[0]) || "") === c) i++;
    return el.tagName.toLowerCase() + (c ? "." + c : "") + ":" + i;
  }
  function pathOf(el) {
    var parts = [];
    for (var x = el; x && x !== document.body && x.parentElement; x = x.parentElement) {
      if (x !== el && x.id && !/^m2e/.test(x.id)) return "#" + x.id + ">" + parts.reverse().join(">");
      if (x === el && x.id && !/^m2e/.test(x.id)) return "#" + x.id;
      parts.push(stepOf(x));
    }
    return "body>" + parts.reverse().join(">");
  }
  function posKey(el) { var k = "p|" + pathOf(el); return k.length <= 300 ? k : null; }
  function resolve(path) {
    var seg = path.split(">"), first = seg.shift(), cur = first === "body" ? document.body : document.getElementById(first.slice(1));
    for (var i = 0; i < seg.length && cur; i++) {
      var m = /^([a-z0-9-]+)(?:\.([^:]+))?:(\d+)$/.exec(seg[i]); if (!m) return null;
      var want = +m[3], hitEl = null;
      for (var x = cur.firstElementChild; x; x = x.nextElementSibling) {
        if (x.tagName.toLowerCase() === m[1] && ((x.classList && x.classList[0]) || "") === (m[2] || "")) { if (want === 0) { hitEl = x; break; } want--; }
      }
      cur = hitEl;
    }
    return cur;
  }
  /* 이름이 여러 조각(번호 + 글)이면 조각마다 공개 글인지 봄 */
  function noteLab(x, el) { if (x) labOf[x] = { priv: privIn(el), p: /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && !/^(button|submit)$/.test(el.type) ? [x === el.tagName.toLowerCase() ? "" : x] : piecesOf(el, "") }; return x; }
  function labelOf(el) {
    var row = el.closest(".qline,.qb,.dwrap,.hv,tr,li,.row") || el.parentElement, lab = null;
    [".qf", ".hk", ".dlab", ".q", "label", "th"].some(function (sq) { lab = row && row.querySelector(sq); return !!lab; });
    var val = /^(TEXTAREA|SELECT)$/.test(el.tagName) || (el.tagName === "INPUT" && !/^(button|submit)$/.test(el.type));   /* 적어 넣은 값은 이름으로 쓰지 않음 */
    var t = norm((el.getAttribute && el.getAttribute("placeholder")) || (val ? el.getAttribute("aria-label") : el.textContent || el.value) || el.tagName.toLowerCase()).slice(0, 40);
    return (lab && lab !== el && !el.contains(lab) ? noteLab(norm(lab.getAttribute("data-m2o") || origText(lab)).slice(0, 30), lab) + " · " : "") + noteLab(t, el);   /* 줄 이름은 고치기 전 원래 글씨로 */
  }
  function applyPos(force) {
    var want = {};
    Object.keys(edits).forEach(function (k) { if (edits[k].kind === "pos") want[k] = 1; });
    if (posPrev) Object.keys(posPrev).forEach(function (k) { want[k] = 1; });
    var keys = Object.keys(want);
    if (!keys.length && !posTagged.length) return;
    posTagged.forEach(function (el) { if (el.isConnected) el.removeAttribute("data-m2q"); });
    posTagged = [];
    keys.forEach(function (k) {
      var el = resolve(k.slice(2)); if (!el) return;
      var o = edits[k] && edits[k].orig;   /* 줄 이름이 다르면 다른 자리 → 입히지 않음 */
      if (o && o.indexOf(" · ") > 0 && o.indexOf(ANON + " · ") !== 0 && !/^\[시험\]/.test(o) && labelOf(el).split(" · ")[0] !== o.split(" · ")[0]) return;
      var h = hash(k), cur = el.getAttribute("data-m2q");
      el.setAttribute("data-m2q", cur ? (cur.split(" ").indexOf(h) >= 0 ? cur : cur + " " + h) : h);
      posTagged.push(el);
    });
    if (force) writeCss(dlg ? previewCss() : "");
  }
  function psteps(name, list, cur) {
    return list.map(function (x) { var on = String(cur == null ? "" : cur) === String(x[1]); return '<button type="button" class="m2e-s' + (on ? " on" : "") + '" data-m2pp="' + name + '" data-v="' + esc(x[1]) + '">' + esc(x[0]) + "</button>"; }).join("");
  }
  async function saveRow(key, kind, orig, props) {
    await loadSrc(); if (kind === "pos") orig = safeLabel(orig);
    took(await bg("save", { ekey: key, kind: kind, orig: String(orig || "").slice(0, 2000), props: props }));
  }
  async function undoRow(key) {
    var r = took(await bg("undo", { ekey: key }));
    toast(r.state === "prev" ? "앞 모양으로 되돌렸습니다" : "원래 모양으로 되돌렸습니다");
  }
  async function savePosOf(el, patch) {
    var k = posKey(el); if (!k) return;
    var cur = Object.assign({}, edits[k] && edits[k].props || {}, patch);
    Object.keys(patch).forEach(function (x) { if (patch[x] == null) delete cur[x]; });
    await saveRow(k, "pos", labelOf(el), safePos(cur));
  }

  /* 크기를 바꿀 수 있는 것: 입력 칸 · 선택 상자 · 단추 · 단추 안 테두리 칸(두 겹 칸 안쪽) */
  function resizable(el) {
    if (!el || el.nodeType !== 1 || mine(el) || priv(el)) return false;
    var t = el.tagName;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(t)) return !/^(hidden|radio|checkbox|file|range)$/.test(el.type);
    if (t === "BUTTON" || el.getAttribute("role") === "button") return !el.hasAttribute("data-tdk");
    if (!el.closest("button,label,[role=button]")) return false;
    var cs = getComputedStyle(el);
    return cs.borderStyle !== "none" && parseFloat(cs.borderTopWidth) > 0 && el.offsetWidth > 0 && el.offsetWidth < 700 && el.offsetHeight < 120;
  }
  function resTarget(t) { for (var x = t; x && x !== document.body && x.nodeType === 1; x = x.parentElement) { if (mine(x)) return null; if (resizable(x)) return x; } return null; }
  function selTarget(t) { if (typing(t)) return null; if (ROOTSEL) { if (!rootEls().some(function (rr) { return rr.contains(t); })) return null; } return resTarget(t) || (t.closest && t.closest("[data-m2c]")) || null; }
  function iconOf(t) {
    if (!t || t.nodeType !== 1 || priv(t) || !/^(I|SPAN|EM|B)$/.test(t.tagName) || t.children.length) return null;
    if (!t.closest("button,[role=button],label")) return null;
    var tx = (t.textContent || "").trim();
    return tx && tx.length <= 6 && !/[0-9A-Za-z가-힣]/.test(tx) ? t : null;
  }

  /* 손잡이 */
  var hdl = null, hoverEl = null, rs = null;
  function ensureHandle() {
    if (hdl) return;
    hdl = document.createElement("div"); hdl.className = "m2e-ui m2e-hdl"; hdl.title = "끌어서 크기 조정 (가로·세로)";
    document.body.appendChild(hdl);
    hdl.addEventListener("pointerdown", function (e) {
      if (!hoverEl || dlg || fsave) return; e.preventDefault(); e.stopPropagation();
      var r = hoverEl.getBoundingClientRect(), fr = isFrame(hoverEl);
      if (fr) rs = { fr: 1, el: hoverEl, k: hoverEl.__m2key, x: e.clientX, y: e.clientY, r: fr.r, b: fr.b, s: fr.k, bx: fr.bx, by: fr.by, id: e.pointerId };
      else rs = { el: hoverEl, k: posKey(hoverEl), x: e.clientX, y: e.clientY, w: r.width, h: r.height, id: e.pointerId };
      try { hdl.setPointerCapture(e.pointerId); } catch (x) {}
    });
    hdl.addEventListener("pointermove", function (e) {
      if (!rs || e.pointerId !== rs.id || !rs.k) return;
      if (rs.fr) {   /* 글씨 테두리: 가로·세로 여유(bx·by) */
        var dx = e.clientX - rs.x, dy = e.clientY - rs.y;
        if (Math.abs(dx) >= 2) rs.mx = 1; if (Math.abs(dy) >= 2) rs.my = 1;
        /* 넓히는 중에는 저장된 값보다 줄지 않게(한쪽이 옆 글씨에 막혀 있어도 반대쪽이 줄어들지 않음) */
        fprev = { key: rs.k, bx: rs.mx ? Math.max(dx > 0 ? rs.bx : 0, Math.min(600, Math.round(rs.r + dx / rs.s))) : null, by: rs.my ? Math.max(dy > 0 ? rs.by : 0, Math.min(120, Math.round(rs.b + dy / rs.s))) : null };
        apply(); placeHandle(rs.el); return;
      }
      var w = Math.max(16, Math.min(1200, Math.round(rs.w + e.clientX - rs.x))), h = Math.max(12, Math.min(300, Math.round(rs.h + e.clientY - rs.y)));
      posPrev = {}; posPrev[rs.k] = Object.assign({}, edits[rs.k] && edits[rs.k].props || {}, { w: w, h: h });
      applyPos(true); placeHandle(rs.el);
    });
    function up(e) {
      if (!rs || e.pointerId !== rs.id) return;
      var d = rs; rs = null; try { hdl.releasePointerCapture(e.pointerId); } catch (x) {}
      if (d.fr) {
        var fp = fprev, now = d.el.__m2fr, ed = edits[d.k];
        if (!fp || !ed || (fp.bx == null && fp.by == null) || e.type === "pointercancel") { fprev = null; apply(); return; }
        var np = Object.assign({}, ed.props); if (fp.bx != null) np.bx = Math.min(fp.bx, Math.max(e.clientX > d.x ? d.bx : 0, Math.ceil(now ? now.r : fp.bx))); if (fp.by != null) np.by = Math.min(fp.by, Math.max(e.clientY > d.y ? d.by : 0, Math.ceil(now ? now.b : fp.by)));   /* 옆 글씨에서 멈춘 만큼만 저장 */
        fsave = true;
        saveRow(d.k, ed.kind, ed.orig, np).then(function () { fsave = false; fprev = null; writeCss(""); apply(); placeHandle(d.el); toast("테두리 크기를 저장했습니다 · 되돌리려면 그 글씨를 클릭하고 [↩ 되돌리기]"); }, function (er) { fsave = false; fprev = null; apply(); hideHandle(); toast("☞. " + (er.message || "저장하지 못했습니다.")); });
        return;
      }
      var p = posPrev && posPrev[d.k]; posPrev = null;
      if (!p || (Math.abs(p.w - d.w) < 2 && Math.abs(p.h - d.h) < 2)) { applyPos(true); return; }
      savePosOf(d.el, { w: p.w, h: p.h }).then(function () { applyPos(true); toast("크기를 저장했습니다 · 되돌리려면 그 항목을 선택하고 [↩ 되돌리기]"); }, function (er) { applyPos(true); toast("☞. " + (er.message || "저장하지 못했습니다.")); });
    }
    hdl.addEventListener("pointerup", up); hdl.addEventListener("pointercancel", up);
  }
  function isFrame(el) { return el && el.__m2fr && /^(after|before)$/.test(el.getAttribute("data-m2bf") || "") ? el.__m2fr : null; }
  function placeHandle(el) {
    ensureHandle(); var r = el.getBoundingClientRect(), fr = isFrame(el);
    if (fr && r.width) { var f0 = el.getClientRects()[0]; r = { width: 1, right: f0.left + fr.dx, bottom: f0.top + fr.dy }; }
    if (!r.width) { hideHandle(); return; }
    hdl.style.left = Math.round(r.right - 7) + "px"; hdl.style.top = Math.round(r.bottom - 7) + "px"; hdl.style.display = "block";
  }
  function hideHandle() { if (hdl && !rs) { hdl.style.display = "none"; hoverEl = null; } }
  document.addEventListener("pointermove", function (e) {
    if (!editOn || dlg || rs || mq) return;
    if (mine(e.target)) return;
    var off = offAt(e), fe = !off && e.target.closest && e.target.closest('[data-m2bf="after"],[data-m2bf="before"]'), t = fe || (off ? resTarget(off) : resTarget(e.target));   /* v2.386: 꺼진 단추도 크기 손잡이 */
    if (t) { hoverEl = t; placeHandle(t); } else if (hoverEl) hideHandle();
  }, true);
  window.addEventListener("scroll", function () { if (hoverEl && !rs) placeHandle(hoverEl); }, true);

  /* 그림 크기 */
  var icp = null, icEl = null;
  var ISZ = [["작게", 75], ["조금 작게", 90], ["원래", ""], ["조금 크게", 115], ["크게", 135]];
  function openIcon(el) {
    icEl = el;
    if (!icp) {
      icp = document.createElement("div"); icp.className = "m2e-ui m2e-icp"; document.body.appendChild(icp);
      icp.addEventListener("click", function (e) {
        var b = e.target.closest("button"); if (!b || !icEl) return;
        var a = b.getAttribute("data-ia");
        if (a === "close") { closeIcon(); return; }
        var k = posKey(icEl); if (!k) return;
        var job = a === "undo" ? undoRow(k) : savePosOf(icEl, { isz: b.getAttribute("data-v") === "" ? null : Number(b.getAttribute("data-v")) });
        job.then(function () { applyPos(true); drawIcon(); if (a !== "undo") toast("그림 크기를 저장했습니다"); }, function (er) { toast("☞. " + (er.message || "저장하지 못했습니다.")); });
      });
    }
    drawIcon();
    var r = el.getBoundingClientRect();
    icp.style.display = "flex";
    icp.style.left = Math.round(Math.max(8, Math.min(window.innerWidth - icp.offsetWidth - 8, r.left))) + "px";
    icp.style.top = Math.round(r.bottom + 6 + icp.offsetHeight > window.innerHeight ? r.top - icp.offsetHeight - 6 : r.bottom + 6) + "px";
  }
  function drawIcon() {
    if (!icp || !icEl) return;
    var k = posKey(icEl), cur = k && edits[k] && edits[k].props && edits[k].props.isz;
    icp.innerHTML = '<span class="m2e-ict">그림 크기</span>' + ISZ.map(function (x) { var on = String(cur || "") === String(x[1]); return '<button type="button" class="m2e-s' + (on ? " on" : "") + '" data-ia="set" data-v="' + x[1] + '">' + x[0] + "</button>"; }).join("") +
      '<button type="button" class="m2e-b" data-ia="undo"' + (k && edits[k] ? "" : " disabled") + '>↩ 되돌리기</button><button type="button" class="m2e-b" data-ia="close">닫기</button>';
  }
  function closeIcon() { if (icp) icp.style.display = "none"; icEl = null; }

  /* 여러 개 선택 */
  var sel = [], tb = null, mq = null;
  function toggleSel(el) {
    var i = sel.indexOf(el);
    if (i >= 0) { sel.splice(i, 1); el.removeAttribute("data-m2s"); } else { sel.push(el); el.setAttribute("data-m2s", "1"); }
    drawTb();
  }
  function setSel(list) { clearSel(true); list.forEach(function (el) { sel.push(el); el.setAttribute("data-m2s", "1"); }); drawTb(); }
  function clearSel(keep) { sel.forEach(function (el) { el.removeAttribute("data-m2s"); }); sel = []; if (!keep) drawTb(); }
  function drawTb() {
    sel = sel.filter(function (el) { return el.isConnected; });
    if (!tb) {
      tb = document.createElement("div"); tb.className = "m2e-ui m2e-tb2"; document.body.appendChild(tb);
      tb.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) selAct(b.getAttribute("data-sa"), Number(b.getAttribute("data-v") || 0)); });
    }
    if (!sel.length || !editOn) { tb.style.display = "none"; return; }
    tb.style.display = "flex";
    tb.innerHTML = "<b>선택 " + sel.length + "개</b>" +
      '<span class="m2e-tbl">간격</span><button type="button" class="m2e-s" data-sa="gap" data-v="-2">−</button><button type="button" class="m2e-s" data-sa="gap" data-v="2">＋</button>' +
      '<span class="m2e-tbl">크기</span><button type="button" class="m2e-s" data-sa="size" data-v="-1">−</button><button type="button" class="m2e-s" data-sa="size" data-v="1">＋</button>' +
      '<button type="button" class="m2e-b" data-sa="align">줄 맞춤</button><button type="button" class="m2e-b" data-sa="undo">↩ 되돌리기</button><button type="button" class="m2e-b" data-sa="clear">선택 풀기</button>';
  }
  function ctrlOf(el) {
    if (resizable(el)) return el;
    var row = el.closest(".qline,.dwrap,.hv,.row,tr,li") || el.parentElement; if (!row) return null;
    var list = row.querySelectorAll("input,select,textarea,button,[role=button]");
    for (var i = 0; i < list.length; i++) if (resizable(list[i]) && !el.contains(list[i])) return list[i];
    return null;
  }
  async function selAct(a, v) {
    if (a === "clear") { clearSel(); return; }
    var list = sel.filter(function (el) { return el.isConnected; }); if (!list.length) return;
    var jobs = [];
    try {
      if (a === "gap") list.forEach(function (el) { var k = posKey(el), p = k && edits[k] ? edits[k].props : {}; jobs.push(savePosOf(el, { mr: Math.max(-20, Math.min(80, (p.mr || 0) + v)) })); });
      else if (a === "size") list.forEach(function (el) {
        if (!resizable(el)) return;   /* 글씨(줄 이름)는 크기를 바꾸지 않음 */
        var k = posKey(el), p = k && edits[k] ? edits[k].props : {}, r = el.getBoundingClientRect(), t = el.tagName;
        if (/^(INPUT|SELECT|TEXTAREA)$/.test(t) || r.width >= 150 || !/^(BUTTON)$/.test(t) && el.getAttribute("role") !== "button") jobs.push(savePosOf(el, { w: Math.round((p.w || r.width) + 10 * v) }));   /* 넓은 칸(선택 상자 모양)은 가로 */
        else { var cs = getComputedStyle(el); jobs.push(savePosOf(el, { h: Math.round((p.h || r.height) + 2 * v), pl: Math.max(0, Math.round((p.pl != null ? p.pl : parseFloat(cs.paddingLeft)) + 2 * v)), pr: Math.max(0, Math.round((p.pr != null ? p.pr : parseFloat(cs.paddingRight)) + 2 * v)) })); }
      });
      else if (a === "align") {
        var cs2 = [], seen = [];
        list.forEach(function (el) { var c = ctrlOf(el); if (c && seen.indexOf(c) < 0) { seen.push(c); cs2.push(c); } });
        if (cs2.length < 2) { toast("☞. 줄을 두 개 이상 선택하세요 (Shift+클릭 또는 마우스로 네모)"); return; }
        var base = cs2.map(function (c) { var k = posKey(c), ml = k && edits[k] && edits[k].props.ml || 0; return c.getBoundingClientRect().left - ml; });
        var to = Math.max.apply(null, base);
        cs2.forEach(function (c, i) { jobs.push(savePosOf(c, { ml: Math.min(600, Math.round(to - base[i])) || null })); });
      }
      else if (a === "undo") { var done = {}; list.forEach(function (el) { [el, ctrlOf(el)].forEach(function (x) { var k = x && posKey(x); if (k && edits[k] && !done[k]) { done[k] = 1; jobs.push(undoRow(k)); } }); }); if (!jobs.length) { toast("☞. 되돌릴 것이 없습니다"); return; } }
      await Promise.all(jobs);
      applyPos(true); writeCss(""); apply(); drawTb();
      if (a !== "undo") toast(a === "align" ? "줄을 맞췄습니다 · 저장했습니다" : "저장했습니다 · 모든 사용자 화면에 바로 보입니다");
    } catch (er) { toast("☞. " + (er.message || "저장하지 못했습니다.")); applyPos(true); }
  }
  /* 마우스로 네모 그려 선택 */
  function mqDown(e) {
    if (!editOn || dlg || e.button !== 0 || mine(e.target) || typing(e.target) || (e.target.closest && e.target.closest("[data-tdk]"))) return;
    if (eatNext && Date.now() - eatNext > 50) eatNext = 0;
    mq = { x: e.clientX, y: e.clientY, on: false, id: e.pointerId, shift: e.shiftKey };
  }
  document.addEventListener("pointerdown", mqDown, true);
  document.addEventListener("pointermove", function (e) {
    if (!mq || e.pointerId !== mq.id) return;
    if (!mq.on) { if (Math.abs(e.clientX - mq.x) + Math.abs(e.clientY - mq.y) < 10) return; mq.on = true; mq.box = document.createElement("div"); mq.box.className = "m2e-ui m2e-mq"; document.body.appendChild(mq.box); document.documentElement.classList.add("m2e-noselect"); hideHandle(); }
    var l = Math.min(mq.x, e.clientX), t = Math.min(mq.y, e.clientY);
    mq.r = { l: l, t: t, r: Math.max(mq.x, e.clientX), b: Math.max(mq.y, e.clientY) };
    mq.box.style.cssText = "left:" + l + "px;top:" + t + "px;width:" + (mq.r.r - l) + "px;height:" + (mq.r.b - t) + "px";
    e.preventDefault();
  }, true);
  function mqEnd(e) {
    if (!mq || (e && e.pointerId !== mq.id)) return;
    var m = mq; mq = null; document.documentElement.classList.remove("m2e-noselect");
    if (!m.on) return;
    if (m.box) m.box.remove();
    eatNext = Date.now();
    var got = m.shift ? sel.slice() : [];
    document.querySelectorAll("input,select,textarea,button,[role=button],[data-m2c],button *").forEach(function (el) {
      if (mine(el) || got.indexOf(el) >= 0) return;
      var ok = el.hasAttribute("data-m2c") || resizable(el); if (!ok) return;
      var r = el.getBoundingClientRect(); if (!r.width) return;
      if (r.right > m.r.l && r.left < m.r.r && r.bottom > m.r.t && r.top < m.r.b) got.push(el);
    });
    got = got.filter(function (el) { return !got.some(function (o) { return o !== el && o.contains(el) && !resizable(el); }); });
    setSel(got);
  }
  document.addEventListener("pointerup", mqEnd, true);
  document.addEventListener("pointercancel", mqEnd, true);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !dlg && !listOpen) { if (icp && icp.style.display === "flex") closeIcon(); else if (sel.length) clearSel(); } });

  window.M2Edit = { mon: 1, page: PAGE, reload: loadFresh, recheck: checkAdmin, _scan: scan, _edits: function () { return edits; }, _pub: isPublic, _src: loadSrc, _guard: guard };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();

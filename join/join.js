// v2.329 (매물on-20): 중개사 회원 가입 창. 확정 시안 회원가입_시안_v1.3 의 차례와 항목 그대로.
//   비밀번호와 로그인 표는 이 창 안에만 있고, 창을 닫으면 없어진다.
const $ = (id) => document.getElementById(id);
const all = (q, r) => [...(r || document).querySelectorAll(q)];
let st = 1, S = null, mailOk = false, office = undefined, busy = false, done = false, tt;   // office: undefined 조회 전, null 처음, {…} 이미 가입(v2.336: 신청을 받지 않음. 직원은 그 사무실 대표가 [설정]의 [사람추가]로 등록)
const pics = { f1: "", f2: "", f3: "", face: "" };

$("terms").append(...JoinTerms.TERMS.map(([k, must, title, text]) => {
  const d = document.createElement("div"), l = document.createElement("label"), c = document.createElement("input");
  l.className = "ck"; c.type = "checkbox"; c.className = "ag"; c.dataset.k = k; if (must) c.dataset.must = "1";
  l.append(c, (must ? "[필수] " : "[선택] ") + title); d.append(l);
  if (text) { const b = document.createElement("button"); b.type = "button"; b.className = "btn"; b.textContent = "보기"; b.setAttribute("aria-label", title + " 보기"); b.onclick = () => { $("tmH").textContent = JoinTerms.fill($("tmB"), k); $("tm").showModal(); $("tmB").scrollTop = 0; }; d.append(b); }
  return d;
}));
["토지", "단독, 다가구", "전원주택", "농지", "임야", "상가", "상가주택", "오피스텔", "호텔, 모텔", "빌딩", "공장", "지식산업센터", "창고"].forEach((t) => {
  const b = document.createElement("button"); b.type = "button"; b.className = "btn"; b.textContent = t; b.setAttribute("aria-pressed", "false"); $("chips").append(b);
});
const opt = (sel, v, t) => sel.append(new Option(t || v, v));
"02 010 031 032 033 041 042 043 044 051 052 053 054 055 061 062 063 064 070".split(" ").forEach((x) => opt($("ac"), x));
const NOW = new Date();
for (let i = NOW.getFullYear(); i >= 1960; i--) opt($("yy"), i, i + "년");
for (let i = 1; i <= 12; i++) opt($("mm"), i, i + "월");
$("mm").value = NOW.getMonth() + 1;
const months = () => (NOW.getFullYear() - $("yy").value) * 12 + NOW.getMonth() + 1 - $("mm").value;
function car() { const n = months(); $("car").textContent = n < 0 ? "" : "(총 " + (n >= 12 ? Math.floor(n / 12) + "년 " : "") + (n % 12) + "개월)"; }
$("yy").onchange = $("mm").onchange = car;

function toast(t) { $("toast").textContent = t; $("toast").hidden = false; clearTimeout(tt); tt = setTimeout(() => { $("toast").hidden = true; }, 3200); }
function bad(t, e) { $("err").textContent = t; if (e) { e.focus(); e.scrollIntoView({ block: "center" }); } return false; }
const josa = (w) => { const c = w.charCodeAt(w.length - 1) - 44032; return w + (c % 28 ? "을 " : "를 "); };
const bizno = () => $("bn").value.replace(/\D/g, "");

const M0 = "☞. 비밀번호까지 입력한 뒤 [이메일 인증]을 클릭하면 확인 메일을 보내 드립니다.";
const B0 = "☞. 영업 중인 사업자인지, 이미 가입한 사무소인지 확인합니다.";
function show(n) {
  st = n;
  [1, 2, 3, 4].forEach((i) => { $("p" + i).hidden = i !== n; if (i < 4) $("t" + i).className = i === n ? "on" : i < n ? "ok" : ""; });
  $("prev").hidden = n === 1 || n === 4; $("next").textContent = n === 3 ? "가입 신청" : n === 4 ? "닫기" : "다음"; $("err").textContent = "";
  $("em2").value = S ? S.email : ""; $("bn2").value = bizno().replace(/(\d{3})(\d{2})(\d{5})/, "$1-$2-$3");
  $("kHelp").textContent = "☞. 손님이 [카카오톡 문의]를 클릭하면 이 주소의 대화방이 열립니다. 나중에 [설정]에서 입력해도 됩니다.";
  $("scroll").scrollTop = 0;
}
function need(p) {
  const a = all("[data-n]", $("p" + p)).filter((e) => e.offsetParent);
  for (const e of a) if (!e.value.trim()) return bad(josa(e.dataset.n) + (e.readOnly ? "검색해 선택하세요." : "입력하세요."), e);
  return true;
}
const pwNew = () => /^(?=.*[A-Za-z])(?=.*\d).{8,16}$/.test($("pw").value);   // 새 비밀번호 규칙. 이미 있는 계정의 비밀번호는 모양이 달라도 된다
function pwOk() {
  const p = $("pw").value;
  if (p !== $("pw2").value) return bad("비밀번호 두 개가 서로 다릅니다.", $("pw2"));
  return true;
}
const tel = () => JoinApi.telOf($("ac").value + $("tel").value);
const hp = () => JoinApi.telOf($("hp").value);
const dash = (v) => v.replace(/-/g, "").replace(/^(02|0\d{2})(\d{3,4})(\d{4})$/, "$1-$2-$3");
function ok() {
  if (st === 1) {
    const c = all(".ag[data-must]").find((x) => !x.checked);
    return c ? bad("필수 약관 4개에 동의하세요.", c) : true;
  }
  if (!need(st)) return false;
  if (st === 2) {
    if (!S && !pwOk()) return false;
    if (!mailOk) return bad("이메일 인증을 먼저 하세요.", S ? $("codeGo") : $("emGo"));
    if (office === undefined) return bad("사업자등록번호 [조회]를 클릭하세요.", $("bnGo"));
    if (office) return bad("이미 가입한 사무실이라 신청을 받지 않습니다. 직원은 사무실 대표가 등록해 드립니다.", $("bn"));
    return true;
  }
  if (!tel()) return bad("대표 전화번호를 다시 확인하세요.", $("tel"));
  if (!hp()) return bad("휴대전화 번호를 다시 확인하세요.", $("hp"));
  if (!kakao()) return false;
  if (!all("#chips [aria-pressed=true]").length) return bad("전문 분야를 하나 이상 선택하세요.", $("chips").firstChild);
  if (/\d{2,4}[- .]?\d{3,4}[- .]?\d{4}/.test($("intro").value)) return bad("소개에는 전화번호를 적을 수 없습니다.", $("intro"));
  if (months() < 0) return bad("업무 경력의 시작한 달을 다시 선택하세요.", $("mm"));
  return true;
}
const kakao = () => JoinApi.kakaoOf($("kko").value) !== null || bad("카카오톡 주소를 다시 확인하세요. open.kakao.com 또는 pf.kakao.com 주소를 넣습니다.", $("kko"));

async function run(btn, text, fn) {
  if (busy) return;
  busy = true; btn.disabled = true; $("next").disabled = $("prev").disabled = true; const t = btn.textContent; btn.textContent = text; $("err").textContent = "";
  try { await fn(); } finally { busy = false; btn.disabled = false; $("next").disabled = $("prev").disabled = false; if (btn.textContent === text) btn.textContent = t; }
}

$("next").onclick = () => {
  if (st === 4) { window.close(); return; }
  if (busy || !ok()) return;
  if (st < 3) show(st + 1); else send();
};
$("prev").onclick = () => show(st - 1);
function send() {
  const v = (id) => $(id).value.trim(), a = { m2: false, m3: false };   // v2.339: 알림 두 가지는 기능이 없어 묻지 않는다. 서버가 값을 받아야 해서 「동의 안 함」으로 보낸다
  all(".ag").forEach((c) => { a[c.dataset.k] = c.checked; });
  const d = Object.assign({
    kind: "new", office: "", nick: v("nick"), bizno: bizno(), hp: dash(hp()), name: v("me"), grade: v("au"), pos: v("pos"),
    kakao: JoinApi.kakaoOf($("kko").value), field: all("#chips [aria-pressed=true]").map((b) => b.textContent).join(" / "), intro: v("intro"),
    start: $("yy").value + "-" + String($("mm").value).padStart(2, "0"), hideCareer: $("hide").checked, face: pics.face, logo: pics.f3, terms: JoinTerms.VER,
    oname: v("name"), otype: document.querySelector("[name=ty]:checked").value, boss: v("boss"), tel: dash(tel()), regno: v("reg"), addr: v("addr"), addr2: v("addr2") }, a);
  run($("next"), "신청하는 중", async () => {
    const b64 = (u) => u.slice(u.indexOf(",") + 1);
    const ph = {};
    [["reg", "f1"], ["biz", "f2"]].forEach(([k, f]) => { if (pics[f]) ph[k] = b64(pics[f]); });
    const r = await JoinApi.submit(S, d, ph);
    if (!r.ok) { $("err").textContent = r.reason; return; }
    $("dn1").textContent = "관리자가 승인하면 쓸 수 있습니다.";
    $("dn2").textContent = "☞. 로그인 창에서 로그인하면 승인 대기 중, 승인됨, 거절됨을 볼 수 있습니다. 직원은 승인된 뒤 [설정]의 [사람추가]로 등록하세요.";
    done = true; S = null; $("pw").value = $("pw2").value = ""; Object.keys(pics).forEach((k) => { pics[k] = ""; });
    show(4);
  });
}

// --------------------------------------------------------------- 이메일 인증 (메일 속 링크, 0원)
$("emGo").onclick = () => {
  const em = $("em").value.trim();
  if (S) { resetMail(); $("em").focus(); return; }
  if (!/^\S+@\S+\.\S+$/.test(em)) return bad("이메일을 다시 확인하세요.", $("em"));
  if (!$("pw").value) return bad("비밀번호를 먼저 입력하세요. 그다음 [이메일 인증]을 클릭하세요.", $("pw"));
  if (!pwOk()) return;
  run($("emGo"), "보내는 중", async () => {
    const r = await JoinApi.start(em, $("pw").value, !pwNew());
    if (!r.ok) { bad(r.reason, r.wrongPw ? $("pw") : $("em")); return; }
    const q = await JoinApi.stateOf(r.s);
    if (q.state === "unknown") { bad(JoinApi.NET); return; }
    if (q.state === "member") { bad("이미 매물ON을 쓰는 이메일입니다. 로그인 창에서 로그인하세요.", $("em")); return; }
    if (q.state === "wait") { bad("이미 신청한 이메일입니다. 로그인 창에서 로그인하면 승인 상태를 볼 수 있습니다.", $("em")); return; }
    S = r.s; ["em", "pw", "pw2"].forEach((k) => { $(k).readOnly = true; });
    $("emGo").textContent = "이메일 바꾸기";
    if (JoinApi.verified(S)) { verifiedNow(); return; }
    $("codeR").hidden = false;
    await mail();
  });
};
async function mail() {
  const r = await JoinApi.sendMail(S);
  $("emMsg").textContent = r.ok ? "☞. " + S.email + "로 메일을 보냈습니다. 메일 속 링크를 클릭하고 돌아와 [인증 확인]을 클릭하세요. 메일이 없으면 스팸함을 확인하세요." : "";
  if (!r.ok) bad("메일을 보내지 못했습니다. " + r.reason);
}
$("again").onclick = () => run($("again"), "보내는 중", mail);
function verifiedNow() { mailOk = true; $("codeR").hidden = true; $("emMsg").textContent = "✅ 이메일을 확인했습니다."; $("err").textContent = ""; }
async function check(quiet) {
  const s = S, r = await JoinApi.renew(s);
  if (S !== s || mailOk) return;
  if (r.ok && JoinApi.verified(s)) verifiedNow();
  else if (!quiet) bad(r.ok ? "아직 확인되지 않았습니다. 메일 속 링크를 클릭한 뒤 다시 클릭하세요." : r.reason);
}
$("codeGo").onclick = () => run($("codeGo"), "확인하는 중", () => check(false));
window.addEventListener("focus", () => { if (S && !mailOk && !busy && st === 2) check(true); });   // 메일을 보고 돌아오면 자동으로 확인
function resetMail() {
  S = null; mailOk = false; office = undefined;
  ["em", "pw", "pw2"].forEach((k) => { $(k).readOnly = false; });
  $("emGo").textContent = "이메일 인증"; $("codeR").hidden = true; $("emMsg").textContent = M0; $("bnMsg").textContent = B0;
}
$("eye").onchange = function () { $("pw").type = $("pw2").type = this.checked ? "text" : "password"; };

// --------------------------------------------------------------- 사업자등록번호 조회
$("bnGo").onclick = () => {
  const v = bizno();
  if (v.length !== 10) return bad("사업자등록번호 10자리를 입력하세요.", $("bn"));
  if (!JoinApi.bizOk(v)) return bad("없는 사업자등록번호입니다. 숫자를 다시 확인하세요.", $("bn"));
  if (!mailOk) return bad("이메일 인증을 먼저 하세요.", S ? $("codeGo") : $("emGo"));
  office = undefined; $("bnMsg").textContent = B0;   // 다시 조회하면 앞 결과는 지운다
  run($("bnGo"), "조회 중", async () => {
    const s = S, [r, biz] = await Promise.all([JoinApi.findOffice(s, v), JoinApi.bizState(s, v)]);
    if (v !== bizno() || S !== s) return;
    if (biz === "closed") { bad("폐업한 사업자입니다. 번호를 다시 확인하세요.", $("bn")); return; }
    if (biz === "none") { bad("국세청에 없는 번호입니다. 번호를 다시 확인하세요.", $("bn")); return; }
    if (!r.ok) { bad(r.reason); return; }
    const say = biz === "run" ? "✅ 영업 중입니다. " : biz === "rest" ? "⚠️ 휴업 중인 사업자입니다. 가입은 계속할 수 있습니다. " : "⚠️ 지금은 영업 중인지 확인하지 못했습니다. 가입은 계속할 수 있습니다. ";
    office = r.office;
    $("bnMsg").textContent = (office ? "" : say) + (office ? "이미 가입한 " + office.name + "입니다. 직원은 사무실 대표가 등록해 드립니다.\n☞. 로그인 창에서 로그인한 뒤 [계정 삭제]를 클릭하세요.\n☞. 그다음 대표에게 이메일을 알려 주세요." : "처음 가입하는 사무소입니다. [다음]을 클릭해 사무소를 등록하세요.");
  });
};
$("bn").oninput = () => {
  if (office !== undefined) { office = undefined; $("bnMsg").textContent = B0; }
  AF.forEach((i) => { if ($(i).classList.contains("filled")) $(i).value = ""; }); unfill(); $("ofMsg").textContent = "";   // 번호를 바꾸면 자동으로 입력한 앞 사무소 정보는 지운다
};

// --------------------------------------------------------------- 사무소 검색 (전국 중개사무소 목록)
// 세종은 공공데이터 목록에 없어 넣지 않았다(2026-12-16)
const AREA = ["서울", "경기", "인천", "부산", "대구", "대전", "울산", "강원", "충북", "충남", "전북", ["전남광주", "전남, 광주"], "경북", "경남", "제주"];
opt($("os"), "", "전국"); AREA.forEach((x) => (Array.isArray(x) ? opt($("os"), x[0], x[1]) : opt($("os"), x)));
const AF = ["name", "boss", "tel", "reg", "addr", "addr2"];
const AC = [[/^(전남광주\S*|광주\S*) (동|서|남|북|광산)구/, "062"], [/^(전남|전라남|광주)/, "061"], ["경기", "031"], ["인천", "032"], ["강원", "033"], ["충청남", "041"], ["대전", "042"], ["충청북", "043"], ["세종", "044"], ["부산", "051"], ["울산", "052"], ["대구", "053"], ["경상북", "054"], ["경상남", "055"], ["전북", "063"], ["전라북", "063"], ["제주", "064"]];
let oTry = 0;
function unfill() { AF.forEach((i) => $(i).classList.remove("filled")); }
$("ofGo").onclick = () => { $("oq").value = $("name").value.trim(); $("oErr").textContent = $("or").textContent = ""; $("of").showModal(); if ($("oq").value) $("oqGo").click(); else $("oq").focus(); };
$("oqGo").onclick = async () => {
  const q = $("oq").value.trim().replace(/\s+/g, " "), area = $("os").value, n = ++oTry;
  $("or").textContent = "";
  if (q.replace(/\s/g, "").length < 2) { $("oErr").textContent = "두 글자 이상 입력하세요."; $("oq").focus(); return; }
  $("oErr").textContent = "검색하는 중입니다.";
  const r = await JoinApi.findAgency(S, q, area);
  if (n !== oTry) return;
  $("oErr").textContent = !r.ok ? "지금은 검색할 수 없습니다. 잠시 뒤 다시 클릭하거나 [직접 입력]을 클릭하세요."
    : !r.list.length ? "찾는 사무소가 없습니다. 이름을 줄여 검색하거나 [직접 입력]을 클릭하세요." : r.more ? "검색 결과가 많아 30곳만 보입니다. 시, 도를 선택하거나 이름을 더 입력하세요." : r.list.length + "곳을 찾았습니다. 내 사무소를 클릭하세요.";
  (r.list || []).forEach((o) => {
    const b = document.createElement("button"), t = document.createElement("b"), k = document.createElement("span"), h = document.createElement("span");
    b.type = "button"; b.className = "res"; t.textContent = o.name; k.className = "auto"; k.textContent = o.corp ? " 법인" : " 사무소"; h.className = "help";
    [[o.boss && "대표 " + o.boss, o.tel].filter(Boolean).join(", "), [o.addr, o.addr2].filter(Boolean).join(" "), "등록번호 " + o.reg].filter(Boolean).forEach((x, i) => { if (i) h.append(document.createElement("br")); h.append(x); });
    b.append(t, k, document.createElement("br"), h); b.onclick = () => fill(o); $("or").append(b);
  });
};
function fill(o) {
  const m = /(?:^|\D)(0\d{1,2})[-) ]*(\d{3,4})[- ]*(\d{4})(?!\d)/.exec(o.tel || ""), tl = m && [...$("ac").options].some((x) => x.value === m[1]) ? m : null;
  $("name").value = o.name; $("boss").value = o.boss; $("reg").value = o.reg; $("addr").value = o.addr; $("addr2").value = o.addr2;
  $("ac").value = tl ? tl[1] : (AC.find(([k]) => (k.test ? k.test(o.addr) : o.addr.startsWith(k))) || [0, "02"])[1];   // 전화가 없으면 그 지역 앞 번호
  $("tel").value = tl ? tl[2] + tl[3] : "";
  document.querySelector("[name=ty][value=" + (o.corp ? "법인" : "사무소") + "]").checked = true;
  AF.forEach((i) => $(i).classList.toggle("filled", !!$(i).value));
  const no = [!o.boss && "대표자 이름", !tl && "전화번호"].filter(Boolean).join("과 ");
  $("ofMsg").textContent = "✅ 사무소 정보를 자동으로 입력했습니다. " + (no ? no + (tl ? "은 " : "는 ") + "자료에 없어 직접 입력하세요. " : "") + "실제와 다르면 수정하세요.";
  $("err").textContent = ""; oTry++; $("of").close();
  (!o.boss ? $("boss") : !tl ? $("tel") : $("name")).focus();
}
$("oSelf").onclick = () => { oTry++; $("of").close(); unfill(); $("ofMsg").textContent = "☞. 시, 군, 구청에 신고한 내용과 똑같이 입력하세요."; $("name").focus(); };
$("oq").onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); $("oqGo").click(); } };
$("of").addEventListener("close", () => { oTry++; });   // 닫은 뒤에 늦게 온 답은 버린다
AF.forEach((i) => $(i).addEventListener("input", () => $(i).classList.remove("filled")));

// --------------------------------------------------------------- 사진
let want = "";
all("[data-file]").forEach((b) => { b.onclick = () => { want = b.dataset.file; $("pick").value = ""; $("pick").click(); }; });
$("phGo").onclick = () => { want = "face"; $("pick").value = ""; $("pick").click(); };
$("pick").onchange = async () => {
  const f = $("pick").files[0], k = want;
  if (!f) return;
  try {
    const big = k === "f1" || k === "f2";
    pics[k] = await JoinApi.shrink(f, big ? 2000 : 240, big ? 900000 : 45000);
    if (k === "face") { $("face").style.backgroundImage = "url(" + pics.face + ")"; $("face").textContent = ""; $("phDel").hidden = false; } else { $(k).value = f.name; document.querySelector(`[data-del=${k}]`).hidden = false; }
    $("err").textContent = "";
  } catch (e) { bad(e.message, k === "face" ? $("phGo") : document.querySelector(`[data-file=${k}]`)); }
};
all("[data-del]").forEach((b) => { b.onclick = () => { const k = b.dataset.del; pics[k] = ""; $(k).value = ""; b.hidden = true; document.querySelector(`[data-file=${k}]`).focus(); }; });
$("phDel").onclick = () => { pics.face = ""; $("face").style.backgroundImage = ""; $("face").textContent = "사진 없음"; $("phDel").hidden = true; $("phGo").focus(); };

// --------------------------------------------------------------- 나머지 칸
$("kTest").onclick = () => {
  if (!$("kko").value.trim()) return bad("카카오톡 주소를 입력하세요.", $("kko"));
  if (kakao()) { $("err").textContent = ""; toast("주소 모양이 맞습니다."); }
};
all("#chips button").forEach((b) => { b.onclick = () => {
  const on = b.getAttribute("aria-pressed") === "true";
  if (!on && all("#chips [aria-pressed=true]").length >= 3) return toast("3개까지 선택할 수 있습니다.");
  b.setAttribute("aria-pressed", String(!on)); $("err").textContent = "";
}; });
$("intro").oninput = function () { $("cnt").textContent = this.value.length + "/40"; };
$("all").onchange = function () { all(".ag").forEach((x) => { x.checked = this.checked; }); };
all(".ag").forEach((x) => { x.onchange = () => { $("all").checked = all(".ag").every((y) => y.checked); }; });
$("f").addEventListener("input", () => { $("err").textContent = ""; });
$("f").onsubmit = (e) => e.preventDefault();
$("f").onkeydown = (e) => {
  if (e.key !== "Enter" || e.isComposing || e.target.tagName !== "INPUT" || /checkbox|radio/.test(e.target.type)) return;
  e.preventDefault(); ({ em: $("emGo"), bn: $("bnGo"), name: $("ofGo") }[e.target.id] || $("next")).click();
};

// --------------------------------------------------------------- 주소 검색 (매물 등록 입력패드와 같은 카카오 검색)
$("adGo").onclick = () => { $("ar").textContent = ""; $("aq").value = ""; $("aErr").textContent = ""; $("ad").showModal(); $("aq").focus(); };
$("aqGo").onclick = () => {
  const q = $("aq").value.trim();
  $("ar").textContent = "";
  if (!q) { $("aErr").textContent = "주소를 입력하세요."; $("aq").focus(); return; }
  $("aErr").textContent = "검색하는 중입니다.";
  chrome.runtime.sendMessage({ type: "maemulon-address-search", query: q }, (r) => {
    if (chrome.runtime.lastError || $("aq").value.trim() !== q) return;
    const l = (r && r.results) || [];
    $("aErr").textContent = l.length ? "" : "검색 결과가 없습니다. 도로명이나 지번을 다시 확인하세요.";
    l.forEach((x) => {
      const road = String(x.subtitle || "").replace(/^도로명 · /, ""), addr = !road || road === "지번 주소" ? x.title : road;
      const b = document.createElement("button"), s = document.createElement("span");
      b.type = "button"; b.className = "res"; s.className = "help"; s.textContent = x.title === addr ? "" : (x.category === "주소" ? "지번: " : "") + x.title;
      b.append(addr, document.createElement("br"), s);
      b.onclick = () => { $("addr").value = addr; $("addr").classList.remove("filled"); if ($("addr2").classList.contains("filled")) { $("addr2").value = ""; $("addr2").classList.remove("filled"); } $("ad").close(); $("err").textContent = ""; $("addr2").focus(); };
      $("ar").append(b);
    });
  });
};
$("aq").onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); $("aqGo").click(); } };

// --------------------------------------------------------------- 창 닫기
all("[data-x]").forEach((b) => { b.onclick = () => b.closest("dialog").close(); });
const dirty = () => !done && (st > 1 || all("#p1 input:checked").length > 0);
$("btnX").onclick = () => { if (dirty()) $("qt").showModal(); else window.close(); };
$("qtGo").onclick = () => { done = true; window.close(); };
window.addEventListener("beforeunload", (e) => { if (dirty()) e.preventDefault(); });

$("emMsg").textContent = M0; $("bnMsg").textContent = B0; car(); show(1);

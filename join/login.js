// 홈페이지의 매물ON 로그인 창: 가입 신청 상태를 보고, 신청을 취소한다 (매물on-20, 2026-12-17)
//   상태 글은 매물ON 안의 login.js 와 한 글자도 다르지 않다. 다르면 홈페이지가입_만들기.js 가 멈춘다.
//   로그인 표는 이 창 안에만 있고 저장하지 않는다.
const $ = (id) => document.getElementById(id);
let J = null, cancelAsk = false, busy = false;
function setMsg(t, c) { $("msg").textContent = t; $("msg").className = c || ""; }
const eye = (on) => { $("pw").type = on ? "text" : "password"; $("eye").textContent = on ? "숨기기" : "보이기"; };
const boxes = [...document.querySelectorAll(".in input")];
const marks = () => boxes.forEach((e) => { e.parentNode.querySelector(".del").hidden = !e.value; });
boxes.forEach((e) => { e.oninput = marks; e.parentNode.querySelector(".del").onclick = () => { e.value = ""; marks(); e.focus(); }; });
$("eye").onclick = () => { eye($("pw").type === "password"); $("pw").focus(); };
const view = (id) => { ["form", "joinState", "forgotBox"].forEach((k) => { $(k).hidden = k !== id; }); $("h").textContent = { form: "매물ON 로그인 창", joinState: "가입 신청 상태", forgotBox: "비밀번호 새로 정하기" }[id]; };
async function run(b, text, fn) {
  if (busy) return;
  busy = true; b.disabled = true; setMsg(text);
  try { await fn(); } finally { busy = false; b.disabled = false; }
}
const mailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

$("btnLogin").onclick = () => {
  const em = $("email").value.trim(), pw = $("pw").value;
  if (!mailOk(em)) { setMsg("이메일을 다시 확인하세요.", "err"); $("email").focus(); return; }
  if (!pw) { setMsg("비밀번호를 입력하세요.", "err"); $("pw").focus(); return; }
  run($("btnLogin"), "확인하는 중입니다.", async () => {
    const r = await JoinApi.start(em, pw, true);
    if (!r.ok) { eye(false); setMsg(r.wrongPw ? "아이디나 비밀번호가 맞지 않습니다. 확인하고 다시 입력하세요." : r.reason, "err"); $("pw").focus(); return; }
    const st = await JoinApi.stateOf(r.s);
    if (st.state === "unknown") { setMsg(JoinApi.NET, "err"); return; }
    $("pw").value = ""; eye(false); marks(); setMsg("");
    showJoin(Object.assign({ s: r.s }, st));
  });
};
$("email").onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) $("pw").focus(); };
$("pw").onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) $("btnLogin").click(); };

const dayOf = (ms) => { const d = new Date(Number(ms)); return ms ? d.getFullYear() + "년 " + (d.getMonth() + 1) + "월 " + d.getDate() + "일" : ""; };
function showJoin(st) {
  J = st; cancelAsk = false;
  const q = st.req || {}, old = q.kind === "old", NLJ = String.fromCharCode(10);
  const v = {
    wait: ["승인 대기 중", "wait", dayOf(q.createdAt) + "에 신청했습니다." + NLJ + (old ? "사무실 대표가 승인하거나 등록하면 쓸 수 있습니다." : "관리자가 승인하면 쓸 수 있습니다.")],
    no: ["거절됨", "no", dayOf(q.doneAt) + "에 거절되었습니다." + (q.reason ? NLJ + "까닭: " + q.reason : "") + (old ? NLJ + "[신청 취소]를 클릭한 뒤 대표에게 이메일을 알려 주세요." + NLJ + "직원은 사무실 대표가 등록해 드립니다." : "")],
    member: ["승인됨", "ok", "이제 매물ON을 쓸 수 있습니다."],
    out: ["사용이 멈췄습니다", "no", "지금은 중개사무소 명단에 없습니다." + NLJ + (old ? "[계정 삭제]를 클릭한 뒤 대표에게 이메일을 알려 주세요." + NLJ + "직원은 사무실 대표가 등록해 드립니다." : "관리자에게 문의하세요.")],
    none: ["등록되지 않은 이메일입니다", "wait", "사무실 대표는 [중개사 회원 가입]을 클릭하세요." + NLJ + "직원은 [계정 삭제]를 클릭한 뒤 대표에게 이 이메일을 알려 주세요. 대표가 등록해 드립니다."],
  }[st.state];
  view("joinState");
  $("jsTitle").textContent = v[0]; $("jsTitle").className = v[1]; $("jsText").textContent = v[2] + (st.state === "member" ? NLJ + "[설치 순서로]를 클릭해 설치 파일을 받으세요." : "");
  $("jsGo").hidden = st.state === "wait" || (old && st.state !== "member");
  $("jsGo").textContent = st.state === "member" ? "설치 순서로" : st.state === "none" ? "중개사 회원 가입" : "다시 신청";
  $("jsCheck").hidden = st.state !== "wait";
  J.acct = st.state === "none" || (st.state === "out" && old);
  $("jsCancel").hidden = !(st.state === "wait" || st.state === "no" || J.acct);
  $("jsCancel").textContent = J.acct ? "계정 삭제" : "신청 취소";
}
function hideJoin() { J = null; view("form"); setMsg(""); }
const openJoin = () => HomeWin("join.html", 800, 750);
$("btnJoin").onclick = openJoin;
$("jsBack").onclick = () => { if (!busy) hideJoin(); };
$("jsGo").onclick = () => {
  if (!J || busy) return;
  if (J.state !== "member") { openJoin(); return; }
  try {   // 이 창을 연 설치 순서 화면이 있으면 그 화면으로 돌아간다(가입 창을 거쳐 열었어도)
    for (let w = window.opener, i = 0; w && !w.closed && i < 3; w = w.opener, i++) {
      if (!/\/install\.html$/.test(w.location.pathname)) continue;
      w.location.hash = "new"; w.location.hash = "new-get"; w.focus(); window.close(); return;
    }
  } catch (e) { /* 다른 화면에서 연 창 */ }
  try { window.resizeTo(820, 750); } catch (e) { /* 무시 */ }
  location.href = "../install.html#new-get";
};
$("jsCheck").onclick = () => run($("jsCheck"), "확인하는 중입니다.", async () => {
  const s = J.s, st = await JoinApi.stateOf(s);
  if (st.state === "unknown") { setMsg(JoinApi.NET, "err"); return; }
  setMsg(st.state === "wait" ? "아직 승인을 기다리고 있습니다." : "");
  showJoin(Object.assign({ s }, st));
});
$("jsCancel").onclick = () => {
  if (busy) return;
  const none = J.acct;
  if (!cancelAsk) {
    cancelAsk = true;
    $("jsCancel").textContent = none ? "한 번 더 클릭하면 삭제됩니다" : "한 번 더 클릭하면 취소됩니다";
    setMsg(none ? "계정이 삭제됩니다. 되돌릴 수 없습니다." : "신청서, 등록증 사진, 계정이 삭제됩니다. 되돌릴 수 없습니다.", "err"); return;
  }
  run($("jsCancel"), none ? "삭제하는 중입니다." : "취소하는 중입니다.", async () => {
    const r = await JoinApi.cancel(J.s);
    if (!r.ok) { setMsg(r.reason, "err"); return; }
    hideJoin();
    setMsg(r.kept ? "신청서와 사진을 삭제했습니다. 계정은 삭제하지 못했습니다. 다시 로그인한 뒤 [계정 삭제]를 클릭하세요." : none ? "계정을 삭제했습니다." : "가입 신청을 취소하고 계정을 삭제했습니다.", r.kept ? "err" : "ok");
  });
};

// 비밀번호 새로 정하기. 있는 아이디인지 없는 아이디인지는 알려 주지 않는다
$("btnForgot").onclick = () => { view("forgotBox"); $("femail").value = $("email").value; marks(); setMsg(""); $("femail").focus(); };
$("btnBack").onclick = () => { if (!busy) { view("form"); setMsg(""); } };
$("btnSend").onclick = () => {
  const em = $("femail").value.trim();
  if (!mailOk(em)) { setMsg("이메일을 다시 확인하세요.", "err"); $("femail").focus(); return; }
  run($("btnSend"), "보내는 중입니다.", async () => {
    let code = "";
    try {
      const r = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=" + CLOUD_CONFIG.apiKey, { method: "POST", headers: { "Content-Type": "application/json", "X-Firebase-Locale": "ko" }, body: JSON.stringify({ requestType: "PASSWORD_RESET", email: em }) });
      if (!r.ok) code = String(((await r.json()).error || {}).message || r.status);
    } catch (e) { setMsg(JoinApi.NET, "err"); return; }
    if (/^TOO_MANY|^RESET_PASSWORD_EXCEED/.test(code)) setMsg("여러 번 보내서 잠시 멈췄습니다. 잠시 뒤 다시 클릭하세요.", "err");
    else if (code && !/^EMAIL_NOT_FOUND/.test(code)) setMsg("메일을 보내지 못했습니다. 이메일을 확인하고 다시 클릭하세요.", "err");
    else setMsg("가입한 이메일이면 메일이 갑니다. 메일 속 링크를 클릭해 새 비밀번호를 정하세요.", "ok");
  });
};
$("femail").onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) $("btnSend").click(); };
$("btnX").onclick = () => window.close();
addEventListener("pagehide", () => { $("pw").value = ""; J = null; });
addEventListener("pageshow", (e) => { if (e.persisted) location.reload(); });
$("email").focus();

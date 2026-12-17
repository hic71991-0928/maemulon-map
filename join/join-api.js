// ============================================================================
// v2.328 (매물on-20): 중개사 회원 가입 — 신청하는 쪽 통신 (login.html, join.html)
// ----------------------------------------------------------------------------
// 창고 자리 (규칙 v4)
//   joinreq/<계정번호>              신청서. 본인, 그 사무소 대표, 사장님만 봄
//   joinreq/<계정번호>/photo/reg|biz 등록증 사진 2장. 본인과 사장님만 봄. 승인·거절 때 같은 묶음으로 삭제됨
//   joinoffice/<사업자등록번호>       가입한 사무소 찾기용(이름, 대표자, 전화, 등록번호, 주소). 번호를 알아야 한 건만 읽힘
// ★ 신청하는 동안의 로그인 표는 이 창 안에만 둔다. 이 컴퓨터의 매물ON 로그인(nls_auth)은 건드리지 않는다.
// ★ 비밀번호는 구글에 보내고 버린다. 신청서에도 넣지 않는다.
// ============================================================================
(function () {
  const CFG = (typeof self !== "undefined" && self.CLOUD_CONFIG) || {};
  const ID = (m) => "https://identitytoolkit.googleapis.com/v1/accounts:" + m + "?key=" + CFG.apiKey;
  const DB = `projects/${CFG.projectId}/databases/(default)/documents`;
  const FS = "https://firestore.googleapis.com/v1/" + DB;
  const NET = "인터넷 연결을 확인하고 다시 클릭하세요.";

  async function idCall(method, body) {
    let r, j;
    try {
      r = await fetch(ID(method), {
        method: "POST", headers: { "Content-Type": "application/json", "X-Firebase-Locale": "ko" }, body: JSON.stringify(body),
      });
      j = await r.json();
    } catch (e) { return { ok: false, net: true, reason: NET }; }
    if (r.ok) return { ok: true, j };
    const code = String((j && j.error && j.error.message) || r.status);
    const say = [
      ["EMAIL_EXISTS", "이미 있는 이메일입니다."],
      ["INVALID_PASSWORD", "비밀번호가 맞지 않습니다."],
      ["INVALID_LOGIN_CREDENTIALS", "비밀번호가 맞지 않습니다."],
      ["INVALID_EMAIL", "이메일을 다시 확인하세요."],
      ["WEAK_PASSWORD", "비밀번호가 너무 쉽습니다."],
      ["USER_DISABLED", "사용이 멈춘 계정입니다. 관리자에게 문의하세요."],
      ["TOO_MANY_ATTEMPTS", "여러 번 시도해서 잠시 멈췄습니다. 잠시 뒤 다시 클릭하세요."],
      ["OPERATION_NOT_ALLOWED", "지금은 가입을 받지 않습니다. 관리자에게 문의하세요."],
      ["ADMIN_ONLY_OPERATION", "지금은 가입을 받지 않습니다. 관리자에게 문의하세요."],
    ].find((x) => code.indexOf(x[0]) === 0);
    return { ok: false, code, reason: say ? say[1] : "처리하지 못했습니다. (" + code + ")" };
  }
  function sessionOf(j, email) {
    return { uid: j.localId || j.user_id, email: j.email || email, idToken: j.idToken || j.id_token, refreshToken: j.refreshToken || j.refresh_token,
      expiresAt: Date.now() + Math.max(60, Number(j.expiresIn || j.expires_in || 3600) - 60) * 1000 };
  }
  function claims(s) {
    try { return JSON.parse(decodeURIComponent(escape(atob(s.idToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))))); } catch (e) { return {}; }
  }
  const verified = (s) => claims(s).email_verified === true;

  // 계정 만들기. 이미 있는 이메일이면 같은 비밀번호로 이어서 한다(메일만 받고 창을 닫았던 분)
  // onlyOld = 새 비밀번호 규칙에 맞지 않는 비밀번호. 새로 만들지 않고 이미 있는 계정인지만 본다
  async function start(email, password, onlyOld) {
    let r = onlyOld ? { ok: false, code: "EMAIL_EXISTS" } : await idCall("signUp", { email, password, returnSecureToken: true });
    if (!r.ok && /^EMAIL_EXISTS/.test(r.code || "")) {
      r = await idCall("signInWithPassword", { email, password, returnSecureToken: true });
      if (!r.ok && onlyOld && !r.net && /^(INVALID_(PASSWORD|LOGIN)|EMAIL_NOT_FOUND)/.test(r.code)) return { ok: false, wrongPw: true, reason: "비밀번호는 영문과 숫자를 넣어 8~16자리로 입력하세요." };
      if (!r.ok && !r.net && /^INVALID_(PASSWORD|LOGIN)/.test(r.code)) {
        return { ok: false, wrongPw: true, reason: "이 이메일로 만든 계정이 이미 있습니다. 전에 정한 비밀번호를 입력하거나, 로그인 창의 [비밀번호를 잊으셨나요?]를 클릭하세요." };
      }
    }
    return r.ok ? { ok: true, s: sessionOf(r.j, email) } : r;
  }
  const sendMail = (s) => idCall("sendOobCode", { requestType: "VERIFY_EMAIL", idToken: s.idToken });

  // 표를 새로 받는다. 메일 확인 여부는 새 표에만 들어 있다
  async function renew(s) {
    try {
      const r = await fetch("https://securetoken.googleapis.com/v1/token?key=" + CFG.apiKey, {
        method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(s.refreshToken),
      });
      const j = await r.json();
      if (!r.ok || !j.id_token) return { ok: false, reason: "로그인 시간이 지났습니다. 창을 닫고 다시 시작하세요." };
      Object.assign(s, sessionOf(j, s.email));
      return { ok: true };
    } catch (e) { return { ok: false, net: true, reason: NET }; }
  }
  async function db(s, path, opts) {
    if (Date.now() > s.expiresAt) { const r = await renew(s); if (!r.ok) throw new Error(r.reason); }
    const o = Object.assign({ cache: "no-store" }, opts || {});
    o.headers = Object.assign({ Authorization: "Bearer " + s.idToken }, o.body ? { "Content-Type": "application/json" } : {});
    return fetch(FS + path + (path.includes("?") ? "&" : "?") + "key=" + CFG.apiKey, o);
  }

  // ------------------------------------------------------------- 값 바꾸기
  const enc = (v) => (typeof v === "boolean" ? { booleanValue: v } : typeof v === "number" ? { integerValue: String(v) } : { stringValue: String(v == null ? "" : v) });
  const encAll = (o) => { const f = {}; Object.keys(o).forEach((k) => { f[k] = enc(o[k]); }); return f; };
  function dec(doc) {
    const o = { id: decodeURIComponent(String(doc.name).split("/").pop()), rev: doc.updateTime || "" }, f = doc.fields || {};
    Object.keys(f).forEach((k) => {
      const v = f[k];
      o[k] = v.booleanValue !== undefined ? v.booleanValue : v.integerValue !== undefined ? Number(v.integerValue) : v.bytesValue !== undefined ? v.bytesValue : v.timestampValue !== undefined ? Date.parse(v.timestampValue) : v.stringValue;
    });
    return o;
  }

  // v2.337: 직원의 첫 로그인 동의. 대표가 [사람추가]로 새로 등록한 직원에게만 한 번 묻는다
  //   staffagree/<계정번호> = 약관 판, 동의한 항목, 동의한 시각(서버 시계). 본인만 쓰고 본인과 사장님만 읽는다(규칙 v7)
  //   등록한 때는 명단 글이 만들어진 시각(createTime)으로 본다. 서버가 적는 값이라 대표가 이름을 수정해도 바뀌지 않는다
  //   { ask:true } 물어야 함 / { ask:"retry" } 확인 못 함 / { agree } 이미 동의함 / {} 묻지 않는 분(대표, 이 판 전에 등록된 직원, 가입 신청 때 동의한 분)
  const AGREE_FROM = Date.parse("2026-12-16T21:55:00+09:00");
  async function askOf(s, mem, req) {
    const role = ((mem.fields || {}).role || {}).stringValue, born = Date.parse(mem.createTime);
    if (role !== "member" || !(born >= AGREE_FROM) || (req && req.status === "ok")) return {};
    try {
      const r = await db(s, "/staffagree/" + encodeURIComponent(s.uid));
      if (r.status === 404) return { ask: true };
      if (r.status === 403) return {};                       // 규칙을 앞 판으로 되돌린 때. 로그인을 막지 않는다
      if (!r.ok) return { ask: "retry" };
      const a = dec(await r.json());
      return a.at >= born ? { agree: a } : { ask: true };      // 내보낸 뒤 다시 등록했으면 다시 묻는다
    } catch (e) { return { ask: "retry" }; }
  }
  async function agreeStaff(s, a, ver) {
    const f = { terms: ver };
    ["a1", "a2", "a3", "a4", "m1", "m2", "m3"].forEach((k) => { f[k] = !!a[k]; });
    try {
      const r = await commit(s, [{ update: { name: `${DB}/staffagree/${s.uid}`, fields: encAll(f) }, updateTransforms: [{ fieldPath: "at", setToServerValue: "REQUEST_TIME" }] }]);
      if (r.ok) return { ok: true };
      return { ok: false, reason: r.status === 403 ? "저장하지 못했습니다. 대표가 등록을 취소했을 수 있습니다. 대표에게 확인하세요." : "저장하지 못했습니다. 잠시 뒤 다시 클릭하세요. (" + r.status + ")" };
    } catch (e) { return { ok: false, reason: NET }; }
  }

  // 지금 이 사람의 상태
  //   member 쓰는 중 / wait 승인 대기 중 / no 거절됨 / out 승인됐었지만 명단에 없음 / none 신청 없음 / unknown 확인 못 함
  async function stateOf(s) {
    if (CFG.adminUid && s.uid === CFG.adminUid) return { state: "member" };
    try {
      const m = await db(s, "/members/" + encodeURIComponent(s.uid));
      if (!m.ok && m.status !== 403 && m.status !== 404) return { state: "unknown" };
      const q = await db(s, "/joinreq/" + encodeURIComponent(s.uid));
      const req = q.ok ? dec(await q.json()) : null;
      if (m.ok) return Object.assign({ state: "member", req }, await askOf(s, await m.json(), req));
      if (!q.ok && q.status !== 403 && q.status !== 404) return { state: "unknown" };
      return { state: !req ? "none" : req.status === "ok" ? "out" : req.status, req };
    } catch (e) { return { state: "unknown" }; }
  }

  // 사업자등록번호로 가입한 사무소 찾기
  async function findOffice(s, bizno) {
    try {
      const r = await db(s, "/joinoffice/" + bizno);
      if (r.status === 404) return { ok: true, office: null };
      if (!r.ok) return { ok: false, reason: "조회하지 못했습니다. 잠시 뒤 다시 클릭하세요. (" + r.status + ")" };
      return { ok: true, office: dec(await r.json()) };
    } catch (e) { return { ok: false, reason: NET }; }
  }

  // v2.329: 우리 서버 함수(중개사무소 검색, 국세청 영업 확인). 안 되면 { ok:false } 만 돌려주고 가입은 막지 않는다
  const AGENCY = "https://jrvsltkntahfpzqfcftm.supabase.co/functions/v1/myall-agency";
  async function agency(token, body) {
    try {
      const r = await fetch(AGENCY, { method: "POST", cache: "no-store", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify(body), signal: AbortSignal.timeout(12000) });
      const j = await r.json();
      return j && j.ok ? j : { ok: false };
    } catch (e) { return { ok: false }; }
  }
  async function agencyOf(s, body) {
    if (Date.now() > s.expiresAt) { const r = await renew(s); if (!r.ok) return { ok: false }; }
    return agency(s.idToken, body);
  }
  const findAgency = (s, q, area) => agencyOf(s, { op: "find", q, area });
  // 영업 상태: run 영업 중, rest 휴업, closed 폐업, none 없는 번호, "" 확인 못 함
  const bizState = async (s, b) => (await agencyOf(s, { op: "biz", b })).state || "";
  const bizStateMe = async (b) => { const t = await MaemulAuth.getIdToken(); return t ? (await agency(t, { op: "biz", b })).state || "" : ""; };

  const commit = (s, writes) => db(s, ":commit", { method: "POST", body: JSON.stringify({ writes }) });
  const photoName = (uid, k) => `${DB}/joinreq/${uid}/photo/${k}`;

  // 신청서와 사진(0~2장)을 한 묶음으로 보낸다(하나라도 안 되면 아무것도 저장되지 않음)
  async function submit(s, data, photos) {
    const doc = Object.assign({}, data, { status: "wait", email: claims(s).email || s.email, createdAt: Date.now() });
    const writes = [{ update: { name: `${DB}/joinreq/${s.uid}`, fields: encAll(doc) } }];
    Object.keys(photos || {}).forEach((k) => writes.push({ update: { name: photoName(s.uid, k), fields: { data: { bytesValue: photos[k] } } } }));
    let r;
    try { r = await commit(s, writes); } catch (e) {
      // 보낸 뒤 답만 못 받았을 수 있다 → 들어갔는지 한 번 본다
      const st = await stateOf(s);
      return st.state === "wait" ? { ok: true } : { ok: false, reason: NET };
    }
    if (r.ok) return { ok: true };
    if (r.status === 403) {
      const st = await stateOf(s);
      if (st.state === "wait") return { ok: true };
      if (st.state === "member") return { ok: false, reason: "이미 매물ON을 쓰는 이메일입니다. 로그인 창에서 로그인하세요." };
      return { ok: false, reason: "신청하지 못했습니다. 그 사이 사무소가 등록되었을 수 있습니다. [이전]을 클릭하고 사업자등록번호를 다시 조회하세요." };
    }
    return { ok: false, reason: "신청하지 못했습니다. 잠시 뒤 다시 클릭하세요. (" + r.status + ")" };
  }

  // 신청 취소: 신청서와 사진을 삭제하고, 계정도 삭제한다
  async function cancel(s) {
    try {
      const del = (n) => ({ delete: n });
      const r = await commit(s, [del(photoName(s.uid, "reg")), del(photoName(s.uid, "biz")), del(`${DB}/joinreq/${s.uid}`), del(`${DB}/staffagree/${s.uid}`)]);
      if (r.status === 403) return { ok: false, reason: "취소하지 못했습니다. 그 사이 승인되었을 수 있습니다. [다시 확인]을 클릭하세요." };
      if (!r.ok) return { ok: false, reason: "취소하지 못했습니다. 잠시 뒤 다시 클릭하세요. (" + r.status + ")" };
    } catch (e) { return { ok: false, reason: NET }; }
    const a = await idCall("delete", { idToken: s.idToken });
    return a.ok ? { ok: true } : { ok: true, kept: true };
  }

  // 선택 동의(마케팅) 바꾸기. v2.339: 알림 두 가지(m2, m3)는 묻지 않고, 전에 저장된 값은 그대로 둔다
  async function saveAgree(s, a, staff) {
    const f = { m1: !!a.m1, agreedAt: Date.now() };
    const mask = Object.keys(f).map((k) => "updateMask.fieldPaths=" + k).join("&");
    try {
      const r = await db(s, `/${staff ? "staffagree" : "joinreq"}/${encodeURIComponent(s.uid)}?${mask}&currentDocument.exists=true`, { method: "PATCH", body: JSON.stringify({ fields: encAll(f) }) });
      return r.ok ? { ok: true } : { ok: false, reason: "저장하지 못했습니다. 잠시 뒤 다시 클릭하세요. (" + r.status + ")" };
    } catch (e) { return { ok: false, reason: NET }; }
  }
  // 이 컴퓨터에 로그인한 사람의 표로 바꾸기(로그인 창, 설정 창의 알림 동의)
  async function mySession() {
    const u = await MaemulAuth.getUser(), t = await MaemulAuth.getIdToken();
    return u && t ? { uid: u.uid, email: u.email, idToken: t, expiresAt: Date.now() + 60000 * 5 } : null;
  }
  // 알림 동의 칸 그리기. 가입 신청서도 첫 로그인 동의도 없는 분(예전부터 쓰던 분)에게는 보이지 않는다
  async function mountAgree(box) {
    box.hidden = true; box.textContent = "";
    const s = await mySession();
    if (!s) return;
    const st = await stateOf(s), q = st.agree || (st.req && st.req.status === "ok" ? st.req : null);
    if (!q) return;
    const h = document.createElement("div"); h.className = "agTitle"; h.textContent = "알림 동의 (선택)"; box.appendChild(h);
    const cks = [["m1", "마케팅 정보 수집과 이용 동의"]].map(([k, t]) => {
      const l = document.createElement("label"), c = document.createElement("input");
      l.className = "agRow"; c.type = "checkbox"; c.checked = !!q[k]; c.dataset.k = k;
      l.append(c, document.createTextNode(t)); box.appendChild(l); return c;
    });
    const b = document.createElement("button"); b.type = "button"; b.className = "agSave"; b.textContent = "저장";
    const m = document.createElement("span"); m.className = "agMsg"; m.setAttribute("role", "status");
    box.append(b, m);
    b.onclick = async () => {
      b.disabled = true; m.textContent = "저장하는 중입니다.";
      const a = {}; cks.forEach((c) => { a[c.dataset.k] = c.checked; });
      const now = await mySession();
      const r = !now || now.uid !== s.uid ? { ok: false, reason: "로그인이 바뀌었습니다. 창을 다시 여세요." } : await saveAgree(now, a, !!st.agree);
      m.textContent = r.ok ? "저장했습니다." : r.reason; b.disabled = false;
    };
    box.hidden = false;
  }

  // ------------------------------------------------------------- 입력값 확인
  function telOf(v) {
    const t = String(v || "").replace(/[\s.()]/g, "").replace(/-+/g, "-"), d = t.replace(/-/g, "");
    return /^[\d-]+$/.test(t) && /^(0\d{8,11}|1\d{7})$/.test(d) ? t : null;
  }
  function kakaoOf(v) {
    const t = String(v || "").trim();
    if (!t) return "";
    const m = /^(?:https?:\/\/)?((?:open\.kakao\.com\/(?:o|me)\/|pf\.kakao\.com\/_|qr\.kakao\.com\/talk\/)[^\s?#"'<>\\]+)(?:[?#].*)?$/i.exec(t);
    return m ? "https://" + m[1] : null;
  }
  // 사업자등록번호 10자리의 끝자리 맞춤(국세청 방식) → 잘못 적은 번호를 바로 알려 준다
  function bizOk(v) {
    if (!/^\d{10}$/.test(v) || /^0+$/.test(v)) return false;
    const w = [1, 3, 7, 1, 3, 7, 1, 3, 5]; let n = 0;
    for (let i = 0; i < 9; i++) n += Number(v[i]) * w[i];
    n += Math.floor((Number(v[8]) * 5) / 10);
    return (10 - (n % 10)) % 10 === Number(v[9]);
  }

  // 사진을 작게 다시 그린다. 사진 속 위치 정보(촬영 장소)도 이때 없어진다
  async function shrink(file, side, limit) {
    if (file.size > 30 * 1024 * 1024) throw new Error("30MB보다 작은 사진을 선택하세요.");
    let bmp;
    try { bmp = await createImageBitmap(file); } catch (e) { throw new Error("열 수 없는 파일입니다. JPG나 PNG 사진을 선택하세요."); }
    let k = Math.min(1, side / Math.max(bmp.width, bmp.height));
    for (let n = 0; n < 12; n++) {
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
      const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
      const u = c.toDataURL("image/jpeg", n % 2 ? 0.7 : 0.85);
      if ((u.length - 23) * 0.75 <= limit) { bmp.close(); return u; }
      if (n % 2) k *= 0.8;
    }
    throw new Error("사진이 너무 큽니다. 다른 사진을 선택하세요.");
  }

  const api = { start, sendMail, renew, verified, stateOf, findOffice, findAgency, bizState, bizStateMe, submit, cancel, agreeStaff, saveAgree, mountAgree, sessionOf, telOf, kakaoOf, bizOk, shrink, dec, NET };
  if (typeof self !== "undefined") self.JoinApi = api;
})();

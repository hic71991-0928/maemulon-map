// 홈페이지의 매물ON 가입 화면에서 크롬 확장 대신 쓰는 부분 (매물on-20, 2026-12-17)
//   가입 화면 자체(join.html, join.js, join-api.js, join-terms.js)는 매물ON 안의 파일과 똑같다.
//   만드는 법: node 마이올/매물on/홈페이지가입_만들기.js <홈페이지 폴더>
(function () {
  "use strict";
  // 다른 홈페이지가 이 화면을 안에 넣어 비밀번호를 훔쳐보지 못하게 한다
  if (window.top !== window.self) { document.documentElement.textContent = ""; throw new Error("frame"); }

  // 공개돼도 되는 설정값만 있다(6070.ai.kr/sindosi/config.js 에 이미 공개한 것과 같음). 실제 보호는 자료실 규칙이 한다.
  self.CLOUD_CONFIG = { projectId: "maemulon", apiKey: "AIzaSyAwmRXvNUn4wx0bcoZxScejJT37MG7e5Us", adminUid: "ouYf6hMl1UU1RPlUCGDp6rI0RPi1" };

  // ---- 주소 검색: 매물ON에서는 background.js 가 하는 일을 addr.html 이 한다
  let box = null, el = null, no = 0;
  const wait = {};
  const frame = () => box || (box = new Promise((ok) => {
    const f = el = document.createElement("iframe");
    f.hidden = true; f.title = "주소 검색"; f.src = "addr.html";
    addEventListener("message", (e) => {
      if (e.origin !== location.origin || e.source !== f.contentWindow || !e.data) return;
      if (e.data.ready) ok(f.contentWindow);
      else if (wait[e.data.n]) { wait[e.data.n](e.data.results || []); delete wait[e.data.n]; }
    });
    document.body.appendChild(f);
  }));
  self.chrome = { runtime: { lastError: undefined, sendMessage(m, cb) {
    const n = ++no;
    wait[n] = (results) => cb({ results });
    // 10초 안에 답이 없으면 결과 없음으로 알리고, 다음 검색은 처음부터 다시 부른다(인터넷이 잠깐 끊겼던 때)
    setTimeout(() => { if (wait[n]) { wait[n]([]); delete wait[n]; if (el) el.remove(); box = el = null; } }, 10000);
    frame().then((w) => w.postMessage({ n, q: m.query }, location.origin));
  } } };

  // ---- 창 닫기: 홈페이지에서 연 창이 아니면 크롬이 닫지 못하게 한다 → 설치 순서 화면으로 간다
  const close0 = window.close.bind(window);
  window.close = () => { close0(); setTimeout(() => { location.replace("../install.html#new"); }, 400); };

  // ---- [로그인 창]: 가입 화면의 안내 글이 말하는 「로그인 창」
  const opened = {};
  self.HomeWin = function (url, w, h) {
    if (opened[url] && !opened[url].closed) { opened[url].focus(); return; }   // 두 번 클릭해도 창은 하나
    if (screen.availWidth <= 860 || (matchMedia("(hover:none) and (pointer:coarse)").matches && screen.availWidth <= 1200)) { window.open(url, "_blank"); return; }
    const l = Math.max(0, Math.round((screen.availWidth - w) / 2)), t = Math.max(0, Math.round((screen.availHeight - h) / 2));
    opened[url] = window.open(url, "_blank", `popup=yes,width=${w},height=${h},left=${l},top=${t}`);
  };
  const x = document.getElementById("btnX"), p4 = document.getElementById("p4");
  if (p4) {
    const mk = (cls) => { const b = document.createElement("button"); b.type = "button"; b.className = cls; b.textContent = "로그인 창"; b.onclick = () => self.HomeWin("login.html", 500, 640); return b; };
    x.before(mk("btn"));
    const p = document.createElement("p"); p.append(mk("btn main")); p4.append(p);
  }
})();

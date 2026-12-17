// v2.333: 화면 위에 뜨는 창을 끌어 옮기기 (매물ON의 모든 화면이 함께 쓰는 파일)
// 의도 글 docs/intent/모든창_끌어옮기기_v1.0.md
//
// 새 창을 만들면 아래 WINS에 한 줄만 더한다.
//   [창, 잡는 줄]        제목 줄을 잡고 옮긴다
//   [창, 잡는 줄, 1]     제목 줄과 창의 빈 곳을 잡고 옮긴다 (제목 줄이 없으면 ""로 둔다)
// 여기에 넣지 않는 것: 이미 따로 옮겨지는 창(#attachListPopup, #attachPopup, #nls-entry-panel),
// 단추 밑에 붙는 선택 목록(.filter-popup), 작은 설명 글(#tipBox), 잠깐 뜨는 알림.
//
// 처음 뜨는 자리와 모양은 CSS 그대로다. 실제로 끌 때만 자리를 바꾸고, 창이 닫히면 되돌린다.
(function () {
  "use strict";
  const WINS = [
    // 매물 목록
    ["#brokerMemo .bm-ask-box", "", 1],
    ["#brokerMemo", ".bm-head"],
    ["#helpEditBox", "#helpEditTitle", 1],
    ["#workBox", "#workTitle", 1],
    ["#inlineEditor", "", 1],
    ["#helpTooltip", "", 1],
    ["#drvBox", "#drvTitle"],
    // 수정 창
    [".edit-dialog", "", 1],
    ["#attachOverlay", "", 1],
    // 중개사 관리
    ["#progBox", "#progTitle", 1],
    ["#dangerBox", "#dangerTitle", 1],
    // 추천매물
    ["#recoAskBox", "", 1],
    // 지도
    ["#miniEditor", "", 1],
    // 네이버 화면 위
    ["#nls-address-help-box", "#nls-address-help-header"],
    ["#nls-final-confirm-box", "#nls-final-confirm-title", 1],
    // 그 밖의 대화 상자(가입, 중개사 관리, 고객 관리)
    ["dialog:has(> .head)", ".head"],
    ["dialog:has(> .dgHead)", ".dgHead"],
    ["dialog", "", 1],
  ];
  const NO = "button, a, input, textarea, select, option, label, iframe, img, video, summary, [contenteditable], [draggable=true], [role=button], #nls-address-help-close";
  const PROPS = ["position", "left", "top", "right", "bottom", "margin", "width"];
  const ON_NAVER = location.hostname.endsWith("naver.com");
  const saved = new WeakMap(); // 창 → 끌기 전 style 값
  let drag = null, hover = null;

  // 글자 위인가 (글을 끌어 선택하는 것은 그대로 둔다)
  function onText(el, x, y) {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), r = document.createRange();
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (!n.data.trim()) continue;
      r.selectNodeContents(n);
      for (const c of r.getClientRects()) if (x >= c.left - 2 && x <= c.right + 2 && y >= c.top && y <= c.bottom) return true;
    }
    return false;
  }

  // 이 자리를 잡고 옮길 수 있으면 그 창을 돌려준다
  function grab(e) {
    const t = e.target;
    if (!t || !t.closest) return null;
    let box = null, win = null;
    for (const w of WINS) {
      const b = t.closest(w[0]);
      if (b && (!box || (b !== box && box.contains(b)))) { box = b; win = w; }
    }
    if (!box || t.closest(NO)) return null;
    if (ON_NAVER && !box.id.startsWith("nls-")) return null; // 네이버가 띄운 창은 건드리지 않는다
    // 대화 상자의 어두운 바깥도 그 상자로 잡히므로, 창 안일 때만
    const a = box.getBoundingClientRect();
    if (e.clientX < a.left || e.clientX > a.right || e.clientY < a.top || e.clientY > a.bottom) return null;
    const h = win[1] && t.closest(win[1]);
    if (h && box.contains(h)) return box;
    if (!win[2]) return null;
    // 스크롤 막대 위는 스크롤 그대로
    for (let p = t; p; p = p === box ? null : p.parentElement) {
      const r = p.getBoundingClientRect();
      if (p.scrollHeight > p.clientHeight && e.clientX >= r.left + p.clientLeft + p.clientWidth) return null;
      if (p.scrollWidth > p.clientWidth && e.clientY >= r.top + p.clientTop + p.clientHeight) return null;
    }
    return onText(t, e.clientX, e.clientY) ? null : box;
  }

  // 닫히면(크기 0) 처음 자리로 되돌린다
  const closed = new ResizeObserver((list) => list.forEach((x) => {
    if (x.target.getClientRects().length) return;
    const old = saved.get(x.target);
    if (old) PROPS.forEach((p) => x.target.style.setProperty(p, old[p][0], old[p][1]));
    saved.delete(x.target);
    closed.unobserve(x.target);
  }));

  function detach(box) {
    if (saved.has(box)) return;
    const s = box.style, old = {}, r = box.getBoundingClientRect(), width = getComputedStyle(box).width;
    PROPS.forEach((p) => { old[p] = [s.getPropertyValue(p), s.getPropertyPriority(p)]; });
    saved.set(box, old);
    const put = { position: "fixed", left: r.left + "px", top: r.top + "px", right: "auto", bottom: "auto", margin: "0px", width: "min(" + (parseFloat(width) + 0.05) + "px, 100vw)" }; // 0.05: 반올림으로 좁아져 글줄이 바뀌는 것 막기
    PROPS.forEach((p) => s.setProperty(p, put[p], "important"));
    closed.observe(box);
  }

  // 화면 밖으로 사라지지 않게: 위쪽은 늘 보이고, 옆은 200만큼 남아 다시 잡을 수 있다
  function place(box, left, top) {
    const keep = Math.min(200, box.offsetWidth);
    left = Math.min(Math.max(left, keep - box.offsetWidth), innerWidth - keep);
    top = Math.max(0, Math.min(top, innerHeight - 40));
    box.style.setProperty("left", left + "px", "important");
    box.style.setProperty("top", top + "px", "important");
  }

  function end() {
    if (!drag) return;
    const d = drag;
    drag = null;
    d.frames.forEach(([f, v]) => { f.style.pointerEvents = v; });
    if (!d.moved) return;
    // 끌고 놓은 것을 클릭으로 보지 않게 (창 바깥 클릭으로 닫히는 것 막기)
    const stop = (e) => { e.stopPropagation(); e.preventDefault(); };
    addEventListener("click", stop, true);
    setTimeout(() => removeEventListener("click", stop, true), 0);
  }

  document.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !e.isPrimary || e.pointerType === "touch") return;
    const box = grab(e);
    if (!box) return;
    const r = box.getBoundingClientRect();
    drag = { box, id: e.pointerId, x: e.clientX, y: e.clientY, left: r.left, top: r.top, moved: false, frames: [] };
    if (ON_NAVER) e.stopPropagation();
  }, true);

  // 끄는 동안 글이 선택되거나 쓰던 곳이 바뀌지 않게
  document.addEventListener("mousedown", (e) => {
    if (!drag) return;
    e.preventDefault();
    if (ON_NAVER) e.stopPropagation();
  }, true);

  document.addEventListener("pointermove", (e) => {
    if (!drag) {
      const box = e.pointerType === "mouse" && !e.buttons ? grab(e) : null;
      if (hover && hover !== box) hover.style.cursor = "";
      if (box) box.style.cursor = "move";
      hover = box;
      return;
    }
    if (e.pointerId !== drag.id) return;
    // 손을 뗀 신호를 놓쳤거나 끄는 중에 창이 닫혔으면 그만둔다
    if (!(e.buttons & 1) || !drag.box.getClientRects().length) { end(); return; }
    if (ON_NAVER) e.stopPropagation();
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved) {
      if (Math.abs(dx) + Math.abs(dy) < 4) return;
      drag.moved = true;
      detach(drag.box);
      try { drag.box.setPointerCapture(drag.id); } catch (x) { /* 없어도 움직인다 */ }
      document.querySelectorAll("iframe").forEach((f) => { drag.frames.push([f, f.style.pointerEvents]); f.style.pointerEvents = "none"; });
    }
    place(drag.box, drag.left + dx, drag.top + dy);
  }, true);

  ["pointerup", "pointercancel"].forEach((t) => document.addEventListener(t, (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (ON_NAVER) e.stopPropagation();
    end();
  }, true));
  // 네이버 지도가 같은 끌기를 받지 않게 (마우스 움직임도 막는다)
  if (ON_NAVER) document.addEventListener("mousemove", (e) => { if (drag) e.stopPropagation(); }, true);
  addEventListener("blur", end);
  addEventListener("resize", () => document.querySelectorAll(WINS.map((w) => w[0]).join(",")).forEach((b) => {
    if (!saved.has(b)) return;
    const r = b.getBoundingClientRect();
    place(b, r.left, r.top);
  }));
})();

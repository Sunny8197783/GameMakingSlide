/* =====================================================================
   Tiny slide engine — no dependencies, works from file://
   Keys:  → Space PageDown ↓ = next   ← PageUp ↑ Shift+Space = prev
          Home / End   F = fullscreen   N = 대본(notes)   O = overview   Esc = close
   Mouse: click right half = next, left half = prev   Touch: swipe
   URL:   #3 deep-links to slide 3 (1-based)
   ===================================================================== */
(function () {
  "use strict";
  var W = 1920, H = 1080;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var deck = document.querySelector(".deck");
  if (!deck) return;
  var slides = Array.prototype.slice.call(deck.querySelectorAll(":scope > .slide"));
  var cur = -1, timers = [], startTime = null, clockTimer = null;
  var PREVIEW = /[?&]preview=1/.test(location.search);
  if (PREVIEW) document.documentElement.classList.add("is-preview");
  var chan = null;
  if (!PREVIEW && "BroadcastChannel" in window) { try { chan = new BroadcastChannel("aion-deck"); } catch (e) { chan = null; } }
  function broadcast() { if (chan) { try { chan.postMessage({ type: "slide", n: cur + 1, total: slides.length }); } catch (e) {} } }

  /* ---------- chrome ---------- */
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  var progress = el("div", "progress", "<i></i>");
  var counter = el("div", "counter");
  var hint = el("div", "hint", "<kbd>←</kbd><kbd>→</kbd> 이동 · <kbd>N</kbd> 대본 · <kbd>O</kbd> 전체보기 · <kbd>F</kbd> 전체화면 · <kbd>P</kbd> 발표자 창");
  var notes = el("div", "notes-panel",
    '<div class="np-head"><span class="np-title"></span><span class="np-meta"><span class="np-time"></span> · 경과 <span class="np-clock">00:00</span></span></div>' +
    '<div class="np-body"></div><div class="np-next"></div>');
  notes.setAttribute("aria-live", "polite");
  document.body.appendChild(progress);
  document.body.appendChild(counter);
  document.body.appendChild(hint);
  document.body.appendChild(notes);
  setTimeout(function () { hint.classList.add("hide"); }, 4500);
  if (PREVIEW) {
    var ps = document.createElement("style");
    ps.textContent = ".is-preview .progress,.is-preview .counter,.is-preview .hint,.is-preview .notes-panel{display:none!important}" +
      ".is-preview *,.is-preview *::before,.is-preview *::after{transition-duration:0s!important;animation-duration:0s!important;transition-delay:0s!important;animation-delay:0s!important}";
    document.head.appendChild(ps);
    reduce = true;
  }

  /* ---------- scale stage to viewport (letterboxed) ---------- */
  function fit() {
    if (document.body.classList.contains("overview")) { layoutOverview(); return; }
    var s = Math.min(window.innerWidth / W, window.innerHeight / H);
    deck.style.position = "absolute";
    deck.style.left = "50%"; deck.style.top = "50%";
    deck.style.transform = "translate(-50%,-50%) scale(" + s + ")";
  }
  window.addEventListener("resize", fit);

  /* ---------- entrance animations ---------- */
  function resetAnims(slide) {
    slide.querySelectorAll("[data-anim],[data-stagger]").forEach(function (n) { n.classList.remove("in"); });
    slide.querySelectorAll("[data-stagger] > *").forEach(function (n) { n.classList.remove("in"); });
    slide.querySelectorAll(".flow .step").forEach(function (n) { n.classList.remove("lit", "done", "current"); });
    slide.querySelectorAll("[data-count]").forEach(function (n) { n.textContent = fmt(0, n); });
  }
  function playAnims(slide) {
    var step = parseInt(slide.getAttribute("data-step") || "90", 10); // auto-delay between [data-anim] blocks
    var auto = 120;
    slide.querySelectorAll("[data-anim],[data-stagger]").forEach(function (n) {
      var d = n.hasAttribute("data-delay") ? parseInt(n.getAttribute("data-delay"), 10) : auto;
      auto += step;
      if (n.hasAttribute("data-anim")) n.style.setProperty("--d", (reduce ? 0 : d) + "ms");
      if (n.hasAttribute("data-stagger")) {
        var gap = parseInt(n.getAttribute("data-stagger") || "75", 10) || 75;
        var base = n.hasAttribute("data-anim") ? d + 120 : d;
        Array.prototype.forEach.call(n.children, function (c, i) {
          c.style.setProperty("--d", (reduce ? 0 : base + i * gap) + "ms");
        });
        auto = Math.max(auto, base + n.children.length * gap);
      }
      n.__delay = d;
    });
    void slide.offsetWidth; // reflow so the transition replays
    slide.querySelectorAll("[data-anim],[data-stagger]").forEach(function (n) { n.classList.add("in"); });
    // counters
    slide.querySelectorAll("[data-count]").forEach(function (n) {
      var host = n.closest("[data-anim],[data-stagger] > *");
      var d = parseInt(n.getAttribute("data-delay") || "", 10);
      if (isNaN(d)) d = host ? (parseInt(getComputedStyle(host).getPropertyValue("--d"), 10) || 0) + 150 : 250;
      count(n, reduce ? 0 : d);
    });
    // flows
    slide.querySelectorAll(".flow").forEach(function (f) { runFlow(f); });
  }

  /* ---------- counters: <span data-count="1396" data-decimals="0" data-duration="1600"> ---------- */
  function fmt(v, n) {
    var dec = parseInt(n.getAttribute("data-decimals") || "0", 10);
    var s = dec ? v.toFixed(dec) : Math.round(v).toLocaleString("ko-KR");
    if (n.hasAttribute("data-nogroup")) s = dec ? v.toFixed(dec) : String(Math.round(v));
    return (n.getAttribute("data-prefix") || "") + s + (n.getAttribute("data-suffix") || "");
  }
  function count(n, delay) {
    var target = parseFloat(n.getAttribute("data-count")) || 0;
    var from = parseFloat(n.getAttribute("data-from") || "0");
    var dur = reduce ? 0 : parseInt(n.getAttribute("data-duration") || "1600", 10);
    if (!dur) { n.textContent = fmt(target, n); return; }
    n.textContent = fmt(from, n);
    timers.push(setTimeout(function () {
      var t0 = performance.now();
      (function tick(t) {
        if (!n.isConnected) return;
        var p = Math.min(1, (t - t0) / dur);
        var e = p === 1 ? 1 : 1 - Math.pow(2, -10 * p); // easeOutExpo
        n.textContent = fmt(from + (target - from) * e, n);
        if (p < 1 && n.closest(".slide").classList.contains("is-active")) requestAnimationFrame(tick);
        else n.textContent = fmt(target, n);
      })(t0);
    }, delay));
  }

  /* ---------- flow: steps light up in sequence ---------- */
  function runFlow(f) {
    var steps = f.querySelectorAll(".step");
    var interval = parseInt(f.getAttribute("data-interval") || "650", 10);
    var start = parseInt(f.getAttribute("data-delay") || "500", 10);
    if (reduce) { steps.forEach(function (s, i) { s.classList.add("lit"); if (i < steps.length - 1) s.classList.add("done"); }); return; }
    steps.forEach(function (s, i) {
      timers.push(setTimeout(function () {
        if (i > 0) { steps[i - 1].classList.add("done"); steps[i - 1].classList.remove("current"); }
        s.classList.add("lit", "current");
        if (i === steps.length - 1 && !f.hasAttribute("data-keep-pulse")) {
          timers.push(setTimeout(function () { s.classList.remove("current"); }, 2400));
        }
      }, start + i * interval));
    });
  }

  /* ---------- media: play videos on the active slide only ---------- */
  function media(slide, on) {
    slide.querySelectorAll("video").forEach(function (v) {
      if (on) {
        v.muted = !v.hasAttribute("data-sound") ? true : v.muted;
        if (v.hasAttribute("data-restart")) { try { v.currentTime = 0; } catch (e) {} }
        var p = v.play(); if (p && p.catch) p.catch(function () {});
      } else { v.pause(); }
    });
  }

  /* ---------- navigation ---------- */
  function go(i, fromHash) {
    if (!slides.length) return;
    i = Math.max(0, Math.min(slides.length - 1, i));
    if (i === cur) return;
    timers.forEach(clearTimeout); timers = [];
    slides.forEach(function (s, k) {
      s.classList.toggle("is-active", k === i);
      s.classList.toggle("is-past", k < i);
      s.setAttribute("aria-hidden", k === i ? "false" : "true");
      if (k !== i) { resetAnims(s); media(s, false); }
    });
    cur = i;
    var s = slides[i];
    resetAnims(s);
    requestAnimationFrame(function () { playAnims(s); });
    media(s, true);
    progress.firstChild.style.width = ((i + 1) / slides.length * 100) + "%";
    counter.innerHTML = "<b>" + pad(i + 1) + "</b> / " + pad(slides.length);
    if (!fromHash) { try { history.replaceState(null, "", "#" + (i + 1)); } catch (e) { location.hash = "#" + (i + 1); } }
    if (startTime === null && i > 0) startClock();
    renderNotes();
    if (document.body.classList.contains("overview")) markOverview();
    broadcast();
  }
  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function next() { go(cur + 1); }
  function prev() { go(cur - 1); }

  /* ---------- notes (대본) ---------- */
  function titleOf(s) {
    if (!s) return "";
    var h = s.getAttribute("data-title") || (s.querySelector("h1,h2,blockquote,h3") || {}).textContent || "";
    return h.replace(/\s+/g, " ").trim().slice(0, 60);
  }
  function renderNotes() {
    var s = slides[cur], a = s.querySelector("aside.notes");
    notes.querySelector(".np-title").textContent = pad(cur + 1) + " · " + titleOf(s);
    notes.querySelector(".np-time").textContent = a && a.getAttribute("data-time") ? "⏱ " + a.getAttribute("data-time") : "";
    notes.querySelector(".np-body").innerHTML = a ? a.innerHTML.trim().replace(/\n[ \t]+/g, "\n") : "<span style='color:var(--ink-3)'>(대본 없음)</span>";
    notes.querySelector(".np-next").textContent = slides[cur + 1] ? "다음 → " + titleOf(slides[cur + 1]) : "마지막 슬라이드";
  }
  function startClock() {
    startTime = Date.now();
    clockTimer = setInterval(function () {
      var t = Math.floor((Date.now() - startTime) / 1000);
      notes.querySelector(".np-clock").textContent = pad(Math.floor(t / 60)) + ":" + pad(t % 60);
    }, 1000);
  }
  function toggleNotes() { notes.classList.toggle("open"); }

  /* ---------- overview (O) ---------- */
  var ovCells = [];
  function openOverview() {
    document.body.classList.add("overview");
    deck.style.transform = ""; deck.style.position = ""; deck.style.left = ""; deck.style.top = "";
    slides.forEach(function (s) { s.style.display = "none"; });
    ovCells = slides.map(function (s, i) {
      var cell = el("div", "ov-cell"), inner = el("div", "ov-inner");
      var clone = s.cloneNode(true);
      clone.style.display = ""; clone.classList.add("is-active"); clone.classList.remove("is-past");
      clone.querySelectorAll("video").forEach(function (v) { v.removeAttribute("autoplay"); v.pause && v.pause(); });
      clone.querySelectorAll("[data-count]").forEach(function (n) { n.textContent = fmt(parseFloat(n.getAttribute("data-count")) || 0, n); });
      clone.querySelectorAll(".flow .step").forEach(function (n) { n.classList.add("lit", "done"); });
      inner.appendChild(clone); cell.appendChild(inner);
      cell.appendChild(el("span", "ov-num", pad(i + 1)));
      cell.addEventListener("click", function (e) { e.stopPropagation(); closeOverview(); go(i); });
      deck.appendChild(cell);
      return cell;
    });
    layoutOverview(); markOverview();
    var c = ovCells[cur]; if (c) c.scrollIntoView({ block: "center" });
  }
  function layoutOverview() {
    ovCells.forEach(function (c) { var w = c.clientWidth; c.firstChild.style.transform = "scale(" + (w / W) + ")"; });
  }
  function markOverview() { ovCells.forEach(function (c, i) { c.classList.toggle("cur", i === cur); }); }
  function closeOverview() {
    ovCells.forEach(function (c) { c.remove(); }); ovCells = [];
    slides.forEach(function (s) { s.style.display = ""; });
    document.body.classList.remove("overview");
    fit();
  }
  function toggleOverview() { document.body.classList.contains("overview") ? closeOverview() : openOverview(); }

  /* ---------- fullscreen ---------- */
  function toggleFs() {
    if (!document.fullscreenElement) { (document.documentElement.requestFullscreen || function () {}).call(document.documentElement); }
    else { document.exitFullscreen && document.exitFullscreen(); }
  }

  /* ---------- input ---------- */
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target; if (t && (t.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(t.tagName))) return;
    var k = e.key;
    var ov = document.body.classList.contains("overview");
    if (ov && k !== "o" && k !== "O" && k !== "Escape" && k !== "Enter") {
      if (k === "ArrowRight") { go(cur + 1); markOverview(); e.preventDefault(); }
      else if (k === "ArrowLeft") { go(cur - 1); markOverview(); e.preventDefault(); }
      return;
    }
    if (k === "ArrowRight" || k === "PageDown" || k === "ArrowDown" || (k === " " && !e.shiftKey)) { next(); e.preventDefault(); }
    else if (k === "ArrowLeft" || k === "PageUp" || k === "ArrowUp" || (k === " " && e.shiftKey)) { prev(); e.preventDefault(); }
    else if (k === "Home") { go(0); e.preventDefault(); }
    else if (k === "End") { go(slides.length - 1); e.preventDefault(); }
    else if (k === "f" || k === "F") { toggleFs(); }
    else if (k === "n" || k === "N") { toggleNotes(); }
    else if (k === "o" || k === "O") { toggleOverview(); }
    else if ((k === "p" || k === "P") && !PREVIEW) { openPresenter(); }
    else if (k === "Enter" && ov) { closeOverview(); }
    else if (k === "Escape") { if (ov) closeOverview(); else notes.classList.remove("open"); }
  });
  document.addEventListener("click", function (e) {
    if (document.body.classList.contains("overview")) return;
    if (e.target.closest("a,button,video,input,textarea,select,.notes-panel,.counter,[data-noclick]")) return;
    if (window.getSelection && String(window.getSelection())) return;
    (e.clientX < window.innerWidth / 2) ? prev() : next();
  });
  var tx = null, ty = null;
  document.addEventListener("touchstart", function (e) { var p = e.changedTouches[0]; tx = p.clientX; ty = p.clientY; }, { passive: true });
  document.addEventListener("touchend", function (e) {
    if (tx === null || document.body.classList.contains("overview")) return;
    var p = e.changedTouches[0], dx = p.clientX - tx, dy = p.clientY - ty; tx = ty = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) { dx < 0 ? next() : prev(); e.preventDefault(); }
  });
  var wheelLock = 0;
  document.addEventListener("wheel", function (e) {
    if (document.body.classList.contains("overview") || e.target.closest(".notes-panel")) return;
    var now = Date.now(); if (now < wheelLock || Math.abs(e.deltaY) < 30) return;
    wheelLock = now + 800; e.deltaY > 0 ? next() : prev();
  }, { passive: true });
  window.addEventListener("hashchange", function () { var n = parseInt(location.hash.slice(1), 10); if (n) go(n - 1, true); });

  /* ---------- presenter view (P) + BroadcastChannel sync ---------- */
  function openPresenter() {
    var w = window.open("presenter.html#" + (cur + 1), "aion-presenter", "width=1280,height=800");
    if (w) { try { w.focus(); } catch (e) {} }
    setTimeout(broadcast, 800);
  }
  if (chan) {
    chan.onmessage = function (ev) {
      var m = ev.data || {};
      if (m.type === "goto" && m.n) go(parseInt(m.n, 10) - 1);
      else if (m.type === "next") next();
      else if (m.type === "prev") prev();
      else if (m.type === "hello") broadcast();
    };
  }

  /* ---------- boot ---------- */
  slides.forEach(function (s, i) { s.setAttribute("role", "region"); s.setAttribute("aria-label", (i + 1) + " / " + slides.length); });
  fit();
  var start = parseInt((location.hash || "").slice(1), 10);
  go(start ? start - 1 : 0, true);

  window.Deck = { go: function (n) { go(n - 1); }, next: next, prev: prev, get index() { return cur + 1; }, get total() { return slides.length; }, toggleNotes: toggleNotes, toggleOverview: toggleOverview, openPresenter: openPresenter };
})();

# Deck components — 경보 이전 발표 덱

Files: `index.html` (ships with `<!-- SLIDES -->` marker + one cover placeholder), `deck.css`, `deck.js`, `assets/`.
Live examples of every layout: `_shell_examples.html`. All paths relative; works from `file://` and GitHub Pages. Only external dep: Pretendard (jsdelivr), fallback Malgun Gothic.

Stage is **1920x1080 px**, scaled to the window. Write every size in stage px. Each slide is one `<section class="slide LAYOUT">` placed directly inside `.deck` (insert at `<!-- SLIDES -->`; delete the placeholder cover).

## Keys
→ / Space / PageDown / ↓ next · ← / Shift+Space / PageUp / ↑ prev · Home / End · **F** fullscreen · **N** 대본 panel · **O** overview (click a tile, Esc closes) · click right/left half · swipe · mouse wheel · `#n` deep link (1-based). `window.Deck.go(n)` is available.

## Animation attributes
- `data-anim="fade-up | fade | scale | slide-left | slide-right"` on any element. Elements animate in document order, auto-delayed 90 ms apart (change per slide with `data-step="70"` on the section). Override with `data-delay="400"` (ms from slide start).
- `data-stagger` (or `data-stagger="90"` = gap ms) on a parent: each child fades up in turn. Can be combined with `data-anim` on the same parent.
- Replays every time the slide becomes active. `prefers-reduced-motion` turns everything instant.
- Counters: `<span data-count="1396">0</span>` (opt: `data-decimals`, `data-duration` ms, `data-from`, `data-prefix`, `data-suffix`, `data-nogroup` to skip the thousands comma). Starts when its animated parent appears.
- Flow: `.flow` steps light up one by one (`data-interval="650"`, `data-delay="500"`, `data-keep-pulse` keeps the last step pulsing; `.flow.teal` = teal dots).
- Decorative: `.kicker` (pulsing siren dot; `.kicker.teal`), `<div class="siren-rings" aria-hidden="true"><i></i><i></i><i></i></div>`, `.pulse`.

## Text helpers
`h1` 124px · `h2` 76px · `h3` 38px · `p/li` 32px · `.lead` 40px · `.small` · `.hl` (amber) · `.hl-teal` · `.mark` (highlighter) · `.mono` · `ul.ticks` (teal check bullets) · `.chips > .chip(.amber|.teal)` · `.source` (bottom-left source line, 20px) · `.brand` (top bar) · `.panel(.glow-amber|.glow-teal)` · `.cols` / `.cols.c3`.

## Notes (대본)
Put `<aside class="notes" data-time="30초">…</aside>` anywhere inside the slide (hidden on stage). **N** shows it in a bottom drawer with slide title, timing hint, elapsed clock (starts when you leave slide 1) and the next slide title. Newlines are kept; `<em>` = amber emphasis. Optional `data-title="…"` on the section sets the title used in notes/overview.

## Media conventions
- Images/videos in `assets/` (e.g. `assets/shot-cpr.jpg`, `assets/demo-elder.mp4`). Prefer JPG/WebP ≤ 400 KB, MP4 H.264 ≤ ~15 MB.
- Video: `<video src="assets/x.mp4" muted playsinline loop preload="metadata"></video>` — the engine plays it when the slide becomes active and pauses it on leave. Add `data-restart` to rewind on each visit, `data-sound` to allow audio.
- Missing asset: `<div class="frame placeholder">assets/x.jpg</div>`.

---

## Layouts (copy-paste)

### .s-cover
```html
<section class="slide s-cover" data-title="표지">
  <div class="cover-art"><img src="assets/cover.jpg" alt=""></div> <!-- optional background -->
  <div class="siren-rings" aria-hidden="true"><i></i><i></i><i></i></div>
  <div class="kicker" data-anim="fade">AI:ON 2026 · 팀 HWH · T-2026-0034</div>
  <h1 data-anim="fade-up">경보 이전<span class="sub-en">Before the Siren</span></h1>
  <p class="lead" data-anim="fade-up">한 줄 소개</p>
  <div class="meta" data-stagger>
    <div>엔진<b>Unity 6.3 URP</b></div>
    <div>제작<b>Claude Code + MCP for Unity</b></div>
  </div>
  <aside class="notes" data-time="20초">대본</aside>
</section>
```

### .s-section (chapter divider)
```html
<section class="slide s-section" data-title="01 문제">
  <div class="big-num" aria-hidden="true">01</div>
  <div class="rule" data-anim="slide-left"></div>
  <div class="kicker" data-anim="fade">문제 정의</div>
  <h2 data-anim="fade-up">경보는 울리는데,<br><span class="hl">무엇을 할지</span>는 모른다</h2>
  <p class="lead" data-anim="fade-up">부제</p>
  <aside class="notes" data-time="15초">…</aside>
</section>
```

### .s-split (text + media; add `media-left` to flip)
```html
<section class="slide s-split">
  <div class="split-text">
    <div class="kicker teal" data-anim="fade">게임 구성</div>
    <h2 data-anim="fade-up">제목</h2>
    <p data-anim="fade-up">설명</p>            <!-- or ul.ticks -->
    <ul class="ticks" data-stagger><li>항목</li><li>항목</li></ul>
  </div>
  <div class="split-media" data-anim="scale">
    <div class="frame"><img src="assets/x.jpg" alt="설명"><span class="tag">플레이 화면</span><div class="cap">캡션</div></div>
  </div>
  <aside class="notes">…</aside>
</section>
```
`.frame` is 16:10 by default; override with `style="aspect-ratio:16/9"`. `.frame.contain` = letterbox instead of crop.

### .s-cards (3 default · `.cards.c4` four · `.cards.c2` two)
```html
<section class="slide s-cards">
  <div class="kicker" data-anim="fade">핵심 설계</div>
  <h2 data-anim="fade-up">세 가지 원칙</h2>
  <div class="cards" data-stagger="90">
    <div class="card"><div class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></div><h3>비폭력</h3><p>설명</p></div>
    <div class="card teal"><div class="num-tag">02</div><h3>공식 출처</h3><p>설명</p></div>
    <div class="card"><div class="ico">🔥</div><h3>제목</h3><p>설명</p></div>
  </div>
</section>
```
`.card.teal` = teal accent. `.ico` accepts inline SVG or a glyph; `.num-tag` is an alternative to the icon.

### .s-flow (pipeline that lights up in sequence)
```html
<section class="slide s-flow">
  <div class="kicker" data-anim="fade">AI 제작 파이프라인</div>
  <h2 data-anim="fade-up">사람이 방향을, AI가 반복을</h2>
  <div class="flow" data-anim="fade" data-interval="600">
    <div class="step"><div class="dot">1</div><div class="bar"></div><h3>병렬 구현</h3><p>설명</p></div>
    <div class="step"><div class="dot">2</div><div class="bar"></div><h3>Unity 통합</h3><p>설명</p></div>
    <div class="step"><div class="dot">3</div><div class="bar"></div><h3>리뷰</h3><p>설명</p></div>
    <div class="step teal"><div class="dot">4</div><div class="bar"></div><h3>수정</h3><p>설명</p></div>
  </div>
</section>
```
Up to 5-6 steps per row; for 7-8 use `<div class="flow wrap">` (4 per row).

### .s-stats (animated counters; `.stats.c2` / `.stats.c4`)
```html
<section class="slide s-stats">
  <div class="kicker teal" data-anim="fade">결과</div>
  <h2 data-anim="fade-up">검증된 완성도</h2>
  <div class="stats" data-stagger="90">
    <div class="stat teal"><div class="val"><span data-count="1396">0</span></div><div class="lbl">EditMode 테스트 통과</div><div class="sub">1396 / 1396</div></div>
    <div class="stat"><div class="val"><span data-count="2">0</span><span class="unit">개</span></div><div class="lbl">엔딩</div></div>
    <div class="stat"><div class="val"><span data-count="30">0</span><span class="unit">분</span></div><div class="lbl">교사용 수업</div></div>
  </div>
</section>
```

### .s-quote
```html
<section class="slide s-quote">
  <div class="kicker" data-anim="fade">2차 멘토링</div>
  <blockquote data-anim="fade-up">콘텐츠 생산성을 높이는 <span class="hl">시나리오 생산 툴</span>을 만들어 보세요.</blockquote>
  <cite data-anim="fade">멘토 피드백</cite>
  <p class="answer" data-anim="fade-up">→ 그래서 AiOn Scenario Studio를 만들었습니다</p>
</section>
```

### .s-rubric (6 criteria bars; `--w` = bar length in %)
```html
<section class="slide s-rubric">
  <div class="kicker" data-anim="fade">심사 기준 매핑</div>
  <h2 data-anim="fade-up">100점, 어디서 보여드리나</h2>
  <div class="rubric" data-stagger="70">
    <div class="row"><div class="name">문제 해결 완성도·실용성<small>2장 · 게임</small></div><div class="track"><div class="fill" style="--w:80"></div></div><div class="pts">20<span>점</span></div></div>
    <!-- … 5 more rows: AI 활용 20 / 결과 구현 25 (--w:100) / 협업·멘토링 10 / 확장·파급력 10 / 발표·시연 15 -->
  </div>
</section>
```
Bars grow when the slide is active. Optional `<div class="where">…</div>` as a 4th child of `.row` for a sub-line under the bar.

### .s-media-full (full-bleed image/video)
```html
<section class="slide s-media-full">
  <video src="assets/demo.mp4" muted playsinline loop preload="metadata" data-restart></video>  <!-- or <img src="assets/x.jpg" alt=""> -->
  <div class="shade"></div>
  <div class="caption">
    <div class="kicker" data-anim="fade">시연</div>
    <h2 data-anim="fade-up">304호, 할머니의 시선으로</h2>
    <p data-anim="fade-up">캡션</p>
  </div>
</section>
```

### .s-end
```html
<section class="slide s-end">
  <div class="siren-rings" aria-hidden="true"><i></i><i></i><i></i></div>
  <div class="kicker" data-anim="fade">감사합니다</div>
  <h1 data-anim="scale">경보가 울리기 <span class="hl">전에</span></h1>
  <p class="lead" data-anim="fade-up">한 줄 마무리</p>
  <div class="links" data-stagger>
    <span class="chip amber">github.com/Sunny8197783/AiOnUnity</span>
    <span class="chip teal">팀 HWH</span>
  </div>
</section>
```

## Density rules
One h2 + max ~5 bullets or 2 short paragraphs per slide; cards ≤ 4; flow ≤ 6 per row. Slides do not scroll — split instead. Never invent numbers; any figure on a slide must come from the repo docs.

## Theme tokens (`:root` in deck.css)
`--bg #0b0f14`, `--bg-2 #111821`, `--amber #ffb020`, `--teal #2ec4b6`, `--ink/--ink-2/--ink-3` text tiers, `--dur` 760 ms entrance, `--ease`.
Print / Save as PDF: Ctrl+P prints one slide per 1920x1080 page.

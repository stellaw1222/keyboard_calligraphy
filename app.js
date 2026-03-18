const el = {
  appTitle: document.getElementById("appTitle"),
  appSubtitle: document.getElementById("appSubtitle"),
  padTitle: document.getElementById("padTitle"),
  pageTitle: document.getElementById("pageTitle"),
  rulesTitle: document.getElementById("rulesTitle"),
  rulesBody: document.getElementById("rulesBody"),
  rulesTip: document.getElementById("rulesTip"),
  padHint: document.getElementById("padHint"),
  langZh: document.getElementById("langZh"),
  langEn: document.getElementById("langEn"),
  pad: document.getElementById("pad"),
  page: document.getElementById("page"),
  hud: document.getElementById("hud"),
  btnClearPad: document.getElementById("btnClearPad"),
  btnClearPage: document.getElementById("btnClearPage"),
  btnLayout: document.getElementById("btnLayout"),
  btnDownload: document.getElementById("btnDownload"),
};

const I18N = {
  zh: {
    docTitle: "键盘控制笔画｜交互式书写",
    appTitle: "键盘控制笔画",
    appSubtitle: "触控板/鼠标在写字区书写，笔画风格由按键实时决定",
    padTitle: "写字区",
    pageTitle: "成品区",
    rulesTitle: "规则",
    btnClearPad: "清空写字区",
    btnClearPage: "清空成品",
    btnDownload: "导出 PNG",
    btnLayoutPrefix: "布局",
    btnLayoutUnit: "块",
    padHint:
      "Shift：加压｜Q/W：收笔｜R：起笔圆润｜T：顿笔｜Z/X/C：墨量｜Space：留白停顿｜Enter：换行布局",
    rulesTip: "提示：写字区用触控板/鼠标书写，成品区按当前规则同步生成。",
    labels: {
      shift: "加压",
      normal: "常规",
      pressure: "加压",
      endSharp: "尖收",
      endRound: "圆收",
      startNormal: "常规",
      startRound: "起笔圆润",
      startDunbi: "顿笔",
      inkLow: "少",
      inkMid: "中",
      inkHigh: "多",
      pauseOn: "停顿中",
      pause: "留白/停顿",
      pos: (row, col) => `行 ${row} 列 ${col}`,
    },
    rules: [
      { title: "按压", items: [{ key: "Shift", text: "加压（按住越久越强）" }] },
      { title: "起笔", items: [{ key: "R", text: "起笔圆润" }, { key: "T", text: "顿笔" }] },
      { title: "收笔", items: [{ key: "Q", text: "尖收" }, { key: "W", text: "圆收" }] },
      { title: "墨量", items: [{ key: "Z", text: "少" }, { key: "X", text: "中" }, { key: "C", text: "多" }] },
      {
        title: "排版/留白",
        items: [
          { key: "Space", text: "留白停顿（落笔中按住：停墨；未落笔：下一格）" },
          { key: "Enter", text: "换行布局" },
        ],
      },
    ],
  },
  en: {
    docTitle: "Keyboard-Controlled Strokes",
    appTitle: "Keyboard-Controlled Strokes",
    appSubtitle: "Write in the pad with trackpad/mouse. Stroke style follows your keys in real time.",
    padTitle: "Writing Pad",
    pageTitle: "Output",
    rulesTitle: "Rules",
    btnClearPad: "Clear Pad",
    btnClearPage: "Clear Output",
    btnDownload: "Export PNG",
    btnLayoutPrefix: "Layout",
    btnLayoutUnit: "blocks",
    padHint:
      "Shift: pressure | Q/W: stroke ending | R: round start | T: dunbi | Z/X/C: ink | Space: pause/blank | Enter: new line",
    rulesTip: "Tip: write in the pad with trackpad/mouse. Output is generated using current rules.",
    labels: {
      shift: "Pressure",
      normal: "Normal",
      pressure: "Pressure",
      endSharp: "Sharp end",
      endRound: "Round end",
      startNormal: "Normal",
      startRound: "Round start",
      startDunbi: "Dunbi",
      inkLow: "Low",
      inkMid: "Med",
      inkHigh: "High",
      pauseOn: "Pausing",
      pause: "Pause/blank",
      pos: (row, col) => `Row ${row} Col ${col}`,
    },
    rules: [
      { title: "Pressure", items: [{ key: "Shift", text: "Increase pressure (stronger the longer you hold)" }] },
      { title: "Start", items: [{ key: "R", text: "Round start" }, { key: "T", text: "Dunbi (press at start)" }] },
      { title: "End", items: [{ key: "Q", text: "Sharp end" }, { key: "W", text: "Round end" }] },
      { title: "Ink", items: [{ key: "Z", text: "Low" }, { key: "X", text: "Medium" }, { key: "C", text: "High" }] },
      {
        title: "Layout / Pause",
        items: [
          { key: "Space", text: "Pause/blank (hold while drawing: no ink; when idle: next block)" },
          { key: "Enter", text: "New line layout" },
        ],
      },
    ],
  },
};

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

function makeLayers(displayCanvas) {
  const displayCtx = displayCanvas.getContext("2d", { alpha: false });
  const paperCanvas = document.createElement("canvas");
  const inkCanvas = document.createElement("canvas");
  const paperCtx = paperCanvas.getContext("2d", { alpha: false });
  const inkCtx = inkCanvas.getContext("2d", { alpha: true });
  const size = { w: 1, h: 1, dpr: 1 };

  const resize = (cssW, cssH) => {
    const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    const w = Math.max(1, Math.floor(cssW * dpr));
    const h = Math.max(1, Math.floor(cssH * dpr));
    size.w = w;
    size.h = h;
    size.dpr = dpr;
    displayCanvas.width = w;
    displayCanvas.height = h;
    paperCanvas.width = w;
    paperCanvas.height = h;
    inkCanvas.width = w;
    inkCanvas.height = h;
  };

  const clearInk = () => {
    inkCtx.setTransform(1, 0, 0, 1, 0, 0);
    inkCtx.clearRect(0, 0, inkCanvas.width, inkCanvas.height);
  };

  const render = () => {
    displayCtx.setTransform(1, 0, 0, 1, 0, 0);
    displayCtx.clearRect(0, 0, size.w, size.h);
    displayCtx.drawImage(paperCanvas, 0, 0);
    displayCtx.drawImage(inkCanvas, 0, 0);
  };

  return {
    displayCanvas,
    displayCtx,
    paperCanvas,
    paperCtx,
    inkCanvas,
    inkCtx,
    size,
    resize,
    clearInk,
    render,
  };
}

const pad = makeLayers(el.pad);
const page = makeLayers(el.page);

const state = {
  lang: "zh",
  shiftDown: false,
  shiftDownAt: 0,
  spaceDown: false,
  endCap: "sharp",
  startCap: "normal",
  ink: "mid",
  drawing: false,
  pointerId: null,
  prev: null,
  prevSmooth: null,
  prevSmoothPrev: null,
  startAnchor: null,
  startPending: false,
  pageLayout: 4,
  cursor: {
    col: 0,
    row: 0,
    margin: 30,
    cell: 220,
    gap: 18,
    cols: 2,
    rows: 2,
  },
};

try {
  const saved = localStorage.getItem("kc_lang");
  if (saved === "zh" || saved === "en") state.lang = saved;
} catch {}

function shiftPressure(now) {
  if (!state.shiftDown) return { t: 0, mult: 1 };
  const start = state.shiftDownAt || now;
  const dt = Math.max(0, now - start);
  const rampMs = 900;
  const t = clamp(dt / rampMs, 0, 1);
  const maxExtra = 1.15;
  const mult = 1 + t * maxExtra;
  return { t, mult };
}

function getSettings(now = performance.now()) {
  const dict = I18N[state.lang] || I18N.zh;
  const capLabel = state.endCap === "sharp" ? dict.labels.endSharp : dict.labels.endRound;
  const startLabel =
    state.startCap === "roundStart"
      ? dict.labels.startRound
      : state.startCap === "dunbi"
        ? dict.labels.startDunbi
        : dict.labels.startNormal;
  const inkLabel = state.ink === "low" ? dict.labels.inkLow : state.ink === "high" ? dict.labels.inkHigh : dict.labels.inkMid;

  const p = shiftPressure(now);
  const pressure = p.mult;
  const baseR = state.ink === "low" ? 3.2 : state.ink === "high" ? 5.0 : 4.1;
  const r = baseR * pressure;

  const alphaBase = state.ink === "low" ? 0.65 : state.ink === "high" ? 0.96 : 0.82;
  const alpha = clamp(alphaBase * (1 + p.t * 0.14), 0.25, 0.995);

  const skip = state.ink === "low" ? 0.33 : state.ink === "high" ? 0.02 : 0.12;

  const spacingMul = 0.62;
  const smoothK = 0.42;

  return {
    capLabel,
    startLabel,
    inkLabel,
    pressureT: p.t,
    r,
    alpha,
    skip,
    spacingMul,
    smoothK,
  };
}

function renderRules() {
  const dict = I18N[state.lang] || I18N.zh;
  if (el.rulesTitle) el.rulesTitle.textContent = dict.rulesTitle;
  if (el.rulesTip) el.rulesTip.textContent = dict.rulesTip;
  if (!el.rulesBody) return;
  el.rulesBody.innerHTML = dict.rules
    .map(
      (g) =>
        `<div class="rulesGroup"><div class="rulesGroupTitle">${g.title}</div>${g.items
          .map((it) => `<div class="rulesRow"><span class="rulesKey">${it.key}</span><span class="rulesText">${it.text}</span></div>`)
          .join("")}</div>`,
    )
    .join("");
}

function setLang(next) {
  const lang = next === "en" ? "en" : "zh";
  state.lang = lang;
  try {
    localStorage.setItem("kc_lang", lang);
  } catch {}
  const dict = I18N[lang] || I18N.zh;

  document.documentElement.lang = lang === "en" ? "en" : "zh-CN";
  document.title = dict.docTitle;

  el.langZh?.classList.toggle("isActive", lang === "zh");
  el.langEn?.classList.toggle("isActive", lang === "en");

  if (el.appTitle) el.appTitle.textContent = dict.appTitle;
  if (el.appSubtitle) el.appSubtitle.textContent = dict.appSubtitle;
  if (el.padTitle) el.padTitle.textContent = dict.padTitle;
  if (el.pageTitle) el.pageTitle.textContent = dict.pageTitle;
  if (el.btnClearPad) el.btnClearPad.textContent = dict.btnClearPad;
  if (el.btnClearPage) el.btnClearPage.textContent = dict.btnClearPage;
  if (el.btnDownload) el.btnDownload.textContent = dict.btnDownload;
  if (el.padHint) el.padHint.textContent = dict.padHint;
  renderRules();
  updateLayoutBtn();
  updateHud();
}

function updateHud() {
  const s = getSettings();
  const dict = I18N[state.lang] || I18N.zh;
  const shiftLabel = state.shiftDown
    ? `${dict.labels.pressure} ${Math.round(s.pressureT * 100)}%`
    : dict.labels.normal;
  const parts = [
    ["Shift", shiftLabel],
    ["Q/W", s.capLabel],
    ["R/T", s.startLabel],
    ["Z/X/C", s.inkLabel],
    ["Space", state.spaceDown ? dict.labels.pauseOn : dict.labels.pause],
    ["Enter", dict.labels.pos(state.cursor.row + 1, state.cursor.col + 1)],
  ];
  el.hud.innerHTML = parts
    .map(
      ([k, v]) =>
        `<span class="pill"><span class="pillKey">${k}</span><span class="pillVal">${v}</span></span>`,
    )
    .join("");
}

function drawPaperBackground(c, w, h) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, w, h);
  c.fillStyle = "#f5ead8";
  c.fillRect(0, 0, w, h);
}

function drawPadPaper() {
  const { w, h } = pad.size;
  drawPaperBackground(pad.paperCtx, w, h);
  const c = pad.paperCtx;
  const grid = Math.max(18, Math.floor(Math.min(w, h) / 16));
  c.save();
  c.strokeStyle = "rgba(15, 23, 42, 0.10)";
  c.lineWidth = 1;
  for (let x = 0; x <= w; x += grid) {
    c.beginPath();
    c.moveTo(x + 0.5, 0);
    c.lineTo(x + 0.5, h);
    c.stroke();
  }
  for (let y = 0; y <= h; y += grid) {
    c.beginPath();
    c.moveTo(0, y + 0.5);
    c.lineTo(w, y + 0.5);
    c.stroke();
  }
  c.restore();
}

function computeLayout() {
  const { w, h } = page.size;
  const margin = Math.max(18, Math.floor(Math.min(w, h) * 0.045));
  const gap = Math.max(10, Math.floor(Math.min(w, h) * 0.02));
  let cols = 2;
  let rows = 2;
  if (state.pageLayout === 1) {
    cols = 1;
    rows = 1;
  }
  if (state.pageLayout === 2) {
    if (w >= h) {
      cols = 2;
      rows = 1;
    } else {
      cols = 1;
      rows = 2;
    }
  }
  const cellW = (w - margin * 2 - gap * (cols - 1)) / cols;
  const cellH = (h - margin * 2 - gap * (rows - 1)) / rows;
  const cell = Math.floor(Math.min(cellW, cellH));
  state.cursor.margin = margin;
  state.cursor.cell = clamp(cell, 140 * page.size.dpr, 520 * page.size.dpr);
  state.cursor.gap = gap;
  state.cursor.cols = cols;
  state.cursor.rows = rows;
}

function cursorToPageOrigin() {
  const { margin, cell, gap, col, row } = state.cursor;
  return {
    x: margin + col * (cell + gap),
    y: margin + row * (cell + gap),
  };
}

function drawPagePaper() {
  const { w, h } = page.size;
  drawPaperBackground(page.paperCtx, w, h);
  const c = page.paperCtx;

  const { margin, cell, gap, cols, rows } = state.cursor;

  c.save();
  c.strokeStyle = "rgba(15, 23, 42, 0.10)";
  c.lineWidth = 1;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const x = margin + col * (cell + gap);
      const y = margin + r * (cell + gap);
      c.strokeRect(x + 0.5, y + 0.5, cell, cell);
    }
  }
  c.restore();

  const { x, y } = cursorToPageOrigin();
  c.save();
  c.strokeStyle = "rgba(59, 130, 246, 0.55)";
  c.lineWidth = Math.max(1, Math.floor(page.size.dpr));
  c.strokeRect(x + 0.5, y + 0.5, cell, cell);
  c.restore();
}

function relPos(canvas, clientX, clientY, size) {
  const rect = canvas.getBoundingClientRect();
  const x = ((clientX - rect.left) / rect.width) * size.w;
  const y = ((clientY - rect.top) / rect.height) * size.h;
  return { x, y };
}

function smoothPoint(prevSmooth, p, k) {
  if (!prevSmooth) return { x: p.x, y: p.y };
  return { x: prevSmooth.x + (p.x - prevSmooth.x) * k, y: prevSmooth.y + (p.y - prevSmooth.y) * k };
}

function stampDot(c, x, y, r, alpha) {
  c.globalAlpha = alpha;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  c.globalAlpha = 1;
}

function stampSegment(c, a, b, s, extra) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= 0.0001) return;
  const spacing = clamp(s.r * s.spacingMul, 0.9, 9.5);
  const steps = Math.max(1, Math.ceil(dist / spacing));
  const jitter = clamp(s.r * 0.18, 0.2, 2.6);
  const dryExtra = extra?.dryExtra || 0;
  const alphaMul = extra?.alphaMul ?? 1;
  const rMul = extra?.rMul ?? 1;
  const skip = clamp(s.skip + dryExtra, 0, 0.8);

  for (let i = 1; i <= steps; i++) {
    if (skip && Math.random() < skip) continue;
    const t = i / steps;
    const x = a.x + dx * t + (Math.random() - 0.5) * jitter;
    const y = a.y + dy * t + (Math.random() - 0.5) * jitter;
    const r = clamp(s.r * rMul * (0.92 + Math.random() * 0.28), 0.55, 18);
    const alpha = clamp(s.alpha * alphaMul * (0.92 + Math.random() * 0.22), 0.05, 0.995);
    stampDot(c, x, y, r, alpha);
  }

  const endAlpha = clamp(s.alpha * alphaMul, 0.05, 0.995);
  const endR = clamp(s.r * rMul, 0.55, 18);
  stampDot(c, b.x, b.y, endR, endAlpha);
}

function applyStartCap(c, start, next, s) {
  if (!start || !next) return;
  if (state.startCap === "normal") return;
  const dx = next.x - start.x;
  const dy = next.y - start.y;
  const len = Math.hypot(dx, dy);
  if (len <= 0.0001) return;
  const ux = dx / len;
  const uy = dy / len;
  const rr = s.r;

  if (state.startCap === "roundStart") {
    const n = 8;
    const forward = clamp(rr * 4.5, 10, 64);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = start.x + ux * forward * t;
      const y = start.y + uy * forward * t;
      const r = clamp(rr * (1.35 - t * 0.35), 0.55, 18);
      const a = clamp(s.alpha * (0.95 - t * 0.10), 0.05, 0.995);
      stampDot(c, x, y, r, a);
    }
    return;
  }

  const n = 14;
  const backward = clamp(rr * 3.2, 8, 44);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = start.x - ux * backward * t + (Math.random() - 0.5) * rr * 0.45;
    const y = start.y - uy * backward * t + (Math.random() - 0.5) * rr * 0.45;
    const r = clamp(rr * (1.45 - t * 0.55), 0.55, 18);
    const a = clamp(s.alpha * (1.05 - t * 0.40), 0.05, 0.995);
    stampDot(c, x, y, r, a);
  }
  stampDot(c, start.x, start.y, clamp(rr * 1.55, 0.55, 18), clamp(s.alpha * 1.05, 0.05, 0.995));
}

function applyEndCap(c, prev, last, s) {
  if (!prev || !last) return;
  const dx = last.x - prev.x;
  const dy = last.y - prev.y;
  const len = Math.hypot(dx, dy);
  if (len <= 0.0001) return;
  const ux = dx / len;
  const uy = dy / len;

  if (state.endCap === "round") {
    const rr = clamp(s.r * 1.05, 0.55, 18);
    stampDot(c, last.x, last.y, rr, clamp(s.alpha, 0.05, 0.995));
    stampDot(c, last.x + ux * rr * 0.22, last.y + uy * rr * 0.22, rr * 1.15, clamp(s.alpha * 0.92, 0.05, 0.995));
    return;
  }

  if (state.endCap === "sharp") {
    const tail = clamp(s.r * 7.5, 14, 92);
    const n = Math.max(10, Math.ceil(tail / clamp(s.r * 0.40, 1.1, 6)));
    const start = { x: last.x, y: last.y };
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const tt = Math.pow(1 - t, 1.55);
      const x = start.x + ux * tail * t;
      const y = start.y + uy * tail * t;
      const r = clamp(s.r * (0.10 + 0.90 * tt) * 0.80, 0.22, s.r * 0.90);
      const a = clamp(s.alpha * tt * 0.92, 0.02, 0.995);
      stampDot(c, x, y, r, a);
    }
    return;
  }

}

function padPointToPagePoint(p) {
  const origin = cursorToPageOrigin();
  const u = clamp(p.x / pad.size.w, 0, 1);
  const v = clamp(p.y / pad.size.h, 0, 1);
  return { x: origin.x + u * state.cursor.cell, y: origin.y + v * state.cursor.cell };
}

function startStroke(p) {
  const s = getSettings();
  state.drawing = true;
  state.prev = p;
  state.prevSmooth = p;
  state.prevSmoothPrev = null;
  state.startAnchor = p;
  state.startPending = true;
  pad.inkCtx.fillStyle = "#000";
  page.inkCtx.fillStyle = "#000";
  stampDot(pad.inkCtx, p.x, p.y, s.r * 1.05, clamp(s.alpha * 1.05, 0.05, 0.995));
  const pp = padPointToPagePoint(p);
  stampDot(page.inkCtx, pp.x, pp.y, s.r * 1.05, clamp(s.alpha * 1.05, 0.05, 0.995));
  pad.render();
  page.render();
}

function moveStroke(p) {
  if (!state.drawing) return;
  const s = getSettings();
  const smooth = smoothPoint(state.prevSmooth, p, s.smoothK);
  const a = state.prevSmooth || state.prev;
  const b = smooth;
  if (state.startPending && state.startAnchor && !state.spaceDown) {
    applyStartCap(pad.inkCtx, state.startAnchor, b, s);
    applyStartCap(page.inkCtx, padPointToPagePoint(state.startAnchor), padPointToPagePoint(b), s);
    state.startPending = false;
  }
  if (!state.spaceDown) {
    pad.inkCtx.fillStyle = "#000";
    page.inkCtx.fillStyle = "#000";
    stampSegment(pad.inkCtx, a, b, s);
    const pa = padPointToPagePoint(a);
    const pb = padPointToPagePoint(b);
    stampSegment(page.inkCtx, pa, pb, s);
  }
  state.prev = p;
  state.prevSmoothPrev = state.prevSmooth;
  state.prevSmooth = smooth;
  pad.render();
  page.render();
}

function endStroke() {
  if (!state.drawing) return;
  const s = getSettings();
  const last = state.prevSmooth || state.prev;
  const prev = state.prevSmoothPrev;
  if (prev && last && !state.spaceDown) {
    pad.inkCtx.fillStyle = "#000";
    page.inkCtx.fillStyle = "#000";
    applyEndCap(pad.inkCtx, prev, last, s);
    applyEndCap(page.inkCtx, padPointToPagePoint(prev), padPointToPagePoint(last), s);
  }
  state.drawing = false;
  state.pointerId = null;
  state.prev = null;
  state.prevSmooth = null;
  state.prevSmoothPrev = null;
  state.startAnchor = null;
  state.startPending = false;
  pad.render();
  page.render();
}

function clearPad() {
  pad.clearInk();
  drawPadPaper();
  pad.render();
}

function clearPage() {
  page.clearInk();
  drawPagePaper();
  page.render();
}

function advanceCursor(cols) {
  const maxCols = state.cursor.cols;
  const maxRows = state.cursor.rows;
  state.cursor.col += cols;
  while (state.cursor.col >= maxCols) {
    state.cursor.col -= maxCols;
    state.cursor.row += 1;
    if (state.cursor.row >= maxRows) state.cursor.row = 0;
  }
  drawPagePaper();
  page.render();
}

function newLine() {
  state.cursor.col = 0;
  state.cursor.row += 1;
  if (state.cursor.row >= state.cursor.rows) state.cursor.row = 0;
  drawPagePaper();
  page.render();
}

function resizeAll() {
  const padRect = el.pad.getBoundingClientRect();
  const pageRect = el.page.getBoundingClientRect();
  pad.resize(padRect.width, padRect.height);
  page.resize(pageRect.width, pageRect.height);
  computeLayout();
  state.cursor.col = 0;
  state.cursor.row = 0;
  drawPadPaper();
  drawPagePaper();
  pad.clearInk();
  page.clearInk();
  pad.render();
  page.render();
  updateHud();
  updateLayoutBtn();
}

function updateLayoutBtn() {
  if (!el.btnLayout) return;
  const dict = I18N[state.lang] || I18N.zh;
  const unit = dict.btnLayoutUnit;
  if (dict.btnLayoutPrefix === "布局") {
    el.btnLayout.textContent = `${dict.btnLayoutPrefix}：${state.pageLayout}${unit}`;
  } else {
    el.btnLayout.textContent = `${dict.btnLayoutPrefix}: ${state.pageLayout} ${unit}`;
  }
}

function toggleLayout() {
  state.pageLayout = state.pageLayout === 4 ? 2 : state.pageLayout === 2 ? 1 : 4;
  state.cursor.col = 0;
  state.cursor.row = 0;
  computeLayout();
  clearPage();
  updateLayoutBtn();
  updateHud();
}

function downloadPage() {
  page.render();
  const a = document.createElement("a");
  a.download = "calligraphy.png";
  a.href = page.displayCanvas.toDataURL("image/png");
  a.click();
}

el.btnClearPad.addEventListener("click", () => clearPad());
el.btnClearPage.addEventListener("click", () => clearPage());
el.btnLayout?.addEventListener("click", () => toggleLayout());
el.btnDownload.addEventListener("click", () => downloadPage());

el.langZh?.addEventListener("click", () => setLang("zh"));
el.langEn?.addEventListener("click", () => setLang("en"));

el.pad.addEventListener("pointerdown", (e) => {
  if (state.drawing) return;
  state.pointerId = e.pointerId;
  el.pad.setPointerCapture(e.pointerId);
  const p = relPos(el.pad, e.clientX, e.clientY, pad.size);
  startStroke(p);
  updateHud();
});

el.pad.addEventListener("pointermove", (e) => {
  if (!state.drawing || e.pointerId !== state.pointerId) return;
  const p = relPos(el.pad, e.clientX, e.clientY, pad.size);
  moveStroke(p);
});

el.pad.addEventListener("pointerup", (e) => {
  if (e.pointerId !== state.pointerId) return;
  endStroke();
  updateHud();
});

el.pad.addEventListener("pointercancel", (e) => {
  if (e.pointerId !== state.pointerId) return;
  endStroke();
  updateHud();
});

window.addEventListener("keydown", (e) => {
  if (e.repeat) return;
  if (e.key === "Shift") {
    state.shiftDown = true;
    state.shiftDownAt = performance.now();
    updateHud();
    return;
  }
  if (e.key === " ") {
    if (state.drawing) {
      state.spaceDown = true;
    } else {
      advanceCursor(1);
      clearPad();
    }
    updateHud();
    e.preventDefault();
    return;
  }
  if (e.key === "Enter") {
    if (!state.drawing) {
      newLine();
      clearPad();
      updateHud();
    }
    e.preventDefault();
    return;
  }
  const k = e.key.toLowerCase();
  if (k === "q") state.endCap = "sharp";
  else if (k === "w") state.endCap = "round";
  else if (k === "r") state.startCap = "roundStart";
  else if (k === "t") state.startCap = "dunbi";
  else if (k === "z") state.ink = "low";
  else if (k === "x") state.ink = "mid";
  else if (k === "c") state.ink = "high";
  else return;
  updateHud();
});

window.addEventListener("keyup", (e) => {
  if (e.key === "Shift") {
    state.shiftDown = false;
    state.shiftDownAt = 0;
    updateHud();
    return;
  }
  if (e.key === " ") {
    state.spaceDown = false;
    updateHud();
  }
});

window.addEventListener("resize", () => resizeAll());

resizeAll();
setLang(state.lang);

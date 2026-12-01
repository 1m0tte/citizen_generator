(() => {
  "use strict";

  const SVGNS = "http://www.w3.org/2000/svg";
  const CATS = window.CATEGORIES;
  const { width: W, height: H } = window.CANVAS;
  const SCALE_MIN = 30, SCALE_MAX = 250, SCALE_STEP = 5;
  const MOVE_MIN = -60, MOVE_MAX = 60, MOVE_STEP = 2;

  const $ = (id) => document.getElementById(id);
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  // ---------- Place everything from the generated layout ----------
  const UI = window.UI_LAYOUT;
  const consoleEl = $("console");
  consoleEl.style.setProperty("--W", UI.width);
  consoleEl.style.setProperty("--H", UI.height);
  function place(el, [x0, y0, x1, y1]) {
    el.style.setProperty("--x", x0);
    el.style.setProperty("--y", y0);
    el.style.setProperty("--w", x1 - x0);
    el.style.setProperty("--h", y1 - y0);
  }
  document.querySelectorAll("[data-box]").forEach((el) => place(el, UI[el.dataset.box]));
  document.querySelectorAll(".btn[data-ui]").forEach((el) => {
    const name = el.dataset.ui;
    place(el, UI.buttons[name].img);
    el.id = "btn-" + name;
    for (const suf of ["", "_pressed"]) {
      const img = new Image();
      img.src = `assets/ui/${name}${suf}.webp`;
      img.alt = "";
      img.draggable = false;
      img.className = suf ? "down" : "up";
      el.appendChild(img);
    }
  });

  // Variant index -1 means "none" (only for optional categories).
  const minVariant = (c) => (c.optional ? -1 : 0);
  const defaultPart = (c) => ({ v: c.start ?? (c.optional ? -1 : 0), x: 0, y: 0, s: 100 });

  const state = {
    sel: 0,
    mode: "style", // "style" | "x" | "y" - what the right-hand arrow buttons do
    parts: Object.fromEntries(CATS.map((c) => [c.id, defaultPart(c)])),
  };

  // ---------- Rendering ----------
  // Moves are stored in 1/200ths of the canvas (as before), so share codes stay short.
  const U = W / 200;
  const canvas = $("canvas");
  canvas.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const layers = {};
  [...CATS].sort((a, b) => a.z - b.z).forEach((c) => {
    const img = document.createElementNS(SVGNS, "image");
    img.dataset.cat = c.id;
    canvas.appendChild(img);
    layers[c.id] = img;
  });

  // Place parts in dependency order: body -> head -> everything else.
  const ORDER = ["body", "head", ...CATS.map((c) => c.id).filter((id) => id !== "body" && id !== "head")];
  const CAT = Object.fromEntries(CATS.map((c) => [c.id, c]));

  function layout() {
    const boxes = { canvas: { x: 0, y: 0, w: W, h: H } };
    const out = {};
    for (const id of ORDER) {
      const c = CAT[id];
      if (!c) continue;
      const p = state.parts[id];
      const file = p.v < 0 ? null : c.files[p.v];
      if (!file) { out[id] = null; continue; }
      const [w, h] = window.PART_FILES[id][file];
      const a = { ...c.anchor, ...((c.fit && c.fit[file]) || {}) };
      const r = boxes[a.ref] || boxes.canvas;
      const k = p.s / 100;
      // natural placement, then the user's scale (around the part's own centre) + offset
      const bx = r.x + a.at[0] * r.w - a.pin[0] * w;
      const by = r.y + a.at[1] * r.h - a.pin[1] * h;
      const box = {
        x: bx + w / 2 - (w * k) / 2 + p.x * U,
        y: by + h / 2 - (h * k) / 2 + p.y * U,
        w: w * k, h: h * k,
      };
      out[id] = { file, box };
      boxes[id] = box;
    }
    return out;
  }

  function render() {
    const placed = layout();
    for (const c of CATS) {
      const img = layers[c.id];
      const pl = placed[c.id];
      if (!pl) {
        img.removeAttribute("href");
        img.style.display = "none";
      } else {
        img.setAttribute("href", `assets/parts/${c.id}/${pl.file}`);
        img.setAttribute("x", pl.box.x);
        img.setAttribute("y", pl.box.y);
        img.setAttribute("width", pl.box.w);
        img.setAttribute("height", pl.box.h);
        img.style.display = "";
      }
      img.classList.toggle("selected", c === CATS[state.sel]);
    }

    const c = CATS[state.sel];
    $("cat-name").textContent = c.label;
    $("cat-idx").textContent = `${state.sel + 1}/${CATS.length}`;
    for (const m of ["x", "y"]) {
      const b = $("btn-" + m);
      b.classList.toggle("latched", state.mode === m);
      b.setAttribute("aria-pressed", state.mode === m);
    }

    history.replaceState(null, "", "#c=" + encode());
  }

  // ---------- Actions ----------
  const cur = () => state.parts[CATS[state.sel].id];

  const actions = {
    prevCat() { state.sel = (state.sel - 1 + CATS.length) % CATS.length; },
    nextCat() { state.sel = (state.sel + 1) % CATS.length; },
    prevVariant() { cycleVariant(-1); },
    nextVariant() { cycleVariant(1); },
    smaller() { cur().s = clamp(cur().s - SCALE_STEP, SCALE_MIN, SCALE_MAX); },
    bigger()  { cur().s = clamp(cur().s + SCALE_STEP, SCALE_MIN, SCALE_MAX); },
    up()    { cur().y = clamp(cur().y - MOVE_STEP, MOVE_MIN, MOVE_MAX); },
    down()  { cur().y = clamp(cur().y + MOVE_STEP, MOVE_MIN, MOVE_MAX); },
    left()  { cur().x = clamp(cur().x - MOVE_STEP, MOVE_MIN, MOVE_MAX); },
    right() { cur().x = clamp(cur().x + MOVE_STEP, MOVE_MIN, MOVE_MAX); },
    // Right-hand arrows: cycle style, or move along X/Y when a move mode is latched.
    arrowLeft()  { state.mode === "x" ? actions.left()  : state.mode === "y" ? actions.up()   : cycleVariant(-1); },
    arrowRight() { state.mode === "x" ? actions.right() : state.mode === "y" ? actions.down() : cycleVariant(1); },
    modeX() { state.mode = state.mode === "x" ? "style" : "x"; },
    modeY() { state.mode = state.mode === "y" ? "style" : "y"; },
  };

  function cycleVariant(dir) {
    const c = CATS[state.sel];
    const lo = minVariant(c);
    const n = c.files.length - lo; // number of choices incl. "none"
    const p = cur();
    p.v = ((p.v - lo + dir + n) % n) + lo;
  }

  // Short "channel switch" glitch on the CRT when the picture changes a lot.
  const GLITCHY = new Set(["prevCat", "nextCat", "prevVariant", "nextVariant"]);
  const screenEl = $("screen");
  let glitchTimer;
  function glitch() {
    screenEl.classList.remove("glitch");
    void screenEl.offsetWidth; // restart animation
    screenEl.classList.add("glitch");
    clearTimeout(glitchTimer);
    glitchTimer = setTimeout(() => screenEl.classList.remove("glitch"), 180);
  }

  function run(name) {
    actions[name]();
    if (GLITCHY.has(name) || (state.mode === "style" && /^arrow/.test(name))) glitch();
    render();
  }

  // Buttons: click once, or hold to repeat (for size/move).
  function bind(id, action, repeat = false) {
    const el = $(id);
    let t1, t2;
    const stop = () => { clearTimeout(t1); clearInterval(t2); el.classList.remove("pressed"); };
    el.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      el.classList.add("pressed");
      run(action);
      if (repeat) t1 = setTimeout(() => (t2 = setInterval(() => run(action), 60)), 350);
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => el.addEventListener(ev, stop));
    // Keyboard activation (Enter/Space on a focused button)
    el.addEventListener("click", (e) => { if (e.detail === 0) run(action); });
  }

  bind("btn-nav_left", "prevCat");
  bind("btn-nav_right", "nextCat");
  bind("btn-rotate_left", "arrowLeft", true);
  bind("btn-rotate_right", "arrowRight", true);
  bind("btn-minus", "smaller", true);
  bind("btn-plus", "bigger", true);
  bind("btn-x", "modeX");
  bind("btn-y", "modeY");

  document.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT") return;
    const map = {
      q: "prevCat", e: "nextCat", x: "modeX", y: "modeY",
      ArrowLeft: e.shiftKey ? "left" : "arrowLeft",
      ArrowRight: e.shiftKey ? "right" : "arrowRight",
      ArrowUp: "up", ArrowDown: "down",
      "-": "smaller", "+": "bigger", "=": "bigger",
    };
    if (e.key === "Enter") { e.preventDefault(); toggleExport(); return; }
    if (e.key === "Escape") { hideExport(); return; }
    if (e.key === "s" || e.key === "S") { e.preventDefault(); saveSVG(); return; }
    if ((e.key === "r" || e.key === "R") && !e.ctrlKey && !e.metaKey) { e.preventDefault(); run("reset"); return; }
    const a = map[e.key];
    if (a) { e.preventDefault(); run(a); }
  });

  // ---------- Share code (URL hash) ----------
  // Format: "2~v.x.y.s_v.x.y.s_..." in CATEGORIES order. Short enough for a small QR.
  function encode() {
    return "2~" + CATS.map((c) => {
      const p = state.parts[c.id];
      return [p.v, p.x, p.y, p.s].join(".");
    }).join("_");
  }

  function decode(str) {
    const [ver, body] = str.split("~");
    if (ver !== "2" || !body) return;
    body.split("_").forEach((chunk, i) => {
      const c = CATS[i];
      if (!c) return;
      const [v, x, y, s] = chunk.split(".").map(Number);
      if ([v, x, y, s].some(Number.isNaN)) return;
      state.parts[c.id] = {
        v: clamp(Math.trunc(v), minVariant(c), c.files.length - 1),
        x: clamp(x, MOVE_MIN, MOVE_MAX),
        y: clamp(y, MOVE_MIN, MOVE_MAX),
        s: clamp(s, SCALE_MIN, SCALE_MAX),
      };
    });
  }

  // ---------- QR export ----------
  const exportBox = $("export");

  function shareURL() {
    return location.href.split("#")[0] + "#c=" + encode();
  }

  function showExport() {
    const qr = qrcode(0, "M");
    qr.addData(shareURL());
    qr.make();

    const n = qr.getModuleCount();
    const quiet = 4, px = 8;
    const size = (n + quiet * 2) * px;
    const cv = $("qr");
    cv.width = cv.height = size;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = "#000";
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++)
        if (qr.isDark(r, c)) ctx.fillRect((c + quiet) * px, (r + quiet) * px, px, px);

    $("qr-download").href = cv.toDataURL("image/png");
    exportBox.hidden = false;
  }

  function hideExport() { exportBox.hidden = true; }
  function toggleExport() { exportBox.hidden ? showExport() : hideExport(); }

  // ---------- SVG export ----------
  // Merges the placed parts into one standalone, editable SVG (no CRT effects).
  // Sources come from assets/parts/sources.js (fetch() doesn't work on file://).
  // The artist's files all use the same class names (cls-1, ...) in their <style>,
  // so each part's classes/ids get a unique prefix to keep colours from clashing.
  function partNode(cat, file, box, doc) {
    const src = window.PART_SOURCES && window.PART_SOURCES[`${cat}/${file}`];
    if (!src) return null;
    const svg = new DOMParser().parseFromString(src, "image/svg+xml").documentElement;
    if (svg.nodeName !== "svg") return null;
    const pre = cat + "-";
    const fixRefs = (t) => t.replace(/url\(#([^)]+)\)/g, `url(#${pre}$1)`);
    svg.querySelectorAll("style").forEach((st) => {
      st.textContent = fixRefs(st.textContent.replace(/\.(-?[_a-zA-Z][\w-]*)/g, `.${pre}$1`));
    });
    [svg, ...svg.querySelectorAll("*")].forEach((el) => {
      if (el.hasAttribute("class"))
        el.setAttribute("class", el.getAttribute("class").trim().split(/\s+/).map((c) => pre + c).join(" "));
      if (el.id) el.id = pre + el.id;
      for (const a of [...el.attributes]) {
        if (a.value.includes("url(#")) el.setAttribute(a.name, fixRefs(a.value));
        if ((a.name === "href" || a.name === "xlink:href") && a.value.startsWith("#")) el.setAttribute(a.name, "#" + pre + a.value.slice(1));
      }
    });
    svg.removeAttribute("data-name");
    svg.id = cat;
    for (const [k, v] of Object.entries({ x: box.x, y: box.y, width: box.w, height: box.h }))
      svg.setAttribute(k, +v.toFixed(2));
    return doc.importNode(svg, true);
  }

  function saveSVG() {
    const placed = layout();
    const doc = document.implementation.createDocument(SVGNS, "svg", null);
    const root = doc.documentElement;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const c of [...CATS].sort((a, b) => a.z - b.z)) {
      const pl = placed[c.id];
      if (!pl) continue;
      const node = partNode(c.id, pl.file, pl.box, doc);
      if (!node) continue;
      root.appendChild(node);
      x0 = Math.min(x0, pl.box.x); y0 = Math.min(y0, pl.box.y);
      x1 = Math.max(x1, pl.box.x + pl.box.w); y1 = Math.max(y1, pl.box.y + pl.box.h);
    }
    if (!root.childNodes.length) return;
    // Crop to the character with a little margin
    const pad = 0.04 * Math.max(x1 - x0, y1 - y0);
    const vb = [x0 - pad, y0 - pad, x1 - x0 + 2 * pad, y1 - y0 + 2 * pad].map((v) => +v.toFixed(2));
    root.setAttribute("viewBox", vb.join(" "));
    root.setAttribute("width", Math.round(vb[2] / 2));
    root.setAttribute("height", Math.round(vb[3] / 2));
    root.insertBefore(doc.createComment(` Character code: ${encode()} `), root.firstChild);

    const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(doc);
    const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "character.svg";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  actions.saveSVG = saveSVG;
  $("svg-download").addEventListener("click", saveSVG);

  actions.export = toggleExport;
  bind("btn-export", "export");
  $("qr-close").addEventListener("click", hideExport);

  // ---------- Marquee ----------
  // Hovering shows BRAND_HOVER ("REMODEL CITIZEN"); clicking resets the character.
  const marquee = $("marquee");
  const brandEl = $("brand");
  const BRAND = window.BRAND || brandEl.textContent;
  const BRAND_HOVER = window.BRAND_HOVER || BRAND;
  function setBrand(hover) {
    const t = hover ? BRAND_HOVER : BRAND;
    brandEl.textContent = t;
    brandEl.dataset.text = t;
    marquee.classList.toggle("remodel", hover);
  }
  setBrand(false);

  actions.reset = () => {
    state.sel = 0;
    state.mode = "style";
    state.parts = Object.fromEntries(CATS.map((c) => [c.id, defaultPart(c)]));
    hideExport();
    // replay the CRT power-on on the character screen, like a reboot
    screenEl.style.animation = "none";
    void screenEl.offsetWidth;
    screenEl.style.animation = "";
  };

  marquee.setAttribute("role", "button");
  marquee.setAttribute("tabindex", "0");
  marquee.setAttribute("aria-label", "Remodel citizen: reset character");
  marquee.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") setBrand(true); });
  marquee.addEventListener("pointerleave", () => setBrand(false));
  marquee.addEventListener("focus", () => setBrand(true));
  marquee.addEventListener("blur", () => setBrand(false));
  marquee.addEventListener("click", () => run("reset"));
  marquee.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); run("reset"); }
  });

  // ---------- Boot ----------
  const m = location.hash.match(/c=([^&]+)/);
  if (m) decode(decodeURIComponent(m[1]));
  render();
})();

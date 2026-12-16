{
const W = 393, H = 852;
const phone = document.getElementById('phone');
const cap = document.getElementById('cap');
const list = document.getElementById('list');
const byId = Object.fromEntries(SCREENS.map(s => [s.id, s]));
const linksFrom = {};
for (const l of LINKS) (linksFrom[l.top] ||= []).push(l);
const START = '463:39';
const ONBOARD = ['156:236', '156:297', '156:348'];

/* ---------- loading ---------- */
const cache = {};
const file = id => 'screens/' + id.replace(':', '-') + '.svg';
const load = id => cache[id] ||= (window.SVGS && SVGS[id] != null) ? Promise.resolve(SVGS[id]) : fetch(file(id)).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); });
const prefetch = id => (linksFrom[id] || []).forEach(l => load(l.dest).catch(() => {}));

/* ---------- easing ---------- */
function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = t => ((ax * t + bx) * t + cx) * t, sy = t => ((ay * t + by) * t + cy) * t;
  const dx = t => (3 * ax * t + 2 * bx) * t + cx;
  return x => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) { const e = sx(t) - x, d = dx(t); if (Math.abs(e) < 1e-5 || Math.abs(d) < 1e-6) break; t -= e / d; }
    t = Math.min(1, Math.max(0, t));
    return sy(t);
  };
}
const EASE = { LIN: x => x, EI: bezier(.42, 0, 1, 1), EO: bezier(0, 0, .58, 1), EIO: bezier(.42, 0, .58, 1) };
function easing(e, dur) {
  if (typeof e === 'string') return EASE[e] || EASE.LIN;
  const w0 = Math.sqrt(e.k / e.m), z = e.c / (2 * Math.sqrt(e.k * e.m));
  return p => {
    if (p >= 1) return 1;
    const t = p * dur;
    if (z < 1) { const wd = w0 * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + (z * w0 / wd) * Math.sin(wd * t)); }
    return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
  };
}

/* ---------- transforms ---------- */
const mul = (m, n) => [m[0]*n[0]+m[2]*n[1], m[1]*n[0]+m[3]*n[1], m[0]*n[2]+m[2]*n[3], m[1]*n[2]+m[3]*n[3], m[0]*n[4]+m[2]*n[5]+m[4], m[1]*n[4]+m[3]*n[5]+m[5]];
function parseT(s) {
  let m = [1, 0, 0, 1, 0, 0];
  if (!s) return m;
  const re = /(\w+)\s*\(([^)]*)\)/g; let r, any = false;
  while ((r = re.exec(s))) {
    any = true;
    const v = r[2].trim().split(/[\s,]+/).map(Number), f = r[1];
    let n;
    if (f === 'matrix') n = v;
    else if (f === 'translate') n = [1, 0, 0, 1, v[0], v[1] || 0];
    else if (f === 'scale') n = [v[0], 0, 0, v.length > 1 ? v[1] : v[0], 0, 0];
    else if (f === 'rotate') {
      const a = v[0] * Math.PI / 180, c = Math.cos(a), s2 = Math.sin(a);
      n = [c, s2, -s2, c, 0, 0];
      if (v.length > 2) n = mul(mul([1, 0, 0, 1, v[1], v[2]], n), [1, 0, 0, 1, -v[1], -v[2]]);
    }
    else if (f === 'skewX') n = [1, 0, Math.tan(v[0] * Math.PI / 180), 1, 0, 0];
    else if (f === 'skewY') n = [1, Math.tan(v[0] * Math.PI / 180), 0, 1, 0, 0];
    else return null;
    if (n.some(isNaN)) return null;
    m = mul(m, n);
  }
  return any ? m : null;
}
function decomp([a, b, c, d, e, f]) {
  const sx = Math.hypot(a, b), th = Math.atan2(b, a), co = Math.cos(th), si = Math.sin(th);
  const u = c * co + d * si, sy = -c * si + d * co;
  return { e, f, th, sx, sy, k: sy ? u / sy : 0 };
}
function recomp(o) {
  const co = Math.cos(o.th), si = Math.sin(o.th);
  return `matrix(${co*o.sx} ${si*o.sx} ${(co*o.k-si)*o.sy} ${(si*o.k+co)*o.sy} ${o.e} ${o.f})`;
}
function tweenT(a, b) {
  const ma = parseT(a), mb = parseT(b);
  if (!ma || !mb) return null;
  const A = decomp(ma), B = decomp(mb);
  let dth = B.th - A.th;
  while (dth > Math.PI) dth -= 2 * Math.PI;
  while (dth < -Math.PI) dth += 2 * Math.PI;
  return p => recomp({ e: A.e + (B.e - A.e) * p, f: A.f + (B.f - A.f) * p, th: A.th + dth * p, sx: A.sx + (B.sx - A.sx) * p, sy: A.sy + (B.sy - A.sy) * p, k: A.k + (B.k - A.k) * p });
}

/* ---------- attribute tweens ---------- */
const NUM = /-?\d*\.?\d+(?:e-?\d+)?/gi;
const NUMERIC = { x: 0, y: 0, cx: 0, cy: 0, rx: 0, ry: 0, r: null, width: null, height: null, x1: 0, y1: 0, x2: 0, y2: 0, opacity: 1, 'fill-opacity': 1, 'stroke-opacity': 1, 'stroke-width': 1, 'stop-opacity': 1 };
const CLAMP01 = new Set(['opacity', 'fill-opacity', 'stroke-opacity', 'stop-opacity']);
const NONNEG = new Set(['r', 'rx', 'ry', 'width', 'height', 'stroke-width']);
const ATTRS = [...Object.keys(NUMERIC), 'd', 'points', 'transform', 'fill', 'stroke'];
function hex(c) {
  if (!c) return null;
  let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c.trim());
  if (!m) return null;
  let h = m[1]; if (h.length === 3) h = [...h].map(x => x + x).join('');
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
}
function tweenAttr(name, a, b) {
  if (name === 'transform') return tweenT(a, b);
  if (name === 'fill' || name === 'stroke') {
    const A = hex(a), B = hex(b);
    if (!A || !B) return null;
    return p => `rgb(${A.map((v, i) => Math.round(Math.min(255, Math.max(0, v + (B[i] - v) * p)))).join(',')})`;
  }
  if (name in NUMERIC) {
    const def = NUMERIC[name];
    const A = a == null ? def : parseFloat(a), B = b == null ? def : parseFloat(b);
    if (A == null || B == null || isNaN(A) || isNaN(B)) return null;
    return p => { let v = A + (B - A) * p; if (CLAMP01.has(name)) v = Math.min(1, Math.max(0, v)); else if (NONNEG.has(name)) v = Math.max(0, v); return v; };
  }
  if (!a || !b) return null;
  const ta = a.replace(NUM, '#'), tb = b.replace(NUM, '#');
  if (ta !== tb) return null;
  const A = a.match(NUM).map(Number), B = b.match(NUM).map(Number), parts = a.split(NUM);
  return p => { let s = parts[0]; for (let i = 0; i < A.length; i++) s += (A[i] + (B[i] - A[i]) * p).toFixed(3) + parts[i + 1]; return s; };
}

/* ---------- layer matching (Smart Animate) ---------- */
const SKIP = new Set(['defs', 'clipPath', 'pattern', 'filter', 'linearGradient', 'radialGradient', 'style', 'title', 'desc']);
const LEAF = new Set(['path', 'rect', 'circle', 'ellipse', 'line', 'polygon', 'polyline', 'image', 'use', 'text']);
function keyMap(svg) {
  const map = new Map();
  const walk = (el, pk, inMask) => {
    const counts = {};
    for (const c of el.children) {
      const tag = c.tagName;
      if (SKIP.has(tag)) continue;
      let tok;
      if (tag === 'mask') tok = 'mask';
      else if (pk === '' && tag === 'g') tok = 'F';
      else if (c.id) tok = tag + ':' + c.id;
      else { counts[tag] = (counts[tag] || 0) + 1; tok = tag + '#' + counts[tag]; }
      let k = pk + '/' + tok, n = 1;
      while (map.has(k)) k = pk + '/' + tok + '~' + (++n);
      map.set(k, { el: c, mask: inMask || tag === 'mask' });
      walk(c, k, inMask || tag === 'mask');
    }
  };
  walk(svg, '', false);
  return map;
}

/* ---------- layers ---------- */
function makeLayer(id, text) {
  const s = byId[id];
  const lay = document.createElement('div');
  lay.className = 'layer';
  lay.dataset.id = id;
  const pg = document.createElement('div');
  pg.className = 'pg';
  pg.style.height = s.h + 'px';
  pg.innerHTML = text;
  if (window.TABS && TABS.screens[id] != null) {
    // room to scroll the last content above the floating tab bar
    pg.style.height = (s.h + 70) + 'px';
    const bg = pg.querySelector('svg > g > rect');
    pg.style.background = (bg && bg.getAttribute('fill')) || '#fff';
  }
  if (window.VIDEOS && VIDEOS[id]) setupVideo(pg, VIDEOS[id]);
  if (window.SLIDERS && SLIDERS[id]) setupSliders(pg, SLIDERS[id]);
  for (const l of linksFrom[id] || []) {
    if (!('box' in l)) continue;
    const b = l.box || [0, 0, W, s.h];
    const h = document.createElement('div');
    h.className = 'hs';
    Object.assign(h.style, { left: b[0] + 'px', top: b[1] + 'px', width: b[2] + 'px', height: b[3] + 'px' });
    h._link = l;
    h._box = b;
    pg.appendChild(h);
  }
  if (window.INTERACT && INTERACT[id]) setupInteract(pg, INTERACT[id], id);
  if (window.INPUTS && INPUTS[id]) setupInputs(pg, INPUTS[id]);
  if (window.WHEELS && WHEELS[id]) setupWheel(pg, JSON.parse(JSON.stringify(WHEELS[id])));
  lay.appendChild(pg);
  const down = e => { const t = e.target.closest('.tap,.hs'); if (t) t.classList.add('down'); };
  const up = () => pg.querySelectorAll('.down').forEach(t => t.classList.remove('down'));
  lay.addEventListener('pointerdown', down);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => lay.addEventListener(n, up));
  lay.addEventListener('click', ev => {
    if (ev.target.closest('.drag,.tap,.gest,.fld,.wheel')) return;
    const hs = ev.target.closest('.hs');
    if (hs) { go(hs._link.dest, hs._link); return; }
    lay.classList.remove('hint'); void lay.offsetWidth; lay.classList.add('hint');
    clearTimeout(lay._ht); lay._ht = setTimeout(() => lay.classList.remove('hint'), 650);
  });
  return lay;
}

/* ---------- video fills: Figma exports them as a still, so play the real clip in the same slot ----------
   under-SVG (everything below the clip) → <video> → over-SVG (edge fades, text, buttons on top) */
// embedded clips become blob: URLs — Safari and some viewers refuse to play video from a data: URL
const blobs = {};
const vurl = src => {
  const d = window.VIDEO_DATA && VIDEO_DATA[src];
  if (!d) return src;
  if (!d.startsWith('data:video')) return d;
  if (!blobs[src]) {
    try {
      const bin = atob(d.slice(d.indexOf(',') + 1)), u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      blobs[src] = URL.createObjectURL(new Blob([u], { type: 'video/mp4' }));
    } catch (e) { blobs[src] = d; }
  }
  return blobs[src];
};
function setupVideo(pg, v) {
  const under = pg.querySelector('svg');
  if (!under) return;
  const over = under.cloneNode(true);
  const sel = 'path,rect,circle,ellipse,line,polygon,polyline,image,use,text';
  const skip = el => el.closest('defs,mask,clipPath,pattern');
  const ua = [...under.querySelectorAll(sel)], oa = [...over.querySelectorAll(sel)];
  const i = ua.findIndex(el => /^url\(#pattern/.test(el.getAttribute('fill') || ''));
  if (i < 0) return;
  ua.forEach((el, n) => { if (!skip(el) && n >= i) el.style.visibility = 'hidden'; });
  oa.forEach((el, n) => { if (!skip(el) && n <= i) el.style.visibility = 'hidden'; });
  // the clip plays as a looping animated image: no autoplay rules, works in every viewer
  const vid = document.createElement('img');
  vid.className = 'clip';
  vid.alt = '';
  vid.src = vurl(v.src);
  const [x, y, w, h] = v.box;
  Object.assign(vid.style, { position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', objectFit: 'cover', mixBlendMode: v.blend, pointerEvents: 'none' });
  Object.assign(over.style, { position: 'absolute', left: 0, top: 0, pointerEvents: 'none' });
  pg.append(vid, over);
}


/* ---------- draggable sliders (MY DAY) ---------- */
const SVGNS = 'http://www.w3.org/2000/svg';
function fmtVal(v, f) {
  if (f === 'h') return (Math.round(v * 10) / 10) + '시간';
  const t = ((v % 24) + 24) % 24, h = Math.floor(t), m = Math.round((t - h) * 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}
function setupSliders(pg, list) {
  const svg = pg.querySelector('svg');
  const root = svg && [...svg.children].find(c => c.tagName === 'g');
  if (!root) return;
  const byName = n => [...svg.querySelectorAll('[id]')].find(e => e.getAttribute('id') === enc(n));
  for (const c of list) {
    let fill, knob, txt = byName(c.text), x1, x0, y, X2, base, knobs = [];
    if (c.kind === 'rect') {
      fill = svg.querySelector(`rect[y="${c.fy}"][fill="#0BD4C0"]`);
      if (!fill) continue;
      knobs = [...svg.querySelectorAll(`circle[cy="${+c.fy + 3}"]`)];
      x1 = +fill.getAttribute('x'); x0 = x1 + +fill.getAttribute('width'); y = +c.fy + 3; X2 = x1 + 337;
    } else {
      fill = byName(c.fill); knob = byName(c.knob);
      if (!fill || !knob) continue;
      x1 = +fill.getAttribute('x1'); x0 = +fill.getAttribute('x2'); y = +fill.getAttribute('y1'); X2 = c.end;
      knobs = [knob];
    }
    base = knobs.map(k => k.getAttribute('transform') || '');
    let label = null;
    const set = px => {
      let x = Math.min(X2, Math.max(x1, px));
      let v = c.min + (x - x1) / (X2 - x1) * (c.max - c.min);
      v = Math.round(v / c.step) * c.step;
      x = x1 + (v - c.min) / (c.max - c.min) * (X2 - x1);
      if (c.kind === 'rect') fill.setAttribute('width', Math.max(0, x - x1)); else fill.setAttribute('x2', x);
      knobs.forEach((k, i) => k.setAttribute('transform', `translate(${(x - x0).toFixed(2)} 0) ${base[i]}`));
      if (txt) {
        if (!label) {
          txt.style.display = 'none';
          label = document.createElementNS(SVGNS, 'text');
          Object.entries({ x: c.tx, y: c.ty, 'text-anchor': 'end', 'font-family': 'SUIT Live, SUIT, Pretendard, sans-serif', 'font-weight': c.fw || 500, 'font-size': c.fs || 20, 'letter-spacing': c.ls || 0, fill: c.fw ? '#111111' : '#000' }).forEach(([k, v]) => label.setAttribute(k, v));
          root.appendChild(label);
        }
        label.textContent = fmtVal(v, c.fmt);
      }
    };
    const hit = document.createElement('div');
    hit.className = 'drag';
    Object.assign(hit.style, { position: 'absolute', left: (x1 - 16) + 'px', top: (y - 22) + 'px', width: (X2 - x1 + 32) + 'px', height: '44px', cursor: 'grab', touchAction: 'none' });
    const at = e => { const r = pg.getBoundingClientRect(); return (e.clientX - r.left) * W / r.width; };
    hit.addEventListener('pointerdown', e => { e.preventDefault(); hit.setPointerCapture(e.pointerId); hit.style.cursor = 'grabbing'; set(at(e)); });
    hit.addEventListener('pointermove', e => { if (hit.hasPointerCapture(e.pointerId)) set(at(e)); });
    const up = e => { if (hit.hasPointerCapture(e.pointerId)) hit.releasePointerCapture(e.pointerId); hit.style.cursor = 'grab'; };
    hit.addEventListener('pointerup', up); hit.addEventListener('pointercancel', up);
    pg.appendChild(hit);
  }
}


/* ---------- everything tappable: press feedback, toggles, chips, steppers, gestures ---------- */
const LEAF_Q = 'path,rect,circle,ellipse,line,polygon,polyline,use,text';
function leavesIn(svg, [x, y, w, h], tol = 3) {
  const out = [];
  for (const el of svg.querySelectorAll(LEAF_Q)) {
    if (el.closest('defs,mask,clipPath,pattern') || el.style.display === 'none') continue;
    let b; try { b = el.getBBox(); } catch (e) { continue; }
    if (!b.width && !b.height) continue;
    if (b.x >= x - tol && b.y >= y - tol && b.x + b.width <= x + w + tol && b.y + b.height <= y + h + tol) out.push(el);
  }
  return out;
}
const STY = ['fill', 'stroke', 'fill-opacity', 'stroke-opacity'];
// copy another chip's shadow filter, keeping this chip's own filter region (Figma filter regions are absolute)
function refit(g, ref) {
  const svg = g.ownerSVGElement, idOf = u => (/url\(#([^)]+)\)/.exec(u || '') || [])[1];
  if (!g._f0) g._f0 = g.getAttribute('filter');
  const mine = svg.querySelector('filter[id="' + idOf(g._f0) + '"]'), src = svg.querySelector('filter[id="' + idOf(ref) + '"]');
  if (!mine || !src) return g._f0;
  if (src === mine) return g._f0;
  const c = src.cloneNode(true);
  c.id = mine.id + '__' + src.id;
  ['x', 'y', 'width', 'height'].forEach(a => mine.hasAttribute(a) && c.setAttribute(a, mine.getAttribute(a)));
  if (!svg.querySelector('filter[id="' + c.id + '"]')) mine.parentNode.appendChild(c);
  return `url(#${c.id})`;
}
// a chip's look = fills/strokes of its shapes + the shadow filter on their group (dark chips carry a teal inner glow)
const pf = el => { const p = el.parentNode; return p && p.tagName === 'g' && p.hasAttribute('filter') ? p : null; };
const grab = els => els.map(el => [...STY.map(a => el.getAttribute(a)), pf(el) && (pf(el)._f0 || pf(el).getAttribute('filter'))]);
function paint(els, sty) {
  if (!sty) return;
  const pairs = els.length === sty.length ? els.map((e, i) => [e, sty[i]]) : [[els[0], sty[0]], [els[els.length - 1], sty[sty.length - 1]]];
  for (const [e, st] of pairs) if (e && st) {
    STY.forEach((a, i) => st[i] == null ? e.removeAttribute(a) : e.setAttribute(a, st[i]));
    const p = pf(e);
    if (p && st[4] && p.getAttribute('filter') !== st[4]) p.setAttribute('filter', refit(p, st[4]));
  }
}
const overlap = (a, b) => { const w = Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]), h = Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]); return w > 0 && h > 0 ? (w * h) / (a[2] * a[3]) : 0; };
const same = (a, b) => Math.abs(a[0] - b[0]) < 4 && Math.abs(a[1] - b[1]) < 4 && Math.abs(a[2] - b[2]) < 6 && Math.abs(a[3] - b[3]) < 6;
function setupInteract(pg, cfg, id) {
  const svg = pg.querySelector('svg');
  if (!svg) return;
  const hs = [...pg.querySelectorAll('.hs')];
  const mk = (b, r, dk, fn) => {
    const d = document.createElement('div');
    d.className = 'tap' + (dk ? ' dk' : '');
    Object.assign(d.style, { left: b[0] + 'px', top: b[1] + 'px', width: b[2] + 'px', height: b[3] + 'px', borderRadius: r + 'px' });
    d.addEventListener('click', e => { e.stopPropagation(); fn && fn(); });
    pg.appendChild(d);
    return d;
  };
  const handlers = [];
  // chip groups (one-of or many-of)
  for (const g of cfg.groups || []) {
    if (g.mode && g.mode !== 'paint') { setupGroup(svg, g, handlers); continue; }
    let sty = null, sel = new Set(g.sel);
    const init = () => { if (sty) return; sty = g.b.map(b => grab(leavesIn(svg, b))); };
    g.b.forEach((b, i) => handlers.push([b, () => {
      init();
      const on = sty[g.sel[0]], off = sty[g.b.findIndex((_, j) => !g.sel.includes(j))];
      if (g.multi) { if (sel.has(i)) { sel.delete(i); paint(leavesIn(svg, b), off); } else { sel.add(i); paint(leavesIn(svg, b), on); } return; }
      if (sel.has(i)) return;
      for (const j of sel) paint(leavesIn(svg, g.b[j]), off);
      paint(leavesIn(svg, b), on); sel = new Set([i]);
    }]));
  }
  // switches
  for (const b of cfg.sw || []) {
    let st = null;
    const fn = () => {
      if (!st) {
        const els = leavesIn(svg, b, 5);
        if (!els.length) return;
        const box = el => el.getBBox();
        const track = els.reduce((m, e) => box(e).width * box(e).height > box(m).width * box(m).height ? e : m, els[0]);
        const tb = box(track);
        const knob = [...new Set(els.filter(e => e !== track && box(e).width <= tb.height + 2).map(e => pf(e) && pf(e) !== pf(track) ? pf(e) : e))];
        if (!knob.length) return;
        const kb = knob[0].getBBox();
        const on = kb.x + kb.width / 2 > tb.x + tb.width / 2;
        const pad = on ? tb.x + tb.width - (kb.x + kb.width) : kb.x - tb.x;
        st = { track, knob, on, on0: on, travel: tb.width - kb.width - 2 * pad, fill0: track.getAttribute('fill') };
        knob.forEach(k => { k.style.transition = 'transform .2s ease'; });
        track.style.transition = 'fill .2s';
      }
      st.on = !st.on;
      const dx = st.on === st.on0 ? 0 : (st.on ? st.travel : -st.travel);
      st.knob.forEach(k => { k.style.transform = `translate(${dx}px,0)`; });
      st.track.setAttribute('fill', st.on === st.on0 ? st.fill0 : (st.on ? '#0BD4C0' : '#D6D4CD'));
    };
    mk(b, b[3] / 2, 0, fn);
  }
  // stepper
  if (cfg.step) {
    const c = cfg.step; let v = c.v, label = null;
    const byName = n => [...svg.querySelectorAll('[id]')].find(e => e.getAttribute('id') === enc(n));
    const show = () => {
      if (!label) {
        [byName(c.num), byName(c.unit)].forEach(e => e && (e.style.display = 'none'));
        label = document.createElementNS(SVGNS, 'text');
        Object.entries({ x: c.x, y: c.y, 'text-anchor': 'middle', 'font-family': 'SUIT Live, SUIT, Pretendard, sans-serif', fill: '#111111' }).forEach(([k, val]) => label.setAttribute(k, val));
        [...svg.children].find(e => e.tagName === 'g').appendChild(label);
      }
      label.innerHTML = `<tspan font-weight="600" font-size="37" letter-spacing="-1.1">${v}</tspan><tspan dx="4" font-weight="400" font-size="25">${c.unit}</tspan>`;
    };
    handlers.push([c.minus, () => { v = Math.max(c.min, v - c.st); show(); }]);
    handlers.push([c.plus, () => { v = Math.min(c.max, v + c.st); show(); }]);
  }
  // every other button-looking thing gets press feedback; hotspots that already navigate keep their link
  for (const t of cfg.taps || []) {
    const b = t.slice(0, 4);
    if ((cfg.sw || []).some(s => same(s, b))) continue;
    const h = handlers.find(([hb]) => same(hb, b));
    const cover = hs.find(e => overlap(b, e._box) > 0.6 || overlap(e._box, b) > 0.8);
    if (cover && !h) { if (t[5]) cover.classList.add('dk'); if (same(cover._box, b)) cover.style.borderRadius = t[4] + 'px'; continue; }
    mk(b, t[4], t[5], h && h[1]);
  }
  for (const [b, fn] of handlers) if (!(cfg.taps || []).some(t => same(t.slice(0, 4), b))) mk(b, 8, 0, fn);
  // bigger targets underneath, smaller ones (switches inside cards, buttons inside cards) on top
  [...pg.querySelectorAll('.tap,.hs')].map(e => [e, e.offsetWidth * e.offsetHeight || (parseFloat(e.style.width) * parseFloat(e.style.height))])
    .sort((a, b) => b[1] - a[1]).forEach(([e]) => pg.appendChild(e));
  pg.querySelectorAll('.drag').forEach(e => pg.appendChild(e));
  // long press / swipe
  if (cfg.gest) {
    const g = cfg.gest, d = document.createElement('div');
    d.className = 'gest';
    Object.assign(d.style, { left: g.box[0] + 'px', top: g.box[1] + 'px', width: g.box[2] + 'px', height: g.box[3] + 'px' });
    let sx = 0, sy = 0, tm = 0, done = false;
    d.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; done = false; clearTimeout(tm); tm = setTimeout(() => { if (!done) { done = true; go(g.long, { type: 'DISSOLVE', dur: 0.2, ease: 'EO' }); } }, 550); });
    d.addEventListener('pointermove', e => { if (done || !tm) return; const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.abs(dy) > 12) { clearTimeout(tm); tm = 0; } if (Math.abs(dx) > 45) { done = true; clearTimeout(tm); go(g.swipe, { type: 'DISSOLVE', dur: 0.25, ease: 'EO' }); } });
    const end = () => { clearTimeout(tm); tm = 0; };
    d.addEventListener('pointerup', end); d.addEventListener('pointercancel', end); d.addEventListener('pointerleave', end);
    d.addEventListener('click', e => e.stopPropagation());
    pg.appendChild(d);
  }
}



// selection that moves (radio dot, highlighted day), a ring that moves (colour swatch), or a card background that swaps
function setupGroup(svg, g, handlers) {
  let st = null, cur = g.sel[0];
  const bb = e => e.getBBox(), C = b => [b[0] + b[2] / 2, b[1] + b[3] / 2];
  const stroke = e => !!e.getAttribute('stroke');
  // move the shape itself; if it shares a shadow group with text, widen that group's filter so it is not clipped
  const mover = (e, keep) => {
    const p = pf(e);
    if (p && ![...p.querySelectorAll(LEAF_Q)].some(x => keep.includes(x))) return p;
    if (p && !p._wide) {
      p._wide = 1;
      const id = (/url\(#([^)]+)\)/.exec(p.getAttribute('filter')) || [])[1], f = id && svg.querySelector('filter[id="' + id + '"]');
      if (f) { const c = f.cloneNode(true); c.id = id + '_wide'; Object.entries({ x: -2000, y: -2000, width: 5000, height: 5000 }).forEach(([k, v]) => c.setAttribute(k, v)); f.parentNode.appendChild(c); p.setAttribute('filter', `url(#${c.id})`); }
    }
    return e;
  };
  const init = () => {
    if (st) return;
    const S = leavesIn(svg, g.b[cur]), ref = leavesIn(svg, g.b[cur === 0 ? 1 : 0]);
    if (g.mode === 'move') {
      const match = (e, list) => list.find(r => r.tagName === e.tagName && stroke(r) === stroke(e) && Math.abs(bb(r).height - bb(e).height) < 3);
      const text = S.filter(e => match(e, ref)), moved = [...new Set(S.filter(e => !text.includes(e)).map(e => mover(e, text)))];
      moved.forEach(m => m.style.transition = 'transform .22s ease');
      st = { text, moved, match, selSty: new Map(text.map(e => [e, grab([e])[0]])), orig: new Map() };
    } else if (g.mode === 'ring') {
      const big = b => { const l = leavesIn(svg, b); return l.find(e => e.getAttribute('stroke')) || l[0]; };
      st = { els: g.b.map(big) };
      st.sty = st.els.map(e => e && [e.getAttribute('stroke'), e.getAttribute('stroke-opacity'), e.getAttribute('stroke-width'), pf(e) && pf(e).getAttribute('filter')]);
    } else {
      const bgs = b => leavesIn(svg, b).filter(e => bb(e).width * bb(e).height >= 0.8 * b[2] * b[3]);
      st = { els: g.b.map(bgs) };
      st.sty = st.els.map(grab);
    }
  };
  const pick = i => {
    init();
    if (i === cur) return;
    if (g.mode === 'move') {
      const T = leavesIn(svg, g.b[i]).filter(e => !st.moved.some(m => m === e || m.contains(e)));
      const nextText = [];
      for (const t of T) {
        const s0 = st.match(t, st.text);
        if (!s0) continue;
        if (!st.orig.has(t)) st.orig.set(t, grab([t])[0]);
        const selS = st.selSty.get(s0) || grab([s0])[0];
        paint([s0], [st.orig.get(s0) || grab([t])[0]]);
        paint([t], [selS]);
        st.selSty.set(t, selS);
        nextText.push(t);
      }
      st.text.forEach(e => { if (!st.orig.has(e)) st.orig.set(e, grab([T.find(t => st.match(t, [e])) || e])[0]); });
      if (nextText.length) st.text = nextText;
      const [x0, y0] = C(g.b[g.sel[0]]), [x1, y1] = C(g.b[i]);
      st.moved.forEach(m => { m.style.transform = `translate(${x1 - x0}px,${y1 - y0}px)`; });
      // the moving mark sits just under the target's text/ring (above its plain background)
      const anchor = nextText[0];
      if (anchor && st.moved.every(m => m.tagName !== 'g')) {
        if (!st.wrap) {
          const old = pf(st.moved[0]);
          st.wrap = document.createElementNS(SVGNS, 'g');
          if (old) { st.wrap.setAttribute('filter', old.getAttribute('filter')); old.removeAttribute('filter'); }
        }
        anchor.parentNode.insertBefore(st.wrap, anchor);
        st.moved.forEach(m => st.wrap.appendChild(m));
      }
    } else if (g.mode === 'ring') {
      const a = st.els[cur], b = st.els[i];
      if (!a || !b) return;
      const sa = [a.getAttribute('stroke'), a.getAttribute('stroke-opacity'), a.getAttribute('stroke-width')], sb = [b.getAttribute('stroke'), b.getAttribute('stroke-opacity'), b.getAttribute('stroke-width')];
      ['stroke', 'stroke-opacity', 'stroke-width'].forEach((k, j) => { sb[j] == null ? a.removeAttribute(k) : a.setAttribute(k, sb[j]); sa[j] == null ? b.removeAttribute(k) : b.setAttribute(k, sa[j]); });
      const fa = pf(a), fb = pf(b);
      if (fa && fb) { const ra = fa._f0 || fa.getAttribute('filter'), rb = fb._f0 || fb.getAttribute('filter'); fb.setAttribute('filter', refit(fb, ra)); fa.setAttribute('filter', refit(fa, rb)); }
    } else {
      paint(st.els[cur], st.sty[i]); paint(st.els[i], st.sty[g.sel[0]]);
      st.sty[cur] = grab(st.els[cur]); st.sty[i] = grab(st.els[i]);
    }
    cur = i;
    if (g.nav && g.nav[i]) setTimeout(() => go(g.nav[i], { type: 'DISSOLVE', dur: 0.25, ease: 'EO' }), 260);
  };
  g.b.forEach((b, i) => handlers.push([g.rows ? g.rows[i] : b, () => pick(i)]));
}

/* ---------- time wheel: drag or scroll each column ---------- */
function setupWheel(pg, w) {
  const svg = pg.querySelector('svg');
  let hidden = false;
  const hide = () => {
    if (hidden) return; hidden = true;
    leavesIn(svg, w.hide, 1).forEach(e => { const b = e.getBBox(); if (b.height <= 24 && b.width <= 60 && !(b.x >= w.keep[0] && b.x + b.width <= w.keep[0] + w.keep[2])) e.style.visibility = 'hidden'; });
  };
  for (const c of w.cols) {
    const col = document.createElement('div');
    col.className = 'wheel';
    Object.assign(col.style, { left: (c.a === 'start' ? c.x : c.x - c.w) + 'px', top: (w.rows[0] - 22) + 'px', width: c.w + 'px', height: (w.rows[4] - w.rows[0] + 34) + 'px' });
    const spans = w.rows.map(() => { const s = document.createElement('span'); col.appendChild(s); return s; });
    const draw = () => spans.forEach((s, k) => {
      const j = c.i + k - 2, v = c.loop === false ? (c.vals[j] ?? '') : c.vals[(j % c.vals.length + c.vals.length) % c.vals.length];
      s.textContent = v;
      Object.assign(s.style, { top: (w.rows[k] - w.rows[0] + 22 - w.sizes[k]) + 'px', fontSize: w.sizes[k] + 'px', fontWeight: k === 2 ? 500 : 400, opacity: [0.3, 0.55, 1, 0.55, 0.3][k], textAlign: c.a === 'start' ? 'left' : 'right' });
    });
    let y0 = null, i0 = 0;
    col.addEventListener('pointerdown', e => { e.stopPropagation(); col.setPointerCapture(e.pointerId); y0 = e.clientY; i0 = c.i; hide(); draw(); });
    col.addEventListener('pointermove', e => { if (y0 == null) return; const r = pg.getBoundingClientRect(), sc = r.width / W; const n = Math.round(-(e.clientY - y0) / sc / 28); let ni = i0 + n; if (c.loop === false) ni = Math.max(0, Math.min(c.vals.length - 1, ni)); if (ni !== c.i) { c.i = ni; draw(); } });
    const end = () => { y0 = null; };
    col.addEventListener('pointerup', end); col.addEventListener('pointercancel', end);
    col.addEventListener('wheel', e => { e.preventDefault(); hide(); c.i += e.deltaY > 0 ? 1 : -1; if (c.loop === false) c.i = Math.max(0, Math.min(c.vals.length - 1, c.i)); draw(); }, { passive: false });
    col.addEventListener('click', e => e.stopPropagation());
    pg.appendChild(col);
    draw();
    spans.forEach(s => s.style.visibility = 'hidden');
    const showAll = () => pg.querySelectorAll('.wheel span').forEach(s => s.style.visibility = '');
    col.addEventListener('pointerdown', showAll);
    col.addEventListener('wheel', showAll);
  }
}

/* ---------- text fields: real typing, in the design's own font, on top of the original text ---------- */
function setupInputs(pg, list) {
  const svg = pg.querySelector('svg');
  for (const c of list) {
    const [fx, fy, fw, fh] = c.f, [tx, ty, tw, th] = c.t;
    const el = document.createElement(c.area ? 'textarea' : 'input');
    el.className = 'fld';
    el.value = c.v || '';
    el.spellcheck = false;
    el.setAttribute('autocomplete', 'off');
    Object.assign(el.style, { left: tx + 'px', top: (ty - (c.area ? 0 : 3)) + 'px', width: (fx + fw - tx) + 'px', height: (c.area ? th : th + 6) + 'px', fontWeight: c.w, fontSize: c.s + 'px', lineHeight: (c.lh || th + 6) + 'px', color: 'transparent', caretColor: c.c });
    let hidden = null;
    const reveal = () => {
      if (!hidden) { hidden = leavesIn(svg, c.t, 2); hidden.forEach(e => e.style.visibility = 'hidden'); }
      el.style.color = c.c;
    };
    el.addEventListener('focus', reveal);
    el.addEventListener('click', e => e.stopPropagation());
    el.addEventListener('pointerdown', e => e.stopPropagation());
    // the whole field row focuses the input
    const hit = document.createElement('div');
    hit.className = 'tap';
    Object.assign(hit.style, { left: fx + 'px', top: fy + 'px', width: fw + 'px', height: fh + 'px', borderRadius: '8px' });
    hit.addEventListener('click', e => { e.stopPropagation(); el.focus(); const n = el.value.length; try { el.setSelectionRange(n, n); } catch (er) {} });
    pg.append(hit, el);
  }
}

/* ---------- onboarding entrance (from Figma note: 0 · 0.25 · 0.42 · 0.64s, 0.52s) ---------- */
function entrance(lay) {
  const v = window.VIDEOS && cur0(lay);
  const delays = [0, 250, 420, 640];
  const rise = (el, i) => {
    const kf = [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'translateY(0)' }];
    const o = { duration: 520, delay: delays[Math.min(i, 3)], easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' };
    if (el.animate) el.animate(kf, o);
  };
  const wrap = el => { const w = document.createElementNS('http://www.w3.org/2000/svg', 'g'); el.parentNode.insertBefore(w, el); w.appendChild(el); return w; };
  for (const svg of lay.querySelectorAll('.pg > svg')) {
    const byName = n => [...svg.querySelectorAll('[id]')].find(g => g.getAttribute('id') === n);
    const pic = [byName('hero/domi'), ...((v && v.fades) || []).map(byName)].filter((e, i, a) => e && a.indexOf(e) === i && !(a[0] && a[0].contains(e) && e !== a[0]));
    pic.forEach(el => rise(wrap(el), 0));
    const copy = byName('copy');
    if (copy) [...copy.children].forEach((el, i) => rise(wrap(el), i + 1));
  }
  const vid = lay.querySelector('.pg > .clip');
  if (vid) rise(vid, 0);
}
const cur0 = lay => { const id = lay.dataset.id; return id && VIDEOS[id]; };

/* ---------- tab bar (Figma Frame 6 + active states from Frame 118) ---------- */
let tabbar = null;
if (window.TABS) {
  tabbar = document.createElement('div');
  tabbar.id = 'tabbar';
  tabbar.innerHTML = TABS.base + '<div class="on"></div>' + TABS.cells.map((c, i) => `<button class="tb" data-i="${i}" style="left:${16 + c - 6}px" aria-label="tab ${i + 1}"></button>`).join('');
  phone.appendChild(tabbar);
  tabbar.addEventListener('click', e => {
    const b = e.target.closest('.tb');
    if (!b) return;
    const dest = TABS.dest[+b.dataset.i];
    if (cur && cur.id === dest) return;
    go(dest, { type: 'DISSOLVE', dur: 0.2, ease: 'EO' });
  });
}
function setTab(id) {
  if (!tabbar) return;
  const i = TABS.screens[id];
  tabbar.classList.toggle('show', i != null);
  const on = tabbar.querySelector('.on');
  if (i == null || i === 2) { on.innerHTML = ''; return; }
  const c = TABS.cells[i];
  on.style.left = (16 + c - 8) + 'px';
  on.innerHTML = TABS.on;
  on.firstElementChild.style.marginLeft = -(c - 8) + 'px';
}

/* ---------- navigation ---------- */
let cur = null, timer = 0, anim = null, seq = 0;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function run(dur, ease, step) {
  return new Promise(res => {
    if (reduce || dur <= 0) { step(1, 1); res(); return; }
    const t0 = performance.now(), ms = dur * 1000;
    let raf = 0, done = false;
    const end = () => { if (done) return; done = true; cancelAnimationFrame(raf); step(1, 1); anim = null; res(); };
    const tick = now => {
      const x = Math.min(1, (now - t0) / ms);
      if (x >= 1) return end();
      step(ease(x), x);
      raf = requestAnimationFrame(tick);
    };
    anim = { finish: end };
    raf = requestAnimationFrame(tick);
  });
}

async function go(id, link, push = true) {
  if (!byId[id]) return;
  clearTimeout(timer);
  if (anim) anim.finish();
  const my = ++seq;
  let text;
  try { text = await load(id); } catch (e) { cap.textContent = '화면을 불러오지 못했어요: ' + byId[id].name; return; }
  if (my !== seq) return;
  const to = makeLayer(id, text);
  setTab(id);
  const from = cur && cur.layer;
  const type = link ? link.type : 'INSTANT';
  const dur = link ? link.dur : 0;
  const ease = link ? easing(link.ease, dur) : EASE.LIN;
  to.scrollTop = 0;
  if (showHs) to.classList.add('showhs');

  if (!from || type === 'INSTANT') {
    phone.querySelectorAll('.layer').forEach(n => n.remove());
    phone.appendChild(to);
    if (ONBOARD.includes(id)) entrance(to);
  } else if (type === 'PUSH') {
    phone.appendChild(to);
    await run(dur, ease, p => { to.style.transform = `translateX(${(1 - p) * W}px)`; from.style.transform = `translateX(${-p * W}px)`; });
    from.remove(); to.style.transform = '';
  } else if (type === 'DISSOLVE') {
    phone.appendChild(to);
    if (ONBOARD.includes(id)) entrance(to);
    await run(dur, ease, p => { to.style.opacity = p; });
    from.remove(); to.style.opacity = '';
  } else {
    await smart(from, to, dur, ease, cur.id, id);
  }
  if (my !== seq) return;
  cur = { id, layer: to };
  if (push) { try { history.replaceState(null, '', '#s-' + id.replace(':', '-')); } catch (e) {} }
  mark(id);
  prefetch(id);
  const auto = (linksFrom[id] || []).find(l => 'delay' in l);
  if (auto) timer = setTimeout(() => go(auto.dest, auto), auto.delay * 1000);
}

/* ---------- Smart Animate from real Figma layer geometry ---------- */
const CP = {128:0x20AC,130:0x201A,131:0x192,132:0x201E,133:0x2026,134:0x2020,135:0x2021,136:0x2C6,137:0x2030,138:0x160,139:0x2039,140:0x152,142:0x17D,145:0x2018,146:0x2019,147:0x201C,148:0x201D,149:0x2022,150:0x2013,151:0x2014,152:0x2DC,153:0x2122,154:0x161,155:0x203A,156:0x153,158:0x17E,159:0x178};
// Figma writes each UTF-8 byte as &#NNN; and the HTML parser maps 128-159 to Windows-1252
const enc = s => { try { return [...unescape(encodeURIComponent(s))].map(c => { const n = c.charCodeAt(0); return CP[n] ? String.fromCharCode(CP[n]) : c; }).join(''); } catch (e) { return s; } };
const M = {
  t: (x, y) => [1, 0, 0, 1, x, y],
  r: d => { const a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [c, s, -s, c, 0, 0]; },
  s: (x, y) => [x, 0, 0, y, 0, 0],
  inv: ([a, b, c, d, e, f]) => { const k = a * d - b * c || 1e-9; return [d / k, -b / k, -c / k, a / k, (c * f - d * e) / k, (b * e - a * f) / k]; },
  id: m => Math.abs(m[0] - 1) + Math.abs(m[1]) + Math.abs(m[2]) + Math.abs(m[3] - 1) + Math.abs(m[4]) + Math.abs(m[5]) < 1e-4
};
const LEAF_SEL = 'path,rect,circle,ellipse,line,polygon,polyline,image,use,text';
const NONGEO = ['fill', 'stroke', 'opacity', 'fill-opacity', 'stroke-opacity', 'stop-opacity'];
// walk the Figma tree and pair each layer with its SVG element (by layer name, in order)
function geoMap(svg, tree) {
  const root = [...svg.children].find(c => c.tagName === 'g');
  const used = new Set(), map = new Map();
  const find = (scope, name) => {
    const e = enc(name), re = new RegExp('^' + e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(_\\d+)?$');
    const all = scope.querySelectorAll('[id]');
    for (const el of all) if (!used.has(el) && !el.closest('defs') && re.test(el.getAttribute('id'))) { used.add(el); return el; }
    return null;
  };
  const rec = (nodes, scope, pk) => {
    const seen = {};
    for (const n of nodes) {
      const name = n[0]; seen[name] = (seen[name] || 0) + 1;
      const key = pk + '/' + name + (seen[name] > 1 ? '#' + seen[name] : '');
      const el = root && scope ? find(scope, name) : null;
      const kids = n[8];
      map.set(key, { rot: n[1], x: n[2], y: n[3], w: n[4], h: n[5], op: n[6] ?? 1, flip: n[7] || 0, el, kids: !!(kids && kids.length), inMask: !!(el && el.closest('mask')) });
      if (kids && el) rec(kids, el, key);
      else if (kids) rec(kids, null, key); // parent not in the SVG (clipped or hidden): its children aren't either
    }
  };
  if (root) rec(tree, root, '');
  return map;
}
const absM = g => mul(M.t(g.x, g.y), M.r(g.rot));
function smartGeo(from, to, dur, ease, fromId, toId) {
  const fm = geoMap(from.querySelector('svg'), GEO[fromId]);
  const tm = geoMap(to.querySelector('svg'), GEO[toId]);
  const moves = [], attrs = [], fades = [], ops = [];
  const masks = [...to.querySelectorAll('mask')].map(m => [m, ['x', 'y', 'width', 'height'].map(a => m.getAttribute(a))]);
  for (const [m] of masks) { m.setAttribute('x', -3000); m.setAttribute('y', -3000); m.setAttribute('width', 8000); m.setAttribute('height', 8000); }
  // the old screen only keeps layers that disappear in the new one (they fade out)
  const fromSvg = from.querySelector('svg');
  fromSvg.querySelectorAll(LEAF_SEL).forEach(el => { if (!el.closest('defs') && !el.closest('mask')) el.style.visibility = 'hidden'; });
  for (const [k, f] of fm) if (f.el && !tm.has(k)) { f.el.style.visibility = 'visible'; f.el.querySelectorAll(LEAF_SEL).forEach(e => e.style.visibility = 'visible'); }
  // parent chain of keys -> nearest ancestor key with an element
  const parentKey = k => k.slice(0, k.lastIndexOf('/'));
  const fadedRoots = [];
  for (const [k, t] of tm) {
    if (!t.el) continue;
    const f = fm.get(k);
    if (fadedRoots.some(r => k.startsWith(r + '/'))) continue;
    if (!f || f.flip !== t.flip) { fades.push(t.el); fadedRoots.push(k); continue; }
    if (f.el && !t.kids && !f.inMask) f.el.style.visibility = 'hidden';
    let pk = parentKey(k), anc = null;
    while (pk) { const a = tm.get(pk); if (a && a.el && !fadedRoots.includes(pk)) { anc = pk; break; } pk = parentKey(pk); }
    const same = Math.abs(f.x - t.x) + Math.abs(f.y - t.y) + Math.abs(f.w - t.w) + Math.abs(f.h - t.h) + Math.abs(f.rot - t.rot) < 0.02;
    moves.push({ k, el: t.el, f, t, anc, same, base: t.el.getAttribute('transform') || '' });
    if (f.op !== t.op) ops.push([t.el, f.op, t.op]);
    if (f.el && !t.kids && f.el.tagName === t.el.tagName) {
      const names = same ? ATTRS : NONGEO;
      let ok = true; const list = [];
      for (const a of names) {
        const va = f.el.getAttribute(a), vb = t.el.getAttribute(a);
        if (va === vb || (a === 'opacity')) continue;
        const fn = tweenAttr(a, va, vb);
        if (!fn) { ok = false; break; }
        list.push([t.el, a, fn, vb]);
      }
      if (ok) attrs.push(...list);
      else if (same) { f.el.style.visibility = 'visible'; fades.push(t.el); }
    }
  }
  // layers that leave the frame: Figma drops them from the target SVG, so carry the old one across
  const clones = [];
  const rootG = [...to.querySelector('svg').children].find(c => c.tagName === 'g');
  for (const [k, f] of fm) {
    if (!f.el || f.inMask) continue;
    const t = tm.get(k);
    if (!t || t.el || clones.some(c => k.startsWith(c.k + '/'))) continue;
    let pk = parentKey(k), anc = null;
    while (pk) { const a = tm.get(pk); if (a && a.el) { anc = pk; break; } pk = parentKey(pk); }
    const host = anc ? tm.get(anc).el : rootG;
    if (!host) continue;
    const el = f.el.cloneNode(true);
    el.style.visibility = '';
    el.querySelectorAll('*').forEach(n => n.style && (n.style.visibility = ''));
    host.appendChild(el);
    f.el.style.visibility = 'hidden';
    const c = { k, el, f, t, anc, base: el.getAttribute('transform') || '' };
    // a clipping frame that only changes its box (e.g. a reveal sweeping down): content stays, the clip box moves
    const m = /url\(#([^)]+)\)/.exec(el.getAttribute('clip-path') || '');
    const cp = m && from.querySelector('svg clipPath[id="' + m[1] + '"]');
    const kidsStill = f.kids && [...fm].every(([kk, ff]) => !kk.startsWith(k + '/') || !tm.get(kk) || Math.abs(ff.x - tm.get(kk).x) + Math.abs(ff.y - tm.get(kk).y) + Math.abs(ff.rot - tm.get(kk).rot) < 0.5);
    if (cp && kidsStill && cp.querySelector('rect')) {
      const cc = cp.cloneNode(true), nid = m[1] + '_anim';
      cc.id = nid;
      const defs = to.querySelector('svg defs') || to.querySelector('svg').appendChild(document.createElementNS(SVGNS, 'defs'));
      defs.appendChild(cc);
      el.setAttribute('clip-path', `url(#${nid})`);
      const r = cc.querySelector('rect');
      const tm0 = /translate\(\s*([-\d.e]+)[\s,]+([-\d.e]+)\s*\)/.exec(r.getAttribute('transform') || '');
      const A0 = ['x', 'y', 'width', 'height'].map(a => parseFloat(r.getAttribute(a) || 0));
      if (tm0) { A0[0] += +tm0[1]; A0[1] += +tm0[2]; r.removeAttribute('transform'); }
      const A1 = [t.x, t.y, Math.max(0, t.w), Math.max(0, t.h)];
      c.clip = { r, A0, A1, cc };
    }
    clones.push(c);
  }
  // frames that clip their content: animate the clip box between the two sizes
  const clipOf = (svg, el) => { const m = /url\(#([^)]+)\)/.exec(el.getAttribute('clip-path') || ''); const cp = m && svg.querySelector('clipPath[id="' + m[1] + '"]'); return cp && cp.querySelector('rect'); };
  const clipTw = [], clipRestore = [];
  const absBox = r => {
    const t = /translate\(\s*([-\d.e]+)[\s,]+([-\d.e]+)\s*\)/.exec(r.getAttribute('transform') || '');
    const b = ['x', 'y', 'width', 'height'].map(a => parseFloat(r.getAttribute(a) || 0));
    if (t) { b[0] += +t[1]; b[1] += +t[2]; }
    return b;
  };
  for (const m of moves) {
    if (!m.t.kids) continue;
    const rt = clipOf(to.querySelector('svg'), m.el);
    if (!rt) continue;
    const rf = m.f.el && clipOf(from.querySelector('svg'), m.f.el);
    const B1 = absBox(rt), B0 = rf ? absBox(rf) : [m.f.x, m.f.y, m.f.w, m.f.h];
    clipRestore.push([rt, ['x', 'y', 'width', 'height', 'transform'].map(a => rt.getAttribute(a))]);
    rt.removeAttribute('transform');
    m.clipOnly = true;
    clipTw.push([rt, B0, B1]);
  }
  const G = new Map(), A = new Map();
  // Figma interpolates each layer relative to its parent, so children ride along with their group
  const relOf = (pg, g) => mul(M.inv(absM(pg)), absM(g));
  const absI = (k, p) => {
    if (A.has(k)) return A.get(k);
    const f = fm.get(k), t = tm.get(k);
    const pk = parentKey(k), pf = pk && fm.get(pk), pt = pk && tm.get(pk);
    let r;
    if (pf && pt) {
      const a = decomp(relOf(pf, f)), b = decomp(relOf(pt, t));
      let d = b.th - a.th; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      const rel = mul(M.t(a.e + (b.e - a.e) * p, a.f + (b.f - a.f) * p), M.r((a.th + d * p) * 180 / Math.PI));
      r = mul(absI(pk, p), rel);
    } else {
      let d = t.rot - f.rot; while (d > 180) d -= 360; while (d < -180) d += 360;
      r = absM({ x: f.x + (t.x - f.x) * p, y: f.y + (t.y - f.y) * p, rot: f.rot + d * p });
    }
    A.set(k, r);
    return r;
  };
  // containers are resized like Figma frames (children keep their size), only leaves and carried-over groups scale
  const gOf = (k, p, ref, rigid) => {
    const f = fm.get(k), t = tm.get(k);
    const scale = rigid || !t.kids;
    const sx = scale && ref.w ? (f.w + (t.w - f.w) * p) / ref.w : 1, sy = scale && ref.h ? (f.h + (t.h - f.h) * p) / ref.h : 1;
    return mul(mul(absI(k, p), M.s(sx, sy)), M.inv(absM(ref)));
  };
  const setT = (el, L, base) => {
    if (M.id(L)) { if (base) el.setAttribute('transform', base); else el.removeAttribute('transform'); }
    else el.setAttribute('transform', `matrix(${L.map(v => +v.toFixed(5)).join(' ')}) ${base}`);
  };
  const apply = (p, lin) => {
    G.clear(); A.clear();
    for (const m of moves) {
      const g = m.clipOnly ? [1, 0, 0, 1, 0, 0] : gOf(m.k, p, m.t);
      G.set(m.k, g);
      const pg = m.anc ? G.get(m.anc) : null;
      setT(m.el, pg ? mul(M.inv(pg), g) : g, m.base);
    }
    for (const c of clones) {
      if (c.clip) {
        const { r, A0, A1 } = c.clip;
        ['x', 'y', 'width', 'height'].forEach((a, i) => r.setAttribute(a, Math.max(i > 1 ? 0 : -1e9, A0[i] + (A1[i] - A0[i]) * p)));
        continue;
      }
      const g = gOf(c.k, p, c.f, true);
      const pg = c.anc ? G.get(c.anc) : null;
      setT(c.el, pg ? mul(M.inv(pg), g) : g, c.base);
      if (c.f.op !== c.t.op) c.el.style.opacity = Math.min(1, Math.max(0, c.f.op + (c.t.op - c.f.op) * p));
    }
    for (const [el, a, fn] of attrs) el.setAttribute(a, fn(p));
    for (const [el, B0, B1] of clipTw) ['x', 'y', 'width', 'height'].forEach((a, i) => el.setAttribute(a, i > 1 ? Math.max(0, B0[i] + (B1[i] - B0[i]) * p) : B0[i] + (B1[i] - B0[i]) * p));
    for (const [el, a, b] of ops) el.style.opacity = Math.min(1, Math.max(0, a + (b - a) * p));
    for (const el of fades) el.style.opacity = lin;
    from.style.opacity = 1 - lin;
  };
  const finish = () => {
    for (const m of moves) { if (m.base) m.el.setAttribute('transform', m.base); else m.el.removeAttribute('transform'); }
    for (const [el, a, , vb] of attrs) { if (vb == null) el.removeAttribute(a); else el.setAttribute(a, vb); }
    for (const [el, v] of clipRestore) ['x', 'y', 'width', 'height', 'transform'].forEach((a, i) => v[i] == null ? el.removeAttribute(a) : el.setAttribute(a, v[i]));
    for (const [el] of ops) el.style.opacity = '';
    for (const el of fades) el.style.opacity = '';
    for (const c of clones) { c.el.remove(); if (c.clip) c.clip.cc.remove(); }
    for (const [m, v] of masks) ['x', 'y', 'width', 'height'].forEach((a, i) => v[i] == null ? m.removeAttribute(a) : m.setAttribute(a, v[i]));
  };
  return { apply, finish };
}

async function smart(from, to, dur, ease, fromId, toId) {
  if (window.GEO && GEO[fromId] && GEO[toId]) {
    phone.insertBefore(to, from);
    to.scrollTop = 0;
    const s = smartGeo(from, to, dur, ease, fromId, toId);
    s.apply(0, 0);
    await run(dur, ease, (p, x) => s.apply(x >= 1 ? 1 : p, x >= 1 ? 1 : Math.min(1, Math.max(0, p))));
    s.finish();
    from.remove();
    return;
  }
  phone.insertBefore(to, from);
  to.scrollTop = 0;
  const fm = keyMap(from.querySelector('svg')), tm = keyMap(to.querySelector('svg'));
  const tw = [], fades = [];
  for (const [k, t] of tm) {
    const f = fm.get(k);
    let ok = f && f.el.tagName === t.el.tagName, list = [];
    if (ok) {
      for (const a of ATTRS) {
        const va = f.el.getAttribute(a), vb = t.el.getAttribute(a);
        if (va === vb) continue;
        const fn = tweenAttr(a, va, vb);
        if (!fn) { ok = false; break; }
        list.push([a, fn, vb]);
      }
    }
    if (ok) {
      for (const x of list) tw.push([t.el, ...x]);
      if (LEAF.has(t.el.tagName) && !f.mask) f.el.style.visibility = 'hidden';
    } else if (LEAF.has(t.el.tagName)) {
      fades.push(t.el);
    }
  }
  const apply = p => {
    for (const [el, a, fn] of tw) el.setAttribute(a, fn(p));
    const lin = Math.min(1, Math.max(0, p));
    for (const el of fades) el.style.opacity = lin;
    from.style.opacity = 1 - lin;
  };
  apply(0);
  await run(dur, ease, (p, x) => apply(x >= 1 ? 1 : p));
  for (const [el, a, , vb] of tw) { if (vb == null) el.removeAttribute(a); else el.setAttribute(a, vb); }
  for (const el of fades) el.style.opacity = '';
  from.remove();
}

/* ---------- sidebar ---------- */
const GROUPS = [
  ['스플래시', n => n.startsWith('SP-')],
  ['온보딩', n => /^R-0[2-4]/.test(n)],
  ['달력', n => n.startsWith('달력') || n.startsWith('C-')],
  ['연쇄 경고', n => n.startsWith('연쇄') || n.startsWith('D-')],
  ['일정 · 기록', n => /^R-1/.test(n)],
  ['시간표', n => n.startsWith('T-') || n === 'confirmSheet'],
  ['설정', n => n.startsWith('S-')],
  ['기타', () => true]
];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const used = new Set();
list.innerHTML = GROUPS.map(([g, f]) => {
  const items = SCREENS.filter(s => !used.has(s.id) && f(s.name)).sort((a, b) => a.name.localeCompare(b.name, 'ko', { numeric: true }));
  items.forEach(s => used.add(s.id));
  if (!items.length) return '';
  return `<h2>${g}</h2>` + items.map(s => {
    const ls = linksFrom[s.id] || [];
    const tag = ls.some(l => 'delay' in l) ? '자동' : ls.length ? '탭' : '';
    return `<button data-id="${esc(s.id)}">${tag ? `<i>${tag}</i>` : ''}<span>${esc(s.name)}</span></button>`;
  }).join('');
}).join('');
list.addEventListener('click', e => {
  const b = e.target.closest('button[data-id]');
  if (!b) return;
  go(b.dataset.id);
  side.classList.remove('open');
});
function mark(id) {
  list.querySelectorAll('.on').forEach(b => b.classList.remove('on'));
  const b = list.querySelector(`[data-id="${CSS.escape(id)}"]`);
  if (b) { b.classList.add('on'); b.scrollIntoView({ block: 'nearest' }); }
  const ls = linksFrom[id] || [];
  const note = ls.some(l => 'delay' in l) ? ' · 자동으로 넘어가요' : ls.length ? ' · 누를 수 있는 곳이 있어요' : '';
  cap.innerHTML = `<b>${esc(byId[id].name)}</b>${note}`;
}

const side = document.getElementById('side');
document.getElementById('menu').onclick = () => side.classList.toggle('open');
document.getElementById('restart').onclick = () => go(START);
let showHs = false;
const hsbtn = document.getElementById('hsbtn');
hsbtn.onclick = () => {
  showHs = !showHs;
  hsbtn.setAttribute('aria-pressed', showHs);
  phone.querySelectorAll('.layer').forEach(l => l.classList.toggle('showhs', showHs));
};

/* ---------- fit phone ---------- */
const main = document.getElementById('main');
const fit = () => {
  const top = innerWidth <= 820 ? 100 : 60;
  const s = Math.min(1, (main.clientHeight - top - 30) / (H + 22), (main.clientWidth - 30) / (W + 22));
  phone.style.transform = `translate(-50%, calc(-50% + ${(top - 30) / 2}px)) scale(${s})`;
};
const ro = new ResizeObserver(fit); ro.observe(main);

/* ---------- start ---------- */
const fromHash = () => { const m = /^#s-(\d+)-(\d+)$/.exec(location.hash); return m && byId[m[1] + ':' + m[2]] ? m[1] + ':' + m[2] : null; };
addEventListener('hashchange', () => { const h = fromHash(); if (h && (!cur || cur.id !== h)) go(h, null, false); });
load(START).then(() => document.getElementById('load').remove()).catch(() => {});
go(fromHash() || START);
}

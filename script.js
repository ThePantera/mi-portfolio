'use strict';
const EN = document.documentElement.lang === 'en';
const t = (es, en) => (EN ? en : es);
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
};

const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.append(n);
  return n;
};

/* ---------- La ciudad ----------
   Se dibuja por capas: cielo, edificios lejanos, manzana de adelante y, encima,
   lo que se mueve (gente, autos, luces). Las capas quietas se pintan una vez. */
const scene = $('scene');
const ctx = scene.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const PAL = {
  dark: {
    sky: ['#051820', '#0b3341', '#1d5f73'], star: '#f1f3f2', disc: '#eef2f1', halo: 'rgba(190,225,235,.20)', cloud: 'rgba(150,200,215,.05)',
    far: ['#124252', '#0d3442'], farLit: 'rgba(200,228,235,.34)',
    walls: ['#24505f', '#1c4353', '#2c5b69', '#19394a', '#335f6b'], trim: '#5f8b97', glass: '#0a212b', shine: 'rgba(143,203,217,.13)',
    lit: [['#fbf8f1', '#c9dfe4'], ['#e7f3f5', '#8fc3d0'], ['#fff3ea', '#e2cfc6']], inner: '#1a3f4d', base: '#122f3b',
    walk: ['#3a5f6b', '#2a4a56'], road: ['#10303b', '#0a212a'], mark: 'rgba(241,243,242,.35)', leaf: ['#0f3e4c', '#1b5a6b'], post: '#0a1f28', lamp: 'rgba(226,241,245,.42)', shade: .5
  },
  light: {
    sky: ['#b9d3da', '#dbe7e9', '#f6f5f1'], star: '', disc: '#ffffff', halo: 'rgba(255,255,255,.75)', cloud: 'rgba(255,255,255,.55)',
    far: ['#c9d9dd', '#b4cad0'], farLit: 'rgba(255,255,255,.5)',
    walls: ['#f4f1ea', '#dfe7e8', '#c9d8dc', '#ebe4da', '#b5cad0'], trim: '#ffffff', glass: '#29505d', shine: 'rgba(255,255,255,.25)',
    lit: [['#e9f4f6', '#8fbecb'], ['#d3e8ed', '#76acbb'], ['#fbfaf6', '#b3d0d7']], inner: '#2f5c6a', base: '#7d9ba4',
    walk: ['#eeefeb', '#d3dcdd'], road: ['#93a9b0', '#7f979f'], mark: 'rgba(255,255,255,.75)', leaf: ['#3f7685', '#5b93a2'], post: '#33525c', lamp: 'rgba(255,255,255,0)', shade: .22
  }
};
const CORAL = '255,122,92';
const SIGNS = t('CAFÉ,KIOSCO,LIBROS,PAN,FLORES,DISCOS', 'CAFE,CORNER SHOP,BOOKS,BAKERY,FLOWERS,RECORDS').split(',');
const SKIN = ['#e8b796', '#c98d6a', '#8d5a3f', '#f0c9ae'];
const SHIRT = ['#f1f3f2', '#8fcbd9', '#b9b5ea', '#4e93a5', '#dfe6e6', '#d98f7c'];

let pal = PAL.dark, sw = 0, sh = 0, ratio = 1, fl = 36, ground = 0, bottom = 0, wasHome = null;
let skyL, farL, nearL, frontL;
let blocks = [], cells = [], people = [], cars = [], stars = [];
let clockT = 0, lastFrame = 0, nextTwinkle = 1, nextCar = 2, nextWalker = 1, nextDrill = 5;
const mouse = { x: 0, sx: 0 };

function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
const pickOf = (list, r = Math.random) => list[Math.floor(r() * list.length)];
const isHome = () => document.body.dataset.view === 'inicio';
function layer() {
  const c = document.createElement('canvas');
  c.width = Math.round(sw * ratio); c.height = Math.round(sh * ratio);
  const g = c.getContext('2d');
  g.scale(ratio, ratio);
  return g;
}
function fade(g, x0, y0, x1, y1, stops) {
  const f = g.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((c, i) => f.addColorStop(i / (stops.length - 1), c));
  return f;
}
function shape(g, pts, fill) {
  g.beginPath();
  pts.forEach(([x, y]) => g.lineTo(x, y));
  g.closePath();
  g.fillStyle = fill;
  g.fill();
}
function box(g, x, y, w, h, r, fill) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); }

function sizeScene(force) {
  const w = scene.clientWidth, h = scene.clientHeight, home = isHome();
  if (!w || !h || (!force && w === sw && h === sh && home === wasHome)) return;
  sw = w; sh = h; wasHome = home;
  ratio = Math.min(devicePixelRatio || 1, 2);
  scene.width = Math.round(w * ratio);
  scene.height = Math.round(h * ratio);
  buildCity();
}

function buildCity() {
  pal = PAL[document.documentElement.dataset.theme] || PAL.dark;
  const home = isHome(), wide = sw > 760, big = home && wide;
  const foot = document.querySelector('.foot p');
  bottom = foot ? Math.min(sh, foot.getBoundingClientRect().top - scene.getBoundingClientRect().top) : sh;
  if (bottom < sh * 0.4) bottom = sh;
  fl = big ? 38 : home ? 27 : 25;
  const road = big ? 92 : 50;
  ground = bottom - road;
  const intro = document.querySelector('.hero > div');
  let left = -scene.offsetLeft, top = -scene.offsetTop; // dónde está el texto, para no taparlo
  for (let n = intro; n; n = n.offsetParent) { left += n.offsetLeft; top += n.offsetTop; }
  const textX = big && intro ? left + intro.offsetWidth + 40 : 0;
  const textY = big && intro ? top + intro.offsetHeight + 34 : 0;
  const r = random(41);
  blocks = []; cells = []; people = []; cars = [];

  // Cielo
  skyL = layer();
  skyL.fillStyle = fade(skyL, 0, 0, 0, ground, pal.sky);
  if (home) skyL.fillRect(0, 0, sw, sh);
  stars = [];
  if (home && pal.star) for (let i = 0; i < 110; i++) stars.push([r() * sw, r() * ground * 0.72, 0.4 + r() * 1.1, r() * 6]);
  if (home) {
    const mx = sw * 0.86, my = sh * (wide ? 0.15 : 0.16), mr = big ? 34 : 18;
    const halo = skyL.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 6);
    halo.addColorStop(0, pal.halo); halo.addColorStop(1, pal.halo.replace(/[\d.]+\)$/, '0)'));
    skyL.fillStyle = halo; skyL.fillRect(0, 0, sw, sh);
    skyL.beginPath(); skyL.arc(mx, my, mr, 0, 7); skyL.fillStyle = pal.disc; skyL.fill();
    if (pal.star) [[-0.3, -0.2, 0.22], [0.25, 0.3, 0.16], [0.3, -0.35, 0.1]].forEach(([a, b, c]) => { skyL.beginPath(); skyL.arc(mx + a * mr, my + b * mr, c * mr, 0, 7); skyL.fillStyle = 'rgba(120,160,172,.35)'; skyL.fill(); });
  }

  // Edificios lejanos, en dos planos
  farL = layer();
  pal.far.forEach((color, k) => {
    for (let x = -60; x < sw + 60;) {
      const w = fl * (1.3 + r() * 2.6);
      const room = x + w < textX ? ground - textY : ground * (home ? 0.8 : 0.9);
      const h = Math.max(fl * 1.5, room * ((home ? 0.42 : 0.6) + r() * 0.42 - k * 0.12));
      farL.fillStyle = fade(farL, 0, ground - h, 0, ground, [color, pal.sky[2]]);
      farL.fillRect(x, ground - h, w + 1, h + 4);
      if (r() < 0.3) farL.fillRect(x + w * 0.45, ground - h - fl * 0.6, 2, fl * 0.6);
      farL.fillStyle = pal.farLit;
      for (let y = ground - h + 8; y < ground - 10; y += fl * 0.42) for (let q = x + 5; q < x + w - 5; q += fl * 0.34) if (r() < 0.2) farL.fillRect(q, y, fl * 0.12, fl * 0.16);
      x += w + (r() < 0.25 ? 10 : 0);
    }
  });

  // Manzana de adelante
  nearL = layer();
  for (let x = -fl * 0.6, i = 0; x < sw; i++) {
    const cols = 3 + Math.floor(r() * 3), cw = fl * 1.02, pad = fl * 0.34;
    const w = cols * cw + pad * 2;
    const under = x < textX;
    const room = ground - (under ? textY : sh * (big ? 0.2 : 0.1)) - fl * 1.9;
    const floors = Math.max(2, Math.min(15, Math.floor((room / fl) * (under ? 0.65 + r() * 0.35 : 0.5 + r() * 0.5))));
    const b = { i, x, w, cols, floors, dp: fl * (0.3 + r() * 0.35), top: ground - fl * 1.45 - floors * fl - fl * 0.3, wall: pal.walls[(i * 2 + Math.floor(r() * 2)) % pal.walls.length], style: Math.floor(r() * 3), roof: r(), sign: SIGNS[i % SIGNS.length], out: 0, back: 0, open: 0, cells: [] };
    b.doorCol = Math.floor(cols / 2);
    b.door = x + pad + (b.doorCol + 0.5) * cw;
    for (let j = 0; j < floors; j++) {
      for (let c = 0; c < cols; c++) {
        const ww = cw * (b.style === 2 ? 0.86 : 0.6), wh = fl * (b.style === 1 ? 0.7 : 0.6);
        const cell = { b, j, x: x + pad + c * cw + (cw - ww) / 2, y: b.top + fl * 0.3 + j * fl + (fl - wh) / 2, w: ww, h: wh, base: r() < 0.5 ? 1 : 0, level: 0, tone: Math.floor(r() * 2.35), kind: r(), who: r() < 0.24, fail: 0, hold: false };
        cell.level = cell.base;
        b.cells.push(cell); cells.push(cell);
      }
    }
    blocks.push(b);
    x += w + (r() < 0.4 ? fl * (0.35 + r() * 0.7) : 2);
  }
  blocks.forEach((b) => paintBlock(nearL, b, r));
  paintStreet(nearL, r);
  frontL = layer();
  paintFront(frontL, r);
  if (alarmed !== null) { const key = alarmed; alarmed = null; sceneAlarm(true, key); }
  drawCity();
}

function paintBlock(g, b, r) {
  const { x, w, top, dp } = b, up = dp * 0.5;
  // Techo y cosas en la terraza
  const rx = x + w * (0.2 + r() * 0.35);
  g.fillStyle = pal.inner; g.strokeStyle = pal.inner; g.lineWidth = 2;
  if (b.roof < 0.36) {
    g.fillRect(rx + 3, top - fl * 0.75, 3, fl * 0.75); g.fillRect(rx + fl * 0.75, top - fl * 0.75, 3, fl * 0.75);
    box(g, rx, top - fl * 1.35, fl * 0.95, fl * 0.72, 4, fade(g, rx, 0, rx + fl, 0, [pal.trim, pal.inner]));
  } else if (b.roof < 0.7) {
    b.mast = [rx, top - fl * 1.7];
    g.beginPath(); g.moveTo(rx, top); g.lineTo(rx, top - fl * 1.7); g.moveTo(rx - 8, top - fl * 1.35); g.lineTo(rx + 8, top - fl * 1.35); g.moveTo(rx - 5, top - fl * 1.1); g.lineTo(rx + 5, top - fl * 1.1); g.stroke();
  } else for (let k = 0; k < 2; k++) box(g, rx + k * fl * 0.75, top - fl * 0.42, fl * 0.55, fl * 0.42, 2, fade(g, 0, top - fl * 0.4, 0, top, [pal.trim, pal.inner]));
  shape(g, [[x, top], [x + dp, top - up], [x + w + dp, top - up], [x + w, top]], pal.trim);
  shape(g, [[x + w, top], [x + w + dp, top - up], [x + w + dp, ground], [x + w, ground]], b.wall);
  shape(g, [[x + w, top], [x + w + dp, top - up], [x + w + dp, ground], [x + w, ground]], `rgba(3,20,28,${pal.shade})`);
  // Frente
  g.fillStyle = b.wall; g.fillRect(x, top, w, ground - top);
  g.fillStyle = fade(g, 0, top, 0, ground, ['rgba(255,255,255,.10)', 'rgba(255,255,255,0)', `rgba(3,20,28,${pal.shade * 0.8})`]);
  g.fillRect(x, top, w, ground - top);
  g.fillStyle = fade(g, x, 0, x + w, 0, [`rgba(3,20,28,${pal.shade * 0.4})`, 'rgba(255,255,255,.05)']);
  g.fillRect(x, top, w, ground - top);
  g.fillStyle = 'rgba(3,20,28,.07)';
  for (let k = 0; k < (w * (ground - top)) / 260; k++) g.fillRect(x + r() * (w - 6), top + r() * (ground - top), 3 + r() * 5, 1.2);
  g.fillStyle = pal.trim; g.fillRect(x - 2, top - 1, w + 4, 3);
  for (let j = 0; j <= b.floors; j++) {
    const y = top + fl * 0.3 + j * fl;
    g.fillStyle = 'rgba(3,20,28,.18)'; g.fillRect(x, y, w, 1.5);
    g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(x, y - 1.2, w, 1.2);
  }
  b.cells.forEach((c) => { g.fillStyle = 'rgba(3,20,28,.28)'; g.fillRect(c.x - 2, c.y - 2, c.w + 4, c.h + 4); paintCell(g, c); });
  // Planta baja: puerta, vidrieras y toldo
  const y0 = ground - fl * 1.45;
  g.fillStyle = pal.base; g.fillRect(x, y0, w, fl * 1.45);
  const dw = fl * 0.7, dh = fl * 1.2;
  const shop = (sx, wd) => {
    if (wd < fl * 0.7) return;
    box(g, sx, y0 + fl * 0.38, wd, fl * 0.78, 2, fade(g, 0, y0, 0, ground, pal.lit[1]));
    g.fillStyle = 'rgba(10,33,43,.45)';
    for (let q = sx + 5; q < sx + wd - 8; q += 11) g.fillRect(q, ground - fl * 0.2 - 4 - r() * fl * 0.3, 7, fl * 0.3);
    const n = Math.max(3, Math.round(wd / (fl * 0.24)));
    for (let k = 0; k < n; k++) shape(g, [[sx + (k / n) * wd, y0 + fl * 0.24], [sx + ((k + 1) / n) * wd, y0 + fl * 0.24], [sx + ((k + 1) / n) * wd + 2, y0 + fl * 0.5], [sx + (k / n) * wd - 2, y0 + fl * 0.5]], k % 2 ? '#f1f3f2' : '#3c7f92');
  };
  shop(x + fl * 0.22, b.door - dw * 0.8 - x - fl * 0.22);
  shop(b.door + dw * 0.8, x + w - fl * 0.22 - b.door - dw * 0.8);
  g.font = `700 ${fl * 0.23}px "Red Hat Display",sans-serif`; g.textAlign = 'center'; g.fillStyle = '#f1f3f2';
  g.fillText(b.sign, (x + b.door - dw) / 2 + 2, y0 + fl * 0.18);
  box(g, b.door - dw / 2 - 3, ground - dh - 3, dw + 6, dh + 3, 2, pal.trim);
  b.doorBox = [b.door - dw / 2, ground - dh, dw, dh];
  g.fillStyle = pal.inner; g.fillRect(...b.doorBox);
  g.fillStyle = pal.shine; g.fillRect(b.door - dw * 0.32, ground - dh * 0.85, dw * 0.64, dh * 0.45);
}

function paintCell(g, c) {
  const { x, y, w, h, b } = c;
  const L = c.level;
  g.fillStyle = pal.glass; g.fillRect(x, y, w, h);
  shape(g, [[x + w * 0.15, y], [x + w * 0.45, y], [x + w * 0.2, y + h], [x, y + h], [x, y + h * 0.5]], pal.shine);
  if (L > 0.02) {
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.globalAlpha = L;
    g.fillStyle = fade(g, x, y, x, y + h, pal.lit[c.tone]); g.fillRect(x, y, w, h);
    g.fillStyle = pal.inner;
    if (c.who) { // alguien mirando por la ventana
      const px = x + w * (0.35 + c.kind * 0.3), s = h * 0.17;
      g.globalAlpha = L * 0.8;
      g.beginPath(); g.arc(px, y + h * 0.42, s, 0, 7); g.fill();
      g.beginPath(); g.ellipse(px, y + h * 1.02, s * 1.9, h * 0.42, 0, 0, 7); g.fill();
    } else if (c.kind < 0.3) { // cortinas
      g.globalAlpha = L * 0.3; g.fillRect(x, y, w * 0.22, h); g.fillRect(x + w * 0.78, y, w * 0.22, h);
    } else if (c.kind < 0.5) { // persiana
      g.globalAlpha = L * 0.32; for (let k = 0; k < 4; k++) g.fillRect(x, y + k * h * 0.12, w, h * 0.06);
    } else if (c.kind < 0.65) { // lámpara
      g.globalAlpha = L * 0.6; g.fillRect(x + w * 0.5 - 0.7, y, 1.4, h * 0.22);
      shape(g, [[x + w * 0.42, y + h * 0.2], [x + w * 0.58, y + h * 0.2], [x + w * 0.68, y + h * 0.36], [x + w * 0.32, y + h * 0.36]], pal.inner);
    } else if (c.kind < 0.78) { // planta
      g.globalAlpha = L * 0.6; g.fillRect(x + w * 0.6, y + h * 0.78, w * 0.18, h * 0.22);
      g.beginPath(); g.arc(x + w * 0.69, y + h * 0.62, h * 0.2, 0, 7); g.fill();
    }
    g.restore();
  }
  g.fillStyle = pal.trim; g.globalAlpha = 0.55;
  g.fillRect(x + w / 2 - 0.6, y, 1.2, h); g.fillRect(x - 2, y + h + 1, w + 4, 2);
  g.globalAlpha = 1;
  if (b.style === 1) { // balcón
    const by = y + h + 1;
    g.fillStyle = pal.trim; g.fillRect(x - 5, by, w + 10, 2.4);
    g.strokeStyle = pal.trim; g.globalAlpha = 0.6; g.lineWidth = 0.8; g.beginPath();
    g.moveTo(x - 4, by - h * 0.36); g.lineTo(x + w + 4, by - h * 0.36);
    for (let q = x - 4; q <= x + w + 4.1; q += (w + 8) / 7) { g.moveTo(q, by); g.lineTo(q, by - h * 0.36); }
    g.stroke(); g.globalAlpha = 1;
  }
}

function paintStreet(g, r) {
  const road = bottom - ground, side = road * 0.4;
  g.fillStyle = fade(g, 0, ground, 0, ground + side, pal.walk); g.fillRect(0, ground, sw, side);
  g.strokeStyle = 'rgba(3,20,28,.14)'; g.lineWidth = 1; g.beginPath();
  for (let x = -20; x < sw + 40; x += fl * 0.9) { g.moveTo(x, ground); g.lineTo(x - 8, ground + side); }
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, ground + side - 3, sw, 1.5);
  g.fillStyle = 'rgba(3,20,28,.45)'; g.fillRect(0, ground + side - 1, sw, 4);
  g.fillStyle = fade(g, 0, ground + side + 3, 0, bottom, pal.road); g.fillRect(0, ground + side + 3, sw, sh - ground);
  // Reflejo de las luces en el asfalto
  const copy = layer();
  copy.setTransform(1, 0, 0, 1, 0, 0); copy.drawImage(g.canvas, 0, 0);
  g.save();
  g.beginPath(); g.rect(0, ground + side + 3, sw, road); g.clip();
  g.globalAlpha = 0.22; g.filter = 'blur(3px)';
  g.translate(0, ground + side); g.scale(1, -0.5);
  g.drawImage(copy.canvas, 0, -ground, sw, sh);
  g.restore();
  g.fillStyle = pal.mark;
  for (let x = 10; x < sw; x += fl * 2.4) g.fillRect(x, ground + side + (road - side) * 0.52, fl * 1.1, 2);
}

function paintFront(g, r) {
  const y = ground + (bottom - ground) * 0.33;
  for (let x = fl * 2.2, k = 0; x < sw; x += fl * (4.6 + r() * 2), k++) {
    if (blocks.some((b) => Math.abs(b.door - x) < fl * 0.7)) x += fl * 1.2;
    if (k % 2) { // árbol
      const h = fl * (1.35 + r() * 0.3);
      g.strokeStyle = pal.post; g.lineCap = 'round'; g.lineWidth = fl * 0.09;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 2, y - h * 0.5, x, y - h); g.moveTo(x, y - h * 0.6); g.lineTo(x + fl * 0.25, y - h * 0.95); g.stroke();
      for (let q = 0; q < 26; q++) {
        const a = r() * 7, d = Math.sqrt(r()) * fl * 0.52;
        g.beginPath(); g.arc(x + Math.cos(a) * d, y - h - fl * 0.12 + Math.sin(a) * d * 0.75, fl * (0.13 + r() * 0.1), 0, 7);
        g.fillStyle = pal.leaf[Math.sin(a) < 0 ? 1 : 0]; g.fill();
      }
    } else { // farol
      const h = fl * 2.3;
      const halo = g.createRadialGradient(x + fl * 0.4, y - h, 1, x + fl * 0.4, y - h, fl * 1.9);
      halo.addColorStop(0, pal.lamp); halo.addColorStop(1, pal.lamp.replace(/[\d.]+\)$/, '0)'));
      g.fillStyle = halo; g.fillRect(x - fl * 2, y - h - fl * 2, fl * 5, fl * 4);
      g.strokeStyle = pal.post; g.lineCap = 'round'; g.lineWidth = fl * 0.075;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h + 6); g.quadraticCurveTo(x, y - h - 4, x + fl * 0.38, y - h - 2); g.stroke();
      box(g, x + fl * 0.22, y - h - 3, fl * 0.38, fl * 0.12, 3, pal.post);
      box(g, x + fl * 0.27, y - h - 3 + fl * 0.1, fl * 0.28, fl * 0.06, 2, '#ffffff');
    }
  }
}

/* Una persona articulada. mode: 'panic' corre con los brazos en alto, 'walk' camina. */
function drawPerson(g, p) {
  const h = fl * 1.2 * p.size, run = p.mode === 'panic', ph = p.phase, dir = p.dir;
  const bob = Math.abs(Math.sin(ph)) * h * (run ? 0.07 : 0.025);
  const y = p.y, x = p.x, hipY = y - h * 0.47 - bob, lean = dir * h * (run ? 0.09 : 0.02);
  const neck = [x + lean, y - h * 0.79 - bob];
  g.globalAlpha = p.alpha * 0.3;
  g.beginPath(); g.ellipse(x, y + 1, h * 0.2, h * 0.045, 0, 0, 7); g.fillStyle = '#03141c'; g.fill();
  g.globalAlpha = p.alpha;
  g.lineCap = 'round'; g.lineJoin = 'round';
  const limb = (x0, y0, a, b, len, color, width) => {
    const x1 = x0 + Math.sin(a) * len, y1 = y0 + Math.cos(a) * len;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineTo(x1 + Math.sin(b) * len, y1 + Math.cos(b) * len);
    g.strokeStyle = color; g.lineWidth = width; g.stroke();
  };
  const leg = (s, color) => {
    const a = Math.sin(ph + s) * (run ? 0.95 : 0.45), bend = Math.max(0, Math.cos(ph + s)) * (run ? 1.35 : 0.55) + 0.05;
    limb(x, hipY, a * dir, (a - bend) * dir, h * 0.235, color, h * 0.095);
  };
  const arm = (s, color) => {
    if (run) { // arriba y agitándose
      const wave = Math.sin(ph * 1.4 + s * 1.7) * 0.32, out = s ? 0.55 : -0.55;
      limb(neck[0], neck[1] + h * 0.05, Math.PI + out + wave, Math.PI + out * 0.25 + wave * 1.6, h * 0.17, color, h * 0.07);
    } else {
      const a = Math.sin(ph + s + Math.PI) * 0.45;
      limb(neck[0], neck[1] + h * 0.04, a * dir, (a + 0.35) * dir, h * 0.165, color, h * 0.07);
    }
  };
  leg(Math.PI, p.dark); arm(Math.PI, p.dark2);
  leg(0, p.pants);
  g.beginPath(); g.moveTo(neck[0], neck[1] + h * 0.05); g.lineTo(x, hipY); g.strokeStyle = p.shirt; g.lineWidth = h * 0.17; g.stroke();
  arm(0, p.shirt);
  const hx = neck[0] + dir * h * 0.02, hy = neck[1] - h * 0.095;
  g.beginPath(); g.arc(hx, hy, h * 0.098, 0, 7); g.fillStyle = p.skin; g.fill();
  g.beginPath(); g.arc(hx - dir * h * 0.012, hy - h * 0.02, h * 0.104, Math.PI * (dir > 0 ? 0.95 : 1.15), Math.PI * (dir > 0 ? 1.85 : 2.05)); g.fillStyle = p.hair; g.fill();
  if (run) { g.beginPath(); g.ellipse(hx + dir * h * 0.05, hy + h * 0.035, h * 0.018, h * 0.03, 0, 0, 7); g.fillStyle = '#3b1410'; g.fill(); }
  g.globalAlpha = 1;
}
function person(x, dir) {
  const shirt = pickOf(SHIRT);
  return { x, dir, y: ground + (bottom - ground) * (0.14 + Math.random() * 0.2), size: 0.9 + Math.random() * 0.2, phase: Math.random() * 6, mode: 'walk', alpha: 1, shirt, dark2: '#33606e', pants: pickOf(['#0b2a35', '#2b3a5a', '#173f4d']), dark: '#071d26', skin: pickOf(SKIN), hair: pickOf(['#1d1614', '#4a2f22', '#0e1416', '#7c6a60']), wait: 0 };
}
const onScreen = (b) => b.door > fl && b.door < sw - fl;
// Salen de un edificio y se refugian en los vecinos que siguen con luz
function flee(b, n) {
  if (still.matches) return;
  const safe = blocks.filter((o) => o !== b && !o.out && onScreen(o)).sort((p, q) => Math.abs(p.door - b.door) - Math.abs(q.door - b.door));
  if (!safe.length) return;
  const rooms = b.cells.filter((c) => c.base && !c.fail).sort(() => Math.random() - 0.5);
  for (let k = 0; k < n; k++) {
    const p = person(b.door, 1);
    Object.assign(p, { home: b, to: safe[k % Math.min(4, safe.length)], mode: 'panic', act: 'inside', wait: 0.6 + k * 0.4, room: rooms[k], speed: 0.9 + Math.random() * 0.3 });
    if (p.room) p.room.hold = true;
    people.push(p);
  }
}
// Todo resuelto: vuelven caminando y se prende la ventana de cada uno
function comeBack(b) {
  let k = 0;
  people.filter((p) => p.home === b).forEach((p) => {
    p.mode = 'walk';
    if (p.act === 'inside') { if (p.room) p.room.hold = false; p.gone = true; return; }
    if (p.act === 'safe') { p.wait = 1 + k++ * 0.55; p.act = 'leaving'; if (p.guest) { p.guest.base = 0; p.guest.who = false; } } else p.act = 'back';
  });
}
function blackout(b, n) { b.out = clockT || 0.01; b.back = 0; flee(b, n); }
function restore(b) { if (!b.out) return; b.out = 0; b.back = clockT; comeBack(b); }

let alarmed = null, sick = null;
function sceneAlarm(on, key) { // la usa el laboratorio mientras dura un incidente
  if (on ? alarmed !== null : alarmed === null) return;
  if (on) {
    endDrill();
    alarmed = key || 0;
    const list = blocks.filter((b) => b.door > sw * 0.2 && b.door < sw * 0.85);
    sick = list[alarmed % list.length] || blocks[0];
    blackout(sick, 9);
    if (!still.matches) cars.push({ x: -fl * 4, v: fl * 7, stop: sick.door - fl * 1.4, van: true, home: sick });
  } else {
    alarmed = null;
    if (sick) restore(sick);
    cars.forEach((c) => { if (c.van) c.leave = clockT + 1.5; });
    sick = null;
  }
}
// En la portada, cada tanto hay un corte que se resuelve solo
let drill = null;
function endDrill() { if (drill) { restore(drill.b); drill = null; } }

function levelOf(c) {
  const b = c.b;
  if (c.fail) { const q = (clockT - c.fail) % (c.hard ? 2.2 : 1.5); return q < 0.55 ? 1 : q < 0.7 ? 0.2 : q < 0.85 ? 0.8 : q < 1.3 ? (c.hard ? 0.35 : 0.04) : 0.7; }
  if (b.out) { const q = clockT - b.out; return q < 1.3 && c.base ? (Math.sin(q * 31 + c.x) > q - 0.4 ? 1 : 0.08) : 0; }
  if (b.back && clockT - b.back < (b.floors - c.j) * 0.16) return 0;
  return c.hold ? 0 : c.base;
}
function live2(dt) {
  if (clockT > nextTwinkle) {
    nextTwinkle = clockT + 0.7 + Math.random();
    const c = pickOf(cells);
    if (c && !c.fail && !c.hold && !c.b.out) c.base = c.base ? 0 : 1;
  }
  cells.forEach((c) => {
    const goal = levelOf(c), quick = c.fail || c.b.out;
    const next = quick || still.matches ? goal : c.level + Math.max(-dt * 3, Math.min(dt * 3, goal - c.level));
    if (Math.abs(next - c.level) > 0.004) { c.level = next; paintCell(nearL, c); }
  });
  blocks.forEach((b) => { if (b.back && clockT - b.back > 4) b.back = 0; });
  if (still.matches) return;

  if (clockT > nextWalker) {
    nextWalker = clockT + 4 + Math.random() * 6;
    if (people.filter((p) => !p.home).length < (sw > 760 ? 5 : 2)) { const dir = Math.random() < 0.5 ? 1 : -1; people.push(person(dir > 0 ? -20 : sw + 20, dir)); }
  }
  people.forEach((p) => {
    if (p.wait > 0) { p.wait -= dt; if (p.wait > 0) return; }
    const v = fl * (p.mode === 'panic' ? 2.7 * p.speed : 1.25) * p.size;
    if (!p.home) { // alguien que pasaba
      p.x += p.dir * v * dt; p.phase += dt * 6.5;
      if (p.x < -40 || p.x > sw + 40) p.gone = true;
      return;
    }
    if (p.act === 'inside') { p.act = 'run'; p.x = p.home.door; p.home.open = clockT + 0.6; }
    if (p.act === 'leaving') { p.act = 'back'; p.x = p.to.door; p.to.open = clockT + 0.7; }
    if (p.act === 'safe') return;
    const goal = p.act === 'run' ? p.to.door : p.home.door;
    p.dir = goal > p.x ? 1 : -1;
    p.x += p.dir * Math.min(v * dt, Math.abs(goal - p.x));
    p.phase += dt * (p.mode === 'panic' ? 15 : 6.5);
    const near = Math.min(Math.abs(p.x - p.to.door), Math.abs(p.x - p.home.door));
    p.alpha = Math.min(1, near / (fl * 0.35));
    if (Math.abs(goal - p.x) < 1) {
      const door = p.act === 'run' ? p.to : p.home;
      door.open = clockT + 0.5;
      if (p.act === 'run') {
        p.act = 'safe';
        p.guest = p.to.cells.find((c) => !c.base && !c.fail && c.j > p.to.floors / 3);
        if (p.guest) { p.guest.base = 1; p.guest.who = true; }
      } else { if (p.room) { p.room.hold = false; p.room.base = 1; p.room.who = true; } p.gone = true; }
    }
  });
  people = people.filter((p) => !p.gone);

  if (clockT > nextCar) {
    nextCar = clockT + 5 + Math.random() * 8;
    cars.push({ x: -fl * 4, v: fl * (4 + Math.random() * 2), color: pickOf(['#dfe6e6', '#3f8294', '#16323d', '#a9a6d8']) });
  }
  cars.forEach((c) => {
    const van = cars.find((o) => o.van && o !== c && o.x > c.x && o.x - c.x < fl * 7);
    let goal = c.v;
    if (c.stop !== undefined && !(c.leave && clockT > c.leave)) goal = Math.min(c.v, Math.max(0, (c.stop - c.x) * 1.6));
    else if (van) goal = Math.min(goal, Math.max(0, (van.x - c.x - fl * 3.6) * 1.5));
    c.now = (c.now ?? c.v) + (goal - (c.now ?? c.v)) * Math.min(1, dt * 4);
    c.x += c.now * dt;
  });
  cars = cars.filter((c) => c.x < sw + fl * 4);

  if (isHome() && !game && alarmed === null && document.body.dataset.quiet === undefined) {
    if (!drill && clockT > nextDrill) {
      const list = blocks.filter((b) => onScreen(b) && b.door > sw * (sw > 760 ? 0.45 : 0.2) && b.door < sw * 0.9 && !people.some((p) => p.home === b));
      if (list.length) { drill = { b: pickOf(list), end: clockT + 11 }; blackout(drill.b, 8); }
      nextDrill = clockT + 34;
    } else if (drill && clockT > drill.end) endDrill();
  } else endDrill();
}

function drawCar(g, c) {
  const L = fl * (c.van ? 2.9 : 2.5), H = fl * (c.van ? 1.05 : 0.68), y = bottom - fl * 0.24, x = c.x, wh = fl * 0.19;
  if (pal === PAL.dark) {
    const beam = g.createLinearGradient(x + L, 0, x + L + fl * 4, 0);
    beam.addColorStop(0, 'rgba(235,246,248,.38)'); beam.addColorStop(1, 'rgba(235,246,248,0)');
    shape(g, [[x + L - 2, y - H * 0.42], [x + L + fl * 4, y - H * 0.75], [x + L + fl * 4, y + 6], [x + L - 2, y - H * 0.2]], beam);
  }
  g.fillStyle = 'rgba(3,20,28,.35)'; g.beginPath(); g.ellipse(x + L / 2, y + wh * 0.6, L * 0.52, wh * 0.4, 0, 0, 7); g.fill();
  if (c.van) {
    box(g, x, y - H, L * 0.98, H, [6, 14, 5, 5], '#eef1f0');
    box(g, x + L * 0.72, y - H * 0.86, L * 0.21, H * 0.4, [2, 10, 2, 2], '#1c4553');
    g.fillStyle = '#0b4a5b'; g.fillRect(x, y - H * 0.36, L * 0.97, H * 0.13);
    g.font = `700 ${fl * 0.24}px "Red Hat Display",sans-serif`; g.textAlign = 'left'; g.fillText(t('SOPORTE', 'SUPPORT'), x + fl * 0.2, y - H * 0.56);
    const on = Math.sin(clockT * 9) > 0;
    box(g, x + L * 0.5, y - H - 5, fl * 0.34, 5, 2, on ? '#ff7a5c' : '#7c2f20');
    if (on) glow(g, x + L * 0.5 + fl * 0.17, y - H - 3, fl * 1.4, 0.45);
  } else {
    box(g, x + L * 0.2, y - H, L * 0.52, H * 0.6, [12, 14, 0, 0], c.color);
    box(g, x + L * 0.25, y - H * 0.9, L * 0.19, H * 0.38, [7, 0, 0, 0], '#1c4553');
    box(g, x + L * 0.47, y - H * 0.9, L * 0.2, H * 0.38, [0, 9, 0, 0], '#1c4553');
    box(g, x, y - H * 0.55, L, H * 0.52, [9, 12, 5, 5], c.color);
  }
  g.fillStyle = '#ffffff'; g.fillRect(x + L - 4, y - H * 0.42, 4, H * 0.14);
  g.fillStyle = '#c4563d'; g.fillRect(x, y - H * 0.42, 3, H * 0.14);
  [0.2, 0.79].forEach((k) => { g.beginPath(); g.arc(x + L * k, y, wh, 0, 7); g.fillStyle = '#07161c'; g.fill(); g.beginPath(); g.arc(x + L * k, y, wh * 0.45, 0, 7); g.fillStyle = '#9db3ba'; g.fill(); });
}
function glow(g, x, y, r, a) {
  const f = g.createRadialGradient(x, y, 0, x, y, r);
  f.addColorStop(0, `rgba(${CORAL},${a})`); f.addColorStop(1, `rgba(${CORAL},0)`);
  g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2);
}
function drawCity() {
  if (!sw || !nearL) return;
  const g = ctx;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, scene.width, scene.height);
  g.drawImage(skyL.canvas, 0, 0);
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
  stars.forEach(([x, y, s, k]) => { g.globalAlpha = 0.35 + 0.35 * Math.sin(clockT * 1.3 + k); g.fillStyle = pal.star; g.fillRect(x, y, s, s); });
  g.globalAlpha = 1;
  if (isHome()) for (let k = 0; k < 4; k++) {
    const x = ((k * 0.31 * sw + clockT * (5 + k * 2)) % (sw + 500)) - 250, y = sh * (0.1 + ((k * 37) % 23) / 100);
    g.fillStyle = pal.cloud;
    [[0, 0, 110, 17], [55, -12, 70, 18], [-50, -7, 60, 13]].forEach(([a, b, c, d]) => { g.beginPath(); g.ellipse(x + a, y + b, c, d, 0, 0, 7); g.fill(); });
  }
  const shift = -mouse.sx * 26;
  g.drawImage(farL.canvas, -30 + shift, 0, sw + 60, sh);
  g.drawImage(nearL.canvas, 0, 0, sw, sh);
  blocks.forEach((b) => {
    if (b.mast) { const on = Math.sin(clockT * 2 + b.i) > 0.3; g.beginPath(); g.arc(b.mast[0], b.mast[1], 2.2, 0, 7); g.fillStyle = on ? '#ff7a5c' : '#5a2c22'; g.fill(); if (on) glow(g, b.mast[0], b.mast[1], 13, 0.5); }
    if (b.out) { // edificio con problemas: luz de emergencia
      const a = 0.5 + 0.5 * Math.sin((clockT - b.out) * 5), mx = b.x + b.w / 2;
      g.fillStyle = 'rgba(3,16,22,.38)'; g.fillRect(b.x, b.top, b.w, ground - b.top);
      g.fillStyle = `rgba(${CORAL},${0.05 + a * 0.13})`; g.fillRect(b.x, b.top, b.w, ground - b.top);
      glow(g, mx, b.top, fl * 3, 0.25 + a * 0.4);
      box(g, mx - fl * 0.2, b.top - fl * 0.26, fl * 0.4, fl * 0.26, [6, 6, 0, 0], a > 0.4 ? '#ff7a5c' : '#8c3a29');
    }
    if (b.open > clockT) {
      const [x, y, w, h] = b.doorBox;
      g.fillStyle = b.out ? `rgba(${CORAL},.85)` : '#f4f6f4'; g.fillRect(x, y, w, h);
      g.globalAlpha = 0.25; shape(g, [[x, ground], [x + w, ground], [x + w * 1.6, ground + fl * 0.7], [x - w * 0.6, ground + fl * 0.7]], '#ffffff'); g.globalAlpha = 1;
    }
  });
  cells.forEach((c) => {
    if (!c.fail && !c.found) return;
    if (c.hint || c.found) { g.strokeStyle = c.found ? '#ffffff' : '#ff7a5c'; g.lineWidth = 3; g.strokeRect(c.x - 6, c.y - 6, c.w + 12, c.h + 12); }
    if (c.found) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(c.x - 6, c.y - 6, c.w + 12, c.h + 12); }
  });
  people.filter((p) => p.act !== 'safe' && p.wait <= 0).sort((a, b) => a.y - b.y).forEach((p) => drawPerson(g, p));
  g.drawImage(frontL.canvas, 0, 0, sw, sh);
  cars.forEach((c) => drawCar(g, c));
}
function frame(time) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (time - lastFrame) / 1000);
  if (dt < 0.022) return;
  lastFrame = time;
  clockT += dt;
  if (!nearL) return;
  mouse.sx += (mouse.x - mouse.sx) * 0.06;
  live2(dt);
  drawCity();
}
addEventListener('pointermove', (e) => { mouse.x = e.clientX / innerWidth - 0.5; }, { passive: true });
new ResizeObserver(() => sizeScene()).observe(scene);

/* ---------- Tema ---------- */
const themeBtn = $('theme');
function showTheme() {
  const light = document.documentElement.dataset.theme === 'light';
  themeBtn.setAttribute('aria-label', light ? t('Pasar a la versión oscura', 'Switch to the dark version') : t('Pasar a la versión clara', 'Switch to the light version'));
  themeBtn.title = themeBtn.getAttribute('aria-label');
}
themeBtn.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  window.setTheme(next);
  try { localStorage.setItem('tema', next); } catch { /* se usa igual, sin recordarlo */ }
  showTheme();
  resetGame();
  drill = null;
  sizeScene(true);
  dispatchEvent(new Event('tema'));
});
themeBtn.hidden = false;
showTheme();

/* ---------- Zoom al tocar algo ---------- */
let touched = null;
document.addEventListener('pointerdown', (e) => {
  touched = { x: e.clientX, y: e.clientY };
  const a = e.target.closest('a,button,summary,.opts label');
  if (!a || a.disabled || still.matches) return;
  const k = Math.min(1.16, 1 + 26 / Math.max(a.offsetWidth, 60));
  a.animate([{ transform: 'scale(1)' }, { transform: `scale(${k})`, offset: 0.4 }, { transform: 'scale(.98)', offset: 0.75 }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' });
});

/* ---------- La guardia ---------- */
const ROUNDS = 5;
const btn = $('gameBtn');
const say = (s) => { $('gameText').textContent = s; };
const sec = (ms) => (ms / 1000).toLocaleString(EN ? 'en-US' : 'es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
let game = null;

function stopGame() {
  if (!game) return;
  clearTimeout(game.next);
  clearTimeout(game.hint);
  clearTimeout(game.run);
  cells.forEach((c) => { c.fail = 0; c.hint = false; });
  if (game.fled) comeBack(game.fled);
  game = null;
  document.body.classList.remove('playing');
}
function nextRound() {
  game.next = setTimeout(() => {
    const c = pickOf(cells.filter((c) => c.base && !c.b.out && !c.hold && c !== game.last && c.x > 6 && c.x + c.w < sw - 6));
    Object.assign(c, { fail: clockT, hard: game.times.length > 2 });
    game.target = game.last = c;
    game.start = performance.now();
    game.run = setTimeout(() => { game.fled = c.b; flee(c.b, 3); }, 3500); // los vecinos dan la pista
    game.hint = setTimeout(() => { c.hint = true; }, 12000);
  }, 900 + Math.random() * 1800);
}
btn.addEventListener('click', () => {
  if (game) {
    stopGame();
    btn.textContent = t('Empezar la guardia', 'Start the shift');
    say(t('Guardia cancelada.', 'Shift cancelled.'));
    return;
  }
  endDrill();
  game = { times: [], misses: 0, target: null };
  document.body.classList.add('playing');
  btn.textContent = t('Cancelar', 'Cancel');
  say(t('Atención. Tocá la ventana que titile. Son cinco.', 'Eyes open. Tap the window that flickers. There are five.'));
  if (scene.getBoundingClientRect().bottom > innerHeight + 40) scene.scrollIntoView({ block: 'end' });
  nextRound();
});
document.addEventListener('click', (e) => {
  if (!game || e.target.closest('a,button,.game,.toasts,.abi,dialog')) return;
  const box = scene.getBoundingClientRect();
  const x = e.clientX - box.left, y = e.clientY - box.top;
  const c = game.target, m2 = sw > 760 ? 7 : 11;
  if (!c || x < c.x - m2 || x > c.x + c.w + m2 || y < c.y - m2 || y > c.y + c.h + m2) {
    game.misses++;
    say(t('Falsa alarma. Esa está bien.', 'False alarm. That one is fine.'));
    return;
  }
  const ms = performance.now() - game.start;
  clearTimeout(game.hint);
  clearTimeout(game.run);
  game.times.push(ms);
  game.target = null;
  Object.assign(c, { fail: 0, hint: false, found: true });
  if (game.fled) { comeBack(game.fled); game.fled = null; }
  setTimeout(() => { c.found = false; }, 900);
  if (game.times.length < ROUNDS) {
    say(t(`Visto en ${sec(ms)} s. Van ${game.times.length} de ${ROUNDS}.`, `Spotted in ${sec(ms)} s. ${game.times.length} of ${ROUNDS}.`));
    nextRound();
    return;
  }
  const avg = sec(game.times.reduce((a, b) => a + b, 0) / ROUNDS);
  const m = game.misses;
  stopGame();
  btn.textContent = t('Otra guardia', 'Another shift');
  say(t(
    `Tu tiempo medio de detección fue de ${avg} s, con ${m} ${m === 1 ? 'falsa alarma' : 'falsas alarmas'}. En monitoreo esa métrica existe y se llama MTTD.`,
    `Your mean time to detect was ${avg} s, with ${m} false ${m === 1 ? 'alarm' : 'alarms'}. Monitoring teams track that number too: they call it MTTD.`
  ));
});

btn.hidden = false;
function resetGame() {
  if (!game) return;
  stopGame();
  btn.textContent = t('Empezar la guardia', 'Start the shift');
  say(t('Una de estas ventanas va a empezar a fallar. ¿Cuánto tardás en verla?', 'One of these windows is about to fail. How fast can you spot it?'));
}

/* ---------- Secciones ---------- */
const views = [...document.querySelectorAll('.view')];
const siteTitle = document.title;
const langHref = $('lang').getAttribute('href');
function show(id, moveFocus) {
  const view = views.find((v) => v.id === id);
  if (!view) return;
  views.forEach((v) => v.classList.toggle('on', v === view));
  document.querySelectorAll('.rail a').forEach((a) => {
    if (a.hash === '#' + id) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  document.body.dataset.view = id;
  const h2 = view.querySelector('h2');
  document.title = h2 ? `${h2.textContent} | Manuel Molina` : siteTitle;
  $('lang').setAttribute('href', langHref + (id === 'inicio' ? '' : '#' + id));
  if (id !== 'inicio') resetGame();
  if (touched) { // la sección se abre desde donde se tocó
    const main = $('contenido').getBoundingClientRect();
    view.style.transformOrigin = `${touched.x - main.left}px ${touched.y - Math.max(0, main.top)}px`;
    touched = null;
  }
  drill = null;
  nextDrill = clockT + 5;
  sizeScene();
  scrollTo(0, 0);
  if (moveFocus && h2) h2.focus({ preventScroll: true });
}
addEventListener('hashchange', () => show(location.hash.slice(1) || 'inicio', true));

/* ---------- Correo (se arma acá para que no lo junten los bots) ---------- */
const mail = $('mail');
if (mail) {
  mail.textContent = ['manuel.molina.ops', 'gmail.com'].join('@');
  mail.href = 'mailto:' + mail.textContent;
  mail.hidden = false;
}

/* ---------- Formulario ---------- */
const form = $('form');
const send = $('send');
const status = $('formStatus');
const required = ['fullname', 'email', 'message'].map($);
form.noValidate = true;
function check(input) {
  const ok = input.checkValidity() && input.value.trim().length >= (input.minLength > 0 ? input.minLength : 1);
  input.setAttribute('aria-invalid', !ok);
  $('e-' + input.id).hidden = ok;
  return ok;
}
required.forEach((i) => i.addEventListener('input', () => { if (i.getAttribute('aria-invalid') === 'true') check(i); }));
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  status.textContent = '';
  status.className = '';
  const bad = required.filter((i) => !check(i));
  if (bad.length) { bad[0].focus(); return; }
  send.disabled = true;
  send.textContent = t('Enviando...', 'Sending...');
  try {
    const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error();
    form.reset();
    status.textContent = t('Gracias, tu mensaje ya se envió. Te respondo a la brevedad.', 'Thanks, your message was sent. I’ll reply shortly.');
  } catch {
    status.className = 'bad';
    status.textContent = t('No se pudo enviar. Probá de nuevo o escribime por LinkedIn.', 'It couldn’t be sent. Try again or message me on LinkedIn.');
  } finally {
    send.disabled = false;
    send.textContent = t('Enviar mensaje', 'Send message');
  }
});

show(views.some((v) => '#' + v.id === location.hash) ? location.hash.slice(1) : 'inicio');
requestAnimationFrame(frame);
document.fonts.ready.then(() => { if (!game) sizeScene(true); });

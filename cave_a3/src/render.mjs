
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const ROOT = path.resolve(import.meta.dirname, "..");
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, "script.json"), "utf8"));
const W = cfg.width, H = cfg.height, FPS = cfg.fps;
const DUR = cfg.duration;
const OUT = path.join(ROOT, "out", "frames");
const TMP = path.join(ROOT, "out", "tmp");
const previewArg = process.argv.find(a => a.startsWith("--frames="));
if (!previewArg) fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

const INK = "#241a14";
const WALL = "#d7b285";
const WALL2 = "#c69a67";
const OCHRE = "#b06a2c";
const HIDE = "#a9713f";
const HIDE_D = "#8a5427";
const FIRE = "#f6a93b";
const FIRE_HOT = "#ffd27a";
const EMBER = "#ff8a2a";
const CHAR = "#3b2a1c";

// deterministic noise
function hash(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
function n1(seed) { return hash(seed) * 2 - 1; }
function pick(seed, min, max) { return min + hash(seed) * (max - min); }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function jpath(points, seed, amp = 2.2) {
  let d = "";
  points.forEach((p, i) => {
    const x = p[0] + n1(seed + i * 3.17) * amp;
    const y = p[1] + n1(seed + i * 7.31) * amp;
    d += (i === 0 ? "M" : "L") + x.toFixed(1) + " " + y.toFixed(1) + " ";
  });
  return d.trim();
}
function line(x1, y1, x2, y2, seed, amp = 2) {
  return '<path d="' + jpath([[x1, y1], [x2, y2]], seed, amp) + '" fill="none" stroke="' + INK + '" stroke-width="12" stroke-linecap="round"/>';
}
function limb(x1, y1, x2, y2, x3, y3, seed, width = 12) {
  return '<path d="' + jpath([[x1, y1], [x2, y2], [x3, y3]], seed, 1.6) + '" fill="none" stroke="' + INK + '" stroke-width="' + width + '" stroke-linecap="round" stroke-linejoin="round"/>';
}
function headPath(cx, cy, r, seed) {
  const pts = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const rr = r * (1 + n1(seed + i * 1.7) * 0.038);
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.98]);
  }
  return "M" + pts.map(p => p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" L") + " Z";
}

function fire(t, x, y, scale = 1, seed = 0) {
  const flick = 1 + Math.sin(t * 11 + seed) * 0.08 + Math.sin(t * 17.3 + seed * 2) * 0.05;
  const h = 150 * scale * flick;
  const w = 92 * scale;
  let out = '<g>';
  out += '<circle cx="' + x + '" cy="' + (y - 40 * scale) + '" r="' + 250 * scale + '" fill="url(#glow)"/>';
  const layers = [
    { c: "#c8481a", s: 1.0, o: 0.9 },
    { c: FIRE, s: 0.72, o: 0.95 },
    { c: FIRE_HOT, s: 0.42, o: 1 },
  ];
  layers.forEach((L, i) => {
    const hh = h * L.s * (1 + Math.sin(t * 13 + i * 2.1 + seed) * 0.06);
    const ww = w * L.s;
    const tip = x + Math.sin(t * 9 + i * 1.7 + seed) * 14 * scale;
    out += '<path d="M' + (x - ww) + ' ' + y +
      ' C' + (x - ww * 1.1) + ' ' + (y - hh * 0.42) + ' ' + (x - ww * 0.5) + ' ' + (y - hh * 0.55) + ' ' + tip + ' ' + (y - hh) +
      ' C' + (x + ww * 0.55) + ' ' + (y - hh * 0.6) + ' ' + (x + ww * 0.95) + ' ' + (y - hh * 0.34) + ' ' + (x + ww) + ' ' + y +
      ' Z" fill="' + L.c + '" opacity="' + L.o + '"/>';
  });
  // logs
  out += '<path d="' + jpath([[x - 90 * scale, y + 8], [x + 84 * scale, y + 22]], seed, 3) + '" stroke="' + INK + '" stroke-width="' + 16 * scale + '" stroke-linecap="round" fill="none"/>';
  out += '<path d="' + jpath([[x - 80 * scale, y + 26], [x + 76 * scale, y + 2]], seed + 5, 3) + '" stroke="' + INK + '" stroke-width="' + 14 * scale + '" stroke-linecap="round" fill="none"/>';
  out += '</g>';
  return out;
}

function handStencil(cx, cy, s, seed, rot = 0) {
  let g = '<g transform="translate(' + cx + ' ' + cy + ') rotate(' + rot + ') scale(' + s + ')" opacity="0.5">';
  // spray halo dots
  for (let i = 0; i < 46; i++) {
    const a = pick(seed + i * 2.1, 0, Math.PI * 2);
    const rr = pick(seed + i * 3.3, 95, 165);
    g += '<circle cx="' + (Math.cos(a) * rr).toFixed(1) + '" cy="' + (Math.sin(a) * rr).toFixed(1) + '" r="' + pick(seed + i, 1.2, 4.4).toFixed(1) + '" fill="' + OCHRE + '"/>';
  }
  g += '<ellipse cx="0" cy="26" rx="46" ry="52" fill="' + OCHRE + '"/>';
  for (let f = 0; f < 5; f++) {
    const ang = -1.95 + f * 0.42;
    const fx = Math.cos(ang) * 74, fy = Math.sin(ang) * 74 - 4;
    g += '<path d="M' + (Math.cos(ang) * 34) + ' ' + (Math.sin(ang) * 34 + 16) +
      ' L' + fx + ' ' + fy + '" stroke="' + OCHRE + '" stroke-width="' + (f === 0 ? 20 : 21) + '" stroke-linecap="round"/>';
  }
  g += '<path d="M-40 4 L-104 -18" stroke="' + OCHRE + '" stroke-width="24" stroke-linecap="round"/>';
  g += '<path d="M42 6 L104 -6" stroke="' + OCHRE + '" stroke-width="24" stroke-linecap="round"/>';
  g += '</g>';
  return g;
}

function caveBg(t, seed, opts = {}) {
  const warm = opts.warm ?? 0.5;
  let s = "";
  s += '<rect x="-500" y="-500" width="' + (W + 1000) + '" height="' + (H + 1000) + '" fill="' + WALL + '"/>';
  // broad mineral blotches
  for (let i = 0; i < 26; i++) {
    const x = pick(seed + i * 1.3, -300, W + 300);
    const y = pick(seed + i * 2.7, -260, H + 260);
    const rx = pick(seed + i * 4.1, 120, 420);
    const ry = pick(seed + i * 5.9, 70, 260);
    s += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="' + rx.toFixed(0) + '" ry="' + ry.toFixed(0) + '" fill="' + (i % 2 ? WALL2 : "#e2c093") + '" opacity="' + pick(seed + i, 0.06, 0.2).toFixed(2) + '"/>';
  }
  // strata
  for (let i = 0; i < 9; i++) {
    const y = pick(seed + i * 9.1, 80, 820);
    const pts = [];
    for (let x = -300; x <= W + 300; x += 180) pts.push([x, y + Math.sin(x * 0.004 + i) * 26 + n1(seed + i + x) * 10]);
    s += '<path d="' + jpath(pts, seed + i, 4) + '" fill="none" stroke="#8f653c" stroke-width="' + pick(seed + i, 1.6, 4).toFixed(1) + '" opacity="0.22"/>';
  }
  // speckles
  for (let i = 0; i < 210; i++) {
    const x = pick(seed + i * 1.11, -200, W + 200);
    const y = pick(seed + i * 2.23, -150, H + 150);
    s += '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + pick(seed + i, 0.8, 3.4).toFixed(1) + '" fill="#7a5432" opacity="' + pick(seed + i, 0.05, 0.22).toFixed(2) + '"/>';
  }
  // fire warm wash
  s += '<rect x="-300" y="-300" width="' + (W + 600) + '" height="' + (H + 600) + '" fill="url(#warmwash)" opacity="' + warm + '"/>';
  // ground
  const gp = [];
  for (let x = -300; x <= W + 300; x += 120) gp.push([x, 908 + n1(seed + x * 0.03) * 14]);
  s += '<path d="' + jpath(gp, seed, 4) + ' L' + (W + 300) + ' ' + (H + 300) + ' L-300 ' + (H + 300) + ' Z" fill="#a97c4c"/>';
  s += '<path d="' + jpath(gp, seed + 2, 4) + '" fill="none" stroke="' + INK + '" stroke-width="7" opacity="0.55"/>';
  return s;
}

function handStencils(seed) {
  return handStencil(250, 300, 1.0, seed) + handStencil(1010, 210, 0.78, seed + 10, -8) + handStencil(1660, 300, 0.9, seed + 20, 6);
}

function spear(x, baseY, topX, topY, seed) {
  let s = '';
  s += '<path d="' + jpath([[x, baseY], [topX, topY]], seed, 3) + '" stroke="' + INK + '" stroke-width="11" stroke-linecap="round" fill="none"/>';
  s += '<path d="M' + (topX - 18) + ' ' + (topY + 26) + ' L' + topX + ' ' + (topY - 34) + ' L' + (topX + 18) + ' ' + (topY + 26) + ' Z" fill="' + "#8d8f86" + '" stroke="' + INK + '" stroke-width="6" stroke-linejoin="round"/>';
  s += '<path d="M' + (topX - 14) + ' ' + (topY + 30) + ' q14 26 -6 44" stroke="' + HIDE_D + '" stroke-width="5" fill="none"/>';
  return s;
}

function drawUgg(opt) {
  const { x, y, s = 1, face = 1, seed = 1, armL = [18, 26], armR = [20, 24], legL = 6, legR = -8, lean = 0, mouth = "flat", eyes = "dot", brow = "flat", shrug = false, tongue = false, charcoal = "hand" } = opt;
  const R = 86;
  let g = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ') rotate(' + lean + ')">';
  const shY = R * 0.86, hipY = R * 2.55;
  const sx = 0;
  // legs
  const kneeL = [sx + Math.sin(legL * 0.017) * 70, hipY + 100];
  const footL = [kneeL[0] + legL * 2.4, hipY + 208];
  const kneeR = [sx + Math.sin(legR * 0.017) * 70, hipY + 100];
  const footR = [kneeR[0] + legR * 2.4, hipY + 208];
  g += limb(sx, hipY, kneeL[0], kneeL[1], footL[0], footL[1], seed + 1, 13);
  g += limb(sx, hipY, kneeR[0], kneeR[1], footR[0], footR[1], seed + 2, 13);
  g += '<ellipse cx="' + footL[0] + '" cy="' + (footL[1] + 8) + '" rx="26" ry="12" fill="' + INK + '"/>';
  g += '<ellipse cx="' + footR[0] + '" cy="' + (footR[1] + 8) + '" rx="26" ry="12" fill="' + INK + '"/>';
  // torso
  g += '<path d="' + jpath([[sx, shY], [sx + 4, hipY]], seed + 3, 2) + '" stroke="' + INK + '" stroke-width="14" stroke-linecap="round" fill="none"/>';
  // tunic
  const tunic = [[sx - 62, shY + 6], [sx + 66, shY + 4], [sx + 56, shY + 96], [sx + 16, hipY - 4], [sx - 18, hipY - 2], [sx - 62, shY + 92]];
  g += '<path d="' + jpath(tunic, seed + 4, 3) + '" fill="' + HIDE + '" stroke="' + INK + '" stroke-width="10" stroke-linejoin="round"/>';
  // strap + jagged hem
  g += '<path d="' + jpath([[-56, shY + 4], [-18, shY + 62], [26, shY + 10]], seed + 10, 2) + '" stroke="' + HIDE_D + '" stroke-width="13" fill="none" stroke-linecap="round"/>';
  g += '<path d="' + jpath([[56, shY + 96], [36, hipY - 6], [12, hipY + 2], [-10, hipY - 8], [-30, hipY + 4], [-50, hipY - 6]], seed + 11, 3) + '" stroke="' + INK + '" stroke-width="7" fill="none" stroke-linecap="round"/>';
  // spots
  [[-30, shY + 40], [22, shY + 58], [-6, shY + 86], [38, shY + 20], [-44, shY + 70]].forEach((sp, i) => {
    g += '<ellipse cx="' + sp[0] + '" cy="' + sp[1] + '" rx="' + (7 + i) + '" ry="' + (5 + i * 0.6) + '" fill="' + HIDE_D + '" opacity="0.85"/>';
  });
  // arms
  const sh = [0, shY - 6];
  const elbowL = [sh[0] - Math.sin(armL[0] * 0.017) * 88, sh[1] + Math.cos(armL[0] * 0.017) * 88];
  const handL = [elbowL[0] - Math.sin((armL[0] + armL[1]) * 0.017) * 82, elbowL[1] + Math.cos((armL[0] + armL[1]) * 0.017) * 82];
  const elbowR = [sh[0] + Math.sin(armR[0] * 0.017) * 88, sh[1] + Math.cos(armR[0] * 0.017) * 88];
  const handR = [elbowR[0] + Math.sin((armR[0] + armR[1]) * 0.017) * 82, elbowR[1] + Math.cos((armR[0] + armR[1]) * 0.017) * 82];
  g += limb(sh[0], sh[1], elbowL[0], elbowL[1], handL[0], handL[1], seed + 6, 12);
  g += limb(sh[0], sh[1], elbowR[0], elbowR[1], handR[0], handR[1], seed + 7, 12);
  g += '<circle cx="' + handL[0] + '" cy="' + handL[1] + '" r="13" fill="' + INK + '"/>';
  g += '<circle cx="' + handR[0] + '" cy="' + handR[1] + '" r="13" fill="' + INK + '"/>';
  // neck
  g += line(0, R * 0.72, 0, R * 1.02, seed + 8, 1);
  // head
  g += '<path d="' + headPath(0, 0, R, seed + 9) + '" fill="#fbf6ec" stroke="' + INK + '" stroke-width="11"/>';
  // chipped ear (left side)
  g += '<path d="M-' + (R - 6) + ' -18 q-26 8 -20 34 q6 18 24 16" fill="none" stroke="' + INK + '" stroke-width="9" stroke-linecap="round"/>';
  g += '<path d="M-' + (R - 2) + ' 6 l14 6 l-11 10" fill="none" stroke="' + INK + '" stroke-width="8" stroke-linecap="round"/>';
  // hair spikes
  g += '<path d="M-52 -' + (R - 8) + ' L-38 -' + (R + 44) + ' L-14 -' + (R - 4) + ' Z" fill="' + INK + '"/>';
  g += '<path d="M-12 -' + (R + 2) + ' L2 -' + (R + 58) + ' L24 -' + (R + 2) + ' Z" fill="' + INK + '"/>';
  g += '<path d="M34 -' + (R - 2) + ' L52 -' + (R + 42) + ' L64 -' + (R + 6) + ' Z" fill="' + INK + '"/>';
  // face
  const fx = face * 26;
  const eyeY = -14;
  if (eyes === "wide") {
    g += '<circle cx="' + (fx - 22) + '" cy="' + eyeY + '" r="12" fill="#fff" stroke="' + INK + '" stroke-width="5"/>';
    g += '<circle cx="' + (fx + 30) + '" cy="' + eyeY + '" r="12" fill="#fff" stroke="' + INK + '" stroke-width="5"/>';
    g += '<circle cx="' + (fx - 20) + '" cy="' + eyeY + '" r="4" fill="' + INK + '"/>';
    g += '<circle cx="' + (fx + 32) + '" cy="' + eyeY + '" r="4" fill="' + INK + '"/>';
  } else if (eyes === "shut") {
    g += '<path d="M' + (fx - 34) + ' ' + eyeY + ' q12 -12 24 0" stroke="' + INK + '" stroke-width="6" fill="none" stroke-linecap="round"/>';
    g += '<path d="M' + (fx + 18) + ' ' + eyeY + ' q12 -12 24 0" stroke="' + INK + '" stroke-width="6" fill="none" stroke-linecap="round"/>';
  } else {
    g += '<circle cx="' + (fx - 24) + '" cy="' + eyeY + '" r="6.5" fill="' + INK + '"/>';
    g += '<circle cx="' + (fx + 28) + '" cy="' + eyeY + '" r="6.5" fill="' + INK + '"/>';
  }
  if (brow === "up") {
    g += '<path d="M' + (fx - 40) + ' -38 q16 -12 32 -2" stroke="' + INK + '" stroke-width="8" fill="none" stroke-linecap="round"/>';
    g += '<path d="M' + (fx + 12) + ' -40 q16 -12 32 -2" stroke="' + INK + '" stroke-width="8" fill="none" stroke-linecap="round"/>';
  } else if (brow === "down") {
    g += '<path d="M' + (fx - 40) + ' -34 q16 2 32 12" stroke="' + INK + '" stroke-width="9" fill="none" stroke-linecap="round"/>';
    g += '<path d="M' + (fx + 12) + ' -22 q16 -10 32 -12" stroke="' + INK + '" stroke-width="9" fill="none" stroke-linecap="round"/>';
  } else {
    g += '<path d="M' + (fx - 42) + ' -34 q18 4 34 0" stroke="' + INK + '" stroke-width="9" fill="none" stroke-linecap="round"/>';
    g += '<path d="M' + (fx + 10) + ' -34 q18 4 34 0" stroke="' + INK + '" stroke-width="9" fill="none" stroke-linecap="round"/>';
  }
  // nose
  g += '<path d="M' + (fx + 2) + ' 6 q' + (face * 14) + ' 10 ' + (face * 2) + ' 16" stroke="' + INK + '" stroke-width="6" fill="none" stroke-linecap="round"/>';
  // mouth
  if (mouth === "o") g += '<ellipse cx="' + (fx + 2) + '" cy="44" rx="11" ry="14" fill="' + INK + '"/>';
  else if (mouth === "open") g += '<path d="M' + (fx - 18) + ' 40 q20 22 40 0 q-20 8 -40 0" fill="' + INK + '"/>';
  else if (mouth === "smile") g += '<path d="M' + (fx - 20) + ' 40 q20 16 40 0" stroke="' + INK + '" stroke-width="7" fill="none" stroke-linecap="round"/>';
  else g += '<path d="M' + (fx - 18) + ' 44 q18 4 36 0" stroke="' + INK + '" stroke-width="7" fill="none" stroke-linecap="round"/>';
  if (tongue) g += '<path d="M' + (fx - 6) + ' 46 q8 22 18 0" fill="#c4623f"/>';
  // stubble
  for (let i = 0; i < 9; i++) {
    g += '<circle cx="' + (fx - 26 + i * 7) + '" cy="' + (66 + (i % 3) * 6) + '" r="2.4" fill="' + INK + '" opacity="0.7"/>';
  }
  // charcoal
  if (charcoal === "hand") {
    g += '<path d="M' + handR[0] + ' ' + handR[1] + ' l14 -46" stroke="' + INK + '" stroke-width="10" stroke-linecap="round"/>';
  } else if (charcoal === "ear") {
    g += '<path d="M' + (R - 18) + ' -54 l40 -34" stroke="' + INK + '" stroke-width="9" stroke-linecap="round"/>';
  }
  if (shrug) {
    g += '<path d="M-52 116 q-22 -30 6 -36" stroke="' + INK + '" stroke-width="5" fill="none" opacity="0.35"/>';
    g += '<path d="M54 116 q22 -30 -6 -36" stroke="' + INK + '" stroke-width="5" fill="none" opacity="0.35"/>';
  }
  g += '</g>';
  return g;
}

function drawSeatedBack(opt) {
  const { x, y, s = 1, seed = 1, hair = "topknot", necklace = false, beard = false } = opt;
  const R = 72;
  let g = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">';
  g += '<path d="' + headPath(0, 0, R, seed) + '" fill="#fbf6ec" stroke="' + INK + '" stroke-width="10"/>';
  // back of head: no face. hair cap
  if (hair === "topknot") {
    g += '<path d="M-' + (R - 4) + ' -22 q6 -62 74 -60 q68 2 74 60 q-40 -34 -74 -34 q-34 0 -74 34 Z" fill="' + INK + '"/>';
    g += '<circle cx="0" cy="-' + (R + 18) + '" r="20" fill="' + INK + '"/>';
  } else {
    g += '<path d="M-' + (R - 2) + ' -18 q10 -54 72 -52 q62 2 72 52 q-36 -26 -72 -26 q-36 0 -72 26 Z" fill="#c9a06c"/>';
  }
  // body from behind: tapered hide wrap
  g += '<path d="' + jpath([[-84, 78], [-40, 96], [40, 96], [84, 78], [104, 232], [62, 286], [-62, 286], [-104, 232]], seed + 4, 3) + '" fill="' + HIDE + '" stroke="' + INK + '" stroke-width="10" stroke-linejoin="round"/>';
  g += '<path d="' + jpath([[-80, 120], [-96, 210], [-78, 280]], seed + 5, 2) + '" stroke="' + INK + '" stroke-width="10" fill="none" stroke-linecap="round"/>';
  g += '<path d="' + jpath([[80, 120], [96, 210], [78, 280]], seed + 6, 2) + '" stroke="' + INK + '" stroke-width="10" fill="none" stroke-linecap="round"/>';
  // crossed legs
  g += '<path d="' + jpath([[-96, 286], [-20, 330], [86, 318]], seed + 7, 3) + '" stroke="' + INK + '" stroke-width="15" fill="none" stroke-linecap="round"/>';
  g += '<path d="' + jpath([[96, 286], [18, 342], [-78, 330]], seed + 8, 3) + '" stroke="' + INK + '" stroke-width="15" fill="none" stroke-linecap="round"/>';
  if (necklace) {
    g += '<path d="M-46 96 q46 40 92 0" stroke="#efe6d2" stroke-width="9" fill="none" stroke-linecap="round"/>';
    for (let i = 0; i < 4; i++) g += '<ellipse cx="' + (-24 + i * 16) + '" cy="' + (112 + (i % 2) * 8) + '" rx="6" ry="9" fill="#efe6d2"/>';
  }
  if (beard) {
    g += '<path d="M-' + (R - 6) + ' 6 q-10 78 12 96 q10 -22 12 -34" fill="none" stroke="#e9dfcd" stroke-width="10" stroke-linecap="round"/>';
    g += '<path d="M' + (R - 6) + ' 6 q10 78 -12 96 q-10 -22 -12 -34" fill="none" stroke="#e9dfcd" stroke-width="10" stroke-linecap="round"/>';
  }
  g += '</g>';
  return g;
}

function wallFigure(opt) {
  const { x, y, s = 1, seed = 1, phase = 0, reveal = 1, dancing = false } = opt;
  const R = 58;
  const armA = dancing ? Math.sin(phase) * 0.9 : 0.25;
  let g = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')" opacity="0.93">';
  const stroke = ' stroke="' + CHAR + '" fill="none" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"';
  if (reveal > 0.05) g += '<path d="' + headPath(0, 0, R, seed) + '"' + stroke + '/>';
  if (reveal > 0.2) g += '<path d="' + jpath([[0, R], [0, R * 2.9]], seed + 1, 2) + '"' + stroke + '/>';
  if (reveal > 0.35) {
    const sh = R + 18;
    const eL = [-Math.sin(0.7 + armA * 0.5) * 74, sh + Math.cos(0.7 + armA * 0.5) * 62];
    const hL = [eL[0] - Math.sin(1.1 + armA) * 62, eL[1] + Math.cos(1.1 + armA) * 62];
    const eR = [Math.sin(0.7 - armA * 0.5) * 74, sh + Math.cos(0.7 - armA * 0.5) * 62];
    const hR = [eR[0] + Math.sin(1.1 - armA) * 62, eR[1] + Math.cos(1.1 - armA) * 62];
    g += '<path d="' + jpath([[0, sh], eL, hL], seed + 2, 3) + '"' + stroke + '/>';
    g += '<path d="' + jpath([[0, sh], eR, hR], seed + 3, 3) + '"' + stroke + '/>';
  }
  if (reveal > 0.5) {
    const kick = dancing ? Math.sin(phase * 1.4) * 60 : 0;
    g += '<path d="' + jpath([[0, R * 2.9], [-52 - kick, R * 3.9], [-70 - kick * 1.5, R * 4.8]], seed + 4, 3) + '"' + stroke + '/>';
    g += '<path d="' + jpath([[0, R * 2.9], [54 + kick, R * 3.9], [74 + kick * 1.5, R * 4.8]], seed + 5, 3) + '"' + stroke + '/>';
  }
  if (reveal > 0.75) {
    g += '<circle cx="-18" cy="-8" r="5" fill="' + CHAR + '"/>';
    g += '<circle cx="20" cy="-8" r="5" fill="' + CHAR + '"/>';
    g += '<path d="M-18 24 q18 ' + (dancing ? 22 : 6) + ' 36 0" stroke="' + CHAR + '" stroke-width="6" fill="none" stroke-linecap="round"/>';
  }
  g += '</g>';
  return g;
}

function embers(t, seed, count = 20, xBase = 1700, yBase = 890, spread = 320) {
  let s = "";
  for (let i = 0; i < count; i++) {
    const life = 2.6;
    const sp = 0.55 + hash(seed + i) * 0.8;
    const yy = yBase - ((t * sp * 120 + hash(seed + i * 3) * 700) % 720);
    const xx = xBase + Math.sin(t * 0.9 + i) * 40 + n1(seed + i * 5) * spread * 0.4 + (hash(seed + i * 7) - 0.5) * spread;
    const a = clamp((yy - 120) / 700, 0, 1) * 0.85;
    s += '<circle cx="' + xx.toFixed(1) + '" cy="' + yy.toFixed(1) + '" r="' + (1.5 + hash(seed + i * 11) * 3.2).toFixed(1) + '" fill="' + EMBER + '" opacity="' + a.toFixed(2) + '"/>';
  }
  return s;
}

function captionPlates() { return ""; }

function camera(scale, cx, cy, ox = 0, oy = 0) {
  return 'translate(' + (W / 2 + ox) + ' ' + (H / 2 + oy) + ') scale(' + scale + ') translate(' + (-cx) + ' ' + (-cy) + ')';
}

function scene1(t) {
  const p = (t - 0) / 3.3;
  const camS = 1.07 + p * 0.02;
  let s = "";
  s += caveBg(t, 11, { warm: 0.16 });
  s += handStencils(21);
  // wall drawing, stroke by stroke
  const rv = clamp((t - 0.45) / 2.3, 0, 1);
  s += wallFigure({ x: 1290, y: 430, s: 1.28, seed: 31, reveal: rv });
  // uneven wall shadow behind drawing
  s += '<ellipse cx="1300" cy="560" rx="360" ry="300" fill="#a87a49" opacity="0.18"/>';
  // spears left
  s += spear(215, 930, 268, 350, 41);
  s += spear(292, 940, 338, 405, 42);
  // fire
  s += fire(t, 1720, 905, 0.95, 1.7);
  s += embers(t, 51, 10, 1720, 880, 220);
  // ugg
  const lean = -2 + Math.sin(t * 1.6) * 1.2;
  const drawArm = [66 + Math.sin(t * 5.2) * 6, 34 + Math.sin(t * 5.2 + 0.8) * 5];
  const upArm = [13, 20];
  s += drawUgg({ x: 660, y: 500, s: 1.0, face: 1, seed: 5, armR: p < 0.9 ? drawArm : upArm, armL: [12, 14], mouth: "flat", brow: "down", tongue: p > 0.2 && p < 0.9, lean, charcoal: "hand" });
  // charcoal dust specks near hand
  for (let i = 0; i < 7; i++) {
    const a = hash(i + Math.floor(t * 20)) * Math.PI * 2;
    s += '<circle cx="' + (660 + 150 + Math.cos(a) * 40) + '" cy="' + (500 + 90 + Math.sin(a) * 40) + '" r="2.4" fill="' + INK + '" opacity="0.5"/>';
  }
  return '<g transform="' + camera(camS, 980, 540, -6 + p * 10, 0) + '">' + s + '</g>';
}

function scene2(t) {
  const local = t - 3.3;
  const flare = clamp((local - 0.05) / 0.35, 0, 1);
  const warm = 0.18 + flare * 0.5 + Math.sin(local * 8) * 0.035;
  let s = "";
  s += caveBg(t, 71, { warm: Math.min(0.72, warm) });
  s += handStencils(81);
  // big wall figure dancing
  const phase = local * 5.2;
  s += '<ellipse cx="1215" cy="600" rx="430" ry="360" fill="#8f5f33" opacity="0.16"/>';
  s += wallFigure({ x: 1215, y: 360, s: 1.9, seed: 91, phase, reveal: 1, dancing: true });
  // ugg foreground head, back to camera
  s += '<g transform="translate(360 930) scale(1.5)">';
  s += '<path d="' + headPath(0, 0, 96, 101) + '" fill="#fbf6ec" stroke="' + INK + '" stroke-width="10"/>';
  s += '<path d="M-96 -18 q4 -80 96 -78 q92 2 96 78 q-48 -40 -96 -40 q-48 0 -96 40 Z" fill="' + INK + '"/>';
  s += '<path d="M-56 -104 L-42 -150 L-18 -98 Z" fill="' + INK + '"/>';
  s += '<path d="M-4 -108 L12 -166 L36 -102 Z" fill="' + INK + '"/>';
  s += '<path d="M46 -100 L66 -148 L80 -94 Z" fill="' + INK + '"/>';
  s += '<path d="M-96 40 q-30 90 10 160 l170 0 q40 -70 10 -160" fill="' + HIDE + '" stroke="' + INK + '" stroke-width="9"/>';
  s += '</g>';
  // fire glow off right edge
  s += fire(t, 1880, 980, 0.8, 2.4);
  s += embers(t, 111, 26, 1740, 930, 360);
  // flare flash at the cut
  const flash = clamp(1 - local / 0.38, 0, 1);
  if (flash > 0) s += '<rect x="-300" y="-300" width="' + (W + 600) + '" height="' + (H + 600) + '" fill="#ffcf8a" opacity="' + (flash * 0.32).toFixed(3) + '"/>';
  return '<g transform="' + camera(1.18, 1150, 570, 0, -4) + '">' + s + '</g>';
}

function scene3(t) {
  const local = t - 6.6;
  let s = "";
  s += caveBg(t, 131, { warm: 0.34 });
  s += handStencils(141);
  // wall figure dancing, seen over heads
  s += '<ellipse cx="1120" cy="560" rx="420" ry="330" fill="#8f5f33" opacity="0.16"/>';
  s += wallFigure({ x: 1120, y: 380, s: 1.35, seed: 151, phase: t * 6.1, reveal: 1, dancing: true });
  // spears unused
  s += spear(210, 945, 258, 360, 161);
  s += spear(286, 950, 330, 412, 162);
  // tribe seated facing wall (backs)
  s += drawSeatedBack({ x: 560, y: 610, s: 0.95, seed: 171, hair: "topknot", necklace: true });
  s += drawSeatedBack({ x: 840, y: 650, s: 0.9, seed: 181, hair: "bald", beard: false });
  // ugg standing right, shrug
  const sh = Math.sin(t * 2.2) * 2;
  s += drawUgg({ x: 1510, y: 512, s: 0.94, face: -1, seed: 191, armL: [86 + sh, 34], armR: [86 - sh, 34], legL: 7, legR: -7, mouth: "flat", brow: "up", shrug: true, charcoal: "ear" });
  // dropped charcoal at his feet
  s += '<path d="M1462 968 l44 -10" stroke="' + INK + '" stroke-width="10" stroke-linecap="round"/>';
  // fire
  s += fire(t, 1760, 910, 0.9, 3.2);
  s += embers(t, 201, 16, 1760, 880, 260);
  return '<g transform="' + camera(1.02, 980, 560, 0, 0) + '">' + s + '</g>';
}

const defs = [
  '<defs>',
  '<radialGradient id="glow" cx="50%" cy="50%" r="50%">',
  '<stop offset="0%" stop-color="#ffb347" stop-opacity="0.55"/>',
  '<stop offset="55%" stop-color="#ff8a2a" stop-opacity="0.16"/>',
  '<stop offset="100%" stop-color="#ff8a2a" stop-opacity="0"/>',
  '</radialGradient>',
  '<radialGradient id="warmwash" cx="82%" cy="78%" r="80%">',
  '<stop offset="0%" stop-color="#ff9b3d" stop-opacity="0.5"/>',
  '<stop offset="60%" stop-color="#d9772f" stop-opacity="0.08"/>',
  '<stop offset="100%" stop-color="#7a4a22" stop-opacity="0"/>',
  '</radialGradient>',
  '</defs>'
].join("");

const total = Math.round(DUR * FPS);
const argFrames = (process.argv.find(a => a.startsWith("--frames=")) || "").replace("--frames=", "");
const only = argFrames ? argFrames.split(",").map(x => parseInt(x, 10) - 1) : null;
const list = only || Array.from({ length: total }, (_, i) => i);
for (const f of list) {
  const t = f / FPS;
  const scene = t < 3.3 ? scene1 : t < 6.6 ? scene2 : scene3;
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' +
    defs + scene(t) + '</svg>';
  const svgPath = path.join(TMP, "frame.svg");
  const outPath = path.join(OUT, "f_" + String(f + 1).padStart(5, "0") + ".png");
  fs.writeFileSync(svgPath, svg);
  const r = spawnSync("rsvg-convert", ["-w", String(W), "-h", String(H), "-o", outPath, svgPath], { encoding: "utf8" });
  if (r.status !== 0) {
    console.error(r.stderr);
    process.exit(1);
  }
  if (f % 30 === 0) console.log("frame " + (f + 1) + "/" + total);
}
console.log("frames done: " + total);

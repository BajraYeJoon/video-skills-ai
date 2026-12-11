import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "./kit/iso-kit.mjs";
import * as G from "./kit/lathe.mjs";
import { kitScript } from "./scripts/inline-kit.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--light") ? "light" : "dark";
const WIDTH = 660, HEIGHT = 460;

const PLATE = { x: -185, y: -92, w: 380, d: 184, r: 10 };
const PLATE_H = 12, FOOT_H = 5;
// housing chamber (front open for cutaway)
const HX0 = -82, HX1 = 104;            // housing x span
const HY0 = -34, HY1 = 36;             // housing y span (front -34, back 36)
const HZ0 = 16, HZ1 = 122;             // housing z span
const PLUG_Z = 52, PLUG_R = 26, SHEAR_Z = PLUG_Z + PLUG_R; // 78
const PIN_XS = [-52, -26, 0, 26, 52];
const PIN_KH = [30, 18, 36, 24, 44];   // lower (key) pin heights
const LIFT = PIN_KH.map((h) => Math.max(0, SHEAR_Z - (38 + h)) + (40 - 38)); // lift to align break at shear
const PIN_R = 4.6, DRIVER_H = 24;
const KEY_START_X = 170, KEY_IN_X = -70;

const P = k.fitProjection(
  [...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0), [HX1 + 70, 0, 130], [HX0 - 20, 0, HZ1 + 6]],
  WIDTH, HEIGHT, { pad: 34, azimuth: 42 },
);
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const byDepth = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));

function basePlate() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(PLATE, 22))) {
    out.push(S(k.cylinder(x, y, 7, -PLATE_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5.4, -PLATE_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 8, 1.6), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }));
  const screws = k.corners(PLATE, 10);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
  // tick strip along front edge
  const strip = { x: PLATE.x + 18, y: PLATE.y + PLATE.d - 16, w: 330, d: 7, r: 1 };
  out.push(S(k.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  const ticks = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 4.5, 18, strip.y + 0.8, 0.6, [2, 3.6], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  // engraved label plate (three rule lines) front-left on base top
  const lab = { x: PLATE.x + 16, y: PLATE.y + 22, w: 84, d: 30, r: 2 };
  out.push(S(k.slabOf(lab, 0, 1.2, P, 2, 0.4), { tone: "hi", crease: "lo" }));
  for (let i = 0; i < 3; i++) {
    out.push(L(k.lineOnTop([lab.x + 8, lab.y + 8 + i * 8], [lab.x + lab.w - 10 - i * 14, lab.y + 8 + i * 8], 1.3, P), { tone: "lo" }));
  }
  return out.join("");
}

function housing() {
  const out = [];
  const W = HX1 - HX0;
  // back wall (behind chamber)
  out.push(S(k.slabOf({ x: HX0, y: 20, w: W, d: HY1 - 20, r: 2 }, HZ0, HZ1 - HZ0, P, 3, 0.8), { tone: "mid" }));
  // bottom saddle with bore shadow
  out.push(S(k.slabOf({ x: HX0, y: HY0, w: W, d: HY1 - HY0, r: 2 }, HZ0, 34 - HZ0, P, 3, 0.8), { tone: "mid" }));
  // top bridge (pin chamber roof) with cap towers per pin
  out.push(S(k.slabOf({ x: HX0, y: HY0, w: W, d: HY1 - HY0, r: 2 }, 104, HZ1 - 104, P, 3, 0.8), { tone: "hi", crease: "lo" }));
  // side walls
  out.push(S(k.slabOf({ x: HX0, y: HY0, w: 18, d: HY1 - HY0, r: 2 }, HZ0, HZ1 - HZ0, P, 3, 0.8), { tone: "mid" }));
  out.push(S(k.slabOf({ x: HX1 - 18, y: HY0, w: 18, d: HY1 - HY0, r: 2 }, HZ0, HZ1 - HZ0, P, 3, 0.8), { tone: "mid" }));
  // front bottom lip (below plug line)
  out.push(S(k.slabOf({ x: HX0, y: HY0, w: W, d: 10, r: 1 }, HZ0, 30 - HZ0, P, 2, 0.5), { tone: "lo" }));
  // cap towers over each pin (spring housings)
  for (const x of PIN_XS) {
    out.push(S(k.cylinder(x, 4, 9, HZ1 - 4, 6, P, 20), { tone: "lo" }));
  }
  // housing screws front corners (dots on side walls front face)
  const sc = [[HX0 + 9, HY0], [HX1 - 9, HY0]];
  out.push(L(sc.map(([x, y]) => k.ring(x, y, 2.4, HZ1 - 12, P, 14)).join(""), { tone: "lo" }));
  out.push(D(sc.map(([x, y]) => at([x, y, HZ1 - 12])), { size: 0.5 }));
  return out.join("");
}

function plugAndLowerPins() {
  const out = [];
  const F = G.frameAlong([-66, 4, PLUG_Z], [1, 0, 0]);
  const profile = [[0, 12], [3, 23], [9, PLUG_R - 1], [168, PLUG_R - 1], [174, 22], [178, 12]];
  out.push(S(G.lathe(profile, F, P, { steps: 36 }), { tone: "hi", crease: "lo" }));
  // face disc moved to faceturn group (marker rotation sells the turn)
  // lower (key) pins inside plug group — rotate with plug
  PIN_XS.forEach((x, i) => {
    out.push(S(k.cylinder(x, 4, PIN_R, 38, PIN_KH[i], P, 16), { tone: "hi", crease: "lo" }));
  });
  // keyway slot dark inset on plug front lower edge
  out.push(S(k.slabOf({ x: -68, y: -20, w: 180, d: 8, r: 1 }, PLUG_Z - 16, 10, P, 2, 0.3), { tone: "lo", crease: "none" }));
  return out.join("");
}

function faceTurn() {
  const out = [];
  const faceF = G.frameAlong([100, 4, PLUG_Z], [1, 0, 0]);
  out.push(S(G.lathe([[0, 18], [3, 31], [9, 31], [11, 18]], faceF, P, { steps: 36 }), { tone: "mid", crease: "lo" }));
  out.push(S(k.cylinder(112, 4 + PLUG_R - 7, 3.4, PLUG_Z - 1.8, 3.6, P, 14), { tone: "lit" }));
  out.push(L(k.segment([112, 4 + 12, PLUG_Z], [112, 4 + PLUG_R - 12, PLUG_Z], P), { tone: "lo" }));
  return out.join("");
}

function driverStacks() {
  const out = [];
  PIN_XS.forEach((x, i) => {
    const z0 = 38 + PIN_KH[i];
    out.push(`<g data-part="stack${i}">`);
    out.push(S(k.cylinder(x, 4, PIN_R, z0, DRIVER_H, P, 16), { tone: "lo", crease: "lo" }));
    out.push(L(k.coil(z0 + DRIVER_H, 112, [x, 4], 5.2, 4.5, "z", P), { tone: "mid" }));
    out.push(`</g>`);
  });
  return out.join("");
}

function boltGroup() {
  const out = [];
  out.push(S(k.slabOf({ x: HX1, y: -13, w: 46, d: 26, r: 2 }, 40, 26, P, 5, 0.8), { tone: "hi", crease: "lo" }));
  out.push(L(k.ring(HX1 + 38, 0, 5, 66, P, 18), { tone: "lo" }));
  return out.join("");
}

function keyGroup() {
  const out = [];
  // blade: vertical plate along X, teeth on top edge matching lifts
  out.push(S(k.slabOf({ x: 0, y: -2, w: 230, d: 4, r: 1 }, PLUG_Z - 13, 24, P, 2, 0.4), { tone: "hi", crease: "lo" }));
  PIN_XS.forEach((x, i) => {
    const tx = 18 + i * 26;
    const th = 4 + LIFT[i] * 1.5;
    out.push(S(k.slabOf({ x: tx - 6, y: -2, w: 12, d: 4, r: 0.8 }, PLUG_Z + 11, th, P, 1.5, 0.4), { tone: "hi", crease: "lo" }));
  });
  // bow (handle disc) at right end
  out.push(S(k.cylinder(248, 0, 21, PLUG_Z - 20, 5, P, 28), { tone: "mid", crease: "lo" }));
  out.push(S(k.cylinder(248, 0, 9, PLUG_Z - 21, 7, P, 20), { tone: "lo", crease: "none" }));
  return out.join("");
}

const FACE_C = at([111, 4, PLUG_Z]);
const svg = k.figureSvg({
  width: WIDTH, height: HEIGHT,
  label: "A pin tumbler lock cutaway on a bench plate. Five pin stacks sit over a plug; the right key lifts every stack so the breaks align at the shear line, the plug turns, and the bolt retracts.",
  body: [
    basePlate(),
    `<g data-part="bolt">${boltGroup()}</g>`,
    housing(),
    // shear line (front of chamber)
    `<path data-part="shear" class="iso-line" data-tone="lit" data-free="start" d="${k.segment([HX0 + 6, -26, SHEAR_Z], [HX1 - 6, -26, SHEAR_Z], P)}" style="stroke-width:1.6;opacity:0.25"/>`,
    `<g data-part="plugturn">${plugAndLowerPins()}</g>`,
    `<g data-part="faceturn">${faceTurn()}</g>`,
    driverStacks(),
    `<g data-part="keyturn"><g data-part="key">${keyGroup()}</g></g>`,
  ],
});

const live = `
const P = ${JSON.stringify(P)};
const FACE_C = ${JSON.stringify(FACE_C)};
const PIN_XS = ${JSON.stringify(PIN_XS)};
const LIFT = ${JSON.stringify(LIFT)};
const KEY_START_X = ${KEY_START_X}, KEY_IN_X = ${KEY_IN_X};
const stage = document.querySelector(".iso-stage");
const svg = stage.querySelector("svg");
const q = (n) => svg.querySelector('[data-part="' + n + '"]');
const keyEl = q("key"), keyTurn = q("keyturn"), plugTurn = q("plugturn"), faceTurnEl = q("faceturn"), boltEl = q("bolt"), shearEl = q("shear");
const stacks = PIN_XS.map((_, i) => q("stack" + i));
const readout = document.querySelector("[data-readout]");
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (v) => { v = clamp01(v); return v * v * (3 - 2 * v); };
const lerp = (a, b, t) => a + (b - a) * t;
let lastText = "";
function pose(t) {
  const T = 26;
  const tt = ((t % T) + T) % T;
  // key travel: in 3-9s, hold, out 19-25s
  let ins = 0;
  if (tt < 3) ins = 0; else if (tt < 9) ins = ease((tt - 3) / 6); else if (tt < 19) ins = 1; else ins = 1 - ease((tt - 19) / 6);
  keyEl.setAttribute("transform", translateAlong(P, [lerp(KEY_START_X, KEY_IN_X, ins), 0, 0]));
  // pin lifts: sequential as teeth arrive
  stacks.forEach((el, i) => {
    const local = clamp01(ins * 1.7 - i * 0.14);
    const lift = LIFT[i] * local;
    el.setAttribute("transform", translateAlong(P, [0, 0, lift]));
  });
  // plug + key turn 12-15s, hold, reverse 17-20s
  let turn = 0;
  if (tt >= 12 && tt < 15) turn = ease((tt - 12) / 3);
  else if (tt >= 15 && tt < 17) turn = 1;
  else if (tt >= 17 && tt < 20) turn = 1 - ease((tt - 17) / 3);
  const deg = turn * 58;
  faceTurnEl.setAttribute("transform", "rotate(" + deg + " " + FACE_C[0].toFixed(1) + " " + FACE_C[1].toFixed(1) + ")");
  const retract = turn * 34;
  boltEl.setAttribute("transform", translateAlong(P, [-retract, 0, 0]));
  shearEl.style.opacity = ins > 0.97 ? String(0.35 + 0.65 * turn) : "0.25";
  const text = tt < 3 ? "locked \\u00b7 pins block the plug" : tt < 9 ? "key in \\u00b7 pins lifting" : tt < 12 ? "shear line clear" : tt < 19 ? "unlocked \\u00b7 bolt retracted" : "locking again";
  if (text !== lastText) { readout.textContent = text; lastText = text; }
}
window.poseLock = pose;
const params = new URLSearchParams(location.search);
if (params.has("t")) { pose(parseFloat(params.get("t"))); }
else {
  let visible = false, raf = 0, last = 0, clock = 0;
  const tick = (now) => {
    const dt = last ? Math.min((now - last) / 1000, 1/30) : 1/60; last = now; clock += dt;
    pose(clock);
    raf = visible ? requestAnimationFrame(tick) : 0;
  };
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; if (visible && !raf) { last = 0; raf = requestAnimationFrame(tick); } if (!visible && raf) { cancelAnimationFrame(raf); raf = 0; } }, { rootMargin: "120px 0px" }).observe(stage);
}
`;

const body = k.plateHtml({
  fig: "Fig 1",
  title: "Pin tumbler lock",
  hint: "Cutaway · key lifts five pins to the shear line",
  readout: "locked · pins block the plug",
  keys: [
    { mark: "lit", label: "Shear line: where every pin break must align" },
    { mark: "hi", label: "Plug and key: they turn together once clear" },
  ],
  caption: "A pin tumbler lock with its front removed. Five pin stacks block the plug until the right key lifts each one so every break sits exactly on the shear line — then the plug turns and the bolt retracts.",
  body: `<div class="iso-stage" tabindex="0" aria-label="Pin tumbler lock cutaway animation">${svg}</div>`,
});

writeFileSync(join(HERE, theme === "light" ? "lock-light.html" : "lock.html"), k.pageHtml({ title: "Pin tumbler lock", theme, body, script: kitScript() + live }));
console.log("wrote lock figure", theme);
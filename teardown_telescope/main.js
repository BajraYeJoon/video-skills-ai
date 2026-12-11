import * as THREE from 'three';
import { runSim } from 'teardown-kit/runtime.js';
import { createStage } from 'teardown-kit/stage3d.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const DUR = 38;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (v) => { v = clamp01(v); return v * v * (3 - 2 * v); };
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => ease((t - a) / (b - a));

runSim(
  { duration: DUR, fps: 30, theme: 'dark', accent: '#ffb347', hud: { enabled: false }, director: { enabled: false } },
  async ({ cfg, canvas, capture }) => {
    const stage = createStage(canvas, { viewport: () => ({ top: 0, bottom: 0 }) }, {
      bg: '#0d1626', fov: 40, bloom: { strength: 0.55, radius: 0.55, threshold: 0.7 }, capture, exposure: 1.1,
    });
    const { scene, camera } = stage;
    const pmrem = new THREE.PMREMGenerator(stage.renderer ?? canvas.getContext('webgl2'));
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    scene.add(new THREE.HemisphereLight(0x8fb4e8, 0x1c2b1a, 0.55));
    const moon = new THREE.DirectionalLight(0xdfeaff, 1.6);
    moon.position.set(-5, 8, 6); moon.castShadow = true;
    moon.shadow.mapSize.set(2048, 2048);
    moon.shadow.camera.left = -5; moon.shadow.camera.right = 5; moon.shadow.camera.top = 5; moon.shadow.camera.bottom = -5;
    scene.add(moon);
    const warm = new THREE.PointLight(0xffb347, 12, 20, 1.6); warm.position.set(3.5, 2.2, 3.5); scene.add(warm);

    const M = {
      tube: new THREE.MeshStandardMaterial({ color: 0x2e4a73, roughness: 0.45, metalness: 0.55, envMapIntensity: 0.5, side: THREE.DoubleSide }),
      tubeIn: new THREE.MeshStandardMaterial({ color: 0x141c28, roughness: 0.9, metalness: 0.2, side: THREE.DoubleSide }),
      brass: new THREE.MeshStandardMaterial({ color: 0xc9973f, roughness: 0.38, metalness: 0.8, envMapIntensity: 0.55 }),
      steel: new THREE.MeshStandardMaterial({ color: 0xb9c2cc, roughness: 0.45, metalness: 0.85, envMapIntensity: 0.5 }),
      mirror: new THREE.MeshStandardMaterial({ color: 0xdfe9f5, roughness: 0.08, metalness: 1.0, envMapIntensity: 1.2 }),
      darkMetal: new THREE.MeshStandardMaterial({ color: 0x333a44, roughness: 0.55, metalness: 0.7, envMapIntensity: 0.45 }),
      ground: new THREE.MeshStandardMaterial({ color: 0x24382a, roughness: 1 }),
      wood: new THREE.MeshStandardMaterial({ color: 0x7d5638, roughness: 0.9 }),
    };
    const add = (geo, mat, x, y, z, parent = scene) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
      m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
    };

    // ground disc + stars
    const ground = add(new THREE.CylinderGeometry(9, 9.4, 0.25, 40), M.ground, 0, -0.12, 0);
    ground.castShadow = false;
    const starGeo = new THREE.BufferGeometry();
    const starPos = [];
    let seed = 42; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 700; i++) {
      const th = rnd() * Math.PI * 2, ph = rnd() * 0.9, r = 60;
      starPos.push(Math.cos(th) * Math.cos(ph) * r, Math.sin(ph) * r + 4, Math.sin(th) * Math.cos(ph) * r);
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
    scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xcfe0ff, size: 0.55, sizeAttenuation: true })));

    // tripod + mount head
    const mount = new THREE.Group(); mount.position.set(0, 0, 0); scene.add(mount);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      const leg = add(new THREE.CylinderGeometry(0.05, 0.06, 2.3, 10), M.darkMetal, Math.cos(a) * 0.75, 1.05, Math.sin(a) * 0.75, mount);
      leg.rotation.z = Math.cos(a) * 0.42; leg.rotation.x = -Math.sin(a) * 0.42;
    }
    add(new THREE.CylinderGeometry(0.30, 0.38, 0.35, 24), M.darkMetal, 0, 2.15, 0, mount);
    const wedge = add(new THREE.BoxGeometry(0.55, 0.5, 0.6), M.steel, 0, 2.5, 0, mount);
    wedge.rotation.z = 0.35;

    // tube assembly tilted up toward star (top-left)
    const tubeG = new THREE.Group(); tubeG.position.set(0, 2.62, 0); tubeG.rotation.z = 0.62; scene.add(tubeG);
    const TUBE_L = 3.4, TUBE_R = 0.52;
    // main shell: half-cylinder cutaway (open toward camera +Z)
    const shellGeo = new THREE.CylinderGeometry(TUBE_R, TUBE_R, TUBE_L, 36, 1, true, Math.PI * 0.15, Math.PI * 0.95);
    const shell = add(shellGeo, M.tube, 0, 0, 0, tubeG);
    const innerGeo = new THREE.CylinderGeometry(TUBE_R - 0.03, TUBE_R - 0.03, TUBE_L, 36, 1, true, Math.PI * 0.15, Math.PI * 0.95);
    add(innerGeo, M.tubeIn, 0, 0, 0, tubeG);
    // removable front shell segment (slides away in cutaway phase)
    const frontSeg = new THREE.Group(); tubeG.add(frontSeg);
    const segGeo = new THREE.CylinderGeometry(TUBE_R + 0.012, TUBE_R + 0.012, TUBE_L, 36, 1, true, -Math.PI * 0.42, Math.PI * 0.84);
    add(segGeo, M.tube, 0, 0, 0, frontSeg);
    // top rim ring + bottom cap
    const rim = add(new THREE.TorusGeometry(TUBE_R, 0.045, 10, 40), M.brass, 0, TUBE_L / 2, 0, tubeG);
    rim.rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(TUBE_R, TUBE_R, 0.16, 36), M.brass, 0, -TUBE_L / 2 + 0.08, 0, tubeG);
    // tube rings (decorative bands)
    [-0.9, 0.7].forEach((y) => {
      const band = add(new THREE.TorusGeometry(TUBE_R + 0.02, 0.035, 10, 40), M.darkMetal, 0, y, 0, tubeG);
      band.rotation.x = Math.PI / 2;
    });
    // primary mirror at bottom (concave look: disc + rim)
    const primary = add(new THREE.CylinderGeometry(0.44, 0.44, 0.07, 36), M.mirror, 0, -TUBE_L / 2 + 0.22, 0, tubeG);
    const pRim = add(new THREE.TorusGeometry(0.44, 0.035, 10, 40), M.brass, 0, -TUBE_L / 2 + 0.26, 0, tubeG);
    pRim.rotation.x = Math.PI / 2;
    // secondary mirror on spider vanes near top, tilted 45deg toward eyepiece side (+X)
    const secondary = add(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 24), M.mirror, 0, 1.18, 0, tubeG);
    secondary.rotation.z = Math.PI / 4;
    [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].forEach(([dx, dz]) => {
      const vane = add(new THREE.BoxGeometry(0.5, 0.025, 0.025), M.darkMetal, dx * 0.5 + (dx ? 0 : 0), 1.18, dz * 0.5, tubeG);
      vane.rotation.y = dx ? 0 : Math.PI / 2;
      if (dx) vane.position.x = dx * 0.48; else vane.position.z = dz * 0.48;
    });
    // eyepiece focuser on +X side at secondary height
    const focuser = add(new THREE.CylinderGeometry(0.09, 0.11, 0.34, 16), M.brass, 0.62, 1.18, 0, tubeG);
    focuser.rotation.z = Math.PI / 2;
    const eyeCup = add(new THREE.CylinderGeometry(0.13, 0.09, 0.22, 16), M.darkMetal, 0.86, 1.18, 0, tubeG);
    eyeCup.rotation.z = Math.PI / 2;
    const focusGlowMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0 });
    const focusGlow = add(new THREE.SphereGeometry(0.09, 16, 12), focusGlowMat, 0.52, 1.18, 0, tubeG);
    focusGlow.castShadow = false;
    // finder scope on top side
    const finder = add(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 12), M.steel, -0.3, 0.9, 0.48, tubeG);
    finder.rotation.x = 0.0; finder.position.set(-0.1, 0.9, 0.55);

    // star source (world) aligned roughly with tube axis
    const starPosW = new THREE.Vector3(-6.5, 7.5, -2);
    const star = add(new THREE.SphereGeometry(0.22, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff6d8 }), starPosW.x, starPosW.y, starPosW.z);
    star.castShadow = false;

    // light rays in tube-local space: 3 parallel beams star->primary->secondary->focus
    const rayMat = new THREE.LineBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.95 });
    const rays = [];
    [-0.28, 0, 0.28].forEach((ox) => {
      const pts = [
        new THREE.Vector3(ox * 0.4, 4.6, 0.05),
        new THREE.Vector3(ox, -TUBE_L / 2 + 0.30, 0.05),
        new THREE.Vector3(0.02, 1.18, 0.05),
        new THREE.Vector3(0.50, 1.18, 0.05),
      ];
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(geo, rayMat.clone());
      tubeG.add(line);
      rays.push({ line, geo, total: geo.attributes.position.count });
    });
    // incoming beam from star (world space, simple segment to tube mouth)
    const beamGeo = new THREE.BufferGeometry().setFromPoints([
      starPosW.clone(),
      new THREE.Vector3(-1.75, 4.15, -0.55),
    ]);
    const beam = new THREE.Line(beamGeo, new THREE.LineBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.8 }));
    scene.add(beam);

    const CAMS = [
      [0, [5.6, 3.4, 7.2], [0, 1.9, 0]],
      [8, [4.2, 2.8, 5.4], [-0.2, 2.1, 0]],
      [16, [2.6, 2.5, 3.4], [-0.3, 2.5, 0]],
      [26, [1.9, 2.9, 2.7], [-0.55, 3.0, 0]],
      [33, [2.6, 2.6, 3.6], [-0.4, 2.2, 0]],
      [38, [4.8, 3.1, 6.2], [0, 1.9, 0]],
    ];
    const camAt = (t) => {
      let a = CAMS[0], b = CAMS[CAMS.length - 1];
      for (let i = 0; i < CAMS.length - 1; i++) {
        if (t >= CAMS[i][0] && t <= CAMS[i + 1][0]) { a = CAMS[i]; b = CAMS[i + 1]; break; }
      }
      const u = ease((t - a[0]) / Math.max(0.001, b[0] - a[0]));
      camera.position.set(lerp(a[1][0], b[1][0], u), lerp(a[1][1], b[1][1], u), lerp(a[1][2], b[1][2], u));
      camera.lookAt(lerp(a[2][0], b[2][0], u), lerp(a[2][1], b[2][1], u), lerp(a[2][2], b[2][2], u));
    };

    function render(t) {
      // phases: 0-7 exterior+beam | 7-14 cutaway slide | 14-28 rays trace | 28-33 eyepiece focus | 33-38 payoff wide
      const cut = ease((t - 7) / 5);
      frontSeg.position.z = cut * 1.15;
      frontSeg.position.y = cut * 0.4;
      frontSeg.rotation.x = cut * 0.35;
      const rayP = clamp01((t - 12) / 14);
      rays.forEach((r) => {
        const n = Math.max(2, Math.floor(r.total * 3 * rayP));
        r.geo.setDrawRange(0, Math.min(r.total * 3, n));
        r.line.material.opacity = 0.25 + 0.75 * clamp01((t - 10) / 5);
      });
      beam.material.opacity = 0.25 + 0.55 * clamp01(t / 6);
      const focus = seg(t, 24, 28);
      focusGlowMat.opacity = focus * (0.65 + 0.35 * Math.sin(t * 6));
      focusGlow.scale.setScalar(1 + focus * (0.2 + 0.08 * Math.sin(t * 8)));
      star.scale.setScalar(1 + 0.12 * Math.sin(t * 2.4));
      camAt(t);
      stage.render();
      return {};
    }
    function resize() { stage.resize?.(); }
    return { render, resize };
  },
);
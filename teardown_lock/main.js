import * as THREE from 'three';
import { runSim } from 'teardown-kit/runtime.js';
import { createStage } from 'teardown-kit/stage3d.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const DURATION = 77;
// real pin-tumbler proportions (mm-ish, scaled /10): plug dia 13, pins dia 2.8, spacing 3.9
const PIN_X = [-0.52, -0.26, 0, 0.26, 0.52];
const PIN_KH = [0.42, 0.26, 0.50, 0.34, 0.60];       // key pin lengths (varied)
const SHEAR_Y = 0.78;                                  // plug top / shear line height (world y offset from lock centre)
const LIFT = PIN_KH.map((h) => Math.max(0, SHEAR_Y - (0.30 + h)) + 0.10);
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (v) => { v = clamp01(v); return v * v * (3 - 2 * v); };
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => ease((t - a) / (b - a));

runSim(
  {
    duration: DURATION,
    fps: 30,
    theme: 'light',
    accent: '#e07b39',
    hud: { enabled: false },
    director: { enabled: false },
  },
  async ({ cfg, canvas, capture }) => {
    const stage = createStage(canvas, { viewport: () => ({ top: 0, bottom: 0 }) }, {
      bg: '#e9e5db', fov: 38, bloom: { strength: 0.35, radius: 0.5, threshold: 0.85 }, capture, exposure: 1.05,
    });
    const { scene, camera } = stage;
    const pmrem = new THREE.PMREMGenerator(stage.renderer ?? canvas.getContext('webgl2'));
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    const hemi = new THREE.HemisphereLight(0xffffff, 0x8a7f6a, 0.75); scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff2dd, 2.4);
    sun.position.set(4, 7, 5); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -4; sun.shadow.camera.right = 4; sun.shadow.camera.top = 4; sun.shadow.camera.bottom = -4;
    sun.shadow.bias = -0.0004;
    scene.add(sun);
    const fill = new THREE.DirectionalLight(0xd6e8ff, 0.5); fill.position.set(-5, 3, -4); scene.add(fill);

    const M = {
      brass: new THREE.MeshStandardMaterial({ color: 0xc9973f, roughness: 0.38, metalness: 0.8, envMapIntensity: 0.55 }),
      brassDark: new THREE.MeshStandardMaterial({ color: 0xa87c2e, roughness: 0.45, metalness: 0.8, envMapIntensity: 0.5 }),
      steel: new THREE.MeshStandardMaterial({ color: 0xb9c2cc, roughness: 0.45, metalness: 0.85, envMapIntensity: 0.5 }),
      darkSteel: new THREE.MeshStandardMaterial({ color: 0x4a5058, roughness: 0.5, metalness: 0.7, envMapIntensity: 0.5 }),
      bench: new THREE.MeshStandardMaterial({ color: 0x9a938a, roughness: 0.95 }),
      benchTop: new THREE.MeshStandardMaterial({ color: 0xb5aea2, roughness: 0.95 }),
      shear: new THREE.MeshStandardMaterial({ color: 0xff5533, emissive: 0xff3300, emissiveIntensity: 0.2, roughness: 0.4 }),
    };
    const add = (geo, mat, x, y, z, parent = scene) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
      m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
    };

    // bench plate + feet + front ruler strip
    add(new THREE.BoxGeometry(4.8, 0.14, 3.0), M.benchTop, 0, -0.07, 0);
    [[-2.2, -1.3], [2.2, -1.3], [-2.2, 1.3], [2.2, 1.3]].forEach(([x, z]) =>
      add(new THREE.CylinderGeometry(0.09, 0.11, 0.12, 16), M.bench, x, -0.20, z));
    add(new THREE.BoxGeometry(4.2, 0.03, 0.16), M.darkSteel, 0, 0.015, 1.32);

    // lock assembly (centre at origin, plug axis = X, front = +Z toward camera)
    const lock = new THREE.Group(); lock.position.set(-0.25, 0.62, 0); scene.add(lock);
    // housing: back wall, bottom saddle, top bridge, side walls (front open = cutaway)
    add(new THREE.BoxGeometry(1.86, 1.06, 0.18), M.brassDark, 0, 0, -0.30, lock);
    add(new THREE.BoxGeometry(1.86, 0.30, 0.72), M.brass, 0, -0.38, 0, lock);
    add(new THREE.BoxGeometry(1.86, 0.24, 0.72), M.brass, 0, 0.46, 0, lock);
    add(new THREE.BoxGeometry(0.20, 1.06, 0.72), M.brass, -0.83, 0, 0, lock);
    add(new THREE.BoxGeometry(0.20, 1.06, 0.72), M.brass, 0.83, 0, 0, lock);
    // front plate (slides away for cutaway)
    const frontPlate = add(new THREE.BoxGeometry(1.86, 1.06, 0.10), M.brass, 0, 0, 0.34, lock);
    // housing screws
    [[-0.83, 0.42], [0.83, 0.42], [-0.83, -0.42], [0.83, -0.42]].forEach(([x, y]) =>
      add(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 12), M.darkSteel, x, y, 0.40, lock).rotation.x = Math.PI / 2);

    // plug group (rotates around X axis): plug cylinder + face + marker + lower pins
    const plug = new THREE.Group(); plug.position.set(0, 0, 0.02); lock.add(plug);
    const plugMesh = add(new THREE.CylinderGeometry(0.27, 0.27, 1.78, 36), M.steel, 0, 0, 0, plug);
    plugMesh.rotation.z = Math.PI / 2;
    const face = add(new THREE.CylinderGeometry(0.31, 0.31, 0.09, 36), M.brass, 0.92, 0, 0, plug);
    face.rotation.z = Math.PI / 2;
    const marker = add(new THREE.SphereGeometry(0.055, 12, 8), M.shear, 0.97, 0.20, 0, plug);
    const lowerPins = PIN_X.map((x, i) => {
      const p = add(new THREE.CylinderGeometry(0.048, 0.048, PIN_KH[i], 14), M.brass, x, 0.30 + PIN_KH[i] / 2, 0, plug);
      return p;
    });
    // keyway slot (dark inset along plug front-bottom)
    add(new THREE.BoxGeometry(1.80, 0.10, 0.05), M.darkSteel, 0, -0.18, 0.24, plug);

    // driver pins + springs (housing side, translate only)
    const drivers = PIN_X.map((x, i) => {
      const grp = new THREE.Group(); grp.position.set(x, 0, 0.02); lock.add(grp);
      const d = add(new THREE.CylinderGeometry(0.048, 0.048, 0.30, 14), M.darkSteel, 0, 0.30 + PIN_KH[i] + 0.15, 0, grp);
      // spring: torus stack look via 4 small tori
      for (let j = 0; j < 4; j++) {
        const ring = add(new THREE.TorusGeometry(0.052, 0.012, 8, 18), M.steel, 0, 0.30 + PIN_KH[i] + 0.36 + j * 0.055, 0, grp);
        ring.rotation.x = Math.PI / 2;
      }
      return grp;
    });

    // shear line bar (front, glows when aligned)
    const shear = add(new THREE.BoxGeometry(1.55, 0.035, 0.04), M.shear.clone(), 0, SHEAR_Y, 0.34, lock);

    // bolt (slides left to retract)
    const bolt = add(new THREE.BoxGeometry(0.85, 0.30, 0.34), M.steel, 1.30, 0, -0.05, lock);

    // key group: blade + teeth + bow, slides along X, rotates with plug
    const keyGrp = new THREE.Group(); lock.add(keyGrp);
    const blade = add(new THREE.BoxGeometry(2.3, 0.20, 0.035), M.steel, 0, -0.10, 0, keyGrp);
    PIN_X.forEach((x, i) => {
      const th = 0.06 + LIFT[i] * 1.5;
      add(new THREE.BoxGeometry(0.13, th, 0.035), M.steel, -0.95 + i * 0.26, 0.02 + th / 2, 0, keyGrp);
    });
    const bow = add(new THREE.TorusGeometry(0.20, 0.05, 12, 28), M.brass, 1.38, -0.02, 0, keyGrp);
    bow.rotation.y = Math.PI / 2;

    // camera keyframes: [t, pos, look]
    const CAMS = [
      [0, [3.4, 2.4, 4.6], [0.1, 0.7, 0]],
      [12, [2.6, 1.9, 3.9], [0.05, 0.7, 0]],
      [26, [1.7, 1.5, 3.1], [0.0, 0.65, 0.05]],
      [44, [1.5, 1.45, 2.9], [0.0, 0.68, 0.08]],
      [58, [2.2, 1.8, 3.6], [0.1, 0.7, 0]],
      [77, [3.6, 2.5, 5.2], [0.15, 0.75, 0]],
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
      // phases: 0-10 locked exterior | 10-20 cutaway | 20-42 key in + pins lift | 42-52 shear align | 52-60 turn+bolt | 60-77 hold open
      const plateUp = ease((t - 10) / 5);
      frontPlate.position.y = plateUp * 1.35;
      frontPlate.position.z = 0.34 + plateUp * 0.5;
      frontPlate.rotation.x = plateUp * 0.45;
      const ins = t < 20 ? 0 : t < 42 ? ease((t - 20) / 22) : 1;
      keyGrp.position.x = lerp(1.85, 0.02, ins);
      // pin lifts: sequential by tooth arrival
      PIN_X.forEach((x, i) => {
        const local = clamp01(ins * 1.6 - i * 0.13);
        const lift = LIFT[i] * ease(local);
        drivers[i].position.y = lift;
        lowerPins[i].position.y = 0.30 + PIN_KH[i] / 2 + lift;
      });
      const aligned = seg(t, 42, 46);
      shear.material.emissiveIntensity = 0.25 + aligned * 2.2;
      const turn = ease((t - 52) / 8) - ease((t - 74) / 3) * 0;
      const turnA = clamp01((t - 52) / 8);
      const turnE = turnA < 1 ? ease(turnA) : 1;
      plug.rotation.x = -turnE * 0.96;
      keyGrp.rotation.x = -turnE * 0.96;
      bolt.position.x = 1.30 - ease((t - 54) / 6) * 0.62;
      camAt(t);
      stage.render();
      return {};
    }

    function resize() { stage.resize?.(); }
    return { render, resize };
  },
);
import * as THREE from "three";
import { disposeSceneGroup } from "./scenes/sceneKit.js";
import { createArticulatedCamel } from "./wildlife.js";
import { createSteamSpriteTexture, createComicBubbleTexture } from "./textures.js";

// ============================================================
// CREATIVE 3D NPC VIGNETTES — DISTRIBUTED EVENLY ACROSS ALL 3 STAGES!
// Both correct-answer & distractor NPCs perform lively, unmistakable everyday
// and quirky 3D activities (while keeping all 6 Car/Boat chases & Q26 Pharaoh intact!).
// ============================================================

export const MISSION_VIGNETTES = {
  // ===== STAGE 1 · VIỆT NAM (8 on-foot missions; Q03 boat & Q08 car untouched) =====
  1:  ["cafe_sit", "eat_bread", "read_paper"],          // Phố cổ Hội An (strictly on Left Walkway & Right Promenade!)
  2:  ["climb_tree", "walk_dog", "bathe_cat"],          // Thác Bản Giốc
  4:  ["fire_dance", "peel_fruit", "parked_car"],       // Tràng An
  5:  ["hang_tower", "rev_moto", "read_paper"],         // Cố đô Huế
  6:  ["shower", "fire_dance", "window_peek"],          // Đêm Hồ Hoàn Kiếm (IR)
  7:  ["shower", "bathe_cat", "peel_fruit"],            // Sa Pa (fits 洗澡!)
  9:  ["window_peek", "rev_moto", "eat_bread"],         // Chợ nổi Cái Răng (fits 站在窗户下面!)
  10: ["walk_dog", "barbecue_grill", "cafe_sit"],       // Đêm Hội An (IR)

  // ===== STAGE 2 · HOA KỲ (8 on-foot missions; Q11 boat & Q16 car untouched) =====
  12: ["climb_tree", "walk_dog", "eat_bread"],          // Yosemite
  13: ["parked_car", "read_paper", "selfie_pose"],      // Nữ thần Tự do
  14: ["hang_tower", "rev_moto", "fire_dance"],         // Đêm Times Square (IR)
  15: ["parked_car", "climb_tree", "street_guitar"],    // Grand Canyon
  17: ["bathe_cat", "walk_dog", "cafe_sit"],            // Washington DC
  18: ["eat_bread", "peel_fruit", "barbecue_grill"],    // Mount Rushmore
  19: ["hang_tower", "parked_car", "yoga_stretch"],     // Hoover Dam
  20: ["window_peek", "shower", "rev_moto"],            // Brooklyn Bridge

  // ===== STAGE 3 · AI CẬP (8 on-foot missions; Q22 boat & Q24 car untouched) =====
  21: ["fire_dance", "window_peek", "cafe_sit", "rev_moto"],      // Đêm Chợ cổ Cairo (IR)
  23: ["ride_camel", "hang_tower", "read_paper", "selfie_pose"],  // Đền Karnak
  25: ["ride_camel", "parked_car", "walk_dog", "fire_dance"],     // Quần thể Giza
  26: ["ride_camel", "eat_bread", "read_paper", "yoga_stretch"],  // Đại Kim tự tháp Khufu (clear of Pharaoh sarcophagus!)
  27: ["ride_camel", "bathe_cat", "cafe_sit", "street_guitar"],   // Tượng Nhân sư Sphinx
  28: ["shower", "peel_fruit", "ride_camel", "hang_tower"],       // Đền đá Abu Simbel
  29: ["parked_car", "rev_moto", "climb_tree", "walk_dog"],       // Thung lũng các Vị vua
  30: ["window_peek", "fire_dance", "ride_camel", "barbecue_grill"] // Đêm Đền Philae (IR)
};

// Safe wide non-overlapping lane layouts per mission!
function getMissionSlots(q, count) {
  if (q.landmarkId === "vn_hoian") {
    // Strictly on Left Walkway & Right Promenade — ZERO clipping into sunken canal [-4.95..+4.95]!
    return [
      { x: -6.45, z: 0.75, yaw: 0.30, compact: true },
      { x:  6.80, z: -3.35, yaw: -0.22 },
      { x:  9.55, z:  1.65, yaw: -0.34 }
    ];
  }
  if (q.landmarkId === "eg_khufu_tomb") {
    // Flanking & forward so central Pharaoh stone sarcophagus (x=0, z=-5.3) stays 100% unobstructed!
    return [
      { x: -7.6, z: 1.55, yaw: 0.28 },
      { x: -2.85, z: 2.35, yaw: 0.12 },
      { x:  2.85, z: 2.35, yaw: -0.12 },
      { x:  7.6, z: 1.55, yaw: -0.28 }
    ];
  }
  if (count === 4) {
    return [
      { x: -7.5, z: -0.45, yaw: 0.24 },
      { x: -2.5, z:  1.55, yaw: 0.08 },
      { x:  2.5, z:  1.35, yaw: -0.08 },
      { x:  7.5, z: -0.30, yaw: -0.24 }
    ];
  }
  return [
    { x: -6.15, z: -0.55, yaw: 0.22 },
    { x:  0.00, z:  1.35, yaw: 0.00 },
    { x:  6.15, z: -0.40, yaw: -0.22 }
  ];
}

// ============================================================
// CACHED PROCEDURAL TEXTURES & SHARED MATERIALS (ZERO GPU LEAK!)
// ============================================================
let sharedMats = null;
let sharedSteamTex = null;
let sharedDogShoutTex = null;

function makeCanvasTex(w, h, fn, rx = 1, ry = 1) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  fn(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function getMats() {
  if (sharedMats) return sharedMats;
  if (!sharedSteamTex) sharedSteamTex = createSteamSpriteTexture();
  if (!sharedDogShoutTex) sharedDogShoutTex = createComicBubbleTexture("GÂU!! ❗");

  const tileTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#cbe8ec"; ctx.fillRect(0, 0, w, h);
    const n = 8, s = w / n;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? "#e6f6f8" : "#bfe3e8";
        ctx.fillRect(x * s + 2, y * s + 2, s - 4, s - 4);
      }
    }
  }, 2, 2);

  const stripeTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    const n = 8, cw = w / n;
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#d93829" : "#fff7e8";
      ctx.fillRect(i * cw, 0, cw, h);
    }
  }, 1, 1);

  const brickTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#6c594e"; ctx.fillRect(0, 0, w, h);
    const rows = 10, rh = h / rows, cols = 5, cw = w / cols;
    for (let y = 0; y < rows; y++) {
      const off = (y % 2) * (cw * 0.5);
      for (let x = -1; x <= cols; x++) {
        ctx.fillStyle = (x + y) % 3 === 0 ? "#a44b37" : "#913f2e";
        ctx.fillRect(x * cw + off + 2, y * rh + 2, cw - 4, rh - 4);
      }
    }
  }, 2, 2);

  const m = {
    tile: new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.25, metalness: 0.08 }),
    ceramic: new THREE.MeshStandardMaterial({ color: 0xf4f7f8, roughness: 0.22, metalness: 0.06 }),
    frostedGlass: new THREE.MeshStandardMaterial({ color: 0xdaf3f8, roughness: 0.14, metalness: 0.1, transparent: true, opacity: 0.42 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xdce4ec, roughness: 0.16, metalness: 0.94 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: 0x242830, roughness: 0.45, metalness: 0.78 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x181a1e, roughness: 0.88 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x7c4f2b, roughness: 0.78 }),
    woodLight: new THREE.MeshStandardMaterial({ color: 0xb98650, roughness: 0.74 }),
    bark: new THREE.MeshStandardMaterial({ color: 0x5c3f28, roughness: 0.92 }),
    foliage1: new THREE.MeshStandardMaterial({ color: 0x2e6f32, roughness: 0.86 }),
    foliage2: new THREE.MeshStandardMaterial({ color: 0x458b3c, roughness: 0.84 }),
    stone: new THREE.MeshStandardMaterial({ color: 0x8a8478, roughness: 0.88 }),
    stoneDark: new THREE.MeshStandardMaterial({ color: 0x5d5952, roughness: 0.90 }),
    wallOchre: new THREE.MeshStandardMaterial({ color: 0xdba94c, roughness: 0.84 }),
    wallBrick: new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.86 }),
    wallSand: new THREE.MeshStandardMaterial({ color: 0xd2b07a, roughness: 0.88 }),
    wallCream: new THREE.MeshStandardMaterial({ color: 0xf2e8d4, roughness: 0.85 }),
    roofTile: new THREE.MeshStandardMaterial({ color: 0xb04832, roughness: 0.76 }),
    shutterGreen: new THREE.MeshStandardMaterial({ color: 0x2b6b58, roughness: 0.72 }),
    interiorDark: new THREE.MeshStandardMaterial({ color: 0x161214, roughness: 0.95 }),
    umbrella: new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.75, side: THREE.DoubleSide }),
    marble: new THREE.MeshStandardMaterial({ color: 0xf2f0eb, roughness: 0.25 }),
    tubBlue: new THREE.MeshStandardMaterial({ color: 0x24a5b8, roughness: 0.32 }),
    waterBlue: new THREE.MeshStandardMaterial({ color: 0x58c7e0, roughness: 0.14, transparent: true, opacity: 0.85 }),
    foam: new THREE.MeshStandardMaterial({ color: 0xfafdff, roughness: 0.45 }),
    bubble: new THREE.MeshStandardMaterial({ color: 0xdff6ff, roughness: 0.08, metalness: 0.25, transparent: true, opacity: 0.62 }),
    towelGold: new THREE.MeshStandardMaterial({ color: 0xf3c64f, roughness: 0.88 }),
    redPaint: new THREE.MeshStandardMaterial({ color: 0xc92a2a, roughness: 0.26, metalness: 0.48 }),
    tealPaint: new THREE.MeshStandardMaterial({ color: 0x16808a, roughness: 0.28, metalness: 0.48 }),
    goldPaint: new THREE.MeshStandardMaterial({ color: 0xd89b28, roughness: 0.28, metalness: 0.52 }),
    motoBlue: new THREE.MeshStandardMaterial({ color: 0x2266b8, roughness: 0.28, metalness: 0.55 }),
    windshield: new THREE.MeshStandardMaterial({ color: 0xaad9f0, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.36 }),
    headlight: new THREE.MeshBasicMaterial({ color: 0xfff3c4 }),
    taillight: new THREE.MeshBasicMaterial({ color: 0xff2b2b }),
    hazardOn: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.4, 0.15) }),
    hazardOff: new THREE.MeshStandardMaterial({ color: 0x5c3a12, roughness: 0.5 }),
    waterDrop: new THREE.MeshBasicMaterial({ color: 0x9be9ff, transparent: true, opacity: 0.78 }),
    ember: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.75, 0.12) }),
    fruitRed: new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.45 }),
    fruitMango: new THREE.MeshStandardMaterial({ color: 0xf5b324, roughness: 0.42 }),
    fruitGreen: new THREE.MeshStandardMaterial({ color: 0x4ca64c, roughness: 0.45 }),
    yogaMat: new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.85 }),
    leashRed: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 }),
    pennant: new THREE.MeshStandardMaterial({ color: 0xd93829, roughness: 0.7, side: THREE.DoubleSide })
  };
  Object.values(m).forEach((mat) => { mat.userData.shared = true; });
  sharedMats = m;
  return m;
}

// ============================================================
// INDIVIDUAL 3D VIGNETTE BUILDERS
// ============================================================

// 1) SHOWER — Open-front tiled 3D shower stall with falling water droplets & floating soap bubbles!
function buildShowerVignette(slot, stageId) {
  const m = getMats();
  const g = new THREE.Group();
  g.position.set(slot.x, 0, slot.z);
  g.rotation.y = slot.yaw * 0.5;

  // Raised white ceramic floor tray + drain
  const tray = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.12, 1.48), m.ceramic);
  tray.position.y = 0.06; tray.receiveShadow = true; g.add(tray);
  const drain = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 12), m.chrome);
  drain.position.set(0, 0.125, 0.1); g.add(drain);

  // Tiled back wall + left wall (front +Z is 100% OPEN toward sniper!)
  const backW = new THREE.Mesh(new THREE.BoxGeometry(1.88, 2.48, 0.10), m.tile);
  backW.position.set(0, 1.24, -0.69); backW.castShadow = true; backW.receiveShadow = true; g.add(backW);
  const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.48, 1.42), m.tile);
  leftW.position.set(-0.89, 1.24, 0.0); leftW.castShadow = true; g.add(leftW);

  // Frosted glass right side screen + chrome edge frame (keeps right view light & airy)
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.38, 1.38), m.frostedGlass);
  glass.position.set(0.91, 1.26, 0.0); g.add(glass);
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(1.90, 0.06, 0.06), m.chrome);
  frameTop.position.set(0, 2.48, 0.68); g.add(frameTop);
  const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.44, 0.06), m.chrome);
  frameR.position.set(0.91, 1.26, 0.68); g.add(frameR);

  // Chrome shower riser pipe + overhead rain showerhead + faucet + hanging golden bath towel!
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 2.28, 8), m.chrome);
  pipe.position.set(-0.35, 1.25, -0.58); g.add(pipe);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 8), m.chrome);
  arm.rotation.x = Math.PI / 2; arm.position.set(-0.35, 2.38, -0.24); g.add(arm);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.10, 14), m.chrome);
  head.position.set(-0.22, 2.32, 0.08); g.add(head);
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.18), m.ceramic);
  shelf.position.set(0.45, 1.28, -0.55); g.add(shelf);
  const soapBtl = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.22, 8), m.tubBlue);
  soapBtl.position.set(0.38, 1.40, -0.55); g.add(soapBtl);
  const towelBar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.58, 8), m.chrome);
  towelBar.rotation.x = Math.PI / 2; towelBar.position.set(-0.79, 1.32, 0.22); g.add(towelBar);
  const towel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.68, 0.44), m.towelGold);
  towel.position.set(-0.77, 1.00, 0.22); g.add(towel);

  // Falling shimmering water drops + rising translucent soap bubbles!
  const drops = [];
  for (let i = 0; i < 24; i++) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.16, 5), m.waterDrop);
    const a = (i / 24) * Math.PI * 2;
    const r = 0.04 + (i % 5) * 0.055;
    d.userData = { bx: -0.18 + Math.cos(a) * r, bz: 0.08 + Math.sin(a) * r, ph: (i * 0.37) % 1 };
    d.position.set(d.userData.bx, 2.25 - d.userData.ph * 2.1, d.userData.bz);
    g.add(d); drops.push(d);
  }
  const bubbles = [];
  for (let i = 0; i < 9; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.045 + (i % 3) * 0.02, 8, 8), m.bubble);
    b.userData = { bx: (Math.random() - 0.5) * 0.8, bz: 0.15 + Math.random() * 0.35, ph: Math.random() };
    g.add(b); bubbles.push(b);
  }

  return {
    group: g,
    obstacles: [{ x: slot.x, z: slot.z, r: 1.35 }],
    actorCfg: {
      type: "shower", x: slot.x, y: 0.12, z: slot.z + 0.08, yaw: slot.yaw * 0.5 + 0.24,
      fallForwardShift: 0.72 // Step cleanly out of open front doorway if shot in chest/leg!
    },
    update(dt, elapsed) {
      for (let i = 0; i < drops.length; i++) {
        const d = drops[i];
        d.userData.ph = (d.userData.ph + dt * 1.85) % 1;
        d.position.y = 2.26 - d.userData.ph * 2.12;
      }
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        b.userData.ph = (b.userData.ph + dt * 0.42) % 1;
        b.position.set(
          b.userData.bx + Math.sin(elapsed * 2.6 + i) * 0.12,
          0.95 + b.userData.ph * 1.55,
          b.userData.bz
        );
      }
    }
  };
}

// 2) CLIMB_TREE — Sturdy gnarled 3D climbing tree with high canopy (ZERO head occlusion!)
function buildClimbTreeVignette(slot) {
  const m = getMats();
  const g = new THREE.Group();
  g.position.set(slot.x, 0, slot.z);

  // Main trunk slightly left & back so perched climber sits brightly lit in front-right fork!
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 4.4, 8), m.bark);
  trunk.position.set(-0.36, 2.2, -0.18); trunk.castShadow = true; g.add(trunk);
  // Flared root buttresses gripping ground cleanly
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const rt = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.18, 0.75, 6), m.bark);
    rt.position.set(-0.36 + Math.cos(a) * 0.34, 0.25, -0.18 + Math.sin(a) * 0.34);
    rt.rotation.z = -Math.cos(a) * 0.6; rt.rotation.x = Math.sin(a) * 0.6; g.add(rt);
  }
  // Sturdy horizontal right climbing branch at y = 1.98m where NPC sits/perches!
  const perchBranch = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 1.85, 7), m.bark);
  perchBranch.rotation.z = -Math.PI * 0.45;
  perchBranch.position.set(0.42, 2.02, -0.05); perchBranch.castShadow = true; g.add(perchBranch);
  // Secondary left branch higher up
  const leftBranch = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 1.55, 7), m.bark);
  leftBranch.rotation.z = Math.PI * 0.34;
  leftBranch.position.set(-0.98, 3.05, -0.22); g.add(leftBranch);

  // Lush leafy canopy clusters HIGH UP (y >= 4.45m) & slightly behind so climber & Hanzi stay 100% visible!
  const canopy = new THREE.Group();
  [
    [-0.45, 4.75, -0.45, 1.35, m.foliage1],
    [ 0.75, 4.60, -0.55, 1.05, m.foliage2],
    [-1.45, 4.25, -0.40, 1.00, m.foliage2],
    [-0.20, 5.45, -0.35, 0.98, m.foliage2]
  ].forEach(([cx, cy, cz, r, mat]) => {
    const lf = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
    lf.position.set(cx, cy, cz); lf.scale.set(1.15, 0.78, 0.95); lf.castShadow = true; canopy.add(lf);
  });
  g.add(canopy);

  return {
    group: g,
    obstacles: [{ x: slot.x - 0.2, z: slot.z - 0.1, r: 1.05 }],
    actorCfg: {
      type: "climb_tree", x: slot.x + 0.24, y: 1.56, z: slot.z + 0.14, yaw: -0.32,
      elevated: true, dropToGroundOnHit: true
    },
    update(_dt, elapsed) {
      canopy.rotation.z = Math.sin(elapsed * 1.1 + slot.x) * 0.025;
    }
  };
}

// 3) HANG_TOWER — 3D watchtower balcony ledge where NPC dangles comically by both hands kicking legs!
function buildHangTowerVignette(slot, stageId) {
  const m = getMats();
  const g = new THREE.Group();
  g.position.set(slot.x, 0, slot.z);

  const wallMat = stageId === 3 ? m.wallSand : stageId === 2 ? m.wallBrick : m.stone;
  // Tall watchtower column set behind at z = -0.95m
  const tower = new THREE.Mesh(new THREE.BoxGeometry(2.25, 4.35, 1.55), wallMat);
  tower.position.set(0, 2.175, -0.95); tower.castShadow = true; tower.receiveShadow = true; g.add(tower);
  // Dark arched tower window detail
  const arch = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.15, 0.10), m.interiorDark);
  arch.position.set(0, 2.55, -0.16); g.add(arch);
  // Projecting wooden/stone balcony ledge jutting forward to z = +0.26m at y = 3.94m!
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.22, 0.78), m.stoneDark);
  ledge.position.set(0, 4.02, -0.04); ledge.castShadow = true; g.add(ledge);
  const gripBar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.38, 10), m.darkMetal);
  gripBar.rotation.z = Math.PI / 2; gripBar.position.set(0, 3.92, 0.30); g.add(gripBar);
  // Side support brackets under ledge
  [-0.95, 0.95].forEach((bx) => {
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.58, 0.58), m.stoneDark);
    br.position.set(bx, 3.68, -0.08); g.add(br);
  });
  // Crenellated battlements & fluttering red pennant atop tower!
  [-0.85, 0, 0.85].forEach((mx) => {
    const merl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.28), wallMat);
    merl.position.set(mx, 4.55, -0.32); g.add(merl);
  });
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.1, 6), m.darkMetal);
  flagPole.position.set(-0.92, 4.90, -0.95); g.add(flagPole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.36), m.pennant);
  flag.position.set(-0.54, 5.22, -0.95); g.add(flag);

  return {
    group: g,
    obstacles: [{ x: slot.x, z: slot.z - 0.8, r: 1.45 }],
    actorCfg: {
      type: "hang_tower", x: slot.x, y: 1.94, z: slot.z + 0.30, yaw: slot.yaw * 0.4,
      elevated: true, dropToGroundOnHit: true
    },
    update(_dt, elapsed) {
      flag.rotation.y = Math.sin(elapsed * 4.2 + slot.x) * 0.25;
    }
  };
}

// 4) READ_PAPER — Street newsstand crate + NPC reading a crisp wide-open broadsheet newspaper!
function buildReadPaperVignette(slot) {
  const m = getMats();
  const g = new THREE.Group();
  g.position.set(slot.x, 0, slot.z);

  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.52, 0.54), m.wood);
  crate.position.set(0.78, 0.26, -0.15); crate.castShadow = true; g.add(crate);
  const stack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.32), m.ceramic);
  stack.position.set(0.78, 0.60, -0.15); g.add(stack);

  return {
    group: g,
    obstacles: [{ x: slot.x + 0.78, z: slot.z - 0.15, r: 0.62 }],
    actorCfg: { type: "read_paper", x: slot.x, y: 0, z: slot.z, yaw: slot.yaw * 0.6 + 0.12 },
    update() {}
  };
}

// 5) EAT_BREAD — Street Bánh Mì stool & basket + NPC biting happily into a 3D golden baguette!
function buildEatBreadVignette(slot) {
  const m = getMats();
  const g = new THREE.Group();
  g.position.set(slot.x, 0, slot.z);

  const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.30, 0.48, 10), m.woodLight);
  stool.position.set(-0.74, 0.24, 0.12); stool.castShadow = true; g.add(stool);
  // Extra golden baguettes sticking out of a woven basket
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.30, 10), m.wood);
  basket.position.set(-0.74, 0.62, 0.12); g.add(basket);
  [-0.06, 0.06].forEach((ox, i) => {
    const loaf = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.28, 6, 8), m.goldPaint);
    loaf.position.set(-0.74 + ox, 0.84, 0.12); loaf.rotation.z = (i === 0 ? 0.22 : -0.24); g.add(loaf);
  });

  return {
    group: g,
    obstacles: [{ x: slot.x - 0.74, z: slot.z + 0.12, r: 0.55 }],
    actorCfg: { type: "eat_bread", x: slot.x, y: 0, z: slot.z, yaw: slot.yaw * 0.5 - 0.15 },
    update() {}
  };
}

// 6) FIRE_DANCE — Glowing fire-dancer circle + real flickering orange PointLight & twin fire-poi!
function buildFireDanceVignette(slot) {
  const m = getMats();
  const g = new THREE.Group();
  g.position.set(slot.x, 0, slot.z);

  const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.02, 24), m.ember);
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.025; g.add(ring);
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.32, 8), m.redPaint);
  can.position.set(0.95, 0.16, -0.35); g.add(can);
  const fireLight = new THREE.PointLight(0xff6b1c, 3.6, 8.5, 1.8);
  fireLight.position.set(0, 1.55, 0.45); g.add(fireLight);

  // Orbiting glowing fire-sparks around the performer
  const sparks = [];
  for (let i = 0; i < 10; i++) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), m.ember);
    g.add(sp); sparks.push(sp);
  }
  let stopped = false;

  return {
    group: g,
    obstacles: [{ x: slot.x + 0.95, z: slot.z - 0.35, r: 0.5 }],
    actorCfg: { type: "fire_dance", x: slot.x, y: 0, z: slot.z, yaw: slot.yaw * 0.3 },
    onActorHit() { stopped = true; fireLight.intensity = 0.5; },
    update(_dt, elapsed) {
      if (stopped) {
        sparks.forEach((s) => { s.visible = false; });
        return;
      }
      fireLight.intensity = 3.2 + Math.sin(elapsed * 16) * 0.85;
      for (let i = 0; i < sparks.length; i++) {
        const a = elapsed * 4.8 + (i / sparks.length) * Math.PI * 2;
        const side = i % 2 === 0 ? -0.68 : 0.68;
        sparks[i].position.set(
          side + Math.cos(a) * 0.42,
          1.25 + Math.sin(a * 1.4) * 0.48,
          0.35 + Math.sin(a) * 0.28
        );
      }
    }
  };
}

// 7) PEEL_FRUIT — Open-front 3D cozy cutaway house room + fruit platter table + peeling knife!
function buildPeelFruitVignette(slot, stageId) {
  const m = getMats();
  const g = new THREE.Group();
  g.position.set(slot.x, 0, slot.z);

  const extMat = stageId === 3 ? m.wallSand : stageId === 2 ? m.wallBrick : m.wallOchre;
  // Tiled floor slab
  const floor = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.10, 2.15), m.woodLight);
  floor.position.set(0, 0.05, -0.05); floor.receiveShadow = true; g.add(floor);
  // Open-front cutaway walls (Back + Left + Right ONLY — front +Z is wide open!)
  const backW = new THREE.Mesh(new THREE.BoxGeometry(2.86, 2.72, 0.12), m.wallCream);
  backW.position.set(0, 1.36, -1.06); backW.receiveShadow = true; g.add(backW);
  const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.72, 2.12), extMat);
  leftW.position.set(-1.37, 1.36, -0.05); leftW.castShadow = true; g.add(leftW);
  const rightW = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.72, 2.12), extMat);
  rightW.position.set(1.37, 1.36, -0.05); rightW.castShadow = true; g.add(rightW);
  // Peaked terracotta gable roof high overhead (y = 2.72..3.52m — ZERO head occlusion!)
  const roofL = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.12, 2.38), m.roofTile);
  roofL.position.set(-0.78, 3.06, -0.05); roofL.rotation.z = 0.42; roofL.castShadow = true; g.add(roofL);
  const roofR = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.12, 2.38), m.roofTile);
  roofR.position.set(0.78, 3.06, -0.05); roofR.rotation.z = -0.42; roofR.castShadow = true; g.add(roofR);
  // Cozy framed painting on back wall
  const pic = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.52, 0.04), m.wood);
  pic.position.set(-0.62, 1.88, -0.98); g.add(pic);
  const picArt = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.42), m.waterBlue);
  picArt.position.set(-0.62, 1.88, -0.955); g.add(picArt);

  // Wooden dining table (y = 0.78m) + colorful fruit bowl (watermelon, mangoes, green apples!)
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 0.78), m.wood);
  top.position.set(0, 0.78, 0.42); top.castShadow = true; g.add(top);
  [[-0.64, 0.10], [0.64, 0.10], [-0.64, 0.74], [0.64, 0.74]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.76, 0.08), m.wood);
    leg.position.set(lx, 0.38, lz); g.add(leg);
  });
  // Fruit platter + tropical fruits
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.18, 0.12, 12), m.ceramic);
  bowl.position.set(-0.28, 0.87, 0.44); g.add(bowl);
  const melon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), m.fruitRed);
  melon.scale.set(1.2, 0.75, 0.85); melon.position.set(-0.34, 0.98, 0.44); g.add(melon);
  const mango1 = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), m.fruitMango);
  mango1.scale.set(1.25, 0.85, 0.9); mango1.position.set(-0.18, 0.96, 0.50); g.add(mango1);
  const apple1 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), m.fruitGreen);
  apple1.position.set(-0.24, 0.96, 0.34); g.add(apple1);
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.035, 0.30), m.woodLight);
  board.position.set(0.32, 0.84, 0.42); g.add(board);

  // Wooden chair behind table
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.07, 0.50), m.wood);
  seat.position.set(0, 0.50, -0.22); g.add(seat);
  const cBack = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.58, 0.07), m.wood);
  cBack.position.set(0, 0.82, -0.45); g.add(cBack);

  return {
    group: g,
    obstacles: [{ x: slot.x, z: slot.z - 0.1, r: 1.65 }],
    actorCfg: {
      type: "peel_fruit", x: slot.x, y: 0.04, z: slot.z - 0.18, yaw: 0.04,
      seatedStayOnHit: true
    },
    update() {}
  };
}

// 8) PARKED_CAR — Stationary idling 3D open-top sedan (NOT moving!) with blinking hazards & engine hum!
function buildParkedCarVignette(slot, stageId) {
  const m = getMats();
  const g = new THREE.Group();
  g.position.set(slot.x, 0, slot.z);
  const carYaw = slot.x < 0 ? 0.52 : -0.52;
  g.rotation.y = carYaw;

  const paint = stageId === 3 ? m.goldPaint : stageId === 2 ? m.redPaint : m.tealPaint;
  const chassis = new THREE.Group();
  g.add(chassis);

  // Sleek low open-top convertible body
  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.54, 3.65), paint);
  lower.position.set(0, 0.56, 0); lower.castShadow = true; chassis.add(lower);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.16, 1.25), paint);
  hood.position.set(0, 0.88, 1.12); chassis.add(hood);
  const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.18, 0.92), paint);
  trunk.position.set(0, 0.88, -1.28); chassis.add(trunk);
  // Open dark interior tub + steering wheel + low translucent windshield!
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.50, 0.34, 1.38), m.interiorDark);
  cabin.position.set(0, 0.72, -0.10); chassis.add(cabin);
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.28, 0.32), m.darkMetal);
  dash.position.set(0, 0.92, 0.52); chassis.add(dash);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 6, 16), m.rubber);
  wheel.position.set(-0.38, 1.08, 0.35); wheel.rotation.x = -0.35; chassis.add(wheel);
  const ws = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.38, 0.04), m.windshield);
  ws.position.set(0, 1.10, 0.64); ws.rotation.x = -0.45; chassis.add(ws);
  // Chrome bumpers & headlights
  const bF = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.14, 0.14), m.chrome);
  bF.position.set(0, 0.38, 1.85); chassis.add(bF);
  const bR = bF.clone(); bR.position.z = -1.85; chassis.add(bR);

  const hazards = [];
  [[-0.64, 1.83], [0.64, 1.83]].forEach(([hx, hz]) => {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.06, 10), m.headlight);
    hl.rotation.x = Math.PI / 2; hl.position.set(hx, 0.66, hz); chassis.add(hl);
    const haz = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.06), m.hazardOff);
    haz.position.set(hx * 1.18, 0.58, hz); chassis.add(haz); hazards.push(haz);
  });
  [[-0.66, -1.83], [0.66, -1.83]].forEach(([hx, hz]) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.10, 0.06), m.taillight);
    tl.position.set(hx, 0.66, hz); chassis.add(tl);
    const haz = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.06), m.hazardOff);
    haz.position.set(hx * 1.18, 0.56, hz); chassis.add(haz); hazards.push(haz);
  });

  // 4 stationary grounded wheels flush at y = 0!
  [[-0.86, 1.14], [0.86, 1.14], [-0.86, -1.14], [0.86, -1.14]].forEach(([wx, wz]) => {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14), m.rubber);
    tire.rotation.z = Math.PI / 2; tire.position.set(wx, 0.34, wz); tire.castShadow = true; g.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.26, 10), m.chrome);
    rim.rotation.z = Math.PI / 2; rim.position.set(wx, 0.34, wz); g.add(rim);
  });

  // Seat anchor directly inside the open-top driver cockpit!
  const seatAnchor = new THREE.Object3D();
  seatAnchor.position.set(-0.36, 0.88, -0.14);
  chassis.add(seatAnchor);

  return {
    group: g,
    obstacles: [{ x: slot.x, z: slot.z, r: 1.95 }],
    actorCfg: {
      type: "parked_car", anchorObj: seatAnchor, x: slot.x, y: 0.35, z: slot.z, yaw: carYaw,
      seatedStayOnHit: true
    },
    update(_dt, elapsed) {
      // Stationary car! Subtle engine idling tremor + rhythmic hazard-light blinkers!
      chassis.position.y = Math.sin(elapsed * 34) * 0.006;
      const blinkOn = Math.floor(elapsed * 2.2) % 2 === 0;
      const hMat = blinkOn ? m.hazardOn : m.hazardOff;
      for (let i = 0; i < hazards.length; i++) hazards[i].material = hMat;
    }
  };
}

// 9) REV_MOTO — Parked 3D motorbike on center-stand revving throttle & blasting thick billowing exhaust smoke!
function buildRevMotoVignette(slot) {
  const m = getMats();
  const g = new THREE.Group();
  g.position.set(slot.x, 0, slot.z);
  const bikeYaw = slot.x <= 0 ? 0.65 : -0.65;
  g.rotation.y = bikeYaw;

  const bike = new THREE.Group();
  g.add(bike);

  // Front & rear rubber tires flush at y = 0!
  [0.68, -0.68].forEach((wz) => {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.085, 8, 16), m.rubber);
    tire.rotation.y = Math.PI / 2; tire.position.set(0, 0.34, wz); tire.castShadow = true; bike.add(tire);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 10), m.chrome);
    hub.rotation.z = Math.PI / 2; hub.position.set(0, 0.34, wz); bike.add(hub);
  });
  // Center kickstand planted on ground
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.05), m.darkMetal);
  stand.position.set(0, 0.14, -0.05); bike.add(stand);

  // Frame, painted fuel tank, sculpted leg shield & padded black leather saddle
  const engine = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.32, 0.56), m.darkMetal);
  engine.position.set(0, 0.44, -0.04); bike.add(engine);
  const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.42, 6, 10), m.motoBlue);
  tank.rotation.x = Math.PI * 0.44; tank.position.set(0, 0.78, 0.18); tank.castShadow = true; bike.add(tank);
  const shield = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.12), m.motoBlue);
  shield.position.set(0, 0.72, 0.56); shield.rotation.x = -0.22; bike.add(shield);
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.74), m.rubber);
  saddle.position.set(0, 0.78, -0.28); bike.add(saddle);

  // Front forks, handlebars & bright round headlamp!
  [-0.10, 0.10].forEach((fx) => {
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.76, 6), m.chrome);
    fork.position.set(fx, 0.72, 0.60); fork.rotation.x = -0.25; bike.add(fork);
  });
  const hbar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 8), m.chrome);
  hbar.rotation.z = Math.PI / 2; hbar.position.set(0, 1.06, 0.48); bike.add(hbar);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.14, 12), m.headlight);
  lamp.rotation.x = Math.PI / 2; lamp.position.set(0, 0.98, 0.66); bike.add(lamp);

  // Angled shiny chrome exhaust muffler sticking out right-rear!
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 0.78, 8), m.chrome);
  pipe.rotation.x = Math.PI * 0.45; pipe.position.set(0.22, 0.36, -0.58); bike.add(pipe);
  const exhaustTip = new THREE.Object3D();
  exhaustTip.position.set(0.22, 0.42, -0.98);
  bike.add(exhaustTip);

  // Billowing 3D smoky-gray exhaust clouds blasting out on every throttle rev (high contrast on light & dark floors!)
  const smokePool = [];
  for (let i = 0; i < 16; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: sharedSteamTex, color: i % 2 === 0 ? 0x6f7a8a : 0x9aa6b5, transparent: true, opacity: 0, depthWrite: false
    }));
    sp.scale.setScalar(0.45);
    sp.userData = { active: false, life: 0, vel: new THREE.Vector3() };
    g.add(sp); smokePool.push(sp);
  }
  const backfire = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 6), m.ember);
  backfire.rotation.x = -Math.PI / 2; backfire.position.set(0.22, 0.42, -1.08); backfire.visible = false;
  bike.add(backfire);

  const riderAnchor = new THREE.Object3D();
  riderAnchor.position.set(0, 0.84, -0.18);
  bike.add(riderAnchor);

  let nextPuff = 0;
  let stalled = false;
  const tmpTip = new THREE.Vector3();

  return {
    group: g,
    obstacles: [{ x: slot.x, z: slot.z, r: 1.25 }],
    actorCfg: {
      type: "rev_moto", anchorObj: riderAnchor, x: slot.x, y: 0.25, z: slot.z, yaw: bikeYaw,
      seatedStayOnHit: true
    },
    onActorHit() { stalled = true; backfire.visible = false; },
    update(dt, elapsed) {
      // Rhythmic aggressive throttle revs ("VROOM! VROOM!") shaking the motorbike!
      const revWave = stalled ? 0 : Math.pow(Math.max(0, Math.sin(elapsed * 2.8 + slot.x)), 2);
      const vibFreq = 26 + revWave * 28;
      bike.position.y = Math.sin(elapsed * vibFreq) * (0.008 + revWave * 0.024);
      bike.rotation.z = Math.sin(elapsed * vibFreq * 0.7) * (0.008 + revWave * 0.026);
      backfire.visible = !stalled && revWave > 0.78 && Math.sin(elapsed * 42) > 0.2;

      if (!stalled && elapsed >= nextPuff) {
        nextPuff = elapsed + (revWave > 0.35 ? 0.065 : 0.16);
        const free = smokePool.find((p) => !p.userData.active) || smokePool[0];
        if (free) {
          tmpTip.copy(exhaustTip.position).add(bike.position);
          free.position.copy(tmpTip);
          free.scale.setScalar(0.40 + revWave * 0.28);
          free.material.opacity = 0.86;
          free.userData.active = true;
          free.userData.life = 0;
          free.userData.vel.set(
            (Math.random() - 0.5) * 0.55,
            0.75 + revWave * 1.05,
            -1.55 - revWave * 2.15
          );
        }
      }
      for (let i = 0; i < smokePool.length; i++) {
        const sp = smokePool[i];
        if (!sp.userData.active) continue;
        sp.userData.life += dt;
        sp.position.addScaledVector(sp.userData.vel, dt);
        sp.userData.vel.multiplyScalar(Math.pow(0.32, dt));
        sp.userData.vel.y += dt * 0.92;
        const sc = 0.42 + sp.userData.life * 1.38;
        sp.scale.setScalar(sc);
        sp.material.opacity = Math.max(0, 0.86 * (1 - sp.userData.life / 1.45));
        if (sp.userData.life >= 1.45) { sp.userData.active = false; sp.material.opacity = 0; }
      }
    }
  };
}

// 10) WALK_DOG — Adorable articulated 3D golden dog on a live taut 3D leash!
// SIGNATURE REACTION: The instant the NPC is shot, the 3D dog LEAPS SKY-HIGH in shock ("GÂU!! ❗")!
function buildWalkDogVignette(slot) {
  const m = getMats();
  const g = new THREE.Group();
  g.position.set(slot.x, 0, slot.z);

  const dogFur = new THREE.MeshStandardMaterial({ color: 0xd99b43, roughness: 0.86 });
  const dogCream = new THREE.MeshStandardMaterial({ color: 0xf4e3be, roughness: 0.88 });
  const dogDark = new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.25 });
  const thermalMats = [dogFur, dogCream];

  const dogRoot = new THREE.Group();
  g.add(dogRoot);
  const dogBody = new THREE.Group();
  dogBody.position.y = 0.44;
  dogRoot.add(dogBody);

  // Expressive organic 3D Golden Shiba / Village Dog ("chó vàng")!
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.44, 8, 12), dogFur);
  torso.rotation.x = Math.PI / 2; torso.castShadow = true; dogBody.add(torso);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.175, 10, 8), dogCream);
  chest.position.set(0, -0.02, 0.22); dogBody.add(chest);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.028, 6, 14), m.leashRed);
  collar.position.set(0, 0.08, 0.28); collar.rotation.x = Math.PI * 0.28; dogBody.add(collar);
  const collarTag = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), m.goldPaint);
  collarTag.position.set(0, -0.03, 0.36); dogBody.add(collarTag);

  const head = new THREE.Group();
  head.position.set(0, 0.20, 0.36);
  dogBody.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), dogFur);
  skull.castShadow = true; head.add(skull);
  const snout = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.11, 6, 8), dogCream);
  snout.rotation.x = Math.PI / 2; snout.position.set(0, -0.03, 0.14); head.add(snout);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), dogDark);
  nose.position.set(0, -0.01, 0.22); head.add(nose);
  const ears = [];
  [-0.09, 0.09].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.13, 6), dogFur);
    ear.position.set(ex, 0.13, -0.01); ear.rotation.z = ex < 0 ? 0.28 : -0.28; head.add(ear); ears.push(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), dogDark);
    eye.position.set(ex * 0.72, 0.04, 0.115); head.add(eye);
  });

  // Wagging curled tail
  const tail = new THREE.Group();
  tail.position.set(0, 0.08, -0.32); dogBody.add(tail);
  const tailMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.24, 6, 8), dogFur);
  tailMesh.position.set(0, 0.12, -0.06); tailMesh.rotation.x = -0.58; tail.add(tailMesh);

  // 4 articulated trotting legs flush with ground at y = 0!
  const legs = [];
  [[-0.10, 0.20, 0], [0.10, 0.20, 1], [-0.10, -0.20, 1], [0.10, -0.20, 0]].forEach(([lx, lz, ph]) => {
    const leg = new THREE.Group();
    leg.position.set(lx, -0.08, lz);
    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.26, 6, 8), dogFur);
    limb.position.y = -0.16; limb.castShadow = true; leg.add(limb);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), dogCream);
    paw.scale.set(1, 0.65, 1.3); paw.position.set(0, -0.33, 0.02); leg.add(paw);
    dogBody.add(leg); legs.push({ leg, ph });
  });

  // 3D Taut Red Leash updated smoothly between NPC's hand & dog collar!
  const leash = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.0, 6), m.leashRed);
  g.add(leash);

  // Comic startled "GÂU!! ❗" bubble (appears ONLY the instant the NPC gets shot & the dog leaps!)
  const shout = new THREE.Sprite(new THREE.SpriteMaterial({
    map: sharedDogShoutTex, transparent: true, opacity: 1, depthTest: false
  }));
  shout.visible = false;
  shout.scale.set(1.65, 0.66, 1);
  g.add(shout);

  // Live walker state so both NPC & dog stroll gently together in sync!
  const walkState = { x: 0, dir: 1, startled: false, shockT: 0, walkPhase: 0 };
  const pHand = new THREE.Vector3(), pCollar = new THREE.Vector3(), pMid = new THREE.Vector3(), upV = new THREE.Vector3(0, 1, 0);

  return {
    group: g,
    obstacles: [],
    thermalMats,
    actorCfg: {
      type: "walk_dog", x: slot.x, y: 0, z: slot.z, yaw: Math.PI * 0.5,
      walkState, baseX: slot.x, baseZ: slot.z
    },
    onActorHit() {
      walkState.startled = true;
      walkState.shockT = 0;
      leash.visible = false;
      shout.visible = true;
    },
    update(dt, elapsed) {
      if (!walkState.startled) {
        // Gentle scenic dog walk back and forth along a 2.6m lane!
        const spd = 0.72;
        walkState.x += walkState.dir * spd * dt;
        if (walkState.x > 1.35) { walkState.x = 1.35; walkState.dir = -1; }
        if (walkState.x < -1.35) { walkState.x = -1.35; walkState.dir = 1; }
        walkState.walkPhase += dt * 7.8;

        // Dog trots cheerfully slightly ahead & in front (+z) of the owner!
        const dogX = walkState.x + walkState.dir * 0.88;
        const dogZ = 0.58;
        dogRoot.position.set(dogX, 0, dogZ);
        dogRoot.rotation.set(0, walkState.dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 0);
        dogBody.position.y = 0.44 + Math.abs(Math.sin(walkState.walkPhase)) * 0.045;
        dogBody.rotation.set(0, 0, 0);
        tail.rotation.z = Math.sin(elapsed * 12) * 0.55;
        head.rotation.x = Math.sin(elapsed * 3.2) * 0.12;
        legs.forEach(({ leg, ph }) => {
          leg.rotation.x = Math.sin(walkState.walkPhase + ph * Math.PI) * 0.65;
        });

        // Update 3D taut leash from owner's left hand to dog's red collar!
        pHand.set(walkState.x + walkState.dir * 0.16, 1.05, 0.22);
        pCollar.set(dogX + walkState.dir * 0.25, 0.54, dogZ);
        pMid.copy(pHand).add(pCollar).multiplyScalar(0.5);
        const len = pHand.distanceTo(pCollar);
        leash.position.copy(pMid);
        leash.scale.set(1, Math.max(0.1, len), 1);
        leash.quaternion.setFromUnitVectors(upV, pCollar.clone().sub(pHand).normalize());
      } else {
        // STARTLED SKY-HIGH COMIC JUMP WHEN OWNER IS SHOT!!
        walkState.shockT += dt;
        const t = walkState.shockT;
        const jump1 = t < 0.78 ? Math.sin((t / 0.78) * Math.PI) * 1.78 : 0;
        const jump2 = t >= 0.78 && t < 1.34 ? Math.sin(((t - 0.78) / 0.56) * Math.PI) * 0.82 : 0;
        const jump3 = t >= 1.34 && t < 1.74 ? Math.sin(((t - 1.34) / 0.40) * Math.PI) * 0.34 : 0;
        const jumpH = jump1 + jump2 + jump3;

        dogRoot.position.y = jumpH;
        // Mid-air panicked nose-up arch + frantic pedaling paws + flapping ears!
        dogBody.position.y = 0.44;
        dogBody.rotation.x = jumpH > 0.08 ? -0.46 - Math.sin(t * 16) * 0.20 : 0;
        dogBody.rotation.z = jumpH > 0.08 ? Math.sin(t * 22) * 0.28 : 0;
        legs.forEach(({ leg, ph }) => {
          leg.rotation.x = Math.sin(t * 34 + ph * Math.PI) * (jumpH > 0.08 ? 1.25 : 0.22);
        });
        ears.forEach((e, i) => { e.rotation.z = (i === 0 ? 1 : -1) * (0.82 + Math.sin(t * 26) * 0.3); });
        tail.rotation.z = Math.sin(t * 28) * 0.85;

        // Pop big bright comic "GÂU!! ❗" shout bubble above startled jumping dog!
        shout.position.set(dogRoot.position.x, dogRoot.position.y + 1.32, dogRoot.position.z);
        const pop = Math.min(1, t * 7.5) * (1 + Math.sin(t * 18) * 0.06);
        shout.scale.set(2.15 * pop, 0.86 * pop, 1);
      }
    }
  };
}

// 11) BATHE_CAT — Bubbly round washbasin + wide-eyed 3D tabby cat with soap crown & floating bubbles!
function buildBatheCatVignette(slot) {
  const m = getMats();
  const g = new THREE.Group();
  g.position.set(slot.x, 0, slot.z);

  const catOrange = new THREE.MeshStandardMaterial({ color: 0xe68a38, roughness: 0.84 });
  const catWhite = new THREE.MeshStandardMaterial({ color: 0xfff4e0, roughness: 0.88 });
  const catEye = new THREE.MeshStandardMaterial({ color: 0x162018, roughness: 0.12 });
  const thermalMats = [catOrange, catWhite];

  // Round turquoise washbasin tub at front (+0.62z)
  const tub = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.42, 0.34, 18), m.tubBlue);
  tub.position.set(0, 0.17, 0.62); tub.castShadow = true; g.add(tub);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.04, 18), m.waterBlue);
  water.position.set(0, 0.31, 0.62); g.add(water);

  // Fluffy 3D white soap foam mounds filling the tub!
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    const r = 0.16 + (i % 3) * 0.11;
    const fm = new THREE.Mesh(new THREE.SphereGeometry(0.11 + (i % 2) * 0.04, 8, 8), m.foam);
    fm.position.set(Math.cos(a) * r, 0.34 + (i % 2) * 0.04, 0.62 + Math.sin(a) * r); g.add(fm);
  }

  // Adorable wide-eyed 3D orange cat sitting right in the bubbles!
  const cat = new THREE.Group();
  cat.position.set(0, 0.34, 0.62);
  g.add(cat);
  const cBody = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), catOrange);
  cBody.scale.set(0.95, 1.15, 0.95); cBody.position.y = 0.14; cat.add(cBody);
  const cHead = new THREE.Group();
  cHead.position.set(0, 0.36, 0.04); cat.add(cHead);
  const cSkull = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10), catOrange);
  cHead.add(cSkull);
  const cMuz = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), catWhite);
  cMuz.position.set(0, -0.03, 0.10); cHead.add(cMuz);
  [-0.08, 0.08].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.11, 5), catOrange);
    ear.position.set(ex, 0.13, 0); ear.rotation.z = ex < 0 ? 0.25 : -0.25; cHead.add(ear);
    const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), catWhite);
    eyeW.position.set(ex * 0.62, 0.03, 0.11); cHead.add(eyeW);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.021, 8, 8), catEye);
    pupil.position.set(ex * 0.62, 0.03, 0.136); cHead.add(pupil);
  });
  // Funny soap-foam bubble hat right on the cat's head!
  const foamHat = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), m.foam);
  foamHat.scale.set(1.3, 0.7, 1.1); foamHat.position.set(0, 0.14, 0.02); cHead.add(foamHat);
  const cTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.28, 6, 8), catOrange);
  cTail.position.set(0.22, 0.18, -0.14); cTail.rotation.z = -0.55; cat.add(cTail);

  // Shampoo bottle + yellow rubber ducky beside the basin!
  const sham = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.24, 8), m.redPaint);
  sham.position.set(0.68, 0.12, 0.52); g.add(sham);
  const duck = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), m.towelGold);
  duck.position.set(-0.62, 0.075, 0.62); g.add(duck);

  // Floating translucent soap bubbles rising from the cat bath!
  const bubbles = [];
  for (let i = 0; i < 9; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.042 + (i % 3) * 0.018, 8, 8), m.bubble);
    b.userData = { bx: (Math.random() - 0.5) * 0.65, bz: 0.62 + (Math.random() - 0.5) * 0.45, ph: Math.random() };
    g.add(b); bubbles.push(b);
  }
  let startled = false;
  let shockT = 0;

  return {
    group: g,
    obstacles: [{ x: slot.x, z: slot.z + 0.62, r: 0.72 }],
    thermalMats,
    actorCfg: { type: "bathe_cat", x: slot.x, y: 0, z: slot.z - 0.12, yaw: 0.05 },
    onActorHit() { startled = true; shockT = 0; },
    update(dt, elapsed) {
      cHead.rotation.y = Math.sin(elapsed * 2.8 + slot.x) * 0.28;
      cTail.rotation.z = -0.55 + Math.sin(elapsed * 6.5) * 0.25;
      if (startled) {
        shockT += dt;
        const hop = shockT < 0.65 ? Math.sin((shockT / 0.65) * Math.PI) * 0.85 : 0;
        cat.position.y = 0.34 + hop;
      }
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        b.userData.ph = (b.userData.ph + dt * 0.38) % 1;
        b.position.set(b.userData.bx + Math.sin(elapsed * 2.4 + i) * 0.14, 0.48 + b.userData.ph * 1.45, b.userData.bz);
      }
    }
  };
}

// 12) CAFE_SIT — Sidewalk café bistro table, high striped patio umbrella (ZERO occlusion!), steaming coffee!
function buildCafeSitVignette(slot) {
  const m = getMats();
  const g = new THREE.Group();
  g.position.set(slot.x, 0, slot.z);

  const compact = !!slot.compact;
  const tblX = compact ? 0.26 : 0.38;
  // Round marble bistro table
  const tBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.05, 12), m.darkMetal);
  tBase.position.set(tblX, 0.025, 0.44); g.add(tBase);
  const tStem = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.72, 8), m.darkMetal);
  tStem.position.set(tblX, 0.38, 0.44); g.add(tStem);
  const tTop = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 16), m.marble);
  tTop.position.set(tblX, 0.76, 0.44); tTop.castShadow = true; g.add(tTop);
  // Iced coffee cup + saucer on table
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.02, 12), m.ceramic);
  saucer.position.set(tblX - 0.06, 0.79, 0.44); g.add(saucer);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.14, 10), m.ceramic);
  cup.position.set(tblX - 0.06, 0.87, 0.44); g.add(cup);

  // Classic sidewalk café chair
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 14), m.wood);
  seat.position.set(0, 0.50, -0.14); g.add(seat);
  const cBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.54, 0.05), m.darkMetal);
  cBack.position.set(0, 0.79, -0.38); g.add(cBack);
  [[-0.20, -0.34], [0.20, -0.34], [-0.20, 0.04], [0.20, 0.04]].forEach(([lx, lz]) => {
    const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.50, 6), m.darkMetal);
    lg.position.set(lx, 0.25, lz); g.add(lg);
  });

  // Red-and-cream striped patio umbrella mounted behind-left HIGH UP (y = 2.75m) so face & Hanzi stay 100% clear!
  const umbX = compact ? -0.52 : -0.78;
  const uPole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 2.75, 8), m.wood);
  uPole.position.set(umbX, 1.375, -0.56); g.add(uPole);
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(compact ? 1.02 : 1.25, 0.42, 12, 1, true), m.umbrella);
  canopy.position.set(umbX + 0.16, 2.86, -0.45); canopy.rotation.z = -0.14; canopy.castShadow = true; g.add(canopy);

  // Gentle coffee steam wisps rising from cup
  const steam = [];
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sharedSteamTex, transparent: true, opacity: 0.35, depthWrite: false }));
    sp.userData = { ph: i / 3 };
    g.add(sp); steam.push(sp);
  }

  return {
    group: g,
    obstacles: [{ x: slot.x, z: slot.z, r: compact ? 0.95 : 1.25 }],
    actorCfg: {
      type: "cafe_sit", x: slot.x, y: 0.04, z: slot.z - 0.12, yaw: slot.yaw * 0.4 + 0.15,
      seatedStayOnHit: true
    },
    update(dt, elapsed) {
      for (let i = 0; i < steam.length; i++) {
        const s = steam[i];
        s.userData.ph = (s.userData.ph + dt * 0.45) % 1;
        s.position.set(tblX - 0.06 + Math.sin(elapsed * 2 + i) * 0.05, 0.96 + s.userData.ph * 0.52, 0.44);
        s.scale.setScalar(0.14 + s.userData.ph * 0.22);
        s.material.opacity = Math.sin(s.userData.ph * Math.PI) * 0.38;
      }
    }
  };
}

// 13) WINDOW_PEEK — Solid 2-story building wall with open upper window; ONLY upper torso & head visible inside window!
function buildWindowPeekVignette(slot, stageId) {
  const m = getMats();
  const g = new THREE.Group();
  g.position.set(slot.x, 0, slot.z);

  const wallMat = stageId === 3 ? m.wallSand : stageId === 2 ? m.wallBrick : m.wallOchre;
  const shutMat = stageId === 3 ? m.wood : stageId === 2 ? m.ceramic : m.shutterGreen;

  // Solid opaque lower front wall (y = 0..2.12m) — completely hides NPC's legs below waist!
  const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(2.64, 2.12, 0.28), wallMat);
  lowerWall.position.set(0, 1.06, 0.14); lowerWall.castShadow = true; lowerWall.receiveShadow = true; g.add(lowerWall);
  // Left & right piers framing open window (window opening: x ∈ [-0.58..+0.58], y ∈ [2.12..3.36])
  [-0.95, 0.95].forEach((px) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.74, 1.24, 0.28), wallMat);
    pier.position.set(px, 2.74, 0.14); pier.castShadow = true; g.add(pier);
  });
  // Top header wall & eaves cornice above window
  const header = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.72, 0.28), wallMat);
  header.position.set(0, 3.72, 0.14); header.castShadow = true; g.add(header);
  const eaves = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.18, 1.65), m.roofTile);
  eaves.position.set(0, 4.12, -0.45); eaves.rotation.x = 0.18; g.add(eaves);

  // Dark room enclosure behind front wall so player never sees NPC legs from the sides!
  const roomBack = new THREE.Mesh(new THREE.BoxGeometry(2.60, 4.04, 0.14), m.interiorDark);
  roomBack.position.set(0, 2.02, -1.25); g.add(roomBack);
  [-1.26, 1.26].forEach((sx) => {
    const sideW = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.04, 1.38), wallMat);
    sideW.position.set(sx, 2.02, -0.58); sideW.castShadow = true; g.add(sideW);
  });

  // Wooden window sill + blooming flower box + twin latched-open shutters!
  const sill = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.12, 0.42), m.wood);
  sill.position.set(0, 2.12, 0.22); g.add(sill);
  const fBox = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.22, 0.24), m.woodLight);
  fBox.position.set(0, 1.96, 0.36); g.add(fBox);
  [-0.36, -0.12, 0.14, 0.36].forEach((fx, i) => {
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.085, 7, 7), i % 2 === 0 ? m.fruitRed : m.towelGold);
    fl.position.set(fx, 2.11, 0.38); g.add(fl);
  });
  [-0.78, 0.78].forEach((sx) => {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.22, 0.06), shutMat);
    sh.position.set(sx, 2.74, 0.30); sh.rotation.y = sx < 0 ? 0.24 : -0.24; g.add(sh);
  });

  return {
    group: g,
    obstacles: [{ x: slot.x, z: slot.z - 0.5, r: 1.65 }],
    actorCfg: {
      type: "window_peek", x: slot.x, y: 1.24, z: slot.z - 0.22, yaw: 0.0,
      elevated: true, windowOnly: true, seatedStayOnHit: true
    },
    update() {}
  };
}

// 14) RIDE_CAMEL — Articulated organic 3D desert camel with ornate saddle & reins in Stage 3 Egypt!
function buildRideCamelVignette(slot) {
  const m = getMats();
  const g = new THREE.Group();
  const minX = Math.max(-9.2, slot.x - 1.55);
  const maxX = Math.min(9.2, slot.x + 1.55);
  const waypoints = [
    new THREE.Vector3(minX, 0, slot.z),
    new THREE.Vector3(maxX, 0, slot.z + 0.55)
  ];
  const camel = createArticulatedCamel(1.02, [slot.x, 0, slot.z], waypoints);
  g.add(camel.root);

  // Decorative 3D leather reins looping from camel neck/head back to saddle pommel!
  const reinMat = m.wood;
  [-0.14, 0.14].forEach((rx) => {
    const rein = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.92, 6), reinMat);
    rein.position.set(rx, 0.58, 0.55); rein.rotation.x = Math.PI * 0.38;
    camel.bodyPivot.add(rein);
  });

  let stopped = false;
  return {
    group: g,
    obstacles: [],
    camel,
    actorCfg: {
      type: "ride_camel", anchorObj: camel.saddleAnchor, x: slot.x, y: 1.9, z: slot.z, yaw: 0,
      elevated: true, seatedStayOnHit: true
    },
    onActorHit() { stopped = true; },
    setThermalMode(on) { camel.setThermalMode(on); },
    update(dt, elapsed) {
      camel.update(stopped ? dt * 0.06 : dt, elapsed, [], []);
    }
  };
}

// 15) SELFIE_POSE — Stylish tourist backpack at feet + NPC holding extended 3D selfie stick + camera flash!
function buildSelfiePoseVignette(slot) {
  const m = getMats();
  const g = new THREE.Group();
  g.position.set(slot.x, 0, slot.z);

  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.48, 0.24), m.redPaint);
  pack.position.set(-0.68, 0.24, -0.15); pack.castShadow = true; g.add(pack);
  const flashLight = new THREE.PointLight(0xffffff, 0, 5.5, 2.0);
  flashLight.position.set(0.35, 1.85, 0.65); g.add(flashLight);

  return {
    group: g,
    obstacles: [{ x: slot.x - 0.68, z: slot.z - 0.15, r: 0.45 }],
    actorCfg: { type: "selfie_pose", x: slot.x, y: 0, z: slot.z, yaw: slot.yaw * 0.4 - 0.18 },
    update(_dt, elapsed) {
      const cyc = (elapsed * 0.55 + Math.abs(slot.x)) % 2.4;
      flashLight.intensity = cyc < 0.10 ? 5.5 : 0;
    }
  };
}

// 16) YOGA_STRETCH — Vibrant rolled-out 3D yoga mat + water bottle + NPC doing zen overhead stretches!
function buildYogaStretchVignette(slot) {
  const m = getMats();
  const g = new THREE.Group();
  g.position.set(slot.x, 0, slot.z);

  const mat = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.032, 0.72), m.yogaMat);
  mat.position.y = 0.016; mat.receiveShadow = true; g.add(mat);
  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 8), m.tubBlue);
  bottle.position.set(0.75, 0.12, 0.22); g.add(bottle);

  return {
    group: g,
    obstacles: [],
    actorCfg: { type: "yoga_stretch", x: slot.x, y: 0.03, z: slot.z, yaw: slot.yaw * 0.3 },
    update() {}
  };
}

// 17) STREET_GUITAR — Open velvet guitar case with gold tips at feet + NPC playing acoustic 3D guitar!
function buildStreetGuitarVignette(slot) {
  const m = getMats();
  const g = new THREE.Group();
  g.position.set(slot.x, 0, slot.z);

  const gCase = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.12, 0.38), m.darkMetal);
  gCase.position.set(0.12, 0.06, 0.76); g.add(gCase);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.34, 0.05), m.redPaint);
  lid.position.set(0.12, 0.24, 0.58); lid.rotation.x = -0.35; g.add(lid);
  [-0.18, 0.05, 0.22].forEach((cx) => {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 8), m.goldPaint);
    coin.position.set(0.12 + cx, 0.13, 0.76); g.add(coin);
  });

  return {
    group: g,
    obstacles: [{ x: slot.x + 0.12, z: slot.z + 0.76, r: 0.55 }],
    actorCfg: { type: "street_guitar", x: slot.x, y: 0, z: slot.z, yaw: slot.yaw * 0.4 + 0.14 },
    update() {}
  };
}

// 18) BARBECUE_GRILL — Sizzling charcoal street BBQ stand with glowing coals, skewers & billowing tasty smoke!
function buildBarbecueVignette(slot) {
  const m = getMats();
  const g = new THREE.Group();
  g.position.set(slot.x, 0, slot.z);

  // 4 metal legs + rectangular charcoal grill box in front (+0.62z)
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.24, 0.48), m.darkMetal);
  box.position.set(0, 0.86, 0.62); box.castShadow = true; g.add(box);
  [[-0.48, 0.42], [0.48, 0.42], [-0.48, 0.82], [0.48, 0.82]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.78, 6), m.darkMetal);
    leg.position.set(lx, 0.39, lz); g.add(leg);
  });
  const coals = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.38), m.ember);
  coals.rotation.x = -Math.PI / 2; coals.position.set(0, 0.99, 0.62); g.add(coals);
  // Sizzling skewered kebabs lined across grate!
  [-0.32, -0.10, 0.12, 0.34].forEach((kx) => {
    const sk = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.26, 6, 6), m.wood);
    sk.rotation.x = Math.PI / 2; sk.position.set(kx, 1.03, 0.62); g.add(sk);
  });
  const glow = new THREE.PointLight(0xff5e1a, 2.2, 5.5, 2.0);
  glow.position.set(0, 1.25, 0.62); g.add(glow);

  // Rising BBQ smoke wisps
  const smoke = [];
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sharedSteamTex, color: 0xe6e8ec, transparent: true, opacity: 0.45, depthWrite: false }));
    sp.userData = { ph: i / 6, bx: (Math.random() - 0.5) * 0.72 };
    g.add(sp); smoke.push(sp);
  }

  return {
    group: g,
    obstacles: [{ x: slot.x, z: slot.z + 0.62, r: 0.78 }],
    actorCfg: { type: "barbecue_grill", x: slot.x, y: 0, z: slot.z - 0.05, yaw: 0.06 },
    update(dt, elapsed) {
      glow.intensity = 1.9 + Math.sin(elapsed * 11 + slot.x) * 0.55;
      for (let i = 0; i < smoke.length; i++) {
        const s = smoke[i];
        s.userData.ph = (s.userData.ph + dt * 0.52) % 1;
        s.position.set(s.userData.bx + Math.sin(elapsed * 2.2 + i) * 0.14, 1.08 + s.userData.ph * 1.45, 0.62);
        s.scale.setScalar(0.24 + s.userData.ph * 0.65);
        s.material.opacity = Math.sin(s.userData.ph * Math.PI) * 0.46;
      }
    }
  };
}

const BUILDERS = {
  shower: buildShowerVignette,
  climb_tree: buildClimbTreeVignette,
  hang_tower: buildHangTowerVignette,
  read_paper: buildReadPaperVignette,
  eat_bread: buildEatBreadVignette,
  fire_dance: buildFireDanceVignette,
  peel_fruit: buildPeelFruitVignette,
  parked_car: buildParkedCarVignette,
  rev_moto: buildRevMotoVignette,
  walk_dog: buildWalkDogVignette,
  bathe_cat: buildBatheCatVignette,
  cafe_sit: buildCafeSitVignette,
  window_peek: buildWindowPeekVignette,
  ride_camel: buildRideCamelVignette,
  selfie_pose: buildSelfiePoseVignette,
  yoga_stretch: buildYogaStretchVignette,
  street_guitar: buildStreetGuitarVignette,
  barbecue_grill: buildBarbecueVignette
};

// ============================================================
// PUBLIC VIGNETTE MANAGER
// ============================================================
export function createVignetteManager(scene) {
  let root = new THREE.Group();
  root.name = "VignettesRoot";
  scene.add(root);

  let entries = [];
  let obstacles = [];
  let thermalOn = false;

  function clear() {
    if (root) {
      scene.remove(root);
      disposeSceneGroup(root);
    }
    root = new THREE.Group();
    root.name = "VignettesRoot";
    scene.add(root);
    entries = [];
    obstacles = [];
  }

  return {
    clear,
    getObstacles() { return obstacles; },
    setupMission(q, candidates) {
      clear();
      if (!q || q.chaseMode || !candidates || candidates.length === 0) return;
      const types = MISSION_VIGNETTES[q.id];
      if (!types || types.length === 0) return;

      const slots = getMissionSlots(q, candidates.length);
      candidates.forEach((actor, idx) => {
        const type = types[idx % types.length];
        const slot = slots[idx % slots.length];
        const builder = BUILDERS[type];
        if (!builder) return;
        const built = builder(slot, q.stage);
        root.add(built.group);
        if (built.obstacles) obstacles.push(...built.obstacles);
        entries.push({ actorIndex: actor.actorIndex, type, built });
        actor.setVignette(built.actorCfg);
      });
      if (thermalOn) this.setThermalMode(true);
    },
    notifyActorHit(actorIndex) {
      for (let i = 0; i < entries.length; i++) {
        if (entries[i].actorIndex === actorIndex) {
          if (entries[i].built.onActorHit) entries[i].built.onActorHit();
          return entries[i].type;
        }
      }
      return null;
    },
    setThermalMode(on) {
      thermalOn = !!on;
      for (let i = 0; i < entries.length; i++) {
        const b = entries[i].built;
        if (b.setThermalMode) b.setThermalMode(thermalOn);
        if (b.thermalMats) {
          b.thermalMats.forEach((mat) => {
            if (!mat.emissive) return;
            if (thermalOn) { mat.emissive.setHex(0xff741c); mat.emissiveIntensity = 1.15; }
            else { mat.emissive.setHex(0x000000); mat.emissiveIntensity = 0; }
          });
        }
      }
    },
    update(dt, elapsed) {
      for (let i = 0; i < entries.length; i++) {
        if (entries[i].built.update) entries[i].built.update(dt, elapsed);
      }
    }
  };
}

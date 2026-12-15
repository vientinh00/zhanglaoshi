import * as THREE from "three";

// ============================================================
// LIGHTWEIGHT SHARED ENVIRONMENT KIT (ZERO PHOTO PLANES · HIGH FPS · CACHED PBR!)
// All materials & textures are created once and shared cleanly across all 30 true-3D landmarks
// so GPU memory stays minimal and mission switching is instant.
// ============================================================

let sharedKit = null;

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTex(w, h, fn, rx = 1, ry = 1, srgb = true) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  fn(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function getSceneKit() {
  if (sharedKit) return sharedKit;

  // Shared lightweight procedural textures (256x256 for super-fast load & low VRAM!)
  const brickTex = makeTex(256, 256, (ctx, w, h) => {
    const r = mulberry32(11);
    ctx.fillStyle = "#59483d"; ctx.fillRect(0, 0, w, h);
    const rows = 12, rh = h / rows, cols = 6, cw = w / cols;
    for (let y = 0; y < rows; y++) {
      const off = (y % 2) * (cw * 0.5);
      for (let x = -1; x <= cols; x++) {
        const v = Math.floor(r() * 28);
        ctx.fillStyle = `rgb(${144 + v},${96 + Math.floor(v * 0.7)},${72 + Math.floor(v * 0.5)})`;
        ctx.fillRect(x * cw + off + 2, y * rh + 2, cw - 4, rh - 4);
      }
    }
  }, 4, 2);

  const stoneBlockTex = makeTex(256, 256, (ctx, w, h) => {
    const r = mulberry32(22);
    ctx.fillStyle = "#5a5a56"; ctx.fillRect(0, 0, w, h);
    const rows = 8, rh = h / rows, cols = 5, cw = w / cols;
    for (let y = 0; y < rows; y++) {
      const off = (y % 2) * (cw * 0.5);
      for (let x = -1; x <= cols; x++) {
        const v = 132 + Math.floor(r() * 38);
        ctx.fillStyle = `rgb(${v + 4},${v + 2},${v - 4})`;
        ctx.fillRect(x * cw + off + 2, y * rh + 2, cw - 4, rh - 4);
      }
    }
  }, 3, 2);

  const sandStrataTex = makeTex(256, 256, (ctx, w, h) => {
    const r = mulberry32(33);
    const pal = ["#b85d38", "#c97446", "#9a4629", "#d48d57", "#7e3a25", "#cc7e4a"];
    let y = 0;
    while (y < h) {
      const bh = 8 + Math.floor(r() * 22);
      ctx.fillStyle = pal[Math.floor(r() * pal.length)];
      ctx.fillRect(0, y, w, bh);
      ctx.fillStyle = "rgba(38,16,10,0.22)";
      ctx.fillRect(0, y + bh - 2, w, 2);
      y += bh;
    }
  }, 3, 2);

  const egyptStoneTex = makeTex(256, 256, (ctx, w, h) => {
    const r = mulberry32(44);
    ctx.fillStyle = "#8f754c"; ctx.fillRect(0, 0, w, h);
    const rows = 10, rh = h / rows, cols = 6, cw = w / cols;
    for (let y = 0; y < rows; y++) {
      const off = (y % 2) * (cw * 0.5);
      for (let x = -1; x <= cols; x++) {
        const v = Math.floor(r() * 26);
        ctx.fillStyle = `rgb(${198 + v},${168 + v},${116 + Math.floor(v * 0.7)})`;
        ctx.fillRect(x * cw + off + 2, y * rh + 2, cw - 4, rh - 4);
      }
    }
  }, 4, 4);

  const rockMossTex = makeTex(256, 256, (ctx, w, h) => {
    const r = mulberry32(55);
    ctx.fillStyle = "#4c544b"; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 360; i++) {
      const green = r() > 0.55;
      const v = 50 + Math.floor(r() * 64);
      ctx.fillStyle = green ? `rgb(${v - 14},${v + 24},${v - 16})` : `rgb(${v + 18},${v + 16},${v + 14})`;
      ctx.fillRect(r() * w, r() * h, 8 + r() * 22, 6 + r() * 16);
    }
  }, 3, 2);

  const glassTowerTex = makeTex(256, 256, (ctx, w, h) => {
    const r = mulberry32(66);
    ctx.fillStyle = "#1c2738"; ctx.fillRect(0, 0, w, h);
    for (let y = 8; y < h; y += 16) {
      for (let x = 6; x < w; x += 14) {
        const lit = r() > 0.58;
        ctx.fillStyle = lit ? (r() > 0.5 ? "#8ec4e6" : "#f5dca0") : "#28384e";
        ctx.fillRect(x, y, 9, 10);
      }
    }
  }, 2, 4);

  const plazaTex = makeTex(256, 256, (ctx, w, h) => {
    const r = mulberry32(77);
    ctx.fillStyle = "#7e7c76"; ctx.fillRect(0, 0, w, h);
    const n = 8, s = w / n;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const v = 166 + Math.floor(r() * 24);
        ctx.fillStyle = `rgb(${v + 3},${v + 1},${v - 3})`;
        ctx.fillRect(x * s + 2, y * s + 2, s - 4, s - 4);
      }
    }
  }, 14, 14);

  const sandFloorTex = makeTex(256, 256, (ctx, w, h) => {
    const r = mulberry32(88);
    ctx.fillStyle = "#d5b178"; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 480; i++) {
      const v = Math.floor(r() * 28);
      ctx.fillStyle = r() > 0.5 ? `rgba(242,216,162,0.22)` : `rgba(148,110,60,0.18)`;
      ctx.fillRect(r() * w, r() * h, 18 + r() * 44, 3 + r() * 6);
    }
  }, 10, 10);

  const m = {
    brick: new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.90 }),
    stoneBlock: new THREE.MeshStandardMaterial({ map: stoneBlockTex, roughness: 0.88 }),
    graniteLight: new THREE.MeshStandardMaterial({ map: stoneBlockTex, color: 0xcfd2d4, roughness: 0.86 }),
    graniteDark: new THREE.MeshStandardMaterial({ map: stoneBlockTex, color: 0x6f7378, roughness: 0.92 }),
    marbleWhite: new THREE.MeshStandardMaterial({ color: 0xedeae2, roughness: 0.42, metalness: 0.05 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xadb0b2, roughness: 0.88 }),
    sandStrata: new THREE.MeshStandardMaterial({ map: sandStrataTex, roughness: 0.93 }),
    egyptStone: new THREE.MeshStandardMaterial({ map: egyptStoneTex, roughness: 0.90 }),
    egyptSand: new THREE.MeshStandardMaterial({ map: sandFloorTex, roughness: 0.95 }),
    egyptCap: new THREE.MeshStandardMaterial({ color: 0xe6d7b4, roughness: 0.82 }),
    karstRock: new THREE.MeshStandardMaterial({ map: rockMossTex, roughness: 0.94 }),
    karstDark: new THREE.MeshStandardMaterial({ map: rockMossTex, color: 0x7b9882, roughness: 0.94 }),
    foliageDeep: new THREE.MeshStandardMaterial({ color: 0x264822, roughness: 0.88 }),
    foliageMid: new THREE.MeshStandardMaterial({ color: 0x3b6c2c, roughness: 0.86 }),
    foliageBright: new THREE.MeshStandardMaterial({ color: 0x699438, roughness: 0.84 }),
    riceGold: new THREE.MeshStandardMaterial({ color: 0xb99a3a, roughness: 0.88 }),
    bark: new THREE.MeshStandardMaterial({ color: 0x4b3828, roughness: 0.94 }),
    goldTile: new THREE.MeshStandardMaterial({ color: 0xd99b2a, roughness: 0.48, metalness: 0.25 }),
    jadeTile: new THREE.MeshStandardMaterial({ color: 0x1f6b52, roughness: 0.46, metalness: 0.20 }),
    redTile: new THREE.MeshStandardMaterial({ color: 0xa83b2c, roughness: 0.78 }),
    darkRoof: new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.88 }),
    ochreWall: new THREE.MeshStandardMaterial({ color: 0xdfa94b, roughness: 0.88 }),
    creamWall: new THREE.MeshStandardMaterial({ color: 0xe5dccb, roughness: 0.86 }),
    woodDark: new THREE.MeshStandardMaterial({ color: 0x3a2518, roughness: 0.80 }),
    woodWarm: new THREE.MeshStandardMaterial({ color: 0x7c5434, roughness: 0.82 }),
    redLacquer: new THREE.MeshStandardMaterial({ color: 0xb52424, roughness: 0.52 }),
    goldenGateRed: new THREE.MeshStandardMaterial({ color: 0xc03b26, roughness: 0.46, metalness: 0.52 }),
    copperVerdigris: new THREE.MeshStandardMaterial({ color: 0x6ea897, roughness: 0.52, metalness: 0.34 }),
    goldBright: new THREE.MeshStandardMaterial({ color: 0xf4c44e, roughness: 0.28, metalness: 0.82 }),
    steelDark: new THREE.MeshStandardMaterial({ color: 0x3a4048, roughness: 0.48, metalness: 0.72 }),
    glassTower: new THREE.MeshStandardMaterial({ map: glassTowerTex, roughness: 0.32, metalness: 0.62 }),
    plazaFloor: new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.85 }),
    waterEmerald: new THREE.MeshStandardMaterial({ color: 0x1d6b66, roughness: 0.14, metalness: 0.55 }),
    waterBlue: new THREE.MeshStandardMaterial({ color: 0x1d5885, roughness: 0.14, metalness: 0.58 }),
    waterMekong: new THREE.MeshStandardMaterial({ color: 0x8d7247, roughness: 0.18, metalness: 0.38 }),
    waterDark: new THREE.MeshStandardMaterial({ color: 0x14242c, roughness: 0.12, metalness: 0.68 }),
    waterPoolMirror: new THREE.MeshStandardMaterial({ color: 0x5c8ab5, roughness: 0.08, metalness: 0.78 }),
    waterfallFoam: new THREE.MeshStandardMaterial({ color: 0xedf7fa, emissive: new THREE.Color(0x3a5258), emissiveIntensity: 0.35, roughness: 0.65 }),
    whitePaint: new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.55 }),
    neonPink: new THREE.MeshBasicMaterial({ color: 0xe84a8a }),
    neonCyan: new THREE.MeshBasicMaterial({ color: 0x38d8f0 }),
    neonGold: new THREE.MeshBasicMaterial({ color: 0xf6c453 }),
    lanternGlow: new THREE.MeshBasicMaterial({ color: 0xffb347 }),
    darkVoid: new THREE.MeshBasicMaterial({ color: 0x100e0d })
  };

  // Mark all shared materials so scene disposal NEVER destroys them!
  Object.values(m).forEach((mat) => { mat.userData.shared = true; });
  sharedKit = { m, mulberry32 };
  return sharedKit;
}

// Safely dispose per-scene BufferGeometries when leaving a mission (ZERO GPU memory leak across 30 missions!)
export function disposeSceneGroup(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.geometry && !obj.geometry.userData?.shared) {
      obj.geometry.dispose();
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((mat) => {
        if (mat && !mat.userData?.shared && !mat.isShaderMaterial) {
          // Keep cached textures alive, only dispose unshared transient materials
          mat.dispose();
        }
      });
    }
  });
}

// ============================================================
// FAST MODULAR 3D BUILDERS (LOW DRAW CALLS · CRISP SILHOUETTES!)
// ============================================================

export function addGroundDeck(parent, mat, w = 220, d = 180, zCenter = 16, y = 0) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, y, zCenter);
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function addWaterfrontDeck(parent, deckMat, waterMat, edgeZ = -6.5) {
  const deck = new THREE.Mesh(new THREE.BoxGeometry(140, 0.7, 90), deckMat);
  deck.position.set(0, -0.35, edgeZ + 45);
  deck.receiveShadow = true;
  parent.add(deck);
  const coping = new THREE.Mesh(new THREE.BoxGeometry(140, 0.16, 0.55), getSceneKit().m.concrete);
  coping.position.set(0, 0.02, edgeZ);
  parent.add(coping);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(340, 220), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.55, edgeZ - 110);
  parent.add(water);
  return water;
}

export function addKarstMountain(parent, x, z, radius, height, mat, yBase = -0.6) {
  const g = new THREE.Group();
  g.position.set(x, yBase, z);
  const main = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 7), mat);
  main.position.y = height * 0.48;
  main.scale.set(1.15, 1.0, 0.85);
  g.add(main);
  const shoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(radius * 0.62, 1), mat);
  shoulder.position.set(radius * 0.42, height * 0.28, radius * 0.15);
  shoulder.scale.set(1.0, height / (radius * 2.1), 0.9);
  g.add(shoulder);
  parent.add(g);
  return g;
}

export function addSimplePine(parent, x, z, h = 6.5) {
  const { m } = getSceneKit();
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, h * 0.35, 6), m.bark);
  trunk.position.y = h * 0.17; g.add(trunk);
  for (let i = 0; i < 3; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(h * (0.28 - i * 0.06), h * 0.36, 7), i === 0 ? m.foliageDeep : m.foliageMid);
    cone.position.y = h * (0.42 + i * 0.22);
    g.add(cone);
  }
  parent.add(g);
  return g;
}

export function addSimplePalm(parent, x, z, h = 6.2, lean = 0.12) {
  const { m } = getSceneKit();
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.24, h, 7), m.bark);
  trunk.position.set(lean * h * 0.4, h * 0.5, 0);
  trunk.rotation.z = -lean;
  g.add(trunk);
  const topX = lean * h * 0.85;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.3, 4), m.foliageMid);
    leaf.scale.set(1, 1, 0.22);
    leaf.position.set(topX + Math.cos(a) * 0.95, h - 0.1, Math.sin(a) * 0.95);
    leaf.rotation.y = -a + Math.PI / 2;
    leaf.rotation.x = 1.18;
    g.add(leaf);
  }
  parent.add(g);
  return g;
}

export function addSimpleTree(parent, x, z, h = 5.6, bright = false) {
  const { m } = getSceneKit();
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, h * 0.45, 6), m.bark);
  trunk.position.y = h * 0.22; g.add(trunk);
  const mat = bright ? m.foliageBright : m.foliageMid;
  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(h * 0.34, 1), m.foliageDeep);
  c1.position.y = h * 0.68; g.add(c1);
  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(h * 0.26, 1), mat);
  c2.position.set(h * 0.18, h * 0.78, h * 0.1); g.add(c2);
  parent.add(g);
  return g;
}

export function addWoodenSampan(parent, x, y, z, rotY = 0, scale = 1.0, hasPole = false) {
  const { m } = getSceneKit();
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  g.scale.setScalar(scale);
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 3.8), m.woodWarm);
  hull.position.y = 0.12; g.add(hull);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.1, 4), m.woodDark);
  bow.rotation.x = Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.position.set(0, 0.16, 2.35); g.add(bow);
  const cabin = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 1.4, 8, 1, true, 0, Math.PI), m.creamWall);
  cabin.rotation.z = Math.PI / 2; cabin.rotation.y = Math.PI / 2; cabin.position.set(0, 0.42, -0.2); g.add(cabin);
  if (hasPole) {
    // Traditional Mekong "cây bẹo" bamboo pole displaying fruit!
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 3.2, 6), m.foliageBright);
    pole.position.set(0.1, 1.75, 1.4); pole.rotation.x = 0.18; g.add(pole);
    const melon = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), m.foliageDeep);
    melon.position.set(0.1, 3.05, 1.72); g.add(melon);
    const pine = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), m.goldTile);
    pine.position.set(-0.08, 2.68, 1.62); g.add(pine);
  }
  parent.add(g);
  return g;
}

// Add a low glowing fire brazier on night scenes (keeps night pitch-black with dim amber glimmers!)
export function addNightFireBrazier(parent, anim, x, z, y = 0) {
  const { m } = getSceneKit();
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.42, 10), m.steelDark);
  bowl.position.set(x, y + 0.21, z); parent.add(bowl);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.85, 0.2) }));
  flame.position.set(x, y + 0.52, z); parent.add(flame);
  const pl = new THREE.PointLight(0xff6b22, 1.8, 4.5, 2.0);
  pl.position.set(x, y + 0.68, z); parent.add(pl);
  if (anim && anim.flames) anim.flames.push({ flame, light: pl, base: 1.8, phase: Math.random() * 6.28 });
}

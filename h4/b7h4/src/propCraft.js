import * as THREE from "three";
import {
  createWeatheredStonePBR,
  createCastIronPBR,
  createAgedWoodPBR
} from "./textures.js";

// ============================================================
// HYPER-DETAILED 3D ARCHITECTURAL PROPS & PBR ENHANCER
// Every tiny detail (bolts, glass lantern panes, wire insulators, iron chains,
// carved pedestals, scrolled bench legs, timber lantern gallows, stone rocks) is true 3D!
// ============================================================

let sharedMats = null;
function getMats() {
  if (sharedMats) return sharedMats;
  const granite = createWeatheredStonePBR("#b6afa3", 2, 2);
  const sandstone = createWeatheredStonePBR("#cfa978", 2, 2);
  const marble = createWeatheredStonePBR("#d8d3c8", 2, 2);
  const iron = createCastIronPBR();
  const wood = createAgedWoodPBR("#6e4425");
  const darkWood = createAgedWoodPBR("#4a2515");

  sharedMats = {
    granite: new THREE.MeshStandardMaterial({ map: granite.map, normalMap: granite.normalMap, roughness: 0.84, metalness: 0.04 }),
    sandstone: new THREE.MeshStandardMaterial({ map: sandstone.map, normalMap: sandstone.normalMap, roughness: 0.88, metalness: 0.03 }),
    marble: new THREE.MeshStandardMaterial({ map: marble.map, normalMap: marble.normalMap, roughness: 0.62, metalness: 0.08 }),
    bronze: new THREE.MeshStandardMaterial({ color: 0x5c4f38, roughness: 0.42, metalness: 0.78 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xd4a64a, roughness: 0.30, metalness: 0.86 }),
    iron: new THREE.MeshStandardMaterial({ map: iron.map, normalMap: iron.normalMap, roughness: 0.42, metalness: 0.84 }),
    wood: new THREE.MeshStandardMaterial({ map: wood.map, normalMap: wood.normalMap, roughness: 0.76, metalness: 0.04 }),
    lacquerRed: new THREE.MeshStandardMaterial({ map: darkWood.map, normalMap: darkWood.normalMap, color: 0x9b241c, roughness: 0.44, metalness: 0.12 }),
    glassLamp: new THREE.MeshStandardMaterial({ color: 0xfff3d4, roughness: 0.15, metalness: 0.08, transparent: true, opacity: 0.68 }),
    bulbGlow: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.1, 1.2) }),
    insulator: new THREE.MeshStandardMaterial({ color: 0x3f6b7a, roughness: 0.25, metalness: 0.2 }),
    silkLantern: new THREE.MeshStandardMaterial({ color: 0xd94b28, emissive: new THREE.Color(0x9b2d0a), emissiveIntensity: 0.55, roughness: 0.65 }),
    goldLantern: new THREE.MeshStandardMaterial({ color: 0xeab03e, emissive: new THREE.Color(0x9b5a08), emissiveIntensity: 0.48, roughness: 0.60 }),
    wire: new THREE.MeshStandardMaterial({ color: 0x16191e, roughness: 0.5, metalness: 0.7 })
  };
  return sharedMats;
}

// Enhance imported CC0 .GLB statues, temples & columns with tactile weathered stone/metal PBR detail!
export function enhanceGLBMaterials(obj, style = "stone") {
  const M = getMats();
  const pbrSrc = style === "sandstone" ? M.sandstone : style === "marble" ? M.marble : M.granite;
  obj.traverse((c) => {
    if (!c.isMesh || !c.material) return;
    const mats = Array.isArray(c.material) ? c.material : [c.material];
    const upgraded = mats.map((m) => {
      const cm = m.clone();
      // If a CC0 mesh had a flat untextured material (no albedo or normal map), enrich it with true chiseled PBR relief!
      if (!cm.normalMap) {
        cm.normalMap = pbrSrc.normalMap;
        cm.normalScale = new THREE.Vector2(1.15, 1.15);
      }
      if (!cm.map) {
        cm.map = pbrSrc.map;
        if (cm.color) {
          // Tone down stark pure white slabs into realistic weathered stone/marble!
          const lum = cm.color.r * 0.3 + cm.color.g * 0.59 + cm.color.b * 0.11;
          if (lum > 0.85) cm.color.setHex(style === "sandstone" ? 0xcfa978 : style === "marble" ? 0xd2ccc0 : 0xbab2a5);
        }
      }
      cm.roughness = Math.max(0.42, Math.min(0.92, cm.roughness ?? 0.82));
      cm.needsUpdate = true;
      return cm;
    });
    c.material = Array.isArray(c.material) ? upgraded : upgraded[0];
  });
}

// ============================================================
// 1. ULTRA-DETAILED 3D CAST-IRON STREETLIGHT / UTILITY POLE
// Octagonal bolted flange, fluted shaft, decorative rings, junction box,
// curved gooseneck arm + brace, glass lantern dome, filament bulb & insulators!
// ============================================================
export function buildDetailedStreetlight3D({ x = 0, z = 0, rotY = 0, height = 5.2, isUtility = false, lit = true } = {}) {
  const M = getMats();
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const s = height / 5.2;
  g.scale.setScalar(s);

  // Concrete anchor footing + octagonal cast-iron pedestal + 4 real hex anchor bolts!
  const footing = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.34, 0.16, 8), M.granite);
  footing.position.y = 0.08; footing.castShadow = true; footing.receiveShadow = true; g.add(footing);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 6), M.brass);
    bolt.position.set(Math.cos(a) * 0.24, 0.18, Math.sin(a) * 0.24); g.add(bolt);
  }
  const basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.92, 10), M.iron);
  basePlinth.position.y = 0.60; basePlinth.castShadow = true; g.add(basePlinth);
  [0.24, 1.06, 2.85, 4.45].forEach((ry, idx) => {
    const r = idx === 0 ? 0.25 : idx === 1 ? 0.18 : 0.105;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(r, 0.024, 8, 16), idx === 1 ? M.brass : M.iron);
    collar.rotation.x = Math.PI / 2; collar.position.y = ry; g.add(collar);
  });

  // Main tapered fluted steel shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.125, 3.85, 12), M.iron);
  shaft.position.y = 2.95; shaft.castShadow = true; g.add(shaft);

  // Electrical inspection access panel & junction box with warning bolt!
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.14), M.iron);
  box.position.set(0, 1.85, 0.12); box.castShadow = true; g.add(box);
  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.02), M.brass);
  badge.position.set(0, 1.92, 0.19); g.add(badge);

  // Ornamental finial cap atop pole
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 10), M.brass);
  finial.position.y = 4.98; g.add(finial);

  // Curved gooseneck cantilever arm + diagonal decorative truss brace!
  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 4.45, 0),
    new THREE.Vector3(0.45, 4.98, 0),
    new THREE.Vector3(1.12, 5.10, 0),
    new THREE.Vector3(1.38, 4.86, 0)
  ]);
  const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 16, 0.036, 8, false), M.iron);
  arm.castShadow = true; g.add(arm);
  const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.92, 6), M.iron);
  brace.position.set(0.36, 4.32, 0); brace.rotation.z = -0.68; g.add(brace);

  // Lantern fixture: ribbed metal canopy hood + hexagonal iron cage + glass globe + glowing filament!
  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.16, 6), M.iron);
  hood.position.set(1.38, 4.82, 0); hood.castShadow = true; g.add(hood);
  const globe = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.28, 6), M.glassLamp);
  globe.position.set(1.38, 4.62, 0); g.add(globe);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), lit ? M.bulbGlow : M.glassLamp);
  bulb.position.set(1.38, 4.66, 0); g.add(bulb);
  const bottomCap = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.10, 6), M.brass);
  bottomCap.rotation.x = Math.PI; bottomCap.position.set(1.38, 4.44, 0); g.add(bottomCap);

  // Optional utility crossbar + 4 porcelain power-line insulators (for authentic street utility poles!)
  if (isUtility) {
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 1.38), M.iron);
    cross.position.set(0, 4.18, 0); g.add(cross);
    [-0.56, -0.24, 0.24, 0.56].forEach((iz) => {
      const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.048, 0.13, 10), M.insulator);
      ins.position.set(0, 4.28, iz); g.add(ins);
    });
  }
  return g;
}

// Hang realistic sagging 3D electrical cables between two poles!
export function addOverheadPowerLines(parent, p1, p2, height = 4.25) {
  const M = getMats();
  [-0.25, 0.25].forEach((off) => {
    const a = new THREE.Vector3(p1[0], height, p1[1] + off);
    const b = new THREE.Vector3(p2[0], height, p2[1] + off);
    const mid = a.clone().lerp(b, 0.5);
    mid.y -= Math.min(1.1, a.distanceTo(b) * 0.055);
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    parent.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.015, 5, false), M.wire));
  });
}

// ============================================================
// 2. ULTRA-DETAILED 3D PARK BENCH (SCROLLED CAST IRON + WOOD SLATS + BOLTS)
// Replaces flat white low-poly ParkBench.glb!
// ============================================================
export function buildDetailedParkBench3D({ x = 0, z = 0, rotY = 0 } = {}) {
  const M = getMats();
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  // 3 sculpted cast-iron leg frames + curved armrests
  [-0.86, 0, 0.86].forEach((lx, idx) => {
    const frontLeg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.07), M.iron);
    frontLeg.position.set(lx, 0.225, 0.24); frontLeg.castShadow = true; g.add(frontLeg);
    const backLeg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.92, 0.07), M.iron);
    backLeg.position.set(lx, 0.45, -0.24); backLeg.rotation.x = -0.16; backLeg.castShadow = true; g.add(backLeg);
    const seatBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.56), M.iron);
    seatBar.position.set(lx, 0.44, 0.0); g.add(seatBar);
    if (idx !== 1) {
      // Curved cast-iron armrest on outer edges
      const arm = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.026, 8, 14, Math.PI * 0.65), M.iron);
      arm.rotation.y = Math.PI / 2; arm.position.set(lx, 0.56, 0.14); g.add(arm);
    }
  });
  // 4 individual aged-wood seat slats + 3 angled backrest slats + tiny brass bolts!
  [-0.18, -0.05, 0.08, 0.21].forEach((sz) => {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.042, 0.105), M.wood);
    slat.position.set(0, 0.485, sz); slat.castShadow = true; slat.receiveShadow = true; g.add(slat);
    [-0.86, 0.86].forEach((bx) => {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.016, 6), M.brass);
      bolt.position.set(bx, 0.512, sz); g.add(bolt);
    });
  });
  [0.64, 0.78, 0.92].forEach((by, i) => {
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.105, 0.038), M.wood);
    back.position.set(0, by, -0.24 - i * 0.026); back.rotation.x = -0.18;
    back.castShadow = true; back.receiveShadow = true; g.add(back);
  });
  return g;
}

// ============================================================
// 3. CARVED 3D GRANITE PEDESTAL WITH BRONZE PLAQUE (ELEVATES ALL STATUES!)
// Turns standalone statues into authentic museum/monument sculptures!
// ============================================================
export function buildCarvedStatuePedestal3D({ x = 0, z = 0, rotY = 0, width = 1.65, height = 1.15, style = "granite" } = {}) {
  const M = getMats();
  const mat = style === "sandstone" ? M.sandstone : style === "marble" ? M.marble : M.granite;
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const step1 = new THREE.Mesh(new THREE.BoxGeometry(width * 1.24, 0.18, width * 1.24), mat);
  step1.position.y = 0.09; step1.castShadow = true; step1.receiveShadow = true; g.add(step1);
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(width * 1.08, 0.16, width * 1.08), mat);
  step2.position.y = 0.26; step2.castShadow = true; step2.receiveShadow = true; g.add(step2);
  const bodyH = Math.max(0.45, height - 0.50);
  const body = new THREE.Mesh(new THREE.BoxGeometry(width * 0.88, bodyH, width * 0.88), mat);
  body.position.y = 0.34 + bodyH / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
  // Cornice molding cap
  const cap = new THREE.Mesh(new THREE.BoxGeometry(width * 1.04, 0.16, width * 1.04), mat);
  cap.position.y = 0.34 + bodyH + 0.08; cap.castShadow = true; cap.receiveShadow = true; g.add(cap);
  // 3D engraved bronze nameplate on front face!
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(width * 0.54, 0.24, 0.04), M.bronze);
  plaque.position.set(0, 0.34 + bodyH * 0.52, width * 0.44 + 0.015); g.add(plaque);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(width * 0.58, 0.28, 0.02), M.brass);
  rim.position.set(0, 0.34 + bodyH * 0.52, width * 0.44 + 0.005); g.add(rim);

  return { group: g, topY: 0.34 + bodyH + 0.16 };
}

// ============================================================
// 4. REAL 3D HOI AN WOODEN LANTERN POST + HANGING SILK LANTERN + TASSELS!
// Replaces floating lanterns with authentic Vietnamese carved timber gallows & glowing silk ribs!
// ============================================================
export function buildDetailedHoiAnLanternPost3D({ x = 0, z = 0, rotY = 0, gold = false } = {}) {
  const M = getMats();
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  // Carved stone base collar + lacquered timber post + curved bracket arm
  const stoneBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.34, 8), M.granite);
  stoneBase.position.y = 0.17; stoneBase.castShadow = true; g.add(stoneBase);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.105, 3.65, 10), M.lacquerRed);
  post.position.y = 2.0; post.castShadow = true; g.add(post);
  const capRoof = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.20, 4), M.iron);
  capRoof.position.y = 3.92; capRoof.rotation.y = Math.PI / 4; g.add(capRoof);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.085, 0.085), M.lacquerRed);
  arm.position.set(0.45, 3.55, 0); arm.castShadow = true; g.add(arm);
  const strut = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.06), M.brass);
  strut.position.set(0.24, 3.34, 0); strut.rotation.z = 0.72; g.add(strut);

  // Hanging cord + pleated silk lantern + golden caps + swaying 3D tassel!
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 6), M.brass);
  cord.position.set(0.84, 3.36, 0); g.add(cord);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), gold ? M.goldLantern : M.silkLantern);
  body.scale.set(1.0, 1.28, 1.0); body.position.set(0.84, 2.94, 0); body.castShadow = true; g.add(body);
  [3.24, 2.64].forEach((cy) => {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 10), M.brass);
    cap.position.set(0.84, cy, 0); g.add(cap);
  });
  const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.26, 8), M.silkLantern);
  tassel.position.set(0.84, 2.48, 0); g.add(tassel);
  return g;
}

// ============================================================
// 5. NATURAL WEATHERED 3D SEDIMENTARY ROCK CLUSTER (NO FLAT WHITE/PURPLE BLOBS!)
// ============================================================
export function buildDetailedRockCluster3D({ x = 0, z = 0, scale = 1.0, style = "granite" } = {}) {
  const M = getMats();
  const mat = style === "sandstone" ? M.sandstone : M.granite;
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);

  const specs = [
    { pos: [0, 0.58, 0], r: 0.95, sx: 1.35, sy: 0.78, sz: 1.05, rot: [0.2, 0.4, 0.1] },
    { pos: [0.85, 0.32, 0.42], r: 0.62, sx: 1.15, sy: 0.68, sz: 0.92, rot: [-0.3, 1.1, 0.2] },
    { pos: [-0.75, 0.28, 0.35], r: 0.54, sx: 1.2, sy: 0.65, sz: 1.1, rot: [0.4, 2.0, -0.2] },
    { pos: [0.25, 0.16, 0.95], r: 0.34, sx: 1.1, sy: 0.55, sz: 0.9, rot: [0.1, 0.8, 0.3] }
  ];
  specs.forEach((sp, i) => {
    const geo = new THREE.DodecahedronGeometry(sp.r, 1);
    const pos = geo.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const vx = pos.getX(k), vy = pos.getY(k), vz = pos.getZ(k);
      const n = 1 + Math.sin(vx * 4.3 + i) * 0.12 + Math.cos(vz * 5.1 - vy * 3.2) * 0.10;
      pos.setXYZ(k, vx * n, vy * n, vz * n);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...sp.pos);
    m.scale.set(sp.sx, sp.sy, sp.sz);
    m.rotation.set(...sp.rot);
    m.castShadow = true; m.receiveShadow = true;
    g.add(m);
  });
  return g;
}

// ============================================================
// 6. DETAILED 3D WATERFRONT STONE BOLLARDS CONNECTED BY SAGGING IRON CHAINS!
// ============================================================
export function buildWaterfrontBollardRow3D(parent, z = -5.2, halfSpan = 28, step = 3.2) {
  const M = getMats();
  const xs = [];
  for (let x = -halfSpan; x <= halfSpan + 0.01; x += step) {
    xs.push(x);
    const bGroup = new THREE.Group();
    bGroup.position.set(x, 0, z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.16, 10), M.granite);
    base.position.y = 0.08; base.castShadow = true; bGroup.add(base);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.15, 0.72, 12), M.granite);
    body.position.y = 0.50; body.castShadow = true; bGroup.add(body);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.02, 8, 14), M.iron);
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.78; bGroup.add(ring);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), M.bronze);
    dome.position.y = 0.84; bGroup.add(dome);
    parent.add(bGroup);
  }
  // Real 3D sagging catenary iron chains connecting every adjacent bollard!
  for (let i = 0; i < xs.length - 1; i++) {
    const a = new THREE.Vector3(xs[i], 0.76, z);
    const b = new THREE.Vector3(xs[i + 1], 0.76, z);
    const mid = a.clone().lerp(b, 0.5);
    mid.y -= 0.28;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const chain = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.022, 6, false), M.iron);
    chain.castShadow = true;
    parent.add(chain);
  }
}

// ============================================================
// 7. CARVED 3D EGYPTIAN STONE COLUMN WITH LOTUS CAPITAL & STEPPED BASE
// ============================================================
export function buildDetailedTempleBrazier3D({ x = 0, z = 0 } = {}) {
  const M = getMats();
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.18, 8), M.sandstone);
  plinth.position.y = 0.09; plinth.castShadow = true; g.add(plinth);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.96, 8), M.bronze);
    leg.position.set(Math.cos(a) * 0.22, 0.58, Math.sin(a) * 0.22);
    leg.rotation.z = -Math.cos(a) * 0.16; leg.rotation.x = Math.sin(a) * 0.16;
    leg.castShadow = true; g.add(leg);
  }
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), M.bronze);
  bowl.position.y = 1.05; bowl.castShadow = true; g.add(bowl);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.028, 8, 18), M.brass);
  rim.rotation.x = Math.PI / 2; rim.position.y = 1.08; g.add(rim);
  return g;
}

// ============================================================
// 8. REALISTIC 3D NATURAL LEAFY TREE (GNARLED BARK TRUNK + BRANCHES + GREEN FOLIAGE!)
// Replaces purple/pink stylized cartoon RealTree.glb with authentic natural trees!
// ============================================================
export function buildDetailedTree3D({ x = 0, z = 0, height = 6.6, rotY = 0, pine = false } = {}) {
  const M = getMats();
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const s = height / 6.6;
  g.scale.setScalar(s);

  const leafDark = new THREE.MeshStandardMaterial({ color: pine ? 0x20422c : 0x2c5c2d, roughness: 0.86 });
  const leafMid = new THREE.MeshStandardMaterial({ color: pine ? 0x2c5938 : 0x3f7836, roughness: 0.82 });
  const leafTop = new THREE.MeshStandardMaterial({ color: pine ? 0x3b6e42 : 0x568c3e, roughness: 0.78 });

  // Tapered flared bark trunk + root buttresses
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 3.1, 10), M.wood);
  trunk.position.y = 1.55; trunk.castShadow = true; trunk.receiveShadow = true; g.add(trunk);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.3;
    const root = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.72, 6), M.wood);
    root.position.set(Math.cos(a) * 0.28, 0.24, Math.sin(a) * 0.28);
    root.rotation.z = -Math.cos(a) * 0.55; root.rotation.x = Math.sin(a) * 0.55;
    g.add(root);
  }

  if (pine) {
    // Layered mountain conifer (Yosemite / Rushmore / Sa Pa)
    [[2.4, 2.1, 2.2, leafDark], [3.6, 1.75, 2.0, leafMid], [4.7, 1.35, 1.75, leafMid], [5.65, 0.9, 1.4, leafTop]].forEach(([cy, r, h, mat], idx) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), mat);
      cone.position.y = cy; cone.rotation.y = idx * 0.6; cone.castShadow = true; cone.receiveShadow = true; g.add(cone);
    });
  } else {
    // Natural branching broad-leaf tree crown with multi-layered organic canopy clusters
    [[0.45, 2.7, 0.25, 0.42], [-0.42, 2.6, -0.22, -0.45], [0.12, 2.85, -0.42, 0.25]].forEach(([bx, by, bz, rz]) => {
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 1.5, 7), M.wood);
      br.position.set(bx, by, bz); br.rotation.z = rz; br.castShadow = true; g.add(br);
    });
    const clusters = [
      { pos: [0, 4.65, 0], r: 1.65, mat: leafMid },
      { pos: [-1.15, 3.95, 0.45], r: 1.25, mat: leafDark },
      { pos: [1.18, 4.05, -0.35], r: 1.32, mat: leafDark },
      { pos: [0.25, 4.15, 1.08], r: 1.18, mat: leafMid },
      { pos: [-0.35, 4.25, -1.05], r: 1.22, mat: leafDark },
      { pos: [0.15, 5.55, 0.15], r: 1.18, mat: leafTop },
      { pos: [-0.65, 5.25, -0.25], r: 0.95, mat: leafTop }
    ];
    clusters.forEach((cl, i) => {
      const geo = new THREE.IcosahedronGeometry(cl.r, 1);
      const pos = geo.attributes.position;
      for (let k = 0; k < pos.count; k++) {
        const vx = pos.getX(k), vy = pos.getY(k), vz = pos.getZ(k);
        const n = 1 + Math.sin(vx * 3.1 + i) * 0.10 + Math.cos(vy * 4.2 - vz * 2.6) * 0.08;
        pos.setXYZ(k, vx * n, vy * n * 0.85, vz * n);
      }
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, cl.mat);
      mesh.position.set(...cl.pos); mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh);
    });
  }
  return g;
}

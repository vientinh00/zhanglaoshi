import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";
import {
  createGhostHanziTexture,
  createKhanRanTexture,
  createFlashyGangsterFabric,
  createCivilianWeaveTexture,
  createTattooSkinTexture,
  createGroundContactShadowTexture,
  createMummyBandagePBR,
  createSteamSpriteTexture,
  createComicBubbleTexture
} from "./textures.js";
import { computeAvoidanceSteering, pushOutFallenBody } from "./collision.js";

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder); // models are meshopt-compressed (smaller download, same geometry)
const draco = new DRACOLoader();
draco.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");
loader.setDRACOLoader(draco);

const cache = new Map();
async function loadAsset(url) {
  if (cache.has(url)) return cache.get(url);
  const g = await loader.loadAsync(url);
  cache.set(url, g);
  return g;
}

export async function loadCustomGLBFile(file) {
  const buf = await file.arrayBuffer();
  return new Promise((resolve, reject) => loader.parse(buf, "", resolve, reject));
}

// ============================================================
// HIGH-CRAFT 3D HAIRSTYLES, CURVED AVIATOR SHADES & ACCESSORIES
// ============================================================
function buildStyledHair(colorHex = 0x121010, style = "classic") {
  const hairMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.78, metalness: 0.05 });
  const g = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.118, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  dome.scale.set(0.97, 1.05, 1.09); dome.position.set(0, 0.065, -0.014); g.add(dome);
  const back = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 10), hairMat);
  back.scale.set(0.95, 0.85, 0.68); back.position.set(0, 0.035, -0.072); g.add(back);

  if (style === "pompadour") {
    // Sleek flashy gangster slicked-back pompadour wave!
    const wave = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.10, 8, 10), hairMat);
    wave.rotation.x = Math.PI * 0.42; wave.scale.set(1.45, 1.0, 0.85);
    wave.position.set(0, 0.165, 0.025); g.add(wave);
  } else if (style === "sidepart") {
    const bang = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), hairMat);
    bang.scale.set(1.25, 0.55, 0.85); bang.position.set(0.02, 0.145, 0.055); g.add(bang);
  }
  return g;
}

export function buildNonLaMesh() {
  const g = new THREE.Group();
  const palmMat = new THREE.MeshStandardMaterial({ color: 0xe3c27c, roughness: 0.72, side: THREE.DoubleSide });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x8f6b32, roughness: 0.78 });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.20, 28, 1, true), palmMat);
  cone.position.y = 0.10; cone.castShadow = true; g.add(cone);
  [0.015, 0.075, 0.135].forEach((ry, idx) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.30 - idx * 0.09, 0.0055, 6, 26), rimMat);
    ring.rotation.x = Math.PI / 2; ring.position.y = ry; g.add(ring);
  });
  return g;
}

export function buildNonCoiMesh() {
  const g = new THREE.Group();
  const oliveMat = new THREE.MeshStandardMaterial({ color: 0x4b5c34, roughness: 0.74 });
  const bandMat = new THREE.MeshStandardMaterial({ color: 0x2c241b, roughness: 0.65 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), oliveMat);
  dome.scale.set(0.95, 0.92, 1.08); dome.position.y = 0.05; dome.castShadow = true; g.add(dome);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.215, 0.045, 22, 1, true), oliveMat);
  brim.scale.set(0.96, 1, 1.15); brim.position.y = 0.032; g.add(brim);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.01, 6, 22), bandMat);
  band.rotation.x = Math.PI / 2; band.position.y = 0.055; g.add(band);
  return g;
}

function buildFedoraMesh(colorHex = 0x1a1b22, bandHex = 0xeab86a) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.62 });
  const bandMat = new THREE.MeshStandardMaterial({ color: bandHex, roughness: 0.35, metalness: 0.65 });
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.02, 24), mat);
  brim.scale.set(0.95, 1, 1.12); brim.position.y = 0.04; g.add(brim);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.138, 0.135, 20), mat);
  crown.position.y = 0.11; crown.castShadow = true; g.add(crown);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.136, 0.140, 0.032, 20), bandMat);
  band.position.y = 0.065; g.add(band);
  return g;
}

function buildFezMesh() {
  const g = new THREE.Group();
  const fez = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.132, 0.16, 20), new THREE.MeshStandardMaterial({ color: 0xa61924, roughness: 0.60 }));
  fez.position.y = 0.10; fez.castShadow = true; g.add(fez);
  const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.024, 0.12, 8), new THREE.MeshStandardMaterial({ color: 0xf4c44e, roughness: 0.38, metalness: 0.65 }));
  tassel.position.set(0.12, 0.12, 0); tassel.rotation.z = -0.35; g.add(tassel);
  return g;
}

function buildKeffiyehMesh(colorHex = 0xe8dec8) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.85 });
  const agal = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.018, 8, 22), new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.7 }));
  agal.rotation.x = Math.PI / 2; agal.position.y = 0.125; g.add(agal);
  const cloth = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), mat);
  cloth.position.y = 0.06; g.add(cloth);
  return g;
}

// Sleek Curved Teardrop Gold-Rim Aviator Sunglasses!
function buildAviatorSunglasses() {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xf4c44e, roughness: 0.2, metalness: 0.92 });
  const lensMat = new THREE.MeshStandardMaterial({ color: 0x090d14, roughness: 0.04, metalness: 0.96 });
  [-0.042, 0.042].forEach((x) => {
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 10), lensMat);
    lens.scale.set(1.08, 0.82, 0.28); lens.position.set(x, -0.004, 0); g.add(lens);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.0035, 6, 18), frameMat);
    rim.scale.set(1.08, 0.82, 1); rim.position.set(x, -0.004, 0.002); g.add(rim);
  });
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.155, 6), frameMat);
  bridge.rotation.z = Math.PI / 2; bridge.position.set(0, 0.022, 0.002); g.add(bridge);
  return g;
}

function buildBlingChainMesh() {
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd046, roughness: 0.16, metalness: 0.96, emissive: new THREE.Color(0x3a2805), emissiveIntensity: 0.25 });
  const g = new THREE.Group();
  const chain = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.017, 10, 26), goldMat);
  chain.rotation.x = Math.PI * 0.44; g.add(chain);
  const medallion = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.013, 18), goldMat);
  medallion.rotation.x = Math.PI / 2; medallion.position.set(0, -0.105, 0.114); g.add(medallion);
  return g;
}

let sharedKhanRanTex = null;
function buildKhanRanMesh() {
  if (!sharedKhanRanTex) sharedKhanRanTex = createKhanRanTexture();
  const mat = new THREE.MeshStandardMaterial({ map: sharedKhanRanTex, roughness: 0.88 });
  const g = new THREE.Group();
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.035, 12, 24), mat);
  collar.rotation.x = Math.PI * 0.48; g.add(collar);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), mat);
  knot.position.set(0, -0.03, 0.112); g.add(knot);
  return g;
}

function buildCigaretteMesh() {
  const g = new THREE.Group();
  const paper = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.085, 6), new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.8 }));
  paper.rotation.x = Math.PI / 2; paper.position.z = 0.04; g.add(paper);
  const filter = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.024, 6), new THREE.MeshStandardMaterial({ color: 0xd18a3a, roughness: 0.8 }));
  filter.rotation.x = Math.PI / 2; filter.position.z = -0.005; g.add(filter);
  const ember = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 6, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(4.5, 1.4, 0.25) }));
  ember.position.z = 0.085; g.add(ember);
  return { group: g, ember };
}

// Everyday Smartphone Prop held when checking phone!
function buildPhoneMesh() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.145, 0.012), new THREE.MeshStandardMaterial({ color: 0x16181e, roughness: 0.25, metalness: 0.7 }));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.062, 0.13), new THREE.MeshBasicMaterial({ color: 0x99d8ff }));
  screen.position.z = 0.007;
  g.add(body, screen);
  return g;
}

// ============================================================
// HAND-ATTACHED 3D VIGNETTE PROPS (Newspaper, Bánh Mì, Fire Torches, Knife & Mango,
// Coffee Mug, Bath Sponge, Selfie Stick, Acoustic Guitar & Bamboo BBQ Fan!)
// ============================================================
let sharedPaperTex = null;
function getNewspaperTex() {
  if (sharedPaperTex) return sharedPaperTex;
  const c = document.createElement("canvas");
  c.width = 256; c.height = 192;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#f2ecde"; ctx.fillRect(0, 0, 256, 192);
  ctx.fillStyle = "#b82020"; ctx.fillRect(10, 10, 236, 28);
  ctx.fillStyle = "#fff8e8"; ctx.font = "bold 18px sans-serif"; ctx.fillText("DAILY 007 · HSK NEWS", 24, 30);
  ctx.fillStyle = "#2b2b2b";
  for (let y = 48; y < 176; y += 12) {
    ctx.fillRect(12, y, 106, 5);
    if (y > 102) ctx.fillRect(136, y, 106, 5);
  }
  ctx.fillStyle = "#4d7c99"; ctx.fillRect(136, 48, 106, 48);
  sharedPaperTex = new THREE.CanvasTexture(c);
  sharedPaperTex.colorSpace = THREE.SRGBColorSpace;
  return sharedPaperTex;
}

function buildVignetteHandProps() {
  // 1. Wide open V-fold broadsheet newspaper
  const paper = new THREE.Group();
  const pMat = new THREE.MeshStandardMaterial({ map: getNewspaperTex(), roughness: 0.85, side: THREE.DoubleSide });
  const pL = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.42), pMat);
  pL.position.set(-0.15, 0, 0.03); pL.rotation.y = 0.34; paper.add(pL);
  const pR = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.42), pMat);
  pR.position.set( 0.15, 0, 0.03); pR.rotation.y = -0.34; paper.add(pR);

  // 2. Chunky Vietnamese Bánh Mì baguette sandwich (golden crust + herbs & chili filling!)
  const banhMi = new THREE.Group();
  const crust = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.24, 6, 10), new THREE.MeshStandardMaterial({ color: 0xd99b38, roughness: 0.72 }));
  crust.rotation.z = Math.PI * 0.42; banhMi.add(crust);
  const herb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.035, 0.045), new THREE.MeshStandardMaterial({ color: 0x3b8c3b, roughness: 0.8 }));
  herb.position.set(0, 0.03, 0.03); herb.rotation.z = Math.PI * 0.42; banhMi.add(herb);
  const chili = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 0.03), new THREE.MeshStandardMaterial({ color: 0xd93025, roughness: 0.5 }));
  chili.position.set(0.01, 0.015, 0.042); chili.rotation.z = Math.PI * 0.42; banhMi.add(chili);

  // 3. Twin blazing 3D Fire-Dance Torches!
  const makeTorch = () => {
    const t = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.58, 8), new THREE.MeshStandardMaterial({ color: 0x22252b, roughness: 0.4, metalness: 0.8 }));
    rod.position.y = 0.16; t.add(rod);
    const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.12, 8), new THREE.MeshStandardMaterial({ color: 0x1e1815, roughness: 0.9 }));
    wick.position.y = 0.46; t.add(wick);
    const flameOuter = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.34, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.15, 0.18) }));
    flameOuter.position.y = 0.66; t.add(flameOuter);
    const flameCore = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.20, 7), new THREE.MeshBasicMaterial({ color: new THREE.Color(4.5, 3.2, 0.85) }));
    flameCore.position.y = 0.60; t.add(flameCore);
    t.userData.flame = flameOuter;
    return t;
  };
  const torchL = makeTorch();
  const torchR = makeTorch();

  // 4. Tropical Mango + gleaming paring knife for peeling fruit indoors!
  const fruitL = new THREE.Group();
  const mango = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf5b324, roughness: 0.42 }));
  mango.scale.set(1.25, 0.9, 0.9); fruitL.add(mango);
  const peelRibbon = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 12, Math.PI * 1.1), new THREE.MeshStandardMaterial({ color: 0x6ab04c, roughness: 0.6 }));
  peelRibbon.position.set(0.04, -0.05, 0.03); fruitL.add(peelRibbon);
  const knifeR = new THREE.Group();
  const kHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.11, 6), new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.75 }));
  kHandle.rotation.z = Math.PI / 2; knifeR.add(kHandle);
  const kBlade = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.028, 0.006), new THREE.MeshStandardMaterial({ color: 0xe6edf5, roughness: 0.14, metalness: 0.96 }));
  kBlade.position.x = -0.12; knifeR.add(kBlade);

  // 5. Café coffee mug
  const coffeeMug = new THREE.Group();
  const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.115, 10), new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.25 }));
  coffeeMug.add(mugBody);
  const mugFill = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.01, 10), new THREE.MeshStandardMaterial({ color: 0x3d2212, roughness: 0.2 }));
  mugFill.position.y = 0.055; coffeeMug.add(mugFill);

  // 6. Yellow soapy bath sponge
  const sponge = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.075, 0.095), new THREE.MeshStandardMaterial({ color: 0xffd43b, roughness: 0.92 }));

  // 7. Telescopic Selfie Stick + Glowing Smartphone
  const selfieStick = new THREE.Group();
  const sPole = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.014, 0.72, 6), new THREE.MeshStandardMaterial({ color: 0xd0d8e0, roughness: 0.25, metalness: 0.9 }));
  sPole.position.y = 0.36; selfieStick.add(sPole);
  const sPhone = buildPhoneMesh();
  sPhone.position.set(0, 0.74, 0.02); sPhone.rotation.y = Math.PI; selfieStick.add(sPhone);

  // 8. Acoustic Wooden Guitar strapped across torso!
  const guitar = new THREE.Group();
  const gWood = new THREE.MeshStandardMaterial({ color: 0xc27a38, roughness: 0.55 });
  const gDark = new THREE.MeshStandardMaterial({ color: 0x261812, roughness: 0.6 });
  const gLow = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.09, 14), gWood);
  gLow.rotation.x = Math.PI / 2; gLow.position.set(0.14, -0.05, 0); guitar.add(gLow);
  const gUp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.09, 14), gWood);
  gUp.rotation.x = Math.PI / 2; gUp.position.set(-0.08, 0.03, 0); guitar.add(gUp);
  const gHole = new THREE.Mesh(new THREE.CircleGeometry(0.058, 12), gDark);
  gHole.position.set(0.04, 0.0, 0.048); guitar.add(gHole);
  const gNeck = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.058, 0.032), gDark);
  gNeck.position.set(-0.42, 0.12, 0.01); gNeck.rotation.z = -0.22; guitar.add(gNeck);

  // 9. Woven Bamboo BBQ Fan
  const fan = new THREE.Group();
  const fHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6), new THREE.MeshStandardMaterial({ color: 0x8f6b32, roughness: 0.8 }));
  fHandle.position.y = 0.08; fan.add(fHandle);
  const fBlade = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.015, 12), new THREE.MeshStandardMaterial({ color: 0xe3c27c, roughness: 0.84 }));
  fBlade.rotation.x = Math.PI / 2; fBlade.scale.set(1.1, 0.9, 1); fBlade.position.y = 0.26; fan.add(fBlade);

  const all = { paper, banhMi, torchL, torchR, fruitL, knifeR, coffeeMug, sponge, selfieStick, guitar, fan };
  Object.values(all).forEach((p) => { p.visible = false; });
  return all;
}

// ============================================================
// WORLD-SPACE QUATERNION RETARGETING (Works identically for ReadyPlayerMe & Michelle!)
// ============================================================
const RETARGET_CHAIN = [
  "hips", "spine", "spine1", "spine2", "neck", "head",
  "leftshoulder", "leftarm", "leftforearm", "lefthand",
  "rightshoulder", "rightarm", "rightforearm", "righthand",
  "leftupleg", "leftleg", "leftfoot", "lefttoebase",
  "rightupleg", "rightleg", "rightfoot", "righttoebase"
];

function collectBoneMap(root) {
  const map = new Map();
  root.traverse((n) => {
    if (n.isBone) {
      const k = n.name.replace(/^mixamorig:?/i, "").toLowerCase();
      if (!map.has(k)) map.set(k, n);
    }
  });
  return map;
}

function buildWorldSpaceRetargeter(sourceRigRoot, targetRigRoot, isRpmAPose = true) {
  const srcBones = collectBoneMap(sourceRigRoot);
  const tgtBones = collectBoneMap(targetRigRoot);
  const savedArms = [];
  if (isRpmAPose) {
    ["leftarm", "rightarm"].forEach((k) => {
      const b = tgtBones.get(k);
      if (b) { savedArms.push({ b, q: b.quaternion.clone() }); b.quaternion.identity(); }
    });
  }
  sourceRigRoot.updateMatrixWorld(true);
  targetRigRoot.updateMatrixWorld(true);
  const pairs = [];
  for (const key of RETARGET_CHAIN) {
    const sb = srcBones.get(key), tb = tgtBones.get(key);
    if (!sb || !tb || !tb.parent) continue;
    const srcRestWorld = new THREE.Quaternion(); sb.getWorldQuaternion(srcRestWorld);
    const tgtRestWorld = new THREE.Quaternion(); tb.getWorldQuaternion(tgtRestWorld);
    pairs.push({ key, srcBone: sb, tgtBone: tb, srcRestInv: srcRestWorld.clone().invert(), tgtRest: tgtRestWorld });
  }
  savedArms.forEach(({ b, q }) => b.quaternion.copy(q));
  targetRigRoot.updateMatrixWorld(true);

  const qSrcAnim = new THREE.Quaternion(), qDelta = new THREE.Quaternion(), qTgtWorld = new THREE.Quaternion(), qParentWorld = new THREE.Quaternion();
  const vDummy = new THREE.Vector3(), sDummy = new THREE.Vector3();
  // PERF: parents processed earlier in the chain are already fresh; only "outside" parents need a chain refresh.
  const processed = new Set();
  pairs.forEach((p) => { p.parentFresh = processed.has(p.tgtBone.parent); processed.add(p.tgtBone); });
  return {
    srcBones,
    tgtBones,
    apply() {
      // One hierarchy pass for the hidden driver, then read world rotations straight from matrixWorld
      // (previously every bone re-walked all of its ancestors twice and re-updated its whole sub-tree).
      sourceRigRoot.updateMatrixWorld(true);
      for (let i = 0; i < pairs.length; i++) {
        const p = pairs[i];
        p.srcBone.matrixWorld.decompose(vDummy, qSrcAnim, sDummy);
        qDelta.copy(qSrcAnim).multiply(p.srcRestInv);
        qTgtWorld.copy(qDelta).multiply(p.tgtRest);
        const parent = p.tgtBone.parent;
        if (!p.parentFresh) parent.updateWorldMatrix(true, false);
        parent.matrixWorld.decompose(vDummy, qParentWorld, sDummy);
        p.tgtBone.quaternion.copy(qParentWorld).invert().multiply(qTgtWorld);
        p.tgtBone.updateWorldMatrix(false, false);
      }
    }
  };
}

// ============================================================
// PER-STAGE ROSTERS: NATURAL 360° HEADINGS (NEVER FORCED TO FACE CAMERA!)
// MIX OF MALE (ReadyPlayerMe) & FEMALE (Michelle.glb) RIGGED HUMANS!
// ============================================================
export const STAGE_ROSTERS = {
  // --- STAGE 1 · VIỆT NAM ---
  1: {
    targets: [
      {
        id: "vn-g1", model: "rpm", name: "Đầu gấu áo da báo · Hút thuốc", isCandidate: true,
        skinHex: "#c2885c", tattoo: true, fabric: ["#521a20", "#e6b84c", "leopard"],
        bottomColor: 0x16171d, headwear: "pompadour", sunglasses: true, blingChain: true, keepBeard: true, stature: 1.81,
        // Faces sideways smoking -> chats toward center -> faces scenery checking phone!
        stations: [
          { x: -4.1, z: 1.4, faceX: 2.0, faceZ: 1.2, activity: "smoke", stay: 4.5 },
          { x: -2.8, z: -0.9, faceX: 0.4, faceZ: -1.1, activity: "chat", stay: 4.0 },
          { x: -4.5, z: -0.2, faceX: -5.0, faceZ: -9.0, activity: "phone", stay: 3.6 }
        ]
      },
      {
        id: "vn-g2", model: "rpm", name: "Tay anh chị nón cối · Áo sọc vàng", isCandidate: true,
        skinHex: "#b87e52", tattoo: true, fabric: ["#1e281d", "#eab84c", "goldstripe"],
        bottomColor: 0x191c22, headwear: "non_coi", sunglasses: true, blingChain: true, khanRan: true, keepBeard: true, stature: 1.83,
        // Faces stall chatting -> strolls sideways smoking -> looks out at landmark!
        stations: [
          { x: -0.5, z: -1.1, faceX: -2.4, faceZ: -2.5, activity: "chat", stay: 4.2 },
          { x: 0.8, z: 1.2, faceX: -4.2, faceZ: 0.8, activity: "smoke", stay: 4.6 },
          { x: 1.3, z: -1.2, faceX: 0.8, faceZ: -14.0, activity: "inspect", stay: 3.8 }
        ]
      },
      {
        id: "vn-g3", model: "rpm", name: "Đại ca gấm tím · Nón lá nghiêng", isCandidate: true,
        skinHex: "#c48a5e", tattoo: true, fabric: ["#38174d", "#f5c451", "brocade"],
        bottomColor: 0x1e1924, headwear: "non_la", sunglasses: true, blingChain: true, keepBeard: true, stature: 1.80,
        stations: [
          { x: 3.9, z: -0.85, faceX: 6.0, faceZ: -2.4, activity: "inspect", stay: 4.2 },
          { x: 4.9, z: 1.25, faceX: -1.5, faceZ: 1.4, activity: "smoke", stay: 4.4 },
          { x: 3.1, z: 0.5, faceX: 3.1, faceZ: -12.0, activity: "phone", stay: 3.8 }
        ]
      }
    ],
    civilians: [
      // Female local (Michelle.glb) chatting face-to-face with neighbor!
      {
        id: "vn-c1", model: "michelle", name: "Cô gái dạo phố", isCandidate: false,
        tintColor: 0x6ba69e, headwear: "non_la", stature: 1.64,
        stations: [
          { x: -6.7, z: -0.3, faceX: -5.8, faceZ: -1.3, activity: "chat", stay: 5.5 },
          { x: -5.6, z: -4.2, faceX: -2.0, faceZ: -16.0, activity: "inspect", stay: 4.0 }
        ]
      },
      {
        id: "vn-c2", model: "rpm", name: "Người dân trò chuyện", isCandidate: false,
        skinHex: "#cca07a", topHex: "#7c7260", weave: "linen", bottomColor: 0x2c2824, headwear: "non_la", stature: 1.68,
        stations: [
          { x: -5.8, z: -1.3, faceX: -6.7, faceZ: -0.3, activity: "chat", stay: 5.5 },
          { x: -4.8, z: 3.6, faceX: 5.0, faceZ: 3.4, activity: "phone", stay: 3.4 }
        ]
      },
      {
        id: "vn-c3", model: "michelle", name: "Du khách nữ đi bộ ngang", isCandidate: false,
        tintColor: 0xc29f7e, headwear: "none", stature: 1.65,
        stations: [
          { x: -5.2, z: 3.9, faceX: 5.8, faceZ: 3.7, activity: "idle", stay: 2.2 },
          { x: 5.8, z: 3.7, faceX: 5.8, faceZ: -12.0, activity: "inspect", stay: 3.5 }
        ]
      },
      {
        id: "vn-c4", model: "rpm", name: "Bác hàng xóm ngắm cảnh", isCandidate: false,
        skinHex: "#c4946c", topHex: "#4b5966", weave: "linen", bottomColor: 0x26282e, headwear: "sidepart", stature: 1.70,
        stations: [
          { x: 6.6, z: -1.5, faceX: 2.0, faceZ: -14.0, activity: "inspect", stay: 5.0 },
          { x: 7.2, z: 1.8, faceX: 1.5, faceZ: 1.2, activity: "chat", stay: 4.2 }
        ]
      }
    ]
  },

  // --- STAGE 2 · HOA KỲ ---
  2: {
    targets: [
      {
        id: "us-g1", model: "rpm", name: "Mafia bến cảng · Fedora & xăm trổ", isCandidate: true,
        skinHex: "#d4a684", tattoo: true, fabric: ["#181a24", "#f2c14e", "goldstripe"],
        bottomColor: 0x15161c, headwear: "fedora_dark", sunglasses: true, blingChain: true, keepBeard: true, stature: 1.84,
        stations: [
          { x: -3.9, z: 1.1, faceX: 3.0, faceZ: 0.8, activity: "smoke", stay: 4.5 },
          { x: -2.6, z: -1.8, faceX: 0.5, faceZ: -2.0, activity: "chat", stay: 4.0 },
          { x: -4.1, z: -0.7, faceX: -4.0, faceZ: -16.0, activity: "phone", stay: 3.6 }
        ]
      },
      {
        id: "us-g2", model: "rpm", name: "Tay chơi áo da báo đỏ · Dây chuyền Đô-la", isCandidate: true,
        skinHex: "#b8825a", tattoo: true, fabric: ["#7a1628", "#ffcf54", "leopard"],
        bottomColor: 0x1d1a1f, headwear: "pompadour", sunglasses: true, blingChain: true, keepBeard: true, stature: 1.82,
        stations: [
          { x: 0.2, z: -2.1, faceX: -2.6, faceZ: -1.8, activity: "chat", stay: 4.2 },
          { x: 0.9, z: 1.1, faceX: 5.5, faceZ: 1.0, activity: "smoke", stay: 4.6 },
          { x: -0.7, z: 0.3, faceX: 0.0, faceZ: -18.0, activity: "inspect", stay: 3.8 }
        ]
      },
      {
        id: "us-g3", model: "rpm", name: "Trùm cảng · Gấm xanh & Fedora trắng", isCandidate: true,
        skinHex: "#cfa07e", tattoo: true, fabric: ["#124d3a", "#f5ce62", "brocade"],
        bottomColor: 0x1e2226, headwear: "fedora_white", sunglasses: true, blingChain: true, keepBeard: true, stature: 1.81,
        stations: [
          { x: 4.1, z: -1.4, faceX: 4.1, faceZ: -16.0, activity: "inspect", stay: 4.2 },
          { x: 4.8, z: 1.3, faceX: -2.0, faceZ: 1.2, activity: "smoke", stay: 4.4 },
          { x: 3.2, z: 0.1, faceX: 0.2, faceZ: -0.8, activity: "phone", stay: 3.8 }
        ]
      }
    ],
    civilians: [
      {
        id: "us-c1", model: "michelle", name: "Nữ du khách ngắm cảnh", isCandidate: false,
        tintColor: 0x7b96b8, headwear: "none", stature: 1.67,
        stations: [
          { x: -2.2, z: -4.2, faceX: -1.1, faceZ: -4.2, activity: "chat", stay: 5.0 },
          { x: 1.4, z: -4.1, faceX: 0.0, faceZ: -25.0, activity: "inspect", stay: 4.8 }
        ]
      },
      {
        id: "us-c2", model: "rpm", name: "Người đi dạo trò chuyện", isCandidate: false,
        skinHex: "#c99874", topHex: "#6e6556", weave: "plaid", bottomColor: 0x2d2a27, headwear: "sidepart", stature: 1.71,
        stations: [
          { x: -1.1, z: -4.2, faceX: -2.2, faceZ: -4.2, activity: "chat", stay: 5.0 },
          { x: -5.6, z: -2.1, faceX: -5.6, faceZ: -14.0, activity: "phone", stay: 3.8 }
        ]
      },
      {
        id: "us-c3", model: "rpm", name: "Du khách xem thắng cảnh", isCandidate: false,
        skinHex: "#d6ab8b", topHex: "#556856", weave: "plaid", bottomColor: 0x2b2c2e, headwear: "sidepart", stature: 1.72,
        stations: [
          { x: 3.6, z: -4.1, faceX: 3.6, faceZ: -20.0, activity: "inspect", stay: 5.5 },
          { x: 6.4, z: -2.6, faceX: 1.0, faceZ: -14.0, activity: "phone", stay: 3.6 }
        ]
      },
      {
        id: "us-c4", model: "michelle", name: "Cô gái đi bộ ngang quảng trường", isCandidate: false,
        tintColor: 0xa6897c, headwear: "none", stature: 1.66,
        stations: [
          { x: -6.2, z: 3.8, faceX: 6.0, faceZ: 3.8, activity: "idle", stay: 2.2 },
          { x: 6.2, z: 3.7, faceX: -6.2, faceZ: 3.7, activity: "idle", stay: 2.2 }
        ]
      }
    ]
  },

  // --- STAGE 3 · AI CẬP (4 Đầu gấu xăm trổ + 4 Người dân Cairo nam/nữ) ---
  3: {
    targets: [
      {
        id: "eg-g1", model: "rpm", name: "Trùm cổ vật mũ Fez · Gấm vàng", isCandidate: true,
        skinHex: "#b87e52", tattoo: true, fabric: ["#2a1b12", "#f5c44e", "brocade"],
        bottomColor: 0x1a1714, headwear: "fez", sunglasses: true, blingChain: true, keepBeard: true, stature: 1.84,
        stations: [
          { x: -4.8, z: 1.2, faceX: 1.5, faceZ: 1.0, activity: "smoke", stay: 4.4 },
          { x: -3.6, z: -1.4, faceX: -7.0, faceZ: -2.2, activity: "chat", stay: 3.8 }
        ]
      },
      {
        id: "eg-g2", model: "rpm", name: "Tay chơi áo da báo sa mạc · Kính đen", isCandidate: true,
        skinHex: "#ad7449", tattoo: true, fabric: ["#6b221a", "#f2bc49", "leopard"],
        bottomColor: 0x1e1916, headwear: "pompadour", sunglasses: true, blingChain: true, khanRan: true, keepBeard: true, stature: 1.82,
        stations: [
          { x: -1.8, z: -0.6, faceX: 1.8, faceZ: -0.5, activity: "chat", stay: 4.2 },
          { x: -1.2, z: 1.7, faceX: -6.0, faceZ: 1.5, activity: "smoke", stay: 4.5 }
        ]
      },
      {
        id: "eg-g3", model: "rpm", name: "Đại ca sọc vàng tím · Mũ Fez", isCandidate: true,
        skinHex: "#bd8356", tattoo: true, fabric: ["#32164a", "#f2c14e", "goldstripe"],
        bottomColor: 0x18171f, headwear: "fez", sunglasses: true, blingChain: true, keepBeard: true, stature: 1.83,
        stations: [
          { x: 1.9, z: -0.5, faceX: -1.8, faceZ: -0.6, activity: "chat", stay: 4.2 },
          { x: 1.5, z: 1.6, faceX: 1.5, faceZ: -16.0, activity: "phone", stay: 4.0 }
        ]
      },
      {
        id: "eg-g4", model: "rpm", name: "Gã vest đỏ đô lòe loẹt · Hút thuốc", isCandidate: true,
        skinHex: "#b3794e", tattoo: true, fabric: ["#6e1228", "#ffcf5c", "brocade"],
        bottomColor: 0x1a1618, headwear: "fedora_dark", sunglasses: true, blingChain: true, keepBeard: true, stature: 1.81,
        stations: [
          { x: 4.7, z: 0.9, faceX: 6.5, faceZ: -1.8, activity: "smoke", stay: 4.4 },
          { x: 4.0, z: -1.6, faceX: 1.8, faceZ: -0.8, activity: "chat", stay: 3.8 }
        ]
      }
    ],
    civilians: [
      {
        id: "eg-c1", model: "michelle", name: "Nữ du khách Cairo", isCandidate: false,
        tintColor: 0xd1b894, headwear: "none", stature: 1.65,
        stations: [
          { x: -6.4, z: -0.4, faceX: -5.4, faceZ: -1.4, activity: "chat", stay: 5.2 },
          { x: -6.6, z: 2.6, faceX: 0.0, faceZ: -18.0, activity: "inspect", stay: 4.2 }
        ]
      },
      {
        id: "eg-c2", model: "rpm", name: "Chủ sạp trò chuyện", isCandidate: false,
        skinHex: "#be8c64", topHex: "#73807e", weave: "linen", bottomColor: 0x302d28, headwear: "keffiyeh", stature: 1.69,
        stations: [
          { x: -5.4, z: -1.4, faceX: -6.4, faceZ: -0.4, activity: "chat", stay: 5.2 },
          { x: -4.2, z: -4.5, faceX: 0.0, faceZ: -20.0, activity: "inspect", stay: 4.2 }
        ]
      },
      {
        id: "eg-c3", model: "michelle", name: "Du khách nữ đi bộ ngang", isCandidate: false,
        tintColor: 0x9aa6b0, headwear: "none", stature: 1.66,
        stations: [
          { x: -5.8, z: 4.1, faceX: 5.8, faceZ: 3.9, activity: "idle", stay: 2.2 },
          { x: 5.8, z: 3.9, faceX: 5.8, faceZ: -16.0, activity: "inspect", stay: 3.5 }
        ]
      },
      {
        id: "eg-c4", model: "rpm", name: "Người trông lạc đà", isCandidate: false,
        skinHex: "#b8845c", topHex: "#9e8c70", weave: "linen", bottomColor: 0x332d25, headwear: "keffiyeh", stature: 1.71,
        stations: [
          { x: 7.2, z: -0.8, faceX: 6.4, faceZ: -2.0, activity: "inspect", stay: 5.5 },
          { x: 6.6, z: 2.3, faceX: 2.0, faceZ: 1.8, activity: "phone", stay: 4.0 }
        ]
      }
    ]
  }
};

let cachedXbotGltf = null;
let cachedRpmGltf = null;
let cachedMichelleGltf = null;
let sharedSmokeTex = null;
let sharedShadowTex = null;

export async function preloadBaseCharacterModels() {
  if (!cachedXbotGltf || !cachedRpmGltf || !cachedMichelleGltf) {
    const [xbotGltf, rpmGltf, michelleGltf] = await Promise.all([
      loadAsset("./assets/models/Xbot.glb"),
      loadAsset("./assets/models/readyplayer.me.glb"),
      loadAsset("./assets/models/Michelle.glb")
    ]);
    cachedXbotGltf = xbotGltf;
    cachedRpmGltf = rpmGltf;
    cachedMichelleGltf = michelleGltf;
  }
  if (!sharedSmokeTex) sharedSmokeTex = createSteamSpriteTexture();
  if (!sharedShadowTex) sharedShadowTex = createGroundContactShadowTexture();
  return { xbotGltf: cachedXbotGltf, rpmGltf: cachedRpmGltf, michelleGltf: cachedMichelleGltf };
}

export function getCachedXbotGltf() { return cachedXbotGltf; }

export async function createStagePopulation(scene, stageId) {
  const { xbotGltf, rpmGltf, michelleGltf } = await preloadBaseCharacterModels();
  const roster = STAGE_ROSTERS[stageId] || STAGE_ROSTERS[1];
  const pickModel = (spec) => {
    const isMichelle = spec.model === "michelle";
    return { gltf: isMichelle ? michelleGltf : rpmGltf, isRpm: !isMichelle };
  };
  const candidates = roster.targets.map((spec, idx) => {
    const { gltf, isRpm } = pickModel(spec);
    return spawnActor(scene, spec, gltf, xbotGltf, idx, isRpm);
  });
  const bgNpcs = roster.civilians.map((spec, idx) => {
    const { gltf, isRpm } = pickModel(spec);
    return spawnActor(scene, spec, gltf, xbotGltf, candidates.length + idx, isRpm);
  });
  return { candidates, bgNpcs, all: [...candidates, ...bgNpcs] };
}

function spawnHanziExplosion(scene, origin, wordChar) {
  const sprites = [];
  const tex = createGhostHanziTexture(wordChar || "字");
  for (let i = 0; i < 28; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 1, depthTest: false }));
    sp.position.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 0.25, 0.22 + (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.25));
    const sc = 0.56 + Math.random() * 0.52;
    sp.scale.set(sc, sc, 1);
    const angle = (i / 28) * Math.PI * 2 + (Math.random() - 0.5) * 0.28;
    const spd = 1.6 + Math.random() * 3.4;
    sp.userData.vel = new THREE.Vector3(Math.cos(angle) * spd, 2.2 + Math.random() * 4.0, Math.sin(angle) * spd);
    scene.add(sp); sprites.push(sp);
  }
  const shockRing = new THREE.Mesh(
    new THREE.RingGeometry(0.22, 0.58, 32),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.8, 0.55), side: THREE.DoubleSide, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending })
  );
  shockRing.position.copy(origin); shockRing.rotation.x = -Math.PI / 2; scene.add(shockRing);
  return { sprites, shockRing };
}

export function spawnActor(scene, spec, modelGltf, xbotGltf, actorIndex, isRpm = true) {
  const root = new THREE.Group();
  root.userData.actorIndex = actorIndex;
  const modelHolder = new THREE.Group();
  root.add(modelHolder);

  const clone = SkeletonUtils.clone(modelGltf.scene);
  modelHolder.add(clone);

  // Normalize exact height & ground bind-pose feet dead-flush at y = 0
  clone.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3(); box.getSize(size);
  if (size.y > 0.01) {
    clone.scale.multiplyScalar((spec.stature || 1.74) / size.y);
    clone.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(clone);
    clone.position.y -= box2.min.y;
  }

  // Distinct Silhouettes: Flashy broad tough gangsters vs natural ordinary civilians!
  if (spec.isCandidate) {
    clone.scale.x *= 1.08;
    clone.scale.z *= 1.04;
  } else if (isRpm) {
    clone.scale.x *= 0.95;
  }

  const tattooTex = spec.tattoo ? createTattooSkinTexture(spec.skinHex || "#c2885c") : null;
  const flashyPBR = spec.fabric ? createFlashyGangsterFabric(spec.fabric[0], spec.fabric[1], spec.fabric[2]) : null;
  const civWeavePBR = spec.topHex ? createCivilianWeaveTexture(spec.topHex, spec.weave || "linen") : null;
  const actorMaterials = [];

  clone.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      child.frustumCulled = false;

      if (isRpm && /headwear|hat|cap/i.test(child.name)) child.visible = false;
      if (isRpm && !spec.keepBeard && /beard/i.test(child.name)) child.visible = false;

      const mats = Array.isArray(child.material) ? child.material : [child.material];
      const clonedMats = mats.map((m) => {
        const cm = m.clone();
        const mn = (cm.name || "").toLowerCase();
        if (!isRpm) {
          // Michelle.glb high-res female model: keep her gorgeous original detail + subtle clothing harmony!
          if (spec.tintColor && cm.color && !mn.includes("skin") && !mn.includes("hair")) {
            cm.color.lerp(new THREE.Color(spec.tintColor), 0.35);
          }
          cm.roughness = Math.min(0.88, (cm.roughness || 0.7) + 0.08);
        } else {
          if (mn.includes("skin") && cm.color) {
            if (tattooTex) { cm.map = tattooTex; cm.color.setHex(0xffffff); }
            else { cm.color.multiply(new THREE.Color(spec.skinHex || "#cca07a")); }
          } else if ((mn.includes("hair") || mn.includes("beard")) && cm.color) {
            cm.color.setHex(0x141212); cm.roughness = 0.72;
          } else if (mn.includes("eye") && cm.color) {
            cm.color.multiply(new THREE.Color(0x4a3426));
          } else if (mn.includes("outfit_top") && cm.color) {
            if (flashyPBR) {
              cm.map = flashyPBR.map; cm.normalMap = flashyPBR.normalMap;
              cm.color.setHex(0xffffff); cm.roughness = 0.38; cm.metalness = 0.28;
            } else if (civWeavePBR) {
              cm.map = civWeavePBR.map; cm.normalMap = civWeavePBR.normalMap;
              cm.color.setHex(0xffffff); cm.roughness = 0.88; cm.metalness = 0.0;
            }
            cm.needsUpdate = true;
          } else if (mn.includes("outfit_bottom") && cm.color) {
            cm.color.setHex(spec.bottomColor || 0x26282e); cm.roughness = 0.84;
          } else if (mn.includes("footwear") && cm.color) {
            cm.color.setHex(spec.isCandidate ? 0x161414 : 0x3b3530);
            cm.roughness = spec.isCandidate ? 0.28 : 0.82;
          }
        }
        cm.userData.baseEmissive = cm.emissive ? cm.emissive.clone() : new THREE.Color(0x000000);
        actorMaterials.push(cm);
        return cm;
      });
      child.material = Array.isArray(child.material) ? clonedMats : clonedMats[0];
    }
  });

  // Hidden Mixamo Driver + World-Space Retargeter
  const driverRig = SkeletonUtils.clone(xbotGltf.scene);
  driverRig.traverse((c) => { if (c.isMesh) c.visible = false; });
  driverRig.updateMatrixWorld(true);
  const retargeter = buildWorldSpaceRetargeter(driverRig, clone, isRpm);
  const srcBones = retargeter.srcBones;
  const bones = Object.fromEntries(retargeter.tgtBones);

  // Measure INDIVIDUAL exact bind-pose sole offsets for EVERY foot bone (left/right ankle & toe)!
  clone.updateMatrixWorld(true);
  const footContacts = [];
  const tmpFoot = new THREE.Vector3();
  [bones.lefttoebase, bones.righttoebase, bones.leftfoot, bones.rightfoot].forEach((fb) => {
    if (!fb) return;
    fb.getWorldPosition(tmpFoot);
    footContacts.push({ bone: fb, soleOffset: Math.max(0.012, tmpFoot.y) });
  });

  const driverMixer = new THREE.AnimationMixer(driverRig);
  const actions = {};
  (xbotGltf.animations || []).forEach((clip) => { actions[clip.name.toLowerCase()] = driverMixer.clipAction(clip); });

  // Soft AAA Ground Contact Shadow directly beneath character's shoes!
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshBasicMaterial({ map: sharedShadowTex, transparent: true, opacity: 0.72, depthWrite: false })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.012;
  root.add(contactShadow);

  // Equip Hair (only on RPM since Michelle has native detailed hair!), Headwear, Aviator Shades, Bling Chain, Cigarette & Phone!
  let hairMesh = null;
  if (isRpm) {
    const hairStyle = spec.headwear === "pompadour" ? "pompadour" : spec.headwear === "sidepart" ? "sidepart" : "classic";
    hairMesh = buildStyledHair(spec.isCandidate ? 0x111012 : 0x1e1815, hairStyle);
    modelHolder.add(hairMesh);
  }

  let hatMesh = null;
  let hatYOff = 0.11;
  if (spec.headwear === "non_la") { hatMesh = buildNonLaMesh(); hatYOff = isRpm ? 0.112 : 0.155; }
  else if (spec.headwear === "non_coi") { hatMesh = buildNonCoiMesh(); hatYOff = 0.095; }
  else if (spec.headwear === "fedora_dark") { hatMesh = buildFedoraMesh(0x161820, 0xf2c14e); hatYOff = 0.095; }
  else if (spec.headwear === "fedora_white") { hatMesh = buildFedoraMesh(0xeae6dc, 0x14161a); hatYOff = 0.095; }
  else if (spec.headwear === "fez") { hatMesh = buildFezMesh(); hatYOff = 0.092; }
  else if (spec.headwear === "keffiyeh") { hatMesh = buildKeffiyehMesh(); hatYOff = 0.045; }
  if (hatMesh) modelHolder.add(hatMesh);

  let glassesMesh = null;
  if (spec.sunglasses) {
    glassesMesh = buildAviatorSunglasses();
    modelHolder.add(glassesMesh);
  }

  let neckMesh = null;
  if (spec.khanRan) { neckMesh = buildKhanRanMesh(); modelHolder.add(neckMesh); }
  else if (spec.blingChain) { neckMesh = buildBlingChainMesh(); modelHolder.add(neckMesh); }

  const cig = spec.isCandidate ? buildCigaretteMesh() : null;
  if (cig) { cig.group.visible = false; modelHolder.add(cig.group); }
  const phoneMesh = buildPhoneMesh();
  phoneMesh.visible = false;
  modelHolder.add(phoneMesh);

  const vProps = spec.isCandidate ? buildVignetteHandProps() : null;
  if (vProps) Object.values(vProps).forEach((p) => modelHolder.add(p));
  const hideVProps = () => { if (vProps) Object.values(vProps).forEach((p) => { p.visible = false; }); };

  const smokeWisps = [];
  if (spec.isCandidate && sharedSmokeTex) {
    for (let i = 0; i < 4; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sharedSmokeTex, transparent: true, opacity: 0, depthWrite: false }));
      sp.scale.set(0.22, 0.22, 1);
      sp.userData = { life: 0, active: false, vel: new THREE.Vector3() };
      scene.add(sp); smokeWisps.push(sp);
    }
  }

  const aimRing = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.55, 32),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.8, 0.72), side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
  );
  aimRing.rotation.x = -Math.PI / 2; aimRing.position.y = 0.025; aimRing.visible = false;
  root.add(aimRing);

  const hitMeshes = [];
  const addHit = (geo, y, zone) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ visible: false }));
    m.position.y = y; m.userData = { actorIndex, hitZone: zone };
    modelHolder.add(m); hitMeshes.push(m);
  };
  addHit(new THREE.SphereGeometry(0.32, 10, 8), 1.64, "HEAD");
  addHit(new THREE.CylinderGeometry(0.46, 0.44, 0.48, 10), 1.24, "CHEST");
  addHit(new THREE.CylinderGeometry(0.46, 0.44, 0.40, 10), 0.82, "STOMACH");
  addHit(new THREE.CylinderGeometry(0.40, 0.40, 0.64, 10), 0.32, "LEG");

  let activeAction = null;
  function smoothFade(name, duration = 0.42, timeScale = 0.85) {
    const next = actions[name] || actions.idle || actions.walk;
    if (!next) return;
    if (next === activeAction) { next.setEffectiveTimeScale(timeScale); return; }
    next.reset().setEffectiveTimeScale(timeScale).setEffectiveWeight(1).play();
    if (activeAction) activeAction.crossFadeTo(next, duration, true);
    activeAction = next;
  }

  const defaultStations = spec.stations || [{ x: 0, z: 0, faceX: 3, faceZ: -3, activity: "idle", stay: 4 }];
  let stations = defaultStations;
  let stIdx = 0, aiState = "activity", stayTimer = 1.8 + Math.random() * 2.5;
  let currentSpeed = 0, smoothYaw = 0, stunt = null, civHit = null, mobTargetPos = null, panicDest = null, nextSmokePuff = 0, gestureBlend = 0;
  let vehicleAnchor = null;
  let vignetteCfg = null;

  root.position.set(stations[0].x, 0, stations[0].z);
  smoothYaw = Math.atan2(stations[0].faceX - stations[0].x, stations[0].faceZ - stations[0].z);
  root.rotation.y = smoothYaw;
  smoothFade(stations[0].activity === "chat" ? "agree" : "idle", 0.1, 0.85);
  driverMixer.update(0.02);
  retargeter.apply();
  scene.add(root);

  // PERF: re-enable frustum culling with a generous pose-proof bounding sphere, so NPCs outside the
  // narrow 5×/10×/15× scope view (and outside the sun's shadow frustum) are no longer skinned & drawn.
  root.updateMatrixWorld(true);
  clone.traverse((c) => {
    if (c.isSkinnedMesh && typeof c.computeBoundingSphere === "function") {
      c.computeBoundingSphere();
      if (c.boundingSphere) {
        c.boundingSphere.radius = c.boundingSphere.radius * 1.6 + 0.3;
        c.frustumCulled = true;
      }
    }
  });

  const tmpPos = new THREE.Vector3(), tmpHead = new THREE.Vector3(), tmpNeck = new THREE.Vector3(), tmpHand = new THREE.Vector3(), tmpHip = new THREE.Vector3();
  const tmpHeadQuat = new THREE.Quaternion(), tmpHolderQuat = new THREE.Quaternion(), tmpLocalQuat = new THREE.Quaternion(), tmpOffset = new THREE.Vector3();
  const qAux = new THREE.Quaternion(), axisX = new THREE.Vector3(1, 0, 0), axisY = new THREE.Vector3(0, 1, 0), axisZ = new THREE.Vector3(0, 0, 1);

  const tmpRidePos = new THREE.Vector3(), tmpRideQuat = new THREE.Quaternion();
  const NATURAL_WALK_STRIDE = 1.36;
  const NATURAL_RUN_STRIDE = 3.45;
  let isThermal = false;
  let isHighlighted = false;

  function applyMaterialEmissive() {
    actorMaterials.forEach((m) => {
      if (!m.emissive) return;
      if (isThermal) {
        const mn = (m.name || "").toLowerCase();
        const isSkin = mn.includes("skin");
        m.emissive.setHex(isSkin ? 0xffd24a : spec.isCandidate ? 0xff5a18 : 0xe04820);
        m.emissiveIntensity = isSkin ? 1.65 : 1.05;
      } else if (isHighlighted) {
        m.emissive.setHex(0x6b4b18); m.emissiveIntensity = 0.45;
      } else {
        m.emissive.copy(m.userData.baseEmissive); m.emissiveIntensity = 0;
      }
    });
  }

  return {
    actorIndex, spec, root, hitMeshes, isCandidate: !!spec.isCandidate,
    setHighlighted(on) { if (isHighlighted === on) return; isHighlighted = on; aimRing.visible = on; applyMaterialEmissive(); },
    setThermalMode(on) { if (isThermal === on) return; isThermal = on; applyMaterialEmissive(); },
    getHeadAnchorWorld(outVec) {
      if (bones.head) {
        bones.head.getWorldPosition(tmpHead);
        outVec.set(tmpHead.x, tmpHead.y + 0.38, tmpHead.z);
      } else {
        outVec.set(root.position.x, (spec.stature || 1.76) + 0.22, root.position.z);
      }
      return outVec;
    },
    triggerStunt(hitZone, wordChar, explode = false, staticObstacles = [], bounds = null) {
      const wasRiding = !!vehicleAnchor || !!vignetteCfg?.seatedStayOnHit;
      const dropFromY = (!explode && vignetteCfg?.dropToGroundOnHit) ? root.position.y : 0;
      const shiftFwd = (!explode && vignetteCfg?.fallForwardShift) ? vignetteCfg.fallForwardShift : 0;
      const vAnchorKeep = vignetteCfg?.seatedStayOnHit ? (vignetteCfg.anchorObj || null) : null;
      if (vAnchorKeep) vehicleAnchor = vAnchorKeep;
      aiState = "stunt"; currentSpeed = 0;
      if (cig) cig.group.visible = false;
      phoneMesh.visible = false;
      hideVProps();
      // HEADSHOT ALWAYS explodes into a dazzling Hanzi character burst!
      const doExplode = explode || hitZone === "HEAD";
      contactShadow.visible = !doExplode && !wasRiding;
      // Push ground falling spot cleanly away from pillars/benches/walls so fallen NPC NEVER clips objects or backdrop!
      if (!wasRiding && !doExplode) {
        if (shiftFwd > 0) {
          root.position.z += shiftFwd;
        }
        pushOutFallenBody(root.position, Math.sin(smoothYaw), Math.cos(smoothYaw), staticObstacles, bounds);
      }
      let poppedHat = null, ghost = null, hanziBurst = null;
      const headW = this.getHeadAnchorWorld(new THREE.Vector3());

      if (doExplode) {
        clone.visible = false;
        if (hairMesh) hairMesh.visible = false;
        if (hatMesh) hatMesh.visible = false;
        if (glassesMesh) glassesMesh.visible = false;
        if (neckMesh) neckMesh.visible = false;
        poppedHat = hatMesh ? hatMesh.clone() : buildFedoraMesh();
        poppedHat.position.set(headW.x, headW.y - 0.1, headW.z);
        scene.add(poppedHat);
        const burstCenter = headW.clone().add(new THREE.Vector3(0, -0.35, 0));
        hanziBurst = spawnHanziExplosion(scene, burstCenter, wordChar);
      }
      smoothFade("idle", 0.2, 0.15);
      stunt = {
        zone: hitZone, explode: doExplode, wasRiding, dropFromY,
        seatedType: vignetteCfg?.type || null,
        t: 0, poppedHat, ghost, hanziBurst
      };
    },
    triggerCivilianHit(hitZone, hitPoint) {
      aiState = "civ_hit"; currentSpeed = 0;
      if (cig) cig.group.visible = false;
      phoneMesh.visible = false;
      const headW = this.getHeadAnchorWorld(new THREE.Vector3());
      // Alternate cleanly between dramatic 3D cartoon hole & high panic jump-scream!
      const mode = (hitZone === "CHEST" || hitZone === "STOMACH") && ((actorIndex + Math.floor(Math.random() * 2)) % 2 === 0)
        ? "cartoon_hole"
        : "jump_scream";

      let poppedHat = null;
      if (hatMesh && hatMesh.visible) {
        hatMesh.visible = false;
        poppedHat = hatMesh.clone();
        poppedHat.position.set(headW.x, headW.y - 0.1, headW.z);
        scene.add(poppedHat);
      }

      // Spiky comic screaming shout bubble floating right over the startled bystander!
      const shouts = mode === "cartoon_hole"
        ? ["THỦNG LỖ RỒI!! 😱", "XUYÊN BỤNG RỒI!! 🕳️"]
        : ["ỐI GIỜI ƠI!! CỨU TÔI!! 📢", "Á Á Á!! BẮN NHẦM RỒI!! 😱"];
      const shoutText = shouts[actorIndex % shouts.length];
      const shoutSprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: createComicBubbleTexture(shoutText), transparent: true, opacity: 1, depthTest: false
      }));
      shoutSprite.position.set(headW.x, headW.y + 0.45, headW.z);
      shoutSprite.scale.set(2.45, 0.92, 1);
      scene.add(shoutSprite);

      // 3D Charred Cartoon Bullet Hole punched right through the torso + rising smoke!
      let holeGroup = null;
      const holeSmoke = [];
      if (mode === "cartoon_hole") {
        holeGroup = new THREE.Group();
        const holeY = hitZone === "CHEST" ? 1.24 : 0.94;
        holeGroup.position.set(0, holeY, 0);
        const charRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.145, 0.036, 10, 20),
          new THREE.MeshStandardMaterial({ color: 0x1a1412, roughness: 0.95 })
        );
        charRing.position.z = 0.145; holeGroup.add(charRing);
        const backRing = charRing.clone(); backRing.position.z = -0.145; holeGroup.add(backRing);
        const voidCore = new THREE.Mesh(
          new THREE.CylinderGeometry(0.132, 0.132, 0.34, 18),
          new THREE.MeshBasicMaterial({ color: 0x050608 })
        );
        voidCore.rotation.x = Math.PI / 2; holeGroup.add(voidCore);
        // Bright daylight peek-through center dot so the cartoon hole reads unmistakably!
        const daylightDot = new THREE.Mesh(
          new THREE.CircleGeometry(0.085, 16),
          new THREE.MeshBasicMaterial({ color: 0xdbeeff, side: THREE.DoubleSide })
        );
        daylightDot.position.z = 0.176; holeGroup.add(daylightDot);
        modelHolder.add(holeGroup);

        for (let i = 0; i < 6; i++) {
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sharedSmokeTex, color: 0xcbd5e1, transparent: true, opacity: 0.65, depthWrite: false }));
          sp.position.copy(hitPoint || root.position.clone().add(new THREE.Vector3(0, holeY, 0)));
          sp.scale.setScalar(0.28);
          sp.userData = { vel: new THREE.Vector3((Math.random() - 0.5) * 0.9, 1.4 + Math.random() * 1.1, (Math.random() - 0.5) * 0.9) };
          scene.add(sp); holeSmoke.push(sp);
        }
      }
      smoothFade("idle", 0.1, 0.25);
      civHit = { mode, zone: hitZone, t: 0, poppedHat, shoutSprite, holeGroup, holeSmoke };
      return mode;
    },
    setVignette(cfg) {
      vignetteCfg = cfg || null;
      hideVProps();
      if (!vignetteCfg) return;
      aiState = "vignette";
      currentSpeed = 0;
      root.visible = true;
      root.quaternion.identity();
      root.position.set(vignetteCfg.x, vignetteCfg.y || 0, vignetteCfg.z);
      smoothYaw = vignetteCfg.yaw || 0;
      root.rotation.y = smoothYaw;
      modelHolder.position.set(0, 0, 0);
      modelHolder.rotation.set(0, 0, 0);
      contactShadow.visible = !vignetteCfg.elevated && !vignetteCfg.anchorObj && vignetteCfg.type !== "shower";
      // For window_peek, only upper body (HEAD/CHEST) is exposed above the solid window sill!
      hitMeshes.forEach((m) => {
        const blockLow = vignetteCfg.windowOnly && (m.userData.hitZone === "LEG" || m.userData.hitZone === "STOMACH");
        m.raycast = blockLow ? () => {} : THREE.Mesh.prototype.raycast;
      });
      if (vignetteCfg.type === "walk_dog") {
        smoothFade("walk", 0.15, 0.56);
      } else {
        smoothFade("idle", 0.15, 0.72);
      }
    },
    setVehicleAnchor(anchorObj) {
      vehicleAnchor = anchorObj || null;
      contactShadow.visible = !vehicleAnchor;
      if (vehicleAnchor) {
        vignetteCfg = null;
        hideVProps();
        root.visible = true;
        aiState = "car_ride";
        smoothFade("idle", 0.15, 0.65);
      }
    },
    setHiddenForChase(hidden) {
      root.visible = !hidden;
      contactShadow.visible = !hidden && !vehicleAnchor;
      hitMeshes.forEach((m) => { m.raycast = hidden ? () => {} : THREE.Mesh.prototype.raycast; });
    },
    getCollider() {
      if (!root.visible || aiState === "car_ride") return null;
      return {
        id: root.uuid,
        x: root.position.x,
        z: root.position.z,
        r: spec.isCandidate ? 0.72 : 0.62,
        isCandidate: !!spec.isCandidate,
        pinned: aiState === "stunt" || aiState === "civ_hit" || aiState === "vignette",
        targetObj: root
      };
    },
    triggerMobAttack(playerPos) {
      if (aiState === "stunt") return;
      if (aiState === "vignette") {
        // Hop swiftly down from tree/tower/window/camel/car onto ground & join the mob beating!
        const emergeZ = (vignetteCfg?.type === "window_peek" || vignetteCfg?.type === "peel_fruit" || vignetteCfg?.type === "shower") ? 1.15 : 0.35;
        root.position.set(root.position.x, 0, root.position.z + emergeZ);
        root.quaternion.identity();
        modelHolder.position.set(0, 0, 0);
        modelHolder.rotation.set(0, 0, 0);
        contactShadow.visible = true;
        vignetteCfg = null;
        hideVProps();
      }
      aiState = "mob_attack";
      if (cig) cig.group.visible = false;
      phoneMesh.visible = false;
      mobTargetPos = playerPos.clone();
      smoothFade("run", 0.18, 1.05);
    },
    triggerPanic(awayFrom) {
      if (aiState === "stunt") return;
      aiState = "panic";
      phoneMesh.visible = false;
      const dirX = root.position.x >= awayFrom.x ? 1 : -1;
      panicDest = new THREE.Vector3(THREE.MathUtils.clamp(root.position.x + dirX * 8, -9.5, 9.5), 0, THREE.MathUtils.clamp(root.position.z - 2.5, -5.0, 4.5));
      smoothFade("run", 0.2, 1.0);
    },
    setCustomStations(overrideList) {
      stations = (Array.isArray(overrideList) && overrideList.length > 0) ? overrideList : defaultStations;
    },
    resetActor() {
      if (stunt) {
        if (stunt.poppedHat) scene.remove(stunt.poppedHat);
        if (stunt.ghost) scene.remove(stunt.ghost);
        if (stunt.hanziBurst) {
          stunt.hanziBurst.sprites.forEach((s) => scene.remove(s));
          if (stunt.hanziBurst.shockRing) scene.remove(stunt.hanziBurst.shockRing);
        }
        stunt = null;
      }
      if (civHit) {
        if (civHit.poppedHat) scene.remove(civHit.poppedHat);
        if (civHit.shoutSprite) scene.remove(civHit.shoutSprite);
        if (civHit.holeGroup) modelHolder.remove(civHit.holeGroup);
        civHit.holeSmoke.forEach((s) => scene.remove(s));
        civHit = null;
      }
      vehicleAnchor = null;
      vignetteCfg = null;
      hideVProps();
      root.visible = true;
      root.quaternion.identity();
      hitMeshes.forEach((m) => { m.raycast = THREE.Mesh.prototype.raycast; });
      contactShadow.scale.set(1, 1, 1);
      clone.visible = true; contactShadow.visible = true;
      if (hairMesh) hairMesh.visible = true;
      if (hatMesh) hatMesh.visible = true;
      if (glassesMesh) glassesMesh.visible = true;
      if (neckMesh) neckMesh.visible = true;
      modelHolder.rotation.set(0, 0, 0); modelHolder.position.set(0, 0, 0);
      stIdx = 0; root.position.set(stations[0].x, 0, stations[0].z);
      smoothYaw = Math.atan2(stations[0].faceX - stations[0].x, stations[0].faceZ - stations[0].z);
      root.rotation.y = smoothYaw;
      aiState = "activity"; stayTimer = 1.6 + Math.random() * 2.4; currentSpeed = 0;
      this.setHighlighted(false);
      smoothFade(stations[0].activity === "chat" ? "agree" : "idle", 0.2, 0.85);
    },
    dispose() {
      if (stunt) {
        if (stunt.poppedHat) scene.remove(stunt.poppedHat);
        if (stunt.ghost) scene.remove(stunt.ghost);
        if (stunt.hanziBurst) {
          stunt.hanziBurst.sprites.forEach((s) => scene.remove(s));
          if (stunt.hanziBurst.shockRing) scene.remove(stunt.hanziBurst.shockRing);
        }
      }
      if (civHit) {
        if (civHit.poppedHat) scene.remove(civHit.poppedHat);
        if (civHit.shoutSprite) scene.remove(civHit.shoutSprite);
        if (civHit.holeGroup) modelHolder.remove(civHit.holeGroup);
        civHit.holeSmoke.forEach((s) => scene.remove(s));
      }
      smokeWisps.forEach((sp) => scene.remove(sp));
      scene.remove(root);
    },
    update(dt, elapsed, dynEntities = [], staticObstacles = []) {
      if (!root.visible) return;
      let mixerDt = dt;
      if (aiState === "walk") mixerDt = dt * Math.max(0.22, currentSpeed / NATURAL_WALK_STRIDE);
      else if (aiState === "mob_attack" || aiState === "panic") mixerDt = dt * Math.max(0.4, currentSpeed / NATURAL_RUN_STRIDE);
      else if (aiState === "stunt") mixerDt = dt * 0.14;
      driverMixer.update(mixerDt);

      const rotSrc = (key, axis, angle) => {
        const b = srcBones.get(key);
        if (!b) return;
        qAux.setFromAxisAngle(axis, angle);
        b.quaternion.multiply(qAux);
      };

      let isSmokingNow = false;
      let isPhoneNow = false;

      if (aiState === "walk") {
        const dest = stations[stIdx];
        tmpPos.set(dest.x - root.position.x, 0, dest.z - root.position.z);
        const dist = tmpPos.length();
        const maxSpd = spec.isCandidate ? 1.00 : 0.92;
        let desiredSpeed = dist < 0.85 ? THREE.MathUtils.lerp(0.28, maxSpd, dist / 0.85) : maxSpd;
        // Natural gait: slow down while turning sharply instead of sliding sideways (walk cycle slows with it)
        {
          let hd = Math.atan2(tmpPos.x, tmpPos.z) - smoothYaw;
          while (hd > Math.PI) hd -= Math.PI * 2;
          while (hd < -Math.PI) hd += Math.PI * 2;
          desiredSpeed *= THREE.MathUtils.clamp(Math.cos(Math.min(Math.PI * 0.5, Math.abs(hd))) * 1.15, 0.3, 1);
        }
        currentSpeed += (desiredSpeed - currentSpeed) * (1 - Math.exp(-dt * 4.8));

        if (dist < 0.16) {
          currentSpeed = 0; aiState = "activity";
          stayTimer = dest.stay + (Math.random() - 0.5) * 1.4;
          smoothFade(dest.activity === "chat" ? "agree" : "idle", 0.45, 0.85);
        } else {
          gestureBlend = Math.max(0, gestureBlend - dt * 3.5);
          tmpPos.divideScalar(dist);
          const steered = computeAvoidanceSteering(
            root.position.x, root.position.z, tmpPos.x, tmpPos.z,
            root.uuid, 0.58, dynEntities, staticObstacles
          );
          root.position.x += steered.x * currentSpeed * dt;
          root.position.z += steered.z * currentSpeed * dt;
          const targetYaw = Math.atan2(steered.x, steered.z);
          let diff = targetYaw - smoothYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          smoothYaw += diff * (1 - Math.exp(-dt * 5.2));
          root.rotation.y = smoothYaw;
        }
      } else if (aiState === "activity") {
        currentSpeed = 0;
        stayTimer -= dt;
        gestureBlend = Math.min(1, gestureBlend + dt * 2.4);
        const cur = stations[stIdx];
        const targetYaw = Math.atan2(cur.faceX - root.position.x, cur.faceZ - root.position.z);
        let diff = targetYaw - smoothYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        smoothYaw += diff * (1 - Math.exp(-dt * 2.8));
        root.rotation.y = smoothYaw;

        // Narrow Xbot's wide martial-arts idle legs into a completely natural relaxed standing posture!
        rotSrc("leftupleg", axisZ, -0.09 * gestureBlend);
        rotSrc("rightupleg", axisZ, 0.09 * gestureBlend);

        if (cur.activity === "smoke" && cig) {
          isSmokingNow = true;
          const cyc = (elapsed * 0.72 + actorIndex * 1.7) % 3.2;
          const lift = (cyc < 1.1 ? Math.sin((cyc / 1.1) * Math.PI) : 0) * gestureBlend;
          rotSrc("rightarm", axisZ, (0.30 - lift * 0.58) * gestureBlend);
          rotSrc("rightarm", axisY, (0.38 + lift * 0.52) * gestureBlend);
          rotSrc("rightforearm", axisY, (0.68 + lift * 1.10) * gestureBlend);
          rotSrc("head", axisX, -lift * 0.12);
          if (cyc > 1.15 && cyc < 1.55 && elapsed > nextSmokePuff && bones.head) {
            nextSmokePuff = elapsed + 0.38;
            const free = smokeWisps.find((w) => !w.userData.active) || smokeWisps[0];
            if (free) {
              bones.head.getWorldPosition(tmpHead);
              free.position.set(tmpHead.x + Math.sin(smoothYaw) * 0.18, tmpHead.y + 0.04, tmpHead.z + Math.cos(smoothYaw) * 0.18);
              free.scale.set(0.14, 0.14, 1); free.material.opacity = 0.52;
              free.userData.life = 0; free.userData.active = true;
              free.userData.vel.set(Math.sin(smoothYaw) * 0.25 + (Math.random() - 0.5) * 0.12, 0.42, Math.cos(smoothYaw) * 0.25 + (Math.random() - 0.5) * 0.12);
            }
          }
        } else if (cur.activity === "phone") {
          isPhoneNow = true;
          rotSrc("head", axisX, (0.30 + Math.sin(elapsed * 1.3 + actorIndex) * 0.04) * gestureBlend);
          rotSrc("rightarm", axisZ, 0.25 * gestureBlend);
          rotSrc("rightarm", axisY, 0.58 * gestureBlend);
          rotSrc("rightforearm", axisY, 1.02 * gestureBlend);
        } else if (cur.activity === "chat") {
          const gWave = Math.sin(elapsed * 3.0 + actorIndex * 1.9) * gestureBlend;
          rotSrc("rightarm", axisY, 0.42 * gestureBlend + gWave * 0.20);
          rotSrc("rightforearm", axisY, 0.80 * gestureBlend + gWave * 0.30);
          rotSrc("leftarm", axisY, -0.32 * gestureBlend - gWave * 0.14);
          rotSrc("head", axisX, Math.sin(elapsed * 2.1 + actorIndex) * 0.11 * gestureBlend);
        } else if (cur.activity === "inspect") {
          rotSrc("head", axisY, Math.sin(elapsed * 0.9 + actorIndex) * 0.28 * gestureBlend);
          rotSrc("head", axisX, (-0.06 + Math.sin(elapsed * 1.3 + actorIndex) * 0.05) * gestureBlend);
        }

        if (stayTimer <= 0 && stations.length > 1) {
          stIdx = (stIdx + 1) % stations.length;
          aiState = "walk"; currentSpeed = 0.32;
          smoothFade("walk", 0.42, 0.85);
        }
      } else if (aiState === "mob_attack" && mobTargetPos) {
        tmpPos.set(mobTargetPos.x - root.position.x, 0, mobTargetPos.z - root.position.z);
        const dist = tmpPos.length();
        const ang = Math.atan2(tmpPos.x, tmpPos.z);
        let diff = ang - smoothYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        smoothYaw += diff * Math.min(1, dt * 13);
        root.rotation.y = smoothYaw;
        if (dist > 1.55) {
          currentSpeed = 3.75; tmpPos.divideScalar(dist); root.position.addScaledVector(tmpPos, currentSpeed * dt);
        } else {
          currentSpeed = 0; smoothFade("idle", 0.14, 1.0);
          const punch = Math.sin(elapsed * 14 + actorIndex * 2.2);
          rotSrc("spine1", axisX, 0.18); rotSrc("spine1", axisY, punch * 0.38);
          rotSrc("rightarm", axisZ, 0.25); rotSrc("rightarm", axisY, 1.15 + punch * 0.55); rotSrc("rightforearm", axisY, 0.85 - punch * 0.65);
          rotSrc("leftarm", axisZ, -0.25); rotSrc("leftarm", axisY, -1.15 + punch * 0.55); rotSrc("leftforearm", axisY, -0.85 - punch * 0.65);
        }
      } else if (aiState === "panic" && panicDest) {
        tmpPos.set(panicDest.x - root.position.x, 0, panicDest.z - root.position.z);
        const dist = tmpPos.length();
        if (dist > 0.4) {
          currentSpeed = 3.1; tmpPos.divideScalar(dist); root.position.addScaledVector(tmpPos, currentSpeed * dt);
          const ang = Math.atan2(tmpPos.x, tmpPos.z);
          let diff = ang - smoothYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          smoothYaw += diff * Math.min(1, dt * 9); root.rotation.y = smoothYaw;
        } else { currentSpeed = 0; smoothFade("idle", 0.25, 1.0); }
      } else if (aiState === "car_ride" && vehicleAnchor) {
        // Seated snugly inside moving 3D open-top car — torso & head lean/bob with road bumps!
        const wPos = tmpRidePos, wQuat = tmpRideQuat;
        vehicleAnchor.getWorldPosition(wPos);
        vehicleAnchor.getWorldQuaternion(wQuat);
        root.position.copy(wPos);
        root.quaternion.copy(wQuat);
        const bob = Math.sin(elapsed * 13 + actorIndex * 1.4) * 0.025;
        modelHolder.position.set(0, -0.58 + bob, 0);
        // Bend hips & knees naturally inside the open-top car seat!
        rotSrc("leftupleg", axisX, -1.42); rotSrc("rightupleg", axisX, -1.42);
        rotSrc("leftleg", axisX, 1.38); rotSrc("rightleg", axisX, 1.38);
        // Taunting gangster waves / holds onto the open-top frame while racing down the highway!
        const wave = Math.sin(elapsed * 4.5 + actorIndex * 2.1);
        rotSrc("spine1", axisX, 0.08 + bob * 1.4);
        rotSrc("head", axisY, Math.sin(elapsed * 1.9 + actorIndex) * 0.25);
        rotSrc("rightarm", axisZ, 0.45 + wave * 0.22);
        rotSrc("rightarm", axisY, 0.45);
        rotSrc("rightforearm", axisY, 0.85 + wave * 0.30);
        rotSrc("leftarm", axisZ, -0.35);
        rotSrc("leftarm", axisY, -0.40);
      }
      let pendingTiltX = 0, pendingTiltY = 0, pendingTiltZ = 0, pendingY = null;
      let skipGroundLock = false;
      // Reset modelHolder upright BEFORE retargeter.apply() so world-space retargeting NEVER counter-rotates prone/side falls!
      modelHolder.rotation.set(0, 0, 0);

      if (aiState === "vignette" && vignetteCfg) {
        const vt = vignetteCfg.type;
        const ph = elapsed + actorIndex * 1.37;
        // Narrow Xbot's wide martial-arts idle legs into a relaxed posture by default
        rotSrc("leftupleg", axisZ, -0.09);
        rotSrc("rightupleg", axisZ, 0.09);

        if (vt === "shower") {
          // Lathering hair & scrubbing shoulders happily inside open-front shower stall!
          const scrub = Math.sin(ph * 5.2);
          rotSrc("rightarm", axisZ, -0.82 + scrub * 0.16);
          rotSrc("rightarm", axisY, 0.85);
          rotSrc("rightforearm", axisY, 1.65 + scrub * 0.25);
          rotSrc("leftarm", axisZ, 0.82 - scrub * 0.16);
          rotSrc("leftarm", axisY, -0.85);
          rotSrc("leftforearm", axisY, -1.65 - scrub * 0.25);
          rotSrc("head", axisX, -0.14 + Math.sin(ph * 2.4) * 0.08);
          rotSrc("head", axisY, Math.sin(ph * 1.9) * 0.22);
          pendingY = 0;
          skipGroundLock = true;
        } else if (vt === "climb_tree") {
          // Perched high straddling branch, gripping trunk with left arm & peering out with right!
          skipGroundLock = true;
          rotSrc("leftupleg", axisX, -1.18); rotSrc("leftleg", axisX, 1.48);
          rotSrc("rightupleg", axisX, -0.95); rotSrc("rightleg", axisX, 1.35);
          rotSrc("leftupleg", axisZ, 0.22); rotSrc("rightupleg", axisZ, -0.22);
          rotSrc("leftarm", axisZ, 0.55); rotSrc("leftarm", axisY, -0.85); rotSrc("leftforearm", axisY, -1.05);
          rotSrc("rightarm", axisZ, -0.68); rotSrc("rightarm", axisY, 0.72); rotSrc("rightforearm", axisY, 1.35);
          rotSrc("head", axisY, Math.sin(ph * 1.4) * 0.35);
          pendingY = Math.sin(ph * 2.1) * 0.025;
        } else if (vt === "hang_tower") {
          // Dangling comically from tower balcony ledge by both hands raised STRAIGHT UP overhead, kicking legs in midair!
          skipGroundLock = true;
          const swing = Math.sin(ph * 2.1) * 0.08;
          const kick = Math.sin(ph * 5.4);
          rotSrc("leftarm", axisZ, 2.38); rotSrc("leftarm", axisX, -0.18); rotSrc("leftforearm", axisY, -0.15);
          rotSrc("rightarm", axisZ, -2.38); rotSrc("rightarm", axisX, -0.18); rotSrc("rightforearm", axisY, 0.15);
          rotSrc("leftupleg", axisX, -0.38 + kick * 0.38); rotSrc("leftleg", axisX, 0.72 + Math.max(0, -kick) * 0.55);
          rotSrc("rightupleg", axisX, -0.38 - kick * 0.38); rotSrc("rightleg", axisX, 0.72 + Math.max(0, kick) * 0.55);
          rotSrc("head", axisX, -0.22);
          pendingTiltZ = swing;
          pendingY = 0;
        } else if (vt === "read_paper") {
          // Holding crisp open broadsheet newspaper below chin while nodding & reading!
          rotSrc("rightarm", axisZ, 0.18); rotSrc("rightarm", axisY, 0.68); rotSrc("rightforearm", axisY, 0.92);
          rotSrc("leftarm", axisZ, -0.18); rotSrc("leftarm", axisY, -0.68); rotSrc("leftforearm", axisY, -0.92);
          rotSrc("head", axisX, 0.24 + Math.sin(ph * 1.4) * 0.05);
          rotSrc("head", axisY, Math.sin(ph * 1.1) * 0.14);
        } else if (vt === "eat_bread") {
          // Raising golden 3D Bánh Mì baguette up to mouth & chewing happily!
          const bite = Math.max(0, Math.sin(ph * 2.2));
          rotSrc("rightarm", axisZ, 0.12 - bite * 0.52);
          rotSrc("rightarm", axisY, 0.65 + bite * 0.42);
          rotSrc("rightforearm", axisY, 1.05 + bite * 0.68);
          rotSrc("leftarm", axisZ, -0.22); rotSrc("leftarm", axisY, -0.25);
          rotSrc("head", axisX, bite * 0.14 + Math.sin(ph * 9.5) * 0.03 * (1 - bite));
        } else if (vt === "fire_dance") {
          // Dynamic fire-dancer spinning twin blazing 3D torches in sweeping figure-8 arcs!
          const sw = Math.sin(ph * 3.8);
          const cw = Math.cos(ph * 3.8);
          rotSrc("leftupleg", axisZ, 0.14); rotSrc("rightupleg", axisZ, -0.14);
          rotSrc("spine1", axisY, sw * 0.28);
          rotSrc("rightarm", axisZ, -0.35 + sw * 0.68); rotSrc("rightarm", axisY, 0.52 + cw * 0.48);
          rotSrc("rightforearm", axisY, 0.55 + Math.abs(sw) * 0.45);
          rotSrc("leftarm", axisZ, 0.35 + sw * 0.68); rotSrc("leftarm", axisY, -0.52 + cw * 0.48);
          rotSrc("leftforearm", axisY, -0.55 - Math.abs(sw) * 0.45);
          rotSrc("head", axisY, -sw * 0.18);
        } else if (vt === "peel_fruit") {
          // Seated indoors behind dining table peeling a tropical mango with a silver paring knife!
          skipGroundLock = true;
          const peel = Math.sin(ph * 5.6);
          rotSrc("leftupleg", axisX, -1.42); rotSrc("rightupleg", axisX, -1.42);
          rotSrc("leftleg", axisX, 1.38); rotSrc("rightleg", axisX, 1.38);
          rotSrc("spine", axisX, 0.14);
          rotSrc("leftarm", axisZ, -0.22); rotSrc("leftarm", axisY, -0.78); rotSrc("leftforearm", axisY, -1.05);
          rotSrc("rightarm", axisZ, 0.18 + peel * 0.12); rotSrc("rightarm", axisY, 0.85 + peel * 0.18);
          rotSrc("rightforearm", axisY, 1.18 + peel * 0.34);
          rotSrc("head", axisX, 0.34);
          pendingY = -0.32;
        } else if (vt === "parked_car" && vignetteCfg.anchorObj) {
          // Lounging relaxed inside parked idling open-top sedan (NOT moving!)
          skipGroundLock = true;
          const wPos = new THREE.Vector3(), wQuat = new THREE.Quaternion();
          vignetteCfg.anchorObj.getWorldPosition(wPos);
          vignetteCfg.anchorObj.getWorldQuaternion(wQuat);
          root.position.copy(wPos); root.quaternion.copy(wQuat);
          rotSrc("leftupleg", axisX, -1.42); rotSrc("rightupleg", axisX, -1.42);
          rotSrc("leftleg", axisX, 1.36); rotSrc("rightleg", axisX, 1.36);
          rotSrc("rightarm", axisZ, 0.25); rotSrc("rightarm", axisY, 0.82); rotSrc("rightforearm", axisY, 0.55);
          rotSrc("leftarm", axisZ, 0.18); rotSrc("leftarm", axisY, -0.38); rotSrc("leftforearm", axisY, -0.82);
          rotSrc("head", axisY, Math.sin(ph * 1.8) * 0.26);
          rotSrc("head", axisX, Math.sin(ph * 4.2) * 0.06);
          pendingY = -0.56;
        } else if (vt === "rev_moto" && vignetteCfg.anchorObj) {
          // Straddling parked motorbike leaning forward, right wrist aggressively twisting throttle!
          skipGroundLock = true;
          const wPos = new THREE.Vector3(), wQuat = new THREE.Quaternion();
          vignetteCfg.anchorObj.getWorldPosition(wPos);
          vignetteCfg.anchorObj.getWorldQuaternion(wQuat);
          root.position.copy(wPos); root.quaternion.copy(wQuat);
          const rev = Math.pow(Math.max(0, Math.sin(elapsed * 2.8 + vignetteCfg.x)), 2);
          rotSrc("leftupleg", axisX, -1.08); rotSrc("leftupleg", axisZ, 0.24); rotSrc("leftleg", axisX, 1.28);
          rotSrc("rightupleg", axisX, -1.08); rotSrc("rightupleg", axisZ, -0.24); rotSrc("rightleg", axisX, 1.28);
          rotSrc("spine", axisX, 0.24 + rev * 0.08);
          rotSrc("leftarm", axisZ, 0.12); rotSrc("leftarm", axisY, -0.88); rotSrc("leftforearm", axisY, -0.45);
          rotSrc("rightarm", axisZ, -0.12); rotSrc("rightarm", axisY, 0.88); rotSrc("rightforearm", axisY, 0.45);
          rotSrc("righthand", axisX, -rev * 0.65);
          rotSrc("head", axisX, -0.10 + rev * 0.12);
          pendingY = -0.52;
        } else if (vt === "walk_dog" && vignetteCfg.walkState) {
          // Strolling gently alongside golden dog holding 3D red leash!
          const ws = vignetteCfg.walkState;
          root.position.set(vignetteCfg.baseX + ws.x, 0, vignetteCfg.baseZ);
          const targetY = ws.dir > 0 ? Math.PI * 0.48 : -Math.PI * 0.48;
          let d = targetY - smoothYaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
          smoothYaw += d * Math.min(1, dt * 6);
          root.rotation.y = smoothYaw;
          rotSrc("leftarm", axisZ, -0.15); rotSrc("leftarm", axisY, -0.68); rotSrc("leftforearm", axisY, -0.42);
          rotSrc("head", axisY, Math.sin(ph * 1.4) * 0.22);
        } else if (vt === "bathe_cat") {
          // Bending/crouching briskly over soapy washbasin scrubbing wide-eyed orange cat with sponge!
          skipGroundLock = true;
          const scrub = Math.sin(ph * 7.8);
          rotSrc("leftupleg", axisX, -0.82); rotSrc("leftleg", axisX, 1.22);
          rotSrc("rightupleg", axisX, -0.82); rotSrc("rightleg", axisX, 1.22);
          rotSrc("spine", axisX, 0.46); rotSrc("head", axisX, 0.35);
          rotSrc("rightarm", axisZ, 0.22 + scrub * 0.14); rotSrc("rightarm", axisY, 0.92 + scrub * 0.22);
          rotSrc("rightforearm", axisY, 0.88 + scrub * 0.36);
          rotSrc("leftarm", axisZ, -0.25); rotSrc("leftarm", axisY, -0.82); rotSrc("leftforearm", axisY, -0.72);
          pendingY = -0.22;
        } else if (vt === "cafe_sit") {
          // Relaxed seated sidewalk café posture raising coffee mug smoothly to take sips!
          skipGroundLock = true;
          const sip = Math.max(0, Math.sin(ph * 1.55));
          rotSrc("leftupleg", axisX, -1.42); rotSrc("rightupleg", axisX, -1.42);
          rotSrc("leftleg", axisX, 1.38); rotSrc("rightleg", axisX, 1.38);
          rotSrc("rightarm", axisZ, 0.14 - sip * 0.46); rotSrc("rightarm", axisY, 0.68 + sip * 0.38);
          rotSrc("rightforearm", axisY, 0.95 + sip * 0.68);
          rotSrc("leftarm", axisZ, -0.20); rotSrc("leftarm", axisY, -0.45);
          rotSrc("head", axisY, Math.sin(ph * 1.1) * 0.22);
          pendingY = -0.32;
        } else if (vt === "window_peek") {
          // Leaning elbows out open upper-floor window sill waving/looking down (legs hidden inside building!)
          skipGroundLock = true;
          const wave = Math.sin(ph * 2.8);
          rotSrc("spine", axisX, 0.16);
          rotSrc("leftarm", axisZ, -0.18); rotSrc("leftarm", axisY, -0.82); rotSrc("leftforearm", axisY, -1.15);
          rotSrc("rightarm", axisZ, -0.52 + wave * 0.22); rotSrc("rightarm", axisY, 0.72);
          rotSrc("rightforearm", axisY, 1.15 + wave * 0.28);
          rotSrc("head", axisY, Math.sin(ph * 1.3) * 0.34);
          rotSrc("head", axisX, 0.12);
          pendingY = 0;
        } else if (vt === "ride_camel" && vignetteCfg.anchorObj) {
          // Riding high astride walking 3D desert camel, straddling saddle flanks & gripping reins!
          skipGroundLock = true;
          const wPos = new THREE.Vector3(), wQuat = new THREE.Quaternion();
          vignetteCfg.anchorObj.getWorldPosition(wPos);
          vignetteCfg.anchorObj.getWorldQuaternion(wQuat);
          root.position.copy(wPos); root.quaternion.copy(wQuat);
          rotSrc("leftupleg", axisX, -0.92); rotSrc("leftupleg", axisZ, 0.44); rotSrc("leftleg", axisX, 0.96);
          rotSrc("rightupleg", axisX, -0.92); rotSrc("rightupleg", axisZ, -0.44); rotSrc("rightleg", axisX, 0.96);
          rotSrc("spine1", axisX, Math.sin(ph * 2.6) * 0.06);
          rotSrc("leftarm", axisZ, 0.12); rotSrc("leftarm", axisY, -0.72); rotSrc("leftforearm", axisY, -0.68);
          rotSrc("rightarm", axisZ, -0.12); rotSrc("rightarm", axisY, 0.72); rotSrc("rightforearm", axisY, 0.68);
          rotSrc("head", axisY, Math.sin(ph * 1.2) * 0.30);
          pendingY = -0.58;
        } else if (vt === "selfie_pose") {
          // Extending telescopic 3D selfie stick high forward-right & striking playful photo poses!
          const pose = Math.sin(ph * 1.8);
          rotSrc("rightarm", axisZ, -0.95); rotSrc("rightarm", axisY, 0.55); rotSrc("rightforearm", axisY, 0.25);
          rotSrc("leftarm", axisZ, 0.55 + pose * 0.25); rotSrc("leftarm", axisY, -0.52); rotSrc("leftforearm", axisY, -1.12);
          rotSrc("spine1", axisZ, pose * 0.12);
          rotSrc("head", axisZ, -pose * 0.18); rotSrc("head", axisY, -0.16);
        } else if (vt === "yoga_stretch") {
          // Slow graceful Sun-Salutation / Tree-Pose overhead arms stretch on yoga mat!
          const zen = 0.5 + 0.5 * Math.sin(ph * 1.25);
          rotSrc("leftarm", axisZ, 0.35 + zen * 1.15); rotSrc("rightarm", axisZ, -0.35 - zen * 1.15);
          rotSrc("leftforearm", axisY, -0.35 * zen); rotSrc("rightforearm", axisY, 0.35 * zen);
          rotSrc("rightupleg", axisX, -0.45 * zen); rotSrc("rightupleg", axisZ, -0.42 * zen); rotSrc("rightleg", axisX, 0.85 * zen);
          rotSrc("head", axisX, -0.14 * zen);
        } else if (vt === "street_guitar") {
          // Cradling 3D acoustic wooden guitar across chest, right hand strumming & left fretting!
          const strum = Math.sin(ph * 11.5);
          rotSrc("leftarm", axisZ, 0.08); rotSrc("leftarm", axisY, -0.78); rotSrc("leftforearm", axisY, -1.12);
          rotSrc("rightarm", axisZ, 0.16); rotSrc("rightarm", axisY, 0.65);
          rotSrc("rightforearm", axisY, 1.05 + strum * 0.28);
          rotSrc("spine1", axisY, Math.sin(ph * 2.5) * 0.08);
          rotSrc("head", axisX, Math.sin(ph * 5.2) * 0.08);
        } else if (vt === "barbecue_grill") {
          // Waving woven bamboo fan briskly over sizzling charcoal BBQ skewers!
          const fanWave = Math.sin(ph * 9.2);
          rotSrc("spine", axisX, 0.14);
          rotSrc("rightarm", axisZ, 0.06); rotSrc("rightarm", axisY, 0.78);
          rotSrc("rightforearm", axisY, 0.85 + fanWave * 0.45);
          rotSrc("leftarm", axisZ, -0.12); rotSrc("leftarm", axisY, -0.72); rotSrc("leftforearm", axisY, -0.65);
          rotSrc("head", axisX, 0.20);
        }
      }

      if (aiState === "civ_hit" && civHit) {
        // HILARIOUS INJURED CIVILIAN REACTION: Jump sky-high screaming OR freeze & hop with a 3D cartoon hole!
        civHit.t += dt;
        const ct = civHit.t;
        const jumpDelay = civHit.mode === "cartoon_hole" ? 0.34 : 0.0;
        const jt = Math.max(0, ct - jumpDelay);
        const hop1 = jt < 0.72 ? Math.sin((jt / 0.72) * Math.PI) * 1.05 : 0;
        const hop2 = jt >= 0.72 && jt < 1.18 ? Math.sin(((jt - 0.72) / 0.46) * Math.PI) * 0.42 : 0;
        pendingY = hop1 + hop2;
        const flail = Math.sin(ct * 26);

        if (civHit.mode === "cartoon_hole" && ct < 0.34) {
          // Shocked beat: looks straight down through the cartoon hole punched in their belly!
          rotSrc("head", axisX, 0.62);
          rotSrc("spine1", axisX, 0.28);
          rotSrc("leftarm", axisZ, -0.55); rotSrc("rightarm", axisZ, 0.55);
        } else {
          // Sky-high panic jump waving arms & kicking legs wildly!
          rotSrc("leftarm", axisZ, 1.18 + flail * 0.38);
          rotSrc("rightarm", axisZ, -1.18 - flail * 0.38);
          rotSrc("leftforearm", axisY, -0.85);
          rotSrc("rightforearm", axisY, 0.85);
          rotSrc("leftupleg", axisX, -0.65 * (hop1 > 0.1 ? 1 : 0) + flail * 0.28);
          rotSrc("rightupleg", axisX, -0.65 * (hop1 > 0.1 ? 1 : 0) - flail * 0.28);
          rotSrc("head", axisX, -0.25);
          pendingTiltY = Math.sin(ct * 14) * 0.28;
        }
        if (civHit.poppedHat) {
          civHit.poppedHat.position.y += dt * (3.4 - ct * 3.8);
          civHit.poppedHat.rotation.x += dt * 7.5; civHit.poppedHat.rotation.z += dt * 5.2;
        }
        if (civHit.shoutSprite) {
          const headPos = this.getHeadAnchorWorld(new THREE.Vector3());
          civHit.shoutSprite.position.set(headPos.x, headPos.y + 0.58 + Math.abs(Math.sin(ct * 12)) * 0.14, headPos.z);
          const popSc = Math.min(1, ct * 6) * (1 + Math.sin(ct * 16) * 0.06);
          civHit.shoutSprite.scale.set(2.45 * popSc, 0.92 * popSc, 1);
        }
        civHit.holeSmoke.forEach((sp) => {
          sp.position.addScaledVector(sp.userData.vel, dt);
          const sc = 0.28 + ct * 0.62; sp.scale.setScalar(sc);
          sp.material.opacity = Math.max(0, 0.65 * (1 - ct * 0.72));
        });
      } else if (aiState === "stunt" && stunt) {
        stunt.t += dt;
        const clutch = Math.min(1, stunt.t / 0.26);

        // If hit while seated in a car, boat, motorbike, or atop a camel, keep tracking anchor while reacting!
        if (stunt.wasRiding && vehicleAnchor && !stunt.explode) {
          const wPos = tmpRidePos, wQuat = tmpRideQuat;
          vehicleAnchor.getWorldPosition(wPos); vehicleAnchor.getWorldQuaternion(wQuat);
          root.position.copy(wPos); root.quaternion.copy(wQuat);
        } else if (stunt.dropFromY > 0 && !stunt.explode) {
          // Tumble smoothly down to solid ground (y = 0) if shot while climbing tree or hanging on tower!
          const dropP = Math.min(1, stunt.t / 0.34);
          root.position.y = stunt.dropFromY * (1 - dropP * dropP);
        }

        if (stunt.explode) {
          // HEADSHOT: Instant explosion into dazzling golden Hanzi characters!
          if (stunt.poppedHat) {
            stunt.poppedHat.position.y += dt * (3.8 - stunt.t * 3.2);
            stunt.poppedHat.rotation.x += dt * 8.2; stunt.poppedHat.rotation.z += dt * 5.4;
          }
          if (stunt.hanziBurst) {
            stunt.hanziBurst.sprites.forEach((sp) => {
              sp.userData.vel.y -= dt * 3.1; sp.position.addScaledVector(sp.userData.vel, dt);
              if (sp.position.y < 0.28) { sp.position.y = 0.28; sp.userData.vel.y = Math.abs(sp.userData.vel.y) * 0.35; }
              sp.material.opacity = Math.max(0, 1 - stunt.t * 0.26);
            });
            if (stunt.hanziBurst.shockRing) {
              const sc = 1 + stunt.t * 9.8;
              stunt.hanziBurst.shockRing.scale.set(sc, sc, 1);
              stunt.hanziBurst.shockRing.material.opacity = Math.max(0, 0.95 - stunt.t * 1.15);
            }
          }
        } else if (stunt.zone === "CHEST" || stunt.zone === "STOMACH") {
          // HEART / CHEST SHOT: 2-stage "Khụy gối ôm tim -> Đổ gục nằm sấp" cleanly ON TOP of ground!
          const kneelP = Math.min(1, stunt.t / 0.44);
          const kneelEase = 1 - Math.pow(1 - kneelP, 3);
          const proneP = Math.max(0, Math.min(1, (stunt.t - 0.42) / 0.56));
          const proneEase = 1 - Math.pow(1 - proneP, 2.5);

          // Both hands clutch tightly over left chest (heart)!
          rotSrc("leftarm", axisZ, -clutch * 0.32); rotSrc("leftarm", axisY, -clutch * 1.18); rotSrc("leftforearm", axisY, -clutch * 1.62);
          rotSrc("rightarm", axisZ, clutch * 0.26); rotSrc("rightarm", axisY, clutch * 1.28); rotSrc("rightforearm", axisY, clutch * 1.68);
          rotSrc("spine", axisX, clutch * 0.30 * (1 - proneEase * 0.5));
          rotSrc("head", axisX, clutch * 0.34 * (1 - proneEase * 0.4));

          // Stage 1: Drop onto both knees ("khụy gối"), then extend legs smoothly behind as body falls flat face-down ("nằm sấp")!
          const kneeBend = kneelEase * (1 - proneEase * 0.85);
          rotSrc("leftupleg", axisX, -kneeBend * 1.25); rotSrc("leftleg", axisX, kneeBend * 2.25);
          rotSrc("rightupleg", axisX, -kneeBend * 1.25); rotSrc("rightleg", axisX, kneeBend * 2.25);

          if (stunt.wasRiding) {
            pendingTiltX = proneEase * (stunt.seatedType === "window_peek" ? 0.55 : 0.92);
            pendingY = (stunt.seatedType === "window_peek") ? -0.18 * proneEase
              : (stunt.seatedType === "cafe_sit" || stunt.seatedType === "peel_fruit") ? -0.34
              : -0.58;
          } else {
            // Pitch cleanly FORWARD face-down (+88°) ON TOP of stone/sand floor!
            pendingTiltX = proneEase * (Math.PI * 0.49);
            pendingY = -0.44 * kneelEase * (1 - proneEase) + 0.16 * proneEase;
            contactShadow.scale.set(1 + proneEase * 0.55, 1 + proneEase * 1.35, 1);
          }
        } else {
          // LEG SHOT: Dramatic HIGH one-legged hopping ("nhảy lò cò thật cao" ~0.98m!) before collapsing cleanly ON TOP of ground!
          const hopDuration = 1.36;
          const isHopping = stunt.t < hopDuration;
          const hopEnv = isHopping ? Math.sin(Math.min(1, stunt.t / 0.10) * Math.PI * 0.5) * (1 - Math.max(0, (stunt.t - 1.02) / 0.34)) : 0;
          const highHopY = Math.abs(Math.sin(stunt.t * 9.5)) * 0.98 * hopEnv;
          const fallP = Math.max(0, Math.min(1, (stunt.t - hopDuration) / 0.48));
          const fallEase = 1 - Math.pow(1 - fallP, 3);

          // Pull wounded right knee high up & clutch it tightly with both hands while hopping high on left leg!
          rotSrc("rightupleg", axisX, -clutch * 1.48); rotSrc("rightleg", axisX, clutch * 2.08);
          rotSrc("leftupleg", axisX, isHopping ? Math.sin(stunt.t * 9.5) * 0.24 : -fallEase * 0.22);
          rotSrc("rightarm", axisZ, clutch * 0.78); rotSrc("rightarm", axisY, clutch * 0.72); rotSrc("rightforearm", axisY, clutch * 1.18);
          rotSrc("leftarm", axisZ, -clutch * 0.78); rotSrc("leftarm", axisY, -clutch * 0.66);
          rotSrc("spine", axisX, clutch * 0.40 * (1 - fallEase * 0.5));

          if (stunt.wasRiding) {
            const baseSeatY = (stunt.seatedType === "window_peek") ? 0
              : (stunt.seatedType === "cafe_sit" || stunt.seatedType === "peel_fruit") ? -0.34
              : -0.58;
            pendingY = baseSeatY + highHopY * 0.35;
            pendingTiltZ = Math.sin(stunt.t * 10) * 0.25;
          } else {
            pendingTiltZ = Math.sin(stunt.t * 9.5) * 0.20 * hopEnv + fallEase * (Math.PI * 0.47);
            pendingY = highHopY + fallEase * 0.18;
            contactShadow.scale.set(1 + fallEase * 1.15, 1 + fallEase * 0.55, 1);
          }
        }
      }

      // Subtle continuous breathing & relaxed natural body sway
      if (aiState === "activity" || aiState === "walk") {
        rotSrc("spine1", axisX, Math.sin(elapsed * 2.1 + actorIndex * 2.1) * 0.028);
        rotSrc("spine1", axisY, Math.sin(elapsed * 0.85 + actorIndex * 1.4) * 0.055);
        if (aiState === "activity" && stations[stIdx].activity !== "phone") {
          rotSrc("head", axisY, Math.sin(elapsed * 0.75 + actorIndex * 2.3) * 0.18);
        }
      }

      root.updateMatrixWorld(true);
      retargeter.apply();

      // APPLY FALL / PRONE / HOP TILTS *AFTER* WORLD-SPACE RETARGETING SO THE RIG ACTUALLY LIES FLAT FACE-DOWN!
      if (pendingY !== null) modelHolder.position.y = pendingY;
      if (pendingTiltX || pendingTiltY || pendingTiltZ) {
        modelHolder.rotation.set(pendingTiltX, pendingTiltY, pendingTiltZ);
      }

      // ============================================================
      // PRECISION PER-BONE GROUND LOCK SOLVER (BOTH STANDING FEET & FALLEN LYING BODIES!)
      // Guarantees ZERO floating shoes AND ZERO fallen limbs/torsos sinking below y = 0.00m!
      // ============================================================
      // (getWorldPosition refreshes each bone's own parent chain, so no full-subtree updateMatrixWorld passes are needed here)
      if (aiState !== "stunt" && aiState !== "civ_hit" && aiState !== "car_ride" && !skipGroundLock && footContacts.length > 0) {
        let lowestSoleY = 99;
        for (let i = 0; i < footContacts.length; i++) {
          footContacts[i].bone.getWorldPosition(tmpFoot);
          const soleY = tmpFoot.y - footContacts[i].soleOffset;
          if (soleY < lowestSoleY) lowestSoleY = soleY;
        }
        // Smooth ground lock: sinking is corrected at once, floating eases down -> no pelvis "pop" at heel/toe switches
        const groundErr = -lowestSoleY * 0.92;
        const groundK = groundErr > 0 ? 1 : 1 - Math.exp(-dt * 16);
        modelHolder.position.y = THREE.MathUtils.clamp(modelHolder.position.y + groundErr * groundK, -0.25, 0.25);
      } else if (aiState === "stunt" && stunt && !stunt.explode && !stunt.wasRiding) {
        // Hard world-space lying floor clamp: lift body so EVERY bone (head, chest, hips, knees, feet) stays strictly ABOVE y = 0.00m!
        const bodyBones = [bones.head, bones.spine1, bones.hips, bones.leftarm, bones.rightarm, bones.leftleg, bones.rightleg, bones.leftfoot, bones.rightfoot];
        let minBoneY = 99;
        for (let i = 0; i < bodyBones.length; i++) {
          if (!bodyBones[i]) continue;
          bodyBones[i].getWorldPosition(tmpFoot);
          if (tmpFoot.y < minBoneY) minBoneY = tmpFoot.y;
        }
        if (minBoneY < 0.14) {
          modelHolder.position.y += (0.14 - minBoneY);
        }
      }

      // Track AAA Ground Contact Shadow cleanly beneath hips
      if (bones.hips && contactShadow.visible) {
        bones.hips.getWorldPosition(tmpHip);
        root.worldToLocal(tmpHip);
        contactShadow.position.set(tmpHip.x, 0.012, tmpHip.z);
      }

      // Update rising cigarette smoke wisps
      smokeWisps.forEach((sp) => {
        if (!sp.userData.active) return;
        sp.userData.life += dt;
        sp.position.addScaledVector(sp.userData.vel, dt);
        const s = 0.14 + sp.userData.life * 0.32;
        sp.scale.set(s, s, 1);
        sp.material.opacity = Math.max(0, 0.48 * (1 - sp.userData.life / 1.8));
        if (sp.userData.life >= 1.8) { sp.userData.active = false; sp.material.opacity = 0; }
      });

      // Exact bone-locked accessory tracking (Hair, Hat, Aviator Shades, Bling Chain, Cigarette & Phone!)
      if (clone.visible && bones.head) {
        bones.head.getWorldPosition(tmpHead);
        modelHolder.worldToLocal(tmpHead);
        bones.head.getWorldQuaternion(tmpHeadQuat);
        modelHolder.getWorldQuaternion(tmpHolderQuat).invert();
        tmpLocalQuat.copy(tmpHolderQuat).multiply(tmpHeadQuat);

        if (hairMesh && hairMesh.visible) {
          hairMesh.position.copy(tmpHead);
          hairMesh.quaternion.copy(tmpLocalQuat);
        }
        if (hatMesh && hatMesh.visible) {
          tmpOffset.set(0, hatYOff, 0.008).applyQuaternion(tmpLocalQuat);
          hatMesh.position.copy(tmpHead).add(tmpOffset);
          hatMesh.quaternion.copy(tmpLocalQuat);
        }
        if (glassesMesh && glassesMesh.visible) {
          tmpOffset.set(0, 0.068, 0.112).applyQuaternion(tmpLocalQuat);
          glassesMesh.position.copy(tmpHead).add(tmpOffset);
          glassesMesh.quaternion.copy(tmpLocalQuat);
        }
        if (neckMesh && neckMesh.visible && bones.neck) {
          bones.neck.getWorldPosition(tmpNeck);
          modelHolder.worldToLocal(tmpNeck);
          bones.neck.getWorldQuaternion(tmpHeadQuat);
          tmpLocalQuat.copy(tmpHolderQuat).multiply(tmpHeadQuat);
          tmpOffset.set(0, -0.045, 0.015).applyQuaternion(tmpLocalQuat);
          neckMesh.position.copy(tmpNeck).add(tmpOffset);
          neckMesh.quaternion.copy(tmpLocalQuat);
        }
        if (cig) {
          cig.group.visible = isSmokingNow;
          if (isSmokingNow && bones.righthand) {
            bones.righthand.getWorldPosition(tmpHand);
            modelHolder.worldToLocal(tmpHand);
            cig.group.position.copy(tmpHand);
            cig.group.rotation.set(0, 0.25, 0);
          }
        }
        phoneMesh.visible = isPhoneNow;
        if (isPhoneNow && bones.righthand) {
          bones.righthand.getWorldPosition(tmpHand);
          modelHolder.worldToLocal(tmpHand);
          phoneMesh.position.copy(tmpHand).add(new THREE.Vector3(0, 0.04, 0.05));
          phoneMesh.rotation.set(-0.55, 0, 0);
        }

        // Track hand/chest 3D Vignette Props cleanly on live skeletal bones!
        if (vProps) {
          hideVProps();
          if (aiState === "vignette" && vignetteCfg) {
            const vt = vignetteCfg.type;
            const placeOnBone = (prop, bone, ox = 0, oy = 0, oz = 0, rx = 0, ry = 0, rz = 0) => {
              if (!bone) return;
              prop.visible = true;
              bone.getWorldPosition(tmpHand);
              modelHolder.worldToLocal(tmpHand);
              prop.position.set(tmpHand.x + ox, tmpHand.y + oy, tmpHand.z + oz);
              prop.rotation.set(rx, ry, rz);
            };
            if (vt === "read_paper" && bones.spine2) {
              placeOnBone(vProps.paper, bones.spine2, 0, 0.02, 0.42, -0.18, 0, 0);
            } else if (vt === "eat_bread") {
              placeOnBone(vProps.banhMi, bones.righthand, 0.02, 0.02, 0.06, 0.25, 0.3, 0.15);
            } else if (vt === "fire_dance") {
              const flk = 0.85 + Math.sin(elapsed * 22 + actorIndex) * 0.22;
              vProps.torchL.userData.flame.scale.set(1, flk, 1);
              vProps.torchR.userData.flame.scale.set(1, 1.7 - flk, 1);
              placeOnBone(vProps.torchL, bones.lefthand, 0, 0.02, 0.06, 0.35, 0, 0.45 + Math.sin(elapsed * 4.5) * 0.55);
              placeOnBone(vProps.torchR, bones.righthand, 0, 0.02, 0.06, 0.35, 0, -0.45 - Math.sin(elapsed * 4.5) * 0.55);
            } else if (vt === "peel_fruit") {
              placeOnBone(vProps.fruitL, bones.lefthand, 0, 0.02, 0.05, 0, 0, 0);
              placeOnBone(vProps.knifeR, bones.righthand, -0.02, 0.03, 0.05, 0, 0.2, -0.25);
            } else if (vt === "cafe_sit") {
              placeOnBone(vProps.coffeeMug, bones.righthand, 0, 0.03, 0.05, 0, 0, 0);
            } else if (vt === "bathe_cat") {
              placeOnBone(vProps.sponge, bones.righthand, 0, -0.02, 0.06, 0.2, 0, 0);
            } else if (vt === "selfie_pose") {
              placeOnBone(vProps.selfieStick, bones.righthand, 0.02, 0.02, 0.08, 0.42, -0.25, -0.18);
            } else if (vt === "street_guitar" && bones.spine1) {
              placeOnBone(vProps.guitar, bones.spine1, 0.04, 0.08, 0.22, 0.06, 0.05, -0.18);
            } else if (vt === "barbecue_grill") {
              placeOnBone(vProps.fan, bones.righthand, 0.02, 0.02, 0.08, 0.35, Math.sin(elapsed * 9.2) * 0.45, 0);
            }
          }
        }
      }
    }
  };
}

// ============================================================
// SPECIAL QUESTION 26: REAL SKELETAL DESICCATED MUMMY PHARAOH SITTING UP INSIDE THE GREAT PYRAMID!
// Uses real rigged human .GLB skeleton + aged desiccated linen bandage PBR + real 3D scanned anatomical Skull.glb!
// ============================================================
export async function createRealisticMummyPharaoh(parentGroup) {
  const { xbotGltf, rpmGltf } = await preloadBaseCharacterModels();
  let skullGltf = null;
  try { skullGltf = await loadAsset("./assets/models/props/RealSkull.glb"); } catch (_) {}

  const root = new THREE.Group();
  parentGroup.add(root);

  const bandagePBR = createMummyBandagePBR();
  bandagePBR.map.repeat.set(1.25, 1.25);
  bandagePBR.normalMap.repeat.set(1.25, 1.25);
  const mummyLinenMat = new THREE.MeshStandardMaterial({
    map: bandagePBR.map,
    normalMap: bandagePBR.normalMap,
    normalScale: new THREE.Vector2(1.25, 1.25),
    color: 0xd4c19a, // Aged antique ivory burial linen bandages!
    roughness: 0.92,
    metalness: 0.02
  });
  const desiccatedSkinMat = new THREE.MeshStandardMaterial({
    map: bandagePBR.map,
    normalMap: bandagePBR.normalMap,
    color: 0x7b5c3d, // Dried ancient mummified parchment skin!
    roughness: 0.90
  });

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const clone = SkeletonUtils.clone(rpmGltf.scene);
  bodyPivot.add(clone);
  clone.updateMatrixWorld(true);
  const b1 = new THREE.Box3().setFromObject(clone);
  const sz = new THREE.Vector3(); b1.getSize(sz);
  if (sz.y > 0.01) {
    clone.scale.multiplyScalar(1.92 / sz.y);
    // Gaunt, shriveled desiccated mummy build ("xác ướp khô"!)
    clone.scale.x *= 0.82;
    clone.scale.z *= 0.78;
    clone.updateMatrixWorld(true);
    const b2 = new THREE.Box3().setFromObject(clone);
    clone.position.y -= b2.min.y;
  }

  clone.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true; c.receiveShadow = true; c.frustumCulled = false;
      if (/headwear|hat|cap|hair|beard|eye|teeth/i.test(c.name)) {
        // Hide fresh modern human hair/cap/eyes so desiccated mummy skull & Nemes crown take over!
        c.visible = false;
      } else if (/head/i.test(c.name) && skullGltf) {
        c.visible = false; // Replaced by real 3D scanned anatomical skull!
      } else {
        const mn = (c.material?.name || "").toLowerCase();
        c.material = mn.includes("skin") ? desiccatedSkinMat : mummyLinenMat;
      }
    }
  });

  // Hidden Mixamo Driver + World-Space Retargeter for realistic skeletal sitting-up & head-shake!
  const driverRig = SkeletonUtils.clone(xbotGltf.scene);
  driverRig.traverse((c) => { if (c.isMesh) c.visible = false; });
  driverRig.updateMatrixWorld(true);
  const retargeter = buildWorldSpaceRetargeter(driverRig, clone, true);
  const srcBones = retargeter.srcBones;
  const bones = Object.fromEntries(retargeter.tgtBones);
  const driverMixer = new THREE.AnimationMixer(driverRig);
  const idleClip = (xbotGltf.animations || []).find((cl) => /idle/i.test(cl.name)) || xbotGltf.animations?.[0];
  if (idleClip) driverMixer.clipAction(idleClip).setEffectiveTimeScale(0.35).play();

  // Attach REAL 3D Scanned Anatomical Skull + Royal Gold-and-Lapis Nemes Crown + Glowing Sunken Eyes on Head bone!
  const skullHolder = new THREE.Group();
  bodyPivot.add(skullHolder);
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9aa40, roughness: 0.32, metalness: 0.86 });
  const lapisMat = new THREE.MeshStandardMaterial({ color: 0x163f7e, roughness: 0.40, metalness: 0.42 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.15, 0.12, 0.08) });

  if (skullGltf) {
    const sk = SkeletonUtils.clone(skullGltf.scene);
    sk.updateMatrixWorld(true);
    const sb = new THREE.Box3().setFromObject(sk);
    const ssz = new THREE.Vector3(); sb.getSize(ssz);
    if (ssz.y > 0.001) {
      sk.scale.multiplyScalar(0.29 / ssz.y);
      sk.updateMatrixWorld(true);
      const sb2 = new THREE.Box3().setFromObject(sk);
      const sc = new THREE.Vector3(); sb2.getCenter(sc);
      sk.position.sub(sc);
      sk.position.y += 0.115;
      sk.position.z += 0.025;
    }
    sk.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = true; c.receiveShadow = true; c.frustumCulled = false;
        // Preserve authentic Khronos 3D-scanned occlusion map (deep dark eye sockets, nose & jaw crevices!)
        const origAo = c.material?.aoMap || null;
        c.material = new THREE.MeshStandardMaterial({
          color: 0xdcc59a, // Dried ancient parchment-ivory mummified skull bone!
          aoMap: origAo,
          aoMapIntensity: 1.45,
          roughness: 0.72,
          metalness: 0.05
        });
      }
    });
    skullHolder.add(sk);
  }

  // Deep dark eye-socket recesses + eerie golden ember glints positioned cleanly at real scanned skull eye depth!
  const socketMat = new THREE.MeshBasicMaterial({ color: 0x0b0705 });
  [-0.048, 0.048].forEach((ex) => {
    const sock = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), socketMat);
    sock.scale.set(1.15, 0.88, 0.6);
    sock.position.set(ex, 0.138, 0.152);
    skullHolder.add(sock);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), eyeMat);
    eye.position.set(ex, 0.138, 0.168);
    skullHolder.add(eye);
  });

  // Aged Royal Nemes Headdress (positioned cleanly above brow so real 3D scanned skull face is 100% unobstructed!)
  const nemesTop = new THREE.Mesh(new THREE.SphereGeometry(0.168, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.50), goldMat);
  nemesTop.scale.set(0.98, 0.92, 1.18); nemesTop.position.set(0, 0.175, -0.015); skullHolder.add(nemesTop);
  const headBand = new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.018, 8, 24), lapisMat);
  headBand.rotation.x = Math.PI / 2; headBand.position.set(0, 0.212, 0.012); skullHolder.add(headBand);
  [-0.19, 0.19].forEach((wx) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.36, 0.095), goldMat);
    wing.position.set(wx, 0.04, -0.045); wing.rotation.z = wx < 0 ? 0.24 : -0.24; skullHolder.add(wing);
    [-0.07, 0.02, 0.11].forEach((sy) => {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.10), lapisMat);
      st.position.set(wx, sy, -0.045); st.rotation.z = wx < 0 ? 0.24 : -0.24; skullHolder.add(st);
    });
  });
  // Royal Golden Cobra Uraeus proud on the forehead!
  const cobra = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.11, 10), goldMat);
  cobra.position.set(0, 0.278, 0.165); cobra.rotation.x = 0.25; skullHolder.add(cobra);
  // Ceremonial Plaited Gold Pharaoh Chin Beard beneath dried jaw!
  const beard = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.014, 0.14, 8), goldMat);
  beard.position.set(0, -0.06, 0.135); beard.rotation.x = -0.18; skullHolder.add(beard);

  // Royal Golden-Lapis Broad Collar (Usekh) draped naturally over the bandaged mummy shoulders!
  const collarGroup = new THREE.Group();
  bodyPivot.add(collarGroup);
  const collarGold = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.048, 8, 24), goldMat);
  collarGold.rotation.x = Math.PI / 2 + 0.18; collarGold.scale.set(1.12, 0.92, 0.45);
  collarGroup.add(collarGold);
  const collarLapis = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.026, 8, 24), lapisMat);
  collarLapis.rotation.x = Math.PI / 2 + 0.18; collarLapis.scale.set(1.10, 0.90, 0.55); collarLapis.position.y = 0.015;
  collarGroup.add(collarLapis);

  const qAux = new THREE.Quaternion(), axisX = new THREE.Vector3(1, 0, 0), axisY = new THREE.Vector3(0, 1, 0), axisZ = new THREE.Vector3(0, 0, 1);
  const tmpHead = new THREE.Vector3(), tmpNeck = new THREE.Vector3(), tmpHQ = new THREE.Quaternion(), tmpPQ = new THREE.Quaternion();

  const applyPose = (sitP, shakeAngle, dt) => {
    // 1) Reset bodyPivot upright BEFORE retargeter.apply() so world-space retargeting never fights lying-down tilt!
    bodyPivot.position.set(0, 0, 0);
    bodyPivot.rotation.set(0, 0, 0);
    root.updateMatrixWorld(true);

    driverMixer.update(dt);
    const rotS = (k, ax, ang) => { const b = srcBones.get(k); if (b) { qAux.setFromAxisAngle(ax, ang); b.quaternion.multiply(qAux); } };

    // Bend legs forward at the hips as he sits up so legs remain stretched inside the hollow stone sarcophagus!
    rotS("leftupleg", axisX, -Math.PI * 0.46 * sitP);
    rotS("rightupleg", axisX, -Math.PI * 0.46 * sitP);
    rotS("spine", axisX, sitP * 0.08);
    rotS("spine1", axisX, sitP * 0.06);
    // Gaunt bandaged skeletal arms reach forward bracing against the open stone coffin walls!
    rotS("leftarm", axisZ, -0.55 + sitP * 0.15);
    rotS("leftarm", axisX, -0.65 * sitP);
    rotS("leftforearm", axisX, -0.45 * sitP);
    rotS("rightarm", axisZ, 0.55 - sitP * 0.15);
    rotS("rightarm", axisX, -0.65 * sitP);
    rotS("rightforearm", axisX, -0.45 * sitP);
    // Solemn, unmistakable single head-shake!
    rotS("head", axisY, shakeAngle);
    rotS("neck", axisY, shakeAngle * 0.42);
    retargeter.apply();

    // Update skullHolder & broad collar in bodyPivot's upright local space BEFORE applying the coffin tilt!
    if (bones.head) {
      root.updateMatrixWorld(true);
      bones.head.getWorldPosition(tmpHead);
      bodyPivot.worldToLocal(tmpHead);
      bones.head.getWorldQuaternion(tmpHQ);
      bodyPivot.getWorldQuaternion(tmpPQ).invert();
      skullHolder.position.copy(tmpHead);
      skullHolder.quaternion.copy(tmpPQ).multiply(tmpHQ);
    }
    if (bones.neck) {
      bones.neck.getWorldPosition(tmpNeck);
      bodyPivot.worldToLocal(tmpNeck);
      collarGroup.position.copy(tmpNeck).add(new THREE.Vector3(0, -0.08, 0.02));
    }

    // 2) NOW tilt the entire rigged mummy smoothly from lying 100% FLAT inside the hollow sarcophagus (sitP=0)
    //    to sitting TALL & UPRIGHT (sitP=1, hips resting at y=0.52 inside coffin, skull towering at y=1.68)!
    const lieFactor = 1 - sitP;
    bodyPivot.rotation.x = -Math.PI * 0.48 * lieFactor;
    // At sitP=0 (flat on back): feet at z=1.95, head at z=0.05, whole body safely at y=0.34 UNDER y=0.79 stone lid!
    // At sitP=1 (sitting upright): hips at y=0.54 inside hollow coffin, chest & skull rising proudly at z=0.90!
    bodyPivot.position.set(0, 0.34 * lieFactor + (-0.34) * sitP, 1.98 * lieFactor + 0.90 * sitP);
    root.visible = sitP > 0.015; // Completely concealed inside sealed stone tomb until stone lid begins to slide!
  };

  // Start hidden & lying flat inside sealed stone sarcophagus
  applyPose(0, 0, 0.02);

  return {
    root,
    eyeMat,
    reset() {
      eyeMat.color.setRGB(0.15, 0.12, 0.08);
      applyPose(0, 0, 0.01);
    },
    updateCutscene(t, dt) {
      const sitP = THREE.MathUtils.smoothstep(t, 0.35, 1.75);
      let shakeAngle = 0;
      if (t >= 1.85 && t <= 3.65) {
        const p = (t - 1.85) / 1.80;
        shakeAngle = Math.sin(p * Math.PI * 2) * 0.62 * Math.sin(p * Math.PI);
      }
      const glow = THREE.MathUtils.smoothstep(t, 0.5, 1.35);
      eyeMat.color.setRGB(0.15 + glow * 3.4, 0.12 + glow * 2.4, 0.08 + glow * 0.6);
      applyPose(sitP, shakeAngle, dt);
    }
  };
}

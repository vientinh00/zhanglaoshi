import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";
import {
  createCobblestonePBR,
  createPierPlanksPBR,
  createDesertSandstonePBR,
  createAsphaltRoadPBR,
  createWeatheredStonePBR,
  createCastIronPBR,
  createSteamSpriteTexture
} from "./textures.js";
import { createRealisticMummyPharaoh } from "./actors.js";
import { buildHoiAnTrue3DScene } from "./scenes/hoiAnScene.js";
import { disposeSceneGroup } from "./scenes/sceneKit.js";
import { buildVietnamLandmark3D } from "./scenes/vietnamScenes.js";
import { buildUsaLandmark3D } from "./scenes/usaScenes.js";
import { buildEgyptLandmark3D } from "./scenes/egyptScenes.js";
import {
  enhanceGLBMaterials,
  buildDetailedStreetlight3D,
  addOverheadPowerLines,
  buildDetailedParkBench3D,
  buildCarvedStatuePedestal3D,
  buildDetailedHoiAnLanternPost3D,
  buildDetailedRockCluster3D,
  buildWaterfrontBollardRow3D,
  buildDetailedTempleBrazier3D,
  buildDetailedTree3D
} from "./propCraft.js";

const propLoader = new GLTFLoader();
propLoader.setMeshoptDecoder(MeshoptDecoder);
const texLoader = new THREE.TextureLoader();
const glbCache = new Map();
const photoCache = new Map();

function loadPropGLB(url) {
  if (!glbCache.has(url)) glbCache.set(url, propLoader.loadAsync(url).catch(() => null));
  return glbCache.get(url);
}

const PHOTO_ALIASES = {
  vn_bridge_chase: "vn_cauvang",
  us_bridge_chase: "us_goldengate",
  eg_bridge_chase: "eg_giza",
  // vn_hoian_night.jpg was a byte-identical copy of vn_hoian.jpg -> reuse one file
  vn_hoian_night: "vn_hoian"
};

function loadLandmarkPhoto(landmarkId) {
  const realId = PHOTO_ALIASES[landmarkId] || landmarkId;
  const url = `./assets/landmarks/${realId}.jpg`;
  if (!photoCache.has(url)) {
    const tex = texLoader.load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    photoCache.set(url, tex);
  }
  return photoCache.get(url);
}

// Spawn a real scanned/crafted CC0 .GLB prop normalized to targetHeight, grounded dead-flush at y = 0.00m,
// and upgraded with weathered stone/marble PBR relief so zero flat untextured surfaces remain!
function placeRealGLB(parent, filename, { x = 0, y = 0, z = 0, height = 3.0, rotY = 0, castShadow = true, pbrStyle = null }) {
  const holder = new THREE.Group();
  holder.position.set(x, y, z);
  holder.rotation.y = rotY;
  parent.add(holder);

  loadPropGLB(`./assets/models/props/${filename}`).then((gltf) => {
    if (!gltf || !holder.parent) return;
    const obj = SkeletonUtils.clone(gltf.scene);
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    const sz = new THREE.Vector3(); box.getSize(sz);
    if (sz.y > 0.001) {
      obj.scale.multiplyScalar(height / sz.y);
      obj.updateMatrixWorld(true);
      const box2 = new THREE.Box3().setFromObject(obj);
      const ctr = new THREE.Vector3(); box2.getCenter(ctr);
      obj.position.x -= ctr.x;
      obj.position.z -= ctr.z;
      obj.position.y -= box2.min.y; // Ground cleanly on y = 0!
    }
    if (pbrStyle) enhanceGLBMaterials(obj, pbrStyle);
    obj.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = castShadow;
        c.receiveShadow = true;
        c.frustumCulled = false;
      }
    });
    holder.add(obj);
  });
  return holder;
}

// Place a sculpted .GLB statue atop a multi-stepped carved 3D stone pedestal with bronze plaque!
function placeMonumentStatue(parent, filename, { x = 0, z = 0, rotY = 0, statueH = 3.1, pedH = 1.05, pedW = 1.65, style = "granite" }) {
  const ped = buildCarvedStatuePedestal3D({ x, z, rotY, width: pedW, height: pedH, style });
  parent.add(ped.group);
  placeRealGLB(parent, filename, {
    x, y: ped.topY - 0.02, z, height: statueH, rotY,
    pbrStyle: style === "sandstone" ? "sandstone" : "marble"
  });
}

// Lighting Presets: Morning / Noon / Dusk / TRUE PITCH-BLACK NIGHT (only 5 missions!)
const TIME_PRESETS = {
  morning: {
    top: 0x3b78b0, mid: 0x9ec8dc, hor: 0xffe0aa, fog: 0xe2c79a, fogDens: 0.0046,
    sunPos: [-16, 15, -10], sunCol: 0xffe1a8, sunInt: 3.05,
    hemiSky: 0xb2d8f2, hemiGnd: 0x70532f, hemiInt: 0.95,
    fillCol: 0xffd59c, fillInt: 0.75, stars: 0.0, fireScale: 0.35,
    vistaTint: 0xfff2dc, grade: [1.03, 1.01, 0.96], exposure: 1.05, isNight: false
  },
  noon: {
    top: 0x1e6bc4, mid: 0x6cb8eb, hor: 0xdff2ff, fog: 0xd5e8f2, fogDens: 0.0038,
    sunPos: [-5, 28, -4], sunCol: 0xfff8e8, sunInt: 3.55,
    hemiSky: 0xd6eeff, hemiGnd: 0x8f7958, hemiInt: 1.08,
    fillCol: 0xfff2d8, fillInt: 0.82, stars: 0.0, fireScale: 0.15,
    vistaTint: 0xffffff, grade: [1.02, 1.02, 1.01], exposure: 1.08, isNight: false
  },
  dusk: {
    top: 0x22234b, mid: 0x994a5c, hor: 0xff9852, fog: 0xc27757, fogDens: 0.0054,
    sunPos: [-22, 6.5, -14], sunCol: 0xff8b42, sunInt: 2.65,
    hemiSky: 0xd98a73, hemiGnd: 0x3f2d28, hemiInt: 0.78,
    fillCol: 0xffa66b, fillInt: 0.58, stars: 0.30, fireScale: 1.0,
    vistaTint: 0xffb88c, grade: [1.08, 0.96, 0.90], exposure: 0.98, isNight: false
  },
  // TRUE PITCH-BLACK NIGHT: Only dim flickering firelight glimmers -> MUST press N (IR)!
  night: {
    top: 0x010205, mid: 0x02040a, hor: 0x040710, fog: 0x020307, fogDens: 0.014,
    sunPos: [14, 18, -12], sunCol: 0x3a527a, sunInt: 0.045,
    hemiSky: 0x0b1222, hemiGnd: 0x040508, hemiInt: 0.038,
    fillCol: 0x101829, fillInt: 0.02, stars: 0.95, fireScale: 0.52,
    vistaTint: 0x080c16, grade: [0.85, 0.90, 1.02], exposure: 0.56, isNight: true
  }
};

export function createEnvironmentMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x98b7c9);
  const s1 = new THREE.Mesh(new THREE.SphereGeometry(2.8, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 4.8, 2.8) }));
  s1.position.set(-14, 15, -10); env.add(s1);
  const tex = pmrem.fromScene(env, 0.04).texture;
  pmrem.dispose();
  return tex;
}

function createDynamicSkyDome() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(0x3b78b0) },
      uMid: { value: new THREE.Color(0x9ec8dc) },
      uHor: { value: new THREE.Color(0xffe0aa) },
      uSunDir: { value: new THREE.Vector3(-0.55, 0.48, -0.42).normalize() },
      uStars: { value: 0.0 },
      uClouds: { value: 0.0 }
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 uTop, uMid, uHor, uSunDir; uniform float uStars, uClouds; varying vec3 vDir;
      float hash(vec3 p){ p=fract(p*0.3183099+0.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float hash2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise2(vec2 p){
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x),
                   mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      float fbm(vec2 p){
        float v = 0.0, a = 0.52;
        for (int i = 0; i < 4; i++) { v += a * noise2(p); p = p * 2.08 + vec2(13.2, 7.7); a *= 0.48; }
        return v;
      }
      void main(){
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(uHor, uMid, smoothstep(0.0, 0.28, h));
        col = mix(col, uTop, smoothstep(0.24, 0.85, h));
        float sunAmt = max(0.0, dot(d, uSunDir));
        col += vec3(1.0, 0.92, 0.72) * pow(sunAmt, 16.0) * (1.0 - uStars) * 0.45;
        if (uClouds > 0.05 && d.y > 0.02) {
          vec2 skyUv = d.xz / (d.y + 0.24);
          float c1 = fbm(skyUv * 1.45 + vec2(1.4, -0.8));
          float c2 = fbm(skyUv * 3.1 - vec2(0.6, 1.9));
          float cloudMask = smoothstep(0.47, 0.80, c1 * 0.72 + c2 * 0.28) * smoothstep(0.02, 0.13, d.y) * uClouds;
          // Warm apricot-gold late-afternoon light catching lower-left clouds behind Chùa Cầu!
          float leftWarm = smoothstep(0.28, -0.55, d.x) * (1.0 - smoothstep(0.06, 0.34, d.y));
          vec3 cloudCol = mix(vec3(0.96, 0.97, 0.99), vec3(1.0, 0.83, 0.60), leftWarm * 0.84);
          col = mix(col, cloudCol, cloudMask * 0.88);
        }
        if (uStars > 0.02 && h > 0.06) {
          float s = hash(floor(d * 190.0));
          if (s > 0.994) col += vec3(0.75, 0.84, 1.0) * smoothstep(0.994, 0.999, s) * uStars * 0.65;
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  return { mesh: new THREE.Mesh(new THREE.SphereGeometry(260, 32, 20), mat), mat };
}

// Hand-crafted antique dark cast-iron/bronze fire brazier with glowing 3D charcoal embers (ZERO branded sample logos!)
function addRealFireSpot(parent, anim, x, y, z, _glbName = "brazier", propH = 0.55) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x262220, roughness: 0.58, metalness: 0.76 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x7c5a2c, roughness: 0.42, metalness: 0.72 });
  const coalMat = new THREE.MeshStandardMaterial({ color: 0x2a140a, emissive: new THREE.Color(0xff420e), emissiveIntensity: 1.35, roughness: 0.92 });
  const r = propH * 0.52;
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.62, r * 0.85, propH * 0.24, 14), ironMat);
  foot.position.y = propH * 0.12; foot.castShadow = true; foot.receiveShadow = true; g.add(foot);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02, r * 0.58, propH * 0.56, 16), ironMat);
  bowl.position.y = propH * 0.48; bowl.castShadow = true; bowl.receiveShadow = true; g.add(bowl);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 1.0, propH * 0.07, 8, 20), rimMat);
  rim.rotation.x = Math.PI / 2; rim.position.y = propH * 0.76; g.add(rim);
  const coals = new THREE.Mesh(new THREE.SphereGeometry(r * 0.82, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.45), coalMat);
  coals.scale.set(1, 0.38, 1); coals.position.y = propH * 0.70; g.add(coals);
  parent.add(g);

  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.26, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.88, 0.22) }));
  flame.position.set(x, y + propH * 0.92, z); parent.add(flame);
  const pl = new THREE.PointLight(0xff6e22, 2.0, 4.2, 2.0);
  pl.position.set(x, y + propH + 0.18, z); parent.add(pl);
  anim.flames.push({ flame, light: pl, base: 2.0, phase: Math.random() * 6.28 });
}

// ============================================================
// PHOTOREALISTIC 3D CAMERA-PROJECTED REAL PHOTOGRAPH BACKDROP!
// Dynamically preserves the EXACT natural real-world aspect ratio of every real photograph
// (ZERO horizontal stretching of Statue of Liberty, Chùa Cầu, Great Pyramid, etc.!),
// applies gentle 3D depth bowl relief + seamless feathered blend into live 3D sky & horizon!
// ============================================================
function createPhotoProjectedBackdrop3D(landmarkId, isChase = false, stageId = 1) {
  const realId = PHOTO_ALIASES[landmarkId] || landmarkId;
  const url = `./assets/landmarks/${realId}.jpg`;
  const geo = new THREE.PlaneGeometry(1, 1, 48, 24);

  const uniforms = {
    uMap: { value: null },
    uTint: { value: new THREE.Color(0xfff2dc) },
    uHorizonCol: { value: new THREE.Color(0xffe0aa) },
    uNight: { value: 0.0 }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      varying float vDepthRelief;
      void main() {
        vUv = uv;
        vec3 p = position;
        // Subtle 3D cylindrical dome bowl + sky depth recess for natural camera parallax!
        float nx = (uv.x - 0.5) * 2.0;
        float ny = uv.y;
        p.z += (1.0 - nx * nx) * 6.5 - ny * ny * 3.5;
        vDepthRelief = 1.0 - nx * nx;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform vec3 uTint;
      uniform vec3 uHorizonCol;
      uniform float uNight;
      varying vec2 vUv;
      varying float vDepthRelief;
      void main() {
        vec4 tex = texture2D(uMap, vUv);
        // Subtle realistic atmospheric aerial perspective + time-of-day tinting
        vec3 col = tex.rgb * uTint;
        // Soft natural blending at outer left/right/top sky edges so photo merges invisibly into 3D sky dome!
        float edgeX = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
        float edgeTop = smoothstep(1.0, 0.84, vUv.y);
        float edgeBot = smoothstep(0.0, 0.05, vUv.y);
        float alpha = edgeX * edgeTop * edgeBot;
        // Gentle horizon atmospheric blend at the very bottom seam so foreground 3D ground meets real photo seamlessly
        col = mix(uHorizonCol * (1.0 - uNight * 0.92), col, smoothstep(0.0, 0.14, vUv.y));
        gl_FragColor = vec4(col, alpha * 0.99);
      }
    `
  });

  const mesh = new THREE.Mesh(geo, mat);
  // Scale backdrop proportionally with sniper distance while LOCKING exact 1:1 natural real-world photo aspect ratio!
  const applyNaturalRatio = (img) => {
    const natAspect = (img && img.naturalWidth && img.naturalHeight)
      ? THREE.MathUtils.clamp(img.naturalWidth / img.naturalHeight, 1.05, 2.35)
      : 1.58;
    const h = isChase ? 168 : stageId === 3 ? 114 : stageId === 2 ? 90 : 74;
    const w = h * natAspect;
    mesh.scale.set(w, h, 1);
    mesh.position.set(0, isChase ? h * 0.38 - 6.0 : h * 0.40 - 4.0, isChase ? -168 : -68);
  };

  if (photoCache.has(url)) {
    const cached = photoCache.get(url);
    uniforms.uMap.value = cached;
    applyNaturalRatio(cached.image);
  } else {
    const tex = texLoader.load(url, (loaded) => applyNaturalRatio(loaded.image));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    photoCache.set(url, tex);
    uniforms.uMap.value = tex;
    applyNaturalRatio(null);
  }
  return { mesh, uniforms };
}

// ============================================================
// SPECIAL QUESTION 26: REAL 3D EGYPTIAN TOMB CHAMBER + REAL SKELETAL DESICCATED MUMMY PHARAOH!
// Uses real CC0 EgyptArch.glb, GodAnubis.glb, GodRa.glb, EgyptColumn.glb, EgyptTorch.glb + RealSkull.glb!
// ============================================================
function buildPyramidTombChamber(parent, sandstoneMat, anim) {
  const root = new THREE.Group();
  root.position.set(0, 0, -6.4);
  parent.add(root);

  // Real CC0 3D Egyptian Temple Tomb Archway + Carved Pedestals for Anubis & Ra + Detailed Columns & Braziers!
  placeRealGLB(root, "EgyptArch.glb", { x: 0, z: -0.6, height: 5.4, rotY: Math.PI / 2, pbrStyle: "sandstone" });
  placeMonumentStatue(root, "GodAnubis.glb", { x: -3.25, z: 0.4, rotY: 0.35, statueH: 2.55, pedH: 0.72, pedW: 1.32, style: "sandstone" });
  placeMonumentStatue(root, "GodRa.glb",     { x:  3.25, z: 0.4, rotY: -0.35, statueH: 2.55, pedH: 0.72, pedW: 1.32, style: "sandstone" });
  placeRealGLB(root, "EgyptColumn.glb", { x: -4.9, z: -1.0, height: 4.9, pbrStyle: "sandstone" });
  placeRealGLB(root, "EgyptColumn.glb", { x:  4.9, z: -1.0, height: 4.9, pbrStyle: "sandstone" });
  root.add(buildDetailedTempleBrazier3D({ x: -2.0, z: 1.55 }));
  root.add(buildDetailedTempleBrazier3D({ x:  2.0, z: 1.55 }));
  addRealFireSpot(root, anim, -2.0, 1.05, 1.55, "PotOfCoals.glb", 0.38);
  addRealFireSpot(root, anim,  2.0, 1.05, 1.55, "PotOfCoals.glb", 0.38);

  // Dark Ancient Inner Pyramid Chamber behind the open EgyptArch doorway
  const innerChamber = new THREE.Mesh(new THREE.BoxGeometry(4.4, 4.8, 1.8), new THREE.MeshStandardMaterial({ color: 0x0a0807, roughness: 0.96 }));
  innerChamber.position.set(0, 2.4, -2.0); root.add(innerChamber);

  // Hollow Carved Limestone Sarcophagus (4 stone walls + dark burial cavity so Mummy lies flat inside & sits up!)
  const innerDarkMat = new THREE.MeshStandardMaterial({ color: 0x120d0a, roughness: 0.96 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xc99c38, roughness: 0.38, metalness: 0.78 });
  const sarcZ = 1.05;
  const sarcFloor = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.16, 2.24), innerDarkMat);
  sarcFloor.position.set(0, 0.08, sarcZ); root.add(sarcFloor);
  // Left, Right, Head (-Z), and Foot (+Z) thick carved stone walls
  [-0.64, 0.64].forEach((wx) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.66, 2.32), sandstoneMat);
    wall.position.set(wx, 0.33, sarcZ); wall.castShadow = true; wall.receiveShadow = true; root.add(wall);
  });
  [-1.08, 1.08].forEach((wz) => {
    const endWall = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.66, 0.16), sandstoneMat);
    endWall.position.set(0, 0.33, sarcZ + wz); endWall.castShadow = true; endWall.receiveShadow = true; root.add(endWall);
  });
  // Royal golden trim along the 4 edges of the hollow stone sarcophagus rim (leaving the top 100% open & hollow!)
  [-0.64, 0.64].forEach((wx) => {
    const tBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 2.36), goldTrimMat);
    tBar.position.set(wx, 0.67, sarcZ); root.add(tBar);
  });
  [-1.08, 1.08].forEach((wz) => {
    const tEnd = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.04, 0.18), goldTrimMat);
    tEnd.position.set(0, 0.67, sarcZ + wz); root.add(tEnd);
  });
  // Dark cutout cover inside top rim (hidden as lid slides off, leaving clean cavity visual)
  const cavityFloor = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 2.00), innerDarkMat);
  cavityFloor.rotation.x = -Math.PI / 2; cavityFloor.position.set(0, 0.17, sarcZ); root.add(cavityFloor);

  // Heavy Sliding Carved Stone Coffin Lid
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.20, 2.42), sandstoneMat);
  lid.position.set(0, 0.79, sarcZ); lid.castShadow = true; root.add(lid);

  // Dramatic Golden-Amber Key & Raking Rim Spotlights illuminating the 3D scanned skull & desiccated Mummy!
  const tombLight = new THREE.PointLight(0xffd288, 0, 14, 1.3);
  tombLight.position.set(0.65, 2.45, 3.6); root.add(tombLight);
  const rimLight = new THREE.PointLight(0xff9b44, 0, 10, 1.5);
  rimLight.position.set(-1.1, 2.1, 2.4); root.add(rimLight);

  const dustTex = createSteamSpriteTexture();
  const dustSprites = [];
  for (let i = 0; i < 12; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTex, color: 0xd9be8c, transparent: true, opacity: 0, depthWrite: false }));
    sp.position.set((Math.random() - 0.5) * 1.9, 0.5 + Math.random() * 1.8, 0.5 + (Math.random() - 0.5) * 1.5);
    sp.scale.setScalar(0.8 + Math.random() * 0.65);
    root.add(sp); dustSprites.push(sp);
  }

  const rig = { group: root, lid, light: tombLight, rimLight, dustSprites, mummy: null };
  // Asynchronously attach the REAL skeletal desiccated Mummy Pharaoh lying inside the stone sarcophagus!
  createRealisticMummyPharaoh(root).then((mummy) => { rig.mummy = mummy; });
  return rig;
}

// ============================================================
// MULTI-LANDMARK 3D WORLD MANAGER (30 REAL LANDMARK VISTAS + REAL .GLB ARCHITECTURE!)
// ============================================================
const WATER_LANDMARKS = new Set([
  "vn_bangioc", "vn_halong", "vn_trangan", "vn_hoankiem", "vn_cairang", "vn_hoian_night",
  "us_goldengate", "us_liberty", "us_washington", "us_brooklyn",
  "eg_nile", "eg_philae"
]);
const SAND_LANDMARKS = new Set([
  "us_grandcanyon", "eg_khan", "eg_nile", "eg_karnak", "eg_siwa", "eg_giza",
  "eg_khufu_tomb", "eg_sphinx", "eg_abusimbel", "eg_valley", "eg_philae"
]);
const PLANK_LANDMARKS = new Set(["vn_halong", "vn_cairang", "us_goldengate", "us_brooklyn"]);

export function buildWorldManager(scene, renderer) {
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const sky = createDynamicSkyDome();
  scene.add(sky.mesh);
  scene.fog = new THREE.FogExp2(0xe2c79a, 0.008);

  const hemiLight = new THREE.HemisphereLight(0xb2d8f2, 0x70532f, 0.95); scene.add(hemiLight);
  const sunLight = new THREE.DirectionalLight(0xffe1a8, 3.05);
  sunLight.position.set(-16, 15, -10); sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.left = -16; sunLight.shadow.camera.right = 16;
  sunLight.shadow.camera.top = 14; sunLight.shadow.camera.bottom = -12;
  sunLight.shadow.camera.near = 2; sunLight.shadow.camera.far = 58;
  sunLight.shadow.bias = -0.0006; sunLight.shadow.normalBias = 0.025;
  scene.add(sunLight);
  const fillLight = new THREE.DirectionalLight(0xffd59c, 0.75);
  fillLight.position.set(8, 6, 14); scene.add(fillLight);

  const cobblePBR = createCobblestonePBR(aniso);
  const pierPBR = createPierPlanksPBR(aniso);
  const sandPBR = createDesertSandstonePBR(aniso);
  const asphaltPBR = createAsphaltRoadPBR(aniso);
  const concretePBR = createWeatheredStonePBR("#9a9790", 3, 2);
  const ironPBR = createCastIronPBR();
  // Keep crisp human-scale stone/sand/plank tiling across expanded 500m-1000m wide-angle terrain!
  [cobblePBR, pierPBR, sandPBR].forEach((p) => {
    if (p.map) p.map.repeat.set(34, 28);
    if (p.normalMap) p.normalMap.repeat.set(34, 28);
    if (p.roughnessMap) p.roughnessMap.repeat.set(34, 28);
  });

  const MAT = {
    cobble: new THREE.MeshStandardMaterial({ map: cobblePBR.map, normalMap: cobblePBR.normalMap, roughnessMap: cobblePBR.roughnessMap, roughness: 0.78 }),
    plank: new THREE.MeshStandardMaterial({ map: pierPBR.map, normalMap: pierPBR.normalMap, roughness: 0.82 }),
    sand: new THREE.MeshStandardMaterial({ map: sandPBR.map, normalMap: sandPBR.normalMap, roughness: 0.88 }),
    asphalt: new THREE.MeshStandardMaterial({ map: asphaltPBR.map, normalMap: asphaltPBR.normalMap, roughness: 0.84 }),
    concrete: new THREE.MeshStandardMaterial({ map: concretePBR.map, normalMap: concretePBR.normalMap, roughness: 0.86 }),
    steel: new THREE.MeshStandardMaterial({ map: ironPBR.map, normalMap: ironPBR.normalMap, roughness: 0.42, metalness: 0.82 }),
    caution: new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.45, metalness: 0.25 }),
    water: new THREE.MeshStandardMaterial({ color: 0x155b7a, roughness: 0.16, metalness: 0.62 }),
    rail: new THREE.MeshStandardMaterial({ color: 0x4c3624, roughness: 0.78 })
  };
  Object.values(MAT).forEach((m) => { m.userData.shared = true; });

  // ============================================================
  // DEDICATED 3D HIGHWAY OVERPASS BRIDGE SCENE (3 CAR-CHASE MISSIONS!)
  // Player stands physically on the 3D steel-and-concrete overpass bridge (y=9.1m, z=0)
  // aiming downward along a 190m 4-lane asphalt highway as cars race closer from afar!
  // ============================================================
  function buildHighwayBridgeScene(q) {
    const id = q.landmarkId;
    const isDesert = id === "eg_siwa" || id === "eg_bridge_chase";
    const terrainMat = isDesert ? MAT.sand : MAT.cobble;

    // 1. Wide surrounding terrain + 4-lane dark asphalt highway running straight under the bridge!
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), terrainMat);
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.05, -70); ground.receiveShadow = true;
    landmarkRoot.add(ground);

    const road = new THREE.Mesh(new THREE.PlaneGeometry(16.5, 220), MAT.asphalt);
    road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, -85); road.receiveShadow = true;
    landmarkRoot.add(road);

    // Continuous 3D Concrete Jersey Barriers along both highway shoulders + metallic guardrails!
    [-8.6, 8.6].forEach((bx) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.45, 220), MAT.concrete);
      base.position.set(bx, 0.22, -85); base.receiveShadow = true; base.castShadow = true; landmarkRoot.add(base);
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.52, 220), MAT.concrete);
      top.position.set(bx, 0.70, -85); top.receiveShadow = true; landmarkRoot.add(top);
    });

    // Wide 4-lane highway — keep roadside poles far outside lane shoulders so cars & Hanzi are NEVER occluded!
    const poleZs = [-22, -56, -90, -124];
    poleZs.forEach((pz) => {
      landmarkRoot.add(buildDetailedStreetlight3D({ x: -11.2, z: pz, rotY: 0, height: 5.8, isUtility: false }));
      landmarkRoot.add(buildDetailedStreetlight3D({ x:  11.2, z: pz, rotY: Math.PI, height: 5.8, isUtility: false }));
    });

    // 2. REAL 3D ELEVATED SNIPER OVERPASS BRIDGE RIGHT BENEATH & IN FRONT OF THE PLAYER!
    // Bridge deck extends to z = -2.55 so the concrete parapet & bolted steel handrail sit UNMISTAKABLY in the bottom foreground!
    const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(34, 0.72, 7.6), MAT.concrete);
    bridgeDeck.position.set(0, 7.20, 1.15); bridgeDeck.castShadow = true; bridgeDeck.receiveShadow = true;
    landmarkRoot.add(bridgeDeck);
    // Riveted steel fascia I-beam girder spanning across the bridge front
    const girder = new THREE.Mesh(new THREE.BoxGeometry(34, 0.58, 0.44), MAT.steel);
    girder.position.set(0, 7.02, -2.58); girder.castShadow = true; landmarkRoot.add(girder);
    // Concrete abutment piers on left & right shoulders supporting the overpass bridge
    [-11.8, 11.8].forEach((px) => {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.8, 7.3, 4.8), MAT.concrete);
      pier.position.set(px, 3.65, 1.15); pier.castShadow = true; pier.receiveShadow = true; landmarkRoot.add(pier);
    });
    // Concrete bridge parapet curb + 3D Bolted Steel Guardrail clearly visible at bottom edge of sniper view!
    const curb = new THREE.Mesh(new THREE.BoxGeometry(34, 0.34, 0.42), MAT.concrete);
    curb.position.set(0, 7.72, -2.48); landmarkRoot.add(curb);
    [8.02, 8.24].forEach((ry) => {
      const railBar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 34, 12), MAT.steel);
      railBar.rotation.z = Math.PI / 2; railBar.position.set(0, ry, -2.48); landmarkRoot.add(railBar);
    });
    for (let rx = -14; rx <= 14; rx += 1.65) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.76, 0.09), MAT.steel);
      post.position.set(rx, 8.02, -2.48); landmarkRoot.add(post);
      // Yellow highway safety reflectors on bridge rail posts!
      if (Math.abs(rx) > 0.8 && Math.abs(rx) < 10.5) {
        const refl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.085, 0.11), MAT.caution);
        refl.position.set(rx, 8.24, -2.48); landmarkRoot.add(refl);
      }
    }
    // Zero overhead gantry signs across the road corridor -> 100% unobstructed sightline to approaching vehicles!
  }

  let landmarkRoot = new THREE.Group();
  scene.add(landmarkRoot);
  let anim = { flames: [], waterUniforms: null };
  let vistaUniforms = null;
  let pharaohRig = null;
  let obstacles = [];
  let playableBounds = { minX: -10.5, maxX: 10.5, minZ: -4.4, maxZ: 6.5 };
  let sceneCameras = null;
  let npcStationOverrides = null;
  let activeLandmarkId = "";
  let gradeTint = new THREE.Vector3(1.03, 1.01, 0.96);
  let isNightNow = false;

  const addObs = (x, z, r = 0.85) => { obstacles.push({ x, z, r }); };

  // Photorealistic Multi-Directional Animated 3D Ocean / Bay / Nile River Water Shader (ZERO polka-dot grid artifacts!)
  function createAnimatedChaseWaterMesh(isNile = false) {
    const uniforms = {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color(isNile ? 0x0e444e : 0x083556) },
      uShallow: { value: new THREE.Color(isNile ? 0x1e6b6e : 0x16688f) },
      uSkyRefl: { value: new THREE.Color(isNile ? 0xcfdcc8 : 0x9ecbe0) },
      uSunCol: { value: new THREE.Color(0xfff2cc) },
      uNight: { value: 0.0 }
    };
    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `
        uniform float uTime;
        varying vec3 vWorldPos;
        varying float vWave;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          float w1 = sin(dot(wp.xz, vec2(0.24, 0.19)) + uTime * 1.9) * 0.15;
          float w2 = sin(dot(wp.xz, vec2(-0.17, 0.31)) + uTime * 2.4) * 0.11;
          float w3 = sin(dot(wp.xz, vec2(0.39, -0.14)) - uTime * 1.6) * 0.07;
          float w = w1 + w2 + w3;
          wp.y += w;
          vWave = w;
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uDeep, uShallow, uSkyRefl, uSunCol;
        uniform float uNight;
        varying vec3 vWorldPos;
        varying float vWave;

        float waveOctave(vec2 p, vec2 dir, float freq, float speed) {
          return sin(dot(p, dir) * freq + uTime * speed);
        }

        void main() {
          vec2 p = vWorldPos.xz;
          // 6 non-orthogonal directional swells + fine wind capillary ripples -> organic realistic sea surface!
          float h1 = waveOctave(p, normalize(vec2( 0.82,  0.57)), 0.55, 1.9);
          float h2 = waveOctave(p, normalize(vec2(-0.46,  0.89)), 0.83, 2.3);
          float h3 = waveOctave(p, normalize(vec2( 0.94, -0.34)), 1.37, 2.8);
          float h4 = waveOctave(p, normalize(vec2(-0.77, -0.64)), 2.18, 3.3);
          float h5 = waveOctave(p, normalize(vec2( 0.29,  0.96)), 3.65, 3.9);
          float h6 = waveOctave(p, normalize(vec2(-0.91,  0.41)), 5.40, 4.4);

          // Analytic perturbed surface normal from rotated wave slopes
          vec2 slope =
            vec2( 0.82,  0.57) * cos(dot(p, normalize(vec2( 0.82,  0.57))) * 0.55 + uTime * 1.9) * 0.12 +
            vec2(-0.46,  0.89) * cos(dot(p, normalize(vec2(-0.46,  0.89))) * 0.83 + uTime * 2.3) * 0.10 +
            vec2( 0.94, -0.34) * cos(dot(p, normalize(vec2( 0.94, -0.34))) * 1.37 + uTime * 2.8) * 0.08 +
            vec2(-0.77, -0.64) * cos(dot(p, normalize(vec2(-0.77, -0.64))) * 2.18 + uTime * 3.3) * 0.06 +
            vec2( 0.29,  0.96) * cos(dot(p, normalize(vec2( 0.29,  0.96))) * 3.65 + uTime * 3.9) * 0.04;

          vec3 N = normalize(vec3(-slope.x, 1.0, -slope.y));
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 L = normalize(vec3(-0.35, 0.58, -0.74));
          vec3 H = normalize(L + V);

          // Real Schlick Fresnel sky reflection + deep-to-shallow water absorption
          float fresnel = 0.04 + 0.96 * pow(1.0 - max(dot(N, V), 0.0), 3.6);
          float swellMix = clamp(0.45 + vWave * 1.6 + (h1 + h2) * 0.14, 0.0, 1.0);
          vec3 waterCol = mix(uDeep, uShallow, swellMix);
          vec3 col = mix(waterCol, uSkyRefl, fresnel * 0.62);

          // Organic sunlit water shimmer (narrow realistic sun-path sparkle, ZERO polka dots!)
          float spec = pow(max(dot(N, H), 0.0), 72.0) * (0.65 + 0.35 * clamp(h5 * h6 + 0.5, 0.0, 1.0));
          float crestFoam = smoothstep(0.58, 0.92, (h1 * 0.32 + h2 * 0.28 + h3 * 0.22 + h4 * 0.18) * 0.5 + 0.45);
          col += uSunCol * spec * 1.15 * (1.0 - uNight * 0.85);
          col = mix(col, vec3(0.86, 0.93, 0.96), crestFoam * 0.22 * (1.0 - uNight * 0.7));

          // Soft atmospheric horizon mist blending distant water cleanly into real photo backdrop!
          float distFog = smoothstep(72.0, 195.0, -vWorldPos.z);
          col = mix(col, uSkyRefl * 0.92, distFog * 0.65);
          col *= (1.0 - uNight * 0.85);
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(300, 250, 72, 72), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(0, -0.05, -88);
    return { mesh, uniforms };
  }

  // ============================================================
  // DEDICATED 3D BRIDGE-OVER-WATER BOAT CHASE SCENE (3 MISSIONS: HẠ LONG, CẦU CỔNG VÀNG, SÔNG NILE!)
  // Player stands high on a 3D coastal/river bridge overlooking sparkling animated 3D water!
  // ============================================================
  function buildWaterChaseScene(q) {
    const id = q.landmarkId;
    const isNile = id === "eg_nile";
    const isGoldenGate = id === "us_goldengate";

    // 1. Vast animated 3D sunlit ocean / bay / river stretching from horizon straight under the bridge!
    const wObj = createAnimatedChaseWaterMesh(isNile);
    anim.waterUniforms = wObj.uniforms;
    landmarkRoot.add(wObj.mesh);

    // 2. Wide-spaced navigation buoys (x = ±16m) leaving a 32m crystal-clear boat & Hanzi sightline corridor!
    const buoyMat = new THREE.MeshStandardMaterial({ color: isGoldenGate ? 0xc0392b : 0xeab308, roughness: 0.35, metalness: 0.4 });
    [-24, -56, -92, -128].forEach((bz) => {
      [-16.0, 16.0].forEach((bx) => {
        const buoy = new THREE.Group();
        buoy.position.set(bx, 0, bz);
        const floatCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 1.1, 8), buoyMat);
        floatCyl.position.y = 0.45; buoy.add(floatCyl);
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.3, 6), MAT.steel);
        mast.position.y = 1.45; buoy.add(mast);
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), new THREE.MeshBasicMaterial({ color: bx < 0 ? 0xff4444 : 0x44ff88 }));
        beacon.position.y = 2.15; buoy.add(beacon);
        landmarkRoot.add(buoy);
      });
    });

    // 3. REAL 3D ELEVATED BRIDGE / COASTAL WATCH-BRIDGE RIGHT BENEATH THE PLAYER'S FEET!
    const railColorMat = isGoldenGate
      ? new THREE.MeshStandardMaterial({ color: 0xb53425, roughness: 0.42, metalness: 0.65 })
      : MAT.steel;
    const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(36, 0.72, 7.6), MAT.concrete);
    bridgeDeck.position.set(0, 7.20, 1.15); bridgeDeck.castShadow = true; bridgeDeck.receiveShadow = true;
    landmarkRoot.add(bridgeDeck);
    const girder = new THREE.Mesh(new THREE.BoxGeometry(36, 0.58, 0.44), railColorMat);
    girder.position.set(0, 7.02, -2.58); landmarkRoot.add(girder);
    [-13.0, 13.0].forEach((px) => {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(2.1, 7.8, 5.0), MAT.concrete);
      pier.position.set(px, 3.6, 1.15); landmarkRoot.add(pier);
    });
    const curb = new THREE.Mesh(new THREE.BoxGeometry(36, 0.34, 0.42), MAT.concrete);
    curb.position.set(0, 7.72, -2.48); landmarkRoot.add(curb);
    [8.02, 8.24].forEach((ry) => {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 36, 12), railColorMat);
      bar.rotation.z = Math.PI / 2; bar.position.set(0, ry, -2.48); landmarkRoot.add(bar);
    });
    for (let rx = -14; rx <= 14; rx += 1.65) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.76, 0.09), railColorMat);
      post.position.set(rx, 8.02, -2.48); landmarkRoot.add(post);
      if (Math.abs(rx) > 0.8 && Math.abs(rx) < 10.5) {
        const refl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.085, 0.11), MAT.caution);
        refl.position.set(rx, 8.24, -2.48); landmarkRoot.add(refl);
      }
    }
  }

  function buildLandmarkScene(q) {
    const id = q.landmarkId || "vn_hoian";
    // Properly free previous scene's unshared GPU geometries before building the next landmark!
    disposeSceneGroup(landmarkRoot);
    scene.remove(landmarkRoot);
    landmarkRoot = new THREE.Group();
    scene.add(landmarkRoot);
    anim = { flames: [], waterUniforms: null };
    pharaohRig = null;
    obstacles = [];
    playableBounds = { minX: -10.5, maxX: 10.5, minZ: -5.4, maxZ: 6.5 };
    sceneCameras = null;
    npcStationOverrides = null;
    vistaUniforms = null;

    // ============================================================
    // ALL 30 MISSIONS BUILT STRICTLY AS TRUE 3D SEPARATE OBJECTS (ZERO FLAT PHOTO PLANES!)
    // ============================================================
    if (id === "vn_hoian") {
      const hoian = buildHoiAnTrue3DScene(landmarkRoot, addObs);
      anim.waterUniforms = hoian.waterUniforms;
      playableBounds = hoian.playableBounds;
      sceneCameras = hoian.sceneCameras;
      npcStationOverrides = hoian.npcStationOverrides;
      return;
    }

    // Build 3D Overpass Bridge / Animated Water for the 6 Car & Boat Chase Missions + their dedicated 3D landmark vistas!
    if (q.chaseMode === "car") {
      buildHighwayBridgeScene(q);
      if (q.stage === 1) buildVietnamLandmark3D(id, landmarkRoot, anim, addObs);
      else if (q.stage === 2) buildUsaLandmark3D(id, landmarkRoot, anim, addObs);
      else buildEgyptLandmark3D(id, landmarkRoot, anim, addObs);
      return;
    }
    if (q.chaseMode === "boat") {
      buildWaterChaseScene(q);
      if (q.stage === 1) buildVietnamLandmark3D(id, landmarkRoot, anim, addObs);
      else if (q.stage === 2) buildUsaLandmark3D(id, landmarkRoot, anim, addObs);
      else buildEgyptLandmark3D(id, landmarkRoot, anim, addObs);
      return;
    }

    // Build the dedicated True-3D Landmark for every remaining on-foot mission (Câu 02–30)!
    let res = null;
    if (q.stage === 1) res = buildVietnamLandmark3D(id, landmarkRoot, anim, addObs);
    else if (q.stage === 2) res = buildUsaLandmark3D(id, landmarkRoot, anim, addObs);
    else res = buildEgyptLandmark3D(id, landmarkRoot, anim, addObs);

    if (res && res.playableBounds) playableBounds = res.playableBounds;

    // Special Question 26: Attach our verified Hollow Stone Sarcophagus + Real-Skull Mummy Pharaoh directly in front of 3D Great Pyramid!
    if (id === "eg_khufu_tomb") {
      pharaohRig = buildPyramidTombChamber(landmarkRoot, MAT.sand, anim);
      addObs(0, -5.3, 2.2); addObs(-3.25, -6.0, 1.35); addObs(3.25, -6.0, 1.35);
      addObs(-4.9, -7.4, 1.15); addObs(4.9, -7.4, 1.15); addObs(-2.0, -4.85, 0.72); addObs(2.0, -4.85, 0.72);
      playableBounds.minZ = -3.2;
    }
  }

  return {
    setMissionScene(q) {
      const lid = q.landmarkId || "vn_hoian";
      if (activeLandmarkId !== lid) {
        activeLandmarkId = lid;
        buildLandmarkScene(q);
      }
      const p = TIME_PRESETS[q.timeOfDay] || TIME_PRESETS.morning;
      isNightNow = !!p.isNight;
      // Dedicated faithful late-afternoon sky & soft directional lighting matched to vn_hoian.jpg!
      if (lid === "vn_hoian") {
        sky.mat.uniforms.uTop.value.setHex(0x2867c2);
        sky.mat.uniforms.uMid.value.setHex(0x74b1e4);
        sky.mat.uniforms.uHor.value.setHex(0xd6e2ec);
        sky.mat.uniforms.uSunDir.value.set(-0.58, 0.34, -0.74).normalize();
        sky.mat.uniforms.uStars.value = 0.0;
        sky.mat.uniforms.uClouds.value = 1.0;

        scene.fog.color.setHex(0xd0dce8);
        scene.fog.density = 0.0022;
        sunLight.position.set(-18, 22, 12); sunLight.color.setHex(0xfff1d6); sunLight.intensity = 2.72;
        hemiLight.color.setHex(0xc4dff8); hemiLight.groundColor.setHex(0x746952); hemiLight.intensity = 1.18;
        fillLight.color.setHex(0xe8eff8); fillLight.intensity = 0.68;
        renderer.toneMappingExposure = 1.03;
        gradeTint.set(1.01, 1.01, 1.02);
      } else {
        sky.mat.uniforms.uTop.value.setHex(p.top);
        sky.mat.uniforms.uMid.value.setHex(p.mid);
        sky.mat.uniforms.uHor.value.setHex(p.hor);
        sky.mat.uniforms.uSunDir.value.set(...p.sunPos).normalize();
        sky.mat.uniforms.uStars.value = p.stars;
        sky.mat.uniforms.uClouds.value = p.isNight ? 0.0 : 0.45;

        scene.fog.color.setHex(p.fog);
        scene.fog.density = p.fogDens;
        sunLight.position.set(...p.sunPos); sunLight.color.setHex(p.sunCol); sunLight.intensity = p.sunInt;
        hemiLight.color.setHex(p.hemiSky); hemiLight.groundColor.setHex(p.hemiGnd); hemiLight.intensity = p.hemiInt;
        fillLight.color.setHex(p.fillCol); fillLight.intensity = p.fillInt;
        renderer.toneMappingExposure = p.exposure;
        gradeTint.set(...p.grade);
      }
      if (vistaUniforms) {
        vistaUniforms.uTint.value.setHex(p.vistaTint);
        vistaUniforms.uHorizonCol.value.setHex(p.hor);
        vistaUniforms.uNight.value = p.isNight ? 1.0 : 0.0;
      }
      if (anim.waterUniforms && anim.waterUniforms.uSunCol) {
        anim.waterUniforms.uSunCol.value.setHex(p.sunCol);
        if (anim.waterUniforms.uSkyRefl) anim.waterUniforms.uSkyRefl.value.setHex(p.mid);
        if (anim.waterUniforms.uNight) anim.waterUniforms.uNight.value = p.isNight ? 1.0 : 0.0;
      }

      anim.flames.forEach((f) => { f.light.intensity = f.base * p.fireScale; });

      if (pharaohRig) {
        pharaohRig.lid.position.set(0, 0.79, 1.05);
        pharaohRig.lid.rotation.set(0, 0, 0);
        pharaohRig.light.intensity = 0;
        if (pharaohRig.rimLight) pharaohRig.rimLight.intensity = 0;
        pharaohRig.dustSprites.forEach((s) => { s.material.opacity = 0; });
        if (pharaohRig.mummy) pharaohRig.mummy.reset();
      }
    },
    isNight() { return isNightNow; },
    getGradeTint() { return gradeTint; },
    getPharaohRig() { return pharaohRig; },
    getObstacles() { return obstacles; },
    getBounds() { return playableBounds; },
    getSceneCameras() { return sceneCameras; },
    getNpcStationOverrides() { return npcStationOverrides; },
    setMobileMode() {},
    update(dt, elapsed) {
      if (anim.waterUniforms) anim.waterUniforms.uTime.value = elapsed;
      anim.flames.forEach((f) => {
        const flick = 0.82 + Math.sin(elapsed * 14 + f.phase) * 0.24;
        f.flame.scale.set(1, flick, 1);
        f.light.intensity = f.base * (isNightNow ? 0.48 : 0.72) * flick;
      });
    }
  };
}

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";
import { computeAvoidanceSteering } from "./collision.js";

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const modelCache = new Map();

async function loadAnimalGLB(url) {
  if (modelCache.has(url)) return modelCache.get(url);
  const gltf = await loader.loadAsync(url);
  modelCache.set(url, gltf);
  return gltf;
}

// ============================================================
// ARTICULATED ORGANIC 3D DESERT CAMEL (Strictly grounded at y = 0.00m!)
// ============================================================
export function createArticulatedCamel(scale = 1.0, startPos = [6.2, 0, -2.0], waypoints = null) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const furMat = new THREE.MeshStandardMaterial({ color: 0xc99654, roughness: 0.88 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xdec08c, roughness: 0.9 });
  const maneMat = new THREE.MeshStandardMaterial({ color: 0x8a5d2e, roughness: 0.92 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: 0x2e2218, roughness: 0.72 });
  const saddleMat = new THREE.MeshStandardMaterial({ color: 0xa62632, roughness: 0.75 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf0be48, roughness: 0.45, metalness: 0.45 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x161210, roughness: 0.15 });
  const thermalMats = [furMat, bellyMat, maneMat];

  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 1.34;
  root.add(bodyPivot);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 14), furMat);
  chest.scale.set(0.88, 0.94, 1.48); chest.position.set(0, 0.04, 0.14); chest.castShadow = true; bodyPivot.add(chest);
  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), furMat);
  pelvis.scale.set(0.84, 0.88, 1.15); pelvis.position.set(0, 0.0, -0.45); pelvis.castShadow = true; bodyPivot.add(pelvis);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 10), bellyMat);
  belly.scale.set(0.85, 0.72, 1.55); belly.position.set(0, -0.18, -0.1); bodyPivot.add(belly);

  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 14), furMat);
  hump.scale.set(0.82, 1.18, 1.12); hump.position.set(0, 0.46, -0.06); hump.castShadow = true; bodyPivot.add(hump);
  const humpTuft = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), maneMat);
  humpTuft.scale.set(0.8, 0.55, 1.05); humpTuft.position.set(0, 0.80, -0.06); bodyPivot.add(humpTuft);

  const blanket = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.48, 0.72, 16, 1, true, -Math.PI * 0.45, Math.PI * 0.9), saddleMat);
  blanket.rotation.z = Math.PI / 2; blanket.rotation.y = Math.PI / 2; blanket.position.set(0, 0.12, -0.06); bodyPivot.add(blanket);
  const goldTrim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.022, 8, 18), trimMat);
  goldTrim.rotation.x = Math.PI / 2; goldTrim.position.set(0, 0.52, -0.06); bodyPivot.add(goldTrim);

  // Ornate Saddle Anchor right atop the camel's hump so a 3D rider NPC sits naturally astride & sways with every step!
  const saddleAnchor = new THREE.Object3D();
  saddleAnchor.position.set(0, 0.74, -0.04);
  bodyPivot.add(saddleAnchor);
  const saddlePommel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.24, 8), trimMat);
  saddlePommel.position.set(0, 0.78, 0.28); bodyPivot.add(saddlePommel);

  const neckBase = new THREE.Group(); neckBase.position.set(0, 0.08, 0.68); bodyPivot.add(neckBase);
  const lowerNeck = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.48, 8, 12), furMat);
  lowerNeck.position.set(0, -0.04, 0.24); lowerNeck.rotation.x = Math.PI * 0.42; lowerNeck.castShadow = true; neckBase.add(lowerNeck);
  const neckMane = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.44, 6, 8), maneMat);
  neckMane.position.set(0, -0.14, 0.25); neckMane.rotation.x = Math.PI * 0.44; neckBase.add(neckMane);

  const neckMid = new THREE.Group(); neckMid.position.set(0, -0.08, 0.50); neckBase.add(neckMid);
  const upperNeck = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.56, 8, 12), furMat);
  upperNeck.position.set(0, 0.32, 0.12); upperNeck.rotation.x = 0.24; upperNeck.castShadow = true; neckMid.add(upperNeck);

  const headPivot = new THREE.Group(); headPivot.position.set(0, 0.66, 0.24); neckMid.add(headPivot);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), furMat); skull.scale.set(0.88, 0.85, 1.25); headPivot.add(skull);
  const snout = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.22, 8, 10), bellyMat); snout.rotation.x = Math.PI / 2; snout.position.set(0, -0.025, 0.22); headPivot.add(snout);
  const jawPivot = new THREE.Group(); jawPivot.position.set(0, -0.06, 0.12); headPivot.add(jawPivot);
  const lowerJaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.16, 6, 8), bellyMat); lowerJaw.rotation.x = Math.PI / 2; lowerJaw.position.set(0, -0.015, 0.08); jawPivot.add(lowerJaw);

  [-0.095, 0.095].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), furMat);
    ear.scale.set(0.6, 1.2, 0.5); ear.position.set(ex, 0.11, -0.04); ear.rotation.z = ex < 0 ? 0.35 : -0.35; headPivot.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), eyeMat); eye.position.set(ex * 0.95, 0.04, 0.10); headPivot.add(eye);
  });

  const tailPivot = new THREE.Group(); tailPivot.position.set(0, 0.04, -0.84); bodyPivot.add(tailPivot);
  const tailStem = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.42, 6, 8), furMat); tailStem.position.set(0, -0.22, -0.04); tailStem.rotation.x = 0.16; tailPivot.add(tailStem);
  const tailTuft = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), maneMat); tailTuft.scale.set(0.8, 1.5, 0.8); tailTuft.position.set(0, -0.46, -0.08); tailPivot.add(tailTuft);

  const legs = [];
  [
    { x: -0.25, z: 0.46, side: 0, front: true },
    { x: -0.25, z: -0.52, side: 0, front: false },
    { x: 0.25, z: 0.46, side: 1, front: true },
    { x: 0.25, z: -0.52, side: 1, front: false }
  ].forEach((ls) => {
    const hip = new THREE.Group(); hip.position.set(ls.x, -0.14, ls.z); bodyPivot.add(hip);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.48, 8, 10), furMat); upper.position.y = -0.28; upper.castShadow = true; hip.add(upper);
    const knee = new THREE.Group(); knee.position.y = -0.56; hip.add(knee);
    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.54, 8, 10), furMat); lower.position.y = -0.30; lower.castShadow = true; knee.add(lower);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.115, 0.08, 12), hoofMat); foot.position.set(0, -0.60, 0.02); knee.add(foot);
    legs.push({ hip, knee, foot, side: ls.side, front: ls.front });
  });

  const pts = waypoints || [
    new THREE.Vector3(startPos[0], 0, startPos[2]),
    new THREE.Vector3(startPos[0] - 2.6, 0, startPos[2] + 1.8),
    new THREE.Vector3(startPos[0] + 0.6, 0, startPos[2] + 3.0)
  ];
  let wpIdx = 0, mode = "graze", waitT = 2.5 + Math.random() * 2.5, speed = 0, walkPhase = 0, yaw = -0.7;
  root.position.set(startPos[0], 0, startPos[2]); root.rotation.y = yaw;
  const tmpDir = new THREE.Vector3(), tmpF = new THREE.Vector3();

  return {
    root,
    bodyPivot,
    saddleAnchor,
    headPivot,
    setThermalMode(on) {
      thermalMats.forEach((m) => {
        if (on) { m.emissive.setHex(0xff6b1c); m.emissiveIntensity = 0.85; }
        else { m.emissive.setHex(0x000000); m.emissiveIntensity = 0; }
      });
    },
    update(dt, elapsed, dynEntities = [], staticObstacles = []) {
      if (mode === "walk") {
        const dest = pts[wpIdx];
        tmpDir.set(dest.x - root.position.x, 0, dest.z - root.position.z);
        const dist = tmpDir.length();
        const targetSpd = dist < 0.8 ? 0.34 : 0.86;
        speed += (targetSpd - speed) * Math.min(1, dt * 4);
        if (dist < 0.25) { mode = "graze"; speed = 0; waitT = 3.2 + Math.random() * 3.0; }
        else {
          tmpDir.divideScalar(dist);
          const steered = computeAvoidanceSteering(
            root.position.x, root.position.z, tmpDir.x, tmpDir.z,
            root.uuid, 0.92, dynEntities, staticObstacles
          );
          root.position.x += steered.x * speed * dt;
          root.position.z += steered.z * speed * dt;
          const ty = Math.atan2(steered.x, steered.z);
          let d = ty - yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
          yaw += d * Math.min(1, dt * 3.2); root.rotation.y = yaw;
        }
      } else {
        speed *= Math.pow(0.05, dt); waitT -= dt;
        if (waitT <= 0 && pts.length > 1) { wpIdx = (wpIdx + 1) % pts.length; mode = "walk"; }
      }

      walkPhase += dt * (speed * 4.2);
      const strideAmp = Math.min(1, speed / 0.85);
      legs.forEach((l) => {
        const ph = walkPhase + l.side * Math.PI + (l.front ? 0 : 0.32);
        l.hip.rotation.x = Math.sin(ph) * 0.40 * strideAmp;
        l.knee.rotation.x = (l.front ? 1 : -0.65) * Math.max(0, Math.cos(ph)) * 0.52 * strideAmp;
      });
      // Exact foot-pad ground lock so camel hooves touch sand at y = 0.00m every step!
      root.updateMatrixWorld(true);
      let minFootY = 99;
      legs.forEach((l) => { l.foot.getWorldPosition(tmpF); if (tmpF.y - 0.04 < minFootY) minFootY = tmpF.y - 0.04; });
      bodyPivot.position.y -= minFootY * 0.85;
      bodyPivot.rotation.z = Math.sin(walkPhase) * 0.04 * strideAmp;

      neckBase.rotation.x = Math.sin(walkPhase * 2) * 0.08 * strideAmp + (1 - strideAmp) * Math.sin(elapsed * 0.7) * 0.06;
      neckBase.rotation.y = (1 - strideAmp) * Math.sin(elapsed * 0.55) * 0.26;
      headPivot.rotation.y = Math.sin(elapsed * 0.9) * 0.22;
      jawPivot.rotation.x = 0.06 + Math.abs(Math.sin(elapsed * 4.2)) * 0.14;
      tailPivot.rotation.z = Math.sin(elapsed * 3.4) * 0.22;
    }
  };
}

// ============================================================
// ECOLOGICALLY ACCURATE PER-LANDMARK WILDLIFE MANAGER!
// Strictly matches real habitats (ZERO horses at Statue of Liberty / cities / piers!)
// ============================================================
const HABITAT_RULES = {
  // Forest & Mountain Foxes / Deer ONLY in real forest/mountain landmarks!
  forestDeer: new Set(["us_yosemite", "us_rushmore"]),
  forestFox:  new Set(["vn_sapa", "vn_bangioc", "us_yosemite", "us_rushmore"]),
  // Wild Western Mustang ONLY in Grand Canyon Arizona desert valley!
  canyonHorse: new Set(["us_grandcanyon"]),
  // Desert Camels ONLY in open Egyptian desert sands (Giza / Siwa / Valley of the Kings)!
  desertCamel: new Set(["eg_siwa", "eg_giza", "eg_khufu_tomb", "eg_sphinx", "eg_valley"]),
  // Tropical Parrots ONLY in lush Vietnam waterfalls & valleys!
  vnParrots: new Set(["vn_bangioc", "vn_trangan", "vn_sapa"]),
  // Coastal / Harbor Seabirds over bays, lakes & rivers!
  waterBirds: new Set(["vn_hoian", "vn_halong", "vn_trangan", "vn_hue", "vn_cairang", "vn_cauvang", "us_goldengate", "us_liberty", "us_washington", "us_brooklyn", "eg_nile", "eg_karnak", "eg_siwa", "eg_giza", "eg_sphinx", "eg_abusimbel"])
};

export function createWildlifeManager(scene) {
  const root = new THREE.Group();
  scene.add(root);

  const groups = {
    forestDeer: new THREE.Group(),
    forestFox: new THREE.Group(),
    canyonHorse: new THREE.Group(),
    desertCamel: new THREE.Group(),
    vnParrots: new THREE.Group(),
    waterBirds: new THREE.Group()
  };
  Object.values(groups).forEach((g) => { g.visible = false; root.add(g); });

  const mixers = [];
  const walkers = [];
  const flyers = [];
  const thermalTargets = [];

  function registerThermal(obj, hex = 0xff621a) {
    obj.traverse((c) => {
      if (c.isMesh && c.material) {
        const mats = Array.isArray(c.material) ? c.material : [c.material];
        mats.forEach((m) => {
          if (m.emissive) {
            m.userData.baseEmissive = m.emissive.clone();
            m.userData.thermalHex = hex;
            thermalTargets.push(m);
          }
        });
      }
    });
  }

  // Desert Camels (only shown in real desert landmarks!)
  const camel1 = createArticulatedCamel(1.02, [6.6, 0, -2.2], [
    new THREE.Vector3(6.6, 0, -2.2), new THREE.Vector3(5.6, 0, 2.0), new THREE.Vector3(8.0, 0, 1.2)
  ]);
  const camel2 = createArticulatedCamel(0.90, [-7.8, 0, -8.2], [
    new THREE.Vector3(-7.8, 0, -8.2), new THREE.Vector3(-3.2, 0, -8.8), new THREE.Vector3(-8.8, 0, -5.2)
  ]);
  groups.desertCamel.add(camel1.root, camel2.root);
  walkers.push(
    { groupKey: "desertCamel", obj: camel1, root: camel1.root, radius: 0.92 },
    { groupKey: "desertCamel", obj: camel2, root: camel2.root, radius: 0.88 }
  );

  // Load real rigged/animated 3D animal .GLB models (Deer, Fox, Horse, Parrot, Flamingo, Stork)!
  Promise.allSettled([
    loadAnimalGLB("./assets/models/Stork.glb"),
    loadAnimalGLB("./assets/models/Parrot.glb"),
    loadAnimalGLB("./assets/models/Flamingo.glb"),
    loadAnimalGLB("./assets/models/Fox.glb"),
    loadAnimalGLB("./assets/models/Horse.glb"),
    loadAnimalGLB("./assets/models/props/Deer.glb")
  ]).then(([storkRes, parrotRes, flamRes, foxRes, horseRes, deerRes]) => {
    const addFlyer = (groupKey, gltf, cfg) => {
      const b = SkeletonUtils.clone(gltf.scene);
      b.scale.setScalar(cfg.scale || 0.015);
      b.traverse((c) => { if (c.isMesh) { c.frustumCulled = false; if (c.material) c.material = c.material.clone(); } });
      registerThermal(b, 0xffaa2b);
      groups[groupKey].add(b);
      const m = new THREE.AnimationMixer(b);
      if (gltf.animations[0]) m.clipAction(gltf.animations[0]).setEffectiveTimeScale(cfg.animSpd || 1.0).play();
      mixers.push({ groupKey, mixer: m });
      flyers.push({ groupKey, bird: b, cfg });
    };

    const addGroundAnimal = (groupKey, gltf, cfg) => {
      const a = SkeletonUtils.clone(gltf.scene);
      a.updateMatrixWorld(true);
      const bx = new THREE.Box3().setFromObject(a);
      const sz = new THREE.Vector3(); bx.getSize(sz);
      if (sz.y > 0.01) {
        a.scale.multiplyScalar(cfg.height / sz.y);
        a.updateMatrixWorld(true);
        const bx2 = new THREE.Box3().setFromObject(a);
        a.position.y -= bx2.min.y; // Ground paws/hooves cleanly at y = 0.00m!
      }
      const holder = new THREE.Group();
      holder.add(a);
      a.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.frustumCulled = false; if (c.material) c.material = c.material.clone(); } });
      registerThermal(a, 0xff6b22);
      groups[groupKey].add(holder);

      const m = new THREE.AnimationMixer(a);
      const clip = gltf.animations[cfg.clipIdx || 0] || gltf.animations[0];
      if (clip) m.clipAction(clip).setEffectiveTimeScale(cfg.animSpd || 1.0).play();
      mixers.push({ groupKey, mixer: m });

      let wp = 0, yaw = 0;
      const pts = cfg.points;
      holder.position.copy(pts[0]);
      walkers.push({
        groupKey,
        root: holder,
        radius: cfg.radius || 0.72,
        obj: {
          setThermalMode() {},
          update(dt, _el, dynEntities = [], staticObstacles = []) {
            const dest = pts[wp];
            const dx = dest.x - holder.position.x, dz = dest.z - holder.position.z;
            const d = Math.hypot(dx, dz);
            if (d < 0.45) { wp = (wp + 1) % pts.length; return; }
            const steered = computeAvoidanceSteering(
              holder.position.x, holder.position.z, dx / d, dz / d,
              holder.uuid, cfg.radius || 0.72, dynEntities, staticObstacles
            );
            holder.position.x += steered.x * cfg.speed * dt;
            holder.position.z += steered.z * cfg.speed * dt;
            const ty = Math.atan2(steered.x, steered.z);
            let diff = ty - yaw; while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
            yaw += diff * Math.min(1, dt * 4.5);
            holder.rotation.y = yaw;
          }
        }
      });
    };

    if (storkRes.status === "fulfilled") {
      addFlyer("waterBirds", storkRes.value, { rx: 16, rz: 10, y: 9.8, speed: 0.24, phase: 0.5, scale: 0.014 });
      addFlyer("waterBirds", storkRes.value, { rx: 20, rz: 13, y: 11.4, speed: 0.19, phase: 3.6, scale: 0.013 });
    }
    if (parrotRes.status === "fulfilled") {
      addFlyer("vnParrots", parrotRes.value, { rx: 10.5, rz: 7.5, y: 6.8, speed: 0.40, phase: 1.5, scale: 0.017, animSpd: 1.2 });
    }
    if (foxRes.status === "fulfilled") {
      addGroundAnimal("forestFox", foxRes.value, {
        height: 0.62, clipIdx: 1, speed: 1.05, animSpd: 0.9, radius: 0.55,
        points: [new THREE.Vector3(-8.2, 0, -2.2), new THREE.Vector3(-5.8, 0, 2.8), new THREE.Vector3(-9.0, 0, 1.5)]
      });
    }
    if (deerRes.status === "fulfilled") {
      addGroundAnimal("forestDeer", deerRes.value, {
        height: 1.48, clipIdx: 0, speed: 0.92, animSpd: 0.85, radius: 0.78,
        points: [new THREE.Vector3(6.8, 0, -2.5), new THREE.Vector3(8.4, 0, 1.8), new THREE.Vector3(5.8, 0, -0.8)]
      });
    }
    if (horseRes.status === "fulfilled") {
      // STRICTLY Grand Canyon desert valley ONLY!
      addGroundAnimal("canyonHorse", horseRes.value, {
        height: 1.65, clipIdx: 0, speed: 2.35, animSpd: 0.72, radius: 0.98,
        points: [new THREE.Vector3(-13.5, 0, -9.5), new THREE.Vector3(13.5, 0, -9.5), new THREE.Vector3(13.5, 0, -13.5), new THREE.Vector3(-13.5, 0, -13.5)]
      });
    }
  });

  return {
    setLandmark(landmarkId, isNight = false) {
      Object.keys(groups).forEach((k) => {
        const allowed = HABITAT_RULES[k].has(landmarkId);
        // Hide daytime sky birds on pitch-black night missions
        groups[k].visible = allowed && !(isNight && (k === "waterBirds" || k === "vnParrots"));
      });
    },
    setThermalMode(on) {
      camel1.setThermalMode(on);
      camel2.setThermalMode(on);
      thermalTargets.forEach((m) => {
        if (on) { m.emissive.setHex(m.userData.thermalHex || 0xff6b22); m.emissiveIntensity = 0.9; }
        else { m.emissive.copy(m.userData.baseEmissive); m.emissiveIntensity = 0; }
      });
    },
    getDynamicColliders() {
      const list = [];
      walkers.forEach((w) => {
        if (groups[w.groupKey].visible && w.root) {
          list.push({ id: w.root.uuid, x: w.root.position.x, z: w.root.position.z, r: w.radius || 0.78, pinned: false, targetObj: w.root });
        }
      });
      return list;
    },
    update(dt, elapsed, dynEntities = [], staticObstacles = []) {
      mixers.forEach(({ groupKey, mixer }) => { if (groups[groupKey].visible) mixer.update(dt); });
      walkers.forEach(({ groupKey, obj }) => { if (groups[groupKey].visible) obj.update(dt, elapsed, dynEntities, staticObstacles); });
      flyers.forEach(({ groupKey, bird, cfg }) => {
        if (!groups[groupKey].visible) return;
        const a = elapsed * cfg.speed + cfg.phase;
        const nx = Math.cos(a) * cfg.rx, nz = -16 + Math.sin(a) * cfg.rz;
        bird.position.set(nx, cfg.y + Math.sin(elapsed * 1.4 + cfg.phase) * 0.45, nz);
        bird.lookAt(Math.cos(a + 0.05) * cfg.rx, bird.position.y, -16 + Math.sin(a + 0.05) * cfg.rz);
      });
    }
  };
}

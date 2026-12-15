import * as THREE from "three";
import { createSteamSpriteTexture, createAgedWoodPBR } from "./textures.js";

// ============================================================
// UNIFIED 3D CAR & BOAT BRIDGE-CHASE MANAGER (3 CARS + 3 BOATS INSIDE THE 30 MISSIONS!)
// Wide diagonal open-deck seating so targets & Hanzi bubbles NEVER overlap!
// Time-synchronized approach: cars/boats surge closest during the final 10 seconds!
// ============================================================

function buildDetailedConvertibleCar3D({
  bodyColor = 0xb91c1c,
  stripeColor = 0xf4c561,
  seatCount = 2,
  isDesertSUV = false
} = {}) {
  const root = new THREE.Group();
  const isWideMulti = seatCount >= 3;
  const len = isWideMulti ? 7.2 : 6.0;
  const wid = isWideMulti ? 3.45 : 3.05;

  const paintMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.24, metalness: 0.72 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.30, metalness: 0.65 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.42, metalness: 0.78 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xdce4ee, roughness: 0.16, metalness: 0.94 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.88, metalness: 0.05 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x3b2317, roughness: 0.68, metalness: 0.08 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x8ecae6, roughness: 0.08, metalness: 0.25, transparent: true, opacity: 0.46 });
  const headLightMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 3.3, 2.2) });
  const tailLightMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 0.25, 0.2) });
  const beamMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.8, 1.65, 1.15), transparent: true, opacity: 0.15, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
  });

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const floorPan = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.96, 0.24, len * 0.92), darkMetal);
  floorPan.position.set(0, 0.42, 0); floorPan.castShadow = true; bodyPivot.add(floorPan);

  const hoodLen = len * 0.27;
  const hoodZ = len * 0.5 - hoodLen * 0.5 - 0.12;
  const hood = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.94, 0.54, hoodLen), paintMat);
  hood.position.set(0, 0.78, hoodZ); hood.castShadow = true; hood.receiveShadow = true; bodyPivot.add(hood);
  [-0.28, 0.28].forEach((sx) => {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, hoodLen * 0.92), stripeMat);
    st.position.set(sx, 1.06, hoodZ); bodyPivot.add(st);
  });
  const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.10, 0.54), darkMetal);
  scoop.position.set(0, 1.09, hoodZ - 0.08); bodyPivot.add(scoop);

  const trunkLen = len * 0.17;
  const trunkZ = -len * 0.5 + trunkLen * 0.5 + 0.10;
  const trunk = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.94, 0.56, trunkLen), paintMat);
  trunk.position.set(0, 0.80, trunkZ); trunk.castShadow = true; bodyPivot.add(trunk);

  const cabLen = len - hoodLen - trunkLen - 0.15;
  const cabZ = (hoodZ - hoodLen * 0.5 + trunkZ + trunkLen * 0.5) * 0.5;
  [-wid * 0.46, wid * 0.46].forEach((sx) => {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.54, cabLen + 0.28), paintMat);
    door.position.set(sx, 0.78, cabZ); door.castShadow = true; bodyPivot.add(door);
    const chromeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.05, len * 0.86), chromeMat);
    chromeTrim.position.set(sx, 0.74, 0); bodyPivot.add(chromeTrim);
  });

  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(wid * 1.02, 0.22, 0.24), chromeMat);
  frontBumper.position.set(0, 0.48, len * 0.5 + 0.02); bodyPivot.add(frontBumper);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(wid * 1.02, 0.22, 0.24), chromeMat);
  rearBumper.position.set(0, 0.48, -len * 0.5 - 0.02); bodyPivot.add(rearBumper);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.56, 0.28, 0.08), darkMetal);
  grille.position.set(0, 0.74, len * 0.5 - 0.08); bodyPivot.add(grille);
  for (let gx = -0.55; gx <= 0.56; gx += 0.16) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.26, 0.10), chromeMat);
    slat.position.set(gx, 0.74, len * 0.5 - 0.07); bodyPivot.add(slat);
  }

  [-wid * 0.36, wid * 0.36].forEach((hx) => {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.10, 14), headLightMat);
    lamp.rotation.x = Math.PI / 2; lamp.position.set(hx, 0.78, len * 0.5 - 0.08); bodyPivot.add(lamp);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.02, 8, 16), chromeMat);
    ring.position.set(hx, 0.78, len * 0.5 - 0.03); bodyPivot.add(ring);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(0.98, 5.2, 12, 1, true), beamMat);
    beam.rotation.x = -Math.PI / 2; beam.position.set(hx, 0.65, len * 0.5 + 2.55); bodyPivot.add(beam);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.14, 0.08), tailLightMat);
    tail.position.set(hx, 0.80, -len * 0.5 + 0.06); bodyPivot.add(tail);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.32, 10), chromeMat);
    pipe.rotation.x = Math.PI / 2; pipe.position.set(hx * 0.7, 0.36, -len * 0.5 - 0.08); bodyPivot.add(pipe);
  });

  // Low sleek sport wind-deflector (ZERO occlusion of passenger chests, heads or Hanzi!)
  const wsZ = hoodZ - hoodLen * 0.5 + 0.06;
  const wsFrame = new THREE.Group();
  wsFrame.position.set(0, 1.03, wsZ); wsFrame.rotation.x = -0.62;
  bodyPivot.add(wsFrame);
  const wsGlass = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.84, 0.24, 0.04), glassMat);
  wsGlass.position.y = 0.12; wsFrame.add(wsGlass);
  [-wid * 0.42, wid * 0.42].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.06), chromeMat);
    pillar.position.set(px, 0.13, 0); wsFrame.add(pillar);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.10, 0.08), paintMat);
    mirror.position.set(px + (px > 0 ? 0.12 : -0.12), 0.10, -0.02); wsFrame.add(mirror);
  });
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.88, 0.05, 0.06), chromeMat);
  topBar.position.set(0, 0.25, 0); wsFrame.add(topBar);

  if (isDesertSUV) {
    // Low rear bumper rack kept strictly below seat shoulders so rear targets stay 100% unobstructed!
    const rack = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.86, 0.14, 0.22), darkMetal);
    rack.position.set(0, 1.12, trunkZ - 0.18); bodyPivot.add(rack);
  } else {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.96, 0.06, 0.26), darkMetal);
    wing.position.set(0, 1.18, trunkZ - 0.22); wing.rotation.x = 0.14; bodyPivot.add(wing);
    [-wid * 0.34, wid * 0.34].forEach((px) => {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.14), darkMetal);
      strut.position.set(px, 1.09, trunkZ - 0.22); bodyPivot.add(strut);
    });
  }

  const wheels = [];
  const wheelR = isDesertSUV ? 0.46 : 0.40;
  const wheelZOff = len * 0.33;
  [[-wid * 0.50, wheelZOff], [wid * 0.50, wheelZOff], [-wid * 0.50, -wheelZOff], [wid * 0.50, -wheelZOff]].forEach(([wx, wz]) => {
    const wGroup = new THREE.Group();
    wGroup.position.set(wx, wheelR, wz);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(wheelR, wheelR, 0.32, 20), rubberMat);
    tire.rotation.z = Math.PI / 2; tire.castShadow = true; wGroup.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(wheelR * 0.62, wheelR * 0.62, 0.34, 14), chromeMat);
    rim.rotation.z = Math.PI / 2; wGroup.add(rim);
    for (let sp = 0; sp < 5; sp++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.36, wheelR * 1.1, 0.045), darkMetal);
      spoke.rotation.x = (sp / 5) * Math.PI; wGroup.add(spoke);
    }
    root.add(wGroup);
    wheels.push(wGroup);
  });

  // ULTRA-WIDE STAGGERED ELEVATED SEATS — ZERO TARGET OR HANZI BUBBLE OVERLAP!
  let seatSpecs;
  if (seatCount === 1) {
    seatSpecs = [{ x: 0.0, y: 0.94, z: cabZ + 0.10 }];
  } else if (seatCount === 2) {
    // Wide diagonal front-left & raised rear-right -> 2.16m lateral + 2.0m depth + 0.38m height stagger!
    seatSpecs = [
      { x: -1.08, y: 0.88, z: cabZ + 0.98 },
      { x:  1.08, y: 1.26, z: cabZ - 0.98 }
    ];
  } else if (seatCount === 3) {
    // Wide open-deck triangle across 7.2m convertible: Left-Front, Right-Mid, Elevated Center-Rear!
    seatSpecs = [
      { x: -1.30, y: 0.86, z: cabZ + 1.35 },
      { x:  1.30, y: 1.08, z: cabZ + 0.08 },
      { x:  0.00, y: 1.42, z: cabZ - 1.45 }
    ];
  } else {
    seatSpecs = [
      { x: -1.25, y: 0.86, z: cabZ + 1.25 },
      { x:  1.25, y: 0.86, z: cabZ + 1.25 },
      { x: -1.28, y: 1.32, z: cabZ - 1.25 },
      { x:  1.28, y: 1.32, z: cabZ - 1.25 }
    ];
  }

  const seatAnchors = seatSpecs.map((sp) => {
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.54), leatherMat);
    cushion.position.set(sp.x, sp.y - 0.14, sp.z); bodyPivot.add(cushion);
    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.54, 0.12), leatherMat);
    backrest.position.set(sp.x, sp.y + 0.16, sp.z - 0.24); backrest.rotation.x = -0.14; bodyPivot.add(backrest);
    const anchor = new THREE.Object3D();
    anchor.position.set(sp.x, sp.y, sp.z + 0.04);
    bodyPivot.add(anchor);
    return anchor;
  });

  return { root, bodyPivot, wheels, seatAnchors, wheelR, isBoat: false };
}

// ============================================================
// ULTRA-DETAILED 3D OPEN-DECK SPEEDBOAT / MOTOR YACHT (FOR THE 3 BOAT-CHASE MISSIONS!)
// Pointed V-hull bow, varnished teak deck, chrome bow rails, wraparound windshield,
// captain helm console, twin outboard motors & white foaming V-wake!
// ============================================================
let sharedTeakMat = null;
function buildDetailedBoat3D({
  hullColor = 0xf4f1e8,
  stripeColor = 0x1d4ed8,
  seatCount = 2,
  isWoodClassic = false
} = {}) {
  const root = new THREE.Group();
  const isWideMulti = seatCount >= 3;
  const len = isWideMulti ? 8.2 : 6.8;
  const wid = isWideMulti ? 3.65 : 3.15;

  if (!sharedTeakMat) {
    const wood = createAgedWoodPBR("#8a5a32");
    sharedTeakMat = new THREE.MeshStandardMaterial({ map: wood.map, normalMap: wood.normalMap, roughness: 0.58, metalness: 0.06 });
  }
  const hullMat = isWoodClassic
    ? sharedTeakMat
    : new THREE.MeshStandardMaterial({ color: hullColor, roughness: 0.26, metalness: 0.18 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.28, metalness: 0.35 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.95 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x181c24, roughness: 0.40, metalness: 0.78 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.65 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x67d5e8, roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.45 });
  const navLampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 3.2, 2.2) });

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Main sculpted hull body + pointed V-bow cone!
  const mainHull = new THREE.Mesh(new THREE.BoxGeometry(wid, 0.92, len * 0.68), hullMat);
  mainHull.position.set(0, 0.36, -len * 0.10); mainHull.castShadow = true; mainHull.receiveShadow = true;
  bodyPivot.add(mainHull);

  // Crisp horizontal flat-decked V-hull triangular bow (strictly y = 0.00..0.82m -> ZERO diagonal fin, ZERO occlusion!)
  const bowShape = new THREE.Shape();
  bowShape.moveTo(-wid * 0.5, 0);
  bowShape.lineTo( wid * 0.5, 0);
  bowShape.lineTo(0, len * 0.34);
  bowShape.closePath();
  const bowGeo = new THREE.ExtrudeGeometry(bowShape, { depth: 0.84, bevelEnabled: false });
  bowGeo.rotateX(Math.PI / 2);
  const bow = new THREE.Mesh(bowGeo, hullMat);
  bow.position.set(0, 0.82, len * 0.24);
  bow.castShadow = true; bow.receiveShadow = true;
  bodyPivot.add(bow);

  // Racing waterline hull stripe along both sides
  [-wid * 0.505, wid * 0.505].forEach((sx) => {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, len * 0.66), stripeMat);
    st.position.set(sx, 0.56, -len * 0.10); bodyPivot.add(st);
  });

  // Varnished Teak Open Deck Floor + Gunwale Coaming Rails
  const deck = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.88, 0.12, len * 0.62), sharedTeakMat);
  deck.position.set(0, 0.82, -len * 0.10); deck.receiveShadow = true; bodyPivot.add(deck);
  [-wid * 0.46, wid * 0.46].forEach((gx) => {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, len * 0.64, 8), chromeMat);
    rail.rotation.x = Math.PI / 2; rail.position.set(gx, 1.16, -len * 0.08); bodyPivot.add(rail);
    [-1.6, 0, 1.5].forEach((pz) => {
      const stanchion = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 6), chromeMat);
      stanchion.position.set(gx, 0.98, pz); bodyPivot.add(stanchion);
    });
  });

  // Low Sleek Open-Bow Coaming Windshield (ZERO occlusion of boat passengers or Hanzi!)
  const helmZ = len * 0.17;
  const ws = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.82, 0.22, 0.05), glassMat);
  ws.position.set(0, 1.02, helmZ); ws.rotation.x = -0.68; bodyPivot.add(ws);
  const wsBar = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.84, 0.04, 0.06), chromeMat);
  wsBar.position.set(0, 1.12, helmZ - 0.08); bodyPivot.add(wsBar);

  const helm = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.72, 0.42, 0.42), hullMat);
  helm.position.set(0, 0.96, helmZ - 0.24); bodyPivot.add(helm);
  const wheelHelm = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.026, 8, 16), chromeMat);
  wheelHelm.position.set(-wid * 0.18, 1.18, helmZ - 0.46); wheelHelm.rotation.x = 0.45; bodyPivot.add(wheelHelm);

  // Port (red) / Starboard (green) navigation lamps + bright white bow searchlight!
  const bowLight = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), navLampMat);
  bowLight.position.set(0, 0.92, len * 0.44); bodyPivot.add(bowLight);
  const portLamp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff3344 }));
  portLamp.position.set(-wid * 0.48, 0.96, helmZ); bodyPivot.add(portLamp);
  const starLamp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshBasicMaterial({ color: 0x33ff88 }));
  starLamp.position.set(wid * 0.48, 0.96, helmZ); bodyPivot.add(starLamp);

  // Twin Detailed Outboard Engines mounted on the stern!
  [-0.55, 0.55].forEach((mx) => {
    const motor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.76, 0.48), darkMetal);
    motor.position.set(mx, 0.72, -len * 0.46); motor.castShadow = true; bodyPivot.add(motor);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.14, 0.50), stripeMat);
    cap.position.set(mx, 1.08, -len * 0.46); bodyPivot.add(cap);
  });

  // Glowing V-shaped foaming white water wake trailing straight behind the boat!
  const wakeMat = new THREE.MeshBasicMaterial({
    color: 0xeef9ff, transparent: true, opacity: 0.46, side: THREE.DoubleSide, depthWrite: false
  });
  [-1, 1].forEach((side) => {
    const wake = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 11.5), wakeMat);
    wake.rotation.x = -Math.PI / 2;
    wake.rotation.z = side * 0.24;
    wake.position.set(side * (wid * 0.42 + 1.25), 0.08, -len * 0.45 - 5.2);
    root.add(wake);
  });

  // ULTRA-WIDE STAGGERED ELEVATED OPEN-DECK POSITIONS — ZERO TARGET OR HANZI OVERLAP!
  let seatSpecs;
  if (seatCount === 1) {
    seatSpecs = [{ x: 0.0, y: 1.10, z: -0.15 }];
  } else if (seatCount === 2) {
    seatSpecs = [
      { x: -1.12, y: 1.04, z:  0.65 },
      { x:  1.12, y: 1.40, z: -1.35 }
    ];
  } else if (seatCount === 3) {
    seatSpecs = [
      { x: -1.35, y: 1.02, z:  1.05 },
      { x:  1.35, y: 1.24, z: -0.25 },
      { x:  0.00, y: 1.56, z: -1.85 }
    ];
  } else {
    seatSpecs = [
      { x: -1.28, y: 1.02, z:  0.95 },
      { x:  1.28, y: 1.02, z:  0.95 },
      { x: -1.30, y: 1.44, z: -1.45 },
      { x:  1.30, y: 1.44, z: -1.45 }
    ];
  }

  const seatAnchors = seatSpecs.map((sp) => {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.26, 0.56), cushionMat);
    bench.position.set(sp.x, sp.y - 0.16, sp.z); bodyPivot.add(bench);
    const anchor = new THREE.Object3D();
    anchor.position.set(sp.x, sp.y, sp.z + 0.04);
    bodyPivot.add(anchor);
    return anchor;
  });

  return { root, bodyPivot, wheels: [], seatAnchors, wheelR: 0.4, isBoat: true };
}

export function createCarChaseManager(scene) {
  const group = new THREE.Group();
  scene.add(group);
  const smokeTex = createSteamSpriteTexture();
  let vehicles = [];
  let active = false;
  let mode = null; // "car" | "boat"
  let stopped = false;
  let stopTimer = 0;

  function clear() {
    while (group.children.length > 0) group.remove(group.children[0]);
    vehicles = [];
    active = false;
    mode = null;
    stopped = false;
    stopTimer = 0;
  }

  // Spawn 1 or 2 spacious open-top cars OR open-deck speedboats with WIDE non-overlapping target seats!
  function setupMission(q, candidates, words) {
    clear();
    if (!q.chaseMode) return;
    active = true;
    mode = q.chaseMode; // "car" or "boat"

    const totalTargets = candidates.length; // 3 on Stage 1-2, 4 on Stage 3!
    const correctIdx = words.indexOf(q.answer);
    const vCount = q.vehicleCount || 1;
    const isDesert = q.landmarkId === "eg_siwa";
    const isBoat = mode === "boat";

    if (vCount === 1) {
      // Single wide vehicle carrying all 3 (or 4) targets in staggered non-overlapping seats!
      const v = isBoat
        ? buildDetailedBoat3D({ hullColor: 0xf4f1e8, stripeColor: 0x0f766e, seatCount: totalTargets, isWoodClassic: q.stage === 1 })
        : buildDetailedConvertibleCar3D({ bodyColor: 0xb91c1c, stripeColor: 0xf4c561, seatCount: totalTargets, isDesertSUV: isDesert });

      v.laneX = 0.0;
      v.z = -156;
      v.hasCorrect = true;
      v.skidYaw = 0;
      v.root.position.set(v.laneX, 0, v.z);
      group.add(v.root);

      // Seat correct answer in front-most seat #0 so it arrives closest in the final 10s!
      const seatOrder = candidates.map((_, i) => i);
      if (correctIdx > 0 && correctIdx < seatOrder.length) {
        [seatOrder[0], seatOrder[correctIdx]] = [seatOrder[correctIdx], seatOrder[0]];
      }
      candidates.forEach((cand, idx) => {
        const anchor = v.seatAnchors[seatOrder[idx] % v.seatAnchors.length];
        cand.setVehicleAnchor(anchor);
      });
      vehicles.push(v);
    } else {
      // 2 parallel vehicles in wide separate lanes (x = -4.6 & x = +4.6) so targets NEVER overlap!
      const perVeh = totalTargets === 3 ? [2, 1] : [2, 2];
      const boatPalettes = q.stage === 3
        ? [{ hullColor: 0xe8dcc4, stripeColor: 0xb45309, isWoodClassic: true }, { hullColor: 0xf4f1e8, stripeColor: 0x0f766e, isWoodClassic: false }]
        : [{ hullColor: 0xf8fafc, stripeColor: 0x1d4ed8, isWoodClassic: false }, { hullColor: 0xf8fafc, stripeColor: 0xdc2626, isWoodClassic: false }];
      const carPalettes = isDesert
        ? [{ bodyColor: 0xb47b3b, stripeColor: 0x1e242c }, { bodyColor: 0x2c4239, stripeColor: 0xf4c561 }]
        : [{ bodyColor: 0x1d4ed8, stripeColor: 0xf8fafc }, { bodyColor: 0xdc2626, stripeColor: 0xf4c561 }];

      let cursor = 0;
      for (let vIdx = 0; vIdx < 2; vIdx++) {
        const sc = perVeh[vIdx];
        const v = isBoat
          ? buildDetailedBoat3D({ ...boatPalettes[vIdx], seatCount: sc })
          : buildDetailedConvertibleCar3D({ ...carPalettes[vIdx], seatCount: sc, isDesertSUV: isDesert });

        v.laneX = vIdx === 0 ? -3.75 : 3.75;
        v.z = -152 - vIdx * 5.5;
        v.hasCorrect = false;
        v.skidYaw = 0;
        v.root.position.set(v.laneX, 0, v.z);
        group.add(v.root);

        for (let s = 0; s < sc; s++) {
          const cIdx = cursor++;
          if (cIdx === correctIdx) v.hasCorrect = true;
          if (candidates[cIdx]) candidates[cIdx].setVehicleAnchor(v.seatAnchors[s]);
        }
        vehicles.push(v);
      }
    }

    // Attach drifting exhaust / white water-spray wakes to every vehicle!
    vehicles.forEach((v) => {
      v.smoke = [];
      for (let i = 0; i < 6; i++) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({
          map: smokeTex,
          color: isBoat ? 0xebf8ff : 0xe2dcd0,
          transparent: true, opacity: isBoat ? 0.55 : 0.35, depthWrite: false
        }));
        sp.scale.setScalar(isBoat ? 1.35 : 0.9);
        sp.userData = { phase: i / 6 };
        group.add(sp);
        v.smoke.push(sp);
      }
    });
  }

  return {
    clear,
    setupMission,
    isActive() { return active; },
    getMode() { return mode; },
    triggerBrakingSkid() {
      stopped = true;
      stopTimer = 0;
    },
    update(dt, elapsed, timeLeft, timeLimit) {
      if (!active || !vehicles.length) return;

      if (stopped) {
        stopTimer += dt;
        const decel = Math.max(0, 1 - stopTimer / 0.85);
        vehicles.forEach((v, i) => {
          v.z += decel * 9.0 * dt;
          v.skidYaw += (i % 2 === 0 ? 1 : -1) * decel * 0.52 * dt;
          v.root.position.set(v.laneX + Math.sin(v.skidYaw) * 0.65, 0, v.z);
          v.root.rotation.y = v.skidYaw;
          v.bodyPivot.position.y = v.isBoat ? Math.sin(elapsed * 3.5) * 0.14 : Math.sin(stopTimer * 28) * 0.04 * decel;
          v.wheels.forEach((w) => { w.rotation.x += decel * 12 * dt; });
          v.smoke.forEach((sp, si) => {
            const p = (stopTimer * 1.4 + si * 0.16) % 1;
            sp.position.set(v.root.position.x + (si % 2 === 0 ? -1.0 : 1.0), 0.35 + p * 1.6, v.z - 2.0 - p * 2.4);
            sp.scale.setScalar(0.95 + p * 2.2);
            sp.material.opacity = (1 - p) * 0.68;
          });
        });
        return;
      }

      // TIME-SYNCHRONIZED APPROACH CURVE (identical for both Cars & Boats!):
      // 45s -> 10s: Vehicles surge steadily from far away (z=-158m) -> z=-23m!
      // Final 10s (timeLeft <= 10s -> 0s): Closest clutch zone (z=-23m -> z=-6m -> passing under bridge at 0s)!
      // On 2-vehicle stages, the CORRECT-ANSWER vehicle overtakes cleanly into the CLOSEST lead during final 10s!
      const tl = Math.max(0, timeLeft);
      let baseZ;
      if (tl > 10) {
        const p = (timeLimit - tl) / Math.max(1, timeLimit - 10);
        baseZ = THREE.MathUtils.lerp(-158, -23, p);
      } else {
        const finalP = (10 - tl) / 10;
        baseZ = THREE.MathUtils.lerp(-23, 5.5, finalP);
      }

      const finalSurge = THREE.MathUtils.smoothstep(10 - tl, -2, 3);

      vehicles.forEach((v, idx) => {
        const prevZ = v.z;
        const leadBonus = vehicles.length > 1
          ? (v.hasCorrect ? finalSurge * 6.2 : -finalSurge * 4.2 + Math.sin(elapsed * 0.85 + idx) * 1.8)
          : 0;
        const swayX = Math.sin(elapsed * (v.isBoat ? 0.55 : 0.7) + idx * 2.2) * (v.isBoat ? 0.55 : 0.30);
        v.z = baseZ + leadBonus;
        const speed = Math.max(4, Math.abs(v.z - prevZ) / Math.max(0.001, dt));

        v.root.position.set(v.laneX + swayX, 0, v.z);
        v.root.rotation.y = Math.cos(elapsed * 0.65 + idx * 2.2) * 0.03;
        if (v.isBoat) {
          // Authentic ocean/river wave pitching & buoyant rolling!
          v.bodyPivot.position.y = 0.08 + Math.sin(elapsed * 2.8 + idx) * 0.14;
          v.bodyPivot.rotation.x = -0.05 + Math.cos(elapsed * 2.4 + idx) * 0.045;
          v.bodyPivot.rotation.z = Math.sin(elapsed * 1.9 + idx * 1.4) * 0.055;
        } else {
          v.bodyPivot.position.y = Math.sin(elapsed * 18 + idx) * 0.028;
          v.bodyPivot.rotation.z = -Math.cos(elapsed * 0.7 + idx * 2.2) * 0.018;
          v.wheels.forEach((w) => { w.rotation.x += (speed / v.wheelR) * dt * 0.75; });
        }

        v.smoke.forEach((sp) => {
          const p = (elapsed * 1.6 + sp.userData.phase) % 1;
          const xSpread = v.isBoat ? (sp.userData.phase > 0.5 ? 1.15 : -1.15) * (1 + p * 1.4) : (sp.userData.phase > 0.5 ? 0.55 : -0.55);
          sp.position.set(v.root.position.x + xSpread, (v.isBoat ? 0.25 : 0.38) + p * (v.isBoat ? 0.65 : 0.95), v.z - (v.isBoat ? 3.2 : 2.6) - p * 5.0);
          sp.scale.setScalar((v.isBoat ? 0.85 : 0.45) + p * 1.55);
          sp.material.opacity = (1 - p) * (v.isBoat ? 0.52 : 0.32);
        });
      });
    }
  };
}

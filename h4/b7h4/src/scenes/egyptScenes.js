import * as THREE from "three";
import {
  getSceneKit,
  addGroundDeck,
  addWaterfrontDeck,
  addSimplePalm,
  addNightFireBrazier
} from "./sceneKit.js";

// ============================================================
// EGYPT TRUE-3D LANDMARK SCENES (Câu 21–30 · ZERO FLAT PHOTO PLANES!)
// Rebuilds all 10 Egyptian wonders directly from their Wikimedia reference photos
// while preserving Câu 26's Great Pyramid Tomb + Real-Skull Mummy Pharaoh!
// ============================================================

function addFeluccaBoat(parent, x, y, z, rotY = 0, scale = 1.0) {
  const { m } = getSceneKit();
  const g = new THREE.Group();
  g.position.set(x, y, z); g.rotation.y = rotY; g.scale.setScalar(scale);
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.55, 4.6), m.whitePaint);
  hull.position.y = 0.2; g.add(hull);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 6.8, 6), m.woodWarm);
  mast.position.set(0, 3.4, 0.2); mast.rotation.x = -0.15; g.add(mast);
  // Iconic sweeping triangular white Nile lateen sail!
  const sailGeo = new THREE.BufferGeometry();
  sailGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([
    0, 6.6, -0.3,
    0, 1.4,  2.1,
    0, 1.3, -2.0
  ]), 3));
  sailGeo.computeVertexNormals();
  const sailMat = m.whitePaint.clone(); sailMat.side = THREE.DoubleSide;
  g.add(new THREE.Mesh(sailGeo, sailMat));
  parent.add(g);
}

function addPyramid3D(parent, x, z, baseW, height, hasSmoothCap = false) {
  const { m } = getSceneKit();
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const rad = baseW * 0.707;
  const body = new THREE.Mesh(new THREE.ConeGeometry(rad, height, 4), m.egyptStone);
  body.rotation.y = Math.PI / 4;
  body.position.y = height * 0.5 - 0.5;
  g.add(body);
  if (hasSmoothCap) {
    // Khafre's iconic preserved smooth pale limestone cap at the apex!
    const capH = height * 0.26;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.265, capH, 4), m.egyptCap);
    cap.rotation.y = Math.PI / 4;
    cap.position.y = height - capH * 0.5 - 0.42;
    g.add(cap);
  }
  parent.add(g);
  return g;
}

export function buildEgyptLandmark3D(id, parent, anim, addObs) {
  const { m } = getSceneKit();

  // ------------------------------------------------------------------
  // CÂU 21 (NIGHT IR): ĐÊM CHỢ CỔ KHAN EL-KHALILI · CAIRO (Pointed Mamluk Stone Arch + Hanging Brass Lamps!)
  // ------------------------------------------------------------------
  if (id === "eg_khan") {
    addGroundDeck(parent, m.stoneBlock, 160, 140, 20);
    const alley = new THREE.Group();
    alley.position.set(0, 0, -24);
    // Monumental Mamluk stone bazaar archway framing a recessed inner bazaar gate (eg_khan.jpg!)
    [-12.5, 12.5].forEach((px) => {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(8.5, 18, 9), m.egyptStone);
      pier.position.set(px, 9, 0); alley.add(pier);
      // Flanking narrow Cairo old-town stone walls lining the lane
      const sideW = new THREE.Mesh(new THREE.BoxGeometry(6, 17, 26), m.egyptStone);
      sideW.position.set(px * 1.48, 8.5, 12); alley.add(sideW);
    });
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(33, 6.2, 9), m.egyptStone);
    lintel.position.set(0, 15.8, 0); alley.add(lintel);
    // Second distant inner archway seen straight through the main bazaar gate!
    [-7.5, 7.5].forEach((px) => {
      const p2 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 13, 5), m.stoneBlock);
      p2.position.set(px, 6.5, -14); alley.add(p2);
    });
    const l2 = new THREE.Mesh(new THREE.BoxGeometry(20, 4.5, 5), m.stoneBlock);
    l2.position.set(0, 11.5, -14); alley.add(l2);
    // Minaret rising cleanly above the Cairo night skyline!
    const minaret = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 22, 8), m.egyptCap);
    minaret.position.set(16, 22, -26); alley.add(minaret);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 8), m.goldTile);
    dome.position.set(16, 33.4, -26); alley.add(dome);
    // Small hanging brass/mosaic bazaar lanterns glowing dimly along flanking market stalls
    [[-13, 4.2, 6], [-13, 3.6, 10], [13, 4.2, 6], [13, 3.6, 10]].forEach(([lx, ly, lz], i) => {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), i % 2 === 0 ? m.lanternGlow : m.neonCyan);
      l.position.set(lx, ly, lz); alley.add(l);
    });
    parent.add(alley);
    // Dim braziers for pitch-black Night IR glimmer
    addNightFireBrazier(parent, anim, -5.8, -5.5); addObs(-5.8, -5.5, 0.6);
    addNightFireBrazier(parent, anim,  5.8, -5.5); addObs( 5.8, -5.5, 0.6);
    return { playableBounds: { minX: -11.0, maxX: 11.0, minZ: -5.0, maxZ: 6.5 } };
  }

  // ------------------------------------------------------------------
  // CÂU 22 (BOAT CHASE BACKDROP): CẦU SÔNG NILE · ASWAN (White-Sailed Feluccas + Palm Islet + Desert Bluffs!)
  // ------------------------------------------------------------------
  if (id === "eg_nile") {
    // Iconic triangular-sailed white Nile Feluccas gliding outside the speedboat corridor!
    addFeluccaBoat(parent, -24, 0.0, -76,  0.45, 1.8);
    addFeluccaBoat(parent,  25, 0.0, -92, -0.35, 1.9);
    addFeluccaBoat(parent, -32, 0.0, -118, 0.20, 2.2);
    // Low verdant Nile palm island on right flank (exact cue from eg_nile.jpg!)
    const isl = new THREE.Mesh(new THREE.CylinderGeometry(16, 20, 2.2, 12), m.foliageMid);
    isl.scale.set(1.4, 1, 0.7); isl.position.set(42, 0.4, -104); parent.add(isl);
    [32, 42, 50].forEach((px) => addSimplePalm(parent, px, -102, 8.8, -0.14));
    // Distant Aswan sandstone waterfront buildings & golden desert bluffs spanning horizon!
    for (let bx = -95; bx <= 95; bx += 18) {
      const h = 8 + Math.abs(Math.sin(bx * 0.2)) * 9;
      const b = new THREE.Mesh(new THREE.BoxGeometry(13, h, 9), m.egyptCap);
      b.position.set(bx, h * 0.5, -162); parent.add(b);
    }
    const bluff = new THREE.Mesh(new THREE.BoxGeometry(260, 22, 24), m.egyptSand);
    bluff.position.set(0, 10, -184); parent.add(bluff);
    return { isChaseBackdrop: true };
  }

  // ------------------------------------------------------------------
  // CÂU 23: ĐỀN KARNAK · LUXOR (Monumental Great Hypostyle Hall — Giant Papyrus-Capital Columns!)
  // ------------------------------------------------------------------
  if (id === "eg_karnak") {
    addGroundDeck(parent, m.egyptSand, 220, 160, 28);
    // Twin monumental colonnades of towering banded sandstone papyrus columns (exact perspective from eg_karnak.jpg!)
    [-16, -24, -34, -44].forEach((cz, row) => {
      [-12.5, 12.5].forEach((cx) => {
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.35, 22, 12), m.egyptStone);
        shaft.position.set(cx, 11, cz); parent.add(shaft);
        // Iconic flared open papyrus bell capital!
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 2.1, 2.8, 12), m.egyptCap);
        cap.position.set(cx, 22.8, cz); parent.add(cap);
        // Outer hypostyle temple wall flanking behind the colonnade
        if (row < 3) {
          const wall = new THREE.Mesh(new THREE.BoxGeometry(5.5, 16, 12), m.egyptStone);
          wall.position.set(cx * 1.65, 8, cz); parent.add(wall);
        }
      });
    });
    // Heavy stone architrave beams spanning along left & right colonnade tops (keeping center sky 100% open!)
    [-12.5, 12.5].forEach((cx) => {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.4, 34), m.egyptStone);
      beam.position.set(cx, 25.0, -30); parent.add(beam);
    });
    // Distant towering Karnak Pylon Gateway & Obelisk visible at the far end of the central axis!
    [-14, 14].forEach((px) => {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(16, 26, 7), m.egyptStone);
      pylon.position.set(px, 13, -62); parent.add(pylon);
    });
    const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.6, 30, 4), m.egyptCap);
    ob.rotation.y = Math.PI / 4; ob.position.set(-22, 15, -48); parent.add(ob);
    return { playableBounds: { minX: -11.0, maxX: 11.0, minZ: -5.4, maxZ: 6.5 } };
  }

  // ------------------------------------------------------------------
  // CÂU 24 (CAR CHASE BACKDROP): CẦU VƯỢT SA MẠC SAHARA · SIWA (Dunes, Sandstone Crags & Palm Oasis!)
  // Strictly behind z = -195m or outside |x| > 24m so 4x4 cars have 100% clear road sightline!
  // ------------------------------------------------------------------
  if (id === "eg_siwa") {
    [[-64, -118, 36, 26], [68, -122, 38, 28], [-42, -218, 54, 28], [46, -222, 56, 30]].forEach(([dx, dz, dr, dh]) => {
      const dune = new THREE.Mesh(new THREE.ConeGeometry(dr, dh, 8), m.egyptSand);
      dune.scale.set(1.4, 1.0, 0.36); dune.position.set(dx, dh * 0.45 - 1, dz); parent.add(dune);
    });
    // Craggy Shali mud-brick fortress ruins off left horizon + shimmering desert salt lake behind!
    const shali = new THREE.Mesh(new THREE.BoxGeometry(24, 16, 14), m.egyptStone);
    shali.position.set(-46, 8.0, -172); parent.add(shali);
    const shaliTop = new THREE.Mesh(new THREE.BoxGeometry(14, 10, 9), m.egyptCap);
    shaliTop.position.set(-45, 20, -172); parent.add(shaliTop);
    const saltLake = new THREE.Mesh(new THREE.PlaneGeometry(240, 26), m.waterPoolMirror);
    saltLake.rotation.x = -Math.PI / 2; saltLake.position.set(0, 0.15, -196); parent.add(saltLake);
    [-26, 26].forEach((px) => {
      [-40, -82, -124].forEach((pz) => addSimplePalm(parent, px, pz, 8.8, px < 0 ? 0.14 : -0.14));
    });
    return { isChaseBackdrop: true };
  }

  // ------------------------------------------------------------------
  // CÂU 25: QUẦN THỂ KIM TỰ THÁP GIZA (All 3 Great Pyramids + 3 Queen Pyramids on Golden Dunes!)
  // ------------------------------------------------------------------
  if (id === "eg_giza") {
    addGroundDeck(parent, m.egyptSand, 240, 180, 26);
    // Exact diagonal composition from eg_giza.jpg!
    // 1) Menkaure (front-left), 2) Khafre (tallest center with smooth pale limestone apex cap!), 3) Khufu (far-right)
    addPyramid3D(parent, -24, -56, 36, 28, false);
    addPyramid3D(parent,   6, -74, 48, 42, true);
    addPyramid3D(parent,  42, -92, 46, 39, false);
    // 3 Iconic Small Queen Pyramids stepping across the left-center desert floor!
    addPyramid3D(parent, -34, -32, 9.5, 6.2, false);
    addPyramid3D(parent, -20, -33, 10.5, 7.0, false);
    addPyramid3D(parent,  -5, -35, 11.2, 7.8, false);
    // Subtle undulating golden desert dunes in background
    [-46, 48].forEach((dx) => {
      const dune = new THREE.Mesh(new THREE.SphereGeometry(28, 12, 8), m.egyptSand);
      dune.scale.set(1.8, 0.25, 1.0); dune.position.set(dx, -2, -45); parent.add(dune);
    });
    return { playableBounds: { minX: -11.0, maxX: 11.0, minZ: -5.4, maxZ: 6.5 } };
  }

  // ------------------------------------------------------------------
  // CÂU 26 (SPECIAL MUMMY PHARAOH!): ĐẠI KIM TỰ THÁP KHUFU (Colossal 3D Pyramid Directly Behind Tomb!)
  // Note: environments.js attaches buildPyramidTombChamber() + RealSkull Mummy Pharaoh right in front!
  // ------------------------------------------------------------------
  if (id === "eg_khufu_tomb") {
    addGroundDeck(parent, m.egyptSand, 240, 180, 26);
    // Towering Monumental Great Pyramid of Khufu filling the sky directly behind the sarcophagus tomb!
    addPyramid3D(parent, 0, -64, 78, 56, false);
    // Low weathered desert limestone ruins & palms flanking far outside the tomb chamber!
    addSimplePalm(parent, -14.5, -6.5, 6.8, 0.12); addObs(-14.5, -6.5, 0.9);
    addSimplePalm(parent,  14.5, -6.5, 6.6, -0.12); addObs( 14.5, -6.5, 0.9);
    return { playableBounds: { minX: -11.0, maxX: 11.0, minZ: -3.2, maxZ: 6.5 }, isKhufuTomb: true };
  }

  // ------------------------------------------------------------------
  // CÂU 27: TƯỢNG NHÂN SƯ SPHINX · GIZA (Sculpted 3D Great Sphinx + Khafre's Pyramid Behind!)
  // ------------------------------------------------------------------
  if (id === "eg_sphinx") {
    addGroundDeck(parent, m.egyptSand, 220, 160, 26);
    // SCULPTED 3D GREAT SPHINX on left-center (reclining lion body, outstretched paws & striped Nemes crown!)
    const sph = new THREE.Group();
    sph.position.set(-13.5, 0, -34);
    sph.rotation.y = 0.42; // Iconic 3/4 profile facing right-forward just like eg_sphinx.jpg!
    const body = new THREE.Mesh(new THREE.BoxGeometry(10.5, 8.8, 22), m.egyptStone);
    body.position.set(0, 4.4, -2); sph.add(body);
    const haunch = new THREE.Mesh(new THREE.SphereGeometry(5.8, 10, 8), m.egyptStone);
    haunch.scale.set(1.0, 0.85, 1.2); haunch.position.set(0, 4.4, -10.5); sph.add(haunch);
    // Twin massive outstretched sandstone lion paws!
    [-3.6, 3.6].forEach((px) => {
      const paw = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.2, 13.5), m.egyptStone);
      paw.position.set(px, 1.6, 13.2); sph.add(paw);
    });
    // Towering Sphinx Chest, Head & Iconic Flared Nemes Headdress!
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.4, 9.5, 10), m.egyptStone);
    chest.position.set(0, 9.5, 7.2); sph.add(chest);
    const head = new THREE.Mesh(new THREE.BoxGeometry(4.6, 6.2, 5.0), m.egyptCap);
    head.position.set(0, 16.5, 7.8); sph.add(head);
    // Flared Nemes side wings flanking the weathered royal face!
    [-3.5, 3.5].forEach((nx) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(2.6, 7.6, 4.4), m.egyptStone);
      wing.position.set(nx, 15.8, 7.0); wing.rotation.z = nx < 0 ? 0.24 : -0.24; sph.add(wing);
    });
    const crownTop = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.8, 5.6), m.egyptCap);
    crownTop.position.set(0, 19.8, 7.4); sph.add(crownTop);
    parent.add(sph);
    // Khafre's Pyramid rising crisply behind and to the right of the Great Sphinx (exact eg_sphinx.jpg framing!)
    addPyramid3D(parent, 16, -78, 46, 38, true);
    // Low Valley Temple sandstone ruins on right midground
    const ruin = new THREE.Mesh(new THREE.BoxGeometry(16, 4.8, 8), m.egyptStone);
    ruin.position.set(14, 2.4, -26); parent.add(ruin);
    return { playableBounds: { minX: -11.0, maxX: 11.0, minZ: -5.4, maxZ: 6.5 } };
  }

  // ------------------------------------------------------------------
  // CÂU 28: ĐỀN ABU SIMBEL · NUBIA (Rock-Cut Cliff Facade + 4 Colossal Seated Ramses II Statues!)
  // ------------------------------------------------------------------
  if (id === "eg_abusimbel") {
    addGroundDeck(parent, m.egyptSand, 220, 160, 26);
    const abu = new THREE.Group();
    abu.position.set(0, 0, -40);
    // Massive slanted sandstone Nubian cliff facade
    const cliff = new THREE.Mesh(new THREE.BoxGeometry(68, 30, 18), m.egyptStone);
    cliff.position.set(0, 14, -9); cliff.rotation.x = -0.08; abu.add(cliff);
    const cliffR = new THREE.Mesh(new THREE.ConeGeometry(34, 40, 7), m.egyptSand);
    cliffR.position.set(36, 18, -6); abu.add(cliffR);
    // Dark recessed rectangular sanctuary doorway in the exact center!
    const door = new THREE.Mesh(new THREE.BoxGeometry(4.4, 9.2, 4), m.darkVoid);
    door.position.set(0, 4.6, 0.2); abu.add(door);
    // 4 COLOSSAL SEATED PHARAOH RAMSES II STATUES flanking the temple portal (2 left, 2 right!)
    [-14.5, -6.8, 6.8, 14.5].forEach((sx, idx) => {
      const st = new THREE.Group();
      st.position.set(sx, 0, 1.5);
      // Stone throne base + seated lap & giant legs
      const throne = new THREE.Mesh(new THREE.BoxGeometry(5.4, 8.2, 5.8), m.egyptCap);
      throne.position.y = 4.1; st.add(throne);
      const torso = new THREE.Mesh(new THREE.BoxGeometry(4.6, 6.8, 3.6), m.egyptCap);
      torso.position.set(0, 11.2, -0.8); st.add(torso);
      // Iconic broken upper torso on statue #2 (authentic real-world Abu Simbel cue from eg_abusimbel.jpg!)
      if (idx !== 1) {
        const hd = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.4, 2.8), m.egyptCap);
        hd.position.set(0, 16.4, -0.5); st.add(hd);
        const nemes = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.8, 2.4), m.egyptStone);
        nemes.position.set(0, 16.2, -1.0); st.add(nemes);
        const doubleCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, 3.0, 8), m.egyptCap);
        doubleCrown.position.set(0, 19.5, -0.6); st.add(doubleCrown);
      }
      abu.add(st);
    });
    parent.add(abu);
    addSimplePalm(parent, -16, -12, 6.4, 0.14);
    addSimplePalm(parent,  16, -12, 6.2, -0.14);
    return { playableBounds: { minX: -11.0, maxX: 11.0, minZ: -5.4, maxZ: 6.5 } };
  }

  // ------------------------------------------------------------------
  // CÂU 29: THUNG LŨNG CÁC VỊ VUA · LUXOR (Arid Desert Cliffs + Rock-Cut Royal Tomb Portals!)
  // ------------------------------------------------------------------
  if (id === "eg_valley") {
    addGroundDeck(parent, m.egyptSand, 220, 160, 26);
    // Steep sun-baked chalky-tan limestone amphitheater hills surrounding the royal valley (eg_valley.jpg!)
    const hills = [
      [-32, -44, 34, 26], [34, -42, 36, 28], [4, -56, 38, 24],
      [-48, -68, 42, 38], [46, -70, 44, 40], [0, -82, 48, 46] // Pyramid-shaped al-Qurn peak!
    ];
    hills.forEach(([hx, hz, hr, hh], i) => {
      const mtn = new THREE.Mesh(new THREE.ConeGeometry(hr, hh, 7), i % 2 === 0 ? m.egyptCap : m.egyptStone);
      mtn.scale.set(1.35, 1.0, 0.9); mtn.position.set(hx, hh * 0.44 - 1, hz); parent.add(mtn);
    });
    // 3 Iconic Recessed Dark Rectangular Rock-Cut Royal Tomb Entrances carved into the cliff base!
    [[-16, -24, 0.28], [5, -28, 0.0], [21, -26, -0.32]].forEach(([tx, tz, ry]) => {
      const frame = new THREE.Group();
      frame.position.set(tx, 0, tz); frame.rotation.y = ry;
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(7.2, 6.4, 3.2), m.egyptStone);
      lintel.position.y = 3.2; frame.add(lintel);
      const portal = new THREE.Mesh(new THREE.BoxGeometry(3.4, 4.8, 3.6), m.darkVoid);
      portal.position.y = 2.4; frame.add(portal);
      parent.add(frame);
    });
    // Wooden tourist shade shelter on right midground (signature detail from eg_valley.jpg!)
    const shadeRoof = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.3, 4.5), m.woodDark);
    shadeRoof.position.set(14.5, 3.2, -14); parent.add(shadeRoof);
    return { playableBounds: { minX: -11.0, maxX: 11.0, minZ: -5.4, maxZ: 6.5 } };
  }

  // ------------------------------------------------------------------
  // CÂU 30 (NIGHT IR): ĐÊM ĐỀN PHILAE · ASWAN (Island Isis Temple Pylons + Granite Boulders + Nile Water!)
  // ------------------------------------------------------------------
  if (id === "eg_philae") {
    addWaterfrontDeck(parent, m.egyptSand, m.waterDark, -7.2);
    // Rounded Aswan granite island base rising out of dark Nile water
    const island = new THREE.Mesh(new THREE.CylinderGeometry(28, 34, 3.2, 16), m.graniteDark);
    island.scale.set(1.4, 1, 0.8); island.position.set(4, 0.6, -38); parent.add(island);
    // Iconic Twin Massive Battered Sandstone Temple Pylons of Isis + Trajan's Kiosk (eg_philae.jpg!)
    const ph = new THREE.Group();
    ph.position.set(6, 2.0, -38);
    [-6.5, 6.5].forEach((px) => {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(8.5, 14.5, 5.2), m.egyptStone);
      pylon.position.set(px, 7.2, 0); ph.add(pylon);
    });
    const gate = new THREE.Mesh(new THREE.BoxGeometry(4.5, 8.2, 4.6), m.egyptStone);
    gate.position.set(0, 4.1, 0); ph.add(gate);
    // Trajan's Kiosk open colonnade beside the right shore
    const kiosk = new THREE.Mesh(new THREE.BoxGeometry(9.5, 9.8, 7.2), m.egyptCap);
    kiosk.position.set(17.5, 4.9, 1.5); ph.add(kiosk);
    // Rounded granite boulder hill framing the right end of Philae Island!
    const boulders = new THREE.Mesh(new THREE.DodecahedronGeometry(14, 1), m.graniteDark);
    boulders.scale.set(1.2, 0.85, 0.9); boulders.position.set(30, 6.5, -4); ph.add(boulders);
    parent.add(ph);
    // Palm grove on the left half of Philae Island
    [-16, -11, -6].forEach((px) => addSimplePalm(parent, px, -36, 7.8, 0.12));
    // Dim waterfront fire braziers for pitch-black Night IR glimmer
    addNightFireBrazier(parent, anim, -5.2, -5.4); addObs(-5.2, -5.4, 0.6);
    addNightFireBrazier(parent, anim,  5.2, -5.4); addObs( 5.2, -5.4, 0.6);
    return { playableBounds: { minX: -11.0, maxX: 11.0, minZ: -5.0, maxZ: 6.5 } };
  }

  return null;
}

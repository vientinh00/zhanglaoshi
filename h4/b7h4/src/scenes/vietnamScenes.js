import * as THREE from "three";
import {
  getSceneKit,
  addGroundDeck,
  addWaterfrontDeck,
  addKarstMountain,
  addSimplePine,
  addSimplePalm,
  addSimpleTree,
  addWoodenSampan,
  addNightFireBrazier
} from "./sceneKit.js";

// ============================================================
// VIETNAM TRUE-3D LANDMARK SCENES (Câu 02–10 · ZERO FLAT PHOTO PLANES!)
// Each scene rebuilds the signature 3-5 visual landmarks from its Wikimedia photo in pure 3D,
// keeping the sniper-to-target sightline 100% open & unobstructed!
// ============================================================

export function buildVietnamLandmark3D(id, parent, anim, addObs) {
  const { m } = getSceneKit();

  // ------------------------------------------------------------------
  // CÂU 02: THÁC BẢN GIỐC · CAO BẰNG (Multi-tiered white cascading waterfall + limestone karst peaks)
  // ------------------------------------------------------------------
  if (id === "vn_bangioc") {
    addWaterfrontDeck(parent, m.plazaFloor, m.waterEmerald, -7.2);
    // 3 stepped limestone waterfall cliffs cascading from high-left to low-right (exact cue from vn_bangioc.jpg!)
    const tiers = [
      { x: -12, y: 11.5, z: -38, w: 22, h: 12.5, d: 8 },
      { x:   4, y:  7.8, z: -32, w: 24, h:  8.5, d: 8 },
      { x:  14, y:  4.6, z: -26, w: 20, h:  5.2, d: 7 },
      { x:  -6, y:  4.2, z: -25, w: 20, h:  4.8, d: 7 }
    ];
    tiers.forEach((t) => {
      const cliff = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.d), m.karstRock);
      cliff.position.set(t.x, t.y * 0.5 - 0.5, t.z); parent.add(cliff);
      // Lush green foliage capping each limestone waterfall shelf!
      for (let fx = -t.w * 0.42; fx <= t.w * 0.42; fx += 4.2) {
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 1), m.foliageMid);
        bush.position.set(t.x + fx, t.y + 0.6, t.z - 1.2); parent.add(bush);
      }
      // White foaming waterfall curtains pouring down the front face!
      for (let wx = -t.w * 0.4; wx <= t.w * 0.4; wx += 3.2) {
        const fall = new THREE.Mesh(new THREE.BoxGeometry(2.1, t.h + 0.4, 0.55), m.waterfallFoam);
        fall.position.set(t.x + wx, t.y * 0.5 - 0.3, t.z + t.d * 0.5 + 0.15);
        parent.add(fall);
      }
      // White mist foam pool at base
      const mist = new THREE.Mesh(new THREE.CylinderGeometry(t.w * 0.46, t.w * 0.52, 0.25, 12), m.waterfallFoam);
      mist.position.set(t.x, -0.42, t.z + t.d * 0.5 + 2.2); parent.add(mist);
    });
    // Spiky blue-green Cao Bằng karst peaks on left + towering mountain slope on right
    addKarstMountain(parent, -42, -72, 16, 30, m.karstDark);
    addKarstMountain(parent, -24, -68, 12, 24, m.karstDark);
    addKarstMountain(parent,  -4, -74, 14, 22, m.karstDark);
    addKarstMountain(parent,  38, -56, 26, 42, m.karstRock);
    // Bamboo sightseeing raft floating on the turquoise plunge pool
    addWoodenSampan(parent, 5.5, -0.45, -14.5, 0.45, 1.15, false);
    // Flanking foreground jungle trees kept strictly outside target lanes!
    addSimpleTree(parent, -14.5, -5.0, 6.2); addObs(-14.5, -5.0, 1.2);
    addSimpleTree(parent,  14.5, -4.6, 6.4); addObs( 14.5, -4.6, 1.2);
    return { playableBounds: { minX: -10.5, maxX: 10.5, minZ: -5.4, maxZ: 6.5 } };
  }

  // ------------------------------------------------------------------
  // CÂU 03 (BOAT CHASE BACKDROP): VỊNH HẠ LONG · LIMESTONE KARST SEA STACKS!
  // Builds 3D vegetated limestone islands around the boat corridor (ZERO center occlusion!)
  // ------------------------------------------------------------------
  if (id === "vn_halong") {
    // Large iconic dome karst island on the left + twin rock islets + horizon limestone archipelago!
    addKarstMountain(parent, -46, -92, 26, 28, m.karstRock, -1.2);
    addKarstMountain(parent, -26, -64, 11, 14, m.karstRock, -1.0);
    addKarstMountain(parent,  29, -76, 14, 19, m.karstRock, -1.0);
    addKarstMountain(parent,  48, -108, 24, 30, m.karstDark, -1.2);
    // Iconic Hòn Trống Mái (Fighting Cocks twin jagged islets) far-left midground!
    const cock1 = new THREE.Mesh(new THREE.ConeGeometry(4.5, 11, 6), m.karstRock);
    cock1.position.set(-22, 4.2, -118); cock1.rotation.z = -0.18; parent.add(cock1);
    const cock2 = new THREE.Mesh(new THREE.ConeGeometry(4.2, 10.2, 6), m.karstRock);
    cock2.position.set(-15, 3.8, -118); cock2.rotation.z = 0.16; parent.add(cock2);
    // Distant horizon Hạ Long limestone ridge chain
    [-68, -42, -18, 6, 30, 56, 78].forEach((kx, i) => {
      addKarstMountain(parent, kx, -162 - (i % 3) * 14, 16 + (i % 3) * 5, 22 + (i % 4) * 6, m.karstDark, -1.5);
    });
    // Distant white tour cruise boats moored calmly beside the far karst bay
    addWoodenSampan(parent, -26, -0.1, -85, 0.8, 1.8, false);
    addWoodenSampan(parent,  25, -0.1, -98, -0.6, 1.9, false);
    return { isChaseBackdrop: true };
  }

  // ------------------------------------------------------------------
  // CÂU 04: NON NƯỚC TRÀNG AN · NINH BÌNH (Sheer limestone cliffs + winding river + sampans!)
  // ------------------------------------------------------------------
  if (id === "vn_trangan") {
    addWaterfrontDeck(parent, m.plazaFloor, m.waterEmerald, -7.0);
    // Towering sheer dark-green limestone mountain cliffs on the right & across the rear river bend!
    addKarstMountain(parent,  26, -30, 20, 34, m.karstRock);
    addKarstMountain(parent,  14, -46, 18, 30, m.karstDark);
    addKarstMountain(parent, -22, -48, 22, 32, m.karstDark);
    addKarstMountain(parent, -42, -38, 18, 26, m.karstRock);
    // Low arched mountain water cave tunnel ("hang động xuyên thủy") at far center-left!
    const caveMass = new THREE.Mesh(new THREE.BoxGeometry(16, 11, 10), m.karstRock);
    caveMass.position.set(-6, 4.8, -56); parent.add(caveMass);
    const caveHole = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 10.4, 12, 1, false, 0, Math.PI), m.darkVoid);
    caveHole.rotation.z = Math.PI / 2; caveHole.rotation.y = Math.PI / 2;
    caveHole.position.set(-6, -0.3, -56); parent.add(caveHole);
    // Fleet of iconic wooden Ninh Bình rowing sampans winding along the river channel!
    [[-3, -15, 0.3], [3.2, -21, -0.4], [-4.5, -28, 0.2], [-8.5, -36, 0.5], [1.2, -42, -0.2]].forEach(([sx, sz, ry]) => {
      addWoodenSampan(parent, sx, -0.46, sz, ry, 1.05, false);
    });
    // Low grassy reed islands in water + flanking bank trees outside sightline
    [[-9, -18], [9.5, -22], [11.5, -13]].forEach(([rx, rz]) => {
      const reed = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 0.45, 8), m.foliageBright);
      reed.position.set(rx, -0.4, rz); parent.add(reed);
    });
    addSimpleTree(parent, -14.0, -4.5, 5.8, true); addObs(-14.0, -4.5, 1.1);
    addSimpleTree(parent,  14.2, -4.2, 6.2, false); addObs( 14.2, -4.2, 1.1);
    return { playableBounds: { minX: -10.5, maxX: 10.5, minZ: -5.4, maxZ: 6.5 } };
  }

  // ------------------------------------------------------------------
  // CÂU 05: NGỌ MÔN CỐ ĐÔ HUẾ (U-shaped brick rampart + 5 portals + Ngũ Phụng Gold & Jade Roofs!)
  // ------------------------------------------------------------------
  if (id === "vn_hue") {
    addWaterfrontDeck(parent, m.plazaFloor, m.waterDark, -7.2);
    // Stone Trung Đạo bridge crossing the lotus moat right behind the foreground courtyard!
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.9, 14), m.stoneBlock);
    bridge.position.set(0, -0.4, -14); parent.add(bridge);
    [-5.1, 5.1].forEach((bx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.95, 14), m.whitePaint);
      rail.position.set(bx, 0.45, -14); parent.add(rail);
    });
    // Monumental U-shaped Ngọ Môn Brick Fortress Rampart (z = -26m)
    const hue = new THREE.Group();
    hue.position.set(0, 0, -27);
    // Center grey-stone 3-portal block
    const centerBase = new THREE.Mesh(new THREE.BoxGeometry(14, 6.2, 7.5), m.graniteLight);
    centerBase.position.y = 3.1; hue.add(centerBase);
    [-3.6, 0, 3.6].forEach((px) => {
      const portal = new THREE.Mesh(new THREE.BoxGeometry(2.1, 4.2, 7.8), m.darkVoid);
      portal.position.set(px, 2.1, 0); hue.add(portal);
    });
    // Left & Right protruding brick U-wings with circular stone medallion & arched side gate!
    [-12.5, 12.5].forEach((wx) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(11.5, 6.2, 12.5), m.brick);
      wing.position.set(wx, 3.1, 2.5); hue.add(wing);
      const med = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.2, 16), m.whitePaint);
      med.rotation.x = Math.PI / 2; med.position.set(wx, 3.4, 8.8); hue.add(med);
    });
    // Upper Ngũ Phụng Pavilion — Iconic GOLDEN-YELLOW center double roof + JADE-GREEN side wing roofs!
    const centerHall = new THREE.Mesh(new THREE.BoxGeometry(13.2, 3.4, 5.4), m.redLacquer);
    centerHall.position.set(0, 7.9, 0); hue.add(centerHall);
    const goldRoof1 = new THREE.Mesh(new THREE.ConeGeometry(10.8, 2.4, 4), m.goldTile);
    goldRoof1.rotation.y = Math.PI / 4; goldRoof1.scale.set(1.25, 1, 0.56);
    goldRoof1.position.set(0, 10.6, 0); hue.add(goldRoof1);
    const goldRoof2 = new THREE.Mesh(new THREE.ConeGeometry(8.2, 2.0, 4), m.goldTile);
    goldRoof2.rotation.y = Math.PI / 4; goldRoof2.scale.set(1.25, 1, 0.55);
    goldRoof2.position.set(0, 12.3, 0); hue.add(goldRoof2);

    [-12.2, 12.2].forEach((wx) => {
      const sidePav = new THREE.Mesh(new THREE.BoxGeometry(8.8, 3.2, 7.2), m.redLacquer);
      sidePav.position.set(wx, 7.8, 2.6); hue.add(sidePav);
      const jade1 = new THREE.Mesh(new THREE.ConeGeometry(7.2, 2.1, 4), m.jadeTile);
      jade1.rotation.y = Math.PI / 4; jade1.scale.set(1.1, 1, 0.9);
      jade1.position.set(wx, 10.2, 2.6); hue.add(jade1);
      const upperPav = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.2, 4.8), m.redLacquer);
      upperPav.position.set(wx, 11.4, 2.6); hue.add(upperPav);
      const jade2 = new THREE.Mesh(new THREE.ConeGeometry(5.2, 1.9, 4), m.jadeTile);
      jade2.rotation.y = Math.PI / 4;
      jade2.position.set(wx, 13.3, 2.6); hue.add(jade2);
    });
    parent.add(hue);
    addSimpleTree(parent, -16.5, -5.5, 6.0); addObs(-16.5, -5.5, 1.1);
    addSimpleTree(parent,  16.5, -5.5, 6.0); addObs( 16.5, -5.5, 1.1);
    return { playableBounds: { minX: -10.5, maxX: 10.5, minZ: -5.4, maxZ: 6.5 } };
  }

  // ------------------------------------------------------------------
  // CÂU 06 (NIGHT IR): ĐÊM HỒ HOÀN KIẾM · HÀ NỘI (Tháp Rùa 3-story stone pagoda + grassy islet!)
  // ------------------------------------------------------------------
  if (id === "vn_hoankiem") {
    addWaterfrontDeck(parent, m.plazaFloor, m.waterDark, -7.2);
    // Low grassy Turtle Islet ("gò Rùa") in the middle of Hoàn Kiếm Lake
    const islet = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 10.2, 0.9, 18), m.foliageMid);
    islet.position.set(-1.5, -0.25, -29); parent.add(islet);
    // Iconic 3-Story Weathered Stone Tháp Rùa with pointed Gothic-Vietnamese arches (exact cue from vn_hoankiem.jpg!)
    const tower = new THREE.Group();
    tower.position.set(-1.5, 0.2, -29);
    const floors = [
      { w: 5.8, h: 3.1, d: 4.4, y: 1.55 },
      { w: 4.6, h: 2.6, d: 3.5, y: 4.40 },
      { w: 3.2, h: 2.1, d: 2.5, y: 6.75 }
    ];
    floors.forEach((f, idx) => {
      const box = new THREE.Mesh(new THREE.BoxGeometry(f.w, f.h, f.d), m.stoneBlock);
      box.position.y = f.y; tower.add(box);
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(f.w + 0.5, 0.28, f.d + 0.5), m.graniteDark);
      cornice.position.y = f.y + f.h * 0.5; tower.add(cornice);
      // 3 arched dark doorway openings across front face
      const nArch = idx < 2 ? 3 : 1;
      for (let a = 0; a < nArch; a++) {
        const ax = nArch === 1 ? 0 : (a - 1) * (f.w * 0.29);
        const hole = new THREE.Mesh(new THREE.BoxGeometry(0.85, f.h * 0.65, f.d + 0.14), m.darkVoid);
        hole.position.set(ax, f.y - 0.15, 0); tower.add(hole);
      }
    });
    const spireRoof = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.4, 4), m.darkRoof);
    spireRoof.rotation.y = Math.PI / 4; spireRoof.position.y = 8.45; tower.add(spireRoof);
    parent.add(tower);
    // Iconic Red Curved Cầu Thê Húc wooden bridge peeking across the far-right bay!
    const redBridge = new THREE.Mesh(new THREE.BoxGeometry(16, 0.6, 2.4), m.redLacquer);
    redBridge.position.set(17, 0.85, -24); redBridge.rotation.y = -0.32; parent.add(redBridge);
    // Distant Hanoi lakeside trees & dim night building silhouettes
    [-26, -14, 14, 28].forEach((bx) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(10, 8, 6), m.graniteDark);
      b.position.set(bx, 3.5, -52); parent.add(b);
    });
    // Dim flickering lakeside braziers (only faint glow until Night IR is toggled!)
    addNightFireBrazier(parent, anim, -4.6, -5.6); addObs(-4.6, -5.6, 0.6);
    addNightFireBrazier(parent, anim,  4.6, -5.6); addObs( 4.6, -5.6, 0.6);
    addSimpleTree(parent, -14.5, -4.2, 6.4); addObs(-14.5, -4.2, 1.1);
    addSimpleTree(parent,  14.5, -4.2, 6.4); addObs( 14.5, -4.2, 1.1);
    return { playableBounds: { minX: -10.5, maxX: 10.5, minZ: -5.0, maxZ: 6.5 } };
  }

  // ------------------------------------------------------------------
  // CÂU 07: RUỘNG BẬC THANG SA PA · LÀO CAI (Curved golden-green rice terraces + Sa Pa valley lake & Fansipan!)
  // ------------------------------------------------------------------
  if (id === "vn_sapa") {
    addGroundDeck(parent, m.plazaFloor, 180, 140, 26);
    // Curved stepped 3D golden & green rice terraces descending into the Sa Pa valley behind the promenade!
    for (let step = 0; step < 7; step++) {
      const r = 34 + step * 5.2;
      const y = -0.8 + step * 1.45;
      const mat = step % 2 === 0 ? m.foliageBright : m.riceGold;
      const terrace = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 1.8, 1.6, 22, 1, false, Math.PI * 0.72, Math.PI * 0.56), mat);
      terrace.position.set(0, y, -16 - step * 1.6);
      parent.add(terrace);
    }
    // Red-roofed Sa Pa mountain town villas perched along the valley rim (matching vn_sapa.jpg!)
    [-18, -10, -2, 6, 15, 23].forEach((hx, i) => {
      const villa = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.2, 3.2), i % 2 === 0 ? m.creamWall : m.ochreWall);
      villa.position.set(hx, 3.4 + (i % 3) * 1.2, -32 - (i % 2) * 5); parent.add(villa);
      const rf = new THREE.Mesh(new THREE.ConeGeometry(3.1, 1.5, 4), m.redTile);
      rf.rotation.y = Math.PI / 4; rf.position.set(hx, 5.7 + (i % 3) * 1.2, -32 - (i % 2) * 5); parent.add(rf);
    });
    // Towering misty Hoàng Liên Sơn / Fansipan mountain ridges across the far horizon!
    addKarstMountain(parent, -34, -76, 38, 42, m.karstDark, 0);
    addKarstMountain(parent,   6, -84, 34, 36, m.karstDark, 0);
    addKarstMountain(parent,  44, -78, 30, 32, m.karstRock, 0);
    addSimplePine(parent, -14.5, -5.2, 7.2); addObs(-14.5, -5.2, 1.0);
    addSimplePine(parent,  14.5, -5.0, 7.0); addObs( 14.5, -5.0, 1.0);
    return { playableBounds: { minX: -10.5, maxX: 10.5, minZ: -5.4, maxZ: 6.5 } };
  }

  // ------------------------------------------------------------------
  // CÂU 08 (CAR CHASE BACKDROP): CẦU VÀNG BÀ NÀ · ĐÀ NẴNG (Colossal Giant Stone Hand cradling Golden Bridge!)
  // ------------------------------------------------------------------
  if (id === "vn_cauvang") {
    // Towering misty green Bà Nà mountains flanking the distant highway vista
    addKarstMountain(parent, -58, -125, 36, 48, m.karstRock, -2);
    addKarstMountain(parent,  58, -128, 38, 52, m.karstRock, -2);
    // MONUMENTAL SCULPTED 3D GIANT WEATHERED STONE HAND cradling the curved Golden Bridge high at z = -186m (strictly behind car spawn!)
    const cv = new THREE.Group();
    cv.position.set(0, 14, -186);
    // Sweeping Golden Bridge Viaduct Deck + Bright Golden Railings spanning across the mountain sky!
    const deck = new THREE.Mesh(new THREE.BoxGeometry(135, 3.2, 6.2), m.goldBright);
    deck.position.set(0, 16.5, 0); cv.add(deck);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(135, 2.2, 0.5), m.goldTile);
    rail.position.set(0, 19.2, 2.9); cv.add(rail);
    // Colossal weathered mossy stone palm + 5 sculpted towering stone fingers gripping the bridge!
    const palm = new THREE.Mesh(new THREE.BoxGeometry(24, 22, 12), m.graniteLight);
    palm.position.set(0, 4.5, 2.5); cv.add(palm);
    const fingerSpecs = [
      { x: -11.5, y: 18, z:  4.5, r: 3.1, h: 19, rotZ:  0.14 }, // Thumb in front!
      { x:  -6.5, y: 21, z: -3.2, r: 2.5, h: 20, rotZ:  0.04 },
      { x:  -0.5, y: 23, z: -3.5, r: 2.7, h: 24, rotZ:  0.00 },
      { x:   5.5, y: 22, z: -3.2, r: 2.5, h: 21, rotZ: -0.04 },
      { x:  10.8, y: 19, z: -2.6, r: 2.2, h: 17, rotZ: -0.10 }
    ];
    fingerSpecs.forEach((f) => {
      const fg = new THREE.Mesh(new THREE.CapsuleGeometry(f.r, f.h, 6, 10), m.graniteLight);
      fg.position.set(f.x, f.y, f.z); fg.rotation.z = f.rotZ; cv.add(fg);
    });
    parent.add(cv);
    return { isChaseBackdrop: true };
  }

  // ------------------------------------------------------------------
  // CÂU 09: CHỢ NỔI CÁI RĂNG · CẦN THƠ (Alluvial Mekong river + sampans with cây bẹo + Ninh Kiều waterfront!)
  // ------------------------------------------------------------------
  if (id === "vn_cairang") {
    addWaterfrontDeck(parent, m.plazaFloor, m.waterMekong, -7.2);
    // Fleet of Mekong floating market boats with tall bamboo "cây bẹo" fruit poles!
    [[-10, -14, 0.4], [-3, -17, -0.2], [5, -15, 0.3], [12, -20, -0.5], [-6, -24, 0.15], [3, -27, -0.35]].forEach(([bx, bz, ry], i) => {
      addWoodenSampan(parent, bx, -0.42, bz, ry, 1.25, i % 2 === 0);
    });
    // Signature curved white Ninh Kiều pedestrian lotus bridge on the right + modern curved green-glass waterfront hotel on left (vn_cairang.jpg!)
    const pedBridge = new THREE.Mesh(new THREE.BoxGeometry(26, 0.7, 3.2), m.whitePaint);
    pedBridge.position.set(19, 1.4, -22); pedBridge.rotation.y = 0.42; parent.add(pedBridge);
    const hotel = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 7.2, 22, 12), m.glassTower);
    hotel.position.set(-28, 10.5, -36); parent.add(hotel);
    const hotelBase = new THREE.Mesh(new THREE.BoxGeometry(18, 6, 10), m.glassTower);
    hotelBase.position.set(-24, 2.8, -32); parent.add(hotelBase);
    // Lush tropical Mekong palm shoreline across the far bank
    [-22, -10, 4, 18, 32].forEach((px) => addSimplePalm(parent, px, -46, 8.2, 0.14));
    addSimplePalm(parent, -14.5, -4.5, 6.5, 0.15); addObs(-14.5, -4.5, 0.9);
    addSimplePalm(parent,  14.5, -4.5, 6.5, -0.15); addObs( 14.5, -4.5, 0.9);
    return { playableBounds: { minX: -10.5, maxX: 10.5, minZ: -5.4, maxZ: 6.5 } };
  }

  // ------------------------------------------------------------------
  // CÂU 10 (NIGHT IR): ĐÊM HOA ĐĂNG SÔNG HOÀI · HỘI AN (Dark Hoài River + glowing hoa đăng + old ochre facades!)
  // ------------------------------------------------------------------
  if (id === "vn_hoian_night") {
    addWaterfrontDeck(parent, m.plazaFloor, m.waterDark, -7.2);
    // Dark silhouettes of Hội An old-town 2-story ochre houses across the Hoài River
    [-22, -12, -2, 8, 18, 28].forEach((hx, i) => {
      const h = new THREE.Mesh(new THREE.BoxGeometry(9.4, 6.8 + (i % 2) * 1.4, 7), m.ochreWall);
      h.position.set(hx, 3.2, -32); parent.add(h);
      const rf = new THREE.Mesh(new THREE.ConeGeometry(7.2, 2.4, 4), m.darkRoof);
      rf.rotation.y = Math.PI / 4; rf.position.set(hx, 7.8 + (i % 2) * 1.4, -32); parent.add(rf);
    });
    // Wooden lantern boats & softly glowing floating paper "hoa đăng" across dark Hoài River
    addWoodenSampan(parent, -6, -0.45, -16, 0.35, 1.15, false);
    addWoodenSampan(parent,  8, -0.45, -20, -0.4, 1.2, false);
    [[-9, -12], [-4, -15], [1, -13], [5, -17], [10, -14], [-2, -21], [4, -24]].forEach(([fx, fz]) => {
      const hd = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), m.lanternGlow);
      hd.position.set(fx, -0.42, fz); parent.add(hd);
    });
    // Dim flickering riverside braziers (only faint glow until Night IR is turned on!)
    addNightFireBrazier(parent, anim, -5.0, -5.6); addObs(-5.0, -5.6, 0.6);
    addNightFireBrazier(parent, anim,  5.0, -5.6); addObs( 5.0, -5.6, 0.6);
    return { playableBounds: { minX: -10.5, maxX: 10.5, minZ: -5.0, maxZ: 6.5 } };
  }

  return null;
}

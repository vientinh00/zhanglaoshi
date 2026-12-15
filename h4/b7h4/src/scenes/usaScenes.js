import * as THREE from "three";
import {
  getSceneKit,
  addGroundDeck,
  addWaterfrontDeck,
  addSimplePine,
  addSimplePalm,
  addSimpleTree,
  addNightFireBrazier
} from "./sceneKit.js";

// ============================================================
// USA TRUE-3D LANDMARK SCENES (Câu 11–20 · ZERO FLAT PHOTO PLANES!)
// All 10 scenes rebuild the signature real-world silhouettes from Wikimedia photos
// using shared cached materials & low draw-call 3D geometry.
// ============================================================

function createBillboardLetterMesh(letter, mat, w = 5.2, h = 7.4) {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 192;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 128, 192);
  ctx.fillStyle = "#f7f5f0";
  ctx.font = "900 156px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(letter, 64, 102);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const lMat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.45, roughness: 0.55, side: THREE.DoubleSide });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), lMat);
}

export function buildUsaLandmark3D(id, parent, anim, addObs) {
  const { m } = getSceneKit();

  // ------------------------------------------------------------------
  // CÂU 11 (BOAT CHASE BACKDROP): CẦU CỔNG VÀNG · GOLDEN GATE BRIDGE!
  // Iconic International-Orange Art-Deco Twin Towers + Catenary Cables + Marin Headlands!
  // ------------------------------------------------------------------
  if (id === "us_goldengate") {
    const gg = new THREE.Group();
    gg.position.set(0, 0, -148);
    // Long red truss roadway span high above SF Bay
    const span = new THREE.Mesh(new THREE.BoxGeometry(220, 3.2, 6.5), m.goldenGateRed);
    span.position.set(0, 22, 0); gg.add(span);

    // Twin Stepped Art-Deco International-Orange Towers (left & right of the bay channel!)
    [-46, 46].forEach((tx) => {
      const pierBase = new THREE.Mesh(new THREE.BoxGeometry(11, 5.5, 11), m.concrete);
      pierBase.position.set(tx, 1.5, 0); gg.add(pierBase);
      [-4.2, 4.2].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(2.6, 66, 3.8), m.goldenGateRed);
        leg.position.set(tx + lx, 34, 0); gg.add(leg);
      });
      // 4 Horizontal Art-Deco cross struts between the twin legs
      [13, 34, 48, 62].forEach((sy) => {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(8.8, 2.4, 3.2), m.goldenGateRed);
        strut.position.set(tx, sy, 0); gg.add(strut);
      });
    });

    // Sweeping Main Catenary Suspension Cables across center span & side spans!
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-46, 65, 0),
      new THREE.Vector3(0, 14, 0),
      new THREE.Vector3(46, 65, 0)
    );
    const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.72, 8, false), m.goldenGateRed);
    gg.add(cable);
    [-1, 1].forEach((s) => {
      const sideCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(s * 46, 65, 0),
        new THREE.Vector3(s * 82, 34, 0),
        new THREE.Vector3(s * 112, 22, 0)
      );
      gg.add(new THREE.Mesh(new THREE.TubeGeometry(sideCurve, 12, 0.65, 6, false), m.goldenGateRed));
    });
    // Vertical suspender cables hanging from catenary down to deck
    for (let sx = -38; sx <= 38; sx += 9.5) {
      const t = (sx + 46) / 92;
      const topY = curve.getPoint(t).y;
      const h = Math.max(2, topY - 22);
      const susp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, h, 4), m.goldenGateRed);
      susp.position.set(sx, 22 + h * 0.5, 0); gg.add(susp);
    }
    // Brick Fort Point on left shore + golden-brown Marin Headlands cliffs on right!
    const fort = new THREE.Mesh(new THREE.BoxGeometry(24, 9, 14), m.brick);
    fort.position.set(-76, 4.2, 16); gg.add(fort);
    const headlandR = new THREE.Mesh(new THREE.ConeGeometry(44, 38, 7), m.egyptSand);
    headlandR.position.set(82, 17, -26); headlandR.scale.set(1.4, 1, 0.9); gg.add(headlandR);
    const headlandL = new THREE.Mesh(new THREE.ConeGeometry(38, 32, 7), m.karstRock);
    headlandL.position.set(-86, 14, -28); headlandL.scale.set(1.3, 1, 0.9); gg.add(headlandL);
    parent.add(gg);
    return { isChaseBackdrop: true };
  }

  // ------------------------------------------------------------------
  // CÂU 12: THUNG LŨNG YOSEMITE · CALIFORNIA (El Capitan + Half Dome + Bridalveil Fall + Pine Valley!)
  // ------------------------------------------------------------------
  if (id === "us_yosemite") {
    addGroundDeck(parent, m.plazaFloor, 200, 160, 24);
    // Lush dark-pine Yosemite glacier valley floor stretching beyond the overlook
    const valley = new THREE.Mesh(new THREE.PlaneGeometry(240, 120), m.foliageDeep);
    valley.rotation.x = -Math.PI / 2; valley.position.set(0, -0.04, -56); parent.add(valley);
    // EL CAPITAN — Monumental sheer pale-granite vertical prow on the LEFT (exact cue from us_yosemite.jpg!)
    const elCap = new THREE.Mesh(new THREE.BoxGeometry(36, 44, 28), m.graniteLight);
    elCap.position.set(-34, 20, -48); elCap.rotation.y = 0.28; parent.add(elCap);
    const elSlope = new THREE.Mesh(new THREE.ConeGeometry(28, 32, 6), m.foliageDeep);
    elSlope.position.set(-46, 12, -32); parent.add(elSlope);
    // CATHEDRAL ROCKS + BRIDALVEIL FALL white waterfall on the RIGHT!
    const cath = new THREE.Mesh(new THREE.BoxGeometry(34, 38, 26), m.graniteLight);
    cath.position.set(36, 17, -50); cath.rotation.y = -0.25; parent.add(cath);
    const fall = new THREE.Mesh(new THREE.BoxGeometry(2.6, 22, 0.6), m.waterfallFoam);
    fall.position.set(22, 10.5, -39); parent.add(fall);
    // HALF DOME — Iconic half-sheared granite dome rising dead-center in the distant valley gap!
    const halfDome = new THREE.Mesh(new THREE.SphereGeometry(14, 14, 12, 0, Math.PI, 0, Math.PI * 0.65), m.graniteLight);
    halfDome.scale.set(1.15, 1.85, 0.9);
    halfDome.position.set(1.5, 14, -92); halfDome.rotation.y = -0.5; parent.add(halfDome);
    // Pine forest lining left & right flanks cleanly outside the sniper sightline!
    [-17, -14, -22, 15, 18, 23].forEach((px, i) => {
      const pz = -12 - (i % 3) * 6;
      addSimplePine(parent, px, pz, 8.2 + (i % 2) * 2.0);
      if (Math.abs(px) < 16 && pz > -14) addObs(px, pz, 1.0);
    });
    return { playableBounds: { minX: -11.0, maxX: 11.0, minZ: -5.4, maxZ: 6.5 } };
  }

  // ------------------------------------------------------------------
  // CÂU 13: TƯỢNG NỮ THẦN TỰ DO · NEW YORK (Sculpted 3D Verdigris Statue of Liberty + Granite Pedestal!)
  // ------------------------------------------------------------------
  if (id === "us_liberty") {
    addWaterfrontDeck(parent, m.plazaFloor, m.waterBlue, -7.2);
    // Liberty Island Stone Star-Fort Base & Tiered Beaux-Arts Granite Pedestal at z = -34m!
    const lib = new THREE.Group();
    lib.position.set(0, -0.4, -36);
    const starFort = new THREE.Mesh(new THREE.CylinderGeometry(12.5, 14.5, 3.6, 10), m.stoneBlock);
    starFort.position.y = 1.8; lib.add(starFort);
    const ped1 = new THREE.Mesh(new THREE.BoxGeometry(10.6, 8.5, 10.6), m.graniteLight);
    ped1.position.y = 7.8; lib.add(ped1);
    const pedCornice = new THREE.Mesh(new THREE.BoxGeometry(11.8, 1.2, 11.8), m.stoneBlock);
    pedCornice.position.y = 12.4; lib.add(pedCornice);
    const pedTop = new THREE.Mesh(new THREE.BoxGeometry(8.4, 2.8, 8.4), m.graniteLight);
    pedTop.position.y = 14.2; lib.add(pedTop);

    // SCULPTED 3D VERDIGRIS COPPER STATUE OF LIBERTY (flowing gown, 7-ray crown, tablet & raised golden torch!)
    const stat = new THREE.Group();
    stat.position.y = 15.6;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.1, 6.2), m.copperVerdigris);
    plinth.position.y = 0.55; stat.add(plinth);
    const gown = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 3.2, 13.5, 14), m.copperVerdigris);
    gown.position.y = 7.8; stat.add(gown);
    const sash = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.75, 5.5, 12), m.copperVerdigris);
    sash.position.set(-0.2, 10.5, 0.3); sash.rotation.z = 0.16; stat.add(sash);
    // Head + iconic 7-ray spiked Liberty Crown!
    const head = new THREE.Mesh(new THREE.SphereGeometry(1.35, 14, 12), m.copperVerdigris);
    head.scale.set(0.92, 1.15, 0.96); head.position.set(0, 15.8, 0.1); stat.add(head);
    const diadem = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.18, 8, 16), m.copperVerdigris);
    diadem.rotation.x = Math.PI / 2 - 0.15; diadem.position.set(0, 16.5, 0.15); stat.add(diadem);
    for (let r = -3; r <= 3; r++) {
      const ang = r * 0.34;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.18, 2.25, 5), m.copperVerdigris);
      spike.position.set(Math.sin(ang) * 2.05, 16.8 + Math.cos(ang) * 1.45, 0.2);
      spike.rotation.z = -ang; stat.add(spike);
    }
    // Left arm clutching the Independence Tablet!
    const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 3.6, 6, 8), m.copperVerdigris);
    leftArm.position.set(2.35, 12.2, 0.65); leftArm.rotation.z = 0.38; stat.add(leftArm);
    const tablet = new THREE.Mesh(new THREE.BoxGeometry(1.65, 2.6, 0.45), m.copperVerdigris);
    tablet.position.set(2.85, 11.8, 1.15); tablet.rotation.z = -0.32; tablet.rotation.y = 0.25; stat.add(tablet);
    // Raised Right Arm holding the GLEAMING GOLDEN TORCH high into the New York sky!
    const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.54, 6.2, 6, 8), m.copperVerdigris);
    rightArm.position.set(-2.25, 17.5, 0.2); rightArm.rotation.z = 0.08; stat.add(rightArm);
    const torchCup = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.45, 1.4, 10), m.copperVerdigris);
    torchCup.position.set(-2.5, 21.6, 0.2); stat.add(torchCup);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.0, 10), m.goldBright);
    flame.position.set(-2.5, 23.2, 0.2); stat.add(flame);

    lib.add(stat);
    parent.add(lib);
    // Distant Manhattan skyline towers far across Upper New York Bay!
    [-54, -40, -28, 32, 46, 60].forEach((tx, i) => {
      const h = 16 + (i % 3) * 12;
      const b = new THREE.Mesh(new THREE.BoxGeometry(7.5, h, 7.5), m.glassTower);
      b.position.set(tx, h * 0.5 - 0.5, -88); parent.add(b);
    });
    return { playableBounds: { minX: -11.0, maxX: 11.0, minZ: -5.4, maxZ: 6.5 } };
  }

  // ------------------------------------------------------------------
  // CÂU 14 (NIGHT IR): ĐÊM QUẢNG TRƯỜNG THỜI ĐẠI · NEW YORK (One Times Square Skyscraper Canyon!)
  // ------------------------------------------------------------------
  if (id === "us_times_sq") {
    addGroundDeck(parent, m.graniteDark, 180, 140, 20);
    // Iconic narrow wedge-shaped One Times Square tower dead-center at z = -42m!
    const oneTS = new THREE.Mesh(new THREE.BoxGeometry(10.5, 42, 12), m.glassTower);
    oneTS.position.set(0, 21, -44); parent.add(oneTS);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.45, 12, 6), m.steelDark);
    spire.position.set(0, 48, -44); parent.add(spire);
    // Flanking Broadway & 7th Ave skyscraper canyon walls
    [[-24, -26, 14, 38], [-20, -44, 12, 48], [24, -26, 14, 40], [20, -44, 12, 46], [-32, -10, 14, 32], [32, -10, 14, 34]].forEach(([bx, bz, bw, bh]) => {
      const tw = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 14), m.glassTower);
      tw.position.set(bx, bh * 0.5, bz); parent.add(tw);
    });
    // Subtle dark-dimmed billboard frames on the skyscrapers (faint colored outlines in pitch-black Night IR!)
    [[0, 14, -37.8, 7.5, 4.5, m.neonCyan], [0, 21, -37.8, 7.5, 4.2, m.neonPink], [-16.8, 12, -26, 0.3, 6, m.neonGold], [16.8, 12, -26, 0.3, 6, m.neonCyan]].forEach(([x, y, z, w, h, mat]) => {
      const bb = new THREE.Mesh(new THREE.BoxGeometry(w, h, w < 1 ? 8.5 : 0.3), mat);
      bb.position.set(x, y, z); parent.add(bb);
    });
    // Dim braziers / street barrel fires providing faint night glimmer until IR is activated!
    addNightFireBrazier(parent, anim, -5.5, -5.2); addObs(-5.5, -5.2, 0.6);
    addNightFireBrazier(parent, anim,  5.5, -5.2); addObs( 5.5, -5.2, 0.6);
    return { playableBounds: { minX: -11.0, maxX: 11.0, minZ: -5.0, maxZ: 6.5 } };
  }

  // ------------------------------------------------------------------
  // CÂU 15: HẺM NÚI GRAND CANYON · ARIZONA (Stratified red mesas + deep Colorado River gorge!)
  // ------------------------------------------------------------------
  if (id === "us_grandcanyon") {
    addGroundDeck(parent, m.egyptSand, 220, 160, 32);
    // Low sandstone rim terrace edge separating overlook from the sweeping chasm
    const rim = new THREE.Mesh(new THREE.BoxGeometry(120, 0.9, 1.2), m.sandStrata);
    rim.position.set(0, 0.35, -7.2); parent.add(rim);
    // Multi-layered stratified red-ochre Grand Canyon Mesas & Buttes descending to the Colorado River!
    const mesas = [
      [-42, -32, 30, 18, 22], [44, -30, 32, 20, 22],
      [-26, -54, 28, 22, 20], [28, -56, 30, 24, 22],
      [  0, -76, 36, 26, 24], [-46, -78, 38, 28, 24], [48, -80, 38, 28, 24]
    ];
    mesas.forEach(([mx, mz, mw, mh, md]) => {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(mw * 0.45, mw * 0.68, mh, 7), m.sandStrata);
      base.position.set(mx, mh * 0.35 - 4.0, mz); parent.add(base);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(mw * 0.38, mw * 0.44, mh * 0.25, 7), m.brick);
      cap.position.set(mx, mh * 0.85 - 4.0, mz); parent.add(cap);
    });
    // Turquoise Colorado River ribbon gleaming far down inside the gorge!
    const river = new THREE.Mesh(new THREE.PlaneGeometry(14, 75), m.waterEmerald);
    river.rotation.x = -Math.PI / 2; river.rotation.z = 0.28;
    river.position.set(2, -3.6, -42); parent.add(river);
    return { playableBounds: { minX: -11.0, maxX: 11.0, minZ: -5.4, maxZ: 6.5 } };
  }

  // ------------------------------------------------------------------
  // CÂU 16 (CAR CHASE BACKDROP): ĐỒI HOLLYWOOD · LOS ANGELES (Mount Lee + Giant White "HOLLYWOOD"!)
  // Placed strictly BEHIND the 165m highway end (z <= -198m) so approaching cars are 100% UNOCCLUDED!
  // ------------------------------------------------------------------
  if (id === "us_hollywood") {
    // Rolling chaparral-green Mount Lee hillside sweeping cleanly behind the distant highway horizon!
    const hill = new THREE.Mesh(new THREE.ConeGeometry(92, 54, 9), m.foliageDeep);
    hill.scale.set(1.75, 1.0, 0.28); // Front toe ends at z = -226 + 25.7 = -200m (48m BEHIND cars!)
    hill.position.set(0, 22, -226); parent.add(hill);
    const hillL = new THREE.Mesh(new THREE.ConeGeometry(62, 40, 8), m.foliageMid);
    hillL.scale.set(1.2, 1.0, 0.35);
    hillL.position.set(-84, 16, -210); parent.add(hillL);
    const hillR = new THREE.Mesh(new THREE.ConeGeometry(68, 44, 8), m.foliageMid);
    hillR.scale.set(1.2, 1.0, 0.35);
    hillR.position.set(86, 18, -212); parent.add(hillR);

    // ICONIC GIANT WHITE 3D "H O L L Y W O O D" LETTERS perched right along the crest of Mount Lee!
    const letters = "HOLLYWOOD".split("");
    const signGrp = new THREE.Group();
    signGrp.position.set(0, 34, -198);
    letters.forEach((ch, idx) => {
      const lx = (idx - 4) * 8.4;
      const ly = Math.sin((idx / 8) * Math.PI) * 4.5 + (idx - 4) * 0.4;
      const lm = createBillboardLetterMesh(ch, m.whitePaint, 7.6, 10.8);
      lm.position.set(lx, ly, 0); signGrp.add(lm);
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.55, 8.5, 0.55), m.steelDark);
      strut.position.set(lx, ly - 6.0, -0.5); signGrp.add(strut);
    });
    parent.add(signGrp);
    // Flanking LA boulevard palms far off the highway shoulder (zero road occlusion!)
    [-22, 22].forEach((px) => {
      [-35, -75, -115].forEach((pz) => addSimplePalm(parent, px, pz, 9.5, px < 0 ? 0.08 : -0.08));
    });
    return { isChaseBackdrop: true };
  }

  // ------------------------------------------------------------------
  // CÂU 17: ĐÀI TƯỞNG NIỆM WASHINGTON · D.C. (555ft Marble Obelisk + 24 Flagpoles + Reflecting Pool!)
  // ------------------------------------------------------------------
  if (id === "us_washington") {
    addGroundDeck(parent, m.plazaFloor, 200, 160, 26);
    // Long grassy National Mall mound + Mirror Reflecting Pool leading straight to the Obelisk!
    const lawn = new THREE.Mesh(new THREE.BoxGeometry(200, 1.4, 95), m.foliageBright);
    lawn.position.set(0, -0.72, -52); parent.add(lawn);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(14, 24), m.waterPoolMirror);
    pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.02, -19); parent.add(pool);
    // Monumental 555ft White Marble Washington Monument Obelisk (exact cue from us_washington.jpg!)
    const ob = new THREE.Group();
    ob.position.set(0, 0, -44);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.9, 44, 4), m.marbleWhite);
    shaft.rotation.y = Math.PI / 4; shaft.position.y = 22; ob.add(shaft);
    const pyramidion = new THREE.Mesh(new THREE.ConeGeometry(2.4, 4.8, 4), m.marbleWhite);
    pyramidion.rotation.y = Math.PI / 4; pyramidion.position.y = 46.4; ob.add(pyramidion);
    // Ring of 20 circular US Flagpoles surrounding the obelisk base!
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const fx = Math.cos(a) * 14.5, fz = Math.sin(a) * 14.5;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 6.2, 5), m.whitePaint);
      pole.position.set(fx, 3.1, fz); ob.add(pole);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.65, 0.08), i % 2 === 0 ? m.redLacquer : m.waterBlue);
      flag.position.set(fx + 0.55, 5.7, fz); ob.add(flag);
    }
    parent.add(ob);
    addSimpleTree(parent, -17, -14, 7.2); addSimpleTree(parent, 17, -14, 7.2);
    return { playableBounds: { minX: -11.0, maxX: 11.0, minZ: -5.4, maxZ: 6.5 } };
  }

  // ------------------------------------------------------------------
  // CÂU 18: NÚI TỔNG THỐNG RUSHMORE · SOUTH DAKOTA (Sheer Granite Cliff + 4 Carved Presidential Heads!)
  // ------------------------------------------------------------------
  if (id === "us_rushmore") {
    addGroundDeck(parent, m.plazaFloor, 200, 160, 26);
    const cliff = new THREE.Group();
    cliff.position.set(0, 0, -48);
    // Broad pale-granite Black Hills mountain wall + talus scree slope below
    const rockWall = new THREE.Mesh(new THREE.BoxGeometry(74, 34, 22), m.graniteLight);
    rockWall.position.set(0, 16, -6); cliff.add(rockWall);
    const talus = new THREE.Mesh(new THREE.ConeGeometry(46, 15, 7), m.stoneBlock);
    talus.scale.set(1.5, 1, 0.7); talus.position.set(0, 6.5, 6); cliff.add(talus);
    // 4 Monumental Sculpted Granite Presidential Busts (Washington, Jefferson, Roosevelt, Lincoln!)
    const heads = [
      { x: -14.5, y: 24.5, z: 5.5, ry:  0.15, hasBeard: false, hasStache: false },
      { x:  -5.2, y: 22.8, z: 5.8, ry:  0.08, hasBeard: false, hasStache: false },
      { x:   3.8, y: 20.6, z: 4.8, ry: -0.06, hasBeard: false, hasStache: true  },
      { x:  13.2, y: 21.6, z: 5.8, ry: -0.18, hasBeard: true,  hasStache: false }
    ];
    heads.forEach((h) => {
      const bust = new THREE.Group();
      bust.position.set(h.x, h.y, h.z);
      bust.rotation.y = h.ry;
      // Sculpted granite head, brow ridge, prominent nose & hair/jaw silhouette
      const cranium = new THREE.Mesh(new THREE.SphereGeometry(3.6, 12, 10), m.graniteLight);
      cranium.scale.set(0.88, 1.24, 0.92); bust.add(cranium);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.1, 2.2), m.graniteLight);
      brow.position.set(0, 0.9, 2.4); bust.add(brow);
      const nose = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 1.8), m.graniteLight);
      nose.position.set(0, -0.2, 3.2); bust.add(nose);
      // Recessed carved eyes throwing dramatic sunlight shadow!
      [-1.15, 1.15].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.48, 8, 6), m.graniteDark);
        eye.position.set(ex, 0.45, 2.95); bust.add(eye);
      });
      if (h.hasStache) {
        const st = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.72, 1.0), m.graniteLight);
        st.position.set(0, -1.55, 3.25); bust.add(st);
      }
      if (h.hasBeard) {
        const bd = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.1, 2.2), m.graniteLight);
        bd.position.set(0, -3.1, 2.1); bust.add(bd);
      }
      const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 5.2, 4.6, 8), m.graniteLight);
      shoulder.position.set(0, -5.2, -0.5); bust.add(shoulder);
      cliff.add(bust);
    });
    parent.add(cliff);
    // Pine trees dotting the lower Black Hills scree slopes cleanly outside sniper lanes
    [-16, -9, 10, 17, -22, 22].forEach((px, i) => addSimplePine(parent, px, -24 - (i % 2) * 8, 6.8));
    return { playableBounds: { minX: -11.0, maxX: 11.0, minZ: -5.4, maxZ: 6.5 } };
  }

  // ------------------------------------------------------------------
  // CÂU 19: ĐẬP HOOVER · NEVADA / ARIZONA (Curved Concrete Arch Dam + 4 Art-Deco Intake Towers + Lake Mead!)
  // ------------------------------------------------------------------
  if (id === "us_hoover") {
    addGroundDeck(parent, m.concrete, 180, 140, 26);
    const dam = new THREE.Group();
    dam.position.set(0, 0, -40);
    // Iconic curved sweeping cream-concrete Hoover Arch-Gravity Dam wall!
    const archWall = new THREE.Mesh(
      new THREE.CylinderGeometry(32, 24, 28, 24, 1, true, Math.PI * 0.72, Math.PI * 0.56),
      m.creamWall
    );
    archWall.position.set(0, 10, -24);
    archWall.material = m.creamWall.clone(); archWall.material.side = THREE.DoubleSide;
    dam.add(archWall);
    // 4 Cylindrical Art-Deco Concrete Intake Towers rising above the curved dam crest!
    [-14, -8.5, 8.5, 14].forEach((tx, i) => {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.75, 12, 10), m.creamWall);
      tower.position.set(tx, 25.5, -5.5 + (i === 0 || i === 3 ? 2.5 : 0)); dam.add(tower);
    });
    // Deep blue Lake Mead reservoir peeking behind the dam crest
    const lake = new THREE.Mesh(new THREE.PlaneGeometry(120, 60), m.waterDark);
    lake.rotation.x = -Math.PI / 2; lake.position.set(0, 21.8, -32); dam.add(lake);
    // Steep volcanic reddish-brown Black Canyon walls gripping both sides of Hoover Dam!
    [-36, 36].forEach((cx) => {
      const canyon = new THREE.Mesh(new THREE.ConeGeometry(28, 44, 7), m.sandStrata);
      canyon.scale.set(1.2, 1, 1.4); canyon.position.set(cx, 19, -8); dam.add(canyon);
    });
    parent.add(dam);
    return { playableBounds: { minX: -11.0, maxX: 11.0, minZ: -5.4, maxZ: 6.5 } };
  }

  // ------------------------------------------------------------------
  // CÂU 20: CẦU BROOKLYN · NEW YORK (Twin Gothic Granite Towers + Stay Cables + One WTC Skyline!)
  // ------------------------------------------------------------------
  if (id === "us_brooklyn") {
    addWaterfrontDeck(parent, m.plazaFloor, m.waterBlue, -7.2);
    const bk = new THREE.Group();
    bk.position.set(0, 0, -34);
    // Long steel-and-stone bridge deck spanning across East River
    const deck = new THREE.Mesh(new THREE.BoxGeometry(110, 2.2, 7.2), m.stoneBlock);
    deck.position.set(0, 11.5, 0); bk.add(deck);

    // TWIN MASSIVE NEO-GOTHIC GRANITE BRIDGE TOWERS with paired pointed Gothic archways (us_brooklyn.jpg!)
    [-22, 24].forEach((tx) => {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(10.5, 29, 7.6), m.graniteLight);
      tower.position.set(tx, 14.5, 0); bk.add(tower);
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(11.4, 1.4, 8.2), m.stoneBlock);
      cornice.position.set(tx, 29.2, 0); bk.add(cornice);
      // Paired dark Gothic arch portals cutting cleanly through each stone tower!
      [-2.4, 2.4].forEach((ax) => {
        const arch = new THREE.Mesh(new THREE.BoxGeometry(2.6, 11.5, 7.9), m.darkVoid);
        arch.position.set(tx + ax, 18.8, 0); bk.add(arch);
      });
    });
    // Iconic diagonal web of radiating suspension cables from both Gothic towers!
    [-22, 24].forEach((tx) => {
      for (let k = -4; k <= 4; k++) {
        if (k === 0) continue;
        const p1 = new THREE.Vector3(tx, 27.5, 3.2);
        const p2 = new THREE.Vector3(tx + k * 5.2, 12.2, 3.2);
        const stay = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(p1, p2), 2, 0.12, 4, false), m.steelDark);
        bk.add(stay);
      }
    });
    // Lower Manhattan Skyline behind Brooklyn Bridge featuring ONE WORLD TRADE CENTER glass spire!
    const wtc = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 4.4, 48, 4), m.glassTower);
    wtc.rotation.y = Math.PI / 4; wtc.position.set(32, 24, -46); bk.add(wtc);
    const wtcSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.32, 13, 6), m.whitePaint);
    wtcSpire.position.set(32, 54, -46); bk.add(wtcSpire);
    [[-34, 24], [-14, 28], [-2, 32], [12, 26], [46, 30]].forEach(([sx, sh]) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(8.5, sh, 8.5), m.glassTower);
      b.position.set(sx, sh * 0.5, -52); bk.add(b);
    });
    parent.add(bk);
    return { playableBounds: { minX: -11.0, maxX: 11.0, minZ: -5.4, maxZ: 6.5 } };
  }

  return null;
}

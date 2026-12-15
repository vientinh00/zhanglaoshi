import * as THREE from "three";

// ============================================================
// ENVIRONMENT ART REBUILD — CÂU 01: CHÙA CẦU HỘI AN (TRUE 3D, ZERO PHOTO PLANE!)
// Built strictly from separate 3D architectural, geological, botanical & prop objects
// matched to assets/landmarks/vn_hoian.jpg in Semi-Realistic PBR WebGL style.
// ============================================================

const texCache = new Map();

function cachedCanvasTex(key, w, h, drawFn, repeatX = 1, repeatY = 1, isColor = true) {
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  texCache.set(key, tex);
  return tex;
}

// Deterministic pseudo-random helper so weathering & stone joints stay consistent
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createHoiAnMaterials() {
  // 1. Authentic Hội An Golden-Ochre Lime Plaster (warm aged yellow albedo + damp streaks + plaster bump)
  const ochreMap = cachedCanvasTex("ha_ochre_col", 512, 512, (ctx, w, h) => {
    const rnd = mulberry32(101);
    ctx.fillStyle = "#d9a94b";
    ctx.fillRect(0, 0, w, h);
    // Subtle plaster mottling
    for (let i = 0; i < 420; i++) {
      const x = rnd() * w, y = rnd() * h, r = 14 + rnd() * 52;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      const dark = rnd() > 0.45;
      g.addColorStop(0, dark ? "rgba(138, 96, 36, 0.13)" : "rgba(244, 212, 128, 0.14)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // Fine vertical tropical rainwater streaks near top & damp mildew at bottom
    const bot = ctx.createLinearGradient(0, h * 0.72, 0, h);
    bot.addColorStop(0, "rgba(74, 62, 42, 0)");
    bot.addColorStop(1, "rgba(62, 52, 36, 0.34)");
    ctx.fillStyle = bot; ctx.fillRect(0, h * 0.72, w, h * 0.28);
    for (let i = 0; i < 90; i++) {
      const x = rnd() * w, y = rnd() * h * 0.35;
      ctx.fillStyle = `rgba(98, 72, 34, ${0.04 + rnd() * 0.08})`;
      ctx.fillRect(x, y, 2 + rnd() * 5, 45 + rnd() * 140);
    }
  }, 1, 1, true);

  const plasterBump = cachedCanvasTex("ha_plaster_bump", 256, 256, (ctx, w, h) => {
    const rnd = mulberry32(102);
    ctx.fillStyle = "#808080"; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) {
      const v = 104 + Math.floor(rnd() * 48);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 6, 2 + rnd() * 6);
    }
  }, 2, 2, false);

  // 2. Chùa Cầu Terracotta-Red Approach Wall Plaster ("tường đỏ son")
  const redWallMap = cachedCanvasTex("ha_red_col", 512, 512, (ctx, w, h) => {
    const rnd = mulberry32(202);
    ctx.fillStyle = "#a9433d"; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 320; i++) {
      const x = rnd() * w, y = rnd() * h, r = 16 + rnd() * 55;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, rnd() > 0.5 ? "rgba(72, 24, 22, 0.14)" : "rgba(218, 108, 92, 0.12)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    const bot = ctx.createLinearGradient(0, h * 0.78, 0, h);
    bot.addColorStop(0, "rgba(42, 26, 22, 0)");
    bot.addColorStop(1, "rgba(46, 30, 24, 0.36)");
    ctx.fillStyle = bot; ctx.fillRect(0, h * 0.78, w, h * 0.22);
  }, 1, 1, true);

  // 3. Authentic Ngói Âm Dương (Alternating Orange-Terracotta Concave Tiles & White Mortar Ribbed Ridges!)
  const yinYangCol = cachedCanvasTex("ha_yinyang_col", 512, 512, (ctx, w, h) => {
    const rnd = mulberry32(303);
    ctx.fillStyle = "#ba5b38"; ctx.fillRect(0, 0, w, h);
    const cols = 16;
    const cw = w / cols;
    for (let c = 0; c < cols; c++) {
      const x0 = c * cw;
      // Terracotta trough
      const grd = ctx.createLinearGradient(x0, 0, x0 + cw, 0);
      grd.addColorStop(0.0, "#7a3621");
      grd.addColorStop(0.24, "#c9663c");
      grd.addColorStop(0.50, "#d87749");
      grd.addColorStop(0.76, "#b45331");
      grd.addColorStop(1.0, "#6d2e1b");
      ctx.fillStyle = grd;
      ctx.fillRect(x0, 0, cw, h);
      // Alternating raised white-lime plastered barrel ridge (the signature Chùa Cầu roof stripes!)
      if (c % 2 === 0) {
        const rg = ctx.createLinearGradient(x0 + cw * 0.76, 0, x0 + cw * 1.12, 0);
        rg.addColorStop(0, "rgba(210,198,184,0.0)");
        rg.addColorStop(0.35, "#e6dfd4");
        rg.addColorStop(0.65, "#f0ebe1");
        rg.addColorStop(1, "rgba(180,168,154,0.0)");
        ctx.fillStyle = rg;
        ctx.fillRect(x0 + cw * 0.72, 0, cw * 0.44, h);
      }
      // Horizontal overlapping tile lip lines
      for (let ry = 0; ry < h; ry += 28) {
        ctx.fillStyle = `rgba(48, 22, 12, ${0.26 + rnd() * 0.14})`;
        ctx.fillRect(x0, ry, cw, 3);
        ctx.fillStyle = "rgba(255, 222, 185, 0.16)";
        ctx.fillRect(x0, ry + 3, cw, 2);
      }
    }
  }, 4, 2, true);

  const yinYangBump = cachedCanvasTex("ha_yinyang_bump", 256, 256, (ctx, w, h) => {
    const cols = 16, cw = w / cols;
    for (let c = 0; c < cols; c++) {
      const g = ctx.createLinearGradient(c * cw, 0, (c + 1) * cw, 0);
      g.addColorStop(0, "#202020"); g.addColorStop(0.5, "#f0f0f0"); g.addColorStop(1, "#202020");
      ctx.fillStyle = g; ctx.fillRect(c * cw, 0, cw, h);
    }
    for (let ry = 0; ry < h; ry += 14) {
      ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillRect(0, ry, w, 2);
    }
  }, 4, 2, false);

  // 4. Aged Dark Weathered Hội An House Clay Tile Roof
  const darkRoofCol = cachedCanvasTex("ha_darkroof_col", 512, 512, (ctx, w, h) => {
    const rnd = mulberry32(404);
    ctx.fillStyle = "#3f3a36"; ctx.fillRect(0, 0, w, h);
    const cols = 18, cw = w / cols;
    for (let c = 0; c < cols; c++) {
      const shade = 52 + Math.floor(rnd() * 24);
      ctx.fillStyle = `rgb(${shade + 8},${shade + 2},${shade - 2})`;
      ctx.fillRect(c * cw, 0, cw - 2, h);
      for (let ry = 0; ry < h; ry += 22) {
        ctx.fillStyle = "rgba(18, 15, 13, 0.42)";
        ctx.fillRect(c * cw, ry, cw, 3);
      }
    }
    // Subtle moss & terracotta repair spots like the left gable house in vn_hoian.jpg!
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = rnd() > 0.72 ? "rgba(138, 62, 42, 0.22)" : "rgba(68, 76, 54, 0.18)";
      ctx.fillRect(rnd() * w, rnd() * h, 14 + rnd() * 28, 10 + rnd() * 22);
    }
  }, 3, 2, true);

  // 5. Irregular Polygonal Grey Stone Masonry Quay Wall ("kè đá chẻ ghép mạch vữa")
  const quayStoneCol = cachedCanvasTex("ha_quay_col_v2", 512, 512, (ctx, w, h) => {
    const rnd = mulberry32(505);
    ctx.fillStyle = "#3c3d3a"; ctx.fillRect(0, 0, w, h); // Dark mortar joints
    const rows = 8;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = -18 + (r % 2) * 26;
      while (x < w + 24) {
        const bw = 46 + rnd() * 48;
        const bh = rh - 5;
        const base = 98 + Math.floor(rnd() * 46);
        const warm = Math.floor((rnd() - 0.45) * 14);
        const moss = rnd() > 0.72 ? 12 : 0;
        ctx.fillStyle = `rgb(${base + warm - moss}, ${base + Math.floor(moss * 0.5)}, ${base - warm - 5})`;
        ctx.beginPath();
        ctx.moveTo(x + 4, r * rh + 3 + (rnd() - 0.5) * 4);
        ctx.lineTo(x + bw - 4, r * rh + 3 + (rnd() - 0.5) * 4);
        ctx.lineTo(x + bw - 2 + (rnd() - 0.5) * 4, r * rh + bh);
        ctx.lineTo(x + 2 + (rnd() - 0.5) * 4, r * rh + bh);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(24, 26, 22, 0.62)";
        ctx.lineWidth = 2.6;
        ctx.stroke();
        x += bw;
      }
    }
    const damp = ctx.createLinearGradient(0, h * 0.62, 0, h);
    damp.addColorStop(0, "rgba(32, 36, 26, 0)");
    damp.addColorStop(1, "rgba(24, 28, 20, 0.52)");
    ctx.fillStyle = damp; ctx.fillRect(0, h * 0.62, w, h * 0.38);
  }, 22, 1, true);

  const quayStoneBump = cachedCanvasTex("ha_quay_bump_v2", 512, 512, (ctx, w, h) => {
    const rnd = mulberry32(505);
    ctx.fillStyle = "#161616"; ctx.fillRect(0, 0, w, h);
    const rows = 8, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = -18 + (r % 2) * 26;
      while (x < w + 24) {
        const bw = 46 + rnd() * 48;
        const v = 165 + Math.floor(rnd() * 68);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x + 4, r * rh + 4, bw - 8, rh - 8);
        x += bw;
      }
    }
  }, 22, 1, false);

  // Dedicated 1:2 aspect-matched granite ashlar texture for Chùa Cầu's 6 stone piers (ZERO horizontal squishing!)
  const pierStoneCol = quayStoneCol.clone();
  pierStoneCol.repeat.set(1, 2);
  pierStoneCol.needsUpdate = true;
  const pierStoneBump = quayStoneBump.clone();
  pierStoneBump.repeat.set(1, 2);
  pierStoneBump.needsUpdate = true;

  // 6. Craggy Canal Riprap Rock Slope Texture ("đá chẻ xếp dốc lởm chởm xuống lòng kênh", 1:1 non-stretched UV repeat!)
  const riprapCol = cachedCanvasTex("ha_riprap_col_v2", 512, 512, (ctx, w, h) => {
    const rnd = mulberry32(606);
    ctx.fillStyle = "#48453d"; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 460; i++) {
      const cx = rnd() * w, cy = rnd() * h;
      const rx = 14 + rnd() * 24, ry = 12 + rnd() * 22;
      const tone = 104 + Math.floor(rnd() * 64);
      const tilt = rnd() * Math.PI;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(tilt);
      ctx.fillStyle = `rgb(${tone + 5}, ${tone + 1}, ${tone - 7})`;
      ctx.beginPath();
      ctx.moveTo(-rx, -ry * 0.4); ctx.lineTo(-rx * 0.3, -ry);
      ctx.lineTo(rx * 0.85, -ry * 0.7); ctx.lineTo(rx, ry * 0.35);
      ctx.lineTo(rx * 0.2, ry); ctx.lineTo(-rx * 0.85, ry * 0.65);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(22, 20, 17, 0.74)"; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.restore();
    }
  }, 2, 26, true);

  const riprapBump = cachedCanvasTex("ha_riprap_bump_v2", 256, 256, (ctx, w, h) => {
    const rnd = mulberry32(606);
    ctx.fillStyle = "#1a1a1a"; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 320; i++) {
      const v = 130 + Math.floor(rnd() * 115);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.beginPath();
      ctx.arc(rnd() * w, rnd() * h, 6 + rnd() * 12, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 2, 26, false);

  // 7. Feathered Pinnate Palm Frond Alpha-Cutout Texture (for the 8 terracotta potted palms!)
  const palmFrondTex = cachedCanvasTex("ha_palm_frond_alpha", 256, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // Central pale-green stem spine
    ctx.strokeStyle = "#4d7d2e";
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(w * 0.5, h * 0.98); ctx.lineTo(w * 0.5, h * 0.06); ctx.stroke();
    // 18 pairs of slender tapering pinnate palm leaflets radiating gracefully!
    for (let i = 0; i < 18; i++) {
      const t = i / 17;
      const y = h * (0.90 - t * 0.82);
      const len = (0.28 + Math.sin(t * Math.PI) * 0.72) * (w * 0.46);
      [-1, 1].forEach((side) => {
        const g = ctx.createLinearGradient(w * 0.5, y, w * 0.5 + side * len, y - 24);
        g.addColorStop(0, "#2f5d1e");
        g.addColorStop(0.55, "#4a8430");
        g.addColorStop(1, "#6ba042");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(w * 0.5, y + 4);
        ctx.quadraticCurveTo(w * 0.5 + side * len * 0.55, y - 16, w * 0.5 + side * len, y - 34);
        ctx.quadraticCurveTo(w * 0.5 + side * len * 0.48, y - 4, w * 0.5, y - 4);
        ctx.closePath();
        ctx.fill();
      });
    }
  }, 1, 1, true);
  palmFrondTex.wrapS = THREE.ClampToEdgeWrapping;
  palmFrondTex.wrapT = THREE.ClampToEdgeWrapping;

  // 8. Rich Textured Broadleaf Tree Foliage (for the big right Hội An shade tree!)
  const foliageCol = cachedCanvasTex("ha_foliage_col", 256, 256, (ctx, w, h) => {
    const rnd = mulberry32(711);
    ctx.fillStyle = "#1d3317"; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 520; i++) {
      const cx = rnd() * w, cy = rnd() * h;
      const r = 4 + rnd() * 10;
      const shade = rnd();
      ctx.fillStyle = shade > 0.68 ? "#487032" : shade > 0.34 ? "#2f5023" : "#1e3817";
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 1.35, r * 0.72, rnd() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 2, 2, true);

  // 7. Pale Warm-Grey Hội An Granite Street Flagstones ("vỉa hè lát đá Hội An")
  const plazaCol = cachedCanvasTex("ha_plaza_col", 512, 512, (ctx, w, h) => {
    const rnd = mulberry32(707);
    ctx.fillStyle = "#8a867e"; ctx.fillRect(0, 0, w, h);
    const cols = 8, rows = 8, cw = w / cols, ch = h / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const v = 180 + Math.floor(rnd() * 24);
        ctx.fillStyle = `rgb(${v + 4}, ${v + 1}, ${v - 5})`;
        ctx.fillRect(c * cw + off + 2, r * ch + 2, cw - 4, ch - 4);
      }
    }
  }, 6, 8, true);

  // 8. Dark Aged Vietnamese Ironwood ("gỗ lim")
  const woodCol = cachedCanvasTex("ha_wood_col", 256, 256, (ctx, w, h) => {
    const rnd = mulberry32(808);
    ctx.fillStyle = "#3a2518"; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      const v = Math.floor(rnd() * 18);
      ctx.fillStyle = `rgba(${28 + v}, ${16 + Math.floor(v * 0.7)}, ${10 + Math.floor(v * 0.4)}, 0.45)`;
      ctx.fillRect(0, y, w, 2);
    }
  }, 1, 2, true);

  return {
    ochreWall: new THREE.MeshStandardMaterial({ map: ochreMap, bumpMap: plasterBump, bumpScale: 0.04, roughness: 0.89, metalness: 0.0 }),
    ochreBright: new THREE.MeshStandardMaterial({ map: ochreMap, color: 0xf4cf76, bumpMap: plasterBump, bumpScale: 0.035, roughness: 0.86 }),
    redWall: new THREE.MeshStandardMaterial({ map: redWallMap, bumpMap: plasterBump, bumpScale: 0.04, roughness: 0.88 }),
    whiteLime: new THREE.MeshStandardMaterial({ color: 0xeee9df, bumpMap: plasterBump, bumpScale: 0.025, roughness: 0.86 }),
    yinYangRoof: new THREE.MeshStandardMaterial({ map: yinYangCol, bumpMap: yinYangBump, bumpScale: 0.08, roughness: 0.78 }),
    darkRoof: new THREE.MeshStandardMaterial({ map: darkRoofCol, bumpMap: yinYangBump, bumpScale: 0.06, roughness: 0.90 }),
    quayStone: new THREE.MeshStandardMaterial({ map: quayStoneCol, bumpMap: quayStoneBump, bumpScale: 0.10, roughness: 0.92 }),
    pierStone: new THREE.MeshStandardMaterial({ map: pierStoneCol, color: 0x9b988e, bumpMap: pierStoneBump, bumpScale: 0.11, roughness: 0.94 }),
    riprapStone: new THREE.MeshStandardMaterial({ map: riprapCol, bumpMap: riprapBump, bumpScale: 0.18, roughness: 0.95 }),
    boulderStone: new THREE.MeshStandardMaterial({ map: pierStoneCol, color: 0x837f76, bumpMap: pierStoneBump, bumpScale: 0.12, roughness: 0.95, flatShading: true }),
    plazaStone: new THREE.MeshStandardMaterial({ map: plazaCol, roughness: 0.85 }),
    copingStone: new THREE.MeshStandardMaterial({ color: 0xb0aba0, bumpMap: plasterBump, bumpScale: 0.04, roughness: 0.88 }),
    darkWood: new THREE.MeshStandardMaterial({ map: woodCol, roughness: 0.78 }),
    whiteShutter: new THREE.MeshStandardMaterial({ color: 0xdbe3e8, roughness: 0.72 }),
    porcelainBlue: new THREE.MeshStandardMaterial({ color: 0x5c75c4, roughness: 0.28, metalness: 0.14 }),
    porcelainWhite: new THREE.MeshStandardMaterial({ color: 0xf3f1ec, roughness: 0.30, metalness: 0.08 }),
    terracottaPot: new THREE.MeshStandardMaterial({ color: 0x7a483a, roughness: 0.84 }),
    soilDark: new THREE.MeshStandardMaterial({ color: 0x2a2118, roughness: 0.98 }),
    palmCane: new THREE.MeshStandardMaterial({ color: 0x3b6928, roughness: 0.72 }),
    palmGreen: new THREE.MeshStandardMaterial({ map: palmFrondTex, alphaTest: 0.38, roughness: 0.64, side: THREE.DoubleSide }),
    treeDarkGreen: new THREE.MeshStandardMaterial({ map: foliageCol, color: 0xc2d8b4, bumpMap: plasterBump, bumpScale: 0.09, roughness: 0.88 }),
    treeMidGreen: new THREE.MeshStandardMaterial({ map: foliageCol, color: 0xdcf0cc, bumpMap: plasterBump, bumpScale: 0.08, roughness: 0.85 }),
    barkMat: new THREE.MeshStandardMaterial({ color: 0x4b3c2d, roughness: 0.94 }),
    redPole: new THREE.MeshStandardMaterial({ color: 0xb82220, roughness: 0.45, metalness: 0.18 }),
    steelGrey: new THREE.MeshStandardMaterial({ color: 0x676f78, roughness: 0.52, metalness: 0.65 }),
    windowDark: new THREE.MeshStandardMaterial({ color: 0x161412, roughness: 0.45, metalness: 0.15 }),
    goldSign: new THREE.MeshStandardMaterial({ color: 0x6e4722, roughness: 0.62 }),
    lanternRed: new THREE.MeshStandardMaterial({ color: 0xd93829, emissive: new THREE.Color(0xff5222), emissiveIntensity: 0.55, roughness: 0.5 }),
    lanternAmber: new THREE.MeshStandardMaterial({ color: 0xf09c2b, emissive: new THREE.Color(0xffa030), emissiveIntensity: 0.50, roughness: 0.5 })
  };
}

// ============================================================
// 1. HERO CENTERPIECE: CHÙA CẦU HỘI AN (TRUE 3D, 5 ARCHES, CURVED 3-SEGMENT ROOF, PORCELAIN DRAGONS)
// ============================================================
function buildChuaCauBridge3D(M) {
  const g = new THREE.Group();
  g.position.set(0, 0, -12.5);

  const canalBedY = -2.35;
  const deckBaseY = 1.05;
  const bridgeDepth = 4.4;

  // --- A) 6 STONE MASONRY PIERS FORMING EXACTLY 5 OPENINGS (CENTER RECTANGULAR + 2+2 SIDE ARCHES!) ---
  // Pier X centers create openings at: [-5.15..-4.05], [-3.45..-2.15], [-1.35..+1.35 (CENTER!)], [+2.15..+3.45], [+4.05..+5.15]
  const pierSpecs = [
    { x: -5.65, w: 0.95 },
    { x: -3.78, w: 0.72 },
    { x: -1.78, w: 0.88 },
    { x:  1.78, w: 0.88 },
    { x:  3.78, w: 0.72 },
    { x:  5.65, w: 0.95 }
  ];
  pierSpecs.forEach((p) => {
    const h = 3.55;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(p.w, h, bridgeDepth), M.pierStone);
    pier.position.set(p.x, canalBedY + h * 0.5, 0);
    pier.castShadow = true; pier.receiveShadow = true;
    g.add(pier);
    // Cut-water triangular stone nosings on front & back of center piers!
    if (Math.abs(p.x) < 4.2) {
      const nose = new THREE.Mesh(new THREE.CylinderGeometry(p.w * 0.42, p.w * 0.48, h * 0.86, 4), M.pierStone);
      nose.rotation.y = Math.PI / 4;
      nose.position.set(p.x, canalBedY + h * 0.43, bridgeDepth * 0.5);
      g.add(nose);
    }
  });

  // Arched spandrel lintels curving gracefully over the 4 flanking side bays (leaving center bay tall & rectangular!)
  [-4.72, -2.78, 2.78, 4.72].forEach((ax) => {
    const spanW = Math.abs(ax) > 3.5 ? 1.15 : 1.38;
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(spanW, 0.48, bridgeDepth * 0.96), M.pierStone);
    archTop.position.set(ax, deckBaseY - 0.12 - (Math.abs(ax) > 3.5 ? 0.16 : 0.04), 0);
    g.add(archTop);
    // Curved corner haunches softening each side bay into a classic stone arch
    [-1, 1].forEach((s) => {
      const haunch = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, bridgeDepth * 0.92), M.pierStone);
      haunch.position.set(ax + s * (spanW * 0.42), deckBaseY - 0.36, 0);
      haunch.rotation.z = s * 0.48;
      g.add(haunch);
    });
  });

  // --- B) ARCHED WHITE-PLASTERED BRIDGE APRON & TIMBER GALLERY DECK (3-SEGMENT ARCHED PROFILE) ---
  // Center segment: x = -2.4..+2.4 at y = 1.48; Left/Right sloped wings: x = ±2.4..±6.2 dropping smoothly to y = 0.88!
  const deckSegments = [
    { x:  0.0, y: 1.46, w: 4.95, tiltZ: 0.0 },
    { x: -4.25, y: 1.18, w: 3.95, tiltZ:  0.145 },
    { x:  4.25, y: 1.18, w: 3.95, tiltZ: -0.145 }
  ];
  deckSegments.forEach((seg) => {
    const grp = new THREE.Group();
    grp.position.set(seg.x, seg.y, 0);
    grp.rotation.z = seg.tiltZ;

    // White plastered arched side fascia ("viền trắng thân cầu") with thin terracotta accent band!
    const apron = new THREE.Mesh(new THREE.BoxGeometry(seg.w, 0.48, bridgeDepth + 0.12), M.whiteLime);
    apron.position.y = -0.22; apron.castShadow = true; apron.receiveShadow = true; grp.add(apron);
    const trimBand = new THREE.Mesh(new THREE.BoxGeometry(seg.w, 0.11, bridgeDepth + 0.18), M.redWall);
    trimBand.position.y = -0.06; grp.add(trimBand);

    // Timber walkway deck floor
    const floor = new THREE.Mesh(new THREE.BoxGeometry(seg.w, 0.14, bridgeDepth - 0.1), M.darkWood);
    floor.position.y = 0.04; floor.receiveShadow = true; grp.add(floor);

    // Open Wooden Balustrade ("lan can con tiện gỗ") on BOTH front (+Z) and rear (-Z) so light shines through!
    [-bridgeDepth * 0.44, bridgeDepth * 0.44].forEach((rz) => {
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(seg.w, 0.09, 0.12), M.darkWood);
      topRail.position.set(0, 0.92, rz); grp.add(topRail);
      const botRail = new THREE.Mesh(new THREE.BoxGeometry(seg.w, 0.08, 0.10), M.darkWood);
      botRail.position.set(0, 0.20, rz); grp.add(botRail);
      const count = Math.floor(seg.w / 0.24);
      for (let i = 0; i <= count; i++) {
        const bx = -seg.w * 0.47 + (i / count) * seg.w * 0.94;
        const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.72, 6), M.darkWood);
        bal.position.set(bx, 0.56, rz); grp.add(bal);
      }
    });

    // Dark Ironwood Pavilion Columns supporting the roof eaves (open corridor view!)
    const colCount = seg.tiltZ === 0 ? 4 : 3;
    for (let i = 0; i < colCount; i++) {
      const cx = -seg.w * 0.42 + (i / Math.max(1, colCount - 1)) * seg.w * 0.84;
      [-bridgeDepth * 0.43, bridgeDepth * 0.43].forEach((cz) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 2.25, 10), M.darkWood);
        col.position.set(cx, 1.15, cz); col.castShadow = true; grp.add(col);
      });
      // Overhead transverse timber tie-beam & decorative carved wooden eaves valance
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.20, bridgeDepth * 0.92), M.darkWood);
      beam.position.set(cx, 2.15, 0); grp.add(beam);
    }

    // Continuous wooden eaves lintel & warm dark interior ceiling
    [-bridgeDepth * 0.44, bridgeDepth * 0.44].forEach((ez) => {
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(seg.w + 0.08, 0.24, 0.18), M.darkWood);
      lintel.position.set(0, 2.14, ez); grp.add(lintel);
    });
    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(seg.w, 0.12, bridgeDepth * 0.88), M.windowDark);
    ceiling.position.set(0, 2.28, 0); grp.add(ceiling);

    // --- C) SLOPED NGÓI ÂM DƯƠNG ROOF SLOPES (FRONT & BACK) + WHITE PLASTERED RIDGE ---
    const roofPitch = 0.52;
    const slopeDepth = bridgeDepth * 0.68;
    [-1, 1].forEach((side) => {
      const slope = new THREE.Mesh(new THREE.BoxGeometry(seg.w + 0.22, 0.16, slopeDepth), M.yinYangRoof);
      slope.position.set(0, 2.86, side * (bridgeDepth * 0.28));
      slope.rotation.x = side * roofPitch;
      slope.castShadow = true; slope.receiveShadow = true;
      grp.add(slope);

      // White plastered decorative eaves drip edge along bottom of terracotta tiles
      const eaveTrim = new THREE.Mesh(new THREE.BoxGeometry(seg.w + 0.26, 0.12, 0.14), M.whiteLime);
      eaveTrim.position.set(0, 2.18, side * (bridgeDepth * 0.57));
      grp.add(eaveTrim);
    });

    // Stepped White-Plastered Roof Ridge ("bờ nóc vôi trắng" with red recessed band!)
    const ridgeBase = new THREE.Mesh(new THREE.BoxGeometry(seg.w + 0.12, 0.42, 0.42), M.whiteLime);
    ridgeBase.position.set(0, 3.62, 0); ridgeBase.castShadow = true; grp.add(ridgeBase);
    const ridgeRed = new THREE.Mesh(new THREE.BoxGeometry(seg.w - 0.18, 0.18, 0.45), M.redWall);
    ridgeRed.position.set(0, 3.64, 0); grp.add(ridgeRed);

    // Raised white hip ridges ("bờ chảy") dividing roof segments cleanly
    [-seg.w * 0.49, seg.w * 0.49].forEach((hx) => {
      [-1, 1].forEach((side) => {
        const hip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, slopeDepth + 0.12), M.whiteLime);
        hip.position.set(hx, 2.94, side * (bridgeDepth * 0.28));
        hip.rotation.x = side * roofPitch;
        grp.add(hip);
      });
    });

    g.add(grp);
  });

  // --- D) ICONIC CERULEAN-BLUE & WHITE PORCELAIN RIDGE DRAGONS & PHOENIX CRESTS! ---
  const buildPorcelainCrest = (x, y, scale = 1.0, isCenter = false) => {
    const cr = new THREE.Group();
    cr.position.set(x, y, 0);
    // White scalloped plaster pedestal base
    const base = new THREE.Mesh(new THREE.BoxGeometry(isCenter ? 3.8 : 1.8, 0.26, 0.34), M.porcelainWhite);
    cr.add(base);
    // Upturned curved porcelain horn ends ("đao mái")
    [-1, 1].forEach((s) => {
      const horn = new THREE.Mesh(new THREE.TorusGeometry(0.32 * scale, 0.085 * scale, 8, 12, Math.PI * 0.85), M.porcelainBlue);
      horn.position.set(s * (isCenter ? 1.82 : 0.85), 0.24 * scale, 0);
      horn.rotation.z = s < 0 ? 0.55 : Math.PI - 0.55;
      cr.add(horn);
      // Swirling dragon body silhouette
      for (let k = 0; k < (isCenter ? 5 : 3); k++) {
        const seg = new THREE.Mesh(new THREE.SphereGeometry((0.14 - k * 0.012) * scale, 8, 6), k % 2 === 0 ? M.porcelainBlue : M.porcelainWhite);
        seg.scale.set(1.2, 1.45, 0.65);
        seg.position.set(s * (0.35 + k * 0.30) * scale, (0.28 + Math.sin(k * 1.3) * 0.14) * scale, 0);
        cr.add(seg);
      }
    });
    if (isCenter) {
      // Central Flaming Pearl / Lotus Finial ("lưỡng long chầu nguyệt" at exact center peak!)
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.24 * scale, 0.72 * scale, 8), M.porcelainBlue);
      spire.position.set(0, 0.45 * scale, 0); cr.add(spire);
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.16 * scale, 10, 8), M.porcelainWhite);
      pearl.position.set(0, 0.36 * scale, 0.06); cr.add(pearl);
    }
    g.add(cr);
  };

  // Center crown dragon pair + left & right roof shoulder crests (exact silhouette of vn_hoian.jpg!)
  buildPorcelainCrest(0.0, 5.28, 1.24, true);
  buildPorcelainCrest(-4.3, 4.94, 0.96, false);
  buildPorcelainCrest( 4.3, 4.94, 0.96, false);

  // Subtle rear north shrine annex gable (Chùa Bắc Đế attached to north side of Chùa Cầu — visible when stepping sideways/orbiting!)
  const shrineWall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.3, 1.9), M.redWall);
  shrineWall.position.set(0, 2.55, -bridgeDepth * 0.5 - 0.9);
  shrineWall.castShadow = true; g.add(shrineWall);
  const shrineRoof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.4, 4), M.yinYangRoof);
  shrineRoof.rotation.y = Math.PI / 4;
  shrineRoof.position.set(0, 4.35, -bridgeDepth * 0.5 - 0.9);
  g.add(shrineRoof);

  // --- E) FLANKING TERRACOTTA-RED APPROACH WING WALLS ("TƯỜNG ĐẦU CẦU ĐỎ SON") ---
  // Left wing connects bridge into the left bank houses; Right wing sweeps generously onto the right plaza!
  const buildApproachWing = (side) => {
    const wg = new THREE.Group();
    const wLen = side < 0 ? 3.2 : 4.9;
    const wx = side * (6.15 + wLen * 0.5 - 0.25);
    // Main terracotta-red plastered wing wall
    const wall = new THREE.Mesh(new THREE.BoxGeometry(wLen, 3.05, bridgeDepth + 0.15), M.redWall);
    wall.position.set(wx, 1.42, 0); wall.castShadow = true; wall.receiveShadow = true; wg.add(wall);
    // Weathered grey stone foundation plinth down to walkway level
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(wLen + 0.1, 0.42, bridgeDepth + 0.25), M.copingStone);
    plinth.position.set(wx, 0.18, 0); wg.add(plinth);
    // Curved white-plastered scalloped parapet coping on top of the red wall
    const coping = new THREE.Mesh(new THREE.BoxGeometry(wLen + 0.22, 0.28, bridgeDepth + 0.36), M.whiteLime);
    coping.position.set(wx, 3.04, 0); wg.add(coping);
    // Upturned white & blue ceramic scroll finial at outer end of each red wing!
    const outerX = side * (6.15 + wLen - 0.35);
    [-bridgeDepth * 0.46, bridgeDepth * 0.46].forEach((cz) => {
      const scroll = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.11, 8, 12, Math.PI * 1.15), M.porcelainWhite);
      scroll.position.set(outerX - side * 0.22, 3.42, cz);
      scroll.rotation.z = side > 0 ? 0.35 : Math.PI - 0.35;
      wg.add(scroll);
      const blueTip = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), M.porcelainBlue);
      blueTip.position.set(outerX - side * 0.45, 3.68, cz);
      wg.add(blueTip);
    });
    // Small porcelain scroll crest mid-wall on the wider right red wing (just like vn_hoian.jpg!)
    if (side > 0) {
      buildPorcelainCrest(wx + 0.2, 3.35, 0.72, false);
      // Recessed archway entrance leading from right plaza onto the covered bridge!
      const archHole = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.25, 2.4), M.windowDark);
      archHole.position.set(wx + wLen * 0.5, 1.15, 0);
      wg.add(archHole);
    } else {
      const archHole = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.25, 2.4), M.windowDark);
      archHole.position.set(wx - wLen * 0.5, 1.15, 0);
      wg.add(archHole);
    }
    g.add(wg);
  };
  buildApproachWing(-1);
  buildApproachWing(1);

  // Subtle warm interior wooden-lantern glow visible inside the shaded covered corridor
  const bridgeLight = new THREE.PointLight(0xffb562, 2.4, 9.5, 1.8);
  bridgeLight.position.set(0, 2.8, 0);
  g.add(bridgeLight);

  return g;
}

// ============================================================
// 2. SUNKEN V-SHAPED STONE CANAL + CRAGGY 3D RIPRAP SLOPES + MIRROR WATER RIBBON
// ============================================================
function buildStoneCanal3D(M) {
  const g = new THREE.Group();
  const rnd = mulberry32(909);
  const canalLen = 78;
  const canalCenterZ = -11;

  // Dark silt canal bed at y = -2.35
  const bed = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, canalLen),
    new THREE.MeshStandardMaterial({ color: 0x262520, roughness: 0.96 })
  );
  bed.rotation.x = -Math.PI / 2;
  bed.position.set(0, -2.35, canalCenterZ);
  g.add(bed);

  // Left & Right Vertical Masonry Quay Walls ("bờ kè đá thẳng đứng" x = ±4.55, y = -0.85..0.00)
  [-1, 1].forEach((side) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.05, canalLen), M.quayStone);
    wall.position.set(side * 4.55, -0.50, canalCenterZ);
    wall.receiveShadow = true; wall.castShadow = true;
    g.add(wall);

    // Beveled Flat Stone Coping Edge along top of both quay walls ("hàng đá viền mép bờ kênh")
    const coping = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, canalLen), M.copingStone);
    coping.position.set(side * 4.62, 0.02, canalCenterZ);
    coping.receiveShadow = true;
    g.add(coping);

    // Angled Riprap Cobble Slopes descending from quay base (x = ±4.35, y = -0.92) down to water edge (x = ±1.48, y = -2.06)!
    const slopeGeo = new THREE.PlaneGeometry(3.25, canalLen, 8, 36);
    const pos = slopeGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      // Subtle organic rock-bank unevenness
      pos.setZ(i, (rnd() - 0.5) * 0.18);
    }
    slopeGeo.computeVertexNormals();
    const slope = new THREE.Mesh(slopeGeo, M.riprapStone);
    slope.rotation.x = -Math.PI / 2;
    slope.rotation.y = side * -0.37; // Slopes inward toward center water ribbon!
    slope.position.set(side * 2.92, -1.48, canalCenterZ);
    slope.receiveShadow = true;
    g.add(slope);
  });

  // Scatter 110 REAL 3D Craggy Grey Riprap Boulders along both sloping banks using textured stone!
  const rockGeo = new THREE.DodecahedronGeometry(0.32, 0);
  const rockInst = new THREE.InstancedMesh(rockGeo, M.boulderStone, 110);
  rockInst.receiveShadow = true; rockInst.castShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 110; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const t = rnd(); // 0 = near water, 1 = near wall base
    const z = -10.2 + rnd() * 32.0; // Foreground & midground canal banks visible in frame!
    const x = side * (1.42 + t * 2.82);
    const y = -2.02 + t * 1.05 + (rnd() - 0.5) * 0.08;
    dummy.position.set(x, y, z);
    dummy.rotation.set(rnd() * 3.1, rnd() * 3.1, rnd() * 3.1);
    dummy.scale.set(0.68 + rnd() * 1.12, 0.34 + rnd() * 0.42, 0.68 + rnd() * 1.12);
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);
  }
  rockInst.instanceMatrix.needsUpdate = true;
  g.add(rockInst);

  // Glossy Dark Mirror Canal Water Ribbon (vividly reflects blue clouds, dark Chùa Cầu arches & mottled mossy shallow stones!)
  const waterUniforms = {
    uTime: { value: 0 },
    uSkyTop: { value: new THREE.Color(0x3a79c9) },
    uSkyHor: { value: new THREE.Color(0xe6eff6) },
    uBridgeWarm: { value: new THREE.Color(0x6b281c) }
  };
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSkyTop, uSkyHor, uBridgeWarm;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      float hash2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise2(vec2 p){
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x),
                   mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        vec2 p = vWorldPos.xz;
        float r1 = sin(p.x * 4.2 + p.y * 2.1 + uTime * 1.1) * 0.5;
        float r2 = cos(p.x * 3.1 - p.y * 3.4 + uTime * 0.85) * 0.5;
        float fine = noise2(p * 3.8 + vec2(0.0, uTime * 0.25)) - 0.5;
        float ripple = (r1 + r2) * 0.055 + fine * 0.04;
        vec3 N = normalize(vec3(ripple, 1.0, ripple * 0.9));
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = 0.04 + 0.90 * pow(1.0 - max(dot(N, V), 0.0), 2.4);

        // Mirror cloud band + deep dark reflection under Chùa Cầu (exact look of vn_hoian.jpg!)
        float underBridge = exp(-pow((vWorldPos.z + 11.8) * 0.13, 2.0));
        float cloudRefl = smoothstep(0.38, 0.74, noise2(vec2(p.x * 0.45 + ripple * 2.5, p.y * 0.18 + 2.1)));
        vec3 reflCol = mix(uSkyTop * 0.85, uSkyHor, cloudRefl * 0.82);
        reflCol = mix(reflCol, uBridgeWarm * 0.35, underBridge * 0.85);
        // Subtle reflected green courtyard foliage seen through the open central bridge arch!
        float throughArch = smoothstep(-9.0, -15.5, vWorldPos.z) * (1.0 - smoothstep(0.35, 1.35, abs(vWorldPos.x)));
        reflCol = mix(reflCol, vec3(0.18, 0.34, 0.18), throughArch * 0.55);

        // Deep glossy mirror-dark canal depth + mottled mossy pebbles near foreground/shallows
        vec3 darkWater = vec3(0.025, 0.032, 0.036);
        float glint = pow(max(0.0, fine + 0.5), 9.0) * (1.0 - underBridge * 0.7);
        vec3 col = mix(darkWater, reflCol, fresnel * (0.85 - underBridge * 0.56)) + vec3(0.75, 0.82, 0.86) * glint * 0.32;
        // Organic mottled wet silt/pebble rim near cobble banks
        float edgeMask = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
        vec3 wetBank = vec3(0.19, 0.18, 0.15) * (0.75 + 0.5 * noise2(p * 6.5));
        col = mix(wetBank, col, edgeMask);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.4, canalLen), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(0, -1.96, canalCenterZ);
  g.add(waterMesh);

  return { group: g, waterUniforms };
}

// ============================================================
// 3. ROW OF 8 TERRACOTTA POTTED PALMS ALONG LEFT QUAY EDGE ("HÀNG 8 CHẬU CAU CẢNH BÊN TRÁI")
// ============================================================
function buildPottedPalm3D(M, seedIdx) {
  const g = new THREE.Group();
  const rnd = mulberry32(1200 + seedIdx * 37);

  // Flared terracotta planter pot + rolled upper lip + dark potting soil
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.30, 0.48, 14), M.terracottaPot);
  pot.position.y = 0.24; pot.castShadow = true; pot.receiveShadow = true; g.add(pot);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.045, 8, 16), M.terracottaPot);
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.47; g.add(rim);
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.40, 0.04, 12), M.soilDark);
  soil.position.y = 0.45; g.add(soil);

  // 2–3 slender bamboo-palm canes rising organically
  const caneCount = 2 + (seedIdx % 2);
  for (let c = 0; c < caneCount; c++) {
    const ch = 1.45 + rnd() * 0.55;
    const ox = (c - (caneCount - 1) * 0.5) * 0.14;
    const oz = (rnd() - 0.5) * 0.10;
    const leanX = (rnd() - 0.42) * 0.16; // Slight natural lean out toward canal sunlight!
    const cane = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.052, ch, 8), M.palmCane);
    cane.position.set(ox + leanX * 0.4, 0.45 + ch * 0.5, oz);
    cane.rotation.z = -leanX;
    cane.castShadow = true; g.add(cane);

    // 8 arching feathered alpha-cutout pinnate palm fronds radiating organically!
    const crownY = 0.45 + ch;
    const crownX = ox + leanX * 0.85;
    const frondCount = 8;
    for (let f = 0; f < frondCount; f++) {
      const ang = (f / frondCount) * Math.PI * 2 + rnd() * 0.38;
      const fLen = 1.22 + rnd() * 0.42;
      const fg = new THREE.Group();
      fg.position.set(crownX, crownY, oz);
      fg.rotation.y = ang;

      const fGeo = new THREE.PlaneGeometry(0.68, fLen, 2, 5);
      const fp = fGeo.attributes.position;
      for (let vi = 0; vi < fp.count; vi++) {
        const ly = fp.getY(vi) + fLen * 0.5; // 0 at stem base -> fLen at tip
        const u = ly / fLen;
        // Graceful botanical palm arch: rises slightly then droops gently outward!
        const droop = Math.sin(u * Math.PI * 0.82) * 0.36 - u * u * 0.46;
        fp.setZ(vi, droop);
      }
      fGeo.computeVertexNormals();
      const frond = new THREE.Mesh(fGeo, M.palmGreen);
      frond.rotation.x = Math.PI * 0.44 + (rnd() - 0.5) * 0.18;
      frond.position.set(0, 0.08, fLen * 0.46);
      frond.castShadow = true; fg.add(frond);
      g.add(fg);
    }
  }
  return g;
}

// ============================================================
// 4. LEFT BANK 2-STORY GOLDEN-OCHRE HỘI AN HERITAGE HOUSES (WITH CORNER JOG, WHITE & WOOD SHUTTERS, LANTERNS)
// ============================================================
function buildLeftHoiAnHouses3D(M) {
  const g = new THREE.Group();

  // --- BLOCK A: NEAR FOREGROUND GABLE HOUSE (z = +5.6..+15.6, x = -7.8..-14.6) ---
  const near = new THREE.Group();
  near.position.set(-11.2, 0, 10.6);
  // Main 2-story ochre masonry box
  const bodyA = new THREE.Mesh(new THREE.BoxGeometry(6.8, 6.2, 10.0), M.ochreWall);
  bodyA.position.y = 3.1; bodyA.castShadow = true; bodyA.receiveShadow = true; near.add(bodyA);
  // Steep triangular gable roof facing the canal!
  const gableShapeA = new THREE.Shape();
  gableShapeA.moveTo(-5.1, 0); gableShapeA.lineTo(0, 2.55); gableShapeA.lineTo(5.1, 0); gableShapeA.closePath();
  const gableWallA = new THREE.Mesh(
    new THREE.ExtrudeGeometry(gableShapeA, { depth: 6.72, bevelEnabled: false }),
    M.ochreWall
  );
  gableWallA.rotation.y = Math.PI / 2;
  gableWallA.position.set(-3.36, 6.18, 0);
  gableWallA.castShadow = true; near.add(gableWallA);

  // Two pitched dark weathered clay tile roof planes overhanging the gable!
  [-1, 1].forEach((side) => {
    const rPlane = new THREE.Mesh(new THREE.BoxGeometry(7.35, 0.22, 5.9), M.darkRoof);
    rPlane.position.set(0, 7.38, side * 2.62);
    rPlane.rotation.x = side * 0.465;
    rPlane.castShadow = true; near.add(rPlane);
    // Crisp dark/white bargeboard trim along canal-facing gable edge
    const barge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 5.95), M.darkWood);
    barge.position.set(3.64, 7.36, side * 2.62);
    barge.rotation.x = side * 0.465;
    near.add(barge);
  });
  // Horizontal mid-story white plaster belt molding
  const beltA = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.20, 10.06), M.whiteLime);
  beltA.position.set(3.42, 3.32, 0); near.add(beltA);

  // Signature PALE-WHITE LOUVERED UPPER WINDOW on the near house (framed clearly inside upper-left of photo!)
  const winWhite = new THREE.Group();
  winWhite.position.set(3.42, 4.82, -1.85);
  winWhite.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.62, 1.04), M.whiteShutter));
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 1.24), M.ochreWall);
  hood.position.set(0.06, 0.88, 0); winWhite.add(hood);
  // Fine horizontal louver slats
  for (let sy = -0.64; sy <= 0.64; sy += 0.16) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.94), M.steelGrey);
    slat.position.set(0.02, sy, 0); winWhite.add(slat);
  }
  near.add(winWhite);

  // Recessed lower dark timber door behind potted palms
  const doorA = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.35, 1.35), M.darkWood);
  doorA.position.set(3.38, 1.18, -1.5); near.add(doorA);
  g.add(near);

  // --- BLOCK B: MID-STEPPED HERITAGE HOUSE (z = -9.6..+5.6, x = -8.4..-15.4 — RECESSED 0.65m FOR REAL PARALLAX JOG!) ---
  const mid = new THREE.Group();
  mid.position.set(-11.9, 0, -2.0);
  const bodyB = new THREE.Mesh(new THREE.BoxGeometry(7.0, 5.75, 15.2), M.ochreWall);
  bodyB.position.y = 2.88; bodyB.castShadow = true; bodyB.receiveShadow = true; mid.add(bodyB);

  // Gable triangle facing south (+Z) & north (-Z) with long tiled roof sloping smoothly toward the canal!
  const gableShapeB = new THREE.Shape();
  gableShapeB.moveTo(-3.6, 0); gableShapeB.lineTo(0, 2.85); gableShapeB.lineTo(3.6, 0); gableShapeB.closePath();
  const gableB = new THREE.Mesh(
    new THREE.ExtrudeGeometry(gableShapeB, { depth: 15.1, bevelEnabled: false }),
    M.ochreWall
  );
  gableB.position.set(0, 5.72, -7.55);
  gableB.castShadow = true; mid.add(gableB);

  [-1, 1].forEach((side) => {
    const rSlope = new THREE.Mesh(new THREE.BoxGeometry(4.85, 0.22, 15.8), M.darkRoof);
    rSlope.position.set(side * 1.92, 7.02, 0);
    rSlope.rotation.z = -side * 0.66;
    rSlope.castShadow = true; mid.add(rSlope);
  });
  // Crisp horizontal white plaster cornice & frieze band directly beneath eaves (exact vn_hoian.jpg detail!)
  const frieze = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.24, 15.3), M.whiteLime);
  frieze.position.set(3.52, 5.45, 0); mid.add(frieze);
  const midBelt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 15.3), M.whiteLime);
  midBelt.position.set(3.52, 3.15, 0); mid.add(midBelt);

  // 3 DARK-BROWN WOODEN UPPER WINDOWS WITH OPEN SHUTTERS casting real 3D shadows!
  [4.5, 1.4, -2.4, -5.8].forEach((wz, idx) => {
    const wg = new THREE.Group();
    wg.position.set(3.52, 4.35, wz);
    const wSpan = idx === 0 ? 1.85 : 1.25;
    wg.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.38, wSpan), M.windowDark));
    // White stucco window surround trim
    const topT = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, wSpan + 0.28), M.whiteLime);
    topT.position.y = 0.74; wg.add(topT);
    // Open louvered dark wooden shutter leaves swung outward at realistic angles!
    [-1, 1].forEach((s) => {
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.34, 0.42), M.darkWood);
      leaf.position.set(0.18, 0, s * (wSpan * 0.5 + 0.12));
      leaf.rotation.y = s * (idx % 2 === 0 ? 0.45 : 0.85);
      leaf.castShadow = true; wg.add(leaf);
    });
    mid.add(wg);
  });

  // Lower shop wooden double doors + 4 Hanging Silk Hội An Lanterns under the eaves!
  [3.6, -1.2, -5.2].forEach((dz) => {
    const d = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.35, 1.45), M.darkWood);
    d.position.set(3.48, 1.18, dz); mid.add(d);
  });
  [2.5, -0.4, -3.5, -6.4].forEach((lz, i) => {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.65, 6), M.darkWood);
    cord.position.set(3.92, 3.05, lz); mid.add(cord);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), i % 2 === 0 ? M.lanternRed : M.lanternAmber);
    lantern.scale.set(1.0, 1.18, 1.0);
    lantern.position.set(3.92, 2.66, lz); mid.add(lantern);
  });

  g.add(mid);
  return g;
}

// ============================================================
// 5. RIGHT BANK GOLDEN BALCONY HERITAGE HOUSE + BIG LEAFY TREE + FESTIVAL POLES + UTILITY POLE
// ============================================================
function buildRightHoiAnBuildingsAndProps3D(M) {
  const g = new THREE.Group();

  // --- A) ICONIC GOLDEN-OCHRE 2-STORY BALCONY HOUSE (background-right of vn_hoian.jpg!) ---
  const balHouse = new THREE.Group();
  balHouse.position.set(15.2, 0, -6.2);
  balHouse.rotation.y = -0.10; // Gentle natural old-town street curvature!

  const mainBox = new THREE.Mesh(new THREE.BoxGeometry(8.8, 7.6, 7.2), M.ochreBright);
  mainBox.position.y = 3.8; mainBox.castShadow = true; mainBox.receiveShadow = true; balHouse.add(mainBox);

  // Recessed dark upper balcony loggia + 3 arched wooden doorways!
  const loggiaBack = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.7, 0.6), M.windowDark);
  loggiaBack.position.set(0, 5.15, 3.38); balHouse.add(loggiaBack);
  [-2.2, 0, 2.2].forEach((ax) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.85, 0.55), M.ochreBright);
    col.position.set(ax - 1.1, 5.15, 3.62); balHouse.add(col);
  });
  // Iconic Yellow Brick Balustraded Rooftop Parapet ("lan can con tiện gạch vàng tầng mái"!)
  const paraTop = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.22, 0.36), M.ochreBright);
  paraTop.position.set(0, 8.28, 3.55); balHouse.add(paraTop);
  const paraBot = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.24, 0.38), M.ochreBright);
  paraBot.position.set(0, 7.56, 3.55); balHouse.add(paraBot);
  for (let bx = -4.1; bx <= 4.1; bx += 0.42) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.58, 6), M.ochreWall);
    b.position.set(bx, 7.92, 3.55); balHouse.add(b);
  }
  // Pitched clay roof rising softly behind the balustrade parapet
  const bRoof = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.24, 4.4), M.darkRoof);
  bRoof.position.set(0, 8.85, 1.4); bRoof.rotation.x = 0.42; bRoof.castShadow = true; balHouse.add(bRoof);
  const bRoofBack = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.24, 4.4), M.darkRoof);
  bRoofBack.position.set(0, 8.85, -1.8); bRoofBack.rotation.x = -0.42; balHouse.add(bRoofBack);
  const bRidge = new THREE.Mesh(new THREE.BoxGeometry(8.7, 0.26, 0.32), M.whiteLime);
  bRidge.position.set(0, 9.72, -0.2); balHouse.add(bRidge);

  // Ground-floor warm shaded shop frontage & brown-gold Hội An wooden signboard!
  const shopOpen = new THREE.Mesh(new THREE.BoxGeometry(6.6, 2.75, 0.45), M.windowDark);
  shopOpen.position.set(0, 1.38, 3.45); balHouse.add(shopOpen);
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.05, 0.14), M.goldSign);
  signBoard.position.set(1.6, 3.18, 3.72); balHouse.add(signBoard);
  g.add(balHouse);

  // --- B) STEPPED ADJACENT GOLDEN HOUSE LINKING TOWARD CHÙA CẦU (x = 9.5..12.6, z = -10.5..-16.5) ---
  const wingH = new THREE.Group();
  wingH.position.set(10.6, 0, -13.2);
  const wBox = new THREE.Mesh(new THREE.BoxGeometry(5.6, 6.2, 6.2), M.ochreBright);
  wBox.position.y = 3.1; wBox.castShadow = true; wBox.receiveShadow = true; wingH.add(wBox);
  const wRoof = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.22, 4.6), M.darkRoof);
  wRoof.position.set(0, 6.9, 0.9); wRoof.rotation.x = 0.45; wingH.add(wRoof);
  g.add(wingH);

  // --- C) NEAR-RIGHT YELLOW COURTYARD HOUSE & ROOF CORNER (framing far-right edge of photo!) ---
  const nearRight = new THREE.Group();
  nearRight.position.set(17.8, 0, 6.5);
  const nrBody = new THREE.Mesh(new THREE.BoxGeometry(5.8, 5.4, 14.5), M.ochreBright);
  nrBody.position.y = 2.7; nrBody.castShadow = true; nrBody.receiveShadow = true; nearRight.add(nrBody);
  const nrRoof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.22, 14.8), M.darkRoof);
  nrRoof.position.set(-1.3, 6.1, 0); nrRoof.rotation.z = 0.48; nearRight.add(nrRoof);
  g.add(nearRight);

  // --- D) LARGE LUSH ROUND-CANOPY BROADLEAF TREE IN FRONT OF RIGHT BALCONY HOUSE! ---
  const tree = new THREE.Group();
  tree.position.set(12.2, 0, -1.8);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.38, 3.1, 10), M.barkMat);
  trunk.position.y = 1.55; trunk.rotation.z = -0.06; trunk.castShadow = true; tree.add(trunk);
  // Forked dark-bark limbs reaching into the lush foliage crown
  [[-0.75, 3.2, 0.2, 0.52], [0.78, 3.3, -0.15, -0.48], [0.1, 3.4, 0.65, 0.15]].forEach(([lx, ly, lz, rz]) => {
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.15, 1.75, 7), M.barkMat);
    limb.position.set(lx * 0.55, ly, lz * 0.55); limb.rotation.z = rz; limb.castShadow = true; tree.add(limb);
  });
  // 18 textured layered irregular dark-emerald leaf tufts (organic natural banyan crown, zero clay spheres!)
  const rndT = mulberry32(1515);
  const crownCenters = [
    [0.0, 4.6, 0.0, 1.55], [-1.5, 4.1, 0.6, 1.15], [1.4, 4.2, 0.5, 1.20],
    [-0.7, 5.5, -0.3, 1.25], [0.9, 5.4, 0.2, 1.18], [0.0, 3.8, 1.25, 1.05],
    [-1.2, 4.9, -0.85, 1.10], [1.2, 4.8, -0.8, 1.12], [-2.0, 4.6, -0.1, 0.92],
    [2.0, 4.7, 0.0, 0.95], [0.1, 6.0, 0.2, 1.02], [-0.9, 3.7, 0.9, 0.88],
    [1.0, 3.6, 0.9, 0.86], [-0.3, 4.5, -1.2, 1.08], [0.5, 5.8, -0.6, 0.96],
    [-1.6, 5.1, 0.5, 0.85], [1.5, 5.2, 0.4, 0.88], [0.0, 4.9, 1.1, 0.94]
  ];
  crownCenters.forEach(([bx, by, bz, br], idx) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(br, 1), idx % 3 === 0 ? M.treeMidGreen : M.treeDarkGreen);
    m.scale.set(0.95 + rndT() * 0.35, 0.74 + rndT() * 0.28, 0.92 + rndT() * 0.32);
    m.rotation.set(rndT() * 3.1, rndT() * 3.1, rndT() * 3.1);
    m.position.set(bx, by, bz); m.castShadow = true; m.receiveShadow = true;
    tree.add(m);
  });
  g.add(tree);

  // --- E) TWO SLENDER LACQUERED-RED FESTIVAL POLES ("2 cột đỏ mảnh trên sân bên phải") ---
  [[8.9, -7.8, 4.9], [12.9, -1.2, 5.2]].forEach(([px, pz, ph]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.068, ph, 8), M.redPole);
    pole.position.set(px, ph * 0.5, pz); pole.castShadow = true; g.add(pole);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 0.24, 8), M.copingStone);
    base.position.set(px, 0.12, pz); g.add(base);
  });

  // --- F) RIGHT STREET UTILITY POLE + ELECTRICAL BOX + CROSSARM & BLACK CABLES ---
  const upole = new THREE.Group();
  upole.position.set(14.1, 0, 2.6);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 6.2, 10), M.copingStone);
  post.position.y = 3.1; post.castShadow = true; upole.add(post);
  const ebox = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.65, 0.36), M.steelGrey);
  ebox.position.set(-0.22, 3.85, 0); upole.add(ebox);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.10, 0.10), M.steelGrey);
  arm.position.set(0, 5.45, 0); upole.add(arm);
  g.add(upole);

  return g;
}

// ============================================================
// 6. DISTANT BACKGROUND BEHIND CHÙA CẦU (VISIBLE THROUGH CENTRAL ARCH & OVER BRIDGE ROOF!)
// Zero flat photo plane — real 3D continuing canal, distant footbridge railings, gooseneck streetlamp & roofs!
// ============================================================
function buildDistantRearHoiAn3D(M) {
  const g = new THREE.Group();

  // Rear continuing left & right paved riverbanks behind Chùa Cầu (z = -15..-48)
  [-1, 1].forEach((side) => {
    const bank = new THREE.Mesh(new THREE.BoxGeometry(18, 1.4, 38), M.plazaStone);
    bank.position.set(side * 13.7, -0.7, -34); bank.receiveShadow = true; g.add(bank);
  });

  // Small iron/stone footbridge & railing spanning the rear canal at z = -22.5 (clearly seen THROUGH the central arch!)
  const rearDeck = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.28, 1.4), M.copingStone);
  rearDeck.position.set(0, -0.15, -22.5); g.add(rearDeck);
  [0.25, 0.68].forEach((ry) => {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 9.6, 8), M.steelGrey);
    rail.rotation.z = Math.PI / 2; rail.position.set(0, ry, -21.9); g.add(rail);
  });
  for (let rx = -4.2; rx <= 4.2; rx += 1.05) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 6), M.steelGrey);
    p.position.set(rx, 0.28, -21.9); g.add(p);
  }

  // Signature CURVED GOOSENECK STREETLAMP peeking above the right bridge shoulder (exact silhouette from vn_hoian.jpg!)
  const lamp = new THREE.Group();
  lamp.position.set(6.2, 0, -18.5);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 6.8, 8), M.steelGrey);
  mast.position.y = 3.4; lamp.add(mast);
  const neck = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.05, 8, 14, Math.PI * 0.62), M.steelGrey);
  neck.position.set(0.85, 6.65, 0); neck.rotation.z = 0.2; lamp.add(neck);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.24), M.whiteLime);
  head.position.set(1.62, 7.28, 0); lamp.add(head);
  g.add(lamp);

  // Lush dark-green treetops rising behind the right bridge shoulder (exact cue from photo!)
  [[3.8, 4.6, -21.5, 2.2], [5.8, 5.2, -23.0, 2.5], [-4.8, 3.8, -26.0, 2.0]].forEach(([tx, ty, tz, tr]) => {
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(tr, 1), M.treeDarkGreen);
    crown.scale.set(1.15, 0.85, 1.0);
    crown.position.set(tx, ty, tz); g.add(crown);
  });

  // Low-detail distant Hội An ochre houses & clay tiled roofs closing the far horizon cleanly (z = -32..-48)
  const distantSpecs = [
    [-11.5, -24.0, 7.5, 5.6, 8.0],
    [-10.8, -35.0, 8.2, 5.2, 9.0],
    [ 11.2, -26.0, 7.8, 5.8, 8.5],
    [ 12.0, -37.0, 8.5, 5.4, 9.0],
    [ -1.5, -42.0, 11.0, 4.8, 6.5]
  ];
  distantSpecs.forEach(([x, z, w, h, d]) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M.ochreWall);
    b.position.set(x, h * 0.5, z); g.add(b);
    const rf = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 2.2, 4), M.darkRoof);
    rf.rotation.y = Math.PI / 4;
    rf.position.set(x, h + 1.05, z); g.add(rf);
  });

  return g;
}

// ============================================================
// PUBLIC BUILDER: ASSEMBLES FULL TRUE-3D HỘI AN SCENE + COLLIDERS + WALKABLE NPC OVERRIDES!
// ============================================================
export function buildHoiAnTrue3DScene(parent, addObs) {
  const M = createHoiAnMaterials();
  const root = new THREE.Group();
  parent.add(root);

  // 1. Solid Paved Left Walkway & Wide Right Sunlit Promenade Plaza (y = 0.00!)
  const leftWalk = new THREE.Mesh(new THREE.BoxGeometry(16, 2.4, 48), M.plazaStone);
  leftWalk.position.set(-12.7, -1.2, 11); leftWalk.receiveShadow = true; root.add(leftWalk);

  const rightPlaza = new THREE.Mesh(new THREE.BoxGeometry(24, 2.4, 48), M.plazaStone);
  rightPlaza.position.set(16.7, -1.2, 11); rightPlaza.receiveShadow = true; root.add(rightPlaza);

  // Foreground bridge/overlook edge behind the camera so 360° orbit has zero void
  const southDeck = new THREE.Mesh(new THREE.BoxGeometry(36, 2.4, 18), M.plazaStone);
  southDeck.position.set(0, -1.2, 28); southDeck.receiveShadow = true; root.add(southDeck);

  // 2. Sunken V-Shaped Stone Canal + 3D Riprap Boulders + Reflective Water
  const canal = buildStoneCanal3D(M);
  root.add(canal.group);

  // 3. Hero Centerpiece: Chùa Cầu (Japanese Covered Bridge)
  root.add(buildChuaCauBridge3D(M));

  // 4. Row of 8 Terracotta Potted Palms lining the left quay edge (exact rhythm of vn_hoian.jpg!)
  const palmZs = [11.8, 8.8, 5.8, 2.8, -0.2, -3.2, -6.2, -9.2];
  palmZs.forEach((pz, idx) => {
    const palm = buildPottedPalm3D(M, idx);
    palm.position.set(-5.02, 0.04, pz);
    root.add(palm);
    addObs(-5.02, pz, 0.62);
  });

  // Charming real street detail near the front-left pot: 2 white shutter panels leaning against the wall
  const leanPanel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, 1.35), M.whiteShutter);
  leanPanel.position.set(-5.72, 0.44, 10.6); leanPanel.rotation.z = -0.28; leanPanel.castShadow = true;
  root.add(leanPanel);

  // 5. Left 2-Story Golden-Ochre Hội An Old Houses
  root.add(buildLeftHoiAnHouses3D(M));

  // 6. Right Golden Balcony House, Big Green Tree, Twin Red Festival Poles & Utility Pole
  root.add(buildRightHoiAnBuildingsAndProps3D(M));

  // 7. Distant Continuing Canal, Rear Footbridge, Curved Gooseneck Streetlamp & Far Roofs
  root.add(buildDistantRearHoiAn3D(M));

  // Register SOLID 3D COLLIDERS for the canal opening, house facades, big tree & red poles
  // so NO NPC ever clips into walls, trees, pots, or steps off into the sunken canal!
  for (let cz = -10.5; cz <= 14.0; cz += 2.2) {
    addObs(0.0, cz, 4.95); // Entire sunken canal corridor [-4.95..+4.95] is off-limits to walkers!
  }
  addObs(12.2, -1.8, 1.15); // Large right plaza tree trunk
  addObs(8.9, -7.8, 0.45);  // Red festival pole 1
  addObs(12.9, -1.2, 0.45); // Red festival pole 2
  addObs(14.1, 2.6, 0.55);  // Right utility pole

  // Custom natural Hội An promenade & riverside walkway station routes matching real people in vn_hoian.jpg!
  const npcStationOverrides = {
    targets: [
      // Target 1: Strolling & smoking on the Left Riverside Walkway beside the potted palms!
      [
        { x: -6.55, z:  1.4, faceX: -3.0, faceZ: -6.0, activity: "smoke", stay: 4.5 },
        { x: -6.70, z: -4.2, faceX:  0.0, faceZ: -12.5, activity: "inspect", stay: 4.0 },
        { x: -6.45, z: -1.2, faceX:  6.0, faceZ: -2.0, activity: "phone", stay: 3.8 }
      ],
      // Target 2: Pacing & chatting on the Right Promenade near the red wing of Chùa Cầu!
      [
        { x:  6.8, z: -4.8, faceX: 8.6, faceZ: -3.2, activity: "chat", stay: 4.2 },
        { x:  6.1, z: -1.4, faceX: 0.0, faceZ: -12.5, activity: "smoke", stay: 4.4 },
        { x:  7.8, z: -3.4, faceX: 6.2, faceZ:  1.0, activity: "inspect", stay: 3.6 }
      ],
      // Target 3: Strolling along the wide sunlit Right Promenade near the big leafy tree!
      [
        { x:  9.4, z:  1.8, faceX: 6.8, faceZ: -2.0, activity: "phone", stay: 4.2 },
        { x:  7.4, z:  4.2, faceX: 5.5, faceZ: -8.0, activity: "smoke", stay: 4.4 },
        { x:  9.8, z: -0.6, faceX: 7.2, faceZ: -3.5, activity: "chat", stay: 3.8 }
      ]
    ],
    civilians: [
      // Civ 1 & 2: Bustling locals/tourists chatting on the Right Promenade (exactly like vn_hoian.jpg!)
      [
        { x:  8.5, z: -3.2, faceX: 6.8, faceZ: -4.8, activity: "chat", stay: 5.2 },
        { x:  9.2, z: -5.4, faceX: 0.0, faceZ: -12.5, activity: "inspect", stay: 4.4 }
      ],
      [
        { x:  6.4, z:  2.2, faceX: 8.2, faceZ:  1.8, activity: "chat", stay: 4.8 },
        { x:  8.2, z:  5.4, faceX: 0.0, faceZ: -12.5, activity: "phone", stay: 3.8 }
      ],
      // Civ 3: Tourist strolling leisurely along the Left Walkway past the potted palms
      [
        { x: -6.4, z:  5.2, faceX: -6.4, faceZ: -6.0, activity: "inspect", stay: 3.2 },
        { x: -6.5, z: -6.4, faceX:  0.0, faceZ: -12.5, activity: "inspect", stay: 4.6 }
      ],
      // Civ 4: Visitor pausing by the right quay edge admiring Chùa Cầu
      [
        { x:  5.8, z:  4.6, faceX: 0.0, faceZ: -12.5, activity: "inspect", stay: 5.0 },
        { x:  6.0, z:  0.6, faceX: 0.0, faceZ: -12.5, activity: "inspect", stay: 4.5 }
      ]
    ]
  };

  return {
    root,
    waterUniforms: canal.waterUniforms,
    playableBounds: { minX: -7.5, maxX: 12.8, minZ: -8.6, maxZ: 7.2 },
    npcStationOverrides,
    // Exact camera matched to assets/landmarks/vn_hoian.jpg + Side-Step Parallax inspection vantage!
    sceneCameras: {
      photoRef: { pos: [0.0, 2.75, 19.6], yaw: 0.0, pitch: -0.025, fov: 50, label: "Khớp ảnh gốc" },
      sideStep: { pos: [6.2, 2.05, 13.8], yaw: 0.34, pitch: -0.02, fov: 52, label: "Bước ngang +6m (Parallax)" },
      orbitTarget: [0.0, 1.8, -4.5],
      orbitDist: 16.5
    }
  };
}

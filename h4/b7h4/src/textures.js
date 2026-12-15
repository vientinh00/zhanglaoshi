import * as THREE from "three";

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext("2d") };
}

function heightToNormal(heightCanvas, strength = 2.6) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const src = heightCanvas.getContext("2d").getImageData(0, 0, w, h).data;
  const { c, ctx } = makeCanvas(w, h);
  const out = ctx.createImageData(w, h);
  const d = out.data;
  const at = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const nx = -dx, ny = -dy, nz = 1;
      const inv = 1 / Math.hypot(nx, ny, nz);
      const i = (y * w + x) * 4;
      d[i] = (nx * inv * 0.5 + 0.5) * 255;
      d[i + 1] = (ny * inv * 0.5 + 0.5) * 255;
      d[i + 2] = (nz * inv * 0.5 + 0.5) * 255;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// ============================================================
// STAGE 1 · VIỆT NAM (PHỐ CỔ HỘI AN) PBR TEXTURES
// ============================================================
export function createCobblestonePBR(aniso = 8) {
  const { c: aC, ctx: a } = makeCanvas(512, 512);
  const { c: hC, ctx: h } = makeCanvas(512, 512);
  const { c: rC, ctx: r } = makeCanvas(512, 512);

  a.fillStyle = "#5c513e"; a.fillRect(0, 0, 512, 512);
  h.fillStyle = "#222"; h.fillRect(0, 0, 512, 512);
  r.fillStyle = "#eee"; r.fillRect(0, 0, 512, 512);

  const rows = 8, rowH = 512 / rows;
  for (let row = 0; row < rows; row++) {
    const cols = 4, colW = 512 / cols, offset = (row % 2) * (colW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * colW + offset + 3, y = row * rowH + 3, w = colW - 6, hh = rowH - 6;
      const seed = (row * 17 + col * 31 + 100) % 29;
      const baseL = 132 + (seed % 26);
      const warm = seed % 5 === 0 ? 18 : 6;
      a.fillStyle = `rgb(${baseL + warm}, ${baseL + 4}, ${baseL - 10})`;
      a.fillRect(x, y, w, hh);
      if ((row + col) % 3 === 0) {
        a.fillStyle = "rgba(74, 96, 54, 0.24)";
        a.fillRect(x, y, w, 5);
      }
      for (let s = 0; s < 16; s++) {
        a.fillStyle = s % 2 ? "rgba(255,244,218,0.08)" : "rgba(45,35,22,0.12)";
        a.fillRect(x + ((seed * 13 + s * 29) % Math.max(4, w - 4)), y + ((s * 19) % Math.max(4, hh - 4)), 4, 3);
      }
      const hv = 175 + (seed % 40);
      h.fillStyle = `rgb(${hv},${hv},${hv})`; h.fillRect(x + 2, y + 2, w - 4, hh - 4);
      const rv = 155 + (seed % 50);
      r.fillStyle = `rgb(${rv},${rv},${rv})`; r.fillRect(x, y, w, hh);
    }
  }
  const map = new THREE.CanvasTexture(aC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(9, 9); map.anisotropy = aniso;
  const normalMap = heightToNormal(hC, 3.0); normalMap.repeat.set(9, 9); normalMap.anisotropy = aniso;
  const roughnessMap = new THREE.CanvasTexture(rC);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping; roughnessMap.repeat.set(9, 9);
  return { map, normalMap, roughnessMap };
}

export function createHoiAnWallPBR(aniso = 8) {
  const { c: aC, ctx: a } = makeCanvas(512, 512);
  const { c: hC, ctx: h } = makeCanvas(512, 512);
  const { c: rC, ctx: r } = makeCanvas(512, 512);

  const g = a.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "#d7a948"); g.addColorStop(0.58, "#e3b758");
  g.addColorStop(0.84, "#cfa046"); g.addColorStop(1, "#897643");
  a.fillStyle = g; a.fillRect(0, 0, 512, 512);
  h.fillStyle = "#888"; h.fillRect(0, 0, 512, 512);
  r.fillStyle = "#ddd"; r.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 160; i++) {
    const x = (i * 73) % 512, y = (i * 139) % 512, rad = 12 + (i % 34);
    const gr = a.createRadialGradient(x, y, 2, x, y, rad);
    gr.addColorStop(0, i % 3 === 0 ? "rgba(116,96,42,0.18)" : "rgba(255,232,164,0.14)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    a.fillStyle = gr; a.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    h.fillStyle = i % 2 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
    h.beginPath(); h.arc(x, y, rad * 0.45, 0, Math.PI * 2); h.fill();
  }
  for (let i = 0; i < 36; i++) {
    const x = (i * 47 + 19) % 512, len = 40 + (i * 31) % 130;
    const sg = a.createLinearGradient(0, 0, 0, len);
    sg.addColorStop(0, "rgba(74, 72, 42, 0.34)"); sg.addColorStop(1, "rgba(74, 72, 42, 0)");
    a.fillStyle = sg; a.fillRect(x, 0, 4 + (i % 7), len);
  }
  const map = new THREE.CanvasTexture(aC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = aniso;
  const normalMap = heightToNormal(hC, 1.8);
  const roughnessMap = new THREE.CanvasTexture(rC);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  return { map, normalMap, roughnessMap };
}

export function createTerracottaRoofPBR(aniso = 8) {
  const { c: aC, ctx: a } = makeCanvas(512, 512);
  const { c: hC, ctx: h } = makeCanvas(512, 512);
  a.fillStyle = "#5c3322"; a.fillRect(0, 0, 512, 512);
  h.fillStyle = "#333"; h.fillRect(0, 0, 512, 512);
  const cols = 14, colW = 512 / cols, rows = 10, rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * colW, y = r * rowH;
      const g = a.createLinearGradient(x, 0, x + colW, 0);
      g.addColorStop(0, "#4a2719"); g.addColorStop(0.45, (r + c) % 4 === 0 ? "#854a2d" : "#9c5334");
      g.addColorStop(0.7, "#763b22"); g.addColorStop(1, "#3b1d12");
      a.fillStyle = g; a.fillRect(x, y, colW, rowH - 2);
      if ((r * 5 + c * 3) % 7 === 0) { a.fillStyle = "rgba(74, 96, 48, 0.32)"; a.fillRect(x + 2, y + 3, colW - 4, rowH * 0.45); }
      const hg = h.createLinearGradient(x, 0, x + colW, 0);
      hg.addColorStop(0, "#444"); hg.addColorStop(0.5, "#eee"); hg.addColorStop(1, "#333");
      h.fillStyle = hg; h.fillRect(x, y, colW, rowH - 3);
    }
  }
  const map = new THREE.CanvasTexture(aC);
  map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = aniso;
  const normalMap = heightToNormal(hC, 3.2);
  return { map, normalMap };
}

export function createTeakWoodPBR(louver = false) {
  const { c: aC, ctx: a } = makeCanvas(256, 256);
  const { c: hC, ctx: h } = makeCanvas(256, 256);
  a.fillStyle = "#56321b"; a.fillRect(0, 0, 256, 256);
  h.fillStyle = "#888"; h.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 64; i++) {
    a.fillStyle = i % 2 ? "rgba(32,16,8,0.22)" : "rgba(130,82,45,0.16)";
    a.fillRect(0, i * 4, 256, 2 + (i % 3));
  }
  if (louver) {
    for (let y = 0; y < 256; y += 16) {
      a.fillStyle = "rgba(15, 8, 4, 0.55)"; a.fillRect(0, y, 256, 5);
      h.fillStyle = "#222"; h.fillRect(0, y, 256, 5);
      h.fillStyle = "#ddd"; h.fillRect(0, y + 5, 256, 9);
    }
  }
  const map = new THREE.CanvasTexture(aC);
  map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const normalMap = heightToNormal(hC, louver ? 3.5 : 1.5);
  return { map, normalMap };
}

export function createSignTexture(topZh, bottomSub, bg = "#1c3329", border = "#eab86a", textCol = "#f7e0a8") {
  const { c, ctx } = makeCanvas(512, 160);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = border; ctx.lineWidth = 8; ctx.strokeRect(10, 10, 492, 140);
  ctx.lineWidth = 2; ctx.strokeRect(18, 18, 476, 124);
  ctx.fillStyle = textCol;
  ctx.font = 'bold 50px "Noto Sans SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(topZh, 256, 66);
  ctx.fillStyle = "#f2e7cd";
  ctx.font = '700 22px "Be Vietnam Pro", "Segoe UI", sans-serif';
  ctx.fillText(bottomSub, 256, 118);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}



export function createLanternTexture(hex) {
  const { c, ctx } = makeCanvas(256, 128);
  ctx.fillStyle = hex; ctx.fillRect(0, 0, 256, 128);
  for (let x = 0; x < 256; x += 24) { ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.fillRect(x, 0, 2, 128); }
  ctx.fillStyle = "rgba(255,244,200,0.32)"; ctx.fillRect(0, 44, 256, 40);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}



export function createKhanRanTexture() {
  const { c, ctx } = makeCanvas(128, 128);
  ctx.fillStyle = "#ece7da"; ctx.fillRect(0, 0, 128, 128);
  const step = 16;
  for (let y = 0; y < 128; y += step) {
    for (let x = 0; x < 128; x += step) {
      const even = ((x / step) + (y / step)) % 2 === 0;
      ctx.fillStyle = even ? "#1b1c1f" : "#ddd6c5";
      ctx.fillRect(x, y, step, step);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3);
  return t;
}

// ============================================================
// STAGE 2 · HOA KỲ (SAN FRANCISCO PIER & YOSEMITE) PBR TEXTURES
// ============================================================
export function createPierPlanksPBR(aniso = 8) {
  const { c: aC, ctx: a } = makeCanvas(512, 512);
  const { c: hC, ctx: h } = makeCanvas(512, 512);
  a.fillStyle = "#5c4c3c"; a.fillRect(0, 0, 512, 512);
  h.fillStyle = "#222"; h.fillRect(0, 0, 512, 512);
  const rows = 12, rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const shade = 92 + ((r * 23) % 28);
    a.fillStyle = `rgb(${shade + 16}, ${shade + 4}, ${shade - 10})`;
    a.fillRect(0, r * rowH + 2, 512, rowH - 4);
    for (let s = 0; s < 14; s++) {
      a.fillStyle = s % 2 ? "rgba(255,255,255,0.05)" : "rgba(24,18,12,0.12)";
      a.fillRect(0, r * rowH + 4 + (s * 3) % (rowH - 6), 512, 2);
    }
    // Plank seams & bolt dots
    const seamX = ((r * 157 + 60) % 440) + 30;
    a.fillStyle = "#2b231b"; a.fillRect(seamX, r * rowH, 3, rowH);
    h.fillStyle = "#ccc"; h.fillRect(0, r * rowH + 3, 512, rowH - 6);
  }
  const map = new THREE.CanvasTexture(aC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(10, 10); map.anisotropy = aniso;
  const normalMap = heightToNormal(hC, 2.8); normalMap.repeat.set(10, 10);
  return { map, normalMap };
}

export function createRedBrickPBR(aniso = 8) {
  const { c: aC, ctx: a } = makeCanvas(512, 512);
  const { c: hC, ctx: h } = makeCanvas(512, 512);
  a.fillStyle = "#b5aa99"; a.fillRect(0, 0, 512, 512);
  h.fillStyle = "#333"; h.fillRect(0, 0, 512, 512);
  const rows = 14, rowH = 512 / rows, cols = 6, colW = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const seed = (r * 19 + c * 37 + 100) % 24;
      a.fillStyle = `rgb(${138 + seed}, ${58 + (seed >> 1)}, ${46 + (seed >> 2)})`;
      a.fillRect(c * colW + off + 3, r * rowH + 3, colW - 6, rowH - 6);
      h.fillStyle = "#d8d8d8";
      h.fillRect(c * colW + off + 3, r * rowH + 3, colW - 6, rowH - 6);
    }
  }
  const map = new THREE.CanvasTexture(aC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(2, 2); map.anisotropy = aniso;
  const normalMap = heightToNormal(hC, 2.6); normalMap.repeat.set(2, 2);
  return { map, normalMap };
}

// ============================================================
// STAGE 3 · AI CẬP (CAIRO · GIZA · PHARAOH BOARD) PBR TEXTURES
// ============================================================
export function createDesertSandstonePBR(aniso = 8) {
  const { c: aC, ctx: a } = makeCanvas(512, 512);
  const { c: hC, ctx: h } = makeCanvas(512, 512);
  a.fillStyle = "#c9a673"; a.fillRect(0, 0, 512, 512);
  h.fillStyle = "#555"; h.fillRect(0, 0, 512, 512);
  const rows = 8, rowH = 512 / rows, cols = 4, colW = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const seed = (r * 23 + c * 41 + 99) % 28;
      a.fillStyle = `rgb(${208 + (seed - 14)}, ${174 + (seed - 14)}, ${122 + (seed - 14)})`;
      a.fillRect(c * colW + off + 3, r * rowH + 3, colW - 6, rowH - 6);
      h.fillStyle = `rgb(${165 + seed},${165 + seed},${165 + seed})`;
      h.fillRect(c * colW + off + 4, r * rowH + 4, colW - 8, rowH - 8);
    }
  }
  // Subtle wind-blown desert ripples
  for (let i = 0; i < 65; i++) {
    a.fillStyle = i % 2 ? "rgba(255,236,194,0.12)" : "rgba(128,94,48,0.12)";
    a.fillRect(0, (i * 19) % 512, 512, 4);
  }
  const map = new THREE.CanvasTexture(aC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(7, 7); map.anisotropy = aniso;
  const normalMap = heightToNormal(hC, 2.4); normalMap.repeat.set(7, 7);
  return { map, normalMap };
}

export function createArabianAwningTexture() {
  const { c, ctx } = makeCanvas(256, 256);
  const stripes = ["#a4242b", "#f3e3be", "#1c5a6e", "#e2a73b"];
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = stripes[i % stripes.length];
    ctx.fillRect(i * 32, 0, 32, 256);
  }
  ctx.fillStyle = "rgba(255, 224, 150, 0.28)";
  for (let y = 0; y < 256; y += 32) ctx.fillRect(0, y, 256, 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Special Tour-Guide Pharaoh Display Board Backdrop for Question 26!
export function createPharaohBoardTexture() {
  const { c, ctx } = makeCanvas(512, 640);
  const bg = ctx.createLinearGradient(0, 0, 0, 640);
  bg.addColorStop(0, "#1d2b44"); bg.addColorStop(0.55, "#2a3b5c"); bg.addColorStop(1, "#162136");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 640);
  // Gold Egyptian frame + hieroglyphic accent bars
  ctx.strokeStyle = "#f2c14e"; ctx.lineWidth = 14; ctx.strokeRect(16, 16, 480, 608);
  ctx.strokeStyle = "#3dd6d0"; ctx.lineWidth = 4; ctx.strokeRect(32, 32, 448, 576);
  // Decorative golden rays behind the 3D Pharaoh bust
  ctx.save();
  ctx.translate(256, 285);
  for (let i = 0; i < 16; i++) {
    ctx.rotate((Math.PI * 2) / 16);
    ctx.fillStyle = "rgba(242, 193, 78, 0.14)";
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-14, -220); ctx.lineTo(14, -220); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = "#ffe28a";
  ctx.font = '900 32px "Noto Sans SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText("吉萨金字塔 · 法老殿下", 256, 86);
  ctx.fillStyle = "#b7e4f2";
  ctx.font = '700 20px "Be Vietnam Pro", "Segoe UI", sans-serif';
  ctx.fillText("BẢNG MINH HỌA · PHARAOH GIZA", 256, 560);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}



// ============================================================
// HIGH-CRAFT CLOTHING PBR, FLASHY GANGSTER FABRICS, TATTOOS & GROUND CONTACT SHADOW
// ============================================================
export function createGroundContactShadowTexture() {
  const { c, ctx } = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  g.addColorStop(0, "rgba(8, 10, 14, 0.56)");
  g.addColorStop(0.5, "rgba(8, 10, 14, 0.28)");
  g.addColorStop(1, "rgba(8, 10, 14, 0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function createCivilianWeaveTexture(baseHex = "#526b6e", weaveType = "linen") {
  const { c, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 256, 256);
  if (weaveType === "plaid") {
    ctx.fillStyle = "rgba(255,255,255,0.10)";
    for (let x = 0; x < 256; x += 32) ctx.fillRect(x, 0, 8, 256);
    for (let y = 0; y < 256; y += 32) ctx.fillRect(0, y, 256, 8);
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    for (let x = 16; x < 256; x += 32) ctx.fillRect(x, 0, 3, 256);
    for (let y = 16; y < 256; y += 32) ctx.fillRect(0, y, 256, 3);
  } else {
    // Authentic fine woven linen / cotton threads
    for (let y = 0; y < 256; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)";
      ctx.fillRect(0, y, 256, 2);
    }
    for (let x = 0; x < 256; x += 6) {
      ctx.fillStyle = "rgba(255,255,255,0.035)";
      ctx.fillRect(x, 0, 2, 256);
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(3, 3);
  const normalMap = heightToNormal(c, 1.35); normalMap.repeat.set(3, 3);
  return { map, normalMap };
}

export function createFlashyGangsterFabric(baseHex, accentHex, pattern = "leopard") {
  const { c, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 256, 256);
  // Rich velvet / silk weave sheen
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.08)";
    ctx.fillRect(0, y, 256, 1.5);
  }
  if (pattern === "leopard") {
    for (let i = 0; i < 62; i++) {
      const x = (i * 53 + 17) % 256, y = (i * 89 + 29) % 256;
      ctx.fillStyle = accentHex;
      ctx.beginPath(); ctx.ellipse(x, y, 10, 6.5, (i % 5) * 0.55, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#160e0e"; ctx.lineWidth = 3.2; ctx.stroke();
    }
  } else if (pattern === "goldstripe") {
    for (let x = 0; x < 256; x += 20) {
      ctx.fillStyle = accentHex; ctx.fillRect(x, 0, 4, 256);
      ctx.fillStyle = "rgba(255,245,200,0.35)"; ctx.fillRect(x + 4, 0, 1.5, 256);
    }
  } else {
    // Gaudy dragon-brocade diamond & gold floral swirl
    ctx.strokeStyle = accentHex; ctx.lineWidth = 2.6;
    for (let y = -16; y < 272; y += 32) {
      for (let x = -16; x < 272; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x + 16, y); ctx.lineTo(x + 32, y + 16);
        ctx.lineTo(x + 16, y + 32); ctx.lineTo(x, y + 16); ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = "rgba(255,214,98,0.22)";
        ctx.beginPath(); ctx.arc(x + 16, y + 16, 4.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(2.5, 2.5);
  const normalMap = heightToNormal(c, 1.8); normalMap.repeat.set(2.5, 2.5);
  return { map, normalMap };
}

export function createTattooSkinTexture(skinHex = "#c48a5e") {
  const { c, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = skinHex; ctx.fillRect(0, 0, 256, 256);
  // Subtle natural skin warmth variation
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = i % 2 ? "rgba(255,220,185,0.06)" : "rgba(95,52,28,0.06)";
    ctx.beginPath(); ctx.arc((i * 67) % 256, (i * 97) % 256, 18, 0, Math.PI * 2); ctx.fill();
  }
  // Sharp dark blue-black dragon & tribal ink tattoos on forearms & neck!
  ctx.strokeStyle = "rgba(16, 28, 38, 0.78)";
  ctx.lineWidth = 3.6;
  ctx.lineCap = "round";
  for (let i = 0; i < 12; i++) {
    const x = 18 + (i * 47) % 220;
    const y = 24 + (i * 61) % 205;
    ctx.beginPath();
    ctx.moveTo(x - 18, y + 4);
    ctx.bezierCurveTo(x - 8, y - 16, x + 8, y + 16, x + 18, y - 8);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}



// Aged Cracked Desiccated Mummy Linen Bandage PBR (for realistic Q26 Pharaoh Mummy!)
export function createMummyBandagePBR() {
  const { c: aC, ctx: a } = makeCanvas(512, 512);
  const { c: hC, ctx: h } = makeCanvas(512, 512);
  a.fillStyle = "#4d3c28"; a.fillRect(0, 0, 512, 512);
  h.fillStyle = "#222"; h.fillRect(0, 0, 512, 512);

  // Overlapping criss-crossed ancient tattered burial linen strips
  for (let i = 0; i < 42; i++) {
    const y = (i * 15) % 512;
    const tilt = ((i % 3) - 1) * 0.14;
    a.save(); h.save();
    a.translate(256, y); a.rotate(tilt);
    h.translate(256, y); h.rotate(tilt);
    const shade = 148 + ((i * 19) % 38);
    a.fillStyle = `rgb(${shade}, ${shade - 22}, ${shade - 52})`;
    a.fillRect(-300, -10, 600, 18);
    a.fillStyle = "rgba(38, 25, 14, 0.55)";
    a.fillRect(-300, 7, 600, 3);
    // Fine gauze linen fibers
    for (let x = -280; x < 280; x += 8) {
      a.fillStyle = "rgba(70, 52, 32, 0.18)";
      a.fillRect(x, -9, 2, 16);
    }
    h.fillStyle = `rgb(${175 + (i % 45)},${175 + (i % 45)},${175 + (i % 45)})`;
    h.fillRect(-300, -8, 600, 14);
    a.restore(); h.restore();
  }
  // Ancient dried tomb resin & age stains
  for (let s = 0; s < 55; s++) {
    const sx = (s * 83) % 512, sy = (s * 127) % 512, r = 10 + (s % 26);
    const g = a.createRadialGradient(sx, sy, 2, sx, sy, r);
    g.addColorStop(0, "rgba(46, 30, 16, 0.42)"); g.addColorStop(1, "rgba(46, 30, 16, 0)");
    a.fillStyle = g; a.fillRect(sx - r, sy - r, r * 2, r * 2);
  }
  const map = new THREE.CanvasTexture(aC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(2, 2);
  const normalMap = heightToNormal(hC, 3.4); normalMap.repeat.set(2, 2);
  return { map, normalMap };
}

// ============================================================
// FX SPRITES (Steam, Cigarette Smoke, Ghost Hanzi, Confucius Stamp, Uncle Sam Star)
// ============================================================
export function createSteamSpriteTexture() {
  const { c, ctx } = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  g.addColorStop(0, "rgba(255, 252, 244, 0.56)");
  g.addColorStop(0.5, "rgba(255, 246, 232, 0.22)");
  g.addColorStop(1, "rgba(255, 246, 232, 0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function createGhostHanziTexture(text, glowHex = "#ffe69c", fillHex = "#fff8df") {
  const { c, ctx } = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 118);
  g.addColorStop(0, "rgba(255, 236, 174, 0.92)");
  g.addColorStop(0.55, "rgba(234, 184, 106, 0.38)");
  g.addColorStop(1, "rgba(234, 184, 106, 0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = fillHex;
  ctx.strokeStyle = "#3a240e"; ctx.lineWidth = 8;
  ctx.shadowColor = glowHex; ctx.shadowBlur = 18;
  const fs = text.length >= 4 ? 54 : text.length === 3 ? 68 : text.length === 2 ? 96 : 132;
  ctx.font = `900 ${fs}px "Noto Sans SC", "Microsoft YaHei UI", "Microsoft YaHei", sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.strokeText(text, 128, 134);
  ctx.fillText(text, 128, 134);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}



export function createConfuciusStampTexture() {
  const { c, ctx } = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = "#c9202e";
  ctx.beginPath(); ctx.roundRect(22, 22, 212, 212, 28); ctx.fill();
  ctx.strokeStyle = "#ffe296"; ctx.lineWidth = 10; ctx.strokeRect(36, 36, 184, 184);
  ctx.fillStyle = "#fff5d8";
  ctx.font = '900 132px "Noto Sans SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("对", 128, 134);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}



export function createUncleSamStarTexture() {
  const { c, ctx } = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  ctx.save();
  ctx.translate(128, 128);
  ctx.fillStyle = "#ff3b5c";
  ctx.beginPath(); ctx.arc(0, 0, 108, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#1d4ed8";
  ctx.beginPath(); ctx.arc(0, 0, 86, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 68 : 28;
    const ang = (i * Math.PI) / 5 - Math.PI / 2;
    if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
    else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
  }
  ctx.closePath(); ctx.fill();
  ctx.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}


// ============================================================
// HIGH-DETAIL REALISTIC ARCHITECTURAL PBR MAPS (STONE, CAST IRON, AGED WOOD, HIGHWAY ASPHALT)
// ============================================================
export function createWeatheredStonePBR(tintHex = "#b8ab96", repeatX = 2, repeatY = 2) {
  const { c: aC, ctx: a } = makeCanvas(512, 512);
  const { c: hC, ctx: h } = makeCanvas(512, 512);
  a.fillStyle = tintHex; a.fillRect(0, 0, 512, 512);
  h.fillStyle = "#888"; h.fillRect(0, 0, 512, 512);

  // Subtle carved ashlar stone courses & chiseled mineral grain
  for (let row = 0; row < 4; row++) {
    const y = row * 128;
    a.fillStyle = "rgba(32, 26, 20, 0.24)"; a.fillRect(0, y, 512, 4);
    h.fillStyle = "#222"; h.fillRect(0, y, 512, 5);
    const off = (row % 2) * 128;
    for (let col = 0; col < 3; col++) {
      const x = (col * 256 + off) % 512;
      a.fillStyle = "rgba(32, 26, 20, 0.20)"; a.fillRect(x, y, 4, 128);
      h.fillStyle = "#282828"; h.fillRect(x, y, 5, 128);
    }
  }
  // Fine granite/limestone mineral speckle, micro-pits & weathering patina
  for (let i = 0; i < 1600; i++) {
    const x = (i * 97 + 13) % 512, y = (i * 173 + 29) % 512;
    const sz = 1 + (i % 5);
    const bright = i % 3 === 0;
    a.fillStyle = bright ? "rgba(255,250,238,0.12)" : "rgba(28,22,16,0.14)";
    a.fillRect(x, y, sz, sz);
    h.fillStyle = bright ? "#c8c8c8" : "#444";
    h.fillRect(x, y, sz, sz);
  }
  // Hairline carved weathering cracks
  a.strokeStyle = "rgba(30,22,15,0.28)"; h.strokeStyle = "#181818";
  for (let k = 0; k < 14; k++) {
    let cx = (k * 83 + 40) % 512, cy = (k * 131 + 20) % 512;
    a.beginPath(); h.beginPath(); a.moveTo(cx, cy); h.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += ((k + s * 7) % 3 - 1) * 18; cy += 10 + (s % 3) * 8;
      a.lineTo(cx, cy); h.lineTo(cx, cy);
    }
    a.lineWidth = 1.4; h.lineWidth = 2.0; a.stroke(); h.stroke();
  }

  const map = new THREE.CanvasTexture(aC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(repeatX, repeatY);
  const normalMap = heightToNormal(hC, 2.8); normalMap.repeat.set(repeatX, repeatY);
  return { map, normalMap };
}

export function createCastIronPBR() {
  const { c: aC, ctx: a } = makeCanvas(256, 256);
  const { c: hC, ctx: h } = makeCanvas(256, 256);
  a.fillStyle = "#22272e"; a.fillRect(0, 0, 256, 256);
  h.fillStyle = "#7a7a7a"; h.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = (i * 53) % 256, y = (i * 97) % 256;
    a.fillStyle = i % 4 === 0 ? "rgba(180,195,210,0.08)" : "rgba(8,10,14,0.16)";
    a.fillRect(x, y, 2, 2);
    h.fillStyle = i % 2 === 0 ? "#9c9c9c" : "#555";
    h.fillRect(x, y, 2, 2);
  }
  // Forged iron seam & rivets
  a.fillStyle = "rgba(160,120,80,0.16)"; a.fillRect(0, 124, 256, 8);
  for (let rx = 16; rx < 256; rx += 32) {
    a.fillStyle = "#3a424d"; a.beginPath(); a.arc(rx, 128, 3.2, 0, Math.PI * 2); a.fill();
    h.fillStyle = "#eee"; h.beginPath(); h.arc(rx, 128, 3.5, 0, Math.PI * 2); h.fill();
  }
  const map = new THREE.CanvasTexture(aC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(2, 4);
  const normalMap = heightToNormal(hC, 2.2); normalMap.repeat.set(2, 4);
  return { map, normalMap };
}

export function createAgedWoodPBR(baseHex = "#6c482b") {
  const { c: aC, ctx: a } = makeCanvas(256, 256);
  const { c: hC, ctx: h } = makeCanvas(256, 256);
  a.fillStyle = baseHex; a.fillRect(0, 0, 256, 256);
  h.fillStyle = "#888"; h.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    const shade = (Math.sin(y * 0.25) * 0.5 + 0.5) * 0.14;
    a.fillStyle = y % 6 === 0 ? `rgba(255,220,175,${shade})` : `rgba(28,14,6,${shade + 0.06})`;
    a.fillRect(0, y, 256, 2);
    h.fillStyle = y % 6 === 0 ? "#aaa" : "#5a5a5a";
    h.fillRect(0, y, 256, 2);
  }
  const map = new THREE.CanvasTexture(aC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(2, 1);
  const normalMap = heightToNormal(hC, 1.9); normalMap.repeat.set(2, 1);
  return { map, normalMap };
}

export function createAsphaltRoadPBR(anisotropy = 8) {
  const { c: aC, ctx: a } = makeCanvas(512, 512);
  const { c: hC, ctx: h } = makeCanvas(512, 512);
  a.fillStyle = "#2b2f36"; a.fillRect(0, 0, 512, 512);
  h.fillStyle = "#787878"; h.fillRect(0, 0, 512, 512);

  // Fine asphalt mineral aggregate & darker worn tire lanes
  [128, 384].forEach((lx) => {
    const g = a.createLinearGradient(lx - 75, 0, lx + 75, 0);
    g.addColorStop(0, "rgba(18,20,24,0)");
    g.addColorStop(0.5, "rgba(12,14,18,0.34)");
    g.addColorStop(1, "rgba(18,20,24,0)");
    a.fillStyle = g; a.fillRect(lx - 75, 0, 150, 512);
  });
  for (let i = 0; i < 2400; i++) {
    const x = (i * 113 + 7) % 512, y = (i * 197 + 19) % 512;
    a.fillStyle = i % 3 === 0 ? "rgba(210,215,222,0.08)" : "rgba(10,12,15,0.18)";
    a.fillRect(x, y, 2, 2);
    h.fillStyle = i % 2 === 0 ? "#a4a4a4" : "#4a4a4a";
    h.fillRect(x, y, 2, 2);
  }
  // Crisp white highway shoulder stripes
  a.fillStyle = "#e8e4d8";
  a.fillRect(18, 0, 10, 512);
  a.fillRect(484, 0, 10, 512);
  // Double amber center divider line
  a.fillStyle = "#eab338";
  a.fillRect(247, 0, 6, 512);
  a.fillRect(259, 0, 6, 512);
  // Dashed white lane dividers
  a.fillStyle = "#e2dfd5";
  for (let y = 24; y < 512; y += 128) {
    a.fillRect(132, y, 6, 68);
    a.fillRect(374, y, 6, 68);
  }

  const map = new THREE.CanvasTexture(aC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 14);
  map.anisotropy = anisotropy;
  const normalMap = heightToNormal(hC, 2.4);
  normalMap.repeat.set(1, 14);
  normalMap.anisotropy = anisotropy;
  return { map, normalMap };
}

export function createComicBubbleTexture(text, bgHex = "#fff4c2", strokeHex = "#b91c1c", inkHex = "#7f1d1d") {
  const { c, ctx } = makeCanvas(512, 192);
  ctx.clearRect(0, 0, 512, 192);
  // Spiky comic shout burst polygon!
  ctx.save();
  ctx.translate(256, 86);
  ctx.beginPath();
  const spikes = 16;
  for (let i = 0; i < spikes * 2; i++) {
    const ang = (i / (spikes * 2)) * Math.PI * 2;
    const rx = i % 2 === 0 ? 242 : 202;
    const ry = i % 2 === 0 ? 78 : 58;
    const x = Math.cos(ang) * rx, y = Math.sin(ang) * ry;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = bgHex; ctx.fill();
  ctx.lineWidth = 8; ctx.strokeStyle = strokeHex; ctx.stroke();
  ctx.restore();
  ctx.fillStyle = inkHex;
  ctx.font = '900 38px "Be Vietnam Pro", "Segoe UI", sans-serif';
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(text, 256, 88);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

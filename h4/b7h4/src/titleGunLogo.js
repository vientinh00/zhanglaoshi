import * as THREE from "three";

// ============================================================
// 3D JAMES BOND 007-INSPIRED GUN LOGO SHOOTING 3D "HSK" OUT OF THE MUZZLE!
// Gleaming brushed gunmetal steel, walnut-obsidian grip, gold-inlaid 007 crest,
// tactical sniper scope & suppressor firing beveled 3D metallic "H S K" letters!
// ============================================================

function create007CrestTexture() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 96;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#141820";
  ctx.fillRect(0, 0, 256, 96);
  // Subtle brushed metal lines
  for (let y = 0; y < 96; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.08)";
    ctx.fillRect(0, y, 256, 1.5);
  }
  ctx.strokeStyle = "#f2c14e";
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 244, 84);
  const grad = ctx.createLinearGradient(0, 12, 0, 82);
  grad.addColorStop(0, "#fff5cc");
  grad.addColorStop(0.5, "#eab86a");
  grad.addColorStop(1, "#a67121");
  ctx.fillStyle = grad;
  ctx.font = '900 58px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("007", 128, 52);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Build crisp solid 3D extruded beveled letters ("H", "S", "K") using pure vector THREE.Shape paths!
function build3DLetterMesh(letter, mat) {
  const group = new THREE.Group();
  const extrudeOpts = {
    depth: 0.085,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 3
  };
  const addBar = (w, h, x, y, rotZ = 0) => {
    const s = new THREE.Shape();
    const hw = w / 2, hh = h / 2;
    s.moveTo(-hw, -hh); s.lineTo(hw, -hh); s.lineTo(hw, hh); s.lineTo(-hw, hh); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, extrudeOpts);
    g.center();
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, y, 0);
    m.rotation.z = rotZ;
    group.add(m);
  };

  if (letter === "H") {
    addBar(0.085, 0.44, -0.135, 0);
    addBar(0.085, 0.44,  0.135, 0);
    addBar(0.28,  0.082, 0, 0.01);
  } else if (letter === "S") {
    // Sleek sculpted geometric S with beveled curves
    addBar(0.29, 0.082,  0.01,  0.18);
    addBar(0.082, 0.19, -0.105, 0.095);
    addBar(0.27, 0.082,  0.0,   0.0);
    addBar(0.082, 0.19,  0.105,-0.095);
    addBar(0.29, 0.082, -0.01, -0.18);
  } else if (letter === "K") {
    addBar(0.085, 0.44, -0.135, 0);
    addBar(0.080, 0.29,  0.035,  0.105, -0.68);
    addBar(0.080, 0.30,  0.045, -0.105,  0.66);
  }
  return group;
}

export function createTitle007GunRig(camera) {
  const root = new THREE.Group();
  root.position.set(0.0, 0.94, -4.55);
  camera.add(root);

  // Dedicated 007 Gold + Rim Studio Lights attached cleanly to the logo rig (active only on Title screen!)
  const keyLight = new THREE.PointLight(0xffe4a8, 22, 14, 1.4);
  keyLight.position.set(0.4, 1.3, 2.5);
  root.add(keyLight);
  const hskKeyLight = new THREE.PointLight(0xfff0c2, 24, 10, 1.3);
  hskKeyLight.position.set(1.45, 0.55, 2.2);
  root.add(hskKeyLight);
  const rimLight = new THREE.PointLight(0x5eead4, 9, 10, 1.6);
  rimLight.position.set(-2.4, 0.9, 1.4);
  root.add(rimLight);
  const muzzleLight = new THREE.PointLight(0xffc966, 0, 7, 1.5);
  muzzleLight.position.set(0.18, 0.14, 0.35);
  root.add(muzzleLight);

  // Materials: Brushed Gunmetal, Chrome Steel, Obsidian Grip, Mirror 24K Gold
  const gunmetalMat = new THREE.MeshStandardMaterial({ color: 0x202733, roughness: 0.28, metalness: 0.88 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x131720, roughness: 0.36, metalness: 0.82 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xc8d4e0, roughness: 0.18, metalness: 0.96 });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x2d1c14, roughness: 0.68, metalness: 0.12 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c561, roughness: 0.22, metalness: 0.92,
    emissive: new THREE.Color(0x6b4308), emissiveIntensity: 0.32
  });
  const hskGoldMat = new THREE.MeshStandardMaterial({
    color: 0xffe694, roughness: 0.22, metalness: 0.58,
    emissive: new THREE.Color(0xd9921c), emissiveIntensity: 0.98
  });
  const crestMat = new THREE.MeshStandardMaterial({
    map: create007CrestTexture(), roughness: 0.32, metalness: 0.65
  });

  // Shared 3D showcase pivot so the gun barrel, muzzle flash, shockwave rings, trails & 3D "HSK" stay 100% collinear!
  const logoStage = new THREE.Group();
  root.add(logoStage);

  // ==========================================================
  // 1. SCULPTED 3D JAMES BOND 007 SILENCED PISTOL-SNIPER MODEL
  // Oriented left-to-right (grip at x=-1.60, barrel muzzle at x=+0.22, y=+0.15!)
  // ==========================================================
  const gunGroup = new THREE.Group();
  gunGroup.position.set(-0.98, -0.04, 0);
  logoStage.add(gunGroup);

  // Iconic angled Walther PPK / 007 ergonomic grip
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.62, 0.17), gripMat);
  grip.position.set(-0.62, -0.24, 0);
  grip.rotation.z = -0.26;
  gunGroup.add(grip);

  // Gold grip heel cap & inlay diamond
  const heel = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.06, 0.185), goldMat);
  heel.position.set(-0.695, -0.53, 0);
  heel.rotation.z = -0.26;
  gunGroup.add(heel);

  // Trigger guard & curved golden trigger
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.02, 10, 22, Math.PI * 1.15), darkSteelMat);
  guard.position.set(-0.34, -0.09, 0);
  guard.rotation.z = Math.PI * 0.92;
  gunGroup.add(guard);
  const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, 0.04), goldMat);
  trigger.position.set(-0.37, -0.07, 0);
  trigger.rotation.z = 0.25;
  gunGroup.add(trigger);

  // Lower frame + sleek beveled upper slide / receiver
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.15, 0.18), darkSteelMat);
  frame.position.set(-0.22, 0.05, 0);
  gunGroup.add(frame);

  const slide = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.19, 0.20), gunmetalMat);
  slide.position.set(-0.20, 0.18, 0);
  gunGroup.add(slide);

  // Gleaming chrome side accent strips + engraved "007" crest plate!
  const railStrip = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.025, 0.215), goldMat);
  railStrip.position.set(-0.20, 0.10, 0);
  gunGroup.add(railStrip);
  const crestPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.14), crestMat);
  crestPlate.position.set(-0.26, 0.185, 0.104);
  gunGroup.add(crestPlate);

  // Slide serrations near hammer
  for (let i = 0; i < 5; i++) {
    const notch = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.12, 0.21), chromeMat);
    notch.position.set(-0.68 + i * 0.042, 0.18, 0);
    gunGroup.add(notch);
  }

  // Iconic James Bond Extended Cylindrical Suppressor / Fluted Sniper Barrel
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.074, 0.88, 22), gunmetalMat);
  barrel.rotation.z = Math.PI / 2;
  barrel.position.set(0.76, 0.19, 0);
  gunGroup.add(barrel);

  // Gold barrel bands & chrome muzzle crown
  [0.42, 0.78, 1.14].forEach((bx) => {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.076, 0.032, 22), goldMat);
    band.rotation.z = Math.PI / 2;
    band.position.set(bx, 0.19, 0);
    gunGroup.add(band);
  });
  const muzzleHole = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.04, 18), new THREE.MeshBasicMaterial({ color: 0x05070a }));
  muzzleHole.rotation.z = Math.PI / 2;
  muzzleHole.position.set(1.20, 0.19, 0);
  gunGroup.add(muzzleHole);

  // Sleek Tactical 007 Sniper Optic Scope mounted atop the receiver!
  [-0.36, 0.06].forEach((mx) => {
    const mount = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.08), darkSteelMat);
    mount.position.set(mx, 0.32, 0);
    gunGroup.add(mount);
  });
  const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.052, 0.72, 20), darkSteelMat);
  scopeTube.rotation.z = Math.PI / 2;
  scopeTube.position.set(-0.14, 0.40, 0);
  gunGroup.add(scopeTube);
  const scopeBell = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.058, 0.18, 20), gunmetalMat);
  scopeBell.rotation.z = Math.PI / 2;
  scopeBell.position.set(0.26, 0.40, 0);
  gunGroup.add(scopeBell);
  const scopeGoldRing = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.009, 8, 22), goldMat);
  scopeGoldRing.rotation.y = Math.PI / 2;
  scopeGoldRing.position.set(0.35, 0.40, 0);
  gunGroup.add(scopeGoldRing);
  const scopeLens = new THREE.Mesh(
    new THREE.CircleGeometry(0.072, 18),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 1.4, 1.35) })
  );
  scopeLens.rotation.y = Math.PI / 2;
  scopeLens.position.set(0.352, 0.40, 0);
  gunGroup.add(scopeLens);

  // ==========================================================
  // 2. MUZZLE FLASH + SHOCKWAVE RINGS + 3D "H S K" BLASTING OUT OF THE BARREL!
  // ==========================================================
  const muzzleOriginX = 0.22; // Exact barrel muzzle tip in logoStage coordinates!
  const muzzleOriginY = 0.15;

  const flashMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(3.6, 2.5, 0.9),
    transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false
  });
  const muzzleFlash = new THREE.Group();
  muzzleFlash.position.set(muzzleOriginX, muzzleOriginY, 0);
  for (let i = 0; i < 6; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.34, 6), flashMat);
    const a = (i / 6) * Math.PI * 2;
    spike.rotation.z = a - Math.PI / 2;
    spike.position.set(Math.cos(a) * 0.11, Math.sin(a) * 0.11, 0);
    muzzleFlash.add(spike);
  }
  const forwardCone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.56, 10), flashMat);
  forwardCone.rotation.z = -Math.PI / 2;
  forwardCone.position.set(0.28, 0, 0);
  muzzleFlash.add(forwardCone);
  logoStage.add(muzzleFlash);

  const shockRings = [0, 1].map(() => {
    const m = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.014, 10, 28),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(2.8, 2.1, 0.8),
        transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false
      })
    );
    m.rotation.y = Math.PI / 2;
    m.position.set(muzzleOriginX + 0.12, muzzleOriginY, 0);
    logoStage.add(m);
    return m;
  });

  // Glowing golden speed-stream tracer lines shooting horizontally out of the muzzle
  const trailMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(2.6, 1.9, 0.65),
    transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false
  });
  const trails = [-0.09, 0, 0.09].map((ty, idx) => {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(idx === 1 ? 0.015 : 0.008, 0.003, 1.15, 8), trailMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(muzzleOriginX + 0.55, muzzleOriginY + ty, -0.02);
    logoStage.add(bar);
    return bar;
  });

  // 3D SOLID BEVELED GOLD "H" "S" "K" LETTERS BLASTING OUT OF THE BARREL!
  const hskGroup = new THREE.Group();
  logoStage.add(hskGroup);
  const letters = ["H", "S", "K"].map((ch, idx) => {
    const lMesh = build3DLetterMesh(ch, hskGoldMat);
    lMesh.userData = { idx, restX: idx * 0.44 };
    hskGroup.add(lMesh);
    return lMesh;
  });

  // Kinetic golden sparks bursting from the barrel
  const sparkMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(3.2, 2.2, 0.7), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending
  });
  const sparks = [];
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), sparkMat);
    sp.userData = {
      vx: 1.4 + (i % 5) * 0.45,
      vy: ((i % 7) - 3) * 0.22,
      vz: ((i % 3) - 1) * 0.25,
      phase: (i / 14) * 0.65
    };
    logoStage.add(sp);
    sparks.push(sp);
  }

  let animTime = 1.05; // Start mid-hero-frame so 3D gun + gleaming "H S K" shot are immediately vivid!

  return {
    root,
    setVisible(vis) {
      root.visible = vis;
      keyLight.visible = vis;
      hskKeyLight.visible = vis;
      rimLight.visible = vis;
      muzzleLight.visible = vis;
    },
    update(dt, aspect) {
      if (!root.visible) return;
      animTime += dt;

      // Responsive scaling & hero upper-band placement so 3D gun + HSK never clips or overlaps the glass card!
      const s = THREE.MathUtils.clamp(aspect / 1.55, 0.54, 1.04);
      root.scale.setScalar(s);
      root.position.set(0.0, aspect < 1.0 ? 1.12 : 0.96, -4.55);

      // Smooth repeating 3.4s slow-motion bullet-time firing cycle!
      const cycle = animTime % 3.4;
      const fireEase = Math.min(1, cycle / 0.55);
      const easeOut = 1 - Math.pow(1 - fireEase, 3);

      // Subtle cinematic whole-logo 3D parallax sway + crisp gun recoil kick along barrel axis!
      const recoil = cycle < 0.28 ? Math.sin((cycle / 0.28) * Math.PI) : 0;
      logoStage.position.set(-0.08, Math.sin(animTime * 1.35) * 0.032, 0);
      logoStage.rotation.set(
        Math.sin(animTime * 0.85) * 0.055,
        0.14 + Math.sin(animTime * 0.62) * 0.11,
        Math.cos(animTime * 1.05) * 0.018
      );
      gunGroup.position.set(-0.98 - recoil * 0.13, -0.04, 0);
      gunGroup.rotation.set(0, 0, recoil * 0.10);

      // Muzzle flash burst + warm pulse
      const flashP = Math.max(0, 1 - cycle / 0.42);
      const idleGlow = 0.26 + 0.12 * Math.sin(animTime * 5.0);
      const fScale = 0.42 + flashP * 1.15;
      muzzleFlash.scale.set(fScale * 1.2, fScale, fScale);
      muzzleFlash.rotation.x = animTime * 3.5;
      flashMat.opacity = Math.min(0.95, idleGlow + flashP * 0.85);
      muzzleLight.intensity = 5.5 + flashP * 18;

      // Expanding twin shockwave rings rippling out from muzzle
      shockRings.forEach((ring, idx) => {
        const rp = Math.min(1, Math.max(0, (cycle - idx * 0.12) / 0.95));
        const sc = 0.45 + rp * 2.1;
        ring.scale.set(sc, sc, 1);
        ring.position.set(muzzleOriginX + 0.10 + rp * 1.05, muzzleOriginY, 0);
        ring.material.opacity = Math.sin(rp * Math.PI) * 0.72;
      });

      // Golden kinetic speed trails
      trailMat.opacity = 0.28 + Math.max(0, 1 - cycle / 1.4) * 0.55;
      trails.forEach((bar, idx) => {
        const stretch = 0.45 + easeOut * 1.05;
        bar.scale.set(1, stretch, 1);
        bar.position.x = muzzleOriginX + 0.25 + stretch * 0.45 + (idx === 1 ? 0.06 : 0);
      });

      // 3D Gold Letters "H", "S", "K" blasting straight out of barrel bore in heroic staggered formation!
      hskGroup.position.set(muzzleOriginX + 0.34, muzzleOriginY, 0.02);
      hskGroup.rotation.y = 0;
      letters.forEach((lMesh, idx) => {
        const delay = idx * 0.065;
        const lp = Math.min(1, Math.max(0, (cycle - delay) / 0.52));
        const lEase = 1 - Math.pow(1 - lp, 3);
        const popScale = THREE.MathUtils.lerp(0.28, 1.08, lEase);
        const xOff = THREE.MathUtils.lerp(-0.18, 0.34 + idx * 0.46, lEase) + Math.sin(animTime * 1.8 + idx) * 0.015;
        const yOff = Math.sin(animTime * 2.2 + idx * 0.9) * 0.032;
        lMesh.position.set(xOff, yOff, idx * 0.04);
        lMesh.scale.setScalar(popScale);
        lMesh.rotation.z = (1 - lEase) * -0.45;
      });

      // Golden bullet sparks trailing outward
      sparks.forEach((sp) => {
        const spT = (cycle + sp.userData.phase) % 1.4;
        const p = spT / 1.4;
        sp.position.set(
          muzzleOriginX + 0.06 + sp.userData.vx * p,
          muzzleOriginY + sp.userData.vy * p - p * p * 0.22,
          sp.userData.vz * p
        );
        const sc = Math.max(0.01, (1 - p) * 1.15);
        sp.scale.setScalar(sc);
        sp.rotation.set(animTime * 4, animTime * 3, 0);
      });
    }
  };
}

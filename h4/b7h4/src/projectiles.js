import * as THREE from "three";
import { WEAPONS } from "./lessonsData.js";
import {
  createGhostHanziTexture,
  createConfuciusStampTexture,
  createUncleSamStarTexture
} from "./textures.js";

// Build a gleaming, clearly visible 3D Copper-Jacketed & Brass Metallic Sniper Bullet!
function buildMetallicSniperBullet3D(cCore, cTrail) {
  const bullet = new THREE.Group();

  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xd97332, roughness: 0.16, metalness: 0.94,
    emissive: new THREE.Color(0x3a1604), emissiveIntensity: 0.14
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xebb946, roughness: 0.18, metalness: 0.92,
    emissive: new THREE.Color(0x452d06), emissiveIntensity: 0.14
  });
  const steelBandMat = new THREE.MeshStandardMaterial({
    color: 0x4b5563, roughness: 0.22, metalness: 0.96
  });

  // 1) Pointed Copper-Jacketed Ogive Nose Cone pointing cleanly forward along +Z!
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.19, 18), copperMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 0.18;
  bullet.add(nose);

  // 2) Machined Cylindrical Brass & Copper Bullet Body
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.054, 0.22, 18), brassMat);
  body.rotation.x = Math.PI / 2;
  body.position.z = -0.02;
  bullet.add(body);

  // 3) Rifled Copper Driving Bands & Cannelure Grooves (catches bright spinning highlights!)
  [0.05, -0.06].forEach((bz) => {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.008, 8, 20), steelBandMat);
    band.position.z = bz;
    bullet.add(band);
  });

  // 4) Tapered Boat-Tail Base + Glowing Hot Tracer Core!
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.036, 0.09, 16), copperMat);
  tail.rotation.x = Math.PI / 2;
  tail.position.z = -0.17;
  bullet.add(tail);

  const tracerBase = new THREE.Mesh(
    new THREE.SphereGeometry(0.038, 12, 10),
    new THREE.MeshBasicMaterial({ color: cCore.clone().multiplyScalar(1.75) })
  );
  tracerBase.position.z = -0.22;
  bullet.add(tracerBase);

  // 5) Subtle Supersonic Mach Shock Cone shimmering off the metallic bullet nose without hiding the copper/brass metal!
  const machCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.36, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: cTrail.clone().lerp(new THREE.Color(0xffffff), 0.35),
      transparent: true, opacity: 0.16, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
    })
  );
  machCone.rotation.x = Math.PI / 2;
  machCone.position.z = 0.04;
  bullet.add(machCone);

  return bullet;
}

// Build DISTINCT 3D Projectile with a CLEARLY VISIBLE SPINNING METALLIC 3D BULLET at the tip of every bullet stream!
export function createWeaponProjectile(weaponId) {
  const cfg = WEAPONS[weaponId] || WEAPONS.vn_firefly;
  const g = new THREE.Group();
  const cCore = new THREE.Color(cfg.coreColor);
  const cTrail = new THREE.Color(cfg.trailColor);

  // ALWAYS lead with a gleaming, unmistakable 3D metallic copper-brass rifle bullet!
  const metalBullet = buildMetallicSniperBullet3D(cCore, cTrail);
  g.add(metalBullet);
  g.userData.spinProp = metalBullet;
  g.userData.spinMode = "spinZ";

  // Balanced specular key light illuminating the metallic bullet without over-blooming the viewport!
  const glintLight = new THREE.PointLight(0xfff0cc, 4.6, 3.8);
  glintLight.position.set(0.45, 0.55, 0.55);
  g.add(glintLight);

  // Signature weapon accent orbiting/trailing behind the metallic bullet so every stage weapon keeps its personality!
  if (weaponId === "vn_rpg") {
    for (let i = 0; i < 4; i++) {
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(0.014, 0.14, 0.12),
        new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.35, metalness: 0.65 })
      );
      const a = (i / 4) * Math.PI * 2;
      fin.position.set(Math.cos(a) * 0.075, Math.sin(a) * 0.075, -0.22);
      fin.rotation.z = a + Math.PI / 2;
      metalBullet.add(fin);
    }
  } else if (weaponId === "us_unclesam") {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.115, 0.012, 8, 20),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 2.2, 4.0) })
    );
    ring.position.z = -0.18;
    metalBullet.add(ring);
  } else if (weaponId === "eg_scimitar" || weaponId === "eg_camel") {
    const goldHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.105, 0.012, 8, 20),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.3, 0.7) })
    );
    goldHalo.position.z = -0.16;
    metalBullet.add(goldHalo);
  }

  // Sleek glowing vapor & tracer bullet-stream directly behind the metallic bullet!
  const trailLen = weaponId === "vn_rpg" || weaponId === "eg_sand" ? 2.45 : 1.95;
  const trailRad = weaponId === "vn_flame" || weaponId === "vn_rpg" ? 0.046 : 0.028;
  const trail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, trailRad, trailLen, 12),
    new THREE.MeshBasicMaterial({
      color: cTrail.clone().multiplyScalar(1.45),
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  trail.rotation.x = Math.PI / 2;
  trail.position.z = -0.22 - trailLen * 0.5;
  g.add(trail);

  // Outer translucent helical air-wake ribbon so the bullet stream reads vividly from any camera angle!
  const aura = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.072, trailLen * 0.82, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: cCore.clone().multiplyScalar(1.2),
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  aura.rotation.x = Math.PI / 2;
  aura.position.z = -0.22 - trailLen * 0.44;
  g.add(aura);

  g.add(new THREE.PointLight(cfg.trailColor, 3.2, 4.8));
  return g;
}

// Create Stage-Specific Impact Burst & Comic Flourish (Uncle Sam Star / Confucius 对 Stamp / Sand Hanzi / Fireworks!)
export function createWeaponImpactFX(scene, origin, weaponId, wordChar, explode = false) {
  const cfg = WEAPONS[weaponId] || WEAPONS.vn_firefly;
  const count = explode ? 110 : 68;
  const pos = new Float32Array(count * 3);
  const vel = [];
  const colors = new Float32Array(count * 3);

  const palettes = {
    vn_firefly:   [0xffd36e, 0xfff5d6, 0x52e0a8],
    vn_flame:     [0xff5a1f, 0xffaa2b, 0xfff0a0],
    vn_rpg:       [0xff3b7a, 0xffd24e, 0x45e6b0, 0x60a5fa],
    us_ink:       [0x4fd1ff, 0x1d4ed8, 0xe8f7ff],
    us_unclesam:  [0xff3b5c, 0xffffff, 0x2563eb],
    us_confucius: [0x56f0a5, 0xffe478, 0xd92638],
    eg_camel:     [0xf4b942, 0xffe296, 0xd97724],
    eg_sand:      [0xffbe55, 0xe8a446, 0xfff0c2],
    eg_scimitar:  [0xc06bff, 0x4bf5e6, 0xffd25a]
  };
  const pal = (palettes[weaponId] || palettes.vn_firefly).map((h) => new THREE.Color(h));

  for (let i = 0; i < count; i++) {
    pos[i * 3] = origin.x; pos[i * 3 + 1] = origin.y; pos[i * 3 + 2] = origin.z;
    const spread = explode || weaponId === "vn_rpg" ? 7.6 : 4.8;
    vel.push(new THREE.Vector3(
      (Math.random() - 0.5) * spread,
      1.3 + Math.random() * (explode ? 5.2 : 3.5),
      (Math.random() - 0.5) * spread
    ));
    const c = pal[i % pal.length];
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    size: explode ? 0.22 : 0.16,
    vertexColors: true,
    transparent: true,
    opacity: 1,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  scene.add(points);

  // Special Iconic Stage Stamp/Badge Pop-up!
  let specialSprite = null;
  if (weaponId === "us_confucius") {
    specialSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: createConfuciusStampTexture(), transparent: true, opacity: 1, depthTest: false }));
    specialSprite.position.copy(origin).add(new THREE.Vector3(0, 0.55, 0));
    specialSprite.scale.set(1.1, 1.1, 1);
    scene.add(specialSprite);
  } else if (weaponId === "us_unclesam") {
    specialSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: createUncleSamStarTexture(), transparent: true, opacity: 1, depthTest: false }));
    specialSprite.position.copy(origin).add(new THREE.Vector3(0, 0.55, 0));
    specialSprite.scale.set(1.15, 1.15, 1);
    scene.add(specialSprite);
  } else if (weaponId === "eg_sand" || weaponId === "us_ink") {
    specialSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: createGhostHanziTexture(wordChar || "对"), transparent: true, opacity: 1, depthTest: false }));
    specialSprite.position.copy(origin).add(new THREE.Vector3(0, 0.55, 0));
    specialSprite.scale.set(0.95, 0.95, 1);
    scene.add(specialSprite);
  }

  return {
    points,
    vel,
    specialSprite,
    update(dt, afterT) {
      const arr = points.geometry.attributes.position.array;
      for (let i = 0; i < vel.length; i++) {
        vel[i].y -= dt * 5.2;
        arr[i * 3] += vel[i].x * dt;
        arr[i * 3 + 1] += vel[i].y * dt;
        arr[i * 3 + 2] += vel[i].z * dt;
      }
      points.geometry.attributes.position.needsUpdate = true;
      points.material.opacity = Math.max(0, 1 - afterT * 0.62);
      if (specialSprite) {
        specialSprite.position.y += dt * 0.55;
        const sc = 0.95 + Math.min(0.45, afterT * 0.7);
        specialSprite.scale.set(sc, sc, 1);
        specialSprite.material.opacity = Math.max(0, 1 - afterT * 0.48);
      }
    },
    dispose() {
      scene.remove(points);
      geo.dispose();
      points.material.dispose();
      if (specialSprite) {
        scene.remove(specialSprite);
        specialSprite.material.dispose();
      }
    }
  };
}

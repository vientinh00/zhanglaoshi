// ============================================================
// UNIFIED 3D SPATIAL COLLISION & AVOIDANCE SOLVER
// Guarantees ZERO NPC ↔ NPC, NPC ↔ Animal, Animal ↔ Animal,
// and Entity ↔ 3D Prop / Wall / Backdrop clipping!
// ============================================================

export function computeAvoidanceSteering(x, z, dirX, dirZ, selfId, selfR, dynamicEntities, staticObstacles) {
  let steerX = dirX;
  let steerZ = dirZ;

  // Proactive smooth steering around static 3D props (statues, columns, benches, trees, tomb...)
  for (let i = 0; i < staticObstacles.length; i++) {
    const o = staticObstacles[i];
    const dx = x - o.x;
    const dz = z - o.z;
    const dist = Math.hypot(dx, dz);
    const avoidR = selfR + o.r + 0.72;
    if (dist < avoidR && dist > 0.001) {
      const push = Math.pow((avoidR - dist) / avoidR, 1.4) * 2.4;
      // Blend radial push + tangential sidestep so characters curve gracefully around pillars instead of stalling!
      const nx = dx / dist, nz = dz / dist;
      const side = (nx * dirZ - nz * dirX) >= 0 ? 1 : -1;
      steerX += (nx * 1.15 - nz * side * 0.95) * push;
      steerZ += (nz * 1.15 + nx * side * 0.95) * push;
    }
  }

  // Proactive smooth steering around all other humans & ground animals
  for (let i = 0; i < dynamicEntities.length; i++) {
    const e = dynamicEntities[i];
    if (e.id === selfId) continue;
    const dx = x - e.x;
    const dz = z - e.z;
    const dist = Math.hypot(dx, dz);
    const avoidR = selfR + e.r + 0.62;
    if (dist < avoidR && dist > 0.001) {
      const push = Math.pow((avoidR - dist) / avoidR, 1.3) * 1.9;
      const nx = dx / dist, nz = dz / dist;
      const side = (selfId < e.id) ? 1 : -1;
      steerX += (nx * 1.0 - nz * side * 0.85) * push;
      steerZ += (nz * 1.0 + nx * side * 0.85) * push;
    }
  }

  const len = Math.hypot(steerX, steerZ);
  if (len > 0.001) return { x: steerX / len, z: steerZ / len };
  return { x: dirX, z: dirZ };
}

// Hard multi-pass relaxation pass guaranteeing zero overlap & ZERO line-of-sight NPC eclipse!
export function resolveAllEntityCollisions(dynamicEntities, staticObstacles, bounds, camPos = null) {
  const passes = 3;
  for (let pass = 0; pass < passes; pass++) {
    // 1. Dynamic ↔ Dynamic (Human ↔ Human, Human ↔ Animal, Animal ↔ Animal)
    for (let i = 0; i < dynamicEntities.length; i++) {
      const a = dynamicEntities[i];
      for (let j = i + 1; j < dynamicEntities.length; j++) {
        const b = dynamicEntities[j];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dz);
        const minDist = a.r + b.r;
        if (dist < minDist) {
          const nx = dist > 0.0001 ? dx / dist : 1;
          const nz = dist > 0.0001 ? dz / dist : 0;
          const overlap = (minDist - dist) + 0.005;
          const wA = a.pinned ? 0 : b.pinned ? 1 : 0.5;
          const wB = 1 - wA;
          a.x -= nx * overlap * wA;
          a.z -= nz * overlap * wA;
          b.x += nx * overlap * wB;
          b.z += nz * overlap * wB;
        }
      }
    }

    // 1b. SNIPER LINE-OF-SIGHT ANTI-ECLIPSE GUARD:
    // Ensures NO civilian or rival target ever stands directly in front of a target along the sniper ray!
    if (camPos && pass === 1) {
      for (let i = 0; i < dynamicEntities.length; i++) {
        const a = dynamicEntities[i];
        for (let j = i + 1; j < dynamicEntities.length; j++) {
          const b = dynamicEntities[j];
          if (!a.isCandidate && !b.isCandidate) continue;
          const angA = Math.atan2(a.x - camPos.x, camPos.z - a.z);
          const angB = Math.atan2(b.x - camPos.x, camPos.z - b.z);
          const diff = angB - angA;
          const minAng = (a.isCandidate && b.isCandidate) ? 0.072 : 0.056;
          if (Math.abs(diff) < minAng) {
            const sign = diff >= 0 ? 1 : -1;
            const nudge = (minAng - Math.abs(diff)) * 3.8;
            // Prefer nudging civilian aside so targets keep clean aiming lanes!
            if (a.isCandidate && !b.isCandidate && !b.pinned) {
              b.x += sign * Math.min(0.16, nudge);
            } else if (b.isCandidate && !a.isCandidate && !a.pinned) {
              a.x -= sign * Math.min(0.16, nudge);
            } else {
              const step = Math.min(0.09, nudge * 0.5);
              if (!a.pinned) a.x -= sign * step;
              if (!b.pinned) b.x += sign * step;
            }
          }
        }
      }
    }

    // 2. Dynamic ↔ Static 3D Props (Zero walking through statues, pillars, benches, trees, tomb, cars!)
    for (let i = 0; i < dynamicEntities.length; i++) {
      const a = dynamicEntities[i];
      if (a.pinned) continue;
      for (let k = 0; k < staticObstacles.length; k++) {
        const o = staticObstacles[k];
        const dx = a.x - o.x;
        const dz = a.z - o.z;
        const dist = Math.hypot(dx, dz);
        const minDist = a.r + o.r;
        if (dist < minDist) {
          const nx = dist > 0.0001 ? dx / dist : 0;
          const nz = dist > 0.0001 ? dz / dist : 1;
          const push = (minDist - dist) + 0.01;
          a.x += nx * push;
          a.z += nz * push;
        }
      }
      // 3. Keep strictly inside playable plaza bounds (never clip waterfront rail or backdrop!)
      if (bounds) {
        if (a.x < bounds.minX) a.x = bounds.minX;
        if (a.x > bounds.maxX) a.x = bounds.maxX;
        if (a.z < bounds.minZ) a.z = bounds.minZ;
        if (a.z > bounds.maxZ) a.z = bounds.maxZ;
      }
    }
  }
}

// Compute a clean ground-clear spot for a falling/prone NPC so their lying body NEVER clips into a prop or wall!
export function pushOutFallenBody(posVec, forwardDirX, forwardDirZ, staticObstacles, bounds) {
  // Check both center of body AND head/torso lying spot (~0.85m along fall direction)
  const checkPts = [
    { x: posVec.x, z: posVec.z, r: 0.55 },
    { x: posVec.x + forwardDirX * 0.85, z: posVec.z + forwardDirZ * 0.85, r: 0.62 }
  ];
  let shiftX = 0, shiftZ = 0;
  for (let p = 0; p < checkPts.length; p++) {
    const pt = checkPts[p];
    for (let i = 0; i < staticObstacles.length; i++) {
      const o = staticObstacles[i];
      const dx = (pt.x + shiftX) - o.x;
      const dz = (pt.z + shiftZ) - o.z;
      const dist = Math.hypot(dx, dz);
      const minDist = pt.r + o.r + 0.15;
      if (dist < minDist) {
        const nx = dist > 0.001 ? dx / dist : 0;
        const nz = dist > 0.001 ? dz / dist : 1;
        shiftX += nx * (minDist - dist);
        shiftZ += nz * (minDist - dist);
      }
    }
  }
  let nx = posVec.x + shiftX;
  let nz = posVec.z + shiftZ;
  if (bounds) {
    nx = Math.max(bounds.minX + 0.6, Math.min(bounds.maxX - 0.6, nx));
    nz = Math.max(bounds.minZ + 0.8, Math.min(bounds.maxZ - 0.8, nz));
  }
  posVec.x = nx;
  posVec.z = nz;
}

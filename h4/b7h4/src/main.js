import * as THREE from "three";
import { QUESTIONS, GLOSSARY, STAGE_META, TIME_META, WEAPONS } from "./lessonsData.js";
import { audio } from "./audio.js";
import { createEnvironmentMap, buildWorldManager } from "./environments.js";
import { preloadBaseCharacterModels, createStagePopulation } from "./actors.js";
import { createWildlifeManager } from "./wildlife.js";
import { createWeaponProjectile, createWeaponImpactFX } from "./projectiles.js";
import { createPostFX } from "./postfx.js";
import { createTitle007GunRig } from "./titleGunLogo.js";
import { createCarChaseManager } from "./carChase.js";
import { createVignetteManager } from "./vignettes.js";
import { resolveAllEntityCollisions } from "./collision.js";

// --- Renderer & PostFX ---
const wrap = document.getElementById("canvas-wrap");
// PERF: desktop tiers render through the post-FX composer, whose own MSAA buffer already anti-aliases the scene.
// Multisampling the canvas as well only doubled the fill cost, so keep canvas MSAA for touch devices (MOBILE tier draws direct).
const IS_COARSE_POINTER = !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
const renderer = new THREE.WebGLRenderer({ antialias: IS_COARSE_POINTER, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.info.autoReset = false;
wrap.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.environment = createEnvironmentMap(renderer);

function computeBaseFov(sm = STAGE_META[1]) {
  const base = sm?.baseFov || 52;
  const a = window.innerWidth / Math.max(1, window.innerHeight);
  if (a < 0.78) return Math.min(78, base + 12);
  if (a < 1.28) return Math.min(72, base + 5);
  return base;
}

const camera = new THREE.PerspectiveCamera(computeBaseFov(STAGE_META[1]), window.innerWidth / window.innerHeight, 0.15, 360);
scene.add(camera);
const titleGunRig = createTitle007GunRig(camera);
const world = buildWorldManager(scene, renderer);
const wildlife = createWildlifeManager(scene);
const carChase = createCarChaseManager(scene);
const vignettes = createVignetteManager(scene);
const postFX = createPostFX(renderer, scene, camera);

// PERF (shot hitch): the bullet used to spawn 2 brand-new PointLights. Changing the number of lights forces three.js
// to recompile EVERY material in the scene at the exact moment of firing (a visible freeze, worst on Windows/ANGLE).
// Two permanent lights (intensity 0 while idle) now stand in for them, so the light count never changes.
const bulletLightPool = [0, 1].map(() => {
  const l = new THREE.PointLight(0xffffff, 0, 4, 2);
  l.position.set(0, -60, 0);
  scene.add(l);
  return l;
});
let bulletLightSlots = [];
function adoptProjectileLights(group) {
  const found = [];
  group.traverse((o) => { if (o.isPointLight) found.push(o); });
  bulletLightSlots = [];
  found.forEach((l, i) => {
    const anchor = new THREE.Object3D();
    anchor.position.copy(l.position);
    l.parent.add(anchor);
    l.parent.remove(l);
    const pool = bulletLightPool[i];
    if (!pool) return;
    pool.color.copy(l.color); pool.distance = l.distance; pool.decay = l.decay;
    bulletLightSlots.push({ anchor, pool, intensity: l.intensity, group });
  });
}
function syncBulletLights() {
  const used = new Set();
  bulletLightSlots.forEach((slot) => {
    const live = bulletState && bulletState.dartGroup === slot.group && slot.group.visible && slot.group.parent;
    if (live) {
      slot.anchor.getWorldPosition(slot.pool.position);
      slot.pool.intensity = slot.intensity;
      used.add(slot.pool);
    }
  });
  bulletLightPool.forEach((l) => { if (!used.has(l)) l.intensity = 0; });
}

// --- Persistent 007 Agent Progress ---
const STORE_KEY = "mat_vu_han_ngu_007_v2";
let progress = { done: [], wrong: [], wrongHistory: [] };
try {
  const raw = localStorage.getItem(STORE_KEY);
  if (raw) {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.done)) progress.done = parsed.done;
    if (Array.isArray(parsed.wrong)) progress.wrong = parsed.wrong;
    if (Array.isArray(parsed.wrongHistory)) progress.wrongHistory = parsed.wrongHistory;
  }
} catch (_) {}
let justClearedCampaign = false;
function isCampaignFullyCleared() {
  return progress.done.length >= QUESTIONS.length;
}
function saveProgress() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(progress)); } catch (_) {}
}
function markDone(qId) {
  const wasCleared = isCampaignFullyCleared();
  if (!progress.done.includes(qId)) progress.done.push(qId);
  progress.wrong = progress.wrong.filter((x) => x !== qId);
  justClearedCampaign = !wasCleared && isCampaignFullyCleared();
  saveProgress();
  window.HocDuongScores?.record("b7h4", qId - 1);
}
function markWrong(qId) {
  if (!progress.wrong.includes(qId)) progress.wrong.push(qId);
  if (!progress.wrongHistory.includes(qId)) progress.wrongHistory.push(qId);
  saveProgress();
}

// --- Population & Dynamic Cutscene States ---
let loadedStageId = -1;
let candidates = [];
let bgNpcs = [];
let allActors = [];
let allHitMeshes = [];
let thoughtEls = [];
let bulletState = null;
let mobState = null;
let pharaohState = null;
let reviewQueue = null;
let thermalApplied = false;
let lastUrgentBeepSec = 11;

const state = {
  screen: "title", // title | select | play
  selectTabStage: 1,
  guideDismissed: false, // Once read/dismissed, guide stays permanently hidden out of gameplay!
  tier: "ULTRA",
  fxMode: "auto",
  camMode: "sniper",
  qIndex: 0,
  weaponId: "vn_firefly",
  words: [],
  phase: "read", // read | scope | bullettime | pharaoh_cam | mob_beating | result
  scopeToggleMode: false,

  timeLimit: 60,
  timeLeft: 60,

  sniperPos: new THREE.Vector3(...STAGE_META[1].camPos),
  yaw: 0,
  pitch: STAGE_META[1].basePitch,
  targetYaw: 0,
  targetPitch: STAGE_META[1].basePitch,
  fov: computeBaseFov(STAGE_META[1]),
  targetFov: computeBaseFov(STAGE_META[1]),
  scopeAmount: 0,
  irMode: false,
  irBlend: 0,
  flash: 0,
  alarmPulse: 0,
  recoilPitch: 0,

  holdingBreath: false,
  breath: 1.0,
  breathCooldown: 0,
  isSteady: false,
  lastHeartbeatTs: 0,
  inCancel: false,

  orbitTarget: new THREE.Vector3(0, 1.5, -1.0),
  orbitYaw: 0.25,
  orbitPitch: 0.22,
  orbitDist: 11.5
};

const keysHeld = new Set();
const currentQ = () => QUESTIONS[state.qIndex];
const currentStage = () => STAGE_META[currentQ().stage];
// Unified optics helper: uses elevated bridge perch for the 6 Car/Boat chase missions,
// OR exact reference-photo camera for full true-3D rebuilt landmarks (Câu 01 Hội An)!
function getActiveOptics(q = currentQ()) {
  const sm = STAGE_META[q.stage] || STAGE_META[1];
  if (q.chaseMode) {
    return {
      ...sm,
      isChase: true,
      chaseMode: q.chaseMode,
      camPos: [0, 9.15, -0.35],
      baseFov: 56,
      basePitch: -0.092,
      yawClamp: 0.48,
      pitchMin: -0.82,
      pitchMax: 0.05,
      scopeFov: q.vehicleCount > 1 ? 11.8 : 9.4,
      timeLimit: 45,
      flyDur: 0.75
    };
  }
  const sc = world.getSceneCameras();
  if (sc && sc.photoRef) {
    return {
      ...sm,
      isChase: false,
      chaseMode: null,
      isPhotoRef3D: true,
      camPos: sc.photoRef.pos,
      baseFov: sc.photoRef.fov,
      basePitch: sc.photoRef.pitch,
      yawClamp: 0.56,
      pitchMin: -0.36,
      pitchMax: 0.14
    };
  }
  return { ...sm, isChase: false, chaseMode: null };
}

// ============================================================
// UI REFERENCES
// ============================================================
const titleScreen = document.getElementById("title-screen");
const selectScreen = document.getElementById("select-screen");
const stageTabsEl = document.getElementById("stage-tabs");
const missionGridEl = document.getElementById("mission-grid");
const thoughtLayer = document.getElementById("thought-layer");
const scopeLayer = document.getElementById("scope-layer");
const scopeStatus = document.getElementById("scope-status");
const scopeTimerEl = document.getElementById("scope-timer");
const scopeDistSvg = document.getElementById("scope-dist-svg");
const chaseAlertEl = document.getElementById("chase-alert");
const btnToggleIR = document.getElementById("btn-toggle-ir");
const cancelZone = document.getElementById("cancel-zone");
const btnBreath = document.getElementById("btn-breath-hold");
const introGuide = document.getElementById("intro-guide");
const mobOverlay = document.getElementById("mob-fail-overlay");
const comicHits = document.getElementById("comic-hits");
const qSelect = document.getElementById("q-select");

function dismissGuidePermanently() {
  state.guideDismissed = true;
  introGuide.classList.add("hidden");
}
document.getElementById("btn-guide-ok").onclick = dismissGuidePermanently;

function applyThermalVisuals(on) {
  if (thermalApplied === on) return;
  thermalApplied = on;
  allActors.forEach((a) => a.setThermalMode(on));
  wildlife.setThermalMode(on);
  vignettes.setThermalMode(on);
}

// ============================================================
// 007 TITLE SCREEN, MISSION SELECT & GLOSSARY
// ============================================================
function syncAudioButtons() {
  const mOn = audio.bgmEnabled;
  const tmBtn = document.getElementById("btn-title-music");
  if (tmBtn) tmBtn.textContent = mOn ? "♪ Nhạc nền: BẬT" : "♪ Nhạc nền: TẮT";
  const bm = document.getElementById("btn-music");
  if (bm) {
    bm.textContent = mOn ? "♪ Nhạc: Bật" : "♪ Nhạc: Tắt";
    bm.classList.toggle("active", mOn);
  }
}

function showTitleScreen() {
  state.screen = "title";
  lowerScope();
  applyThermalVisuals(false);
  document.body.classList.add("in-menu");
  titleScreen.classList.remove("hidden");
  selectScreen.classList.remove("show");
  document.getElementById("notebook-modal").classList.remove("show");
  document.getElementById("ending-modal").classList.remove("show");
  mobOverlay.classList.remove("show", "show-card", "cracked");
}

function showSelectScreen(focusStage = null) {
  state.screen = "select";
  if (focusStage) state.selectTabStage = focusStage;
  lowerScope();
  applyThermalVisuals(false);
  document.body.classList.add("in-menu");
  titleScreen.classList.add("hidden");
  selectScreen.classList.add("show");
  document.getElementById("notebook-modal").classList.remove("show");
  document.getElementById("ending-modal").classList.remove("show");
  mobOverlay.classList.remove("show", "show-card", "cracked");
  renderMissionSelect();
}

function renderMissionSelect() {
  const wrongCnt = progress.wrong.length;
  const btnWrong = document.getElementById("btn-review-wrong");
  btnWrong.textContent = `🎯 Ôn câu sai (${wrongCnt})`;
  btnWrong.style.opacity = wrongCnt > 0 ? "1" : "0.55";

  // Strictly lock Ending Finale until ALL 30/30 missions are won!
  const btnEnd = document.getElementById("btn-show-ending");
  const unlocked = isCampaignFullyCleared();
  if (btnEnd) {
    btnEnd.disabled = !unlocked;
    btnEnd.classList.toggle("btn-locked-ending", !unlocked);
    btnEnd.textContent = unlocked
      ? "🎬 Xem kết phim 007"
      : `🔒 Kết phim (${progress.done.length}/${QUESTIONS.length})`;
    btnEnd.title = unlocked
      ? "Xem lại màn kết chiến dịch 007"
      : "Chiến thắng đủ 30/30 nhiệm vụ để mở khóa ảnh kết phim!";
  }

  stageTabsEl.innerHTML = "";
  [1, 2, 3].forEach((sid) => {
    const sm = STAGE_META[sid];
    const stageQs = QUESTIONS.filter((q) => q.stage === sid);
    const doneInStage = stageQs.filter((q) => progress.done.includes(q.id)).length;
    const btn = document.createElement("button");
    btn.className = `stage-tab ${state.selectTabStage === sid ? "active" : ""}`;
    btn.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
        <span style="font-size:11px; font-weight:900; letter-spacing:0.1em; color:${sm.accent};">${sm.code} · ${sm.distanceM}m · KÍNH ${sm.zoom}×</span>
        <span style="font-size:11px; font-weight:800; color:#9be7c7;">${doneInStage}/${stageQs.length} ✓</span>
      </div>
      <div style="font-size:15.5px; font-weight:900; color:#fff;">${sm.country} · ${sm.title}</div>
      <div style="font-size:11px; color:#b8c7d9; margin-top:3px;">${sm.subtitle} · 🚗 1 Ô tô · 🚤 1 Thuyền</div>
      <div style="font-size:10.5px; color:#ffe5ad; margin-top:5px;">🔫 ${sm.gunLabel} · ${sm.targetCount} mục tiêu · ⏱ ${sm.timeLimit}s</div>
    `;
    btn.onclick = () => { state.selectTabStage = sid; renderMissionSelect(); };
    stageTabsEl.appendChild(btn);
  });

  missionGridEl.innerHTML = "";
  QUESTIONS.filter((q) => q.stage === state.selectTabStage).forEach((q) => {
    const tm = TIME_META[q.timeOfDay] || TIME_META.morning;
    const wp = WEAPONS[q.weaponId];
    const isDone = progress.done.includes(q.id);
    const isWrong = progress.wrong.includes(q.id);
    const card = document.createElement("button");
    card.className = `mission-card ${isDone ? "done" : ""} ${q.specialPharaoh ? "special-pharaoh" : ""}`;
    card.innerHTML = `
      <div class="m-top">
        <span style="color:var(--gold-bright);">CÂU ${String(q.id).padStart(2, "0")}</span>
        <span>${isDone ? "✅ Đã qua" : isWrong ? "⚠️ Cần ôn" : "○ Chưa chơi"}</span>
      </div>
      <div style="font-size:12px; font-weight:800; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">📍 ${q.landmarkName}</div>
      <div class="m-meta">
        <span class="m-chip">${tm.icon} ${tm.label}</span>
        <span class="m-chip">${wp.badge}</span>
        ${q.chaseMode === "car" ? `<span class="m-chip" style="background:rgba(239,68,68,0.28); color:#fecaca; font-weight:800;">🚗 Trên cầu bắn Ô tô</span>` : ""}
        ${q.chaseMode === "boat" ? `<span class="m-chip" style="background:rgba(14,165,233,0.28); color:#bae6fd; font-weight:800;">🚤 Trên cầu bắn Thuyền</span>` : ""}
        ${q.specialPharaoh ? `<span class="m-chip" style="background:rgba(245,196,78,0.28); color:#ffe699; font-weight:800;">👑 Pharaoh đội mồ!</span>` : ""}
      </div>
      <div style="font-size:11.5px; color:#d2dce8; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" class="hanzi" lang="zh-Hans">${q.a}</div>
    `;
    card.onclick = () => {
      reviewQueue = null;
      audio.unlock();
      audio.playSpyBeep();
      startMission(q.id - 1);
    };
    missionGridEl.appendChild(card);
  });
}

function openGlossaryModal() {
  const body = document.getElementById("glossary-body");
  const coreWords = QUESTIONS.map((q) => ({ id: q.id, word: q.answer, stage: q.stage }));
  body.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;">
      <span class="eyebrow" style="color:#216542;">📖 SỔ TAY 30 TỪ VỰNG BÀI 07 (29 TỪ MỚI + 埃及)</span>
      <button id="btn-close-gloss" style="border:none; background:#1b2e26; color:#ffe6aa; border-radius:8px; padding:5px 11px; font-family:var(--font-vi); font-size:12px; font-weight:800; cursor:pointer;">✕ Đóng</button>
    </div>
    <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(260px, 1fr)); gap:8px;">
      ${coreWords.map(({ id, word, stage }) => {
        const g = GLOSSARY[word] || ["", "", ""];
        const isDone = progress.done.includes(id);
        return `
          <div style="padding:8px 10px; border-radius:9px; background:rgba(27,48,39,0.07); border:1px solid rgba(27,48,39,0.16); font-size:12.5px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span><strong class="hanzi" lang="zh-Hans" style="font-size:17px;">${word}</strong> · <i>${g[0]}</i></span>
              <span style="font-size:10.5px; font-weight:800; color:${isDone ? "#1c7a4d" : "#7c6138"};">M${stage}·#${String(id).padStart(2, "0")} ${isDone ? "✓" : ""}</span>
            </div>
            <div style="margin-top:2px; font-weight:600;">${g[1]}</div>
            <div style="margin-top:2px; font-size:11.5px; color:#3d5448;" class="hanzi" lang="zh-Hans">${g[2]}</div>
          </div>
        `;
      }).join("")}
    </div>
  `;
  document.getElementById("glossary-modal").classList.add("show");
  document.getElementById("btn-close-gloss").onclick = () => document.getElementById("glossary-modal").classList.remove("show");
}

function openEndingModal() {
  // Strictly locked until the player has won ALL 30/30 missions!
  if (!isCampaignFullyCleared()) return;
  document.getElementById("notebook-modal").classList.remove("show");
  selectScreen.classList.remove("show");
  const doneCount = progress.done.length;
  const reviewIds = Array.from(new Set([...progress.wrong, ...progress.wrongHistory]))
    .filter((id) => id >= 1 && id <= QUESTIONS.length)
    .sort((a, b) => a - b);
  const reviewHtml = reviewIds.length > 0
    ? reviewIds.map((id) => {
        const q = QUESTIONS[id - 1];
        return `<span style="display:inline-block; margin:1px 3px 1px 0; padding:1px 7px; border-radius:6px; background:rgba(234,184,106,0.16); border:1px solid rgba(234,184,106,0.38);">Câu ${String(id).padStart(2, "0")} · <strong class="hanzi" lang="zh-Hans" style="color:#ffe49c;">${q.answer}</strong></span>`;
      }).join(" ")
    : `<span style="color:#7ef0c2; font-weight:700;">Không có bài sai — xuất sắc 100%!</span>`;

  document.getElementById("ending-stats").innerHTML = `
    <div class="st-row"><span class="st-lbl">Tiến độ:</span><span><strong>${doneCount}/${QUESTIONS.length}</strong> nhiệm vụ đã hoàn thành (Việt Nam · Hoa Kỳ · Ai Cập)</span></div>
    <div class="st-row" style="margin-top:5px;"><span class="st-lbl">Từ vựng cần ôn · Bài sai:</span><span>${reviewHtml}</span></div>
  `;
  document.getElementById("ending-modal").classList.add("show");
}

document.getElementById("btn-start-play").onclick = () => {
  audio.unlock();
  audio.playSpyBeep();
  reviewQueue = null;
  const nextQ = QUESTIONS.findIndex((q) => !progress.done.includes(q.id));
  startMission(nextQ >= 0 ? nextQ : 0);
};
document.getElementById("btn-open-select").onclick = () => { audio.unlock(); showSelectScreen(currentQ().stage); };
document.getElementById("btn-open-glossary").onclick = () => { audio.unlock(); openGlossaryModal(); };
document.getElementById("btn-title-music").onclick = () => { audio.toggleMusic(); syncAudioButtons(); };
document.getElementById("btn-back-title").onclick = showTitleScreen;
document.getElementById("btn-show-ending").onclick = () => {
  if (!isCampaignFullyCleared()) return;
  audio.unlock();
  openEndingModal();
};
document.getElementById("btn-review-wrong").onclick = startWrongReview;
document.getElementById("btn-end-select").onclick = () => showSelectScreen(3);
document.getElementById("btn-end-home").onclick = showTitleScreen;
document.getElementById("btn-brand-home").onclick = showTitleScreen;

function startWrongReview() {
  if (progress.wrong.length === 0) return;
  audio.unlock();
  audio.playSpyBeep();
  reviewQueue = progress.wrong.map((id) => id - 1);
  startMission(reviewQueue[0]);
}

// ============================================================
// QUESTION SELECTOR (30 UNIQUE LANDMARKS — NO MANUAL WEAPON SELECT!)
// ============================================================
[1, 2, 3].forEach((sid) => {
  const sm = STAGE_META[sid];
  const og = document.createElement("optgroup");
  og.label = `${sm.code} · ${sm.country} (${sm.zoom}×)`;
  QUESTIONS.filter((q) => q.stage === sid).forEach((q) => {
    const opt = document.createElement("option");
    opt.value = String(q.id - 1);
    const tm = TIME_META[q.timeOfDay];
    opt.textContent = `Câu ${String(q.id).padStart(2, "0")} · ${q.landmarkName} ${tm.icon}`;
    og.appendChild(opt);
  });
  qSelect.appendChild(og);
});
qSelect.onchange = () => { reviewQueue = null; startMission(Number(qSelect.value)); };

// ============================================================
// THOUGHT BUBBLES (ONLY GANGSTER TARGETS IN SCOPE; AT NIGHT REQUIRES IR ON!)
// ============================================================
function rebuildThoughtBubbles() {
  thoughtLayer.innerHTML = "";
  thoughtEls = candidates.map((_, i) => {
    const el = document.createElement("div");
    el.className = "thought-bubble hanzi";
    el.setAttribute("lang", "zh-Hans");
    el.textContent = state.words[i] || "";
    thoughtLayer.appendChild(el);
    return el;
  });
}

const tmpHead = new THREE.Vector3();
function updateThoughtBubbles(lockedIdx) {
  // On pitch-black night missions, Hanzi signatures appear ONLY after turning ON Infrared (IR)!
  const nightDarkBlocked = world.isNight() && !state.irMode;
  if (state.phase !== "scope" || nightDarkBlocked) {
    thoughtLayer.classList.remove("show");
    return;
  }
  thoughtLayer.classList.add("show");
  const w = window.innerWidth, h = window.innerHeight;
  const cx = w * 0.5, cy = h * 0.5;
  const lensR = Math.min(w, h) * 0.44;
  const visibleItems = [];
  candidates.forEach((actor, idx) => {
    const el = thoughtEls[idx];
    if (!el) return;
    actor.getHeadAnchorWorld(tmpHead);
    tmpHead.project(camera);
    const sx = (tmpHead.x * 0.5 + 0.5) * w;
    const sy = (-tmpHead.y * 0.5 + 0.5) * h - 12;
    const distFromCenter = Math.hypot(sx - cx, sy - cy);
    if (tmpHead.z > 1 || distFromCenter > lensR - 14) {
      if (el._c_disp !== "none") { el._c_disp = "none"; el.style.display = "none"; }
    } else {
      const text = state.words[idx] || "";
      const estW = Math.max(66, text.length * 28 + 30);
      visibleItems.push({ el, idx, x: sx, y: sy, w: estW, h: 52, text });
    }
  });
  // Bulletproof 8-Pass 2D Anti-Overlap + Circular Scope Clamp:
  // Guarantees Hanzi bubbles NEVER stack, hide behind each other, or clip outside the lens!
  for (let pass = 0; pass < 8; pass++) {
    for (let i = 0; i < visibleItems.length; i++) {
      for (let j = i + 1; j < visibleItems.length; j++) {
        const a = visibleItems[i], b = visibleItems[j];
        const minW = (a.w + b.w) * 0.5 + 18;
        const minH = (a.h + b.h) * 0.5 + 14;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        if (Math.abs(dx) < minW && Math.abs(dy) < minH) {
          const ovX = minW - Math.abs(dx);
          const ovY = minH - Math.abs(dy);
          if (ovX <= ovY * 1.45) {
            const sgn = dx >= 0 ? 1 : -1;
            const px = ovX * 0.54 * sgn;
            a.x -= px; b.x += px;
          } else {
            const sgn = dy >= 0 ? 1 : -1;
            const py = ovY * 0.54 * sgn;
            a.y -= py; b.y += py;
          }
        }
      }
    }
    // Keep every separated bubble safely inside the circular scope glass!
    const maxR = Math.max(80, lensR - 48);
    for (let i = 0; i < visibleItems.length; i++) {
      const it = visibleItems[i];
      const rx = it.x - cx, ry = it.y - cy;
      const d = Math.hypot(rx, ry);
      if (d > maxR) {
        it.x = cx + (rx / d) * maxR;
        it.y = cy + (ry / d) * maxR;
      }
    }
  }
  // PERF: move bubbles with a GPU-composited transform (no layout / repaint per frame) and only touch text/classes on change
  visibleItems.forEach((it) => {
    const el = it.el;
    const locked = it.idx === lockedIdx;
    if (el._c_disp !== "flex") { el._c_disp = "flex"; el.style.display = "flex"; }
    if (el._c_txt !== it.text) { el._c_txt = it.text; el.textContent = it.text; }
    if (el._c_locked !== locked) { el._c_locked = locked; el.classList.toggle("locked", locked); }
    el.style.transform = `translate3d(${it.x.toFixed(1)}px, ${it.y.toFixed(1)}px, 0) translate(-50%, ${locked ? -106 : -100}%) scale(${locked ? 1.08 : 1})`;
  });
}

// ============================================================
// MISSION & LANDMARK SWITCHER (30 UNIQUE LANDMARKS + AUTO-ASSIGNED WEAPON)
// ============================================================
function renderDialogue(filled = false) {
  const q = currentQ();
  const sm = currentStage();
  const tm = TIME_META[q.timeOfDay] || TIME_META.morning;
  document.getElementById("brief-eyebrow").textContent =
    `Câu ${String(q.id).padStart(2, "0")}/${QUESTIONS.length} · ${q.landmarkName} · ${q.chaseMode === "car" ? "TRÊN CẦU · Ô TÔ" : q.chaseMode === "boat" ? "TRÊN CẦU · THUYỀN" : "Cự ly " + sm.distanceM + "m"} · Kính ${sm.zoom}× · ${tm.icon} ${tm.label}`;
  const formatLine = (txt) => txt.replace(/（\s*）/g, `<span class="blank">${filled ? q.answer : "　"}</span>`);
  document.getElementById("dlg-a").innerHTML = formatLine(q.a);
  document.getElementById("dlg-b").innerHTML = formatLine(q.b);
}

function updateIRButtonUI() {
  const needIR = world.isNight() && !state.irMode;
  btnToggleIR.classList.toggle("ir-on", state.irMode);
  btnToggleIR.classList.toggle("ir-prompt", needIR);
  btnToggleIR.textContent = state.irMode ? "🟢 IR: BẬT (N)" : needIR ? "🌙 BẬT IR (N)!" : "🌙 IR (N)";
  document.getElementById("scope-outer-ring").setAttribute("stroke", state.irMode ? "#38e8d2" : "#8d7c5c");
}

function toggleInfraredMode(forceVal = null) {
  state.irMode = forceVal !== null ? !!forceVal : !state.irMode;
  updateIRButtonUI();
  if (forceVal === null) audio.playInfraredToggle(state.irMode);
}
btnToggleIR.onclick = (e) => { e.stopPropagation(); toggleInfraredMode(); };

async function ensureStagePopulation(stageId) {
  if (loadedStageId === stageId && candidates.length > 0) return;
  allActors.forEach((a) => a.dispose());
  const pop = await createStagePopulation(scene, stageId);
  candidates = pop.candidates;
  bgNpcs = pop.bgNpcs;
  allActors = pop.all;
  allHitMeshes = allActors.flatMap((a) => a.hitMeshes);
  loadedStageId = stageId;
}

let missionLoadSeq = 0;
async function startMission(idx, shuffleOpts = true) {
  const seq = ++missionLoadSeq;
  const total = QUESTIONS.length;
  state.qIndex = ((idx % total) + total) % total;
  const q = currentQ();
  const sm = STAGE_META[q.stage];
  const tm = TIME_META[q.timeOfDay] || TIME_META.morning;
  const wp = WEAPONS[q.weaponId] || WEAPONS.vn_firefly;

  state.screen = "play";
  document.body.classList.remove("in-menu", "scoped", "bullettime", "mob-attack", "pharaoh-cam", "peek-brief");
  titleScreen.classList.add("hidden");
  selectScreen.classList.remove("show");
  document.getElementById("notebook-modal").classList.remove("show");
  document.getElementById("ending-modal").classList.remove("show");
  document.getElementById("bt-bar").classList.remove("show");
  mobOverlay.classList.remove("show", "show-card", "cracked");

  // Keep guide permanently gone once read!
  if (state.guideDismissed) introGuide.classList.add("hidden");

  // Switch unique 3D Landmark Scene FIRST so getActiveOptics() reads the new scene's camera immediately!
  world.setMissionScene(q);
  const opt = getActiveOptics(q);
  if (opt.isChase) wildlife.setLandmark("none", false);
  else wildlife.setLandmark(q.landmarkId, tm.isNight);
  await ensureStagePopulation(q.stage);
  if (seq !== missionLoadSeq) return;
  audio.setStage(q.stage);

  // Auto-assign mission weapon/bullet (evenly distributed across all 30 missions, not user-pickable!)
  state.weaponId = q.weaponId;
  document.getElementById("weapon-strip").textContent = `🔫 ${wp.gunName} · ${wp.badge} (${wp.ammoName})`;

  // IMPORTANT: On night missions, IR starts OFF so player experiences pitch darkness & MUST press N / IR button!
  toggleInfraredMode(false);
  applyThermalVisuals(false);

  const opts = [...q.options];
  if (shuffleOpts) {
    for (let i = opts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [opts[i], opts[j]] = [opts[j], opts[i]];
    }
  }
  state.words = opts;
  rebuildThoughtBubbles();
  qSelect.value = String(state.qIndex);

  // Position sniper vantage (exact reference-photo 3D camera, long-range perch, OR 3D overpass bridge!)
  const aspectPad = window.innerWidth / Math.max(1, window.innerHeight) < 1.28 ? 1.06 : 1.0;
  state.sniperPos.set(opt.camPos[0], opt.camPos[1], (opt.isChase || opt.isPhotoRef3D) ? opt.camPos[2] : opt.camPos[2] * aspectPad);
  const sc = world.getSceneCameras();
  if (sc && sc.orbitTarget) {
    state.orbitTarget.set(...sc.orbitTarget);
    state.orbitDist = sc.orbitDist || 16.5;
  } else {
    state.orbitTarget.set(0, 1.5, -1.0);
    state.orbitDist = 11.5;
  }
  setCamMode("sniper");
  state.phase = "read";
  state.timeLimit = opt.timeLimit;
  state.timeLeft = opt.timeLimit;
  state.alarmPulse = 0;
  state.breath = 1.0;
  state.breathCooldown = 0;
  state.holdingBreath = false;
  state.isSteady = false;
  state.fov = computeBaseFov(opt);
  state.targetFov = computeBaseFov(opt);
  state.yaw = 0; state.yawVel = 0; state.pitchVel = 0;
  state.targetYaw = 0;
  state.pitch = opt.basePitch;
  state.targetPitch = opt.basePitch;

  cleanupBulletTime();
  mobState = null;
  pharaohState = null;
  lastUrgentBeepSec = 11;
  if (chaseAlertEl) chaseAlertEl.classList.remove("show");
  comicHits.innerHTML = "";
  const stOverrides = world.getNpcStationOverrides();
  candidates.forEach((a, i) => a.setCustomStations(stOverrides?.targets?.[i] || null));
  bgNpcs.forEach((a, i) => a.setCustomStations(stOverrides?.civilians?.[i] || null));
  allActors.forEach((a) => a.resetActor());
  bgNpcs.forEach((c) => c.setHiddenForChase(opt.isChase));
  if (opt.isChase) {
    vignettes.clear();
    carChase.setupMission(q, candidates, state.words);
    carChase.update(0.016, 0, state.timeLeft, state.timeLimit);
  } else {
    carChase.clear();
    vignettes.setupMission(q, candidates);
  }

  document.getElementById("hud-stage-sub").textContent = `${sm.country} · ${q.landmarkName}`;
  document.getElementById("loc-tag").textContent = opt.isChase
    ? `${sm.code} · ĐỨNG TRÊN CẦU NHẮM XUỐNG · ${q.vehicleCount || 1} ${q.chaseMode === "boat" ? "THUYỀN CAO TỐC" : "XE Ô TÔ"} · KÍNH ${sm.zoom}×`
    : `${sm.code} · ${sm.country.toUpperCase()} · CỰ LY ${sm.distanceM}m · KÍNH ${sm.zoom}× · ${tm.icon} ${tm.label.toUpperCase()}`;
  document.getElementById("scene-h1").textContent = q.landmarkName;
  document.getElementById("btn-open-scope").textContent = opt.isChase
    ? `Mở kính ${sm.zoom}× · Đón đầu ${q.chaseMode === "boat" ? "thuyền" : "xe"} (Z)`
    : `Mở kính ${sm.zoom}× · ${sm.distanceM}m (Z)`;
  if (scopeDistSvg) scopeDistSvg.textContent = opt.isChase ? `CẦU · ${sm.zoom}×` : `${sm.distanceM}m · ${sm.zoom}×`;
  scopeLayer.classList.remove("show", "toggle-mode");
  renderDialogue(false);
  updateCountdownDisplay();
  prewarmGPU();
}

// SMOOTHNESS: upload every texture and compile every shader of the new scene right after it is built
// (in the background where the browser supports parallel shader compile), instead of on the first frame
// each object/texture appears -> no hitch the first time you scope onto a statue or NPC.
let prewarmBusy = false;
function prewarmGPU() {
  if (prewarmBusy) return;
  prewarmBusy = true;
  try {
    const seen = new Set();
    scene.traverse((o) => {
      const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      mats.forEach((m) => {
        for (const k in m) {
          const v = m[k];
          if (v && v.isTexture && !seen.has(v) && v.image && !v.isRenderTargetTexture) { seen.add(v); renderer.initTexture(v); }
        }
      });
    });
  } catch (_) {}
  const done = () => { prewarmBusy = false; };
  if (renderer.compileAsync) renderer.compileAsync(scene, camera).then(done, done);
  else { try { renderer.compile(scene, camera); } catch (_) {} done(); }
}

// ============================================================
// MANUAL SCOPE AIMING, RAYCASTING & COUNTDOWN
// ============================================================
const clockTxt = document.getElementById("clock-txt");
const timerFill = document.getElementById("timer-fill");
const briefTimerRow = document.getElementById("brief-timer-row");

let lastCountdownKey = "";
function updateCountdownDisplay() {
  const secs = Math.max(0, Math.ceil(state.timeLeft));
  const pct = Math.max(0, (state.timeLeft / state.timeLimit) * 100);
  const cdKey = `${secs}|${pct.toFixed(1)}`;
  if (cdKey === lastCountdownKey) return;
  lastCountdownKey = cdKey;
  clockTxt.textContent = `⏱ ${secs} s`;
  timerFill.style.width = `${pct}%`;
  timerFill.style.background = secs <= 8 ? "#dc2626" : secs <= 15 ? "#ea580c" : "#c58832";
  briefTimerRow.classList.toggle("warn", secs <= 15 && secs > 8);
  briefTimerRow.classList.toggle("danger", secs <= 8);

  scopeTimerEl.textContent = `⏱ ${secs}s`;
  scopeTimerEl.classList.toggle("warn", secs <= 15 && secs > 8);
  scopeTimerEl.classList.toggle("danger", secs <= 8);
}

const raycaster = new THREE.Raycaster();
function raycastScopeCenter() {
  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
  const hits = raycaster.intersectObjects(allHitMeshes, false);
  if (hits.length > 0) {
    const { actorIndex, hitZone } = hits[0].object.userData;
    return { actorIndex, hitZone, point: hits[0].point.clone(), dist: hits[0].distance };
  }
  let bestIdx = -1, bestScreenDist = 0.048;
  const wPos = new THREE.Vector3();
  allActors.forEach((a, i) => {
    a.getHeadAnchorWorld(wPos);
    wPos.y -= 0.42;
    wPos.project(camera);
    if (wPos.z < 1) {
      const d = Math.hypot(wPos.x, wPos.y);
      if (d < bestScreenDist) { bestScreenDist = d; bestIdx = i; }
    }
  });
  if (bestIdx >= 0) {
    const a = allActors[bestIdx];
    const pt = a.getHeadAnchorWorld(new THREE.Vector3());
    pt.y -= 0.42;
    return { actorIndex: bestIdx, hitZone: "CHEST", point: pt, dist: camera.position.distanceTo(pt) };
  }
  const far = new THREE.Vector3();
  const missDist = Math.max(24, state.sniperPos.length());
  raycaster.ray.at(missDist, far);
  return { actorIndex: -1, hitZone: null, point: far, dist: missDist };
}

function enterScope(toggleMode = true) {
  if (state.screen !== "play" || (state.phase !== "read" && state.phase !== "scope")) return;
  if (state.camMode !== "sniper") setCamMode("sniper");
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  dismissGuidePermanently();

  const opt = getActiveOptics();
  state.phase = "scope";
  state.scopeToggleMode = toggleMode;
  state.inCancel = false;
  cancelZone.classList.remove("hot");
  state.targetFov = opt.scopeFov;

  document.body.classList.add("scoped");
  scopeLayer.classList.toggle("toggle-mode", toggleMode);
  scopeLayer.classList.add("show");
  updateIRButtonUI();
  audio.setScoped(true);
  audio.playScopeOpen(state.irMode);
}

function lowerScope() {
  if (state.phase !== "scope") return;
  const opt = getActiveOptics();
  state.phase = "read";
  state.scopeToggleMode = false;
  state.holdingBreath = false;
  state.isSteady = false;
  state.inCancel = false;
  state.targetFov = computeBaseFov(opt);
  state.targetYaw = 0;
  state.targetPitch = opt.basePitch;
  applyThermalVisuals(false);
  allActors.forEach((a) => a.setHighlighted(false));
  document.body.classList.remove("scoped", "peek-brief");
  scopeLayer.classList.remove("show", "toggle-mode");
  cancelZone.classList.remove("hot");
  btnBreath.classList.remove("holding");
  audio.setScoped(false);
}

function checkCancelZone(clientX, clientY) {
  const cr = cancelZone.getBoundingClientRect();
  state.inCancel = clientY >= cr.top - 12 && clientX >= cr.left - 24 && clientX <= cr.right + 24;
  cancelZone.classList.toggle("hot", state.inCancel);
}

// ============================================================
// WEAPON FIRING, BULLET-TIME, QUESTION 26 PHARAOH RISING FROM TOMB & MOB BEATING
// ============================================================
function cleanupBulletTime() {
  if (!bulletState) return;
  scene.remove(bulletState.dartGroup);
  if (bulletState.impactFX) bulletState.impactFX.dispose();
  bulletState = null;
}

const STUNT_LABELS = {
  HEAD: "Trúng ĐẦU — Nổ tung thành cơn bão chữ Hán rực rỡ!",
  CHEST: "Trúng TIM — Ôm chặt ngực khụy gối rồi đổ sấp trên mặt đất!",
  STOMACH: "Trúng TIM / NGỰC — Khụy gối rồi đổ gục nằm sấp xuống đất!",
  LEG: "Trúng CHÂN — Ôm chân nhảy lò cò thật cao cực hài hước!"
};

function fireShot() {
  if (state.phase !== "scope") return;
  const hit = raycastScopeCenter();
  const q = currentQ();
  const isCandidateHit = hit.actorIndex >= 0 && hit.actorIndex < candidates.length;
  const isCivilianHit = hit.actorIndex >= candidates.length;
  const pickedWord = isCandidateHit ? state.words[hit.actorIndex] : "";
  const isWin = isCandidateHit && pickedWord === q.answer;
  // Exact user rule: HEADSHOT ALWAYS explodes into Hanzi; CHEST/HEART kneels & falls prone; LEG hops super high!
  const shouldExplode = hit.hitZone === "HEAD" || state.fxMode === "explode";

  state.phase = "bullettime";
  state.holdingBreath = false;
  state.isSteady = false;
  btnBreath.classList.remove("holding");
  applyThermalVisuals(false);
  allActors.forEach((a) => a.setHighlighted(false));
  document.body.classList.remove("scoped", "peek-brief");
  document.body.classList.add("bullettime");
  scopeLayer.classList.remove("show", "toggle-mode");
  thoughtLayer.classList.remove("show");
  cancelZone.classList.remove("hot");
  audio.setScoped(false);

  state.flash = 0.44;
  state.recoilPitch = 0.026;
  if (navigator.vibrate) navigator.vibrate(45);
  audio.playWeaponFire(state.weaponId);

  const sm = currentStage();
  const start = state.sniperPos.clone().add(new THREE.Vector3(0.08, -0.18, -0.85));
  const end = hit.point.clone();
  const mid = start.clone().lerp(end, 0.5);
  mid.y += Math.max(0.55, sm.distanceM * 0.0014);
  const path = new THREE.QuadraticBezierCurve3(start, mid, end);

  const dartGroup = createWeaponProjectile(state.weaponId);
  adoptProjectileLights(dartGroup);
  scene.add(dartGroup);

  bulletState = {
    path, dartGroup, impactFX: null, t: 0,
    flyDur: isWin ? (1.12 + sm.flyDur * 0.45) : isCivilianHit ? 0.62 : 0.48,
    reactDur: isWin ? (q.specialPharaoh ? 1.35 : 2.65) : isCivilianHit ? 1.65 : 0.15,
    impacted: false, hit, pickedWord, isCandidateHit, isCivilianHit, isWin, shouldExplode, weaponId: state.weaponId, civMode: ""
  };

  if (isWin) {
    markDone(q.id);
    const wp = WEAPONS[state.weaponId];
    document.getElementById("bt-title").textContent = "任务完成";
    document.getElementById("bt-sub").textContent = shouldExplode
      ? `BÙM! [${wp.badge}] Trúng chuẩn “${pickedWord}” — Nổ tung thành bão Hán tự!`
      : `[${wp.badge}] ${STUNT_LABELS[hit.hitZone] || "Đã hạ mục tiêu chuẩn xác!"}`;
    document.getElementById("bt-bar").classList.add("show");
  }
}

// SPECIAL QUESTION 26: REAL SKELETAL DESICCATED MUMMY PHARAOH SITTING UP INSIDE THE GREAT PYRAMID!
function startQuestion26PharaohCutscene() {
  cleanupBulletTime();
  state.phase = "pharaoh_cam";
  document.body.classList.remove("bullettime");
  document.body.classList.add("pharaoh-cam");

  audio.playPharaohChord();
  document.getElementById("bt-title").textContent = "法老从金字塔里坐起，摇了摇头……";
  document.getElementById("bt-sub").textContent =
    "👑 Xác ướp khô ông Pharaoh ngồi dậy từ trong quan tài đá Đại Kim tự tháp Giza, nghiêm nghị lắc đầu đúng một cái!";
  document.getElementById("bt-bar").classList.add("show");

  pharaohState = { t: 0, dur: 4.1 };
}

const COMIC_WORDS = ["BỐP!", "CHÁT!", "HỰ!", "Á ĐÙ!"];
function spawnComicPop(text, xPct, yPct, rotDeg) {
  const el = document.createElement("div");
  el.className = "comic-pop"; el.textContent = text;
  el.style.left = `${xPct}%`; el.style.top = `${yPct}%`; el.style.setProperty("--rot", `${rotDeg}deg`);
  comicHits.appendChild(el);
  setTimeout(() => el.remove(), 700);
}

function startMobBeatingCutscene(hit, pickedWord, isCandidateHit, reasonType = "shot") {
  cleanupBulletTime();
  lowerScope();
  document.getElementById("bt-bar").classList.remove("show");
  if (chaseAlertEl) chaseAlertEl.classList.remove("show");
  state.alarmPulse = 1.0;
  document.body.classList.remove("bullettime", "scoped", "peek-brief");
  document.body.classList.add("mob-attack");

  // Wrong answer, hitting a civilian NPC, OR running out of time ALL record the mission as wrong!
  if ((reasonType === "shot" && isCandidateHit) || reasonType === "civilian" || reasonType === "timeout") {
    markWrong(currentQ().id);
  }

  // On Highway/Water Bridge Chase missions, go straight to urgent Fail Card (no foot mob on freeway/ocean!)
  if (currentQ().chaseMode) {
    mobState = { t: 0, beatStarted: true, beatT: 9, punchCount: 4, shakeAmt: 0, camTargetPos: state.sniperPos.clone(), hit, pickedWord, isCandidateHit, reasonType };
    comicHits.innerHTML = "";
    mobOverlay.classList.remove("cracked");
    mobOverlay.classList.add("show");
    finishMobFailCard();
    return;
  }

  state.phase = "mob_beating";
  const camTargetPos = new THREE.Vector3(0, 1.56, 6.2);
  const fanSlots = [
    new THREE.Vector3(-1.35, 0, 5.05), new THREE.Vector3(-0.45, 0, 4.65),
    new THREE.Vector3(0.45, 0, 4.65), new THREE.Vector3(1.35, 0, 5.05)
  ];
  candidates.forEach((suspect, i) => {
    const slot = candidates.length === 3
      ? [new THREE.Vector3(-0.98, 0, 4.92), new THREE.Vector3(0, 0, 4.65), new THREE.Vector3(0.98, 0, 4.92)][i]
      : fanSlots[i % fanSlots.length];
    suspect.triggerMobAttack(slot);
  });
  bgNpcs.forEach((npc) => npc.triggerPanic(hit?.point || new THREE.Vector3(0, 0, 0)));

  mobState = { t: 0, beatStarted: false, beatT: 0, punchCount: 0, shakeAmt: 0, camTargetPos, hit, pickedWord, isCandidateHit, reasonType };
  comicHits.innerHTML = "";
  mobOverlay.classList.remove("show-card", "cracked");
  mobOverlay.classList.add("show");
}

function finishMobFailCard() {
  if (!mobState || state.phase === "result") return;
  const { hit, pickedWord, isCandidateHit, reasonType } = mobState;
  state.phase = "result";
  state.alarmPulse = 0.6;
  const reason = document.getElementById("fail-reason");
  const cm = currentQ().chaseMode;
  const vehName = cm === "boat" ? "Đoàn thuyền mục tiêu" : "Đoàn ô tô mục tiêu";
  if (reasonType === "timeout") {
    reason.textContent = cm
      ? `⏱ Hết giờ! ${vehName} đã lao vụt qua gầm cầu tẩu thoát — tính như chọn sai đáp án!`
      : "⏱ Hết giờ lựa chọn! Vị trí mật vụ bị lộ — tính như chọn sai, đám đầu gấu lập tức ập lên hội đồng!";
  } else if (!hit || hit.actorIndex < 0) {
    reason.textContent = cm
      ? `Bạn bắn trượt ${cm === "boat" ? "xuống mặt nước" : "xuống mặt đường cao tốc"}! ${vehName} rồ ga tẩu thoát mất rồi — hãy căn tốc độ và thử lại!`
      : "Bạn bắn trượt! Tiếng súng làm lộ vị trí — bọn đầu gấu lập tức quay lại hội đồng tơi bời.";
  } else if (!isCandidateHit || reasonType === "civilian") {
    reason.textContent = "😱 Bạn bắn nhầm dân thường vô tội (nhảy dựng la làng / thủng lỗ hoạt hình)! Nhiệm vụ thất bại — tính như chọn câu sai.";
  } else {
    const g = GLOSSARY[pickedWord];
    const meaning = g ? ` (${g[0]} · ${g[1]})` : "";
    reason.innerHTML = `Bạn bắn nhầm chữ <strong class="hanzi" lang="zh-Hans" style="color:#ffe4ab;">${pickedWord}</strong>${meaning}! ${cm ? `${vehName} phát hiện tăng tốc tẩu thoát!` : "Bọn đầu gấu phát hiện ngay và lao lên hội đồng."} ${currentQ().note}`;
  }
  mobOverlay.classList.add("show-card");
}

function advanceAfterWinCutscene() {
  if (state.phase === "bullettime" && bulletState?.isCivilianHit) {
    audio.playResultCue(false);
    startMobBeatingCutscene(bulletState.hit, "", false, "civilian");
    return;
  }
  if (state.phase === "bullettime" && bulletState?.isWin && currentQ().specialPharaoh) {
    startQuestion26PharaohCutscene();
    return;
  }
  if (state.phase === "result") return;
  state.phase = "result";
  document.body.classList.remove("bullettime", "pharaoh-cam");
  document.getElementById("bt-bar").classList.remove("show");
  renderDialogue(true);
  // Auto-display the MIB 007 Ending Finale the instant Mission 30 is won AND all 30/30 missions are cleared
  // (or the exact moment the player wins their final remaining mission to hit 30/30)!
  const shouldAutoShowEnding = isCampaignFullyCleared() && (currentQ().id === QUESTIONS.length || justClearedCampaign);
  justClearedCampaign = false;
  if (shouldAutoShowEnding) {
    openEndingModal();
  } else {
    openNotebook();
  }
}

function openNotebook() {
  const q = currentQ();
  const sm = currentStage();
  const body = document.getElementById("notebook-body");
  const isStageEnd = q.id === 10 || q.id === 20 || q.id === 30;
  const isFinalMission = q.id === QUESTIONS.length;
  const allCleared = isCampaignFullyCleared();
  const remainingCount = Math.max(0, QUESTIONS.length - progress.done.length);

  let nextLabel = `Sang Câu ${String(q.id + 1).padStart(2, "0")} →`;
  if (reviewQueue) {
    const pos = reviewQueue.indexOf(state.qIndex);
    nextLabel = pos >= 0 && pos < reviewQueue.length - 1 ? "Sang câu ôn tiếp →" : "Hoàn tất lượt ôn ✓";
  } else if (isFinalMission) {
    nextLabel = allCleared ? "🎬 Xem kết phim 007 →" : `📂 Còn ${remainingCount} màn chưa xong →`;
  } else if (isStageEnd) {
    nextLabel = `✈️ Bay sang ${STAGE_META[q.stage + 1].country} (Câu ${q.id + 1}) →`;
  }

  const stageBannerText = isFinalMission && !allCleared
    ? `Bạn đã vượt qua Câu 30! Còn ${remainingCount}/${QUESTIONS.length} nhiệm vụ chưa hoàn thành — chiến thắng đủ 30/30 màn để tự động mở khóa ảnh kết phim 007!`
    : sm.endingLine;

  body.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
      <span class="eyebrow" style="color:#216542;">✓ <span class="hanzi" lang="zh-Hans">任务完成</span> · Sổ tay Câu ${String(q.id).padStart(2, "0")}/${QUESTIONS.length}</span>
      <span style="padding:3px 10px; border-radius:999px; background:#141d2b; color:#ffe6aa; font-size:11px; font-weight:800;">${q.landmarkName}</span>
    </div>
    <h2 class="hanzi" lang="zh-Hans">${q.keyPhrase}</h2>
    <p style="margin:6px 0 10px; font-size:14px; line-height:1.58;">${q.note}</p>
    ${isStageEnd ? `<div style="padding:10px 12px; border-radius:10px; background:#141d2b; color:#ffe6aa; font-size:13px; font-weight:700; margin-bottom:10px;">${stageBannerText}</div>` : ""}
    <details open>
      <summary>Pinyin và nghĩa hai lượt thoại</summary>
      <p style="margin:6px 0;"><b>A:</b> <span class="hanzi" lang="zh-Hans">${q.a.replace(/（\s*）/g, `<b>${q.answer}</b>`)}</span><br/><i>${q.aPy}</i><br/>${q.aVi}</p>
      <p style="margin:6px 0 0;"><b>B:</b> <span class="hanzi" lang="zh-Hans">${q.b.replace(/（\s*）/g, `<b>${q.answer}</b>`)}</span><br/><i>${q.bPy}</i><br/>${q.bVi}</p>
    </details>
    <details>
      <summary>Tra nhanh các từ trong câu (<span class="hanzi" lang="zh-Hans">${q.options.join(" · ")}</span>)</summary>
      <ul style="margin:6px 0 0; padding-left:18px; line-height:1.68;">
        ${q.options.map((w) => {
          const g = GLOSSARY[w] || ["", "", ""];
          return `<li><strong class="hanzi" lang="zh-Hans">${w}</strong> · <i>${g[0]}</i> · ${g[1]}. <span class="hanzi" lang="zh-Hans">${g[2]}</span></li>`;
        }).join("")}
      </ul>
    </details>
    <div class="btn-nb-row">
      <button class="btn-nb" id="nb-select" style="background:rgba(27,48,39,0.12); color:#1b3027;">📂 Chọn màn</button>
      <button class="btn-nb" id="nb-retry" style="background:rgba(27,48,39,0.12); color:#1b3027;">Chơi lại câu này</button>
      <button class="btn-nb" id="nb-next" style="background:#141d2b; color:#ffe6aa;">${nextLabel}</button>
    </div>
  `;
  document.getElementById("notebook-modal").classList.add("show");
  document.getElementById("nb-select").onclick = () => showSelectScreen(q.stage);
  document.getElementById("nb-retry").onclick = () => startMission(state.qIndex, true);
  document.getElementById("nb-next").onclick = () => {
    if (reviewQueue) {
      const pos = reviewQueue.indexOf(state.qIndex);
      if (pos >= 0 && pos < reviewQueue.length - 1) startMission(reviewQueue[pos + 1], true);
      else { reviewQueue = null; showSelectScreen(q.stage); }
      return;
    }
    if (isFinalMission) {
      if (allCleared) openEndingModal();
      else showSelectScreen(1);
    } else startMission(state.qIndex + 1, true);
  };
}

// ============================================================
// QUALITY TIER & CONTROLS
// ============================================================
// Adaptive resolution: when the GPU cannot hold ~50 FPS the internal render scale drops in small steps
// (never below 62%), and climbs back once frames are fast again. Keeps scope panning fluid on weak laptops.
const perfGov = { emaMs: 16.7, slowT: 0, fastT: 0, scale: 1.0, ceiling: 1.0, lastDown: -1e9, lastUp: -1e9 };
function applyRenderScale() {
  const dprCap = state.tier === "ULTRA" ? 1.5 : state.tier === "HIGH" ? 1.2 : 1.0;
  const pr = Math.max(0.62, Math.min(window.devicePixelRatio || 1, dprCap) * perfGov.scale);
  if (Math.abs(renderer.getPixelRatio() - pr) < 0.01) return;
  renderer.setPixelRatio(pr);
  renderer.setSize(window.innerWidth, window.innerHeight);
  postFX.resize(window.innerWidth, window.innerHeight);
}
function tunePerformance(frameMs, nowMs) {
  if (document.hidden || state.screen !== "play" || (state.phase !== "read" && state.phase !== "scope")) {
    perfGov.slowT = 0; perfGov.fastT = 0; return;
  }
  const ms = Math.min(100, frameMs);
  perfGov.emaMs += (ms - perfGov.emaMs) * 0.08;
  if (perfGov.emaMs > 21.5) { perfGov.slowT += ms; perfGov.fastT = 0; }
  else if (perfGov.emaMs < 17.8) { perfGov.fastT += ms; perfGov.slowT = 0; }
  else { perfGov.slowT = 0; perfGov.fastT = 0; }

  if (perfGov.slowT > 1200 && perfGov.scale > 0.62 && nowMs - perfGov.lastDown > 1500) {
    // If we just stepped up and immediately got slow again, remember that level as the ceiling.
    if (nowMs - perfGov.lastUp < 6000) perfGov.ceiling = Math.max(0.62, perfGov.scale - 0.1);
    perfGov.scale = Math.max(0.62, +(perfGov.scale - 0.12).toFixed(2));
    perfGov.lastDown = nowMs; perfGov.slowT = 0; perfGov.emaMs = 16.7;
    applyRenderScale();
  } else if (perfGov.fastT > 5000 && perfGov.scale < perfGov.ceiling && nowMs - perfGov.lastDown > 10000) {
    perfGov.scale = Math.min(perfGov.ceiling, +(perfGov.scale + 0.06).toFixed(2));
    perfGov.lastUp = nowMs; perfGov.fastT = 0;
    applyRenderScale();
  }
}

function applyQualityTier(tier) {
  state.tier = tier;
  document.querySelectorAll("#tier-seg button").forEach((b) => b.classList.toggle("on", b.dataset.tier === tier));
  scopeLayer.classList.toggle("mobile-mask", tier === "MOBILE");
  // Manual tier choice = fresh start for the adaptive resolution governor
  perfGov.scale = 1.0; perfGov.ceiling = 1.0; perfGov.slowT = 0; perfGov.fastT = 0; perfGov.emaMs = 16.7;
  // Balanced DPR caps for silky-smooth WebGL framerate with sharp visuals!
  const dprCap = tier === "ULTRA" ? 1.5 : tier === "HIGH" ? 1.2 : 1.0;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, dprCap));
  renderer.setSize(window.innerWidth, window.innerHeight);
  postFX.resize(window.innerWidth, window.innerHeight);
  postFX.bloomPass.enabled = tier === "ULTRA";
  renderer.shadowMap.enabled = tier !== "MOBILE";
}

// ============================================================
// BULLETPROOF GLOBAL RIGHT-CLICK HOLD-TO-SCOPE / DRAG-TO-AIM / RELEASE-TO-FIRE (+ CANCEL ZONE)!
// Bound on window (capture contextmenu) so right-clicking ANYWHERE on screen works 100% reliably!
// ============================================================
let drag = null, rmbAiming = false;
// Aim sensitivity tracks the zoom actually on screen (mouse-wheel zoom included), so the reticle
// moves the same distance across the lens per mouse movement at 5×, 10× and 15×.
function scopeAimScale(opt) {
  const fovNow = Math.max(3.8, Math.min(15, state.phase === "scope" ? Math.min(state.fov, state.targetFov + 0.001) : opt.scopeFov));
  return fovNow / 11.4;
}
window.addEventListener("contextmenu", (e) => {
  if (state.screen === "play") e.preventDefault();
}, { capture: true });

window.addEventListener("pointerdown", (e) => {
  if (state.screen !== "play") return;
  // Right-Click Hold-to-Scope works anywhere outside modals/selects!
  if (e.button === 2 && (state.phase === "read" || state.phase === "scope")) {
    if (e.target.closest(".modal-backdrop.show, select")) return;
    e.preventDefault();
    audio.unlock();
    rmbAiming = true;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    enterScope(false);
    return;
  }
  // Left-click drag only on the 3D canvas itself
  if (e.button === 0 && e.target === renderer.domElement && (state.phase === "read" || state.phase === "scope")) {
    audio.unlock();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }
});

window.addEventListener("pointermove", (e) => {
  if (!drag || drag.id !== e.pointerId || state.screen !== "play") return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.x = e.clientX; drag.y = e.clientY;
  if (state.phase === "scope") {
    const opt = getActiveOptics();
    const zScale = scopeAimScale(opt);
    state.targetYaw = THREE.MathUtils.clamp(state.targetYaw - dx * 0.00118 * zScale, -opt.yawClamp, opt.yawClamp);
    state.targetPitch = THREE.MathUtils.clamp(state.targetPitch - dy * 0.00105 * zScale, opt.pitchMin, opt.pitchMax);
    if (rmbAiming) checkCancelZone(e.clientX, e.clientY);
  } else if (state.camMode === "sidestep" && world.getSceneCameras()?.sideStep && state.phase === "read") {
    const ss = world.getSceneCameras().sideStep;
    const goalPos = new THREE.Vector3(...ss.pos);
    camera.position.lerp(goalPos, Math.min(1, rawDt * 6.5));
    camera.rotation.order = "YXZ";
    camera.rotation.y += (ss.yaw - camera.rotation.y) * Math.min(1, rawDt * 6.5);
    camera.rotation.x += (ss.pitch - camera.rotation.x) * Math.min(1, rawDt * 6.5);
    camera.rotation.z = 0;
    camera.fov += (ss.fov - camera.fov) * Math.min(1, rawDt * 6.5);
    camera.updateProjectionMatrix();
  } else if (state.camMode === "sniper") {
    const opt = getActiveOptics();
    state.targetYaw = THREE.MathUtils.clamp(state.targetYaw + dx * 0.0018, -opt.yawClamp, opt.yawClamp);
    state.targetPitch = THREE.MathUtils.clamp(state.targetPitch + dy * 0.0015, opt.pitchMin, opt.pitchMax);
  } else {
    state.orbitYaw -= dx * 0.006;
    state.orbitPitch = THREE.MathUtils.clamp(state.orbitPitch + dy * 0.005, 0.05, 0.92);
  }
});

function releaseRightClickAim() {
  if (!rmbAiming) return;
  rmbAiming = false;
  drag = null;
  if (state.phase === "scope") {
    if (state.inCancel) lowerScope();
    else fireShot();
  }
}
window.addEventListener("pointerup", (e) => {
  if (rmbAiming && (e.button === 2 || (drag && drag.id === e.pointerId))) {
    e.preventDefault();
    releaseRightClickAim();
    return;
  }
  if (drag && drag.id === e.pointerId) drag = null;
});
window.addEventListener("mouseup", (e) => {
  if (rmbAiming && e.button === 2) {
    e.preventDefault();
    releaseRightClickAim();
  }
});
window.addEventListener("pointercancel", () => {
  drag = null;
  if (rmbAiming) { rmbAiming = false; lowerScope(); }
});

wrap.addEventListener("wheel", (e) => {
  if (state.screen !== "play") return;
  if (state.phase === "scope") state.targetFov = THREE.MathUtils.clamp(state.targetFov + e.deltaY * 0.006, 3.8, 15.0);
  else if (state.camMode === "free") state.orbitDist = THREE.MathUtils.clamp(state.orbitDist + e.deltaY * 0.012, 4.0, 22.0);
}, { passive: true });

const btnHold = document.getElementById("btn-hold-aim");
let btnDrag = null;
btnHold.addEventListener("pointerdown", (e) => {
  if (state.screen !== "play" || state.phase !== "read") return;
  e.preventDefault(); audio.unlock();
  btnHold.setPointerCapture(e.pointerId);
  btnDrag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  enterScope(false);
});
btnHold.addEventListener("pointermove", (e) => {
  if (!btnDrag || btnDrag.id !== e.pointerId || state.phase !== "scope") return;
  e.preventDefault();
  const dx = e.clientX - btnDrag.x, dy = e.clientY - btnDrag.y;
  btnDrag.x = e.clientX; btnDrag.y = e.clientY;
  const opt = getActiveOptics();
  const zScale = scopeAimScale(opt);
  state.targetYaw = THREE.MathUtils.clamp(state.targetYaw - dx * 0.00122 * zScale, -opt.yawClamp, opt.yawClamp);
  state.targetPitch = THREE.MathUtils.clamp(state.targetPitch - dy * 0.00110 * zScale, opt.pitchMin, opt.pitchMax);
  checkCancelZone(e.clientX, e.clientY);
});
btnHold.addEventListener("pointerup", () => {
  btnDrag = null;
  if (state.phase !== "scope") return;
  if (state.inCancel) lowerScope();
  else fireShot();
});
btnHold.addEventListener("pointercancel", () => { btnDrag = null; lowerScope(); });

document.getElementById("btn-open-scope").onclick = () => { audio.unlock(); enterScope(true); };
document.getElementById("btn-lower").onclick = lowerScope;
document.getElementById("btn-fire-now").onclick = fireShot;
document.getElementById("btn-peek-brief").onclick = (e) => { e.stopPropagation(); document.body.classList.toggle("peek-brief"); };
document.getElementById("btn-skip-bt").onclick = advanceAfterWinCutscene;
document.getElementById("btn-fail-retry").onclick = () => startMission(state.qIndex, true);
document.getElementById("btn-fail-select").onclick = () => showSelectScreen(currentQ().stage);

btnBreath.addEventListener("pointerdown", (e) => { e.stopPropagation(); state.holdingBreath = true; });
btnBreath.addEventListener("pointerup", () => { state.holdingBreath = false; });
btnBreath.addEventListener("pointerleave", () => { state.holdingBreath = false; });

function setCamMode(mode) {
  state.camMode = mode;
}
function cycleCamMode() {
  const sc = world.getSceneCameras();
  if (sc && sc.sideStep) {
    const next = state.camMode === "sniper" ? "sidestep" : state.camMode === "sidestep" ? "free" : "sniper";
    setCamMode(next);
  } else {
    setCamMode(state.camMode === "sniper" ? "free" : "sniper");
  }
}
document.getElementById("btn-hide-hud").onclick = () => document.body.classList.add("hud-hidden");
document.getElementById("btn-show-hud").onclick = () => document.body.classList.remove("hud-hidden");
document.getElementById("tier-seg").querySelectorAll("button").forEach((b) => { b.onclick = () => applyQualityTier(b.dataset.tier); });
document.getElementById("btn-music").onclick = () => { audio.toggleMusic(); syncAudioButtons(); };
document.getElementById("btn-speak").onclick = () => {
  audio.unlock();
  const q = currentQ();
  audio.speakZh(`${q.a} ${q.b.replace(/（\s*）/g, "……")}`);
};

window.addEventListener("keydown", (e) => {
  keysHeld.add(e.code);
  if (e.code === "ShiftLeft" || e.code === "ShiftRight") { state.holdingBreath = true; return; }
  if (e.repeat || state.screen !== "play") return;

  if (e.code === "KeyC" && state.phase === "read") cycleCamMode();
  if (e.code === "KeyH" && state.phase === "read") document.body.classList.toggle("hud-hidden");
  if (e.code === "KeyZ") {
    if (state.phase === "read") enterScope(true);
    else if (state.phase === "scope") lowerScope();
  }
  if (e.code === "KeyQ" && state.phase === "scope") { e.preventDefault(); document.body.classList.toggle("peek-brief"); }
  if (e.code === "KeyN" && (state.phase === "scope" || state.phase === "read")) { e.preventDefault(); toggleInfraredMode(); }

  if (state.phase === "scope") {
    if (e.code === "Escape") lowerScope();
    if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); fireShot(); }
  } else if ((state.phase === "bullettime" || state.phase === "pharaoh_cam") && (e.code === "Space" || e.code === "Enter")) {
    e.preventDefault(); advanceAfterWinCutscene();
  } else if (state.phase === "result" && mobOverlay.classList.contains("show-card") && (e.code === "Space" || e.code === "Enter")) {
    e.preventDefault(); startMission(state.qIndex, true);
  }
});
window.addEventListener("keyup", (e) => {
  keysHeld.delete(e.code);
  if (e.code === "ShiftLeft" || e.code === "ShiftRight") state.holdingBreath = false;
});
window.addEventListener("blur", () => { keysHeld.clear(); state.holdingBreath = false; });

window.addEventListener("resize", () => {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h; camera.updateProjectionMatrix();
  renderer.setSize(w, h); postFX.resize(w, h);
  const opt = getActiveOptics();
  const aspectPad = w / Math.max(1, h) < 1.28 ? 1.06 : 1.0;
  state.sniperPos.set(opt.camPos[0], opt.camPos[1], (opt.isChase || opt.isPhotoRef3D) ? opt.camPos[2] : opt.camPos[2] * aspectPad);
  if (state.phase === "read") state.targetFov = computeBaseFov(opt);
});

// ============================================================
// MAIN REALTIME 3D LOOP
// ============================================================
const benchReadout = document.getElementById("bench-readout");
// PERF: touching the DOM every frame forces style/layout/SVG repaint of the full-screen scope overlay.
// Only write when the value really changes.
function setAttrCached(el, name, val) {
  const key = "_c_" + name;
  if (el[key] === val) return;
  el[key] = val; el.setAttribute(name, val);
}
function setStatusCached(content, color, isHtml = false) {
  if (scopeStatus._c_txt !== content) {
    scopeStatus._c_txt = content;
    if (isHtml) scopeStatus.innerHTML = content; else scopeStatus.textContent = content;
  }
  if (scopeStatus._c_col !== color) { scopeStatus._c_col = color; scopeStatus.style.color = color; }
}
const swayRing = document.getElementById("sway-ring");
const breathArc = document.getElementById("breath-arc");
const clock = new THREE.Clock();
let simTime = 0, fpsFrames = 0, fpsAccum = 0;

// While the scope is fully raised, only the circular lens is visible: clip 3D rendering to the lens square.
const scopeClipRect = { x: 0, y: 0, w: 0, h: 0 };
function computeScopeClipRect() {
  if (state.screen !== "play" || state.phase !== "scope" || state.scopeAmount < 0.985) return null;
  const w = window.innerWidth, h = window.innerHeight;
  const r = Math.min(w, h) * 0.44 * 1.06 + 8;
  const x0 = Math.max(0, w * 0.5 - r), y0 = Math.max(0, h * 0.5 - r);
  const x1 = Math.min(w, w * 0.5 + r), y1 = Math.min(h, h * 0.5 + r);
  scopeClipRect.x = x0; scopeClipRect.y = y0; scopeClipRect.w = x1 - x0; scopeClipRect.h = y1 - y0;
  return scopeClipRect;
}

function renderCurrentFrame() {
  renderer.info.reset();
  const clip = computeScopeClipRect();
  if (state.tier === "MOBILE") {
    if (clip) { renderer.setScissor(clip.x, clip.y, clip.w, clip.h); renderer.setScissorTest(true); }
    renderer.render(scene, camera);
    if (clip) renderer.setScissorTest(false);
  } else {
    postFX.setClipRect(clip);
    postFX.composer.render();
  }
}

let lastFrameTs = 0;
function animate() {
  requestAnimationFrame(animate);
  const rawDt = Math.min(0.05, clock.getDelta());
  const now = performance.now();
  if (lastFrameTs) tunePerformance(now - lastFrameTs, now);
  lastFrameTs = now;

  const worldScale = (state.phase === "bullettime" && bulletState && !bulletState.impacted && bulletState.isWin) ? 0.22 : 1.0;
  const worldDt = rawDt * worldScale;
  simTime += worldDt;
  audio.tickAmbience(now);

  // Mission Countdown Timer ticks during BOTH "read" AND "scope"!
  if (state.screen === "play" && (state.phase === "read" || state.phase === "scope")) {
    state.timeLeft = Math.max(0, state.timeLeft - rawDt);
    updateCountdownDisplay();
    // Final 10-second urgent Car/Boat Chase alert as the answer vehicle surges closest to the bridge!
    if (currentQ().chaseMode && chaseAlertEl) {
      const inFinal10 = state.timeLeft <= 10 && state.timeLeft > 0;
      chaseAlertEl.classList.toggle("show", inFinal10);
      if (inFinal10) {
        const secNow = Math.ceil(state.timeLeft);
        const vTag = currentQ().chaseMode === "boat" ? "THUYỀN ĐÁP ÁN" : "XE ĐÁP ÁN";
        chaseAlertEl.textContent = `🚨 ${secNow}s CUỐI — ${vTag} ĐANG ÁP SÁT CHÂN CẦU! BẮN NGAY!`;
        if (secNow < lastUrgentBeepSec && (secNow === 10 || secNow <= 5)) {
          lastUrgentBeepSec = secNow;
          audio.playUrgentBeep();
        }
      }
    }
    if (state.timeLeft <= 0) {
      audio.playResultCue(false);
      startMobBeatingCutscene(null, "", false, "timeout");
    }
  }

  fpsFrames++; fpsAccum += rawDt;
  if (fpsAccum >= 0.45) {
    const fps = Math.round(fpsFrames / fpsAccum);
    const tris = renderer.info.render.triangles;
    benchReadout.textContent = `${fps} FPS · ${(tris / 1000).toFixed(0)}k tris${perfGov.scale < 0.99 ? ` · ${Math.round(perfGov.scale * 100)}%` : ""}`;
    fpsFrames = 0; fpsAccum = 0;
  }

  // Update living 3D landmarks, car/boat chase convoy, creative NPC vignettes & unified 3D collision avoidance!
  world.update(worldDt, simTime);
  carChase.update(worldDt, simTime, state.timeLeft, state.timeLimit);
  vignettes.update(worldDt, simTime);

  const vObs = vignettes.getObstacles();
  const staticObs = vObs.length > 0 ? world.getObstacles().concat(vObs) : world.getObstacles();
  const dynEntities = [];
  if (!currentQ().chaseMode) {
    allActors.forEach((a) => { const c = a.getCollider(); if (c) dynEntities.push(c); });
    wildlife.getDynamicColliders().forEach((c) => dynEntities.push(c));
  }
  wildlife.update(worldDt, simTime, dynEntities, staticObs);
  allActors.forEach((a) => a.update(worldDt, simTime, dynEntities, staticObs));

  // Hard spatial separation pass: GUARANTEES zero NPC ↔ NPC, NPC ↔ Animal, Animal ↔ Prop clipping!
  if (!currentQ().chaseMode && state.phase !== "mob_beating") {
    const resolved = [];
    allActors.forEach((a) => { const c = a.getCollider(); if (c) resolved.push(c); });
    wildlife.getDynamicColliders().forEach((c) => resolved.push(c));
    resolveAllEntityCollisions(resolved, staticObs, world.getBounds(), camera.position);
    resolved.forEach((e) => {
      if (!e.pinned && e.targetObj) {
        e.targetObj.position.x = e.x;
        e.targetObj.position.z = e.z;
      }
    });
  }

  // Sync live Thermal Body Heat (glows humans & animals hot orange-gold inside IR scope!)
  const thermalOn = state.screen === "play" && state.phase === "scope" && state.irMode;
  applyThermalVisuals(thermalOn);

  const targetScopeAmt = state.phase === "scope" ? 1.0 : 0.0;
  state.scopeAmount += (targetScopeAmt - state.scopeAmount) * Math.min(1, rawDt * 13);
  state.irBlend += ((state.irMode ? 1.0 : 0.0) - state.irBlend) * Math.min(1, rawDt * 10);
  state.flash = Math.max(0, state.flash - rawDt * 2.8);
  if (state.alarmPulse > 0 && state.phase !== "mob_beating") state.alarmPulse = Math.max(0, state.alarmPulse - rawDt * 0.45);

  postFX.scopePass.uniforms.uTime.value = simTime;
  postFX.scopePass.uniforms.uScopeAmount.value = state.scopeAmount;
  postFX.scopePass.uniforms.uInfrared.value = state.irBlend;
  postFX.scopePass.uniforms.uNightDark.value = (state.screen === "play" && world.isNight()) ? 1.0 : 0.0;
  postFX.scopePass.uniforms.uGradeTint.value.copy(world.getGradeTint());
  postFX.scopePass.uniforms.uFlash.value = state.flash;
  postFX.scopePass.uniforms.uAlarmPulse.value = state.alarmPulse > 0 ? 0.5 + 0.5 * Math.sin(now * 0.022) : 0;

  let lockedCandidateIdx = -1;

  const isTitle = state.screen === "title";
  titleGunRig.setVisible(isTitle);
  if (isTitle) titleGunRig.update(rawDt, camera.aspect);

  if (state.screen !== "play") {
    camera.position.set(Math.sin(simTime * 0.14) * 3.8, 6.4, 24.5);
    camera.lookAt(0, 1.8, -4.0);
    camera.fov = 44; camera.updateProjectionMatrix();
  } else if (state.phase === "pharaoh_cam" && pharaohState) {
    // --- SPECIAL QUESTION 26: REAL SKELETAL DESICCATED MUMMY PHARAOH SITS UP IN STONE COFFIN & SHAKES HEAD! ---
    pharaohState.t += rawDt;
    const t = pharaohState.t;
    const rig = world.getPharaohRig();

    const rumble = t < 1.0 ? (1 - t / 1.0) * 0.09 : 0;
    const rx = (Math.random() - 0.5) * rumble, ry = (Math.random() - 0.5) * rumble;

    // Start wide showing Anubis + Ra + open EgyptArch as stone lid slides off, then smoothly dolly in on the desiccated Mummy Pharaoh!
    const dollyP = THREE.MathUtils.smoothstep(t, 0.25, 1.95);
    const camPos = new THREE.Vector3(
      Math.sin(t * 0.32) * 0.35 + rx,
      1.88 - dollyP * 0.22 + ry,
      -0.45 - dollyP * 1.95
    );
    camera.position.lerp(camPos, Math.min(1, rawDt * 4.5));
    camera.lookAt(0, 1.24 + dollyP * 0.14, -5.45);
    camera.fov += ((46 - dollyP * 4) - camera.fov) * Math.min(1, rawDt * 4.5);
    camera.updateProjectionMatrix();

    if (rig) {
      // 1) Heavy carved stone sarcophagus lid slides & tilts off to the right (0..0.85s)
      const openP = Math.min(1, t / 0.85);
      const openEase = 1 - Math.pow(1 - openP, 3);
      rig.lid.position.x = openEase * 1.72;
      rig.lid.position.y = 0.79 - openEase * 0.26;
      rig.lid.rotation.z = -openEase * 0.36;

      // 2) Eerie golden-amber ancient tomb key + rim spotlights & swirling desert dust!
      rig.light.intensity = Math.min(16, t * 18);
      if (rig.rimLight) rig.rimLight.intensity = Math.min(8, t * 9);
      rig.dustSprites.forEach((sp, i) => {
        const dp = Math.min(1, Math.max(0, (t - 0.1) / 2.0));
        sp.position.y += rawDt * (0.55 + (i % 3) * 0.22);
        sp.material.opacity = Math.sin(dp * Math.PI) * 0.45;
      });

      // 3) Real Skeletal Desiccated Mummy Pharaoh PHYSICALLY SITS UP & solemnly shakes his dried skull ONCE!
      if (rig.mummy) rig.mummy.updateCutscene(t, rawDt);
    }
    if (t >= pharaohState.dur) advanceAfterWinCutscene();
  } else if (state.phase === "bullettime" && bulletState) {
    bulletState.t += rawDt;
    const flyP = Math.min(1, bulletState.t / bulletState.flyDur);
    const dartPos = bulletState.path.getPoint(flyP);
    const dartTan = bulletState.path.getTangent(flyP);
    bulletState.dartGroup.position.copy(dartPos);
    bulletState.dartGroup.lookAt(dartPos.clone().add(dartTan));

    const sp = bulletState.dartGroup.userData.spinProp;
    if (sp) {
      sp.rotation.z += rawDt * 32; // Fast gleaming rifled spin on the metallic sniper bullet!
    }

    if (!bulletState.impacted) {
      if (bulletState.isWin) {
        // Close heroic bullet-time tracking cam so the gleaming 3D metallic sniper bullet is crystal-clear in the bullet stream!
        const side = new THREE.Vector3(-dartTan.z, 0, dartTan.x).normalize();
        const camOffset = side.multiplyScalar(0.56 * (1 - flyP * 0.28)).addScaledVector(dartTan, -1.08).add(new THREE.Vector3(0, 0.22, 0));
        camera.position.lerp(dartPos.clone().add(camOffset), Math.min(1, rawDt * 14));
        camera.lookAt(dartPos.clone().lerp(bulletState.hit.point, 0.22));
        camera.fov += (28 - camera.fov) * Math.min(1, rawDt * 12);
        camera.updateProjectionMatrix();
      } else {
        camera.fov += (46 - camera.fov) * Math.min(1, rawDt * 9);
        camera.updateProjectionMatrix();
      }

      if (flyP >= 1) {
        bulletState.impacted = true;
        bulletState.dartGroup.visible = false;
        if (bulletState.isWin) {
          if (currentQ().chaseMode) {
            carChase.triggerBrakingSkid();
            audio.playTireScreech();
          }
          const hitVType = vignettes.notifyActorHit(bulletState.hit.actorIndex);
          if (hitVType === "walk_dog") audio.playDogBark();
          bulletState.impactFX = createWeaponImpactFX(scene, bulletState.hit.point, bulletState.weaponId, bulletState.pickedWord, bulletState.shouldExplode);
          if (bulletState.shouldExplode) { state.flash = 0.65; audio.playExplosionPop(); }
          else audio.playResultCue(true);
          candidates[bulletState.hit.actorIndex].triggerStunt(
            bulletState.hit.hitZone, bulletState.pickedWord, bulletState.shouldExplode, staticObs, world.getBounds()
          );
        } else if (bulletState.isCivilianHit && allActors[bulletState.hit.actorIndex]) {
          // Injured civilian reaction FIRST (leaping scream / 3D cartoon bullet hole!), THEN fail as wrong answer!
          audio.playCivilianYelp();
          state.flash = 0.35;
          const mode = allActors[bulletState.hit.actorIndex].triggerCivilianHit(bulletState.hit.hitZone, bulletState.hit.point);
          bulletState.civMode = mode;
          document.getElementById("bt-title").textContent = mode === "cartoon_hole" ? "🕳️ THỦNG LỖ RỒI!!" : "😱 ỐI GIỜI ƠI!!";
          document.getElementById("bt-sub").textContent =
            mode === "cartoon_hole"
              ? "Bắn trúng dân thường — thủng nguyên một lỗ xuyên người & nhảy dựng la làng! (Tính như chọn câu sai!)"
              : "Bắn nhầm dân thường vô tội — nhảy dựng lên trời la làng cầu cứu! (Tính như chọn câu sai!)";
          document.getElementById("bt-bar").classList.add("show");
        } else {
          let hitVType = null;
          if (bulletState.isCandidateHit) {
            hitVType = vignettes.notifyActorHit(bulletState.hit.actorIndex);
            if (hitVType === "walk_dog") audio.playDogBark();
          }
          if (hitVType === "walk_dog") {
            // Pause briefly (1.05s) on close-up so player sees the 3D dog leap sky-high with "GÂU!! ❗" even on a wrong answer!
            bulletState.dogWrongShow = true;
            bulletState.reactDur = 1.05;
          } else {
            if (currentQ().chaseMode) audio.playTireScreech();
            audio.playResultCue(false);
            startMobBeatingCutscene(bulletState.hit, bulletState.pickedWord, bulletState.isCandidateHit, "shot");
          }
        }
      }
    } else if (bulletState.isWin) {
      const afterT = bulletState.t - bulletState.flyDur;
      if (bulletState.impactFX) bulletState.impactFX.update(rawDt, afterT);
      const targetY = bulletState.shouldExplode
        ? 1.18
        : bulletState.hit.hitZone === "LEG"
          ? 1.05
          : Math.max(0.42, 0.98 - afterT * 0.54);
      const focusPt = candidates[bulletState.hit.actorIndex].root.position.clone().add(new THREE.Vector3(0, targetY, 0));
      const orbitAng = 0.35 + afterT * 0.36;
      const camDist = bulletState.shouldExplode ? 4.5 : 4.35;
      const closeCam = focusPt.clone().add(new THREE.Vector3(Math.sin(orbitAng) * camDist, 1.55, Math.cos(orbitAng) * camDist));
      camera.position.lerp(closeCam, Math.min(1, rawDt * 4.8));
      camera.fov += (46 - camera.fov) * Math.min(1, rawDt * 6.5);
      camera.updateProjectionMatrix();
      camera.lookAt(focusPt);
      if (afterT >= bulletState.reactDur) advanceAfterWinCutscene();
    } else if (bulletState.dogWrongShow) {
      const afterT = bulletState.t - bulletState.flyDur;
      const tgt = candidates[bulletState.hit.actorIndex];
      const focusPt = tgt.root.position.clone().add(new THREE.Vector3(0.45, 1.35, 0.45));
      const closeCam = focusPt.clone().add(new THREE.Vector3(1.15, 0.85, 4.6));
      camera.position.lerp(closeCam, Math.min(1, rawDt * 7.5));
      camera.lookAt(focusPt);
      camera.fov += (44 - camera.fov) * Math.min(1, rawDt * 8);
      camera.updateProjectionMatrix();
      if (afterT >= bulletState.reactDur) {
        audio.playResultCue(false);
        startMobBeatingCutscene(bulletState.hit, bulletState.pickedWord, bulletState.isCandidateHit, "shot");
      }
    } else if (bulletState.isCivilianHit) {
      // Swoop smoothly onto the jumping, screaming / hole-punched civilian before ending as Wrong Answer!
      const afterT = bulletState.t - bulletState.flyDur;
      const civ = allActors[bulletState.hit.actorIndex];
      const focusPt = civ.root.position.clone().add(new THREE.Vector3(0, 1.35, 0));
      const closeCam = focusPt.clone().add(new THREE.Vector3(0.85, 0.55, 3.6));
      camera.position.lerp(closeCam, Math.min(1, rawDt * 6.5));
      camera.lookAt(focusPt);
      camera.fov += (40 - camera.fov) * Math.min(1, rawDt * 8);
      camera.updateProjectionMatrix();
      if (afterT >= bulletState.reactDur) {
        audio.playResultCue(false);
        startMobBeatingCutscene(bulletState.hit, "", false, "civilian");
      }
    }
  } else if (state.phase === "mob_beating" && mobState) {
    mobState.t += rawDt;
    const mobCenter = new THREE.Vector3();
    let minDist = 99;
    candidates.forEach((c) => {
      mobCenter.add(c.root.position);
      const d = Math.hypot(c.root.position.x - mobState.camTargetPos.x, c.root.position.z - mobState.camTargetPos.z);
      if (d < minDist) minDist = d;
    });
    mobCenter.divideScalar(candidates.length);
    mobCenter.y = 1.38;

    camera.position.lerp(mobState.camTargetPos, Math.min(1, rawDt * 3.6));
    camera.fov += (50 - camera.fov) * Math.min(1, rawDt * 5);
    camera.updateProjectionMatrix();

    if (!mobState.beatStarted && (minDist < 2.2 || mobState.t > 1.35)) { mobState.beatStarted = true; mobState.beatT = 0; }
    if (mobState.beatStarted) {
      mobState.beatT += rawDt;
      const timings = [0.05, 0.40, 0.76, 1.10];
      while (mobState.punchCount < timings.length && mobState.beatT >= timings[mobState.punchCount]) {
        const idx = mobState.punchCount++;
        mobState.shakeAmt = 0.28; state.flash = 0.42;
        audio.playPunchImpact();
        if (navigator.vibrate) navigator.vibrate(75);
        if (idx >= 1) mobOverlay.classList.add("cracked");
        const coords = [[36, 44, -12], [65, 38, 10], [48, 58, -8], [56, 46, 14]][idx];
        spawnComicPop(COMIC_WORDS[idx % COMIC_WORDS.length], coords[0], coords[1], coords[2]);
      }
      if (mobState.beatT >= 1.68) finishMobFailCard();
    }
    mobState.shakeAmt = Math.max(0, mobState.shakeAmt - rawDt * 1.15);
    const sx = (Math.random() - 0.5) * mobState.shakeAmt;
    const sy = (Math.random() - 0.5) * mobState.shakeAmt;
    camera.lookAt(mobCenter.x + sx * 2.2, mobCenter.y + sy * 2.2, mobCenter.z);
    camera.rotation.z = sx * 0.45;
  } else if (state.camMode === "sidestep" && world.getSceneCameras()?.sideStep && state.phase === "read") {
    const ss = world.getSceneCameras().sideStep;
    const goalPos = new THREE.Vector3(...ss.pos);
    camera.position.lerp(goalPos, Math.min(1, rawDt * 6.5));
    camera.rotation.order = "YXZ";
    camera.rotation.y += (ss.yaw - camera.rotation.y) * Math.min(1, rawDt * 6.5);
    camera.rotation.x += (ss.pitch - camera.rotation.x) * Math.min(1, rawDt * 6.5);
    camera.rotation.z = 0;
    camera.fov += (ss.fov - camera.fov) * Math.min(1, rawDt * 6.5);
    camera.updateProjectionMatrix();
  } else if (state.camMode === "sniper") {
    const opt = getActiveOptics();
    const sm = currentStage();
    if (state.phase === "scope") {
      const panSpd = 0.40 * scopeAimScale(opt) * rawDt;
      if (keysHeld.has("ArrowLeft") || keysHeld.has("KeyA")) state.targetYaw += panSpd;
      if (keysHeld.has("ArrowRight") || keysHeld.has("KeyD")) state.targetYaw -= panSpd;
      if (keysHeld.has("ArrowUp") || keysHeld.has("KeyW")) state.targetPitch += panSpd * 0.85;
      if (keysHeld.has("ArrowDown") || keysHeld.has("KeyS")) state.targetPitch -= panSpd * 0.85;
      state.targetYaw = THREE.MathUtils.clamp(state.targetYaw, -opt.yawClamp, opt.yawClamp);
      state.targetPitch = THREE.MathUtils.clamp(state.targetPitch, opt.pitchMin, opt.pitchMax);
    }

    // Frame-rate independent critically-damped smoothing: identical feel at 30, 60 or 144 FPS,
    // glides out the uneven per-frame mouse deltas that made the zoomed reticle look jerky.
    const aimK = state.phase === "scope" ? 20 : 12;
    const aimVelK = aimK * 2.0;
    state.yawVel = (state.yawVel || 0) + ((state.targetYaw - state.yaw) * aimK * aimK - (state.yawVel || 0) * aimVelK) * rawDt;
    state.pitchVel = (state.pitchVel || 0) + ((state.targetPitch - state.pitch) * aimK * aimK - (state.pitchVel || 0) * aimVelK) * rawDt;
    if (rawDt > 0.034) {
      // Very low FPS: fall back to stable exponential damping (spring integration could overshoot)
      const a = 1 - Math.exp(-aimK * rawDt);
      state.yaw += (state.targetYaw - state.yaw) * a;
      state.pitch += (state.targetPitch - state.pitch) * a;
      state.yawVel = 0; state.pitchVel = 0;
    } else {
      state.yaw += state.yawVel * rawDt;
      state.pitch += state.pitchVel * rawDt;
    }
    state.fov += (state.targetFov - state.fov) * (1 - Math.exp(-10 * rawDt));
    state.recoilPitch *= Math.pow(0.002, rawDt);

    let swayY = 0, swayP = 0;
    if (state.phase === "scope") {
      if (state.breathCooldown > 0) state.breathCooldown = Math.max(0, state.breathCooldown - rawDt);
      const wantsHold = state.holdingBreath && !state.inCancel && state.breathCooldown <= 0 && state.breath > 0.02;
      if (wantsHold) {
        state.isSteady = true;
        state.breath = Math.max(0, state.breath - rawDt / 4.5);
        if (state.breath <= 0.02) { state.isSteady = false; state.breathCooldown = 1.1; }
      } else {
        state.isSteady = false;
        state.breath = Math.min(1, state.breath + rawDt / 2.8);
      }
      if (btnBreath.classList.contains("holding") !== state.isSteady) btnBreath.classList.toggle("holding", state.isSteady);

      const amp = state.isSteady ? 0.00022 : sm.swayBase * (5 / sm.zoom);
      swayY = (Math.sin(simTime * 1.95) * 0.78 + Math.sin(simTime * 0.85 + 1.3) * 0.38 + Math.sin(simTime * 3.17 + 0.4) * 0.10) * amp;
      swayP = (Math.cos(simTime * 1.48) * 0.70 + Math.sin(simTime * 0.61 + 2.1) * 0.22 + Math.sin(simTime * 2.73) * 0.08) * amp;

      setAttrCached(swayRing, "r", state.isSteady ? "34" : "52");
      setAttrCached(swayRing, "stroke", state.isSteady ? "#5eead4" : state.irMode ? "#38e8d2" : "#f0be73");
      setAttrCached(breathArc, "stroke-dashoffset", (366 * (1 - state.breath)).toFixed(0));
      setAttrCached(breathArc, "stroke", state.breath < 0.25 ? "#ff7d8d" : state.isSteady ? "#5eead4" : "#f0be73");

      if (state.isSteady && now - state.lastHeartbeatTs > 880) {
        audio.playHeartbeat(); state.lastHeartbeatTs = now;
      }

      const nightBlocked = world.isNight() && !state.irMode;
      if (nightBlocked) {
        lockedCandidateIdx = -1;
        allActors.forEach((a) => a.setHighlighted(false));
        setStatusCached("🌙 TRỜI TỐI ĐEN — Bấm N (hoặc nút IR) bật Hồng ngoại để nhìn rõ!", "#fbbf24");
      } else {
        const hover = raycastScopeCenter();
        const hoverIdx = hover.actorIndex;
        lockedCandidateIdx = hoverIdx >= 0 && hoverIdx < candidates.length ? hoverIdx : -1;
        candidates.forEach((a, i) => a.setHighlighted(i === lockedCandidateIdx));
        bgNpcs.forEach((a) => a.setHighlighted(false));

        if (state.inCancel) {
          setStatusCached("Thả chuột để HỦY phát bắn", "#ffadb6");
        } else if (lockedCandidateIdx >= 0) {
          const wChar = state.words[lockedCandidateIdx];
          const zoneName = { HEAD: "ĐẦU (NỔ HÁN TỰ)", CHEST: "TIM (KHỤY GỐI SẤP)", STOMACH: "NGỰC/TIM", LEG: "CHÂN (NHẢY LÒ CÒ)" }[hover.hitZone] || "THÂN";
          setStatusCached(`MỤC TIÊU: <span class="hanzi" lang="zh-Hans">${wChar}</span> (${zoneName})${state.isSteady ? " · NÍN THỞ" : " · Đè Shift"}`, "#86efac", true);
        } else if (hoverIdx >= candidates.length) {
          setStatusCached("⚠ Người dân thường (không có chữ — đừng bắn nhầm!)", "#ffb4b4");
        } else {
          setStatusCached(`CỰ LY ${sm.distanceM}m · KÍNH ${sm.zoom}×${state.irMode ? " [IR]" : ""} · ${state.isSteady ? "NÍN THỞ ỔN ĐỊNH" : "Tự rê ngắm · Đè Shift chống rung"}`, state.isSteady ? "#5eead4" : "#ffe6aa");
        }
      }
    }

    camera.position.copy(state.sniperPos);
    // On Car/Boat Bridge-Chase missions, smoothly lean sniper forward OVER the 3D steel bridge rail when scoped (0 occlusion!)
    if (currentQ().chaseMode) {
      camera.position.z -= state.scopeAmount * 2.25;
      camera.position.y += state.scopeAmount * 0.25;
    }
    camera.rotation.order = "YXZ";
    camera.rotation.y = state.yaw + swayY;
    camera.rotation.x = state.pitch + swayP + state.recoilPitch;
    camera.rotation.z = 0;
    camera.fov = state.fov;
    camera.updateProjectionMatrix();
  } else {
    const r = state.orbitDist;
    camera.position.set(
      state.orbitTarget.x + Math.sin(state.orbitYaw) * Math.cos(state.orbitPitch) * r,
      state.orbitTarget.y + Math.sin(state.orbitPitch) * r,
      state.orbitTarget.z + Math.cos(state.orbitYaw) * Math.cos(state.orbitPitch) * r
    );
    camera.lookAt(state.orbitTarget);
    if (Math.abs(camera.fov - 45) > 0.1) { camera.fov = 45; camera.updateProjectionMatrix(); }
  }

  syncBulletLights();
  renderCurrentFrame();
  updateThoughtBubbles(lockedCandidateIdx);
}

// ============================================================
// BOOT APPLICATION
// ============================================================
preloadBaseCharacterModels().then(async () => {
  world.setMissionScene(QUESTIONS[0]);
  wildlife.setLandmark(QUESTIONS[0].landmarkId, false);
  await ensureStagePopulation(1);
  const stOverrides = world.getNpcStationOverrides();
  if (stOverrides) {
    candidates.forEach((a, i) => a.setCustomStations(stOverrides.targets?.[i] || null));
    bgNpcs.forEach((a, i) => a.setCustomStations(stOverrides.civilians?.[i] || null));
    allActors.forEach((a) => a.resetActor());
  }
  vignettes.setupMission(QUESTIONS[0], candidates);
  applyQualityTier("ULTRA");
  syncAudioButtons();
  document.getElementById("loader-veil").classList.add("hide");
  animate();
}).catch((err) => {
  document.getElementById("loader-sub").textContent = `Lỗi nạp mô hình 3D: ${err.message}`;
});

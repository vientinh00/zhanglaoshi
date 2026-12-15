// Procedural Kim Possible Spy-Groove Soundtrack + Per-Stage Ambience + Custom Weapon & Pharaoh SFX
// 100% Web Audio API — zero external MP3 dependencies, works instantly offline & on GitHub Pages!

class SpyAudioEngine {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = true;
    this.bgmEnabled = true;
    this.unlocked = false;
    this.stageId = 1;
    this.isScoped = false;
    this.isSpeaking = false;

    this.masterGain = null;
    this.bgmGain = null;
    this.ambGain = null;
    this.ambFilter = null;

    this.bgmTimer = null;
    this.bgmStep = 0;
    this.nextAmbChirp = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;
      this.masterGain.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.bgmEnabled ? 0.22 : 0.0001;
      this.bgmGain.connect(this.masterGain);

      this.ambGain = this.ctx.createGain();
      this.ambGain.gain.value = this.sfxEnabled ? 0.06 : 0.0001;
      this.ambGain.connect(this.masterGain);

      this.startAmbienceBed();
      this.startKimPossibleGroove();
    }
    if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    this.unlocked = true;
    return this.ctx;
  }

  startAmbienceBed() {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let n = 0;
    for (let i = 0; i < len; i++) {
      n = (n + 0.08 * (Math.random() - 0.5)) * 0.965;
      d[i] = n * 1.65;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    this.ambFilter = ctx.createBiquadFilter();
    this.ambFilter.type = "lowpass";
    this.ambFilter.frequency.value = 620;
    src.connect(this.ambFilter).connect(this.ambGain);
    src.start();
  }

  setStage(stageId) {
    this.stageId = stageId;
    if (this.ambFilter && this.ctx) {
      const freq = stageId === 1 ? 640 : stageId === 2 ? 420 : 880;
      this.ambFilter.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.25);
    }
  }

  setScoped(scoped) {
    this.isScoped = scoped;
    this.updateMix();
  }

  updateMix() {
    if (!this.ctx || !this.bgmGain || !this.ambGain) return;
    const targetBgm = !this.bgmEnabled
      ? 0.0001
      : this.isSpeaking
        ? 0.055
        : this.isScoped
          ? 0.12
          : 0.22;
    this.bgmGain.gain.setTargetAtTime(targetBgm, this.ctx.currentTime, 0.16);
    this.ambGain.gain.setTargetAtTime(this.sfxEnabled ? (this.isScoped ? 0.035 : 0.065) : 0.0001, this.ctx.currentTime, 0.16);
  }

  toggleMusic() {
    this.unlock();
    this.bgmEnabled = !this.bgmEnabled;
    this.updateMix();
    return this.bgmEnabled;
  }

  toggleSfx() {
    this.unlock();
    this.sfxEnabled = !this.sfxEnabled;
    if (!this.sfxEnabled && "speechSynthesis" in window) window.speechSynthesis.cancel();
    this.updateMix();
    return this.sfxEnabled;
  }

  // --- KIM POSSIBLE UPBEAT SPY-FUNK PROCEDURAL GROOVE (124 BPM, 16-step sequencer) ---
  // Features energetic teen-spy syncopated bass, crisp clavinet funk stabs, punchy drums & catchy spy lead!
  startKimPossibleGroove() {
    if (this.bgmTimer) return;
    const stepMs = (60 / 124 / 4) * 1000; // 16th note at 124 BPM (~121ms)

    // Spy Dorian / Minor Funk Bassline in E (Hz) — shifts subtly per stage (E minor VN, F# minor US, E Hijaz Egypt!)
    const bassByStage = {
      1: [82.41, 0, 82.41, 98.0, 110.0, 0, 123.47, 116.54, 110.0, 0, 98.0, 0, 82.41, 98.0, 123.47, 110.0],
      2: [92.50, 0, 92.50, 110.0, 123.47, 0, 138.59, 130.81, 123.47, 0, 110.0, 0, 92.50, 110.0, 138.59, 123.47],
      3: [82.41, 0, 87.31, 0, 103.83, 0, 110.0, 103.83, 87.31, 0, 82.41, 0, 123.47, 110.0, 103.83, 87.31]
    };
    // Catchy Kim-Possible-inspired upbeat spy synth hook (32 steps = 2 bars)
    const leadByStage = {
      1: [
        659.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 0,
        493.88, 0, 587.33, 659.25, 0, 783.99, 739.99, 0,
        659.25, 0, 783.99, 880.0, 987.77, 0, 880.0, 783.99,
        659.25, 0, 587.33, 493.88, 659.25, 0, 0, 0
      ],
      2: [
        739.99, 0, 739.99, 880.0, 739.99, 0, 659.25, 0,
        554.37, 0, 659.25, 739.99, 0, 880.0, 830.61, 0,
        739.99, 0, 880.0, 987.77, 1108.73, 0, 987.77, 880.0,
        739.99, 0, 659.25, 554.37, 739.99, 0, 0, 0
      ],
      3: [
        659.25, 0, 698.46, 830.61, 698.46, 0, 659.25, 0,
        523.25, 0, 659.25, 698.46, 830.61, 0, 987.77, 0,
        880.0, 0, 830.61, 698.46, 659.25, 0, 523.25, 0,
        659.25, 698.46, 830.61, 698.46, 659.25, 0, 0, 0
      ]
    };

    const playBass = (freq, t) => {
      const o = this.ctx.createOscillator();
      const f = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(freq, t);
      f.type = "lowpass";
      f.frequency.setValueAtTime(760, t);
      f.frequency.exponentialRampToValueAtTime(190, t + 0.11);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.28, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.125);
      o.connect(f).connect(g).connect(this.bgmGain);
      o.start(t); o.stop(t + 0.14);
    };

    const playLead = (freq, t) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.15, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      o.connect(g).connect(this.bgmGain);
      o.start(t); o.stop(t + 0.15);
    };

    const playKick = (t) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(138, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.09);
      g.gain.setValueAtTime(0.42, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      o.connect(g).connect(this.bgmGain);
      o.start(t); o.stop(t + 0.12);
    };

    const playHat = (t, open = false) => {
      const dur = open ? 0.09 : 0.032;
      const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.32));
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const hp = this.ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = open ? 5800 : 7600;
      const g = this.ctx.createGain();
      g.gain.value = open ? 0.11 : 0.075;
      src.connect(hp).connect(g).connect(this.bgmGain);
      src.start(t);
    };

    const playSnare = (t) => {
      const dur = 0.10;
      const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.28));
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1850;
      const g = this.ctx.createGain();
      g.gain.value = 0.16;
      src.connect(bp).connect(g).connect(this.bgmGain);
      src.start(t);
    };

    this.bgmTimer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== "running" || !this.bgmEnabled || document.hidden) return;
      const t = this.ctx.currentTime + 0.02;
      const s16 = this.bgmStep % 16;
      const s32 = this.bgmStep % 32;
      const bar = Math.floor(this.bgmStep / 16) % 4;

      const bassSeq = bassByStage[this.stageId] || bassByStage[1];
      const leadSeq = leadByStage[this.stageId] || leadByStage[1];

      if (bassSeq[s16]) playBass(bassSeq[s16], t);
      if (s16 === 0 || s16 === 6 || s16 === 10) playKick(t);
      if (s16 === 4 || s16 === 12) playSnare(t);
      if (s16 % 2 === 0) playHat(t, s16 === 14);
      // Play catchy spy melody on bars 0-1 & 3, let funky bass groove breathe on bar 2!
      if (bar !== 2 && leadSeq[s32]) playLead(leadSeq[s32], t);

      this.bgmStep++;
    }, stepMs);
  }

  // Signature Kim-Possible-inspired 4-beep Spy Communicator alert on starting a mission!
  playSpyBeep() {
    const ctx = this.unlock();
    if (!ctx || !this.sfxEnabled) return;
    const t = ctx.currentTime;
    this.tone(1174.66, t, 0.075, 0.08, "sine");
    this.tone(1174.66, t + 0.11, 0.075, 0.08, "sine");
    this.tone(1318.51, t + 0.24, 0.085, 0.085, "sine");
    this.tone(1174.66, t + 0.36, 0.14, 0.085, "sine");
  }

  tone(f, t, dur, g = 0.05, type = "sine", endF = f) {
    const ctx = this.unlock();
    if (!ctx || !this.sfxEnabled) return;
    const o = ctx.createOscillator();
    const v = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, endF), t + dur);
    v.gain.setValueAtTime(0.0001, t);
    v.gain.exponentialRampToValueAtTime(g, t + 0.01);
    v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(v).connect(this.masterGain);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  tickAmbience(nowMs) {
    if (!this.sfxEnabled || !this.ctx || document.hidden || nowMs < this.nextAmbChirp) return;
    this.nextAmbChirp = nowMs + 3200 + Math.random() * 3400;
    const t = this.ctx.currentTime;
    if (this.stageId === 1) {
      // Hội An sparrows & porcelain bowl clink
      if (Math.random() < 0.65) {
        this.tone(2480, t, 0.06, 0.012, "sine", 3360);
        this.tone(2950, t + 0.09, 0.08, 0.01, "sine", 2150);
      } else {
        this.tone(1120, t, 0.11, 0.01, "sine", 1080);
      }
    } else if (this.stageId === 2) {
      // San Francisco seagull cry or distant harbor foghorn
      if (Math.random() < 0.6) {
        this.tone(1680, t, 0.18, 0.014, "triangle", 1180);
        this.tone(1520, t + 0.22, 0.16, 0.011, "triangle", 980);
      } else {
        this.tone(118, t, 0.65, 0.022, "sawtooth", 112);
      }
    } else {
      // Cairo bazaar brass bell chime
      this.tone(880, t, 0.22, 0.012, "sine", 865);
      this.tone(1320, t + 0.14, 0.26, 0.009, "sine", 1300);
    }
  }

  playScopeOpen(isIR = false) {
    const ctx = this.unlock();
    if (!ctx || !this.sfxEnabled) return;
    const t = ctx.currentTime;
    this.tone(170, t, 0.14, 0.07, "sine", isIR ? 520 : 340);
    if (isIR) this.tone(920, t + 0.08, 0.16, 0.04, "sine", 1480);
  }

  playInfraredToggle(on) {
    const ctx = this.unlock();
    if (!ctx || !this.sfxEnabled) return;
    const t = ctx.currentTime;
    this.tone(on ? 420 : 960, t, 0.15, 0.07, "sine", on ? 1320 : 380);
  }

  playHeartbeat() {
    const ctx = this.unlock();
    if (!ctx || !this.sfxEnabled) return;
    const t = ctx.currentTime;
    this.tone(56, t, 0.12, 0.09, "sine", 26);
    this.tone(44, t + 0.18, 0.12, 0.06, "sine", 24);
  }

  playWeaponFire(weaponId) {
    const ctx = this.unlock();
    if (!ctx || !this.sfxEnabled) return;
    const t = ctx.currentTime;
    if (weaponId === "vn_rpg" || weaponId === "vn_flame") {
      // Rocket whoosh + fiery launch!
      this.tone(160, t, 0.35, 0.22, "sawtooth", 48);
      this.tone(540, t + 0.03, 0.65, 0.07, "triangle", 160);
    } else if (weaponId === "us_unclesam" || weaponId === "us_confucius") {
      // Heavy Barrett M82 crack + resonant metallic ring
      this.tone(240, t, 0.16, 0.26, "square", 38);
      this.tone(860, t + 0.05, 0.52, 0.06, "sine", 220);
    } else if (weaponId === "eg_camel" || weaponId === "eg_scimitar") {
      // Mystical desert twang + golden shimmer whoosh!
      this.tone(290, t, 0.22, 0.20, "triangle", 64);
      this.tone(660, t + 0.04, 0.55, 0.065, "sine", 1180);
    } else {
      // Clean suppressed sniper crack + slow-mo air slice
      this.tone(220, t, 0.18, 0.22, "triangle", 42);
      this.tone(480, t + 0.04, 0.80, 0.055, "sine", 140);
    }
  }

  playPunchImpact() {
    const ctx = this.unlock();
    if (!ctx || !this.sfxEnabled) return;
    const t = ctx.currentTime;
    this.tone(145, t, 0.14, 0.26, "sawtooth", 36);
    this.tone(520, t, 0.055, 0.13, "square", 110);
  }

  playExplosionPop() {
    const ctx = this.unlock();
    if (!ctx || !this.sfxEnabled) return;
    const t = ctx.currentTime;
    this.tone(180, t, 0.36, 0.25, "sawtooth", 26);
    this.tone(760, t + 0.05, 0.22, 0.09, "triangle", 1420);
    this.tone(1180, t + 0.12, 0.34, 0.065, "sine", 880);
  }

  // Comedic startled bystander yelp + cartoon spring boing when shooting a civilian NPC!
  playCivilianYelp() {
    const ctx = this.unlock();
    if (!ctx || !this.sfxEnabled) return;
    const t = ctx.currentTime;
    this.tone(240, t, 0.16, 0.18, "triangle", 820);
    this.tone(860, t + 0.12, 0.22, 0.16, "sawtooth", 560);
    this.tone(620, t + 0.30, 0.26, 0.14, "sine", 1180);
    this.tone(180, t + 0.04, 0.28, 0.10, "sine", 420);
  }

  // Dramatic tire screech & skid when hitting a gangster inside a speeding highway car!
  playTireScreech() {
    const ctx = this.unlock();
    if (!ctx || !this.sfxEnabled) return;
    const t = ctx.currentTime;
    this.tone(1320, t, 0.55, 0.12, "sawtooth", 760);
    this.tone(1680, t + 0.08, 0.48, 0.08, "triangle", 940);
    this.tone(110, t, 0.32, 0.16, "triangle", 42);
  }

  // Urgent 007 final-10-second car-chase tactical warning beep!
  playUrgentBeep() {
    const ctx = this.unlock();
    if (!ctx || !this.sfxEnabled) return;
    const t = ctx.currentTime;
    this.tone(980, t, 0.09, 0.085, "sine", 980);
    this.tone(1320, t + 0.11, 0.11, 0.085, "sine", 1320);
  }

  // Special comedic desert-mystery chord when Question 26's Pharaoh comes alive & shakes his head!
  playPharaohChord() {
    const ctx = this.unlock();
    if (!ctx || !this.sfxEnabled) return;
    const t = ctx.currentTime;
    // Egyptian Hijaz royal brass fanfare + deadpan low bass shake
    this.tone(329.63, t, 0.55, 0.08, "triangle");        // E4
    this.tone(415.30, t + 0.06, 0.55, 0.075, "triangle"); // G#4
    this.tone(493.88, t + 0.12, 0.65, 0.075, "sine");     // B4
    this.tone(698.46, t + 0.26, 0.45, 0.065, "sine", 659.25); // F5 -> E5 solemn sigh
    this.tone(110.0, t + 0.42, 0.45, 0.11, "sine", 82.41); // Deadpan head-shake bass bump!
  }

  // Startled comedic double dog bark ("GÂU! GÂU!") when the dog-walker NPC gets shot!
  playDogBark() {
    const ctx = this.unlock();
    if (!ctx || !this.sfxEnabled) return;
    const t = ctx.currentTime;
    this.tone(420, t, 0.11, 0.14, "sawtooth", 760);
    this.tone(760, t + 0.06, 0.09, 0.11, "triangle", 340);
    this.tone(480, t + 0.20, 0.12, 0.13, "sawtooth", 840);
    this.tone(840, t + 0.27, 0.10, 0.09, "triangle", 380);
  }

  playResultCue(win) {
    const ctx = this.unlock();
    if (!ctx || !this.sfxEnabled) return;
    const t = ctx.currentTime;
    if (win) {
      this.tone(660, t, 0.15, 0.06);
      this.tone(880, t + 0.12, 0.16, 0.06);
      this.tone(1108.7, t + 0.24, 0.34, 0.065);
    } else {
      for (let i = 0; i < 3; i++) {
        this.tone(460, t + i * 0.30, 0.26, 0.065, "triangle", 790);
      }
    }
  }

  speakZh(text, rate = 0.92) {
    if (!this.sfxEnabled) return;
    try {
      if (!("speechSynthesis" in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "zh-CN";
      u.rate = rate;
      this.isSpeaking = true;
      this.updateMix();
      u.onend = () => { this.isSpeaking = false; this.updateMix(); };
      u.onerror = () => { this.isSpeaking = false; this.updateMix(); };
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }
}

export const audio = new SpyAudioEngine();

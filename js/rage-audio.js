(() => {
  const RAGE_SFX_FILES = {
    'metal-1': './audio/rage/metal-1.mp3',
    'metal-2': './audio/rage/metal-2.mp3',
    'metal-3': './audio/rage/metal-3.mp3',
    'wood-1': './audio/rage/wood-1.mp3',
    'wood-2': './audio/rage/wood-2.mp3',
    'wood-3': './audio/rage/wood-3.mp3',
    'glass-1': './audio/rage/glass-1.mp3',
    'glass-2': './audio/rage/glass-2.mp3',
    'glass-break': './audio/rage/glass-break.mp3',
    'ceramic-1': './audio/rage/ceramic-1.mp3',
    'ceramic-2': './audio/rage/ceramic-2.mp3',
    'thud-1': './audio/rage/thud-1.mp3',
    'thud-2': './audio/rage/thud-2.mp3',
  };

  class RageAudioEngine {
    constructor() {
      this.ctx = null;
      this.noiseBuffer = null;
      this.rawBuffers = {};
      this.sfxBuffers = {};
      this.loading = false;
      this.decodingKeys = new Set();
      this.enabled = true;
    }

    setEnabled(enabled) {
      this.enabled = Boolean(enabled);
    }

    isEnabled() {
      return this.enabled;
    }

    preload() {
      if (this.loading) return;
      this.loading = true;
      Object.entries(RAGE_SFX_FILES).forEach(async ([key, url]) => {
        try {
          const res = await fetch(url);
          if (res.ok) {
            this.rawBuffers[key] = await res.arrayBuffer();
            if (this.ctx) {
              this.decodeOne(this.ctx, key);
            }
          }
        } catch {
          // 오프라인/미지원 시 폴백 사용
        }
      });
    }

    decodeAvailable(ctx) {
      if (!ctx) return;
      Object.keys(this.rawBuffers).forEach((key) => this.decodeOne(ctx, key));
    }

    async decodeOne(ctx, key) {
      if (!ctx || this.sfxBuffers[key] || this.decodingKeys.has(key)) return;
      const raw = this.rawBuffers[key];
      if (!raw) return;
      this.decodingKeys.add(key);
      try {
        this.sfxBuffers[key] = await ctx.decodeAudioData(raw.slice(0));
      } catch {
        // ignore decode error
      } finally {
        this.decodingKeys.delete(key);
      }
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (!this.noiseBuffer && this.ctx) {
        const len = Math.floor(this.ctx.sampleRate * 0.45);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i += 1) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
      }
      this.preload();
      this.decodeAvailable(this.ctx);
      if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    playBuffer(keys, { volume = 0.9, rateMin = 0.93, rateMax = 1.07 } = {}) {
      if (!this.ctx) return false;
      const available = keys.filter((k) => Boolean(this.sfxBuffers[k]));
      if (available.length === 0) return false;

      const picked = available[Math.floor(Math.random() * available.length)];
      const src = this.ctx.createBufferSource();
      src.buffer = this.sfxBuffers[picked];
      src.playbackRate.value = rateMin + Math.random() * (rateMax - rateMin);

      const gain = this.ctx.createGain();
      gain.gain.value = volume;
      src.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(this.ctx.currentTime);
      return true;
    }

    playSwing() {
      if (!this.enabled) return;
      const ctx = this.unlock();
      if (!ctx || !this.noiseBuffer) return;
      const now = ctx.currentTime;

      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(680, now);
      filter.frequency.exponentialRampToValueAtTime(240, now + 0.14);
      filter.Q.setValueAtTime(1.5, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.16);
    }

    playImpact(materialType, isBreak = false, weapon = 'pipe') {
      if (!this.enabled) return;
      const ctx = this.unlock();
      if (!ctx) return;

      if (weapon === 'kick' || weapon === 'throw') {
        this.playBuffer(['thud-1', 'thud-2'], {
          volume: isBreak ? 0.95 : 0.78,
          rateMin: 0.85,
          rateMax: 1.0,
        });
      }

      let played = false;
      if (materialType === 'glass') {
        const keys = isBreak ? ['glass-break', 'glass-2'] : ['glass-1', 'glass-2'];
        played = this.playBuffer(keys, { volume: isBreak ? 1.0 : 0.82 });
        if (!played) this.playGlassShatterFallback(ctx, isBreak);
      } else if (materialType === 'dull') {
        played = this.playBuffer(['thud-1', 'thud-2'], {
          volume: isBreak ? 1.0 : 0.9,
          rateMin: 0.76,
          rateMax: 0.94,
        });
        this.playDullHitFallback(ctx, isBreak, played);
      } else if (materialType === 'metal') {
        played = this.playBuffer(['metal-1', 'metal-2', 'metal-3'], {
          volume: isBreak ? 0.98 : 0.82,
        });
        if (!played) this.playMetalHitFallback(ctx, isBreak);
      } else if (materialType === 'ceramic') {
        played = this.playBuffer(['ceramic-1', 'ceramic-2'], {
          volume: isBreak ? 1.0 : 0.85,
        });
        if (!played) this.playWoodHitFallback(ctx, isBreak);
      } else {
        played = this.playBuffer(['wood-1', 'wood-2', 'wood-3'], {
          volume: isBreak ? 1.0 : 0.86,
        });
        if (!played) this.playWoodHitFallback(ctx, isBreak);
      }

      if (isBreak) {
        this.playBuffer(['thud-1', 'thud-2'], { volume: 0.68, rateMin: 0.82, rateMax: 0.95 });
      }
    }

    playMetalHitFallback(ctx, isBreak) {
      const now = ctx.currentTime;
      [480, 790, 1180].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.72, now + 0.25);
        gain.gain.setValueAtTime((isBreak ? 0.22 : 0.14) / (idx + 1), now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.28);
      });
    }

    playDullHitFallback(ctx, isBreak, hasSample = false) {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isBreak ? 98 : 112, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + (isBreak ? 0.19 : 0.13));
      oscGain.gain.setValueAtTime(hasSample ? (isBreak ? 0.24 : 0.16) : isBreak ? 0.45 : 0.32, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + (isBreak ? 0.2 : 0.14));
      osc.connect(oscGain);
      oscGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.21);

      if (!hasSample && this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(isBreak ? 420 : 320, now);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(isBreak ? 0.5 : 0.34, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        src.connect(lp);
        lp.connect(gain);
        gain.connect(ctx.destination);
        src.start(now);
        src.stop(now + 0.18);
      }
    }

    playWoodHitFallback(ctx, isBreak) {
      if (!this.noiseBuffer) return;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(isBreak ? 920 : 640, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(isBreak ? 0.7 : 0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.2);
    }

    playGlassShatterFallback(ctx, isBreak) {
      if (!this.noiseBuffer) return;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2400, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(isBreak ? 0.55 : 0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (isBreak ? 0.3 : 0.14));
      src.connect(hp);
      hp.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.32);
    }

    playElectricSpark() {
      if (!this.enabled) return;
      const ctx = this.unlock();
      if (!ctx || !this.noiseBuffer) return;
      const now = ctx.currentTime;

      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(3200, now);
      bp.Q.setValueAtTime(3.0, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.setValueAtTime(0.04, now + 0.04);
      gain.gain.setValueAtTime(0.26, now + 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.19);
    }

    playPickup() {
      if (!this.enabled) return;
      const ctx = this.unlock();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.07);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    }
  }

  window.RageAudio = new RageAudioEngine();
})();

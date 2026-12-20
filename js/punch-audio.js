(() => {
  const VOICE_FILES = {
    'female-1': './audio/female-1.wav',
    'female-2': './audio/female-2.wav',
    'female-3': './audio/female-3.wav',
    'female-ko': './audio/female-ko.wav',
    'male-1': './audio/male-1.wav',
    'male-2': './audio/male-2.wav',
    'male-3': './audio/male-3.wav',
    'male-ko': './audio/male-ko.wav',
    'punch-1': './audio/punch-1.wav',
    'punch-2': './audio/punch-2.wav',
    'punch-3': './audio/punch-3.wav',
    'punch-4': './audio/punch-4.wav',
    'punch-ko': './audio/punch-ko.wav',
  };

  class PunchAudioEngine {
    constructor() {
      this.ctx = null;
      this.noiseBuffer = null;
      this.rawBuffers = {};
      this.voiceBuffers = {};
      this.voicesLoading = false;
      this.decodingKeys = new Set();
      this.enabled = true;
    }

    setEnabled(enabled) {
      this.enabled = Boolean(enabled);
    }

    isEnabled() {
      return this.enabled;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (!this.noiseBuffer && this.ctx) {
        this.noiseBuffer = this.createNoiseBuffer(this.ctx, 0.16);
      }
      this.preloadVoices();
      this.decodeAvailable(this.ctx);
      return this.ctx;
    }

    preloadVoices() {
      if (this.voicesLoading) return;
      this.voicesLoading = true;

      const entries = Object.entries(VOICE_FILES);
      const total = entries.length;
      let loaded = 0;

      const emitProgress = () => {
        const pct = Math.min(100, Math.round((loaded / total) * 100));
        window.dispatchEvent(
          new CustomEvent('punch-audio-progress', {
            detail: { loaded, total, pct },
          })
        );
      };

      emitProgress();

      entries.forEach(async ([key, url]) => {
        try {
          const res = await fetch(url);
          if (res.ok) {
            this.rawBuffers[key] = await res.arrayBuffer();
            if (this.ctx) {
              this.decodeOne(this.ctx, key);
            }
          }
        } catch {
          // 오프라인/미지원 시 조용히 무시
        } finally {
          loaded += 1;
          emitProgress();
        }
      });
    }

    decodeAvailable(ctx) {
      if (!ctx) return;
      Object.keys(this.rawBuffers).forEach((key) => {
        this.decodeOne(ctx, key);
      });
    }

    async decodeOne(ctx, key) {
      if (!ctx || this.voiceBuffers[key] || this.decodingKeys.has(key)) return;
      const raw = this.rawBuffers[key];
      if (!raw) return;
      this.decodingKeys.add(key);
      try {
        const decoded = await ctx.decodeAudioData(raw.slice(0));
        this.voiceBuffers[key] = decoded;
      } catch {
        // ignore decode error
      } finally {
        this.decodingKeys.delete(key);
      }
    }

    unlock() {
      const ctx = this.ensureContext();
      if (!ctx) return null;

      if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
        try {
          const silent = ctx.createBuffer(1, 1, 22050);
          const src = ctx.createBufferSource();
          src.buffer = silent;
          src.connect(ctx.destination);
          src.start(0);
        } catch {
          // ignore
        }
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    createNoiseBuffer(ctx, durationSec) {
      const length = Math.floor(ctx.sampleRate * durationSec);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    playPunch(isKO = false) {
      if (!this.enabled) return;
      const ctx = this.unlock();
      if (!ctx) return;
      this.playPunchNow(ctx, isKO);
    }

    playDodge() {
      if (!this.enabled) return;
      const ctx = this.unlock();
      if (!ctx) return;
      const now = ctx.currentTime;

      if (this.noiseBuffer) {
        const noiseSrc = ctx.createBufferSource();
        noiseSrc.buffer = this.noiseBuffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1150, now);
        filter.frequency.exponentialRampToValueAtTime(320, now + 0.12);
        filter.Q.setValueAtTime(1.6, now);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.42, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

        noiseSrc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noiseSrc.start(now);
        noiseSrc.stop(now + 0.14);
      }

      const whooshOsc = ctx.createOscillator();
      const whooshGain = ctx.createGain();
      whooshOsc.type = 'sine';
      whooshOsc.frequency.setValueAtTime(420, now);
      whooshOsc.frequency.exponentialRampToValueAtTime(210, now + 0.11);
      whooshGain.gain.setValueAtTime(0.12, now);
      whooshGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      whooshOsc.connect(whooshGain);
      whooshGain.connect(ctx.destination);
      whooshOsc.start(now);
      whooshOsc.stop(now + 0.12);
    }

    playPunchNow(ctx, isKO) {
      const now = ctx.currentTime;
      const punchKeys = isKO
        ? ['punch-ko', 'punch-4']
        : ['punch-1', 'punch-2', 'punch-3', 'punch-4'];
      const available = punchKeys.filter((k) => Boolean(this.voiceBuffers[k]));

      if (available.length > 0) {
        const picked = available[Math.floor(Math.random() * available.length)];
        const src = ctx.createBufferSource();
        src.buffer = this.voiceBuffers[picked];
        src.playbackRate.value = isKO ? 0.88 : 0.94 + Math.random() * 0.14;

        const gain = ctx.createGain();
        gain.gain.value = isKO ? 1.0 : 0.9;

        src.connect(gain);
        gain.connect(ctx.destination);
        src.start(now);

        // 작은 모바일 스피커에서도 묵직함이 느껴지도록 저음 서브 펀치만 살짝 보강
        const subOsc = ctx.createOscillator();
        const subGain = ctx.createGain();
        subOsc.type = 'sine';
        subOsc.frequency.setValueAtTime(isKO ? 120 : 110, now);
        subOsc.frequency.exponentialRampToValueAtTime(28, now + (isKO ? 0.22 : 0.08));
        subGain.gain.setValueAtTime(isKO ? 0.45 : 0.25, now);
        subGain.gain.exponentialRampToValueAtTime(0.001, now + (isKO ? 0.22 : 0.08));
        subOsc.connect(subGain);
        subGain.connect(ctx.destination);
        subOsc.start(now);
        subOsc.stop(now + (isKO ? 0.23 : 0.09));
        return;
      }

      // 음원 디코딩 완료 전 최초 1ms 폴백: 기존 합성 펀치

      // 레이어 1: 묵직한 저음 바디 펀치 (145Hz -> 34Hz 급강하)
      const bodyOsc = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      bodyOsc.type = 'sine';
      const startFreq = isKO ? 170 : 145 + (Math.random() * 14 - 7);
      const endFreq = isKO ? 26 : 34;
      const bodyDur = isKO ? 0.28 : 0.11;

      bodyOsc.frequency.setValueAtTime(startFreq, now);
      bodyOsc.frequency.exponentialRampToValueAtTime(endFreq, now + bodyDur);

      bodyGain.gain.setValueAtTime(isKO ? 0.95 : 0.72, now);
      bodyGain.gain.exponentialRampToValueAtTime(0.001, now + bodyDur);

      bodyOsc.connect(bodyGain);
      bodyGain.connect(ctx.destination);
      bodyOsc.start(now);
      bodyOsc.stop(now + bodyDur + 0.01);

      // 보조 톱니파 펀치 어택 (짧은 타격 엣지)
      const crunchOsc = ctx.createOscillator();
      const crunchGain = ctx.createGain();
      crunchOsc.type = 'sawtooth';
      crunchOsc.frequency.setValueAtTime(isKO ? 130 : 145, now);
      crunchOsc.frequency.exponentialRampToValueAtTime(34, now + (isKO ? 0.12 : 0.055));

      crunchGain.gain.setValueAtTime(isKO ? 0.34 : 0.22, now);
      crunchGain.gain.exponentialRampToValueAtTime(0.001, now + (isKO ? 0.12 : 0.055));

      crunchOsc.connect(crunchGain);
      crunchGain.connect(ctx.destination);
      crunchOsc.start(now);
      crunchOsc.stop(now + (isKO ? 0.13 : 0.06));

      // 레이어 2: 찰진 타격감 노이즈 (bandpass 필터링 55ms 화이트 노이즈 버스트)
      if (this.noiseBuffer) {
        const noiseSrc = ctx.createBufferSource();
        noiseSrc.buffer = this.noiseBuffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(isKO ? 950 : 1350 + (Math.random() * 260 - 130), now);
        filter.Q.setValueAtTime(1.15, now);

        const noiseGain = ctx.createGain();
        const noiseDur = isKO ? 0.13 : 0.055;
        noiseGain.gain.setValueAtTime(isKO ? 0.9 : 0.65, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + noiseDur);

        noiseSrc.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(ctx.destination);
        noiseSrc.start(now);
        noiseSrc.stop(now + noiseDur + 0.01);
      }

      // K.O. 피니시 추가 울림
      if (isKO) {
        const finishOsc = ctx.createOscillator();
        const finishGain = ctx.createGain();
        finishOsc.type = 'triangle';
        finishOsc.frequency.setValueAtTime(92, now + 0.05);
        finishOsc.frequency.exponentialRampToValueAtTime(22, now + 0.45);
        finishGain.gain.setValueAtTime(0.6, now + 0.05);
        finishGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        finishOsc.connect(finishGain);
        finishGain.connect(ctx.destination);
        finishOsc.start(now + 0.05);
        finishOsc.stop(now + 0.46);
      }
    }

    /**
     * 실제 CC0 성우 비명/기합 음원(AudioBuffer) 재생 — 기계음 합성 제거
     */
    playGroan({ gender = 'male', age = 'middle', isKO = false } = {}) {
      if (!this.enabled) return;
      const ctx = this.unlock();
      if (!ctx) return;
      this.playGroanNow(ctx, { gender, age, isKO });
    }

    playGroanNow(ctx, { gender = 'male', age = 'middle', isKO = false }) {
      const prefix = gender === 'female' ? 'female' : 'male';
      const keys = isKO
        ? [`${prefix}-ko`, `${prefix}-1`]
        : [`${prefix}-1`, `${prefix}-2`, `${prefix}-3`];

      const available = keys.filter((k) => Boolean(this.voiceBuffers[k]));
      if (available.length === 0) return;

      const pickedKey = available[Math.floor(Math.random() * available.length)];
      const buffer = this.voiceBuffers[pickedKey];
      if (!buffer) return;

      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const baseRate = age === 'young' ? 1.12 : age === 'senior' ? 0.86 : 1.0;
      src.playbackRate.value = baseRate + (Math.random() * 0.08 - 0.04);

      const gain = ctx.createGain();
      gain.gain.value = isKO ? 0.92 : 0.72;

      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(ctx.currentTime + 0.03);
    }
  }

  window.PunchAudio = new PunchAudioEngine();
})();

(() => {
  class PunchAudioEngine {
    constructor() {
      this.ctx = null;
      this.noiseBuffer = null;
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
      return this.ctx;
    }

    unlock() {
      const ctx = this.ensureContext();
      if (!ctx) return Promise.resolve(null);

      // iOS Safari WebKit 무음 1샘플 버퍼 재생으로 오디오 세션 즉시 활성화
      if (ctx.state === 'suspended') {
        try {
          const silent = ctx.createBuffer(1, 1, 22050);
          const src = ctx.createBufferSource();
          src.buffer = silent;
          src.connect(ctx.destination);
          src.start(0);
        } catch {
          // ignore
        }
        return ctx.resume().then(() => ctx).catch(() => ctx);
      }
      return Promise.resolve(ctx);
    }

    runWithUnlockedContext(fn) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      if (ctx.state === 'running') {
        fn(ctx);
        return;
      }
      this.unlock().then((readyCtx) => {
        if (readyCtx && readyCtx.state === 'running') {
          fn(readyCtx);
        }
      });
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
      this.runWithUnlockedContext((ctx) => this.playPunchNow(ctx, isKO));
    }

    playPunchNow(ctx, isKO) {
      const now = ctx.currentTime;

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
     * 외부 음원 없이 성별 × 연령대 6종 특성에 맞춘 만화 비명/신음 합성
     * - 젊은층: 높고 날카로운 "으악/꺄악"
     * - 중년층: 묵직하고 굵은 "어억/악"
     * - 노년층: 떨리는 비브라토가 섞인 "아이고/어이구"
     */
    playGroan({ gender = 'male', age = 'middle', isKO = false } = {}) {
      if (!this.enabled) return;
      this.runWithUnlockedContext((ctx) => this.playGroanNow(ctx, { gender, age, isKO }));
    }

    playGroanNow(ctx, { gender = 'male', age = 'middle', isKO = false }) {

      const PROFILES = {
        'male:young': { pitch: 185, endRatio: 0.66, f1: 720, f2: 490, vib: 0, wave: 'sawtooth', peak: 0.16 },
        'male:middle': { pitch: 132, endRatio: 0.62, f1: 500, f2: 340, vib: 6, wave: 'sawtooth', peak: 0.18 },
        'male:senior': { pitch: 112, endRatio: 0.58, f1: 450, f2: 300, vib: 16, wave: 'sawtooth', peak: 0.17 },
        'female:young': { pitch: 355, endRatio: 0.78, f1: 1180, f2: 840, vib: 8, wave: 'triangle', peak: 0.18 },
        'female:middle': { pitch: 255, endRatio: 0.72, f1: 880, f2: 610, vib: 7, wave: 'sawtooth', peak: 0.16 },
        'female:senior': { pitch: 225, endRatio: 0.65, f1: 760, f2: 520, vib: 15, wave: 'sawtooth', peak: 0.16 },
      };

      const prof = PROFILES[`${gender}:${age}`] || PROFILES['male:middle'];
      const now = ctx.currentTime + 0.02;
      const isScream = isKO || Math.random() < 0.45;
      const dur = isKO ? 0.56 : isScream ? 0.23 : 0.14;
      const startFreq = prof.pitch * (0.94 + Math.random() * 0.14);
      const peakFreq = isScream && gender === 'female' ? startFreq * 1.24 : startFreq * 1.06;
      const endFreq = startFreq * (isKO ? prof.endRatio * 0.82 : prof.endRatio);

      const osc = ctx.createOscillator();
      osc.type = prof.wave;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.linearRampToValueAtTime(peakFreq, now + dur * 0.22);
      osc.frequency.exponentialRampToValueAtTime(Math.max(45, endFreq), now + dur);

      // 노년층/비명 떨림(비브라토 LFO)
      if (prof.vib > 0) {
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.setValueAtTime(prof.vib, now);
        lfoGain.gain.setValueAtTime(age === 'senior' ? 14 : 6, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        lfo.start(now);
        lfo.stop(now + dur + 0.02);
      }

      // 성대 포먼트 필터 ("으악/꺄악/아이고" 모음 질감)
      const formant = ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.setValueAtTime(prof.f1, now);
      formant.frequency.exponentialRampToValueAtTime(prof.f2, now + dur);
      formant.Q.setValueAtTime(gender === 'female' ? 2.8 : 3.4, now);

      const gain = ctx.createGain();
      const peak = isKO ? prof.peak * 1.45 : prof.peak;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.022);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(formant);
      formant.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
  }

  window.PunchAudio = new PunchAudioEngine();
})();

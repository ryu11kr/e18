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
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.noiseBuffer && this.ctx) {
        this.noiseBuffer = this.createNoiseBuffer(this.ctx, 0.16);
      }
      return this.ctx;
    }

    unlock() {
      this.ensureContext();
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
      const ctx = this.ensureContext();
      if (!ctx) return;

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
     * 외부 음원 없이 Web Audio 포먼트 필터로 짧은 만화 신음소리("윽/억/아흑") 합성
     */
    playGroan({ gender = 'male', age = 'middle', isKO = false } = {}) {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime + 0.025;
      const basePitch =
        gender === 'female'
          ? age === 'young'
            ? 255
            : age === 'senior'
              ? 205
              : 225
          : age === 'young'
            ? 155
            : age === 'senior'
              ? 122
              : 138;

      const startFreq = basePitch * (0.94 + Math.random() * 0.14);
      const endFreq = startFreq * (isKO ? 0.56 : 0.72);
      const dur = isKO ? 0.46 : 0.14 + Math.random() * 0.07;

      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);

      // 성대 포먼트 필터 ("으/어" 모음 질감)
      const formant = ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.setValueAtTime(gender === 'female' ? 760 : 560, now);
      formant.frequency.exponentialRampToValueAtTime(gender === 'female' ? 520 : 390, now + dur);
      formant.Q.setValueAtTime(3.2, now);

      const gain = ctx.createGain();
      const peak = isKO ? 0.24 : 0.13;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.022);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(formant);
      formant.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + dur + 0.015);
    }
  }

  window.PunchAudio = new PunchAudioEngine();
})();

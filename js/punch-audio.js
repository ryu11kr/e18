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
      const ctx = this.unlock();
      if (!ctx) return;
      this.playGroanNow(ctx, { gender, age, isKO });
    }

    playGroanNow(ctx, { gender = 'male', age = 'middle', isKO = false }) {
      const PROFILES = {
        'male:young': { pitch: 185, endRatio: 0.65, f1: 540, f2: 1150, vib: 0, peak: 0.44 },
        'male:middle': { pitch: 128, endRatio: 0.6, f1: 420, f2: 920, vib: 5, peak: 0.48 },
        'male:senior': { pitch: 108, endRatio: 0.56, f1: 380, f2: 840, vib: 14, peak: 0.46 },
        'female:young': { pitch: 350, endRatio: 0.76, f1: 820, f2: 1680, vib: 7, peak: 0.44 },
        'female:middle': { pitch: 255, endRatio: 0.7, f1: 680, f2: 1380, vib: 6, peak: 0.44 },
        'female:senior': { pitch: 220, endRatio: 0.64, f1: 600, f2: 1220, vib: 13, peak: 0.44 },
      };

      const prof = PROFILES[`${gender}:${age}`] || PROFILES['male:middle'];
      const now = ctx.currentTime + 0.042;
      const isScream = isKO || Math.random() < 0.5;
      const dur = isKO ? 0.58 : isScream ? 0.25 : 0.16;
      const startFreq = prof.pitch * (0.94 + Math.random() * 0.12);
      const peakFreq = isScream && gender === 'female' ? startFreq * 1.2 : startFreq * 1.05;
      const endFreq = startFreq * (isKO ? prof.endRatio * 0.8 : prof.endRatio);

      // 1) 성대 기본음(triangle) + 배음(sawtooth) + 부드러운 로우패스
      const fundOsc = ctx.createOscillator();
      fundOsc.type = 'triangle';
      fundOsc.frequency.setValueAtTime(startFreq, now);
      fundOsc.frequency.linearRampToValueAtTime(peakFreq, now + dur * 0.2);
      fundOsc.frequency.exponentialRampToValueAtTime(Math.max(45, endFreq), now + dur);

      const harmOsc = ctx.createOscillator();
      harmOsc.type = 'sawtooth';
      harmOsc.frequency.setValueAtTime(startFreq, now);
      harmOsc.frequency.linearRampToValueAtTime(peakFreq, now + dur * 0.2);
      harmOsc.frequency.exponentialRampToValueAtTime(Math.max(45, endFreq), now + dur);

      // 노년층/비명 떨림(비브라토 LFO)
      if (prof.vib > 0) {
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.setValueAtTime(prof.vib, now);
        lfoGain.gain.setValueAtTime(age === 'senior' ? 12 : 5, now);
        lfo.connect(lfoGain);
        lfoGain.connect(fundOsc.frequency);
        lfoGain.connect(harmOsc.frequency);
        lfo.start(now);
        lfo.stop(now + dur + 0.02);
      }

      const warmLp = ctx.createBiquadFilter();
      warmLp.type = 'lowpass';
      warmLp.frequency.setValueAtTime(prof.f2 * 1.15, now);
      warmLp.frequency.exponentialRampToValueAtTime(prof.f1 * 1.1, now + dur);
      warmLp.Q.setValueAtTime(0.8, now);

      const harmGain = ctx.createGain();
      harmGain.gain.setValueAtTime(0.38, now);

      const voiceGain = ctx.createGain();
      const peak = isKO ? prof.peak * 1.35 : prof.peak;
      voiceGain.gain.setValueAtTime(0.001, now);
      voiceGain.gain.linearRampToValueAtTime(peak, now + 0.024);
      voiceGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      fundOsc.connect(warmLp);
      harmOsc.connect(harmGain);
      harmGain.connect(warmLp);
      warmLp.connect(voiceGain);
      voiceGain.connect(ctx.destination);

      fundOsc.start(now);
      harmOsc.start(now);
      fundOsc.stop(now + dur + 0.02);
      harmOsc.stop(now + dur + 0.02);

      // 2) 사람 숨소리/호흡 노이즈 레이어 (기계음 느낌 중화)
      if (this.noiseBuffer) {
        const breathSrc = ctx.createBufferSource();
        breathSrc.buffer = this.noiseBuffer;
        breathSrc.loop = true;

        const breathFilter = ctx.createBiquadFilter();
        breathFilter.type = 'bandpass';
        breathFilter.frequency.setValueAtTime(prof.f2, now);
        breathFilter.Q.setValueAtTime(1.4, now);

        const breathGain = ctx.createGain();
        breathGain.gain.setValueAtTime(0.001, now);
        breathGain.gain.linearRampToValueAtTime(peak * 0.28, now + 0.02);
        breathGain.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.85);

        breathSrc.connect(breathFilter);
        breathFilter.connect(breathGain);
        breathGain.connect(ctx.destination);

        breathSrc.start(now);
        breathSrc.stop(now + dur + 0.01);
      }
    }
  }

  window.PunchAudio = new PunchAudioEngine();
})();

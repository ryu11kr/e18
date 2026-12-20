(() => {
  const STORAGE_KEY = 'bunnopang_state_v1';
  const MAX_HITS = 200;
  const ROUND_SECONDS = 20;
  const SFX_WORDS = ['퍽!', '딱!', '콰직!', '철썩!', '쾅!', '억!', '아얏!'];
  const DODGE_SFX_WORDS = ['휙!', '쓱!', '피했지롱~', '빗나감!', '아슬아슬!'];
  const DODGE_QUOTES = [
    '에베베~ 못 맞췄지롱 😜',
    '느려~ 너무 느려! 💨',
    '어딜 때리는 거야~ 😏',
    '살짝 피했지롱~ 😜',
  ];
  const DODGE_CHANCE = 0.13;
  const DODGE_COOLDOWN_MS = 950;
  const PARTICLE_SYMBOLS = ['💦', '⭐', '💥', '💢', '✨'];

  const DAMAGE_STAGES = [
    {
      min: 0,
      label: '1단계 · 멀쩡함',
      lines: [
        '어디 한 번 쳐보든가~? 😏',
        '이게 다야? 간지럽네~',
        '에베베~ 못 때리지롱 😜',
        '손가락 느린 거 보소~ 😏',
      ],
    },
    {
      min: 16,
      label: '2단계 · 얼얼함',
      lines: [
        '어? 잠깐, 방금 좀 아팠는데?!',
        '야, 얼굴은 건드리지 마라!',
        '그 정도론 택도 없거든~? 😤',
      ],
    },
    {
      min: 36,
      label: '3단계 · 반창고 투혼',
      lines: [
        '윽... 반창고 붙였잖아!!',
        '아 진짜 화나네... 그만 쳐!',
        '아직 멀쩡하거든?! 덤벼 봐! 💢',
      ],
    },
    {
      min: 56,
      label: '4단계 · 퉁퉁 부음',
      lines: [
        '볼이 퉁퉁 부었잖아... 흐엉 😭',
        '코피 난다... 살려줘...',
        '이거 너무 세게 치는 거 아니야?! 🤕',
      ],
    },
    {
      min: 76,
      label: '5단계 · 그로기 직전',
      lines: [
        '별이 보인다... 어질어질해 😵',
        '제발... 한 대만 더 맞으면 기절해...',
        '잠깐만 타임... 타임 좀 줘... 💫',
      ],
    },
    {
      min: 100,
      label: '6단계 · K.O. 완파!',
      lines: ['죄송합니다... 제가 다 잘못했습니다... 🏳️'],
    },
  ];

  const SURRENDER_QUOTES = [
    '죄송합니다... 제가 다 잘못했습니다... 🏳️',
    '다시는 까불지 않겠습니다... 살려주세요... 😵',
    '오늘 야근 제가 대신 하겠습니다... 항복! 🏳️',
    '완전 K.O.! 속이 다 시원하시죠...? 💫',
  ];

  const TAUNT_QUOTES = [
    '에베베~ 20초 지났지롱! 솜방망이네~ 😜',
    '겨우 이 정도야? 내일도 야근이다~ 😏',
    '시간 초과! 200타도 못 채우네~ 😜',
  ];

  function createEmptyZoneHits() {
    return {
      forehead: 0,
      leftEye: 0,
      rightEye: 0,
      nose: 0,
      leftCheek: 0,
      rightCheek: 0,
      mouth: 0,
    };
  }

  function loadSavedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          name: state.name,
          hasCustomName: Boolean(state.hasCustomName),
          gender: state.gender,
          age: state.age,
          totalHits: state.totalHits,
          soundEnabled: state.soundEnabled,
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }

  function getDamageStage(damagePct) {
    let matched = DAMAGE_STAGES[0];
    for (const stage of DAMAGE_STAGES) {
      if (damagePct >= stage.min) matched = stage;
    }
    return matched;
  }

  class PunchGameController {
    constructor() {
      const saved = loadSavedState();
      const hasCustomName = Boolean(saved && saved.hasCustomName);
      this.state = {
        name: hasCustomName && saved.name ? saved.name : '',
        hasCustomName,
        gender: (saved && saved.gender) || 'male',
        age: (saved && saved.age) || 'middle',
        totalHits: Number(saved && saved.totalHits) || 0,
        soundEnabled: saved && typeof saved.soundEnabled === 'boolean' ? saved.soundEnabled : true,
        hits: 0,
        combo: 0,
        zoneHits: createEmptyZoneHits(),
        timeLeft: ROUND_SECONDS,
        phase: 'idle', // 'idle' | 'playing' | 'ko' | 'timeout'
        startTimeMs: 0,
        elapsedSec: 0,
        lastSpeechStage: -1,
        speechIndex: 0,
        hitSeed: 0,
        glassesOff: false,
        endingQuote: '',
        isDodging: false,
        lastDodgeAt: 0,
      };

      this.timerId = null;
      this.speechTimerId = null;
      this.comboTimerId = null;
      this.resultDelayId = null;
      this.fistTimerLeft = null;
      this.fistTimerRight = null;
      this.squashTimer = null;
      this.dodgeTimer = null;
      this.dodgeResetTimer = null;
      this.lastKeySide = 'right';

      this.dom = {};
    }

    init() {
      this.cacheDom();
      this.bindEvents();
      window.PunchAudio.setEnabled(this.state.soundEnabled);
      window.PunchAudio.preloadVoices();
      this.syncSoundButton();
      this.syncCustomizationControls();
      this.renderAll();
      this.startSpeechCycle();
      this.maybeShowIosMuteTip();
    }

    startSpeechCycle() {
      if (this.speechTimerId) clearInterval(this.speechTimerId);
      this.speechTimerId = setInterval(() => {
        if (this.state.phase === 'ko' || this.state.phase === 'timeout') return;
        const damagePct = Math.min(100, Math.round((this.state.hits / MAX_HITS) * 100));
        const stage = getDamageStage(damagePct);
        this.state.speechIndex = (this.state.speechIndex + 1) % stage.lines.length;
        if (this.dom.speechBubble) {
          this.dom.speechBubble.textContent = stage.lines[this.state.speechIndex];
        }
      }, 3000);
    }

    cacheDom() {
      this.dom = {
        stageArena: document.getElementById('stage-arena'),
        preloadBar: document.getElementById('preload-bar'),
        preloadText: document.getElementById('preload-text'),
        preloadPct: document.getElementById('preload-pct'),
        preloadFill: document.getElementById('preload-fill'),
        faceHitArea: document.getElementById('face-hit-area'),
        faceTrembleWrap: document.getElementById('face-tremble-wrap'),
        faceSquashWrap: document.getElementById('face-squash-wrap'),
        characterSvgHost: document.getElementById('character-svg-host'),
        fxLayer: document.getElementById('fx-layer'),
        fistLeft: document.getElementById('fist-left'),
        fistRight: document.getElementById('fist-right'),
        inlineNameForm: document.getElementById('inline-name-form'),
        inlineNameInput: document.getElementById('inline-name-input'),
        comboBadge: document.getElementById('combo-badge'),
        speechBubble: document.getElementById('speech-bubble'),
        hudTime: document.getElementById('hud-time'),
        hudHits: document.getElementById('hud-hits'),
        hudDamage: document.getElementById('hud-damage'),
        soundToggleBtn: document.getElementById('sound-toggle-btn'),
        soundIconOn: document.getElementById('sound-icon-on'),
        soundIconOff: document.getElementById('sound-icon-off'),
        iosMuteTip: document.getElementById('ios-mute-tip'),
        resetFaceBtn: document.getElementById('reset-face-btn'),
        menuOpenBtn: document.getElementById('menu-open-btn'),
        menuCloseBtn: document.getElementById('menu-close-btn'),
        menuModal: document.getElementById('menu-modal'),
        targetNameInput: document.getElementById('target-name-input'),
        genderGroup: document.getElementById('gender-group'),
        ageGroup: document.getElementById('age-group'),
        statCombo: document.getElementById('stat-combo'),
        statTotalHits: document.getElementById('stat-total-hits'),
        statStageBadge: document.getElementById('stat-stage-badge'),
        statDamageBar: document.getElementById('stat-damage-bar'),
        resultModal: document.getElementById('result-modal'),
        resultCloseBtn: document.getElementById('result-close-btn'),
        resultBadge: document.getElementById('result-badge'),
        resultTitle: document.getElementById('result-title'),
        resultQuote: document.getElementById('result-quote'),
        resultHits: document.getElementById('result-hits'),
        resultDamage: document.getElementById('result-damage'),
        resultElapsed: document.getElementById('result-elapsed'),
        resultRematchBtn: document.getElementById('result-rematch-btn'),
        resultNewGameBtn: document.getElementById('result-new-game-btn'),
      };
    }

    bindEvents() {
      // iOS Safari 오디오 세션 선행 잠금 해제 (touchstart / touchend / click)
      const earlyUnlock = () => {
        if (window.PunchAudio && this.state.soundEnabled) {
          window.PunchAudio.unlock();
        }
      };
      document.addEventListener('touchstart', earlyUnlock, { passive: true });
      document.addEventListener('touchend', earlyUnlock, { passive: true });

      window.addEventListener('punch-audio-progress', (e) => {
        const { pct } = e.detail || { pct: 100 };
        if (!this.dom.preloadBar) return;
        if (pct < 100) {
          this.dom.preloadBar.hidden = false;
          if (this.dom.preloadPct) this.dom.preloadPct.textContent = `${pct}%`;
          if (this.dom.preloadFill) this.dom.preloadFill.style.width = `${pct}%`;
        } else {
          if (this.dom.preloadText) this.dom.preloadText.textContent = '사운드 준비 완료!';
          if (this.dom.preloadPct) this.dom.preloadPct.textContent = '100%';
          if (this.dom.preloadFill) this.dom.preloadFill.style.width = '100%';
          setTimeout(() => {
            if (this.dom.preloadBar) this.dom.preloadBar.hidden = true;
          }, 500);
        }
      });

      if (this.dom.faceHitArea) {
        this.dom.faceHitArea.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          this.handlePointerPunch(e.clientX, e.clientY);
        });
      }

      document.addEventListener('keydown', (e) => {
        this.handleGlobalKeydown(e);
      });

      if (this.dom.soundToggleBtn) {
        this.dom.soundToggleBtn.addEventListener('click', () => {
          this.state.soundEnabled = !this.state.soundEnabled;
          window.PunchAudio.setEnabled(this.state.soundEnabled);
          if (this.state.soundEnabled) {
            window.PunchAudio.unlock();
          }
          this.syncSoundButton();
          saveState(this.state);
          if (window.e18ShowToast) {
            window.e18ShowToast(this.state.soundEnabled ? '효과음 켜짐' : '효과음 꺼짐');
          }
        });
      }

      if (this.dom.resetFaceBtn) {
        this.dom.resetFaceBtn.addEventListener('click', () => {
          this.closeResultModal();
          this.resetRound(false);
          if (window.e18ShowToast) {
            window.e18ShowToast('새 게임을 시작합니다!');
          }
        });
      }

      if (this.dom.menuOpenBtn) {
        this.dom.menuOpenBtn.addEventListener('click', () => this.openMenuModal());
      }
      if (this.dom.menuCloseBtn) {
        this.dom.menuCloseBtn.addEventListener('click', () => this.closeMenuModal());
      }
      if (this.dom.menuModal) {
        this.dom.menuModal.addEventListener('click', (e) => {
          if (e.target === this.dom.menuModal) this.closeMenuModal();
        });
      }

      // 게임 전환 버튼
      document.querySelectorAll('.game-switch-item').forEach((btn) => {
        btn.addEventListener('click', () => {
          const gameId = btn.getAttribute('data-game-id');
          if (gameId === 'punch') {
            this.closeMenuModal();
            return;
          }
          if (window.e18ShowToast) {
            window.e18ShowToast('곧 업데이트 예정인 미니게임입니다!');
          }
        });
      });

      // 스테이지 상단 인라인 이름 저장 폼
      if (this.dom.inlineNameForm) {
        this.dom.inlineNameForm.addEventListener('submit', (e) => {
          e.preventDefault();
          const raw = this.dom.inlineNameInput ? this.dom.inlineNameInput.value : '';
          const val = (raw || '').trim();
          this.state.name = val;
          this.state.hasCustomName = Boolean(val);
          saveState(this.state);
          this.syncCustomizationControls();
          this.renderHudAndLabels();
          if (this.dom.inlineNameInput) {
            this.dom.inlineNameInput.blur();
          }
          if (window.e18ShowToast) {
            window.e18ShowToast(
              val ? `대상 이름이 '${val}'(으)로 저장되었습니다!` : '죽빵맞을 대상 네임을 입력하세요!'
            );
          }
        });
      }

      // 메뉴 내 타격 대상 이름 실시간 반영
      if (this.dom.targetNameInput) {
        this.dom.targetNameInput.addEventListener('input', (e) => {
          const val = (e.target.value || '').trim();
          this.state.name = val;
          this.state.hasCustomName = Boolean(val);
          saveState(this.state);
          if (this.dom.inlineNameInput) {
            this.dom.inlineNameInput.value = this.state.name;
          }
          this.renderHudAndLabels();
        });
      }

      // 성별 선택
      if (this.dom.genderGroup) {
        this.dom.genderGroup.querySelectorAll('[data-gender]').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.state.gender = btn.getAttribute('data-gender') || 'male';
            this.state.glassesOff = false;
            saveState(this.state);
            this.syncCustomizationControls();
            this.renderCharacter();
          });
        });
      }

      // 연령대 선택
      if (this.dom.ageGroup) {
        this.dom.ageGroup.querySelectorAll('[data-age]').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.state.age = btn.getAttribute('data-age') || 'middle';
            this.state.glassesOff = false;
            saveState(this.state);
            this.syncCustomizationControls();
            this.renderCharacter();
          });
        });
      }

      // 결과 모달 버튼 (닫기 시 K.O./타임오버 얼굴 유지)
      if (this.dom.resultCloseBtn) {
        this.dom.resultCloseBtn.addEventListener('click', () => {
          this.closeResultModal();
        });
      }
      if (this.dom.resultModal) {
        this.dom.resultModal.addEventListener('click', (e) => {
          if (e.target === this.dom.resultModal) {
            this.closeResultModal();
          }
        });
      }
      if (this.dom.resultRematchBtn) {
        this.dom.resultRematchBtn.addEventListener('click', () => {
          this.closeResultModal();
          this.resetRound(false);
        });
      }
      if (this.dom.resultNewGameBtn) {
        this.dom.resultNewGameBtn.addEventListener('click', () => {
          this.closeResultModal();
          this.resetRound(true);
        });
      }
    }

    maybeShowIosMuteTip() {
      const ua = navigator.userAgent || '';
      const isIos = /iPad|iPhone|iPod/i.test(ua) && !window.MSStream;
      if (!isIos || !this.dom.iosMuteTip) return;
      this.dom.iosMuteTip.hidden = false;
      setTimeout(() => {
        if (this.dom.iosMuteTip) this.dom.iosMuteTip.hidden = true;
      }, 3600);
    }

    syncSoundButton() {
      const on = this.state.soundEnabled;
      if (this.dom.soundToggleBtn) {
        this.dom.soundToggleBtn.setAttribute('aria-pressed', String(on));
        this.dom.soundToggleBtn.classList.toggle('is-muted', !on);
      }
    }

    syncCustomizationControls() {
      if (this.dom.targetNameInput) {
        this.dom.targetNameInput.value = this.state.name;
      }
      if (this.dom.inlineNameInput && document.activeElement !== this.dom.inlineNameInput) {
        this.dom.inlineNameInput.value = this.state.name;
      }
      if (this.dom.genderGroup) {
        this.dom.genderGroup.querySelectorAll('[data-gender]').forEach((btn) => {
          btn.classList.toggle('is-selected', btn.getAttribute('data-gender') === this.state.gender);
        });
      }
      if (this.dom.ageGroup) {
        this.dom.ageGroup.querySelectorAll('[data-age]').forEach((btn) => {
          btn.classList.toggle('is-selected', btn.getAttribute('data-age') === this.state.age);
        });
      }
    }

    openMenuModal() {
      if (!this.dom.menuModal) return;
      this.dom.menuModal.hidden = false;
      if (window.e18LockScroll) window.e18LockScroll(true);
    }

    closeMenuModal() {
      if (!this.dom.menuModal) return;
      this.dom.menuModal.hidden = true;
      if (window.e18LockScroll) window.e18LockScroll(false);
    }

    openResultModal() {
      if (!this.dom.resultModal) return;
      const isKO = this.state.phase === 'ko';
      const damagePct = Math.min(100, Math.round((this.state.hits / MAX_HITS) * 100));

      if (this.dom.resultBadge) {
        this.dom.resultBadge.textContent = isKO ? '200타 K.O. 클리어!' : 'TIME OVER!';
        this.dom.resultBadge.classList.toggle('is-ko', isKO);
        this.dom.resultBadge.classList.toggle('is-timeout', !isKO);
      }
      if (this.dom.resultTitle) {
        const displayName = this.state.name || '상대방';
        this.dom.resultTitle.textContent = isKO
          ? `${displayName} 완파!`
          : `${displayName} 약올림 발동!`;
      }
      if (this.dom.resultQuote) {
        this.dom.resultQuote.textContent = `"${this.state.endingQuote}"`;
      }
      if (this.dom.resultHits) {
        this.dom.resultHits.textContent = `${this.state.hits}타`;
      }
      if (this.dom.resultDamage) {
        this.dom.resultDamage.textContent = `${damagePct}%`;
      }
      if (this.dom.resultElapsed) {
        this.dom.resultElapsed.textContent = `${this.state.elapsedSec.toFixed(1)}s`;
      }

      this.dom.resultModal.hidden = false;
      if (window.e18LockScroll) window.e18LockScroll(true);
    }

    closeResultModal() {
      if (!this.dom.resultModal) return;
      this.dom.resultModal.hidden = true;
      if (window.e18LockScroll) window.e18LockScroll(false);
    }

    startTimerIfNeeded() {
      if (this.state.phase !== 'idle') return;
      this.state.phase = 'playing';
      this.state.startTimeMs = performance.now();

      this.timerId = setInterval(() => {
        if (this.state.phase !== 'playing') return;
        const elapsed = (performance.now() - this.state.startTimeMs) / 1000;
        const remain = Math.max(0, ROUND_SECONDS - elapsed);
        this.state.timeLeft = remain;
        this.state.elapsedSec = Math.min(ROUND_SECONDS, elapsed);

        if (this.dom.hudTime) {
          this.dom.hudTime.textContent = `${Math.ceil(remain)}s`;
          this.dom.hudTime.classList.toggle('is-urgent', remain <= 5);
        }

        if (remain <= 0) {
          this.finishRound('timeout');
        }
      }, 100);
    }

    finishRound(outcome) {
      if (this.timerId) {
        clearInterval(this.timerId);
        this.timerId = null;
      }
      this.state.phase = outcome;
      if (outcome === 'ko') {
        this.state.elapsedSec = Math.max(0.1, (performance.now() - this.state.startTimeMs) / 1000);
        this.state.endingQuote = SURRENDER_QUOTES[Math.floor(Math.random() * SURRENDER_QUOTES.length)];
      } else {
        this.state.elapsedSec = ROUND_SECONDS;
        this.state.endingQuote = TAUNT_QUOTES[Math.floor(Math.random() * TAUNT_QUOTES.length)];
      }

      this.renderAll();

      if (this.resultDelayId) clearTimeout(this.resultDelayId);
      this.resultDelayId = setTimeout(() => {
        this.openResultModal();
      }, 650);
    }

    resetRound(randomizeTarget) {
      if (this.timerId) {
        clearInterval(this.timerId);
        this.timerId = null;
      }
      if (this.resultDelayId) {
        clearTimeout(this.resultDelayId);
        this.resultDelayId = null;
      }
      if (this.dodgeTimer) {
        clearTimeout(this.dodgeTimer);
        this.dodgeTimer = null;
      }
      if (this.dodgeResetTimer) {
        clearTimeout(this.dodgeResetTimer);
        this.dodgeResetTimer = null;
      }

      if (randomizeTarget) {
        const genders = ['male', 'female'];
        const ages = ['young', 'middle', 'senior'];
        this.state.gender = genders[Math.floor(Math.random() * genders.length)];
        this.state.age = ages[Math.floor(Math.random() * ages.length)];
        this.syncCustomizationControls();
        saveState(this.state);
      }

      this.state.hits = 0;
      this.state.combo = 0;
      this.state.zoneHits = createEmptyZoneHits();
      this.state.timeLeft = ROUND_SECONDS;
      this.state.phase = 'idle';
      this.state.elapsedSec = 0;
      this.state.lastSpeechStage = -1;
      this.state.glassesOff = false;
      this.state.endingQuote = '';
      this.state.isDodging = false;
      this.state.lastDodgeAt = 0;

      if (this.dom.faceSquashWrap) {
        this.dom.faceSquashWrap.style.transform = '';
      }

      if (this.dom.hudTime) {
        this.dom.hudTime.classList.remove('is-urgent');
      }
      this.renderAll();
    }

    isAnyModalOpen() {
      const modalIds = ['menu-modal', 'result-modal', 'app-dialog', 'update-complete-modal'];
      return modalIds.some((id) => {
        const el = document.getElementById(id);
        return el && !el.hidden;
      });
    }

    handleGlobalKeydown(e) {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const punchView = document.getElementById('punch-view');
      if (punchView && punchView.hidden) return;
      if (this.isAnyModalOpen()) return;

      const active = document.activeElement;
      if (
        active &&
        (active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA' ||
          active.tagName === 'SELECT' ||
          active.isContentEditable)
      ) {
        return;
      }

      const code = e.code;
      let side = null;

      if (code === 'ArrowLeft' || code === 'KeyA' || code === 'KeyZ') {
        side = 'left';
      } else if (code === 'ArrowRight' || code === 'KeyD' || code === 'Slash') {
        side = 'right';
      } else if (code === 'Space' || code === 'Enter') {
        this.lastKeySide = this.lastKeySide === 'left' ? 'right' : 'left';
        side = this.lastKeySide;
      } else if (code === 'KeyR') {
        e.preventDefault();
        this.resetRound(false);
        if (window.e18ShowToast) {
          window.e18ShowToast('새 게임을 시작합니다!');
        }
        return;
      } else {
        return;
      }

      e.preventDefault();
      const svgEl =
        this.dom.characterSvgHost && this.dom.characterSvgHost.querySelector('.character-svg');
      const rect = (svgEl || this.dom.faceHitArea).getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx =
        side === 'left'
          ? 0.3 + Math.random() * 0.16
          : 0.54 + Math.random() * 0.16;
      const ny = 0.36 + Math.random() * 0.32;
      this.handlePointerPunch(rect.left + rect.width * nx, rect.top + rect.height * ny);
    }

    isPointOnCharacter(clientX, clientY) {
      if (!document.elementsFromPoint) return true;
      const elements = document.elementsFromPoint(clientX, clientY);
      return elements.some((el) => {
        if (!el || !el.closest) return false;
        const svg = el.closest('.character-svg');
        return Boolean(svg) && el !== svg;
      });
    }

    handlePointerPunch(clientX, clientY) {
      if (this.state.phase === 'ko' || this.state.phase === 'timeout') return;

      const hitRect = this.dom.faceHitArea.getBoundingClientRect();
      const svgEl =
        this.dom.characterSvgHost && this.dom.characterSvgHost.querySelector('.character-svg');
      const svgRect = svgEl
        ? svgEl.getBoundingClientRect()
        : this.dom.characterSvgHost
          ? this.dom.characterSvgHost.getBoundingClientRect()
          : hitRect;
      const nx = Math.min(1, Math.max(0, (clientX - svgRect.left) / Math.max(1, svgRect.width)));
      const ny = Math.min(1, Math.max(0, (clientY - svgRect.top) / Math.max(1, svgRect.height)));
      const localX = clientX - hitRect.left;
      const localY = clientY - hitRect.top;

      if (!this.isPointOnCharacter(clientX, clientY)) {
        if (this.state.phase === 'playing') {
          window.PunchAudio.unlock();
          window.PunchAudio.playDodge();
          this.launchFist(clientX, clientY, nx);
        }
        return;
      }

      // 첫 터치 시 Web Audio 즉시 잠금 해제 + 20초 타이머 시작
      window.PunchAudio.unlock();
      this.startTimerIfNeeded();

      if (!this.isPointOnCharacter(clientX, clientY)) {
        if (this.state.phase === 'playing') {
          window.PunchAudio.unlock();
          window.PunchAudio.playDodge();
          this.launchFist(clientX, clientY, nx);
        }
        return;
      }

      // 첫 터치 시 Web Audio 즉시 잠금 해제 + 20초 타이머 시작
      window.PunchAudio.unlock();
      this.startTimerIfNeeded();

      const now = performance.now();
      const canDodge =
        this.state.hits >= 3 &&
        this.state.hits < MAX_HITS - 2 &&
        !this.state.isDodging &&
        now - this.state.lastDodgeAt >= DODGE_COOLDOWN_MS;
      if (canDodge && Math.random() < DODGE_CHANCE) {
        this.triggerDodge(clientX, clientY, localX, localY, nx);
        return;
      }

      const zone = window.PunchCharacter.detectHitZone(nx, ny);

      this.state.hits = Math.min(MAX_HITS, this.state.hits + 1);
      this.state.totalHits += 1;
      this.state.combo += 1;
      this.state.hitSeed = Math.floor(Math.random() * 10000);
      this.state.zoneHits[zone] = (this.state.zoneHits[zone] || 0) + 1;

      // 콤보 유지 타이머
      if (this.comboTimerId) clearTimeout(this.comboTimerId);
      this.comboTimerId = setTimeout(() => {
        this.state.combo = 0;
        this.renderHudAndLabels();
      }, 1100);

      const isKO = this.state.hits >= MAX_HITS;
      window.PunchAudio.playPunch(isKO);
      if (isKO || Math.random() < 0.75) {
        window.PunchAudio.playGroan({
          gender: this.state.gender,
          age: this.state.age,
          isKO,
        });
      }

      const wearingGlasses =
        (this.state.gender === 'male' && this.state.age === 'middle') ||
        (this.state.gender === 'female' && this.state.age === 'senior');
      const eyeOrNoseHit = zone === 'leftEye' || zone === 'rightEye' || zone === 'nose';
      if (
        wearingGlasses &&
        !this.state.glassesOff &&
        (this.state.hits >= 3 || (eyeOrNoseHit && this.state.hits >= 2))
      ) {
        this.state.glassesOff = true;
        this.spawnFlyingGlasses(nx);
      }

      this.launchFist(clientX, clientY, nx);
      this.triggerTremble(nx);
      this.spawnComicSfx(localX, localY, isKO);
      this.spawnBloodSplatter(localX, localY, nx, isKO);

      const mouthHits = this.state.zoneHits.mouth || 0;
      if (isKO || (zone === 'mouth' && (mouthHits === 2 || mouthHits === 4 || (mouthHits > 4 && Math.random() < 0.35)))) {
        this.spawnFlyingTooth(localX, localY, nx);
      }

      saveState(this.state);

      if (isKO) {
        this.finishRound('ko');
      } else {
        this.renderAll();
      }
    }

    launchFist(clientX, clientY, nx) {
      const isLeft = nx < 0.5;
      const fist = isLeft ? this.dom.fistLeft : this.dom.fistRight;
      if (!fist) return;

      const rect = fist.getBoundingClientRect();
      const fistCenterX = rect.left + rect.width / 2;
      const fistCenterY = rect.top + rect.height / 2;

      const dx = Math.round(clientX - fistCenterX);
      const dy = Math.round(clientY - fistCenterY);
      const rot = isLeft ? 16 : -16;

      fist.style.transition = 'transform 65ms cubic-bezier(0.18, 0.9, 0.35, 1)';
      fist.style.transform = `translate(${dx}px, ${dy}px) scale(1.24) rotate(${rot}deg)`;

      const clearExisting = isLeft ? this.fistTimerLeft : this.fistTimerRight;
      if (clearExisting) clearTimeout(clearExisting);

      const timer = setTimeout(() => {
        fist.style.transition = 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)';
        fist.style.transform = '';
      }, 75);

      if (isLeft) this.fistTimerLeft = timer;
      else this.fistTimerRight = timer;
    }

    triggerTremble(nx) {
      const { faceTrembleWrap, stageArena, faceSquashWrap } = this.dom;

      if (faceTrembleWrap) {
        faceTrembleWrap.classList.remove('is-trembling');
        void faceTrembleWrap.offsetWidth;
        faceTrembleWrap.classList.add('is-trembling');
      }

      if (stageArena) {
        stageArena.classList.remove('is-shaking');
        void stageArena.offsetWidth;
        stageArena.classList.add('is-shaking');
      }

      if (faceSquashWrap) {
        if (this.dodgeTimer) {
          clearTimeout(this.dodgeTimer);
          this.dodgeTimer = null;
        }
        const tiltDeg = nx < 0.5 ? 9 : -9;
        faceSquashWrap.style.transition = 'transform 55ms ease-out';
        faceSquashWrap.style.transform = `scale(1.08, 0.90) rotate(${tiltDeg}deg)`;
        if (this.squashTimer) clearTimeout(this.squashTimer);
        this.squashTimer = setTimeout(() => {
          faceSquashWrap.style.transition = 'transform 180ms cubic-bezier(0.34, 1.56, 0.64, 1)';
          faceSquashWrap.style.transform = '';
        }, 65);
      }
    }

    triggerDodge(clientX, clientY, localX, localY, nx) {
      this.state.lastDodgeAt = performance.now();
      this.state.isDodging = true;

      window.PunchAudio.playDodge();
      this.launchFist(clientX, clientY, nx);

      const dir = nx < 0.5 ? 1 : -1;
      const { faceSquashWrap } = this.dom;
      if (faceSquashWrap) {
        if (this.squashTimer) {
          clearTimeout(this.squashTimer);
          this.squashTimer = null;
        }
        if (this.dodgeTimer) clearTimeout(this.dodgeTimer);
        if (this.dodgeResetTimer) clearTimeout(this.dodgeResetTimer);

        faceSquashWrap.style.transition = 'transform 70ms cubic-bezier(0.22, 1, 0.36, 1)';
        faceSquashWrap.style.transform = `translate(${dir * 34}px, -6px) rotate(${dir * 11}deg) scale(0.96, 1.02)`;

        this.dodgeTimer = setTimeout(() => {
          faceSquashWrap.style.transition = 'transform 200ms cubic-bezier(0.34, 1.56, 0.64, 1)';
          faceSquashWrap.style.transform = '';
        }, 210);
      }

      this.spawnDodgeSfx(localX, localY, dir);

      if (this.dom.speechBubble) {
        this.dom.speechBubble.textContent =
          DODGE_QUOTES[Math.floor(Math.random() * DODGE_QUOTES.length)];
      }

      this.renderCharacter();

      this.dodgeResetTimer = setTimeout(() => {
        this.state.isDodging = false;
        if (this.state.phase !== 'ko' && this.state.phase !== 'timeout') {
          this.renderCharacter();
        }
      }, 260);
    }

    spawnDodgeSfx(localX, localY, dir) {
      if (!this.dom.fxLayer) return;
      const el = document.createElement('span');
      el.className = 'comic-sfx is-dodge';
      el.textContent = DODGE_SFX_WORDS[Math.floor(Math.random() * DODGE_SFX_WORDS.length)];
      const jitterRot = dir * (8 + Math.round(Math.random() * 10));
      el.style.left = `${localX}px`;
      el.style.top = `${localY}px`;
      el.style.setProperty('--sfx-rot', `${jitterRot}deg`);

      this.dom.fxLayer.appendChild(el);
      setTimeout(() => {
        el.remove();
      }, 460);

      for (let i = 0; i < 2; i += 1) {
        const p = document.createElement('span');
        p.className = 'fx-particle';
        p.textContent = '💨';
        p.style.left = `${localX}px`;
        p.style.top = `${localY}px`;
        p.style.setProperty('--dx', `${dir * (38 + i * 24)}px`);
        p.style.setProperty('--dy', `${-10 + i * 18}px`);
        this.dom.fxLayer.appendChild(p);
        setTimeout(() => {
          p.remove();
        }, 500);
      }
    }

    spawnComicSfx(localX, localY, isKO) {
      if (!this.dom.fxLayer) return;
      const el = document.createElement('span');
      el.className = isKO ? 'comic-sfx is-ko' : 'comic-sfx';
      el.textContent = isKO ? 'K.O!!' : SFX_WORDS[Math.floor(Math.random() * SFX_WORDS.length)];
      const jitterRot = Math.round(Math.random() * 28 - 14);
      el.style.left = `${localX}px`;
      el.style.top = `${localY}px`;
      el.style.setProperty('--sfx-rot', `${jitterRot}deg`);

      this.dom.fxLayer.appendChild(el);
      setTimeout(() => {
        el.remove();
      }, 460);

      // 랜덤 튀어나가는 파편 (땀방울/별/스파크) 2~3개
      const count = isKO ? 6 : 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < count; i += 1) {
        const p = document.createElement('span');
        p.className = 'fx-particle';
        p.textContent = PARTICLE_SYMBOLS[Math.floor(Math.random() * PARTICLE_SYMBOLS.length)];
        const angle = Math.random() * Math.PI * 2;
        const dist = (isKO ? 85 : 48) + Math.random() * 44;
        p.style.left = `${localX}px`;
        p.style.top = `${localY}px`;
        p.style.setProperty('--dx', `${Math.round(Math.cos(angle) * dist)}px`);
        p.style.setProperty('--dy', `${Math.round(Math.sin(angle) * dist)}px`);
        this.dom.fxLayer.appendChild(p);
        setTimeout(() => {
          p.remove();
        }, 500);
      }
    }

    spawnFlyingGlasses(nx) {
      if (!this.dom.fxLayer) return;
      const isFemaleSenior = this.state.gender === 'female' && this.state.age === 'senior';
      const el = document.createElement('div');
      el.className = 'fx-glasses-fly';
      const flyX = nx < 0.5 ? 190 : -190;
      const spin = nx < 0.5 ? 520 : -520;
      el.style.setProperty('--fly-x', `${flyX}px`);
      el.style.setProperty('--fly-rot', `${spin}deg`);
      el.innerHTML = isFemaleSenior
        ? `<svg width="128" height="44" viewBox="0 0 128 44" aria-hidden="true">
             <circle cx="28" cy="22" r="18" fill="#FFFFFF" fill-opacity="0.25" stroke="#5B4636" stroke-width="4.5"/>
             <circle cx="100" cy="22" r="18" fill="#FFFFFF" fill-opacity="0.25" stroke="#5B4636" stroke-width="4.5"/>
             <path d="M46 20 Q64 14 82 20" fill="none" stroke="#5B4636" stroke-width="4"/>
           </svg>`
        : `<svg width="136" height="46" viewBox="0 0 136 46" aria-hidden="true">
             <rect x="4" y="4" width="50" height="36" rx="8" fill="#FFFFFF" fill-opacity="0.25" stroke="#1A1212" stroke-width="5.5"/>
             <rect x="82" y="4" width="50" height="36" rx="8" fill="#FFFFFF" fill-opacity="0.25" stroke="#1A1212" stroke-width="5.5"/>
             <line x1="54" y1="20" x2="82" y2="20" stroke="#1A1212" stroke-width="5.5"/>
           </svg>`;
      this.dom.fxLayer.appendChild(el);
      setTimeout(() => {
        el.remove();
      }, 720);
    }

    spawnBloodSplatter(localX, localY, nx, isKO) {
      if (!this.dom.fxLayer) return;
      const dropCount = isKO ? 14 : 4 + Math.floor(Math.random() * 4);
      const biasDir = nx < 0.5 ? 1 : -1;
      for (let i = 0; i < dropCount; i += 1) {
        const drop = document.createElement('span');
        drop.className = 'fx-blood';
        const size = (isKO ? 8 : 5) + Math.floor(Math.random() * 8);
        const angle = (Math.random() - 0.5) * Math.PI * 1.4;
        const speed = (isKO ? 95 : 42) + Math.random() * 68;
        const dx = Math.round(Math.cos(angle) * speed * biasDir + (Math.random() * 30 - 15));
        const dy = Math.round(Math.sin(angle) * speed - 18);
        drop.style.width = `${size}px`;
        drop.style.height = `${Math.round(size * 1.25)}px`;
        drop.style.left = `${localX}px`;
        drop.style.top = `${localY}px`;
        drop.style.setProperty('--bx', `${dx}px`);
        drop.style.setProperty('--by', `${dy}px`);
        drop.style.setProperty('--brot', `${Math.round(Math.random() * 360)}deg`);
        this.dom.fxLayer.appendChild(drop);
        setTimeout(() => {
          drop.remove();
        }, 480);
      }
    }

    spawnFlyingTooth(localX, localY, nx) {
      if (!this.dom.fxLayer) return;
      const tooth = document.createElement('div');
      tooth.className = 'fx-tooth-fly';
      const tx = (nx < 0.5 ? 120 : -120) + Math.round(Math.random() * 60 - 30);
      const ty = -110 - Math.round(Math.random() * 45);
      const trot = (nx < 0.5 ? 1 : -1) * (420 + Math.round(Math.random() * 240));
      tooth.style.left = `${localX}px`;
      tooth.style.top = `${localY}px`;
      tooth.style.setProperty('--tx', `${tx}px`);
      tooth.style.setProperty('--ty', `${ty}px`);
      tooth.style.setProperty('--trot', `${trot}deg`);
      tooth.innerHTML = `<svg width="24" height="28" viewBox="0 0 24 28" aria-hidden="true">
        <path d="M4 6 C4 2, 20 2, 20 6 L19 16 C19 20, 16 26, 14 26 C13 26, 13 20, 12 20 C11 20, 11 26, 10 26 C8 26, 5 20, 5 16 Z" fill="#FFFFFF" stroke="#1A1212" stroke-width="3" stroke-linejoin="round"/>
      </svg>`;
      this.dom.fxLayer.appendChild(tooth);
      setTimeout(() => {
        tooth.remove();
      }, 680);
    }

    renderCharacter() {
      if (!this.dom.characterSvgHost) return;
      const damagePct = Math.min(100, Math.round((this.state.hits / MAX_HITS) * 100));
      const isKO = this.state.phase === 'ko';
      const isTaunt = this.state.phase === 'timeout' || this.state.isDodging;

      this.dom.characterSvgHost.classList.toggle('is-ko-slump', isKO);
      this.dom.characterSvgHost.innerHTML = window.PunchCharacter.renderCharacterSvg({
        gender: this.state.gender,
        age: this.state.age,
        zoneHits: this.state.zoneHits,
        damagePct,
        isKO,
        isTaunt,
        hitSeed: this.state.hitSeed,
        glassesOff: this.state.glassesOff,
      });
    }

    renderHudAndLabels() {
      const damagePct = Math.min(100, Math.round((this.state.hits / MAX_HITS) * 100));
      const stage = getDamageStage(damagePct);

      if (this.dom.hudTime) {
        this.dom.hudTime.textContent = `${Math.ceil(this.state.timeLeft)}s`;
      }
      if (this.dom.hudHits) {
        this.dom.hudHits.textContent = String(this.state.hits);
      }
      if (this.dom.hudDamage) {
        this.dom.hudDamage.textContent = `${damagePct}%`;
      }
      if (this.dom.inlineNameInput && document.activeElement !== this.dom.inlineNameInput) {
        this.dom.inlineNameInput.value = this.state.name;
      }
      if (this.dom.comboBadge) {
        this.dom.comboBadge.hidden = this.state.combo < 2;
        this.dom.comboBadge.textContent = `${this.state.combo} HIT`;
      }

      if (this.dom.speechBubble) {
        if (this.state.phase === 'ko' || this.state.phase === 'timeout') {
          this.dom.speechBubble.textContent = this.state.endingQuote;
        } else if (this.state.lastSpeechStage !== stage.min) {
          this.state.lastSpeechStage = stage.min;
          this.state.speechIndex = 0;
          this.dom.speechBubble.textContent = stage.lines[0];
        }
      }

      // 메뉴 내 상세 기록 동기화
      if (this.dom.statCombo) {
        this.dom.statCombo.textContent = `${this.state.combo} HIT`;
      }
      if (this.dom.statTotalHits) {
        this.dom.statTotalHits.textContent = `${this.state.totalHits}타`;
      }
      if (this.dom.statStageBadge) {
        this.dom.statStageBadge.textContent = stage.label;
      }
      if (this.dom.statDamageBar) {
        this.dom.statDamageBar.style.width = `${damagePct}%`;
      }
    }

    renderAll() {
      this.renderCharacter();
      this.renderHudAndLabels();
    }
  }

  window.PunchGame = new PunchGameController();
})();

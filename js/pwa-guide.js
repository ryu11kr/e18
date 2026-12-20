(() => {
  let deferredPrompt = null;
  let toastTimer = null;

  function lockScroll(locked) {
    document.documentElement.classList.toggle('scroll-locked', Boolean(locked));
    document.body.classList.toggle('scroll-locked', Boolean(locked));
  }

  function showToast(message) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 2400);
  }

  function showConfirm(title, message) {
    return new Promise((resolve) => {
      const dialog = document.getElementById('app-dialog');
      const titleEl = document.getElementById('app-dialog-title');
      const msgEl = document.getElementById('app-dialog-message');
      const cancelBtn = document.getElementById('app-dialog-cancel');
      const confirmBtn = document.getElementById('app-dialog-confirm');

      if (!dialog || !titleEl || !msgEl || !cancelBtn || !confirmBtn) {
        resolve(window.confirm(message));
        return;
      }

      titleEl.textContent = title;
      msgEl.textContent = message;
      dialog.hidden = false;
      lockScroll(true);

      const cleanup = (result) => {
        dialog.hidden = true;
        lockScroll(false);
        cancelBtn.removeEventListener('click', onCancel);
        confirmBtn.removeEventListener('click', onConfirm);
        resolve(result);
      };

      const onCancel = () => cleanup(false);
      const onConfirm = () => cleanup(true);

      cancelBtn.addEventListener('click', onCancel);
      confirmBtn.addEventListener('click', onConfirm);
    });
  }

  function detectBrowserHint() {
    const ua = navigator.userAgent || '';
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;

    if (isStandalone) {
      return '이미 홈 화면 앱으로 실행 중입니다.';
    }
    if (/KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line/i.test(ua)) {
      return '인앱 브라우저에서는 설치가 제한될 수 있습니다. 기본 브라우저(Safari / Chrome)로 열어 주세요.';
    }
    if (/SamsungBrowser/i.test(ua)) {
      return '삼성 인터넷 메뉴(≡) → 현재 페이지 추가 → 홈 화면을 선택해 설치할 수 있습니다.';
    }
    if (/iPad|iPhone|iPod/i.test(ua) && !window.MSStream) {
      return 'iOS Safari 하단 공유 버튼 → 홈 화면에 추가를 눌러 설치하세요.';
    }
    return '브라우저 메뉴에서 홈 화면에 추가 또는 앱 설치를 선택하세요.';
  }

  function initInstallGuide() {
    const installBtn = document.getElementById('install-btn');
    const installHint = document.getElementById('install-hint');

    if (installHint) {
      installHint.textContent = detectBrowserHint();
    }

    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      deferredPrompt = event;
      if (installBtn) installBtn.hidden = false;
      if (installHint) installHint.textContent = '아래 버튼을 눌러 홈 화면에 바로 설치할 수 있습니다.';
    });

    if (installBtn) {
      installBtn.addEventListener('click', async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        deferredPrompt = null;
        installBtn.hidden = true;
        if (choice && choice.outcome === 'accepted') {
          showToast('앱 설치가 시작되었습니다.');
        }
      });
    }

    window.addEventListener('appinstalled', () => {
      deferredPrompt = null;
      if (installBtn) installBtn.hidden = true;
      if (installHint) installHint.textContent = '앱이 홈 화면에 설치되었습니다.';
      showToast('홈 화면에 설치되었습니다.');
    });
  }

  function initShareAndReset() {
    const shareBtn = document.getElementById('share-app-btn');
    const resetBtn = document.getElementById('reset-data-btn');

    if (shareBtn) {
      shareBtn.addEventListener('click', async () => {
        const shareData = {
          title: document.title || '분노팡',
          text: '분노팡 — 스트레스 해소 죽빵 미니게임! 지금 바로 한 대 쳐보세요.',
          url: window.location.origin + window.location.pathname
        };

        if (navigator.share) {
          try {
            await navigator.share(shareData);
            return;
          } catch (err) {
            if (err && err.name === 'AbortError') return;
          }
        }

        try {
          await navigator.clipboard.writeText(shareData.url);
          showToast('앱 링크가 클립보드에 복사되었습니다.');
        } catch {
          showToast('링크 복사에 실패했습니다.');
        }
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', async () => {
        const ok = await showConfirm(
          '이 기기 데이터 초기화',
          '이 기기에 저장된 모든 로컬 데이터와 캐시를 삭제하고 새로고침할까요?'
        );
        if (!ok) return;

        try {
          localStorage.clear();
          sessionStorage.clear();
          if ('caches' in window) {
            const keys = await caches.keys();
            await Promise.all(keys.map((k) => caches.delete(k)));
          }
        } catch {
          // ignore storage errors
        }
        window.location.reload();
      });
    }
  }

  window.e18LockScroll = lockScroll;
  window.e18ShowToast = showToast;
  window.e18Confirm = showConfirm;

  document.addEventListener('DOMContentLoaded', () => {
    initInstallGuide();
    initShareAndReset();
  });
})();

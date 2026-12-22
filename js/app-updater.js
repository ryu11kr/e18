(() => {
  const UPDATE_TARGET_BUILD_KEY = 'e18_update_target_build';
  const DISMISSED_BUILD_KEY = 'e18_dismissed_build';
  const POLL_INTERVAL_MS = 5 * 60 * 1000;
  const MIN_CHECK_GAP_MS = 60 * 1000;
  let lastCheckAt = 0;

  let loadedBuild = null;
  let latestKnownBuild = null;
  let swRegistration = null;
  let userRequestedReload = false;
  let reloadScheduled = false;

  const els = {
    banner: () => document.getElementById('update-banner'),
    bannerText: () => document.getElementById('update-banner-text'),
    bannerApplyBtn: () => document.getElementById('update-apply-btn'),
    bannerDismissBtn: () => document.getElementById('update-dismiss-btn'),
    buildBadge: () => document.getElementById('app-build-label'),
    manualCheckBtn: () => document.getElementById('manual-update-check-btn'),
    completeModal: () => document.getElementById('update-complete-modal'),
    completeBuildText: () => document.getElementById('update-complete-build-text'),
    completeCloseBtn: () => document.getElementById('update-complete-close-btn')
  };

  async function fetchBuildVersion() {
    try {
      const res = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return null;
      const data = await res.json();
      const num = Number(data && data.build);
      return Number.isFinite(num) && num > 0 ? num : null;
    } catch {
      return null;
    }
  }

  function updateBuildLabels() {
    const label = els.buildBadge();
    if (label && loadedBuild !== null) {
      label.textContent = `빌드 ${loadedBuild}`;
    }
  }

  function showBanner(nextBuild) {
    const banner = els.banner();
    const textEl = els.bannerText();
    if (!banner || !textEl) return;
    textEl.textContent = `새 버전(빌드 ${nextBuild})이 준비되었습니다.`;
    banner.hidden = false;
  }

  function hideBanner() {
    const banner = els.banner();
    if (banner) banner.hidden = true;
  }

  function maybeShowCompleteModal() {
    const targetRaw = sessionStorage.getItem(UPDATE_TARGET_BUILD_KEY);
    if (!targetRaw || loadedBuild === null) return;
    const targetBuild = Number(targetRaw);
    if (Number.isFinite(targetBuild) && loadedBuild >= targetBuild) {
      sessionStorage.removeItem(UPDATE_TARGET_BUILD_KEY);
      const modal = els.completeModal();
      const text = els.completeBuildText();
      if (modal && text) {
        text.textContent = `빌드 ${loadedBuild}로 업데이트되었습니다.`;
        modal.hidden = false;
        if (window.e18LockScroll) window.e18LockScroll(true);
      }
    }
  }

  async function checkForUpdates(manual = false) {
    const nextBuild = await fetchBuildVersion();
    if (nextBuild === null) {
      if (manual && window.e18ShowToast) {
        window.e18ShowToast('업데이트 확인에 실패했습니다.');
      }
      return;
    }

    if (loadedBuild === null) {
      loadedBuild = nextBuild;
      updateBuildLabels();
      maybeShowCompleteModal();
      return;
    }

    latestKnownBuild = nextBuild;
    const buildIncreased = nextBuild > loadedBuild;

    if (buildIncreased) {
      const dismissed = Number(sessionStorage.getItem(DISMISSED_BUILD_KEY) || '0');
      if (manual || dismissed < nextBuild) {
        showBanner(nextBuild);
      }
      if (swRegistration) {
        try {
          await swRegistration.update();
        } catch {
          // ignore
        }
      }
    } else if (manual && window.e18ShowToast) {
      window.e18ShowToast(`현재 최신 버전(빌드 ${loadedBuild})입니다.`);
    }
  }

  function applyUpdate() {
    userRequestedReload = true;
    if (latestKnownBuild !== null) {
      sessionStorage.setItem(UPDATE_TARGET_BUILD_KEY, String(latestKnownBuild));
    }

    if (swRegistration && swRegistration.waiting) {
      swRegistration.waiting.postMessage({ type: 'SKIP_WAITING' });
      setTimeout(() => {
        if (!reloadScheduled) {
          reloadScheduled = true;
          window.location.reload();
        }
      }, 1200);
      return;
    }

    window.location.reload();
  }

  async function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    try {
      const swUrl = loadedBuild !== null ? `./sw.js?build=${loadedBuild}` : './sw.js';
      swRegistration = await navigator.serviceWorker.register(swUrl, { updateViaCache: 'none' });
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (userRequestedReload && !reloadScheduled) {
          reloadScheduled = true;
          window.location.reload();
        }
      });
    } catch {
      // ignore registration failure on unsupported/non-https origins
    }
  }

  async function init() {
    const applyBtn = els.bannerApplyBtn();
    const dismissBtn = els.bannerDismissBtn();
    const manualBtn = els.manualCheckBtn();
    const closeCompleteBtn = els.completeCloseBtn();
    const completeModal = els.completeModal();

    if (applyBtn) {
      applyBtn.addEventListener('click', applyUpdate);
    }
    if (dismissBtn) {
      dismissBtn.addEventListener('click', () => {
        if (latestKnownBuild !== null) {
          sessionStorage.setItem(DISMISSED_BUILD_KEY, String(latestKnownBuild));
        }
        hideBanner();
      });
    }
    if (manualBtn) {
      manualBtn.addEventListener('click', () => checkForUpdates(true));
    }
    if (closeCompleteBtn && completeModal) {
      closeCompleteBtn.addEventListener('click', () => {
        completeModal.hidden = true;
        if (window.e18LockScroll) window.e18LockScroll(false);
      });
    }

    await checkForUpdates(false);
    await registerSW();

    const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    const gatedCheck = () => {
      if (document.visibilityState !== 'visible') return;
      if (!isLocal && Date.now() - lastCheckAt < MIN_CHECK_GAP_MS) return;
      lastCheckAt = Date.now();
      checkForUpdates(false);
    };

    document.addEventListener('visibilitychange', gatedCheck);
    window.addEventListener('online', gatedCheck);
    window.addEventListener('focus', gatedCheck);
    window.addEventListener('pageshow', gatedCheck);

    setInterval(gatedCheck, isLocal ? 3000 : POLL_INTERVAL_MS);
  }

  document.addEventListener('DOMContentLoaded', init);
})();

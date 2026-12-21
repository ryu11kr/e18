(() => {
  const PUNCH_STORAGE_KEY = 'bunnopang_state_v1';
  const RAGE_STORAGE_KEY = 'bunnopang_rage_v1';

  let currentRoom = 'hub';

  function preventPinchZoom() {
    ['gesturestart', 'gesturechange', 'gestureend'].forEach((type) => {
      document.addEventListener(
        type,
        (event) => {
          event.preventDefault();
        },
        { passive: false }
      );
    });

    ['touchstart', 'touchmove'].forEach((type) => {
      document.addEventListener(
        type,
        (event) => {
          if (event.touches && event.touches.length > 1) {
            event.preventDefault();
          }
        },
        { passive: false, capture: true }
      );
    });

    document.addEventListener('contextmenu', (event) => {
      const target = event.target;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
    });
  }

  function readTotalStressCount() {
    let total = 0;
    try {
      const punchRaw = localStorage.getItem(PUNCH_STORAGE_KEY);
      if (punchRaw) {
        const parsed = JSON.parse(punchRaw);
        total += Number(parsed && parsed.totalHits) || 0;
      }
    } catch {
      // ignore
    }
    try {
      const rageRaw = localStorage.getItem(RAGE_STORAGE_KEY);
      if (rageRaw) {
        const parsed = JSON.parse(rageRaw);
        total += Number(parsed && parsed.totalHits) || 0;
      }
    } catch {
      // ignore
    }
    return total;
  }

  function refreshHubCounter() {
    const el = document.getElementById('hub-total-stress');
    if (!el) return;
    const total = readTotalStressCount();
    el.textContent = `${total.toLocaleString('ko-KR')}회`;
  }

  function syncMenuRoomButtons(room) {
    document.querySelectorAll('[data-room-switch]').forEach((btn) => {
      const target = btn.getAttribute('data-room-switch');
      btn.classList.toggle('is-active', target === room);
    });
  }

  function showRoom(room, options = {}) {
    const { pushHistory = true } = options;
    const hubView = document.getElementById('hub-view');
    const punchView = document.getElementById('punch-view');
    const rageView = document.getElementById('rage-view');

    if (!hubView || !punchView || !rageView) return;

    const prevRoom = currentRoom;
    currentRoom = room;

    hubView.hidden = room !== 'hub';
    punchView.hidden = room !== 'punch';
    rageView.hidden = room !== 'rage';
    document.body.classList.toggle('is-game-locked', room === 'rage' || room === 'punch');

    if (prevRoom === 'rage' && room !== 'rage' && window.RageRoom) {
      window.RageRoom.leave();
    }

    if (room === 'hub') {
      refreshHubCounter();
    } else if (room === 'punch') {
      if (window.PunchGame) {
        window.PunchGame.renderAll();
      }
    } else if (room === 'rage') {
      if (window.RageRoom) {
        window.RageRoom.enter();
      }
    }

    syncMenuRoomButtons(room);
    window.scrollTo(0, 0);

    if (pushHistory) {
      const hash = room === 'hub' ? '#hub' : `#${room}`;
      if (window.location.hash !== hash) {
        history.pushState({ room }, '', hash);
      }
    }
  }

  function openMenuModal(scrollToGuide = false) {
    const menuModal = document.getElementById('menu-modal');
    if (!menuModal) return;
    menuModal.hidden = false;
    if (window.e18LockScroll) window.e18LockScroll(true);
    if (scrollToGuide) {
      const guide = document.getElementById('guide-section');
      if (guide) {
        setTimeout(() => guide.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
      }
    }
  }

  function closeMenuModal() {
    const menuModal = document.getElementById('menu-modal');
    if (!menuModal) return;
    menuModal.hidden = true;
    if (window.e18LockScroll) window.e18LockScroll(false);
  }

  function bindNavigation() {
    const enterPunchBtn = document.getElementById('enter-punch-btn');
    const enterRageBtn = document.getElementById('enter-rage-btn');
    const punchBackBtn = document.getElementById('punch-back-btn');
    const rageBackBtn = document.getElementById('rage-back-btn');
    const hubMenuBtn = document.getElementById('hub-menu-btn');
    const hubGuideBtn = document.getElementById('hub-guide-btn');

    if (enterPunchBtn) {
      enterPunchBtn.addEventListener('click', () => showRoom('punch'));
    }
    if (enterRageBtn) {
      enterRageBtn.addEventListener('click', () => showRoom('rage'));
    }
    if (punchBackBtn) {
      punchBackBtn.addEventListener('click', () => showRoom('hub'));
    }
    if (rageBackBtn) {
      rageBackBtn.addEventListener('click', () => showRoom('hub'));
    }
    if (hubMenuBtn) {
      hubMenuBtn.addEventListener('click', () => openMenuModal(false));
    }
    if (hubGuideBtn) {
      hubGuideBtn.addEventListener('click', () => openMenuModal(true));
    }

    document.querySelectorAll('[data-room-switch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-room-switch');
        closeMenuModal();
        if (target === 'hub' || target === 'punch' || target === 'rage') {
          showRoom(target);
        }
      });
    });

    window.addEventListener('popstate', (event) => {
      const stateRoom = event.state && event.state.room;
      const hashRoom = window.location.hash.replace('#', '');
      const next =
        stateRoom ||
        (hashRoom === 'punch' || hashRoom === 'rage' ? hashRoom : 'hub');
      showRoom(next, { pushHistory: false });
    });

    window.addEventListener('bunnopang-stats-updated', refreshHubCounter);
  }

  function initApp() {
    if ('scrollRestoration' in history) {
      history.scrollRestoration = 'manual';
    }
    preventPinchZoom();
    if (window.PunchGame) {
      window.PunchGame.init();
    }
    bindNavigation();

    const initialHash = window.location.hash.replace('#', '');
    const startRoom =
      initialHash === 'punch' || initialHash === 'rage' ? initialHash : 'hub';
    history.replaceState({ room: startRoom }, '', `#${startRoom}`);
    showRoom(startRoom, { pushHistory: false });
  }

  window.BunnopangRouter = {
    showRoom,
    refreshHubCounter,
  };

  document.addEventListener('DOMContentLoaded', initApp);
})();

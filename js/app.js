(() => {
  function preventPinchZoom() {
    ['gesturestart', 'gesturechange', 'gestureend'].forEach((type) => {
      document.addEventListener(type, (event) => {
        event.preventDefault();
      }, { passive: false });
    });

    document.addEventListener('touchmove', (event) => {
      if (event.touches && event.touches.length > 1) {
        event.preventDefault();
      }
    }, { passive: false });
  }

  function updateStatusBadges() {
    const netEl = document.getElementById('net-state');
    const displayEl = document.getElementById('display-state');

    if (netEl) {
      netEl.textContent = navigator.onLine ? '온라인' : '오프라인';
    }
    if (displayEl) {
      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        window.navigator.standalone === true;
      displayEl.textContent = standalone ? '설치된 앱' : '브라우저 탭';
    }
  }

  function initApp() {
    if ('scrollRestoration' in history) {
      history.scrollRestoration = 'manual';
    }
    preventPinchZoom();
    updateStatusBadges();

    window.addEventListener('online', updateStatusBadges);
    window.addEventListener('offline', updateStatusBadges);
  }

  document.addEventListener('DOMContentLoaded', initApp);
})();

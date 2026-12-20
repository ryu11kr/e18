(() => {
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

    document.addEventListener(
      'touchmove',
      (event) => {
        if (event.touches && event.touches.length > 1) {
          event.preventDefault();
        }
      },
      { passive: false }
    );
  }

  function initApp() {
    if ('scrollRestoration' in history) {
      history.scrollRestoration = 'manual';
    }
    preventPinchZoom();
    if (window.PunchGame) {
      window.PunchGame.init();
    }
  }

  document.addEventListener('DOMContentLoaded', initApp);
})();

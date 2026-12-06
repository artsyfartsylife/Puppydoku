// A new service worker takes over at once (see sw.js) and the page reloads
// onto the new build. Checked again whenever the app comes back to the front.
if ('serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    location.reload();
  });
  navigator.serviceWorker
    .register('./sw.js', { updateViaCache: 'none' })
    .then((reg) => {
      reg.update().catch(() => {});
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update().catch(() => {});
      });
    })
    .catch(() => {});
}

function showError(e) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = "Puppydoku couldn't start: " + ((e && e.message) || e);
  t.classList.add('show');
}

import('./game.js?v=6')
  .then(({ Game }) => {
    const game = new Game();
    window.__game = game;
    game.start();
  })
  .catch(showError);

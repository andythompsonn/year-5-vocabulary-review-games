(() => {
  const button = document.createElement('button');
  button.className = 'fullscreen-button';
  button.type = 'button';
  button.setAttribute('aria-label', 'Enter full screen');
  button.textContent = 'Full screen';

  const fullscreenElement = () => document.fullscreenElement || document.webkitFullscreenElement;
  const requestFullscreen = () => {
    const root = document.documentElement;
    if (root.requestFullscreen) return root.requestFullscreen();
    if (root.webkitRequestFullscreen) return root.webkitRequestFullscreen();
    return Promise.reject(new Error('Fullscreen is unavailable'));
  };
  const exitFullscreen = () => {
    if (document.exitFullscreen) return document.exitFullscreen();
    if (document.webkitExitFullscreen) return document.webkitExitFullscreen();
    return Promise.resolve();
  };
  const updateButton = () => {
    const active = Boolean(fullscreenElement());
    button.textContent = active ? 'Exit full screen' : 'Full screen';
    button.setAttribute('aria-label', button.textContent);
  };

  button.addEventListener('click', async () => {
    try {
      if (fullscreenElement()) await exitFullscreen();
      else await requestFullscreen();
    } catch {
      button.textContent = 'Use browser full screen';
      window.setTimeout(updateButton, 2200);
    }
  });
  document.addEventListener('fullscreenchange', updateButton);
  document.addEventListener('webkitfullscreenchange', updateButton);
  const backButton = document.querySelector('.back-button');
  const placeControls = () => {
    const banner = document.querySelector('.game-card .game-top, .game .game-top');
    if (!banner) return;
    let host = document.querySelector('.shared-game-banner');
    if (!host) { host = document.createElement('div'); host.className = 'shared-game-banner'; const main = document.querySelector('main'); if (main) main.before(host); else document.body.prepend(host); }
    if (banner.parentElement !== host) host.replaceChildren(banner);
    let actions = banner.querySelector('.game-banner-actions');
    if (!actions) { actions = document.createElement('div'); actions.className = 'game-banner-actions'; banner.append(actions); }
    if (backButton && backButton.parentElement !== actions) actions.append(backButton);
    if (button.parentElement !== actions) actions.append(button);
  };
  placeControls();
  new MutationObserver(placeControls).observe(document.body, { childList:true, subtree:true });
})();

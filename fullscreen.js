(() => {
  const scoreKey = 'year5VocabularyScore';
  const readScore = () => {
    try { return JSON.parse(localStorage.getItem(scoreKey)) || { positive:0, negative:0 }; }
    catch { return { positive:0, negative:0 }; }
  };
  let score = readScore();
  const scoreWidget = document.createElement('div');
  scoreWidget.className = 'score-widget';
  scoreWidget.setAttribute('aria-label', 'Student score');
  scoreWidget.innerHTML = '<span class="score-chip score-positive" title="Correct answers">+<b>0</b></span><span class="score-chip score-negative" title="Incorrect answers">−<b>0</b></span><button type="button" class="new-student-button">New student</button>';
  const renderScore = () => {
    scoreWidget.querySelector('.score-positive b').textContent = score.positive;
    scoreWidget.querySelector('.score-negative b').textContent = score.negative;
  };
  const saveScore = () => { localStorage.setItem(scoreKey, JSON.stringify(score)); renderScore(); };
  window.ScoreTracker = {
    correct() { score.positive += 1; saveScore(); },
    incorrect() { score.negative += 1; saveScore(); }
  };
  const resetDialog = document.createElement('div');
  resetDialog.className = 'score-reset-dialog';
  resetDialog.hidden = true;
  resetDialog.setAttribute('role', 'dialog');
  resetDialog.setAttribute('aria-modal', 'true');
  resetDialog.setAttribute('aria-labelledby', 'score-reset-title');
  resetDialog.innerHTML = '<div class="score-reset-card"><h2 id="score-reset-title">Start a new student?</h2><p>Are you sure you want to reset your score? This will reset all positive and negative scores.</p><div><button type="button" class="reset-cancel">Cancel</button><button type="button" class="reset-confirm">Reset score</button></div></div>';
  document.body.append(resetDialog);
  const closeReset = () => { resetDialog.hidden = true; scoreWidget.querySelector('.new-student-button').focus(); };
  scoreWidget.querySelector('.new-student-button').addEventListener('click', () => {
    resetDialog.hidden = false;
    resetDialog.querySelector('.reset-cancel').focus();
  });
  resetDialog.querySelector('.reset-cancel').addEventListener('click', closeReset);
  resetDialog.querySelector('.reset-confirm').addEventListener('click', () => { score = { positive:0, negative:0 }; saveScore(); closeReset(); });
  resetDialog.addEventListener('click', event => { if (event.target === resetDialog) closeReset(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !resetDialog.hidden) closeReset(); });
  renderScore();
  const recordFeedback = root => {
    const message = root && root.querySelector('.feedback .game-feedback');
    if (!message) return;
    if (message.classList.contains('good')) window.ScoreTracker.correct();
    if (message.classList.contains('nope')) window.ScoreTracker.incorrect();
  };
  // These two games use typed or drawn answers rather than choice buttons.
  document.addEventListener('click', event => {
    const sprint = event.target.closest('[data-spelling-game="sprint"]');
    if (sprint && event.target.closest('[data-check]')) window.setTimeout(() => recordFeedback(sprint), 0);
  });
  document.addEventListener('pointerup', event => {
    const board = event.target.closest('.word-search-grid');
    if (board) window.setTimeout(() => recordFeedback(board.closest('[data-spelling-game]')), 0);
  });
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
  const newGameButton = document.createElement('button');
  newGameButton.className = 'new-game-button';
  newGameButton.type = 'button';
  newGameButton.textContent = 'New game';
  newGameButton.addEventListener('click', () => window.location.reload());
  const backButton = document.querySelector('.back-button');
  const placeControls = () => {
    const banner = document.querySelector('.game-card .game-top, .game .game-top');
    if (!banner) return;
    let host = document.querySelector('.shared-game-banner');
    if (!host) { host = document.createElement('div'); host.className = 'shared-game-banner'; const main = document.querySelector('main'); if (main) main.before(host); else document.body.prepend(host); }
    if (banner.parentElement !== host) host.replaceChildren(banner);
    let actions = banner.querySelector('.game-banner-actions');
    if (!actions) { actions = document.createElement('div'); actions.className = 'game-banner-actions'; banner.append(actions); }
    if (newGameButton.parentElement !== actions) actions.append(newGameButton);
    if (backButton && backButton.parentElement !== actions) actions.append(backButton);
    if (button.parentElement !== actions) actions.append(button);
    if (scoreWidget.parentElement !== banner) banner.insertBefore(scoreWidget, actions);
  };
  if (!document.querySelector('.game-card .game-top, .game .game-top')) document.body.append(scoreWidget);
  placeControls();
  new MutationObserver(placeControls).observe(document.body, { childList:true, subtree:true });
})();

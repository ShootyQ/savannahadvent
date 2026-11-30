const track = new URL('./music/lit-shop-windows.mp3',import.meta.url);

export function connectMusic(button) {
  const player = new Audio();
  player.preload = 'none';
  player.loop = true;
  player.src = track.href;
  let muted = localStorage.getItem('advent-muted') === 'true';

  function show(playing) {
    button.textContent = playing ? 'Pause music' : 'Play music';
    button.setAttribute('aria-pressed',String(playing));
    button.title = 'Lit Shop Windows';
  }

  function clearRetry() {
    document.removeEventListener('pointerup',retry,true);
    document.removeEventListener('keydown',retry,true);
  }

  function retry(event) {
    // Let the dedicated control handle its own click or keyboard activation.
    if (button.contains(event.target) || event.repeat) return;
    start();
  }

  function start() {
    if (muted) return;
    player.play().then(clearRetry).catch(error => {
      show(false);
      if (!muted && error.name === 'NotAllowedError') {
        document.addEventListener('pointerup',retry,true);
        document.addEventListener('keydown',retry,true);
      }
    });
  }

  player.addEventListener('playing',() => show(true));
  player.addEventListener('pause',() => show(false));
  player.addEventListener('error',() => {
    clearRetry();
    show(false);
  });
  button.addEventListener('click',() => {
    muted = !player.paused;
    localStorage.setItem('advent-muted',String(muted));
    if (muted) {
      clearRetry();
      player.pause();
    } else start();
  });
  show(false);
  start();
  return {start,isMuted:() => muted};
}

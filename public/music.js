const positionKey = 'advent-music-position';

const track = new URL('./music/lit-shop-windows.mp3',import.meta.url);

export function connectMusic(button) {
  const player = new Audio();
  player.preload = 'none';
  player.loop = true;
  player.src = track.href;
  let muted = false;
  restore();

  function restore() {
    try {
      muted = localStorage.getItem('advent-muted') === 'true';
      const position = Number(sessionStorage.getItem(positionKey));
      if (Number.isFinite(position) && position >= 0) player.currentTime = position;
    } catch {}
  }

  window.addEventListener('pagehide',() => {
    try { sessionStorage.setItem(positionKey,String(player.currentTime)); } catch {}
  });
  window.addEventListener('pageshow',event => {
    if (!event.persisted) return;
    restore();
    if (muted) player.pause();
    else start();
  });

  function show(playing) {
    button.textContent = playing ? 'Pause music' : 'Play music';
    button.setAttribute('aria-pressed',String(playing));
    button.title = 'Lit Shop Windows';
  }

  function clearRetry() {
    document.removeEventListener('click',retry,true);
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
        document.addEventListener('click',retry,true);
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
    try { localStorage.setItem('advent-muted',String(muted)); } catch {}
    if (muted) {
      clearRetry();
      player.pause();
    } else start();
  });
  show(false);
  start();
  return {start,isMuted:() => muted};
}

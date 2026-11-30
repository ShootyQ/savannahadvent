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

  function start() {
    if (muted) return;
    player.play().catch(() => show(false));
  }

  player.addEventListener('play',() => show(true));
  player.addEventListener('pause',() => show(false));
  player.addEventListener('error',() => show(false));
  button.addEventListener('click',() => {
    muted = !player.paused;
    localStorage.setItem('advent-muted',String(muted));
    if (muted) player.pause();
    else start();
  });
  show(false);
  return {start,isMuted:() => muted};
}

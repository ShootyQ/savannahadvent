import {connectMusic} from './music.js?v=24';
import {makeSnow} from './snowfall.js?v=11';

const snow = document.querySelector('.snow');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const locked = document.body.classList.contains('locked');
const music = connectMusic(document.getElementById('sound'));
const passwordSnow = 100;
const cardSnow = 180;

if (!reducedMotion.matches) makeSnow(snow,locked ? passwordSnow : cardSnow);

const form = document.querySelector('form[action="/unlock"]');
if (form) form.addEventListener('submit',async event => {
  event.preventDefault();
  const button = form.querySelector('button');
  if (button.disabled) return;
  const message = document.getElementById('unlock-message');
  button.disabled = true;
  message.textContent = '';
  music.start();

  try {
    const result = await fetch(form.action,{method:'POST',body:new URLSearchParams(new FormData(form))});
    if (result.status === 401) {
      message.textContent = 'That password didn’t match. Try again.';
      form.elements.passphrase.focus();
      return;
    }

    const destination = new URL(result.url);
    if (!result.ok || destination.origin !== location.origin || destination.pathname !== '/welcome') {
      if (result.ok && destination.origin === location.origin && destination.pathname === '/town.html') {
        location.assign(destination.href);
        return;
      }
      throw new Error('Unable to open calendar');
    }
    const card = new DOMParser().parseFromString(await result.text(),'text/html');
    const stationery = card.querySelector('body.welcome main');
    if (!stationery?.querySelector('h1')) throw new Error('Welcome card is incomplete');

    document.body.classList.replace('locked','welcome');
    document.querySelector('.winter-sky').hidden = false;
    document.querySelector('main').replaceWith(stationery);
    document.title = card.title;
    history.replaceState(null,'',destination.href);
    if (!reducedMotion.matches) makeSnow(snow,cardSnow-passwordSnow);
    const heading = stationery.querySelector('h1');
    heading.tabIndex = -1;
    heading.focus();
  } catch {
    message.textContent = 'The calendar couldn’t open. Try again in a moment.';
  } finally {
    button.disabled = false;
  }
});

import {connectMusic} from './music.js?v=24';

const el = id => document.getElementById(id);
const calendar = el('calendar');
const dialog = el('reveal');
const status = el('status');
const teaser = el('teaser');
const dates = Array.from({length:24}, (_, index) => index + 1);
let state;
let opened = new Set();
let activeRequest = false;
const music = connectMusic(el('sound'));
try { opened = new Set(JSON.parse(localStorage.getItem('advent-opened') || '[]')); } catch {}

let audio;
let bus;
function note(midi, time, duration, loudness, shape = 'sine') {
  const voice = audio.createOscillator();
  const gain = audio.createGain();
  voice.type = shape;
  voice.frequency.value = 440 * 2 ** ((midi - 69) / 12);
  gain.gain.setValueAtTime(.0001, time);
  gain.gain.exponentialRampToValueAtTime(loudness, time + .025);
  gain.gain.exponentialRampToValueAtTime(.0001, time + duration);
  voice.connect(gain).connect(bus);
  voice.start(time);
  voice.stop(time + duration);
}
function startSound() {
  music.start();
  if (music.isMuted()) return;
  if (!audio && window.AudioContext) {
    audio = new AudioContext();
    bus = audio.createGain();
    bus.gain.value = .48;
    bus.connect(audio.destination);
  }
  audio?.resume().catch(() => {});
}

function render() {
  const {latest, complete} = state;
  const current = state.today ?? latest;
  el('date').textContent = state.hold ? 'December 14' : latest ? 'December ' + current : 'December 1–24';
  el('today').hidden = !latest || Boolean(state.hold);
  el('today').textContent = complete ? 'Open the Christmas Eve door' : 'Open today’s door';
  document.dispatchEvent(new Event('advent-state'));
  el('waiting').textContent = state.hold ? 'Today’s door opens at 4 p.m. Savannah time.' : latest ? '' : 'Your first door opens December 1 at midnight, Savannah time.';
  el('days').replaceChildren(...dates.map(day => {
    const available = day <= latest;
    const item = document.createElement(available ? 'button' : 'span');
    item.textContent = day;
    item.setAttribute('aria-label', 'December ' + day + (available ? '' : ', locked'));
    if (opened.has(day)) item.classList.add('opened');
    if (available) item.addEventListener('click', () => day === current && !state.hold ? el('today').click() : reveal(day));
    return item;
  }));

}

async function refresh() {
  try {
    const result = await fetch('/api/state',{cache:'no-store'});
    el('gate').hidden = result.status !== 401;
    calendar.hidden = !result.ok;
    if (result.ok) {
      const updated = await result.json();
      const changed = !state || state.latest !== updated.latest ||
        state.complete !== updated.complete || state.today !== updated.today || state.building !== updated.building || state.hold !== updated.hold;
      state = updated;
      const message = updated.teaser ?? '';
      if (teaser.textContent !== message) teaser.textContent = message;
      if (changed) render();
    } else {
      state = undefined;
      teaser.textContent = '';
      document.dispatchEvent(new Event('advent-state'));
    }
    if (!result.ok && result.status !== 401) {
      status.textContent = 'The town is still getting ready.';
    }
  } catch {
    status.textContent = 'The town couldn’t load. Refresh to try again.';
  }
}
el('gate').querySelector('form').addEventListener('submit', async event => {
  event.preventDefault();
  const field = el('passphrase');
  status.textContent = '';
  try {
    const result = await fetch('/api/login', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({passphrase:field.value})
    });
    if (!result.ok) {
      status.textContent = result.status === 401 ? 'Try the passphrase again.' : 'Please try again in a moment.';
      field.focus();
      return;
    }
    field.value = '';
    await refresh();
    if (!el('today').hidden) el('today').focus();
  } catch {
    status.textContent = 'The town couldn’t load. Try again.';
  }
});

export async function reveal(day) {
  if (activeRequest || dialog.open) return;
  activeRequest = true;
  startSound();
  status.textContent = 'Opening your door…';
  try {
    const result = await fetch('/api/door/' + day);
    if (!result.ok) {
      if (result.status === 401) await refresh();
      status.textContent = 'This door isn’t ready to open yet.';
      return;
    }
    const data = await result.json();
    const art = el('shop-art');
    art.src = data.art;
    status.textContent = '';
    el('door-number').textContent = String(day).padStart(2,'0');
    el('shop-date').textContent = 'December ' + day;
    el('shop-name').textContent = data.shop;
    el('gift-title').textContent = data.gift;
    el('gift-copy').textContent = data.copy;
    dialog.classList.remove('open');
    dialog.showModal();
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!dialog.open) return;
      dialog.classList.add('open');
      if (audio && !music.isMuted()) {
        note(84, audio.currentTime + .02, .8, .11);
        note(91, audio.currentTime + .14, .75, .05);
        note(43, audio.currentTime + .38, .19, .025, 'triangle');
      }
    }));
    opened.add(day);
    localStorage.setItem('advent-opened', JSON.stringify([...opened]));
  } catch {
    status.textContent = 'The door couldn’t load. Try opening it again.';
  } finally {
    activeRequest = false;
  }
}
export function todayDoor() {
  if (!state?.latest || state.hold) return null;
  return {
    day:state.today ?? state.latest,
    index:Number.isInteger(state.building) ? state.building-1 : null
  };
}
el('today').addEventListener('click', () => { const door = todayDoor(); if (door) reveal(door.day); });
el('close').addEventListener('click', () => dialog.close());
el('return-to-town').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', render);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
setInterval(() => { if (!document.hidden) refresh(); }, 15000);
refresh();

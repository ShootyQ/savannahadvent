const el = id => document.getElementById(id);
const calendar = el('calendar');
const dialog = el('reveal');
const town = document.querySelector('.town');
const status = el('status');
const dates = Array.from({length:24}, (_, index) => index + 1);
const coordinates = [
  [53,64],[42,54],[59,51],[36,62],[67,61],[54,44],[71,49],[32,49],
  [45,69],[60,71],[72,72],[30,69],[37,40],[66,39],[48,35],[57,35],
  [27,55],[77,57],[43,77],[55,79],[66,79],[31,77],[74,40],[52,54]
];
let state;
let opened = new Set();
let activeRequest = false;
let nextDoor;
let muted = localStorage.getItem('advent-muted') === 'true';
try { opened = new Set(JSON.parse(localStorage.getItem('advent-opened') || '[]')); } catch {}

for (let index = 0; index < 45; index++) {
  const flake = document.createElement('i');
  const duration = 8 + Math.random() * 15;
  const size = 1 + Math.random() * 4;
  flake.className = 'flake';
  Object.assign(flake.style, {
    left: Math.random() * 100 + '%', width: size + 'px', height: size + 'px',
    opacity: .2 + Math.random() * .65, animationDuration: duration + 's',
    animationDelay: -Math.random() * duration + 's'
  });
  document.querySelector('.snow').append(flake);
}

let audio;
let bus;
let timer;
let phrase = 0;
const chords = [[48,55,64],[45,52,60],[41,48,57],[43,50,62],[48,55,64],[40,47,55],[41,48,60],[43,50,59]];
const melody = [[72,76,79],[76,72,69],[69,72,77],[74,71,67],[72,76,81],[79,76,71],[72,69,65],[67,71,74]];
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
function playPhrase() {
  const time = audio.currentTime + .05;
  chords[phrase].forEach((pitch, index) => note(pitch, time + index * .38, 2.3, .026, 'triangle'));
  melody[phrase].forEach((pitch, index) => note(pitch, time + .46 + index * .73, 1.35, .065));
  phrase = (phrase + 1) % chords.length;
}
function updateSound() {
  const playing = Boolean(audio && !muted);
  el('sound').textContent = playing ? 'Mute music' : 'Play music';
  el('sound').setAttribute('aria-pressed', String(playing));
  if (bus) bus.gain.setTargetAtTime(playing ? .48 : 0, audio.currentTime, .12);
  if (playing && !timer) {
    playPhrase();
    timer = setInterval(playPhrase, 3000);
  } else if (!playing && timer) {
    clearInterval(timer);
    timer = undefined;
  }
}
function startSound() {
  if (!muted && !audio && window.AudioContext) {
    audio = new AudioContext();
    bus = audio.createGain();
    bus.connect(audio.destination);
  }
  if (!muted) audio?.resume().catch(() => {});
  updateSound();
}
el('sound').addEventListener('click', () => {
  muted = Boolean(audio && !muted);
  localStorage.setItem('advent-muted', String(muted));
  startSound();
});
updateSound();

function render() {
  const {latest, complete} = state;
  const current = state.today ?? latest;
  el('date').textContent = latest ? 'December ' + current : 'December 1–24';
  el('today').hidden = !latest;
  el('today').textContent = complete ? 'Revisit Christmas Eve' : opened.has(current) ? 'Reopen today’s door' : 'Open today’s door';
  el('waiting').textContent = latest ? '' : 'The first door opens December 1.';
  town.style.setProperty('--focus', (coordinates[current - 1]?.[0] || 50) + '%');
  el('days').replaceChildren(...dates.map(day => {
    const available = day <= latest;
    const item = document.createElement(available ? 'button' : 'span');
    item.textContent = day;
    item.setAttribute('aria-label', 'December ' + day + (available ? '' : ', locked'));
    if (opened.has(day)) item.classList.add('opened');
    if (available) item.addEventListener('click', () => reveal(day));
    return item;
  }));
  el('markers').replaceChildren(...dates.filter(day => day <= latest && (opened.has(day) || day === current)).map(day => {
    const item = document.createElement('button');
    item.type = 'button';
    item.tabIndex = -1;
    item.className = 'marker' + (day === current ? ' current' : '');
    item.style.setProperty('--x', coordinates[day - 1][0] + '%');
    item.style.setProperty('--y', coordinates[day - 1][1] + '%');
    item.addEventListener('click', () => reveal(day));
    return item;
  }));
  if (current && nextDoor !== current) {
    nextDoor = current;
    new Image().src = '/shop/' + current;
  }
}

async function refresh() {
  try {
    const result = await fetch('/api/state');
    el('gate').hidden = result.status !== 401;
    calendar.hidden = !result.ok;
    if (result.ok) {
      const updated = await result.json();
      const changed = !state || state.latest !== updated.latest ||
        state.complete !== updated.complete || state.today !== updated.today;
      state = updated;
      if (changed) render();
    } else if (result.status !== 401) {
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

async function reveal(day) {
  if (activeRequest || dialog.open) return;
  activeRequest = true;
  startSound();
  status.textContent = '';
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
    await art.decode().catch(() => {});
    el('shop-date').textContent = 'December ' + day;
    el('shop-name').textContent = data.shop;
    el('gift-title').textContent = data.gift;
    el('gift-copy').textContent = data.copy;
    dialog.classList.remove('open');
    dialog.showModal();
    requestAnimationFrame(() => requestAnimationFrame(() => {
      dialog.classList.add('open');
      if (audio && !muted) {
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
el('today').addEventListener('click', () => reveal(state.today ?? state.latest));
el('close').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', render);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
setInterval(() => { if (!document.hidden) refresh(); }, 15000);
refresh();

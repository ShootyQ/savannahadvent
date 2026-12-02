import test from 'node:test';
import assert from 'node:assert/strict';
import {calendar, unlocked} from '../src/worker.mjs';

test('Savannah midnight boundaries and Christmas Eve retention', () => {
  assert.equal(unlocked(new Date('2026-12-14T20:59:59Z')),13);
  assert.equal(unlocked(new Date('2026-12-14T21:00:00Z')),14);
  for (let day = 1; day <= 24; day++) {
    const midnight = Date.UTC(2026, 11, day, 5);
    assert.equal(unlocked(new Date(midnight - 1)), day - 1);
    assert.equal(unlocked(new Date(midnight)), day === 14 ? 13 : day);
  }
  assert.equal(unlocked(new Date('2027-01-01T00:00:00Z')), 24);
});

test('passphrase, signed session, and future copy and art protection', async () => {
  let now = new Date('2026-12-01T05:00:00Z');
  const art = {type:'image/webp', body:'art'};
  const app = calendar({'/shop/1':art,'/shop/2':art}, () => now);
  const env = {
    ADVENT_PASSPHRASE:'test-passphrase', ADVENT_SESSION_KEY:'test-session-key',
    ADVENT_REVEALS:JSON.stringify([['Bakery','Pastry','Kitchen'],['Bookshop','Book','Desk']])
  };
  const fetch = (path, init) => app.fetch(new Request('https://advent.example' + path, init), env);
  const login = passphrase => fetch('/api/login', {method:'POST',body:JSON.stringify({passphrase})});
  assert.equal((await fetch('/shop/1')).status, 401);
  assert.equal((await login('wrong')).status, 401);
  const result = await login('test-passphrase');
  assert.equal(result.status, 200);
  assert.match(result.headers.get('Set-Cookie'), /HttpOnly; Secure; SameSite=Lax; Max-Age=31536000/);
  const headers = {Cookie:result.headers.get('Set-Cookie').split(';')[0]};
  assert.equal((await fetch('/api/door/2', {headers})).status, 404);
  assert.equal((await fetch('/shop/2', {headers})).status, 404);
  assert.equal((await (await fetch('/api/door/1', {headers})).json()).gift, 'Pastry');
  now = new Date('2026-12-02T05:00:00Z');
  assert.equal(await (await fetch('/shop/2', {headers})).text(), 'art');
  assert.equal((await fetch('/api/door/1', {headers})).status, 200);
  now = new Date('2027-12-01T05:00:00Z');
  assert.equal((await fetch('/api/door/1', {headers})).status, 401);
});

test('password gate protects the card, town, music and every door', async () => {
  let now = new Date('2026-12-01T04:59:59Z');
  const assets = {
    '/unlock.html':{type:'text/html',body:'Password <!-- unlock-message -->'},
    '/welcome.html':{type:'text/html',body:'<!-- welcome-letter -->'},
    '/welcome.css':{type:'text/css',body:'body {}'},
    '/welcome.js':{type:'text/javascript',body:'// arrival'},
    '/snowfall.js':{type:'text/javascript',body:'// snow'},
    '/snowfall.css':{type:'text/css',body:'.snow {}'},
    '/music.js':{type:'text/javascript',body:'// music'},
    '/music/lit-shop-windows.mp3':{type:'audio/mpeg',body:new Uint8Array([1,2,3])},
    '/town.html':{type:'text/html',body:'town'},
    '/art/town.webp':{type:'image/webp',body:'town art'},
    '/music/track.mp3':{type:'audio/mpeg',body:new Uint8Array([1,2,3])},
    '/shop/1':{type:'image/webp',body:'day 1 art'},
    '/shop/2':{type:'image/webp',body:'day 2 art'}
  };
  const app = calendar(assets, () => now);
  const env = {
    ADVENT_PASSPHRASE:'test-passphrase', ADVENT_SESSION_KEY:'test-session-key',
    ADVENT_WELCOME:JSON.stringify({heading:'Dear <friend>',paragraphs:['One & two'],signature:'Tester'}),
    ADVENT_REVEALS:JSON.stringify([['Bakery','Pastry','Kitchen'],['Bookshop','Book','Desk']])
  };
  const fetch = (path,init) => app.fetch(new Request('https://advent.example' + path,init),env);
  const login = (passphrase,headers) => fetch('/unlock',{
    method:'POST',body:new URLSearchParams({passphrase}),headers
  });
  const routes = ['/', '/welcome', '/welcome.html', '/town.html', '/art/town.webp', '/music/track.mp3'];
  for (const path of routes) {
    for (const method of ['GET','HEAD']) {
      const denied = await fetch(path,{method});
      assert.equal(denied.status,302);
      assert.equal(denied.headers.get('Location'),'/unlock');
    }
  }
  const unlock = await fetch('/unlock');
  assert.equal(unlock.status,200);
  assert.equal(unlock.headers.get('Referrer-Policy'),'same-origin');
  for (const path of ['/welcome.css','/welcome.js','/snowfall.css','/snowfall.js','/music.js']) {
    assert.equal((await fetch(path)).status,200);
  }
  const music = '/music/lit-shop-windows.mp3';
  const intro = await fetch(music,{headers:{Range:'bytes=1-2'}});
  assert.equal(intro.status,206);
  assert.equal(intro.headers.get('Content-Range'),'bytes 1-2/3');
  assert.deepEqual(new Uint8Array(await intro.arrayBuffer()),new Uint8Array([2,3]));
  assert.equal((await fetch(music,{method:'HEAD'})).headers.get('Content-Length'),'3');
  for (const path of ['/api/state','/api/door/1','/shop/1']) {
    assert.equal((await fetch(path)).status,401);
  }
  const wrong = await login('other password');
  assert.equal(wrong.status,401);
  assert.match(await wrong.text(),/password didn’t match/);
  assert.equal(wrong.headers.get('Set-Cookie'),null);
  assert.equal((await login('test-passphrase',{Origin:'https://another.example'})).status,403);

  assert.equal((await login('test-passphrase',{Origin:'null'})).status,403);
  const formHeaders = {Origin:'https://advent.example'};
  const loginResult = await login('test-passphrase',formHeaders);
  assert.equal(loginResult.status,303);
  const cookie = loginResult.headers.get('Set-Cookie').split(';')[0];
  const headers = {Cookie:cookie};
  assert.equal((await fetch('/',{headers})).headers.get('Location'),'/welcome');
  const note = await fetch('/welcome',{headers});
  assert.match(await note.text(),/Dear &lt;friend&gt;.*One &amp; two/);
  assert.equal(note.headers.get('Cache-Control'),'private, no-store');
  assert.equal(note.headers.get('Referrer-Policy'),'same-origin');
  const entered = await fetch('/enter-town',{method:'POST',headers:{...headers,...formHeaders}});
  assert.equal(entered.status,303);
  assert.equal(entered.headers.get('Location'),'/town.html');
  const visited = entered.headers.get('Set-Cookie').split(';')[0];
  const returning = {Cookie:cookie + '; ' + visited};
  assert.equal((await fetch('/',{headers:returning})).headers.get('Location'),'/town.html');
  assert.equal((await fetch('/welcome',{headers:returning})).status,200);
  assert.equal((await fetch('/town.html',{headers:returning})).status,200);
  assert.equal((await fetch('/music/track.mp3',{headers:{...headers,Range:'bytes=0-1'}})).status,206);

  assert.equal((await (await fetch('/api/state',{headers})).json()).latest,0);
  assert.equal((await fetch('/api/door/1',{headers})).status,404);
  assert.equal((await fetch('/shop/1',{headers})).status,404);
  now = new Date('2026-12-01T05:00:00Z');
  assert.equal((await fetch('/api/door/1',{headers})).status,200);
  assert.equal((await fetch('/api/door/2',{headers})).status,404);
  assert.equal((await fetch('/shop/2',{headers})).status,404);
  now = new Date('2027-11-30T04:59:58Z');
  assert.equal((await fetch('/town.html',{headers:returning})).status,200);
  now = new Date('2027-12-01T05:00:00Z');
  assert.equal((await fetch('/town.html',{headers:returning})).headers.get('Location'),'/unlock');
});

test('teasers appear one at a time without unlocking the next door', async () => {
  let now = new Date('2026-12-02T18:59:59Z');
  const messages = [19,21,23,25,27].map((hour,index) => ({
    at:new Date(Date.UTC(2026,11,2,hour)).toISOString(),text:'Hint ' + (index+1)
  }));
  const env = {
    ADVENT_PASSPHRASE:'test-passphrase', ADVENT_SESSION_KEY:'test-session-key',
    ADVENT_TEASERS:JSON.stringify({expires:'2026-12-03T05:00:00Z',messages}),
    ADVENT_REVEALS:JSON.stringify([[],[],['The Day Spa','Unwind','Spa details',23]])
  };
  const app = calendar({},() => now);
  const fetch = (path,init) => app.fetch(new Request('https://advent.example' + path,init),env);
  const login = await fetch('/api/login',{method:'POST',body:JSON.stringify({passphrase:'test-passphrase'})});
  const headers = {Cookie:login.headers.get('Set-Cookie').split(';')[0]};
  const state = async () => (await fetch('/api/state',{headers})).json();
  assert.equal((await state()).teaser,null);
  for (const message of messages) {
    now = new Date(message.at);
    assert.equal((await state()).teaser,message.text);
    assert.equal((await fetch('/api/state')).status,401);
    assert.equal((await fetch('/api/door/3',{headers})).status,404);
  }
  now = new Date('2026-12-03T04:59:59Z');
  assert.equal((await state()).teaser,messages.at(-1).text);
  now = new Date('2026-12-03T05:00:00Z');
  const midnight = await state();
  assert.equal(midnight.teaser,null);
  assert.equal(midnight.building,23);
  const day3 = await fetch('/api/door/3',{headers});
  assert.equal((await day3.json()).gift,'Unwind');
});

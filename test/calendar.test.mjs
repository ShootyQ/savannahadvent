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
  assert.match(result.headers.get('Set-Cookie'), /HttpOnly; Secure; SameSite=Strict/);
  const headers = {Cookie:result.headers.get('Set-Cookie').split(';')[0]};
  assert.equal((await fetch('/api/door/2', {headers})).status, 404);
  assert.equal((await fetch('/shop/2', {headers})).status, 404);
  assert.equal((await (await fetch('/api/door/1', {headers})).json()).gift, 'Pastry');
  now = new Date('2026-12-02T05:00:00Z');
  assert.equal(await (await fetch('/shop/2', {headers})).text(), 'art');
  assert.equal((await fetch('/api/door/1', {headers})).status, 200);
  now = new Date('2027-04-01T00:00:00Z');
  assert.equal((await fetch('/api/door/1', {headers})).status, 401);
});

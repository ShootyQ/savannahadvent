const decoder = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23'
});
const encoder = new TextEncoder();
const YEAR = 2026;
const SESSION_SECONDS = 45 * 86400;

export function unlocked(date) {
  const parts = Object.fromEntries(decoder.formatToParts(date).map(({type, value}) => [type, Number(value)]));
  if (parts.year < YEAR || (parts.year === YEAR && parts.month < 12)) return 0;
  if (parts.year > YEAR || parts.day > 24) return 24;
  return parts.day === 14 && parts.hour < 16 ? 13 : parts.day;
}

function response(body, status = 200, headers = {}) {
  return new Response(body, {status, headers: {
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex, nofollow',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    ...headers
  }});
}

const json = (data, status, headers) => response(JSON.stringify(data), status, {
  'Content-Type': 'application/json; charset=utf-8', ...headers
});

async function sign(secret, value) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']);
  const bytes = await crypto.subtle.sign('HMAC', key, encoder.encode(value));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}

function equal(a, b) {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

function audioResponse(request,asset) {
  const headers = {'Content-Type':asset.type,'Accept-Ranges':'bytes'};
  const size = asset.body.length;
  const requested = request.method === 'GET' && request.headers.get('Range');
  if (!requested) {
    return response(request.method === 'HEAD' ? null : asset.body,200,
      {...headers,'Content-Length':String(size)});
  }
  const match = /^bytes=(\d*)-(\d*)$/.exec(requested);
  if (!match || (!match[1] && !match[2])) {
    return response(null,416,{...headers,'Content-Range':'bytes */'+size});
  }
  const start = match[1] ? Number(match[1]) : Math.max(0,size-Number(match[2]));
  const end = match[1] && match[2] ? Math.min(size-1,Number(match[2])) : size-1;
  if (start >= size || end < start) {
    return response(null,416,{...headers,'Content-Range':'bytes */'+size});
  }
  return response(asset.body.subarray(start,end+1),206,{
    ...headers,'Content-Range':'bytes '+start+'-'+end+'/'+size,'Content-Length':String(end-start+1)
  });
}

export function calendar(assets, clock = () => new Date()) {
  return {
    async fetch(request, env = {}) {
      const url = new URL(request.url);
      const now = clock();
      const {ADVENT_PASSPHRASE: passphrase, ADVENT_SESSION_KEY: secret} = env;
      const asset = assets[url.pathname === '/' ? '/town.html' : url.pathname];
      if (asset?.type === 'audio/mpeg' && (request.method === 'GET' || request.method === 'HEAD')) {
        return audioResponse(request,asset);
      }
      if (request.method === 'GET' && asset && !url.pathname.startsWith('/shop/')) {
        return response(asset.body, 200, {'Content-Type': asset.type});
      }
      if (!url.pathname.startsWith('/api/') && !url.pathname.startsWith('/shop/')) return response(null, 404);
      if (!passphrase || !secret) return json({error: 'The calendar is being prepared.'}, 503);
      if (url.pathname === '/api/login' && request.method === 'POST') {
        if (request.headers.get('Origin') && request.headers.get('Origin') !== url.origin) return json({}, 403);
        let input;
        try { input = (await request.json()).passphrase; } catch { return json({}, 400); }
        if (typeof input !== 'string' || input.length > 256 ||
          !equal(await sign(secret, input), await sign(secret, passphrase))) return json({error: 'Try the passphrase again.'}, 401);
        const expiry = String(Math.floor(now.getTime() / 1000) + SESSION_SECONDS);
        const token = expiry + '.' + await sign(secret, 'advent:' + expiry);
        return json({}, 200, {'Set-Cookie': 'advent=' + token + '; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=' + SESSION_SECONDS});
      }
      if (request.method !== 'GET') return response(null, 405);
      const cookie = request.headers.get('Cookie')?.match(/(?:^|;\s*)advent=(\d+)\.([a-f0-9]{64})(?:;|$)/);
      if (!cookie || Number(cookie[1]) <= now.getTime() / 1000 ||
        !equal(cookie[2], await sign(secret, 'advent:' + cookie[1]))) return json({}, 401);
      const latest = unlocked(now);
      const entries = JSON.parse(env.ADVENT_REVEALS || '[]');
      if (url.pathname === '/api/state') {
        const hold = latest === 13 && now >= new Date('2026-12-14T05:00:00Z');
        const building = latest && !hold ? entries[latest-1]?.[3] ?? latest : null;
        return json({latest,hold,building,complete:latest === 24 && now >= new Date('2026-12-25T05:00:00Z')});
      }
      const match = url.pathname.match(/^\/(api\/door\/|shop\/)([1-9]|1\d|2[0-4])$/);
      if (!match || Number(match[2]) > latest) return response(null, 404);
      const day = Number(match[2]);
      const entry = entries[day-1];
      const art = assets['/shop/' + (entry?.[3] ?? day)];
      if (match[1] === 'shop/') return art ? response(art.body,200,{'Content-Type':art.type}) : response(null,404);
      if (!entry) return json({error:'This surprise is still being prepared.'},503);
      return json({shop:entry[0],gift:entry[1],copy:entry[2],art:'/shop/'+day});
    }
  };
}

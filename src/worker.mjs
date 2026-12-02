const decoder = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23'
});
const encoder = new TextEncoder();
const YEAR = 2026;
const arrivalAssets = new Set([
  '/welcome.css', '/welcome.js', '/snowfall.css', '/snowfall.js',
  '/music.js', '/music/lit-shop-windows.mp3'
]);
const SESSION_SECONDS = 365 * 86400;
const COOKIE_ATTRIBUTES = '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=' + SESSION_SECONDS;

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

function html(body,status=200) {
  // Native POST forms need a same-origin Origin header. A no-referrer document
  // policy can turn it into "null", which the cross-origin check rejects.
  return response(body,status,{
    'Content-Type':'text/html; charset=utf-8',
    'Referrer-Policy':'same-origin'
  });
}

function redirect(location,status=302,cookie) {
  const headers = {Location:location};
  if (cookie) headers['Set-Cookie'] = cookie + COOKIE_ATTRIBUTES;
  return response(null,status,headers);
}

function escapeHtml(value) {
  const entities = {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
  return value.replace(/[&<>"']/g, character => entities[character]);
}

function renderWelcome(template, value) {
  let letter;
  try { letter = JSON.parse(value); } catch { return html('The welcome card is still being prepared.',503); }
  if (typeof letter?.heading !== 'string' || typeof letter.signature !== 'string' ||
      !Array.isArray(letter.paragraphs) || letter.paragraphs.some(text => typeof text !== 'string')) {
    return html('The welcome card is still being prepared.',503);
  }
  const paragraphs = letter.paragraphs.map(text => '<p>' + escapeHtml(text) + '</p>').join('');
  const body = '<h1>' + escapeHtml(letter.heading) + '</h1><div class="letter">' + paragraphs +
    '<p class="signature">' + escapeHtml(letter.signature) + '</p></div>';
  return html(template.replace('<!-- welcome-letter -->',() => body));
}

function activeTeaser(value, now) {
  if (!value) return null;
  let schedule;
  try { schedule = JSON.parse(value); } catch { return null; }
  if (!Array.isArray(schedule?.messages) || !(now < Date.parse(schedule.expires))) return null;
  const message = schedule.messages.findLast(item =>
    typeof item?.text === 'string' && now >= Date.parse(item.at));
  return message?.text ?? null;
}

async function hasSession(request, secret, now) {
  const session = request.headers.get('Cookie')?.match(/(?:^|;\s*)advent=(\d+)\.([a-f0-9]{64})(?:;|$)/);
  return secret && session && Number(session[1]) > now.getTime() / 1000 &&
    equal(session[2], await sign(secret, 'advent:' + session[1]));
}

export function calendar(assets, clock = () => new Date()) {
  return {
    async fetch(request, env = {}) {
      const url = new URL(request.url);
      const path = url.pathname;
      const method = request.method;
      const now = clock();
      const {ADVENT_PASSPHRASE:passphrase, ADVENT_SESSION_KEY:secret} = env;
      const ready = passphrase && secret;
      const origin = request.headers.get('Origin');
      if (method === 'POST' && origin && origin !== url.origin) return response(null,403);

      if (method === 'POST' && (path === '/unlock' || path === '/api/login')) {
        const form = path === '/unlock';
        if (!ready) return form ? html('The calendar is being prepared.',503) :
          json({error:'The calendar is being prepared.'},503);
        let input;
        try {
          input = form ? (await request.formData()).get('passphrase') : (await request.json()).passphrase;
        } catch {
          return response(null,400);
        }
        if (typeof input !== 'string' || input.length > 256 ||
            !equal(await sign(secret,input), await sign(secret,passphrase))) {
          const message = 'That password didn’t match. Try again.';
          return form ? html(assets['/unlock.html'].body.replace('<!-- unlock-message -->',message),401) :
            json({error:message},401);
        }
        const expiry = Math.floor(now.getTime() / 1000) + SESSION_SECONDS;
        const cookie = 'advent=' + expiry + '.' + await sign(secret,'advent:' + expiry);
        return form ? redirect('/',303,cookie) : json({},200,{'Set-Cookie':cookie + COOKIE_ATTRIBUTES});
      }

      if (path === '/unlock' && (method === 'GET' || method === 'HEAD')) {
        if (await hasSession(request,secret,now)) return redirect('/');
        return html(method === 'HEAD' ? null : assets['/unlock.html'].body);
      }
      const asset = assets[path];
      const read = method === 'GET' || method === 'HEAD';
      const serveAsset = () => asset.type === 'audio/mpeg' ? audioResponse(request,asset) :
        response(method === 'HEAD' ? null : asset.body,200,{'Content-Type':asset.type});
      if (read && asset && arrivalAssets.has(path)) return serveAsset();

      if (!await hasSession(request,secret,now)) {
        if (path.startsWith('/api/') || path.startsWith('/shop/')) {
          return ready ? json({},401) : json({error:'The calendar is being prepared.'},503);
        }
        if (method === 'GET' || method === 'HEAD') return redirect('/unlock');
        return response(null,401);
      }

      if (path === '/enter-town' && method === 'POST') {
        return redirect('/town.html',303,'advent-welcome=1');
      }
      if (method === 'GET' || method === 'HEAD') {
        if (path === '/unlock.html') return redirect('/');
        if (path === '/' || path === '/index.html') {
          const welcomed = /(?:^|;\s*)advent-welcome=1(?:;|$)/.test(request.headers.get('Cookie') ?? '');
          return redirect(welcomed ? '/town.html' : '/welcome');
        }
        if (path === '/welcome' || path === '/welcome.html') {
          return method === 'HEAD' ? html(null) : renderWelcome(assets['/welcome.html'].body,env.ADVENT_WELCOME);
        }
        if (asset && !path.startsWith('/shop/')) return serveAsset();
      }
      if (method !== 'GET') return response(null,405);

      const latest = unlocked(now);
      if (path === '/api/state') {
        const entries = JSON.parse(env.ADVENT_REVEALS || '[]');
        const hold = latest === 13 && now >= new Date('2026-12-14T05:00:00Z');
        const building = latest && !hold ? entries[latest-1]?.[3] ?? latest : null;
        return json({
          latest,hold,building,complete:latest === 24 && now >= new Date('2026-12-25T05:00:00Z'),
          teaser:activeTeaser(env.ADVENT_TEASERS,now)
        });
      }
      const match = path.match(/^\/(api\/door\/|shop\/)([1-9]|1\d|2[0-4])$/);
      if (!match || Number(match[2]) > latest) return response(null,404);
      const entries = JSON.parse(env.ADVENT_REVEALS || '[]');
      const day = Number(match[2]);
      const entry = entries[day-1];
      const art = assets['/shop/' + (entry?.[3] ?? day)];
      if (match[1] === 'shop/') return art ? response(art.body,200,{'Content-Type':art.type}) : response(null,404);
      if (!entry) return json({error:'This surprise is still being prepared.'},503);
      return json({shop:entry[0],gift:entry[1],copy:entry[2],art:'/shop/'+day});
    }
  };
}

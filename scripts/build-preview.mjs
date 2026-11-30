import {cp, mkdir, readFile, rm, writeFile} from 'node:fs/promises';

const output = 'pages-dist';
await rm(output, {recursive: true, force: true});
await cp('public', output, {recursive: true});
await mkdir(output + '/api/door', {recursive: true});

const app = await readFile('public/app.js', 'utf8');
await writeFile(output + '/app.js', app
  .replace("fetch('/api/state',{cache:'no-store'})", "fetch('./api/map-state.json',{cache:'no-store'})")
  .replace("fetch('/api/door/' + day)", "fetch('./api/door/' + day + '.json')"));
await writeFile(output + '/api/map-state.json', JSON.stringify({latest:1,today:1,building:1}));
await writeFile(output + '/api/door/1.json', JSON.stringify({
  shop:'The Bakery',
  gift:'Breakfast from the good bakery',
  copy:'A warm pastry and a hot drink are waiting for you.',
  art:'./shop/1.webp'
}));

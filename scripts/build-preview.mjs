import {cp, mkdir, readFile, rm, writeFile} from 'node:fs/promises';

const output = 'pages-dist';
await rm(output, {recursive: true, force: true});
await cp('public', output, {recursive: true});
await mkdir(output + '/api/door', {recursive: true});

const welcome = await readFile('public/welcome.html','utf8');
await writeFile(output + '/index.html',welcome
  .replace('<!-- welcome-letter -->', '<h1>Welcome to the town</h1><div class="letter"><p>Snow is falling on Winter in Savannah. Explore the town and try opening the sample advent door.</p></div>')
  .replace(/<form action="\/enter-town" method="post">[\s\S]*?<\/form>/,
    '<a class="enter-town" href="./town.html">Enter the Christmas town <span aria-hidden="true">✦</span></a>'));
const town = await readFile('public/town.html','utf8');
await writeFile(output + '/town.html',town.replace('href="/welcome">Read Andy’s note','href="./">Welcome card'));
await rm(output + '/unlock.html');
await rm(output + '/welcome.html');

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

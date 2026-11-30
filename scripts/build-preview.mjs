import {cp, mkdir, readFile, rm, writeFile} from 'node:fs/promises';

const output = 'pages-dist';
await rm(output, {recursive: true, force: true});
await cp('public', output, {recursive: true});
await mkdir(output + '/api/door', {recursive: true});

const html = await readFile('public/index.html', 'utf8');
await writeFile(output + '/index.html', html.replaceAll(/(href|src|srcset)="\//g, '$1="./')
  .replace('December in Savannah</p>', 'December in Savannah · Preview</p>')
  .replace('<details id="past">', '<details id="past" open>')
  .replace('>December calendar</summary>', '>Choose any door</summary>'));

const app = await readFile('public/app.js', 'utf8');
await writeFile(output + '/app.js', app
  .replace("fetch('/api/state')", "fetch('./api/state.json')")
  .replace("fetch('/api/door/' + day)", "fetch('./api/door/' + day + '.json')"));
await writeFile(output + '/api/state.json', JSON.stringify({latest:1,today:1}));
await writeFile(output + '/api/door/1.json', JSON.stringify({
  shop:'The Bakery',
  gift:'Breakfast from the good bakery',
  copy:'A warm pastry and a hot drink are waiting for you.',
  art:'./shop/1.webp'
}));

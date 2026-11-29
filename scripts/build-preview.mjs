import {cp, mkdir, readFile, rm, writeFile} from 'node:fs/promises';

const output = 'pages-dist';
const shops = [
  'The Bakery', 'The Bookshop', 'The Flower Shop', 'The Takeout Window',
  'The Sweet Shop', 'The Tailor', 'The Cinema', 'The Hardware Store',
  'The Café', 'The Record Shop', 'The Bath Shop', 'The Pizzeria',
  'The Stationery Shop', 'The Hotel', 'The Bottle Shop', 'The Game Shop',
  'The Ornament Shop', 'The Theater', 'The Corner Shop', 'The Christmas Trolley',
  'The Ice Cream Parlor', 'The Restaurant', 'The Day Spa', 'Your Front Door'
];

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
  .replace("fetch('/api/door/' + day)", "fetch('./api/door/' + day + '.json')")
  .replace("'/shop/' + current", "'./shop/' + current + '.webp'"));

await writeFile(output + '/api/state.json', JSON.stringify({latest: 24, today: 1}));
for (const [index, shop] of shops.entries()) {
  const day = index + 1;
  await writeFile(output + '/api/door/' + day + '.json', JSON.stringify({
    shop,
    gift: day === 1 ? 'A warm pastry' : 'A little surprise',
    copy: 'Sample reveal for the preview.',
    art: './shop/' + day + '.webp'
  }));
}

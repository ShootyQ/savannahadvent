import {mkdir, readdir, readFile, writeFile} from 'node:fs/promises';
import {extname, join} from 'node:path';

const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp','.mp3':'audio/mpeg'};
const binaryTypes = new Set(['image/webp','audio/mpeg']);
const assets = {};
async function collect(directory, route = '') {
  for (const file of await readdir(directory, {withFileTypes:true})) {
    const path = join(directory, file.name);
    const url = route + '/' + file.name;
    if (file.isDirectory()) await collect(path, url);
    else if (types[extname(path)]) {
      const body = await readFile(path);
      const type = types[extname(path)];
      const binary = binaryTypes.has(type);
      assets[url.replace(/^\/shop\/(\d+)\.webp$/, '/shop/$1')] = {
        type, binary, body: body.toString(binary ? 'base64' : 'utf8')
      };
    }
  }
}
await collect('public');
await mkdir('dist/server', {recursive:true});
const worker = await readFile('src/worker.mjs','utf8');
await writeFile('dist/server/index.js', worker + '\nconst assets = ' + JSON.stringify(assets) + `;
for (const asset of Object.values(assets)) {
  if (asset.binary) asset.body = Uint8Array.from(atob(asset.body), char => char.charCodeAt(0));
}
export default calendar(assets);
`);

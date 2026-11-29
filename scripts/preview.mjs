import {createServer} from 'node:http';
import worker from '../dist/server/index.js';

createServer(async (incoming, outgoing) => {
  try {
    const url = new URL(incoming.url, 'http://' + incoming.headers.host);
    const options = {method: incoming.method, headers: incoming.headers};
    if (incoming.method === 'POST') {
      options.body = incoming;
      options.duplex = 'half';
    }
    const result = await worker.fetch(new Request(url, options), process.env);
    outgoing.writeHead(result.status, Object.fromEntries(result.headers));
    outgoing.end(Buffer.from(await result.arrayBuffer()));
  } catch {
    outgoing.writeHead(500).end('Preview error');
  }
}).listen(Number(process.env.PORT || 4173), '0.0.0.0');

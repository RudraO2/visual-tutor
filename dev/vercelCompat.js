import { URL } from 'node:url';

// Polyfills the small surface Vercel's Node serverless runtime adds on top of raw
// Node req/res (req.query, req.body, res.status/json/send), so api/*.js handlers
// run unmodified under Vite's dev middleware. Streaming (res.writeHead/write/end)
// already works natively since these are real Node http objects.
async function readJsonBody(req) {
  if (req.method === 'GET' || req.method === 'HEAD') return undefined;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (chunks.length === 0) return undefined;
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

export function withVercelCompat(handler) {
  return async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    req.query = Object.fromEntries(url.searchParams.entries());
    req.body = await readJsonBody(req);

    res.status = (code) => {
      res.statusCode = code;
      return res;
    };
    res.json = (data) => {
      if (!res.headersSent) res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(data));
      return res;
    };
    res.send = (data) => {
      res.end(typeof data === 'string' ? data : JSON.stringify(data));
      return res;
    };

    try {
      await handler(req, res);
    } catch (err) {
      console.error('Unhandled error in dev API handler:', err);
      if (!res.headersSent) {
        res.status(500).json({ error: { code: 'internal_error', message: err.message } });
      } else {
        res.end();
      }
    }
  };
}

import path from 'node:path';
import fs from 'node:fs';
import { withVercelCompat } from './vercelCompat.js';

// Dev-only Vite plugin that mounts api/*.js (Vercel-style serverless handlers) as
// middleware, so `npm run dev` alone exercises the real request/response code paths
// with no Vercel CLI/login required. Uses server.ssrLoadModule so edits to api/*.js
// (and anything they import, like src/lib/schemas) are picked up without restarting.
export function apiShimPlugin() {
  return {
    name: 'visual-tutor-api-shim',
    apply: 'serve',
    configureServer(server) {
      const apiDir = path.resolve(server.config.root, 'api');
      if (!fs.existsSync(apiDir)) return;
      const routeNames = fs
        .readdirSync(apiDir)
        .filter((f) => f.endsWith('.js') && !f.startsWith('_'))
        .map((f) => f.replace(/\.js$/, ''));

      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next();
        const name = req.url.split('?')[0].replace('/api/', '');
        if (!routeNames.includes(name)) return next();

        try {
          const modulePath = path.join(apiDir, `${name}.js`);
          const mod = await server.ssrLoadModule(modulePath);
          await withVercelCompat(mod.default)(req, res);
        } catch (err) {
          console.error(`API shim error for /api/${name}:`, err);
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: { code: 'internal_error', message: err.message } }));
          }
        }
      });
    },
  };
}

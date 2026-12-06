import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import dotenv from 'dotenv';
import fs from 'fs';
import type { IncomingMessage, ServerResponse } from 'http';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';

const API_ROUTES: Record<string, string> = {
  '/api/health': '/api/health.ts',
  '/api/analyze': '/api/analyze.ts',
  '/api/recovery': '/api/recovery.ts',
  '/api/quiz': '/api/quiz.ts',
};

const MAX_DEV_BODY_BYTES = 4.5 * 1024 * 1024;

function readRequestBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_DEV_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (chunks.length === 0) {
        resolve(undefined);
        return;
      }
      const raw = Buffer.concat(chunks).toString('utf8');
      const contentType = req.headers['content-type'] ?? '';
      if (contentType.includes('application/json')) {
        try {
          resolve(JSON.parse(raw));
        } catch {
          reject(new Error('INVALID_JSON'));
        }
        return;
      }
      resolve(raw);
    });

    req.on('error', reject);
  });
}

function createVercelApiDevPlugin(): Plugin {
  return {
    name: 'vercel-api-dev-middleware',
    apply: 'serve',
    configureServer(server) {
      dotenv.config({ path: path.resolve(import.meta.dirname, '.env.local') });
      dotenv.config({ path: path.resolve(import.meta.dirname, '.env') });

      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next) => {
        const rawUrl = req.url ?? '/';
        const parsedUrl = new URL(rawUrl, 'http://localhost');
        const handlerModulePath = API_ROUTES[parsedUrl.pathname];

        if (!handlerModulePath) {
          next();
          return;
        }

        try {
          let body: unknown = undefined;
          if (req.method !== 'GET' && req.method !== 'HEAD') {
            body = await readRequestBody(req);
          }

          const query: Record<string, string | string[]> = {};
          parsedUrl.searchParams.forEach((value, key) => {
            const existing = query[key];
            if (existing === undefined) {
              query[key] = value;
            } else if (Array.isArray(existing)) {
              existing.push(value);
            } else {
              query[key] = [existing, value];
            }
          });

          const vercelReq = Object.assign(req, {
            query,
            body,
            cookies: {},
          });

          const vercelRes = Object.assign(res, {
            status(code: number) {
              res.statusCode = code;
              return vercelRes;
            },
            json(payload: unknown) {
              if (!res.headersSent) {
                res.setHeader('Content-Type', 'application/json; charset=utf-8');
              }
              res.end(JSON.stringify(payload));
              return vercelRes;
            },
            send(payload: unknown) {
              if (typeof payload === 'object' && payload !== null && !Buffer.isBuffer(payload)) {
                return vercelRes.json(payload);
              }
              res.end(payload as string | Buffer);
              return vercelRes;
            },
          });

          const mod = await server.ssrLoadModule(handlerModulePath);
          const handler = mod.default;
          if (typeof handler !== 'function') {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ error: 'API handler not found' }));
            return;
          }

          await handler(vercelReq, vercelRes);
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Internal server error';
          if (message === 'PAYLOAD_TOO_LARGE') {
            res.statusCode = 413;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(
              JSON.stringify({
                error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request payload exceeds 4 MB limit.' },
              })
            );
            return;
          }
          if (message === 'INVALID_JSON') {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(
              JSON.stringify({
                error: { code: 'INVALID_JSON', message: 'Invalid JSON request body.' },
              })
            );
            return;
          }
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(
            JSON.stringify({
              error: { code: 'INTERNAL_ERROR', message: 'Internal server error.' },
            })
          );
        }
      });
    },
  };
}

export default defineConfig(() => {
  return {
    base: '/',
    plugins: [
      react(),
      tailwindcss(),
      createVercelApiDevPlugin(),
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, 'src'),
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

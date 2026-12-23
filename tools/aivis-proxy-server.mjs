#!/usr/bin/env node
/**
 * CHRONICLE ATLAS 用 ローカル静的配信 ＆ AivisSpeech Engine CORS回避中継サーバー
 *
 * 外部パッケージ依存なし（Node.js 標準モジュールのみ）で動作します。
 * AivisSpeech Engine を通常のGUI起動したまま（--cors_policy_mode all 不要で）
 * ブラウザから同一オリジン `/aivis/*` 経由で低遅延アクセスできます。
 *
 * 使い方:
 *   node tools/aivis-proxy-server.mjs
 *
 * 環境変数（任意）:
 *   PORT=8787
 *   AIVIS_TARGET=http://127.0.0.1:10101
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '127.0.0.1';
const AIVIS_TARGET = (process.env.AIVIS_TARGET || 'http://127.0.0.1:10101').replace(/\/+$/, '');
const TARGET_URL = new URL(AIVIS_TARGET);

// プロキシ先のプロトコルを http/https に限定（SSRF・不正スキーム防止）
if (TARGET_URL.protocol !== 'http:' && TARGET_URL.protocol !== 'https:') {
  throw new Error(`Invalid AIVIS_TARGET protocol: ${TARGET_URL.protocol} (only http: or https: is allowed)`);
}

// 許可するローカルオリジン（悪意ある外部サイトからのローカル AivisSpeech 操作を防止）
const ALLOWED_ORIGINS = new Set([
  `http://127.0.0.1:${PORT}`,
  `http://localhost:${PORT}`,
  `http://${HOST}:${PORT}`,
]);

const ROOT_DIR_WITH_SEP = ROOT_DIR.endsWith(path.sep) ? ROOT_DIR : `${ROOT_DIR}${path.sep}`;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.gguf': 'application/octet-stream',
  '.tsv': 'text/tab-separated-values; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

function getAllowedOrigin(req) {
  const origin = req.headers.origin;
  if (typeof origin === 'string' && ALLOWED_ORIGINS.has(origin)) {
    return origin;
  }
  return null;
}

function setSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
}

function setCorsHeaders(req, res) {
  const allowedOrigin = getAllowedOrigin(req);
  if (allowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');
  }
}

function handleAivisProxy(req, res, subPathWithQuery) {
  setSecurityHeaders(res);
  setCorsHeaders(req, res);
  if (req.method === 'OPTIONS') {
    if (req.headers.origin && !getAllowedOrigin(req)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden Origin');
      return;
    }
    res.writeHead(204);
    res.end();
    return;
  }

  // ブラウザからのクロスオリジンリクエストは許可オリジンのみ通す
  if (req.headers.origin && !getAllowedOrigin(req)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden Origin');
    return;
  }

  const upstreamPath = subPathWithQuery.startsWith('/') ? subPathWithQuery : `/${subPathWithQuery}`;
  const upstreamHeaders = { ...req.headers };
  delete upstreamHeaders.host;
  delete upstreamHeaders.origin;
  delete upstreamHeaders.referer;

  const proxyReq = http.request(
    {
      protocol: TARGET_URL.protocol,
      hostname: TARGET_URL.hostname,
      port: TARGET_URL.port || (TARGET_URL.protocol === 'https:' ? 443 : 80),
      method: req.method,
      path: upstreamPath,
      headers: upstreamHeaders,
    },
    (proxyRes) => {
      const headers = { ...proxyRes.headers };
      delete headers['access-control-allow-origin'];
      delete headers['access-control-allow-methods'];
      delete headers['access-control-allow-headers'];
      const allowedOrigin = getAllowedOrigin(req);
      if (allowedOrigin) {
        headers['access-control-allow-origin'] = allowedOrigin;
        headers['vary'] = 'Origin';
        headers['access-control-allow-methods'] = 'GET, POST, PUT, DELETE, OPTIONS';
        headers['access-control-allow-headers'] = 'Content-Type, Accept';
      }
      headers['x-content-type-options'] = 'nosniff';
      res.writeHead(proxyRes.statusCode || 502, headers);
      proxyRes.pipe(res);
    }
  );

  proxyReq.on('error', (err) => {
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    }
    res.end(
      JSON.stringify({
        error: 'AivisSpeech Engine に接続できませんでした',
        target: AIVIS_TARGET,
        detail: err.message,
      })
    );
  });

  req.pipe(proxyReq);
}

function handleStaticFile(req, res, pathname) {
  setSecurityHeaders(res);

  const rawPath = (req.url || '/').split('?')[0];
  let decoded;
  try {
    decoded = decodeURIComponent(rawPath === '/' ? '/index.html' : rawPath);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  // ドットファイル・隠しディレクトリ (.git, .env, .github 等) および '..' セグメントを拒否
  const segments = decoded.split(/[\\/]+/).filter(Boolean);
  if (segments.some((seg) => seg.startsWith('.'))) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  const resolved = path.resolve(ROOT_DIR, `.${decoded}`);

  // ディレクトリトラバーサル防止（パス区切り境界まで厳密に検証）
  if (resolved !== ROOT_DIR && !resolved.startsWith(ROOT_DIR_WITH_SEP)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.stat(resolved, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-cache',
    });
    fs.createReadStream(resolved).pipe(res);
  });
}

export function createAivisProxyServer() {
  return http.createServer((req, res) => {
    const reqUrl = new URL(req.url || '/', `http://${HOST}:${PORT}`);
    if (reqUrl.pathname === '/aivis' || reqUrl.pathname.startsWith('/aivis/')) {
      const subPath = reqUrl.pathname.slice('/aivis'.length) || '/';
      handleAivisProxy(req, res, `${subPath}${reqUrl.search}`);
      return;
    }
    handleStaticFile(req, res, reqUrl.pathname);
  });
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isDirectRun) {
  const server = createAivisProxyServer();
  server.listen(PORT, HOST, () => {
    console.log('==============================================================');
    console.log(' CHRONICLE ATLAS ローカルサーバー & AivisSpeech 中継プロキシ');
    console.log('==============================================================');
    console.log(` アプリURL          : http://${HOST}:${PORT}`);
    console.log(` AivisSpeech 中継先 : ${AIVIS_TARGET}`);
    console.log(` 設定画面の接続先URL: /aivis  （または http://${HOST}:${PORT}/aivis）`);
    console.log(' 終了するには Ctrl+C を押してください。');
    console.log('==============================================================');
  });
}

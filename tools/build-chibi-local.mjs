#!/usr/bin/env node
/**
 * CHRONICLE ATLAS — file:// 直開き専用 chibi-tts ローカルバンドル生成スクリプト
 *
 * 使い方:
 *   node tools/build-chibi-local.mjs
 *
 * 処理内容:
 *   1. chibi/runtime/ が未配置の場合は先に prepare-web-chibi.mjs を実行するよう案内（自動実行）
 *   2. WASM SIMD バイナリ（chibi_tts_bg.wasm, chibi_yomi_bg.wasm）と 6 話者モデル
 *      （suiko-chibi-tts-int4.gguf）を読み込み・SHA-256 検証して Base64 化
 *   3. esbuild で src/chibiLocalEngine.ts を IIFE 文字列としてコンパイル
 *   4. Blob Worker 起動とメインスレッド実行の両方に対応した dist/chibi-local-bundle.js を生成
 */

import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

const RUNTIME_DIR = path.join(REPO_ROOT, 'chibi', 'runtime');
const MODELS_DIR = path.join(REPO_ROOT, 'chibi', 'models');
const OUT_FILE = path.join(REPO_ROOT, 'dist', 'chibi-local-bundle.js');

function ensureRuntimePrepared() {
  const ttsWasm = path.join(RUNTIME_DIR, 'dist', 'tts', 'web', 'simd', 'chibi_tts_bg.wasm');
  const yomiWasm = path.join(RUNTIME_DIR, 'dist', 'yomi', 'web', 'simd', 'chibi_yomi_bg.wasm');
  if (!fs.existsSync(ttsWasm) || !fs.existsSync(yomiWasm)) {
    console.log('[build-chibi-local] chibi/runtime が未配置のため prepare-web-chibi.mjs を実行します...');
    execFileSync(process.execPath, [path.join(REPO_ROOT, 'tools', 'prepare-web-chibi.mjs')], {
      cwd: REPO_ROOT,
      stdio: 'inherit',
    });
  }
}

async function main() {
  ensureRuntimePrepared();

  const ttsWasmPath = path.join(RUNTIME_DIR, 'dist', 'tts', 'web', 'simd', 'chibi_tts_bg.wasm');
  const yomiWasmPath = path.join(RUNTIME_DIR, 'dist', 'yomi', 'web', 'simd', 'chibi_yomi_bg.wasm');
  const manifestPath = path.join(MODELS_DIR, 'model_manifest.json');
  const catalogPath = path.join(RUNTIME_DIR, 'js', 'catalog.mjs');

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const voiceModelPath = path.join(MODELS_DIR, String(manifest.file));
  const voiceBytes = fs.readFileSync(voiceModelPath);
  const actualSha = crypto.createHash('sha256').update(voiceBytes).digest('hex');
  if (voiceBytes.length !== manifest.size || actualSha !== String(manifest.sha256).toLowerCase()) {
    throw new Error('カスタム6話者モデルのサイズまたは SHA-256 が manifest と一致しません');
  }

  const catalogMod = await import(pathToFileURL(catalogPath).href);
  const catalog = catalogMod.default;
  const yomiEntry = catalog.models.find((m) => m.name === 'chibi-yomi');
  const yomiInt4 = yomiEntry?.files.find((f) => f.type === 'int4');
  const yomiWords = yomiEntry?.files.find((f) => f.type === 'words');
  if (!yomiEntry || !yomiInt4 || !yomiWords) {
    throw new Error('catalog.mjs から chibi-yomi (int4 / words) 定義を取得できませんでした');
  }

  const hubBase = `https://huggingface.co/${yomiEntry.repository}/resolve/${yomiEntry.revision}`;
  const assets = {
    ttsWasmB64: fs.readFileSync(ttsWasmPath).toString('base64'),
    yomiWasmB64: fs.readFileSync(yomiWasmPath).toString('base64'),
    voiceModelB64: voiceBytes.toString('base64'),
    voiceModelSha256: actualSha,
    voiceModelSize: voiceBytes.length,
    yomiModel: {
      url: `${hubBase}/${yomiInt4.file}`,
      size: yomiInt4.size,
      sha256: yomiInt4.sha256,
      name: 'chibi-yomi-int4.gguf',
    },
    yomiWords: {
      url: `${hubBase}/${yomiWords.file}`,
      size: yomiWords.size,
      sha256: yomiWords.sha256,
      name: 'words.tsv',
    },
  };

  // esbuild で src/chibiLocalEngine.ts を自己完結 IIFE 文字列としてコンパイル
  const esbuild = await import('esbuild');
  const built = await esbuild.build({
    entryPoints: [path.join(REPO_ROOT, 'src', 'chibiLocalEngine.ts')],
    bundle: true,
    format: 'iife',
    minify: true,
    write: false,
    platform: 'browser',
    target: ['es2020'],
  });
  const engineCode = built.outputFiles[0].text;

  // Worker 内で実行するメッセージハンドラスクリプト
  const workerBootstrap = `
(function () {
  var engine = globalThis.__createChibiLocalEngine(globalThis.__CHIBI_LOCAL_ASSETS__);
  self.onmessage = async function (event) {
    var data = event.data || {};
    var emitProgress = function (pct) {
      self.postMessage({ type: 'status', state: 'loading', progress: pct });
    };
    try {
      if (data.type === 'load') {
        var loaded = await engine.load(emitProgress);
        self.postMessage({ type: 'loaded', voices: loaded.voices, sampleRate: loaded.sampleRate });
      } else if (data.type === 'speak') {
        var res = await engine.speak(data, emitProgress);
        self.postMessage(
          { type: 'done', requestId: data.requestId, pcmBuffer: res.pcmBuffer, sampleRate: res.sampleRate, samples: res.samples },
          [res.pcmBuffer]
        );
      }
    } catch (err) {
      var message = String(err && err.message ? err.message : err);
      if (data.type === 'load') {
        self.postMessage({ type: 'load_error', message: message });
      } else {
        self.postMessage({ type: 'error', requestId: data.requestId, code: 'SYNTH_ERROR', message: message });
      }
    }
  };
})();
`;

  // dist/chibi-local-bundle.js: Base64 アセットを1回だけ定義し、Blob Worker とメインスレッド双方で共用する
  const bundleContent = [
    '// CHRONICLE ATLAS — file:// 直開き専用 chibi-tts ローカルバンドル (自動生成)',
    '(function () {',
    '  "use strict";',
    `  var ASSETS = ${JSON.stringify(assets)};`,
    `  var ENGINE_CODE = ${JSON.stringify(engineCode)};`,
    `  var WORKER_BOOTSTRAP = ${JSON.stringify(workerBootstrap)};`,
    '  var mainEngine = null;',
    '  window.__CHRONICLE_CHIBI_LOCAL__ = {',
    '    voices: ' + JSON.stringify(manifest.voices || ['shizuka', 'kasumi', 'mio', 'genbu', 'oboro', 'yamato']) + ',',
    '    createWorkerBlob: function () {',
    '      var parts = [',
    '        "globalThis.__CHIBI_LOCAL_ASSETS__ = " + JSON.stringify(ASSETS) + ";\\n",',
    '        ENGINE_CODE + "\\n",',
    '        WORKER_BOOTSTRAP',
    '      ];',
    '      return new Blob(parts, { type: "application/javascript" });',
    '    },',
    '    getMainThreadEngine: function () {',
    '      if (!mainEngine) {',
    '        if (typeof globalThis.__createChibiLocalEngine !== "function") {',
    '          (0, eval)(ENGINE_CODE);',
    '        }',
    '        mainEngine = globalThis.__createChibiLocalEngine(ASSETS);',
    '      }',
    '      return mainEngine;',
    '    }',
    '  };',
    '})();',
    '',
  ].join('\n');

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, bundleContent, 'utf8');
  const sizeMB = (fs.statSync(OUT_FILE).size / 1024 / 1024).toFixed(2);
  console.log(`[build-chibi-local] 完了: ${OUT_FILE} (${sizeMB} MB)`);
}

main().catch((err) => {
  console.error(`[build-chibi-local] エラー: ${err && err.stack ? err.stack : err}`);
  process.exit(1);
});

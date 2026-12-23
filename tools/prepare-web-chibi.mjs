#!/usr/bin/env node
/**
 * CHRONICLE ATLAS — Web 向け chibi-tts ランタイム配置＆モデル検証スクリプト
 *
 * 使い方:
 *   node tools/prepare-web-chibi.mjs [--force] [targetDir]
 *   (targetDir 省略時はリポジトリルート。chibi/runtime/ へ最小ランタイムを配置)
 *
 * 処理内容:
 *   1. npm pack chibi-runtime@0.4.0 で公式パッケージを取得し一時展開
 *   2. tts / yomi に必要な最小ファイルのみを <targetDir>/chibi/runtime/ へコピー (asr / llm / .d.ts は除外)
 *   3. targetDir がリポジトリルート以外の場合は chibi/chibi_tts_worker.mjs と chibi/models/ もコピー
 *   4. chibi/models/model_manifest.json が存在する場合、モデルファイルのサイズと SHA-256 を検証
 */

import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CHIBI_RUNTIME_VERSION = '0.4.0';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
const force = args.includes('--force');
const targetArg = args.find((a) => !a.startsWith('--'));
const targetDir = targetArg ? path.resolve(REPO_ROOT, targetArg) : REPO_ROOT;
const outChibiDir = path.join(targetDir, 'chibi');
const outRuntimeDir = path.join(outChibiDir, 'runtime');
const versionMarkerPath = path.join(outRuntimeDir, '.version');

const REQUIRED_RUNTIME_FILES = [
  'runtime/js/tts.mjs',
  'runtime/js/yomi.mjs',
  'runtime/js/fetch.mjs',
  'runtime/js/frontend.js',
  'runtime/dist/tts/web/simd/chibi_tts_bg.wasm',
  'runtime/dist/yomi/web/simd/chibi_yomi_bg.wasm',
];

function runCmd(cmd, cmdArgs, cwd) {
  const isWin = process.platform === 'win32';
  if (isWin && cmd === 'npm') {
    return execFileSync('cmd.exe', ['/c', 'npm', ...cmdArgs], {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  }
  return execFileSync(cmd, cmdArgs, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function copyFilteredDir(srcDir, dstDir, filterFn = null) {
  fs.mkdirSync(dstDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const dstPath = path.join(dstDir, entry.name);
    if (filterFn && !filterFn(entry.name, srcPath, entry.isDirectory())) {
      continue;
    }
    if (entry.isDirectory()) {
      copyFilteredDir(srcPath, dstPath, filterFn);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

function measureDirBytes(dir) {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) total += measureDirBytes(full);
    else if (entry.isFile()) total += fs.statSync(full).size;
  }
  return total;
}

function isRuntimeReady() {
  if (!fs.existsSync(versionMarkerPath)) return false;
  if (fs.readFileSync(versionMarkerPath, 'utf8').trim() !== CHIBI_RUNTIME_VERSION) return false;
  return REQUIRED_RUNTIME_FILES.every((rel) => fs.existsSync(path.join(outChibiDir, rel)));
}

function verifyCustomModel(modelsDir) {
  const manifestPath = path.join(modelsDir, 'model_manifest.json');
  if (!fs.existsSync(manifestPath)) {
    console.log('[prepare-web-chibi] カスタムモデル未配置のため公式 2 話者モードで構築します');
    return null;
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const modelFile = String(manifest.file || '');
  const modelPath = path.join(modelsDir, modelFile);
  if (!modelFile || !fs.existsSync(modelPath)) {
    throw new Error(`model_manifest.json が参照するモデルファイルが見つかりません: ${modelPath}`);
  }
  const bytes = fs.readFileSync(modelPath);
  const actualSha = crypto.createHash('sha256').update(bytes).digest('hex');
  if (bytes.length !== manifest.size) {
    throw new Error(`カスタムモデルのサイズ不一致: manifest=${manifest.size}, actual=${bytes.length}`);
  }
  if (actualSha !== String(manifest.sha256 || '').toLowerCase()) {
    throw new Error(`カスタムモデルのSHA-256不一致: manifest=${manifest.sha256}, actual=${actualSha}`);
  }
  console.log(
    `[prepare-web-chibi] カスタムモデル検証 OK: ${modelFile} (${(bytes.length / 1024 / 1024).toFixed(2)} MB, voices=${(manifest.voices || []).join(',')})`
  );
  return { manifest, modelFile, modelPath, manifestPath };
}

function main() {
  const srcChibiDir = path.join(REPO_ROOT, 'chibi');
  const srcModelsDir = path.join(srcChibiDir, 'models');
  const modelInfo = verifyCustomModel(srcModelsDir);

  if (targetDir !== REPO_ROOT) {
    fs.mkdirSync(outChibiDir, { recursive: true });
    const workerSrc = path.join(srcChibiDir, 'chibi_tts_worker.mjs');
    if (!fs.existsSync(workerSrc)) {
      throw new Error(`ソースファイルが見つかりません: ${workerSrc}`);
    }
    fs.copyFileSync(workerSrc, path.join(outChibiDir, 'chibi_tts_worker.mjs'));
    if (modelInfo) {
      const outModelsDir = path.join(outChibiDir, 'models');
      fs.mkdirSync(outModelsDir, { recursive: true });
      fs.copyFileSync(modelInfo.manifestPath, path.join(outModelsDir, 'model_manifest.json'));
      fs.copyFileSync(modelInfo.modelPath, path.join(outModelsDir, modelInfo.modelFile));
    }
  }

  if (!force && isRuntimeReady()) {
    console.log(`[prepare-web-chibi] chibi-runtime@${CHIBI_RUNTIME_VERSION} は配置済みです: ${outRuntimeDir}`);
    return;
  }

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'chronicle-chibi-'));
  try {
    console.log(`[prepare-web-chibi] chibi-runtime@${CHIBI_RUNTIME_VERSION} を取得中...`);
    const packOut = runCmd(
      'npm',
      ['pack', `chibi-runtime@${CHIBI_RUNTIME_VERSION}`, '--pack-destination', tmpRoot],
      tmpRoot
    ).trim();
    const tgzName = packOut.split(/\r?\n/).pop()?.trim();
    if (!tgzName) {
      throw new Error('npm pack の出力から tarball 名を取得できませんでした');
    }
    const tgzPath = path.join(tmpRoot, tgzName);
    if (!fs.existsSync(tgzPath)) {
      throw new Error(`tarball が見つかりません: ${tgzPath}`);
    }

    runCmd('tar', ['-xzf', tgzPath, '-C', tmpRoot], tmpRoot);
    const pkgDir = path.join(tmpRoot, 'package');
    if (!fs.existsSync(pkgDir)) {
      throw new Error(`展開ディレクトリが見つかりません: ${pkgDir}`);
    }

    fs.mkdirSync(outChibiDir, { recursive: true });
    fs.rmSync(outRuntimeDir, { recursive: true, force: true });
    fs.mkdirSync(outRuntimeDir, { recursive: true });

    // js/ 配下（tts / yomi に不要な asr.mjs, llm.mjs, .d.ts を除外）
    const jsExclude = new Set(['asr.mjs', 'llm.mjs']);
    copyFilteredDir(
      path.join(pkgDir, 'js'),
      path.join(outRuntimeDir, 'js'),
      (name) => !name.endsWith('.d.ts') && !jsExclude.has(name)
    );

    // dist/tts/web/ と dist/yomi/web/ のみコピー（.d.ts は除外、asr / llm は除外）
    for (const mod of ['tts', 'yomi']) {
      const srcMod = path.join(pkgDir, 'dist', mod, 'web');
      if (!fs.existsSync(srcMod)) {
        throw new Error(`必須モジュールが見つかりません: ${srcMod}`);
      }
      copyFilteredDir(
        srcMod,
        path.join(outRuntimeDir, 'dist', mod, 'web'),
        (name) => !name.endsWith('.d.ts')
      );
    }

    // Apache-2.0 ライセンスファイルを同梱
    const licenseSrc = path.join(pkgDir, 'LICENSE');
    if (fs.existsSync(licenseSrc)) {
      fs.copyFileSync(licenseSrc, path.join(outRuntimeDir, 'LICENSE'));
    }

    fs.writeFileSync(versionMarkerPath, `${CHIBI_RUNTIME_VERSION}\n`, 'utf8');

    // 必須ファイルの存在チェック
    for (const rel of ['chibi_tts_worker.mjs', ...REQUIRED_RUNTIME_FILES]) {
      const p = path.join(outChibiDir, rel);
      if (!fs.existsSync(p)) {
        throw new Error(`必須ファイルの検証に失敗しました: ${p}`);
      }
    }

    const totalKB = (measureDirBytes(outRuntimeDir) / 1024).toFixed(1);
    console.log(`[prepare-web-chibi] 完了: ${outRuntimeDir} (ランタイム合計 ${totalKB} KB)`);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
}

main();

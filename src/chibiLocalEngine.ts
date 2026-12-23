/**
 * CHRONICLE ATLAS — file:// 直開き専用 chibi-tts 自己完結エンジン
 *
 * - ローカルファイルへの fetch() や ES Module import()、crypto.subtle に依存せず動作する。
 * - Base64 埋め込みの WASM SIMD バイナリ（chibi_tts / chibi_yomi）とカスタム6話者モデルを
 *   直接 Uint8Array から初期化する。
 * - chibi-yomi 読みモデル（6.45MB）と words.tsv（0.18MB）は Hugging Face (HTTPS) から取得し、
 *   crypto.subtle 非対応時は純 JS SHA-256 で検証する。
 * - Blob Worker 内・メインスレッド内のどちらからでも同一コードで実行可能。
 */

import initTts, * as ttsWasm from '../chibi/runtime/dist/tts/web/simd/chibi_tts.js';
import initYomi, * as yomiWasm from '../chibi/runtime/dist/yomi/web/simd/chibi_yomi.js';
import { finished, reader as symbolReader, sentences, shorter } from '../chibi/runtime/js/frontend.js';

export interface ChibiLocalCatalogFile {
  url: string;
  size: number;
  sha256: string;
  name: string;
}

export interface ChibiLocalAssets {
  ttsWasmB64: string;
  yomiWasmB64: string;
  voiceModelB64: string;
  voiceModelSha256: string;
  voiceModelSize: number;
  yomiModel: ChibiLocalCatalogFile;
  yomiWords: ChibiLocalCatalogFile;
}

export interface ChibiLocalSpeakRequest {
  text: string;
  voice?: string;
  speed?: number;
  pitchShift?: number;
  pitchRange?: number;
  seed?: number;
}

export interface ChibiLocalSpeakResult {
  pcmBuffer: ArrayBuffer;
  sampleRate: number;
  samples: number;
}

export interface ChibiLocalEngine {
  load(onProgress?: (pct: number) => void): Promise<{ voices: string[]; sampleRate: number }>;
  speak(req: ChibiLocalSpeakRequest, onProgress?: (pct: number) => void): Promise<ChibiLocalSpeakResult>;
}

const VOICE_FALLBACK_MAP: Record<string, string> = {
  shizuka: 'mio',
  kasumi: 'mio',
  genbu: 'yamato',
  oboro: 'yamato',
};

const PITCH = ['', 'L', 'H', 'F'];
const PEAK = 0.99;

// ============================================================================
// 純 JS SHA-256（file:// 非セキュアコンテキストで crypto.subtle が使えない場合の代替）
// ============================================================================
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function sha256JsHex(data: Uint8Array): string {
  const len = data.length;
  const bitLenHi = Math.floor((len * 8) / 0x100000000);
  const bitLenLo = (len * 8) >>> 0;
  const paddedLen = ((len + 9 + 63) >> 6) << 6;
  const buf = new Uint8Array(paddedLen);
  buf.set(data);
  buf[len] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(paddedLen - 8, bitLenHi, false);
  dv.setUint32(paddedLen - 4, bitLenLo, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = dv.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
      const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7].map((v) => v.toString(16).padStart(8, '0')).join('');
}

async function computeSha256Hex(bytes: Uint8Array): Promise<string> {
  if (globalThis.crypto?.subtle) {
    try {
      const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes as BufferSource);
      return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    } catch {
      // 非セキュアコンテキスト等で失敗した場合は純 JS 実装へフォールバック
    }
  }
  return sha256JsHex(bytes);
}

function decodeBase64ToUint8Array(b64: string): Uint8Array {
  const binary = atob(b64);
  const len = binary.length;
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function placeIntoWasm(
  mod: { reserve: (len: number) => number; wasm_memory: () => WebAssembly.Memory },
  bytes: Uint8Array
): void {
  const ptr = mod.reserve(bytes.length);
  new Uint8Array(mod.wasm_memory().buffer, ptr, bytes.length).set(bytes);
}

// ============================================================================
// IndexedDB キャッシュ（file:// でも利用可能なブラウザでは chibi-yomi 再DLを回避）
// ============================================================================
const IDB_NAME = 'chronicle-chibi-local-cache';
const IDB_STORE = 'files';

function openCacheDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGetBytes(key: string): Promise<Uint8Array | null> {
  const db = await openCacheDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => {
        const val = req.result;
        db.close();
        if (val instanceof Uint8Array) resolve(val);
        else if (val instanceof ArrayBuffer) resolve(new Uint8Array(val));
        else resolve(null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      try {
        db.close();
      } catch {
        // 無視
      }
      resolve(null);
    }
  });
}

async function idbPutBytes(key: string, bytes: Uint8Array): Promise<void> {
  const db = await openCacheDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(bytes, key);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      try {
        db.close();
      } catch {
        // 無視
      }
      resolve();
    }
  });
}

async function fetchVerifiedRemoteFile(
  file: ChibiLocalCatalogFile,
  onProgress?: (fraction: number) => void
): Promise<Uint8Array> {
  const cacheKey = `${file.sha256}_${file.name}`;
  const cached = await idbGetBytes(cacheKey);
  if (cached && cached.length === file.size) {
    const hash = await computeSha256Hex(cached);
    if (hash === file.sha256.toLowerCase()) {
      onProgress?.(1);
      return cached;
    }
  }

  const res = await fetch(file.url);
  if (!res.ok) {
    throw new Error(`${file.name} の取得に失敗しました (${res.status} ${res.statusText})`);
  }

  let bytes: Uint8Array;
  if (res.body) {
    const total = Number(res.headers.get('Content-Length')) || file.size;
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let received = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.length;
      if (total > 0 && onProgress) {
        onProgress(Math.min(1, received / total));
      }
    }
    bytes = new Uint8Array(received);
    let offset = 0;
    for (const c of chunks) {
      bytes.set(c, offset);
      offset += c.length;
    }
  } else {
    bytes = new Uint8Array(await res.arrayBuffer());
    onProgress?.(1);
  }

  if (bytes.length !== file.size) {
    throw new Error(`${file.name} のサイズ不一致 (actual=${bytes.length}, expected=${file.size})`);
  }
  const actualHash = await computeSha256Hex(bytes);
  if (actualHash !== file.sha256.toLowerCase()) {
    throw new Error(`${file.name} の SHA-256 不一致`);
  }

  void idbPutBytes(cacheKey, bytes);
  return bytes;
}

function limitPeak(audio: Float32Array): void {
  let loudest = 0;
  for (let i = 0; i < audio.length; i++) {
    const v = Math.abs(audio[i]);
    if (v > loudest) loudest = v;
  }
  if (loudest > PEAK) {
    const scale = PEAK / loudest;
    for (let i = 0; i < audio.length; i++) {
      audio[i] *= scale;
    }
  }
}

function float32ToPcm16Buffer(samples: Float32Array): ArrayBuffer {
  const len = samples.length;
  const buf = new ArrayBuffer(len * 2);
  const view = new DataView(buf);
  for (let i = 0; i < len; i++) {
    let s = samples[i];
    if (!Number.isFinite(s)) s = 0;
    if (s > 1) s = 1;
    else if (s < -1) s = -1;
    const int16 = s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff);
    view.setInt16(i * 2, int16, true);
  }
  return buf;
}

function checkedLayer1(layer: { symbols: string[]; pitch: number[] }) {
  const { symbols, pitch } = layer;
  if (!Array.isArray(symbols) || !Array.isArray(pitch) || symbols.length !== pitch.length) {
    throw new Error('chibi-yomi layer1 のシンボル数とピッチ数が一致しません');
  }
  if (symbols[0] !== '<bos>' || symbols[symbols.length - 1] !== '<eos>') {
    throw new Error('chibi-yomi layer1 の境界トークンが不正です');
  }
  const wrong = pitch.find((v) => !Number.isInteger(v) || v < 0 || v >= PITCH.length);
  if (wrong !== undefined) {
    throw new Error(`chibi-yomi layer1 のピッチ値が不正です: ${wrong}`);
  }
  return layer;
}

class LocalSpeaker {
  public readonly synthesizer: ttsWasm.Synthesizer;
  public readonly reader: yomiWasm.Reader;
  public readonly voices: string[];
  public readonly sampleRate: number;
  public readonly maxTokens: number;
  public readonly pitchValues: number;
  private readonly frontend: ReturnType<typeof symbolReader>;

  constructor(synthesizer: ttsWasm.Synthesizer, reader: yomiWasm.Reader) {
    this.synthesizer = synthesizer;
    this.reader = reader;
    this.voices = Array.from(synthesizer.voices());
    this.sampleRate = synthesizer.sample_rate();
    this.maxTokens = synthesizer.max_tokens();
    this.pitchValues = synthesizer.pitch_values();
    this.frontend = symbolReader(synthesizer.symbols());
  }

  public utterances(sentence: string): Array<{ ids: number[]; stress: number[] }> {
    const read = this.reader.read_layer1(sentence.normalize('NFKC').trim());
    const layer = typeof read === 'string' ? JSON.parse(read) : read;
    const result = layer.symbols?.length
      ? this.frontend.fromLayer1(checkedLayer1(layer).symbols, layer.pitch, this.pitchValues)
      : null;
    if (!result) return [];
    if (result.ids.length <= this.maxTokens - 12) {
      return [{ ids: result.ids, stress: result.stress }];
    }
    return shorter(sentence).flatMap((part: string) => this.utterances(part));
  }
}

function resolveVoiceIndex(spk: LocalSpeaker, voice?: string | number): number {
  if (typeof voice === 'number') {
    return voice >= 0 && voice < spk.voices.length ? voice : 0;
  }
  const name = String(voice || 'shizuka');
  let idx = spk.voices.indexOf(name);
  if (idx >= 0) return idx;
  const fallbackName = VOICE_FALLBACK_MAP[name];
  if (fallbackName) {
    idx = spk.voices.indexOf(fallbackName);
    if (idx >= 0) return idx;
  }
  return 0;
}

export function createChibiLocalEngine(assets: ChibiLocalAssets): ChibiLocalEngine {
  let speaker: LocalSpeaker | null = null;
  let loadPromise: Promise<LocalSpeaker> | null = null;

  const ensureLoaded = (onProgress?: (pct: number) => void): Promise<LocalSpeaker> => {
    if (speaker) return Promise.resolve(speaker);
    if (loadPromise) return loadPromise;

    loadPromise = (async () => {
      let lastPct = -1;
      const emit = (pct: number) => {
        const clamped = Math.max(0, Math.min(99, Math.round(pct)));
        if (clamped !== lastPct) {
          lastPct = clamped;
          onProgress?.(clamped);
        }
      };

      emit(2);
      const ttsWasmBytes = decodeBase64ToUint8Array(assets.ttsWasmB64);
      const yomiWasmBytes = decodeBase64ToUint8Array(assets.yomiWasmB64);
      emit(8);

      await Promise.all([
        initTts({ module_or_path: ttsWasmBytes }),
        initYomi({ module_or_path: yomiWasmBytes }),
      ]);
      emit(15);

      const [yomiBytes, wordsBytes] = await Promise.all([
        fetchVerifiedRemoteFile(assets.yomiModel, (f) => emit(15 + f * 70)),
        fetchVerifiedRemoteFile(assets.yomiWords),
      ]);
      emit(88);

      placeIntoWasm(yomiWasm, yomiBytes);
      const reader = yomiWasm.Reader.from_reserved();
      const wordsText = new TextDecoder('utf-8').decode(wordsBytes);
      if (wordsText) {
        reader.set_dictionary(wordsText);
      }

      const voiceBytes = decodeBase64ToUint8Array(assets.voiceModelB64);
      if (voiceBytes.length !== assets.voiceModelSize) {
        throw new Error('内蔵6話者モデルのサイズ検証に失敗しました');
      }
      placeIntoWasm(ttsWasm, voiceBytes);
      const synth = ttsWasm.Synthesizer.from_reserved();
      emit(96);

      const spk = new LocalSpeaker(synth, reader);

      // 初回推論ウォームアップ
      try {
        const warmUtts = spk.utterances('こんにちは。');
        if (warmUtts.length > 0) {
          spk.synthesizer.synthesize(
            Uint32Array.from(warmUtts[0].ids),
            Uint32Array.from(warmUtts[0].stress),
            0,
            1.0,
            0.0,
            1.0,
            0,
            new Float32Array(0),
            new Float32Array(0)
          );
        }
      } catch {
        // ウォームアップ失敗は致命的ではない
      }

      speaker = spk;
      return spk;
    })().catch((err) => {
      loadPromise = null;
      throw err;
    });

    return loadPromise;
  };

  return {
    async load(onProgress?: (pct: number) => void) {
      const spk = await ensureLoaded(onProgress);
      return {
        voices: spk.voices.slice(),
        sampleRate: spk.sampleRate || 24000,
      };
    },

    async speak(req: ChibiLocalSpeakRequest, onProgress?: (pct: number) => void) {
      const spk = await ensureLoaded(onProgress);
      const cleanText = String(req.text || '').trim();
      if (!cleanText) {
        throw new Error('空のテキストです');
      }
      const voiceIdx = resolveVoiceIndex(spk, req.voice);
      const clampedSpeed = Math.max(0.5, Math.min(1.6, Number(req.speed) || 0.96));
      const clampedPitchShift = Math.max(-0.3, Math.min(0.3, Number(req.pitchShift) || 0.0));
      const clampedPitchRange = Math.max(0.4, Math.min(1.8, Number(req.pitchRange) || 0.95));
      const baseSeed = Math.max(0, Math.floor(Number(req.seed) || 0)) >>> 0;
      const emptyNoise = new Float32Array(0);

      const chunks: Float32Array[] = [];
      let uttCounter = 0;
      for (const sentence of sentences(finished(cleanText))) {
        const utterances = spk.utterances(sentence);
        for (const utt of utterances) {
          const ids = Uint32Array.from(utt.ids);
          const stress = Uint32Array.from(utt.stress);
          const audio = spk.synthesizer.synthesize(
            ids,
            stress,
            voiceIdx,
            clampedSpeed,
            clampedPitchShift,
            clampedPitchRange,
            (baseSeed + uttCounter) >>> 0,
            emptyNoise,
            emptyNoise
          );
          if (audio && audio.length > 0) {
            chunks.push(audio);
          }
          uttCounter += 1;
        }
      }

      if (!chunks.length) {
        throw new Error('chibi-tts は日本語の文のみ読み上げられます');
      }

      const totalLen = chunks.reduce((sum, c) => sum + c.length, 0);
      const merged = new Float32Array(totalLen);
      let offset = 0;
      for (const c of chunks) {
        merged.set(c, offset);
        offset += c.length;
      }
      limitPeak(merged);

      const pcmBuffer = float32ToPcm16Buffer(merged);
      return {
        pcmBuffer,
        sampleRate: spk.sampleRate || 24000,
        samples: merged.length,
      };
    },
  };
}

// IIFE バンドル時のグローバル公開用
(globalThis as Record<string, unknown>).__createChibiLocalEngine = createChibiLocalEngine;

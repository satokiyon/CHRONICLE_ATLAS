import { wrapPcmAsWav, type SynthesizedAudioResult } from './ttsProviders';
import type { ChibiTtsLoadState, ChibiTtsStatus, ChibiTtsVoiceId } from './types';

const CHIBI_LOAD_TIMEOUT_MS = 45000;
const CHIBI_SYNTH_TIMEOUT_MS = 15000;

/**
 * ブラウザが WebAssembly SIMD (v128) をサポートしているかを最小バイト列で判定する。
 */
function hasWasmSimd(): boolean {
  try {
    if (typeof WebAssembly !== 'object' || typeof WebAssembly.validate !== 'function') {
      return false;
    }
    const simdModule = new Uint8Array([
      0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00,
      0x01, 0x05, 0x01, 0x60, 0x00, 0x01, 0x7b,
      0x03, 0x02, 0x01, 0x00,
      0x0a, 0x16, 0x01, 0x14, 0x00,
      0xfd, 0x0c,
      0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
      0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
      0x0b,
    ]);
    return WebAssembly.validate(simdModule);
  } catch {
    return false;
  }
}

let cachedSupport: boolean | null = null;

/**
 * 現在のブラウザ環境が chibi-tts (Web Worker + WASM SIMD + Secure Context) に対応しているか判定する。
 */
export function isChibiTtsSupported(): boolean {
  if (cachedSupport !== null) return cachedSupport;
  if (typeof window === 'undefined') {
    cachedSupport = false;
    return false;
  }
  if (typeof Worker !== 'function') {
    cachedSupport = false;
    return false;
  }
  // file:// 直開きでは ES Module Worker / fetch がセキュリティ制限されるため非対応扱いとする
  if (window.location?.protocol === 'file:') {
    cachedSupport = false;
    return false;
  }
  if (!hasWasmSimd()) {
    cachedSupport = false;
    return false;
  }
  if (!globalThis.crypto || !globalThis.crypto.subtle) {
    cachedSupport = false;
    return false;
  }
  cachedSupport = true;
  return true;
}

export interface ChibiSynthesizeParams {
  text: string;
  voice: ChibiTtsVoiceId;
  speed: number;
  pitchShift: number;
  pitchRange: number;
  volumeScale: number;
  seed?: number;
  signal?: AbortSignal;
}

interface PendingRequest {
  resolve: (result: SynthesizedAudioResult) => void;
  reject: (err: Error) => void;
  volumeScale: number;
  cleanup: () => void;
}

/**
 * chibi-tts Web Worker (./chibi/chibi_tts_worker.mjs) を管理するブラウザクライアント。
 */
export class ChibiTtsClient {
  private worker: Worker | null = null;
  private state: ChibiTtsLoadState = isChibiTtsSupported() ? 'idle' : 'unsupported';
  private progress = 0;
  private lastError: string | null = null;
  private availableVoices: string[] = ['shizuka', 'kasumi', 'mio', 'genbu', 'oboro', 'yamato'];
  private nextReqId = 1;
  private readonly pending = new Map<number, PendingRequest>();
  private readonly listeners = new Set<(status: ChibiTtsStatus) => void>();
  private manifestProbed = false;

  constructor() {
    if (isChibiTtsSupported()) {
      this.probeCustomManifest();
    }
  }

  public getStatus(): ChibiTtsStatus {
    return {
      supported: isChibiTtsSupported(),
      state: this.state,
      progress: this.progress,
      lastError: this.lastError,
      availableVoices: this.availableVoices.slice(),
    };
  }

  public addStatusListener(cb: (status: ChibiTtsStatus) => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  private emitStatus(): void {
    const snap = this.getStatus();
    for (const cb of Array.from(this.listeners)) {
      try {
        cb(snap);
      } catch {
        // リスナー側例外は隔離する
      }
    }
  }

  private resolveChibiUrl(relPath: string): URL {
    return new URL(relPath, window.location.href);
  }

  private probeCustomManifest(): void {
    if (this.manifestProbed) return;
    this.manifestProbed = true;
    try {
      const manifestUrl = this.resolveChibiUrl('./chibi/models/model_manifest.json');
      fetch(manifestUrl, { cache: 'no-cache' })
        .then((res) => (res.ok ? res.json() : null))
        .then((manifest: { voices?: unknown } | null) => {
          if (manifest && Array.isArray(manifest.voices) && manifest.voices.length > 0) {
            this.availableVoices = manifest.voices.map((v) => String(v));
            this.emitStatus();
          }
        })
        .catch(() => {
          // 未配置時は既定リストのまま維持し、ロード時に実際の話者一覧へ更新される
        });
    } catch {
      // 無視
    }
  }

  private failAllPending(message: string): void {
    const entries = Array.from(this.pending.entries());
    this.pending.clear();
    for (const [, req] of entries) {
      req.cleanup();
      req.reject(new Error(message));
    }
  }

  private resetWorker(): void {
    if (this.worker) {
      try {
        this.worker.terminate();
      } catch {
        // 無視
      }
      this.worker = null;
    }
  }

  private ensureWorker(): Worker {
    if (this.worker) return this.worker;
    const workerUrl = this.resolveChibiUrl('./chibi/chibi_tts_worker.mjs');
    const w = new Worker(workerUrl, { type: 'module' });

    w.onmessage = (event: MessageEvent) => {
      const msg = (event.data || {}) as {
        type?: string;
        state?: string;
        progress?: number;
        voices?: unknown[];
        requestId?: number;
        pcmBuffer?: ArrayBuffer;
        sampleRate?: number;
        code?: string;
        message?: string;
      };

      if (msg.type === 'status') {
        this.state = msg.state === 'ready' ? 'ready' : 'loading';
        this.progress = Math.max(0, Math.min(100, Number(msg.progress) || 0));
        this.lastError = null;
        this.emitStatus();
        return;
      }

      if (msg.type === 'loaded') {
        this.state = 'ready';
        this.progress = 100;
        this.lastError = null;
        if (Array.isArray(msg.voices) && msg.voices.length > 0) {
          this.availableVoices = msg.voices.map((v) => String(v));
        }
        this.emitStatus();
        return;
      }

      if (msg.type === 'load_error') {
        this.state = 'error';
        this.progress = 0;
        this.lastError = String(msg.message || 'chibi-tts モデルの読み込みに失敗しました');
        this.emitStatus();
        this.failAllPending(this.lastError);
        return;
      }

      if (msg.type === 'done' && typeof msg.requestId === 'number') {
        const req = this.pending.get(msg.requestId);
        if (!req) return;
        this.pending.delete(msg.requestId);
        req.cleanup();
        if (!msg.pcmBuffer || msg.pcmBuffer.byteLength === 0) {
          req.reject(new Error('chibi-tts から返された音声データが空でした'));
          return;
        }
        const sampleRate = Math.max(8000, Math.min(96000, Number(msg.sampleRate) || 24000));
        const wavData = wrapPcmAsWav(new Uint8Array(msg.pcmBuffer), sampleRate, 1, 16);
        req.resolve({
          audioData: wavData,
          mimeType: 'audio/wav',
          volumeScale: req.volumeScale,
        });
        return;
      }

      if (msg.type === 'error' && typeof msg.requestId === 'number') {
        const req = this.pending.get(msg.requestId);
        if (!req) return;
        this.pending.delete(msg.requestId);
        req.cleanup();
        req.reject(new Error(String(msg.message || 'chibi-tts 音声合成に失敗しました')));
      }
    };

    w.onerror = (err: ErrorEvent) => {
      const msg = String((err && err.message) || 'chibi-tts Worker でエラーが発生しました');
      this.state = 'error';
      this.progress = 0;
      this.lastError = msg;
      this.resetWorker();
      this.emitStatus();
      this.failAllPending(msg);
    };

    this.worker = w;
    return w;
  }

  /**
   * バックグラウンドでモデルロードと WASM ウォームアップを開始する。
   */
  public warmup(): boolean {
    if (!isChibiTtsSupported()) {
      this.state = 'unsupported';
      this.lastError = 'このブラウザ環境は WebAssembly SIMD またはセキュアコンテキスト（https / localhost）に非対応です';
      this.emitStatus();
      return false;
    }
    if (this.state === 'ready' || this.state === 'loading') {
      this.emitStatus();
      return true;
    }
    try {
      this.state = 'loading';
      this.progress = 0;
      this.lastError = null;
      this.emitStatus();
      const w = this.ensureWorker();
      w.postMessage({ type: 'load' });
      return true;
    } catch (err) {
      this.state = 'error';
      this.lastError = err instanceof Error ? err.message : String(err);
      this.emitStatus();
      return false;
    }
  }

  /**
   * 1セグメントの日本語テキストを chibi-tts で音声合成し、WAV ArrayBuffer を返す。
   */
  public synthesize(params: ChibiSynthesizeParams): Promise<SynthesizedAudioResult> {
    if (!isChibiTtsSupported()) {
      return Promise.reject(
        new Error('このブラウザ環境は chibi-tts（WebAssembly SIMD / https・localhost）に非対応です')
      );
    }
    if (params.signal?.aborted) {
      const abortErr = new Error('合成がキャンセルされました');
      abortErr.name = 'AbortError';
      return Promise.reject(abortErr);
    }

    if (this.state === 'error') {
      this.resetWorker();
      this.state = 'idle';
      this.lastError = null;
    }

    const reqId = this.nextReqId++;
    const timeoutMs = this.state === 'ready' ? CHIBI_SYNTH_TIMEOUT_MS : CHIBI_LOAD_TIMEOUT_MS;

    return new Promise<SynthesizedAudioResult>((resolve, reject) => {
      let timerId: number | null = null;

      const onAbort = () => {
        const req = this.pending.get(reqId);
        if (!req) return;
        this.pending.delete(reqId);
        req.cleanup();
        const abortErr = new Error('合成がキャンセルされました');
        abortErr.name = 'AbortError';
        reject(abortErr);
      };

      const cleanup = () => {
        if (timerId !== null) {
          window.clearTimeout(timerId);
          timerId = null;
        }
        if (params.signal) {
          params.signal.removeEventListener('abort', onAbort);
        }
      };

      timerId = window.setTimeout(() => {
        const req = this.pending.get(reqId);
        if (!req) return;
        this.pending.delete(reqId);
        req.cleanup();
        const sec = Math.round(timeoutMs / 1000);
        reject(new Error(`タイムアウト（${sec}秒以内に chibi-tts から応答がありませんでした）`));
      }, timeoutMs);

      if (params.signal) {
        params.signal.addEventListener('abort', onAbort, { once: true });
      }

      this.pending.set(reqId, {
        resolve,
        reject,
        volumeScale: params.volumeScale,
        cleanup,
      });

      try {
        const w = this.ensureWorker();
        if (this.state === 'idle') {
          this.state = 'loading';
          this.progress = 0;
          this.emitStatus();
        }
        w.postMessage({
          type: 'speak',
          requestId: reqId,
          text: params.text,
          voice: params.voice,
          speed: params.speed,
          pitchShift: params.pitchShift,
          pitchRange: params.pitchRange,
          seed: params.seed ?? 0,
        });
      } catch (err) {
        this.pending.delete(reqId);
        cleanup();
        reject(err instanceof Error ? err : new Error(String(err)));
      }
    });
  }
}

export const sharedChibiTtsClient = new ChibiTtsClient();

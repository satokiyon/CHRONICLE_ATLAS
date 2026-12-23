import {
  AIVIS_USER_DICT_ENTRIES,
  buildAivisUserDictImportPayload,
  type AivisUserDictEntry,
} from './aivisUserDict';
import { insertHalfWidthSpacePauses, normalizeJapaneseForTts } from './jaPronunciation';
import type {
  AivisSpeechSpeakerSelection,
  AivisSpeechStyleOption,
  AivisSpeechUserAdjustments,
  ChibiTtsToneId,
  ChibiTtsVoiceId,
  GoogleCloudVoiceId,
  GoogleCloudVoiceSelection,
  NarrationVoicePresetId,
  TtsEngineId,
} from './types';

export interface ChibiVoiceOption {
  id: ChibiTtsVoiceId;
  label: string;
  gender: 'female' | 'male';
}

export interface ChibiToneOption {
  id: ChibiTtsToneId;
  label: string;
  pitchShift: number;
  pitchRange: number;
}

export interface ChibiTtsEffectiveParams {
  speed: number;
  pitchShift: number;
  pitchRange: number;
  volumeScale: number;
}

export const DEFAULT_CHIBI_VOICE: ChibiTtsVoiceId = 'shizuka';
export const DEFAULT_CHIBI_TONE: ChibiTtsToneId = 'standard';

export const CHIBI_VOICE_OPTIONS: readonly ChibiVoiceOption[] = [
  { id: 'shizuka', label: '女性：shizuka（落ち着いた大人の声・標準）', gender: 'female' },
  { id: 'kasumi', label: '女性：kasumi（ささやく柔らかな声・夜更け向き）', gender: 'female' },
  { id: 'mio', label: '女性：mio（若く澄んだ声）', gender: 'female' },
  { id: 'genbu', label: '男性：genbu（渋く深みのある声・歴史語り向き）', gender: 'male' },
  { id: 'oboro', label: '男性：oboro（ささやく静かな声・夜更け向き）', gender: 'male' },
  { id: 'yamato', label: '男性：yamato（若く明瞭な声）', gender: 'male' },
] as const;

export const CHIBI_TONE_OPTIONS: readonly ChibiToneOption[] = [
  { id: 'standard', label: '標準（自然な朗読）', pitchShift: 0.0, pitchRange: 0.95 },
  { id: 'dignified', label: '落ち着いた語り（やや低め・重厚）', pitchShift: -0.05, pitchRange: 0.85 },
  { id: 'gentle', label: '穏やか・静か（抑揚控えめ・夜更け向き）', pitchShift: -0.02, pitchRange: 0.8 },
  { id: 'clear', label: 'くっきり朗読（やや明るめ・明瞭）', pitchShift: 0.03, pitchRange: 1.05 },
] as const;

const CHIBI_VOICE_SET = new Set<string>(CHIBI_VOICE_OPTIONS.map((v) => v.id));
const CHIBI_TONE_SET = new Set<string>(CHIBI_TONE_OPTIONS.map((t) => t.id));

const CHIBI_PRESET_SPEED_MAP: Record<NarrationVoicePresetId, { speed: number; volumeScale: number }> = {
  deep_male: { speed: 0.94, volumeScale: 1.0 },
  calm_female: { speed: 0.96, volumeScale: 0.96 },
  sleep_whisper: { speed: 0.86, volumeScale: 0.74 },
  historian: { speed: 0.98, volumeScale: 1.0 },
  midnight_dj: { speed: 1.03, volumeScale: 0.96 },
};

export function isValidChibiVoice(val: string): val is ChibiTtsVoiceId {
  return CHIBI_VOICE_SET.has(val);
}

export function isValidChibiTone(val: string): val is ChibiTtsToneId {
  return CHIBI_TONE_SET.has(val);
}

export function resolveChibiTtsParams(
  presetId: NarrationVoicePresetId,
  toneId: ChibiTtsToneId,
  nightMode: boolean
): ChibiTtsEffectiveParams {
  const presetBase = CHIBI_PRESET_SPEED_MAP[presetId] ?? CHIBI_PRESET_SPEED_MAP.calm_female;
  const tone = CHIBI_TONE_OPTIONS.find((t) => t.id === toneId) ?? CHIBI_TONE_OPTIONS[0];
  const speed = clampFinite(nightMode ? presetBase.speed * 0.94 : presetBase.speed, 0.96, 0.5, 1.6, 2);
  const pitchRange = clampFinite(nightMode ? tone.pitchRange * 0.92 : tone.pitchRange, 0.95, 0.4, 1.8, 2);
  return {
    speed,
    pitchShift: tone.pitchShift,
    pitchRange,
    volumeScale: presetBase.volumeScale,
  };
}

export interface GoogleCloudVoiceConfig {
  name: GoogleCloudVoiceId;
  languageCode: string;
  speakingRate: number;
  pitch: number;
  volumeScale: number;
}

export interface GoogleCloudVoiceOption {
  id: GoogleCloudVoiceId;
  label: string;
  tier: 'Neural2' | 'WaveNet' | 'Standard';
  gender: 'female' | 'male';
  supportsPitch: boolean;
}

export interface GeminiTtsVoiceConfig {
  voiceName: string;
  styleInstruction: string;
  volumeScale: number;
}

export interface AivisSpeechPresetConfig {
  speedScale: number;
  pitchScale: number;
  intonationScale: number;
  tempoDynamicsScale: number;
  pauseLengthScale: number;
  prePhonemeLength: number;
  postPhonemeLength: number;
  volumeScale: number;
  /** 'auto' 選択時に優先して探すスタイル名・話者名のキーワード */
  preferredStyleKeywords: readonly string[];
}

/**
 * Valid, officially supported Google Cloud Text-to-Speech v1 Japanese (ja-JP) voices.
 * All listed voices support audioEncoding='MP3', speakingRate, and pitch.
 */
export const GOOGLE_CLOUD_VOICE_OPTIONS: readonly GoogleCloudVoiceOption[] = [
  { id: 'ja-JP-Neural2-B', label: 'ja-JP-Neural2-B（女性・落ち着いた声）', tier: 'Neural2', gender: 'female', supportsPitch: true },
  { id: 'ja-JP-Neural2-C', label: 'ja-JP-Neural2-C（男性・明瞭な声）', tier: 'Neural2', gender: 'male', supportsPitch: true },
  { id: 'ja-JP-Neural2-D', label: 'ja-JP-Neural2-D（男性・低めで渋い声）', tier: 'Neural2', gender: 'male', supportsPitch: true },
  { id: 'ja-JP-Wavenet-A', label: 'ja-JP-Wavenet-A（女性・柔らかめ）', tier: 'WaveNet', gender: 'female', supportsPitch: true },
  { id: 'ja-JP-Wavenet-B', label: 'ja-JP-Wavenet-B（女性・標準）', tier: 'WaveNet', gender: 'female', supportsPitch: true },
  { id: 'ja-JP-Wavenet-C', label: 'ja-JP-Wavenet-C（男性・標準）', tier: 'WaveNet', gender: 'male', supportsPitch: true },
  { id: 'ja-JP-Wavenet-D', label: 'ja-JP-Wavenet-D（男性・低め）', tier: 'WaveNet', gender: 'male', supportsPitch: true },
  { id: 'ja-JP-Standard-A', label: 'ja-JP-Standard-A（女性・標準A）', tier: 'Standard', gender: 'female', supportsPitch: true },
  { id: 'ja-JP-Standard-B', label: 'ja-JP-Standard-B（女性・標準B）', tier: 'Standard', gender: 'female', supportsPitch: true },
  { id: 'ja-JP-Standard-C', label: 'ja-JP-Standard-C（男性・標準C）', tier: 'Standard', gender: 'male', supportsPitch: true },
  { id: 'ja-JP-Standard-D', label: 'ja-JP-Standard-D（男性・標準D）', tier: 'Standard', gender: 'male', supportsPitch: true },
] as const;

const GOOGLE_CLOUD_VOICE_SET = new Set<string>(GOOGLE_CLOUD_VOICE_OPTIONS.map((v) => v.id));

export const GOOGLE_CLOUD_VOICE_MAP: Record<NarrationVoicePresetId, GoogleCloudVoiceConfig> = {
  deep_male: {
    name: 'ja-JP-Neural2-D',
    languageCode: 'ja-JP',
    speakingRate: 0.94,
    pitch: -2.5,
    volumeScale: 1.0,
  },
  calm_female: {
    name: 'ja-JP-Neural2-B',
    languageCode: 'ja-JP',
    speakingRate: 0.97,
    pitch: -0.5,
    volumeScale: 0.95,
  },
  sleep_whisper: {
    name: 'ja-JP-Wavenet-A',
    languageCode: 'ja-JP',
    speakingRate: 0.86,
    pitch: -2.0,
    volumeScale: 0.68,
  },
  historian: {
    name: 'ja-JP-Neural2-C',
    languageCode: 'ja-JP',
    speakingRate: 0.98,
    pitch: -1.0,
    volumeScale: 1.0,
  },
  midnight_dj: {
    name: 'ja-JP-Neural2-B',
    languageCode: 'ja-JP',
    speakingRate: 1.04,
    pitch: 0.5,
    volumeScale: 0.95,
  },
};

export const GEMINI_TTS_VOICE_MAP: Record<NarrationVoicePresetId, GeminiTtsVoiceConfig> = {
  deep_male: {
    voiceName: 'Charon',
    styleInstruction: 'Read aloud in a deep, calm, resonant male narrator voice',
    volumeScale: 1.0,
  },
  calm_female: {
    voiceName: 'Kore',
    styleInstruction: 'Read aloud in a calm, warm, gentle female narrator voice',
    volumeScale: 0.95,
  },
  sleep_whisper: {
    voiceName: 'Aoede',
    styleInstruction: 'Read aloud in a quiet, soothing, soft whisper for sleep',
    volumeScale: 0.72,
  },
  historian: {
    voiceName: 'Orus',
    styleInstruction: 'Read aloud in a dignified, clear historian documentary narrator voice',
    volumeScale: 1.0,
  },
  midnight_dj: {
    voiceName: 'Puck',
    styleInstruction: 'Read aloud in a relaxed, friendly late-night radio host voice',
    volumeScale: 0.95,
  },
};

export const GEMINI_TTS_MODEL = 'gemini-2.5-flash-preview-tts';
export const GEMINI_TTS_TIMEOUT_MS = 60000;
export const GOOGLE_CLOUD_TTS_TIMEOUT_MS = 20000;

export const DEFAULT_AIVISSPEECH_BASE_URL = 'http://127.0.0.1:10101';
export const AIVISSPEECH_SPEAKERS_TIMEOUT_MS = 3500;
export const AIVISSPEECH_QUERY_TIMEOUT_MS = 4500;
export const AIVISSPEECH_SYNTH_TIMEOUT_MS = 18000;

export interface AivisSpeechEffectiveParams {
  speedScale: number;
  pitchScale: number;
  intonationScale: number;
  tempoDynamicsScale: number;
  volumeScale: number;
  pauseLengthScale: number;
  prePhonemeLength: number;
  postPhonemeLength: number;
}

export const DEFAULT_AIVISSPEECH_USER_ADJUSTMENTS: Readonly<AivisSpeechUserAdjustments> = {
  speedScale: 1.0,
  tempoDynamicsScale: 1.0,
  intonationScale: 1.0,
  pitchScale: 0.0,
  volumeScale: 1.0,
  pauseLengthScale: 1.0,
  prePhonemeLength: 0.0,
  postPhonemeLength: 0.0,
};

function clampFinite(val: unknown, fallback: number, min: number, max: number, digits = 3): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Number(Math.max(min, Math.min(max, num)).toFixed(digits));
}

export function sanitizeAivisSpeechAdjustments(
  raw?: Partial<AivisSpeechUserAdjustments> | null
): AivisSpeechUserAdjustments {
  const d = DEFAULT_AIVISSPEECH_USER_ADJUSTMENTS;
  if (!raw || typeof raw !== 'object') {
    return { ...d };
  }
  return {
    speedScale: clampFinite(raw.speedScale, d.speedScale, 0.5, 1.5, 2),
    tempoDynamicsScale: clampFinite(raw.tempoDynamicsScale, d.tempoDynamicsScale, 0.0, 2.0, 2),
    intonationScale: clampFinite(raw.intonationScale, d.intonationScale, 0.0, 2.0, 2),
    pitchScale: clampFinite(raw.pitchScale, d.pitchScale, -0.15, 0.15, 2),
    volumeScale: clampFinite(raw.volumeScale, d.volumeScale, 0.2, 2.0, 2),
    pauseLengthScale: clampFinite(raw.pauseLengthScale, d.pauseLengthScale, 0.3, 2.5, 2),
    prePhonemeLength: clampFinite(raw.prePhonemeLength, d.prePhonemeLength, -0.04, 0.3, 2),
    postPhonemeLength: clampFinite(raw.postPhonemeLength, d.postPhonemeLength, -0.05, 0.3, 2),
  };
}

export function serializeAivisSpeechAdjustments(adj: AivisSpeechUserAdjustments): string {
  return [
    adj.speedScale.toFixed(2),
    adj.tempoDynamicsScale.toFixed(2),
    adj.intonationScale.toFixed(2),
    adj.pitchScale.toFixed(2),
    adj.volumeScale.toFixed(2),
    adj.pauseLengthScale.toFixed(2),
    adj.prePhonemeLength.toFixed(2),
    adj.postPhonemeLength.toFixed(2),
  ].join(',');
}

// 既存の朗読プリセット5種に合わせた AivisSpeech 基準音声パラメータ。
// pitchScale は 0 以外に動かすとピッチシフトによるノイズ・音質劣化が生じやすいため全プリセット 0.0 に統一。
// prePhonemeLength / postPhonemeLength は低遅延チューニング値を基準とし、ユーザーが詳細スライダーで増減可能。
export const AIVISSPEECH_PRESET_PARAMS: Record<NarrationVoicePresetId, AivisSpeechPresetConfig> = {
  deep_male: {
    speedScale: 0.96,
    pitchScale: 0,
    intonationScale: 0.95,
    tempoDynamicsScale: 0.96,
    pauseLengthScale: 0.95,
    prePhonemeLength: 0.03,
    postPhonemeLength: 0.04,
    volumeScale: 1.0,
    preferredStyleKeywords: ['落ち着', '低め', 'クール', 'シリアス', 'ノーマル'],
  },
  calm_female: {
    speedScale: 0.98,
    pitchScale: 0,
    intonationScale: 1.0,
    tempoDynamicsScale: 1.0,
    pauseLengthScale: 0.95,
    prePhonemeLength: 0.03,
    postPhonemeLength: 0.04,
    volumeScale: 0.96,
    preferredStyleKeywords: ['落ち着', '穏やか', 'ノーマル', '標準'],
  },
  sleep_whisper: {
    speedScale: 0.88,
    pitchScale: 0,
    intonationScale: 0.82,
    tempoDynamicsScale: 0.85,
    pauseLengthScale: 1.08,
    prePhonemeLength: 0.04,
    postPhonemeLength: 0.05,
    volumeScale: 0.72,
    preferredStyleKeywords: ['ささやき', '囁き', '落ち着', '控えめ', '穏やか', 'ノーマル'],
  },
  historian: {
    speedScale: 1.0,
    pitchScale: 0,
    intonationScale: 0.98,
    tempoDynamicsScale: 0.98,
    pauseLengthScale: 0.92,
    prePhonemeLength: 0.03,
    postPhonemeLength: 0.04,
    volumeScale: 1.0,
    preferredStyleKeywords: ['落ち着', '解説', 'ナレーション', 'ノーマル'],
  },
  midnight_dj: {
    speedScale: 1.04,
    pitchScale: 0,
    intonationScale: 1.08,
    tempoDynamicsScale: 1.08,
    pauseLengthScale: 0.88,
    prePhonemeLength: 0.02,
    postPhonemeLength: 0.03,
    volumeScale: 0.96,
    preferredStyleKeywords: ['テンション高め', '明る', '楽し', 'ノーマル'],
  },
};

/**
 * 既存プリセット＋ナイトモードの基準値にユーザー相対補正を合成し、
 * AivisSpeech Engine へ実際に送信する実効パラメータを算出する（UI表示とAPI送信で共通利用）。
 */
export function resolveAivisSpeechEffectiveParams(
  presetId: NarrationVoicePresetId,
  nightMode: boolean,
  adjustments?: Partial<AivisSpeechUserAdjustments> | null
): AivisSpeechEffectiveParams {
  const base = AIVISSPEECH_PRESET_PARAMS[presetId];
  const adj = sanitizeAivisSpeechAdjustments(adjustments);

  const baseSpeed = nightMode ? base.speedScale * 0.94 : base.speedScale;
  const baseIntonation = nightMode ? base.intonationScale * 0.92 : base.intonationScale;
  const baseTempo = nightMode ? base.tempoDynamicsScale * 0.92 : base.tempoDynamicsScale;

  return {
    speedScale: clampFinite(baseSpeed * adj.speedScale, 1.0, 0.5, 2.0, 2),
    tempoDynamicsScale: clampFinite(baseTempo * adj.tempoDynamicsScale, 1.0, 0.0, 2.0, 2),
    intonationScale: clampFinite(baseIntonation * adj.intonationScale, 1.0, 0.0, 2.0, 2),
    pitchScale: clampFinite(base.pitchScale + adj.pitchScale, 0.0, -0.15, 0.15, 2),
    volumeScale: clampFinite(base.volumeScale * adj.volumeScale, 1.0, 0.1, 2.0, 2),
    pauseLengthScale: clampFinite(base.pauseLengthScale * adj.pauseLengthScale, 1.0, 0.0, 3.0, 2),
    prePhonemeLength: clampFinite(base.prePhonemeLength + adj.prePhonemeLength, 0.03, 0.0, 0.5, 2),
    postPhonemeLength: clampFinite(base.postPhonemeLength + adj.postPhonemeLength, 0.04, 0.0, 0.5, 2),
  };
}

export interface WavEdgeSilenceInfo {
  leadingSilenceSec: number;
  trailingSilenceSec: number;
  durationSec: number;
}

/**
 * 16-bit PCM WAV バッファの先頭・末尾の無音秒数を軽量に計測する。
 * 話者モデルごとの波形余白差を吸収し、文間の一呼吸を自動補完するために使用する。
 */
export function measureWavEdgeSilenceSec(
  audioData: ArrayBuffer,
  thresholdNormalized = 0.01
): WavEdgeSilenceInfo | null {
  if (!audioData || audioData.byteLength < 44) return null;
  const view = new DataView(audioData);

  // RIFF / WAVE ヘッダ検証
  if (
    view.getUint32(0, false) !== 0x52494646 || // "RIFF"
    view.getUint32(8, false) !== 0x57415645 // "WAVE"
  ) {
    return null;
  }

  let audioFormat = 0;
  let numChannels = 0;
  let sampleRate = 0;
  let bitsPerSample = 0;
  let dataOffset = -1;
  let dataSize = 0;

  let offset = 12;
  const byteLen = audioData.byteLength;
  while (offset + 8 <= byteLen) {
    const chunkId = view.getUint32(offset, false);
    const chunkSize = view.getUint32(offset + 4, true);
    const bodyStart = offset + 8;
    const bodyEnd = Math.min(byteLen, bodyStart + chunkSize);

    if (chunkId === 0x666d7420 && bodyEnd - bodyStart >= 16) {
      // "fmt "
      audioFormat = view.getUint16(bodyStart, true);
      numChannels = view.getUint16(bodyStart + 2, true);
      sampleRate = view.getUint32(bodyStart + 4, true);
      bitsPerSample = view.getUint16(bodyStart + 14, true);
    } else if (chunkId === 0x64617461) {
      // "data"
      dataOffset = bodyStart;
      dataSize = Math.max(0, bodyEnd - bodyStart);
      if (sampleRate > 0) break;
    }

    // WAV チャンクは偶数バイト境界にパディングされる
    const paddedSize = chunkSize + (chunkSize & 1);
    const nextOffset = bodyStart + paddedSize;
    if (nextOffset <= offset) break;
    offset = nextOffset;
  }

  // 非圧縮 16-bit PCM のみ対応（AivisSpeech の標準出力形式）
  if (audioFormat !== 1 || bitsPerSample !== 16 || numChannels < 1 || sampleRate <= 0 || dataOffset < 0) {
    return null;
  }

  const bytesPerFrame = numChannels * 2;
  const frameCount = Math.floor(dataSize / bytesPerFrame);
  if (frameCount <= 0) {
    return { leadingSilenceSec: 0, trailingSilenceSec: 0, durationSec: 0 };
  }

  const thresholdInt16 = Math.max(1, Math.round(32768 * Math.max(0.0005, Math.min(0.25, thresholdNormalized))));
  const durationSec = frameCount / sampleRate;

  let firstActiveFrame = frameCount;
  for (let f = 0; f < frameCount; f++) {
    const base = dataOffset + f * bytesPerFrame;
    let active = false;
    for (let ch = 0; ch < numChannels; ch++) {
      if (Math.abs(view.getInt16(base + ch * 2, true)) >= thresholdInt16) {
        active = true;
        break;
      }
    }
    if (active) {
      firstActiveFrame = f;
      break;
    }
  }

  if (firstActiveFrame === frameCount) {
    // 全体が無音
    return { leadingSilenceSec: durationSec, trailingSilenceSec: durationSec, durationSec };
  }

  let lastActiveFrame = firstActiveFrame;
  for (let f = frameCount - 1; f >= firstActiveFrame; f--) {
    const base = dataOffset + f * bytesPerFrame;
    let active = false;
    for (let ch = 0; ch < numChannels; ch++) {
      if (Math.abs(view.getInt16(base + ch * 2, true)) >= thresholdInt16) {
        active = true;
        break;
      }
    }
    if (active) {
      lastActiveFrame = f;
      break;
    }
  }

  const leadingSilenceSec = firstActiveFrame / sampleRate;
  const trailingSilenceSec = (frameCount - 1 - lastActiveFrame) / sampleRate;
  return { leadingSilenceSec, trailingSilenceSec, durationSec };
}

const AIVIS_SENTENCE_END_RE = /[。！？!?][」』）)】\]]*$/;

/**
 * AivisSpeech のセグメント間で最低限確保したい無音間隔（秒）を算出する。
 * 文末（。！？）では一呼吸（基準 0.45s）、読点等の途中分割では短め（基準 0.20s）とし、
 * プリセット・ナイトモード・既存の「句読点の間（pauseLengthScale）」スライダーに連動させる。
 */
export function computeAivisTargetInterSegmentGapSec(
  prevSegmentText: string,
  effectiveParams: Pick<AivisSpeechEffectiveParams, 'pauseLengthScale'>,
  nightMode: boolean
): number {
  const isSentenceEnd = AIVIS_SENTENCE_END_RE.test(prevSegmentText.trim());
  const baseSec = isSentenceEnd ? 0.45 : 0.2;
  const nightFactor = nightMode ? 1.12 : 1.0;
  const scale = Number.isFinite(effectiveParams.pauseLengthScale)
    ? Math.max(0.25, Math.min(3.0, effectiveParams.pauseLengthScale))
    : 1.0;
  const rawSec = baseSec * nightFactor * scale;
  const minSec = isSentenceEnd ? 0.15 : 0.08;
  const maxSec = isSentenceEnd ? 1.2 : 0.55;
  return Number(Math.max(minSec, Math.min(maxSec, rawSec)).toFixed(3));
}

export function isValidTtsEngine(val: string): val is TtsEngineId {
  return (
    val === 'chibi_tts' ||
    val === 'browser' ||
    val === 'google_cloud' ||
    val === 'gemini' ||
    val === 'aivisspeech'
  );
}

export function normalizeAivisSpeechBaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return DEFAULT_AIVISSPEECH_BASE_URL;
  // 同梱ローカル中継サーバー（/aivis など）の相対パスを許可
  if (trimmed.startsWith('/')) {
    return trimmed;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `http://${trimmed}`;
}

export function resolveAivisSpeechStyle(
  speakers: readonly AivisSpeechStyleOption[],
  selection: AivisSpeechSpeakerSelection,
  presetId: NarrationVoicePresetId
): AivisSpeechStyleOption | null {
  if (speakers.length === 0) return null;
  if (selection && selection !== 'auto') {
    const exact = speakers.find((s) => String(s.styleId) === String(selection));
    if (exact) return exact;
  }
  const keywords = AIVISSPEECH_PRESET_PARAMS[presetId].preferredStyleKeywords;
  for (const kw of keywords) {
    const found = speakers.find(
      (s) => s.styleName.includes(kw) || s.speakerName.includes(kw) || s.label.includes(kw)
    );
    if (found) return found;
  }
  const normal = speakers.find((s) => /ノーマル|通常|標準|normal/i.test(s.styleName));
  return normal ?? speakers[0];
}

export function isValidGoogleCloudVoice(val: string): val is GoogleCloudVoiceSelection {
  return val === 'auto' || GOOGLE_CLOUD_VOICE_SET.has(val);
}

export function resolveGoogleCloudVoiceConfig(
  presetId: NarrationVoicePresetId,
  selectedVoice: GoogleCloudVoiceSelection = 'auto'
): GoogleCloudVoiceConfig {
  const presetCfg = GOOGLE_CLOUD_VOICE_MAP[presetId];
  if (selectedVoice === 'auto' || !GOOGLE_CLOUD_VOICE_SET.has(selectedVoice)) {
    return presetCfg;
  }
  // When a specific Google Cloud voice is explicitly chosen, keep its natural pitch (0)
  // so selecting a female voice while deep_male preset is active does not distort it.
  return {
    name: selectedVoice as GoogleCloudVoiceId,
    languageCode: 'ja-JP',
    speakingRate: presetCfg.speakingRate,
    pitch: 0,
    volumeScale: presetCfg.volumeScale,
  };
}

export function getExternalVoiceSummary(
  engine: TtsEngineId,
  presetId: NarrationVoicePresetId,
  googleCloudVoice: GoogleCloudVoiceSelection = 'auto',
  aivisVoiceLabel?: string | null,
  chibiVoice: ChibiTtsVoiceId = DEFAULT_CHIBI_VOICE
): string {
  if (engine === 'chibi_tts') {
    return `chibi-tts (${chibiVoice})`;
  }
  if (engine === 'google_cloud') {
    const cfg = resolveGoogleCloudVoiceConfig(presetId, googleCloudVoice);
    return googleCloudVoice === 'auto' ? `${cfg.name}（自動）` : cfg.name;
  }
  if (engine === 'gemini') {
    const cfg = GEMINI_TTS_VOICE_MAP[presetId];
    return `Gemini (${cfg.voiceName})`;
  }
  if (engine === 'aivisspeech') {
    return aivisVoiceLabel ? `AivisSpeech (${aivisVoiceLabel})` : 'AivisSpeech (未接続・自動)';
  }
  return 'ブラウザ標準';
}

export function normalizeApiKey(raw: string): string {
  let clean = raw.trim();
  if (
    (clean.startsWith('"') && clean.endsWith('"')) ||
    (clean.startsWith("'") && clean.endsWith("'")) ||
    (clean.startsWith('`') && clean.endsWith('`'))
  ) {
    clean = clean.slice(1, -1).trim();
  }
  return clean;
}

export function validateApiKeyForFetchHeader(rawKey: string): string {
  const clean = normalizeApiKey(rawKey);
  if (!clean) {
    throw new Error('APIキーが入力されていません');
  }
  if (/[^\x21-\x7E]/.test(clean)) {
    throw new Error('APIキーに無効な文字（全角文字・空白・改行など）が含まれています');
  }
  return clean;
}

export function base64ToUint8Array(base64: string): Uint8Array {
  let clean = base64.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = clean.length % 4;
  if (pad === 2) clean += '==';
  else if (pad === 3) clean += '=';
  const binary = window.atob(clean);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Wraps raw signed 16-bit little-endian PCM bytes into a standard RIFF/WAVE ArrayBuffer
 * so both Web Audio decodeAudioData() and HTMLAudioElement can play it seamlessly.
 */
export function wrapPcmAsWav(
  pcmBytes: Uint8Array,
  sampleRate = 24000,
  numChannels = 1,
  bitsPerSample = 16
): ArrayBuffer {
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = Math.max(1, numChannels * (bitsPerSample / 8));
  const dataSize = pcmBytes.byteLength - (pcmBytes.byteLength % blockAlign);
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM fmt chunk size
  view.setUint16(20, 1, true); // AudioFormat = 1 (PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  new Uint8Array(buffer, 44).set(pcmBytes.subarray(0, dataSize));
  return buffer;
}

export interface SynthesizedAudioResult {
  audioData: ArrayBuffer;
  mimeType: string;
  volumeScale: number;
}

export interface CachedTtsAudioEntry extends SynthesizedAudioResult {
  byteLength: number;
}

/**
 * Bounded in-memory LRU audio cache keyed by (engine, preset, voiceVariant, nightMode, text).
 * Reuses synthesized audio clips within the active session to avoid redundant API requests.
 */
export class TtsAudioCache {
  private readonly maxEntries: number;
  private readonly maxTotalBytes: number;
  private readonly entries = new Map<string, CachedTtsAudioEntry>();
  private totalBytes = 0;

  constructor(maxEntries = 40, maxTotalBytes = 16 * 1024 * 1024) {
    this.maxEntries = Math.max(1, maxEntries);
    this.maxTotalBytes = Math.max(256 * 1024, maxTotalBytes);
  }

  public static buildKey(
    engine: 'chibi_tts' | 'google_cloud' | 'gemini' | 'aivisspeech',
    presetId: NarrationVoicePresetId,
    nightMode: boolean,
    text: string,
    voiceVariant = 'auto'
  ): string {
    return `${engine}|${presetId}|${voiceVariant}|${nightMode ? 'night' : 'day'}|${text.trim()}`;
  }

  public get(key: string): SynthesizedAudioResult | null {
    const hit = this.entries.get(key);
    if (!hit) return null;
    // Refresh LRU recency
    this.entries.delete(key);
    this.entries.set(key, hit);
    return {
      audioData: hit.audioData,
      mimeType: hit.mimeType,
      volumeScale: hit.volumeScale,
    };
  }

  public has(key: string): boolean {
    return this.entries.has(key);
  }

  public set(key: string, value: SynthesizedAudioResult): void {
    const byteLength = value.audioData.byteLength;
    if (byteLength <= 0 || byteLength > this.maxTotalBytes) return;

    const existing = this.entries.get(key);
    if (existing) {
      this.totalBytes = Math.max(0, this.totalBytes - existing.byteLength);
      this.entries.delete(key);
    }

    this.entries.set(key, {
      audioData: value.audioData,
      mimeType: value.mimeType,
      volumeScale: value.volumeScale,
      byteLength,
    });
    this.totalBytes += byteLength;

    while (this.entries.size > this.maxEntries || this.totalBytes > this.maxTotalBytes) {
      const oldestKey = this.entries.keys().next().value;
      if (oldestKey === undefined) break;
      const oldest = this.entries.get(oldestKey);
      this.entries.delete(oldestKey);
      if (oldest) {
        this.totalBytes = Math.max(0, this.totalBytes - oldest.byteLength);
      }
    }
  }

  public clear(): void {
    this.entries.clear();
    this.totalBytes = 0;
  }

  public get size(): number {
    return this.entries.size;
  }
}

/**
 * Strips any API key substring or Google API key pattern from error text
 * so secrets are never exposed in UI notices or error messages.
 */
export function sanitizeTtsErrorMessage(raw: string, apiKey: string): string {
  let clean = raw;
  const trimmedKey = normalizeApiKey(apiKey);
  if (trimmedKey.length >= 6) {
    clean = clean.split(trimmedKey).join('[REDACTED]');
    const encoded = encodeURIComponent(trimmedKey);
    if (encoded !== trimmedKey) {
      clean = clean.split(encoded).join('[REDACTED]');
    }
  }
  return clean.replace(/AIza[0-9A-Za-z_-]{10,}/g, '[REDACTED]');
}

interface GoogleApiErrorInfo {
  message: string;
  status: string;
  reasons: string[];
}

function parseGoogleApiErrorPayload(rawBody: string): GoogleApiErrorInfo {
  const result: GoogleApiErrorInfo = { message: '', status: '', reasons: [] };
  if (!rawBody) return result;
  try {
    const parsed = JSON.parse(rawBody) as {
      error?: {
        message?: string;
        status?: string;
        details?: Array<{ reason?: string; errorCode?: string; metadata?: Record<string, string> }>;
      };
    };
    const err = parsed?.error;
    if (err) {
      if (typeof err.message === 'string') result.message = err.message;
      if (typeof err.status === 'string') result.status = err.status;
      if (Array.isArray(err.details)) {
        for (const d of err.details) {
          if (typeof d?.reason === 'string' && d.reason) {
            result.reasons.push(d.reason.toUpperCase());
          }
        }
      }
      return result;
    }
  } catch {
    // Non-JSON error body
  }
  result.message = rawBody.slice(0, 300);
  return result;
}

async function readGoogleApiError(resp: Response): Promise<GoogleApiErrorInfo> {
  try {
    const text = await resp.text();
    return parseGoogleApiErrorPayload(text);
  } catch {
    return { message: '', status: '', reasons: [] };
  }
}

function formatGoogleApiHttpError(
  status: number,
  errInfo: GoogleApiErrorInfo,
  apiKey: string,
  apiDisplayName: string
): string {
  const cleanMsg = sanitizeTtsErrorMessage(errInfo.message, apiKey).trim();
  const lower = cleanMsg.toLowerCase();
  const reasons = new Set(errInfo.reasons);
  const rpcStatus = errInfo.status.toUpperCase();
  const isGeminiApi = apiDisplayName.toLowerCase().includes('gemini') || apiDisplayName.toLowerCase().includes('generative');

  if (
    reasons.has('API_KEY_INVALID') ||
    lower.includes('api key not valid') ||
    lower.includes('api_key_invalid')
  ) {
    return isGeminiApi
      ? `HTTP ${status}: APIキーが無効です。Google AI Studio（aistudio.google.com）で発行したGemini APIキーをコピーし、前後に余分な文字がないかご確認ください`
      : `HTTP ${status}: APIキーが無効です。Google Cloud Console の「APIとサービス」→「認証情報」から正しいAPIキーをコピーし、前後に余分な文字がないかご確認ください`;
  }

  if (
    reasons.has('BILLING_DISABLED') ||
    lower.includes('requires billing to be enabled') ||
    (lower.includes('billing') && (lower.includes('disabled') || lower.includes('not enabled') || lower.includes('enable billing')))
  ) {
    return `HTTP ${status}: Google Cloudプロジェクトの課金（請求先アカウント）が無効です。Google Cloud Console の「お支払い」から請求先アカウントを紐付けてください（無料枠内の利用でも設定が必要です）`;
  }

  if (
    reasons.has('SERVICE_DISABLED') ||
    lower.includes('has not been used') ||
    lower.includes('is disabled') ||
    lower.includes('service_disabled')
  ) {
    return `HTTP ${status}: 「${apiDisplayName}」が有効化されていません。Google Cloud Console →「APIとサービス」→「ライブラリ」で「${apiDisplayName}」を有効にしてください（反映まで数分かかる場合があります）`;
  }

  if (reasons.has('API_KEY_HTTP_REFERRER_BLOCKED') || lower.includes('referer') || lower.includes('referrer')) {
    return `HTTP ${status}: APIキーの「ウェブサイト（HTTPリファラー）制限」により拒否されました。プレビュー/iframe環境ではリファラーが一致しないため、Google Cloud Console のAPIキー設定でアプリケーション制限を「なし」に変更してください`;
  }

  if (reasons.has('API_KEY_IP_ADDRESS_BLOCKED') || lower.includes('ip address')) {
    return `HTTP ${status}: APIキーの「IPアドレス制限」により拒否されました。ブラウザから利用する場合はAPIキーのアプリケーション制限を「なし」に変更してください`;
  }

  if (
    reasons.has('API_KEY_SERVICE_BLOCKED') ||
    lower.includes('are blocked') ||
    lower.includes('api_key_service_blocked')
  ) {
    return `HTTP ${status}: APIキーの「APIの制限」により拒否されました。Google Cloud Console →「認証情報」のAPIキー設定で「${apiDisplayName}」を許可リストに追加してください`;
  }

  if (status === 400) {
    if (lower.includes('voice') || lower.includes('does not exist') || lower.includes('pitch') || lower.includes('language')) {
      return `HTTP 400: 音声パラメータエラー (${cleanMsg.slice(0, 100)})`;
    }
    return cleanMsg
      ? `HTTP 400: リクエスト形式エラー (${cleanMsg.slice(0, 120)})`
      : 'HTTP 400: リクエスト内容またはAPIキーをご確認ください';
  }

  if (status === 401) {
    return 'HTTP 401: 認証エラー（APIキーが正しいかご確認ください）';
  }

  if (status === 403) {
    return cleanMsg
      ? `HTTP 403: 権限エラー（${apiDisplayName}の有効化・課金設定・APIキー制限をご確認ください: ${cleanMsg.slice(0, 90)}）`
      : `HTTP 403: 権限エラー（${apiDisplayName}の有効化・課金設定・APIキー制限をご確認ください）`;
  }

  if (status === 404) {
    return cleanMsg
      ? `HTTP 404: モデルまたはエンドポイントが見つかりません (${cleanMsg.slice(0, 120)})`
      : 'HTTP 404: エンドポイントまたは指定音声が見つかりません';
  }

  if (status === 429 || rpcStatus === 'RESOURCE_EXHAUSTED') {
    return isGeminiApi
      ? 'HTTP 429: Gemini APIの利用上限（レート制限 / 1日あたりの無料枠）に達しました。少し待ってから再試行するか、Google AI Studio の割り当てをご確認ください'
      : 'HTTP 429: 利用上限（クォータ / レート制限）に達しました。しばらく待ってから再試行するか、Google Cloud Console の割り当てをご確認ください';
  }

  if (status >= 500) {
    return `HTTP ${status}: Google側の一時的なサーバーエラーです。少し時間をおいて再試行してください`;
  }

  return cleanMsg ? `HTTP ${status}: ${cleanMsg.slice(0, 120)}` : `HTTP ${status}`;
}

export class TtsTimeoutError extends Error {
  public readonly timeoutMs: number;
  constructor(timeoutMs: number, engineLabel: string) {
    const sec = Math.max(1, Math.round(timeoutMs / 1000));
    super(
      `タイムアウト（${sec}秒以内に${engineLabel}から応答がありませんでした。サーバーの混雑や一時的な遅延の可能性があります。少し待って再試行してください）`
    );
    this.name = 'TtsTimeoutError';
    this.timeoutMs = timeoutMs;
  }
}

class TtsCspBlockedError extends Error {
  constructor(directive: string, host: string) {
    super(
      `実行環境のセキュリティ制限（CSP: ${directive}）により外部API（${host}）への接続がブロックされました。オンラインプレビュー環境では直接実行できないため、「ブラウザ標準」をご利用いただくか、ZIPをダウンロードしてローカルPC上で実行してください`
    );
    this.name = 'TtsCspBlockedError';
  }
}

async function fetchWithCspDetection(url: string, init: RequestInit): Promise<Response> {
  let targetHost = '';
  try {
    targetHost = new URL(url).host;
  } catch {
    targetHost = url;
  }

  let cspDirective: string | null = null;
  const onCspViolation = (ev: Event) => {
    const sev = ev as SecurityPolicyViolationEvent;
    const blocked = (sev.blockedURI || '').toLowerCase();
    const directive = sev.effectiveDirective || sev.violatedDirective || 'connect-src';
    if (
      !targetHost ||
      blocked.includes(targetHost.toLowerCase()) ||
      directive.includes('connect-src') ||
      directive.includes('default-src')
    ) {
      cspDirective = directive;
    }
  };

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('securitypolicyviolation', onCspViolation);
  }

  try {
    return await fetch(url, init);
  } catch (err) {
    // Allow queued securitypolicyviolation microtask/task to fire before inspecting
    await new Promise((resolve) => setTimeout(resolve, 0));
    if (cspDirective) {
      throw new TtsCspBlockedError(cspDirective, targetHost);
    }
    throw err;
  } finally {
    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('securitypolicyviolation', onCspViolation);
    }
  }
}

function clampUtf8Bytes(text: string, maxBytes: number): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  if (typeof TextEncoder === 'undefined') {
    return trimmed.slice(0, Math.floor(maxBytes / 3));
  }
  const enc = new TextEncoder();
  if (enc.encode(trimmed).byteLength <= maxBytes) {
    return trimmed;
  }
  let out = '';
  let used = 0;
  for (const ch of trimmed) {
    const chBytes = enc.encode(ch).byteLength;
    if (used + chBytes > maxBytes) break;
    out += ch;
    used += chBytes;
  }
  return out;
}

export function formatTtsNetworkOrUnknownError(
  err: unknown,
  apiKey: string,
  engine?: TtsEngineId
): string {
  if (err instanceof TtsCspBlockedError || err instanceof TtsTimeoutError) {
    return err.message;
  }
  if (err instanceof Error) {
    if (err.name === 'AbortError') {
      return 'タイムアウト（応答がありませんでした）';
    }
    const msg = sanitizeTtsErrorMessage(err.message || '', apiKey);
    const lower = msg.toLowerCase();
    if (
      lower.includes('failed to fetch') ||
      lower.includes('load failed') ||
      lower.includes('networkerror') ||
      lower.includes('network request failed')
    ) {
      if (engine === 'aivisspeech') {
        return 'AivisSpeech Engine へ接続できません（未起動、またはCORS制限の可能性があります。AivisSpeechを起動し、必要に応じて同梱の node tools/aivis-proxy-server.mjs または --cors_policy_mode all をご利用ください）';
      }
      return '外部APIへの通信がブロックまたは失敗しました（実行環境のCSP/CORS制限・インターネット接続・プロキシ設定をご確認ください）';
    }
    if (lower.includes('iso-8859-1')) {
      return 'APIキーに無効な文字（全角文字や改行など）が含まれています';
    }
    return msg || '接続エラー';
  }
  return '接続エラー';
}

export function formatTtsPlaybackError(err: unknown): string {
  if (err instanceof Error) {
    const name = err.name || '';
    const msg = (err.message || '').trim();
    if (name === 'NotAllowedError') {
      return 'ブラウザの自動再生制限により音声再生がブロックされました（画面をタップ後に再試行してください）';
    }
    if (name === 'NotSupportedError' || name === 'EncodingError') {
      return `音声データのデコードまたは再生形式に非対応です (${name})`;
    }
    if (msg) {
      return `音声再生エラー (${msg.slice(0, 80)})`;
    }
  }
  return '音声再生エラー';
}

function escapeSsmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Builds Google Cloud TTS SSML with a brief `<break time="220ms"/>` wherever a
 * meaningful half-width space appears, returning `null` if no such space exists
 * or if the resulting SSML would exceed the 4800-byte safety limit.
 */
export function buildGoogleCloudSsmlFromText(text: string): string | null {
  const trimmed = text.trim();
  if (!trimmed || !trimmed.includes(' ')) return null;
  const cleaned = trimmed
    .replace(/ +(?=[。、，,！？!?…])/g, '')
    .replace(/([。、，,！？!?…]) +/g, '$1');
  if (!cleaned.includes(' ')) return null;
  const ssml = `<speak>${cleaned.split(/ +/).map(escapeSsmlText).join('<break time="220ms"/>')}</speak>`;
  if (typeof TextEncoder !== 'undefined' && new TextEncoder().encode(ssml).byteLength > 4800) {
    return null;
  }
  return ssml;
}

export async function synthesizeGoogleCloudTts(params: {
  text: string;
  apiKey: string;
  presetId: NarrationVoicePresetId;
  googleCloudVoice?: GoogleCloudVoiceSelection;
  nightMode: boolean;
  signal: AbortSignal;
}): Promise<SynthesizedAudioResult> {
  const cleanKey = validateApiKeyForFetchHeader(params.apiKey);
  const normalized = normalizeJapaneseForTts(params.text, { preserveHalfWidthSpaces: true });
  const safeText = clampUtf8Bytes(normalized, 4400);
  if (!safeText) {
    throw new Error('朗読テキストが空です');
  }
  const cfg = resolveGoogleCloudVoiceConfig(params.presetId, params.googleCloudVoice ?? 'auto');
  const speakingRate = Number(
    Math.max(0.65, Math.min(1.35, params.nightMode ? cfg.speakingRate * 0.95 : cfg.speakingRate)).toFixed(2)
  );
  const url = 'https://texttospeech.googleapis.com/v1/text:synthesize';

  const voiceMeta = GOOGLE_CLOUD_VOICE_OPTIONS.find((v) => v.id === cfg.name);
  const audioConfig: {
    audioEncoding: 'MP3';
    speakingRate: number;
    pitch?: number;
  } = {
    audioEncoding: 'MP3',
    speakingRate,
  };
  if (voiceMeta?.supportsPitch !== false && cfg.pitch !== 0) {
    audioConfig.pitch = Number(Math.max(-20, Math.min(20, cfg.pitch)).toFixed(2));
  }

  const ssml = buildGoogleCloudSsmlFromText(safeText);
  const inputPayload = ssml ? { ssml } : { text: insertHalfWidthSpacePauses(safeText) };

  const resp = await fetchWithCspDetection(url, {
    method: 'POST',
    mode: 'cors',
    credentials: 'omit',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': cleanKey,
    },
    body: JSON.stringify({
      input: inputPayload,
      voice: {
        languageCode: cfg.languageCode,
        name: cfg.name,
      },
      audioConfig,
    }),
    signal: params.signal,
  });

  if (!resp.ok) {
    const errInfo = await readGoogleApiError(resp);
    throw new Error(formatGoogleApiHttpError(resp.status, errInfo, cleanKey, 'Cloud Text-to-Speech API'));
  }

  const data = (await resp.json()) as { audioContent?: string };
  if (!data?.audioContent) {
    throw new Error('音声データが空でした');
  }

  const bytes = base64ToUint8Array(data.audioContent);
  return {
    audioData: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer,
    mimeType: 'audio/mpeg',
    volumeScale: cfg.volumeScale,
  };
}

function concatUint8Arrays(chunks: Uint8Array[]): Uint8Array {
  if (chunks.length === 1) return chunks[0];
  let total = 0;
  for (const c of chunks) total += c.byteLength;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out;
}

export async function synthesizeGeminiTts(params: {
  text: string;
  apiKey: string;
  presetId: NarrationVoicePresetId;
  nightMode: boolean;
  signal: AbortSignal;
}): Promise<SynthesizedAudioResult> {
  const cleanKey = validateApiKeyForFetchHeader(params.apiKey);
  const normalized = normalizeJapaneseForTts(params.text);
  const safeText = insertHalfWidthSpacePauses(clampUtf8Bytes(normalized, 2400));
  if (!safeText) {
    throw new Error('朗読テキストが空です');
  }
  const cfg = GEMINI_TTS_VOICE_MAP[params.presetId];
  const nightNote = params.nightMode ? ', softly and gently for late-night listening' : '';
  const promptText = `${cfg.styleInstruction}${nightNote}: ${safeText}`;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_TTS_MODEL}:generateContent`;

  const resp = await fetchWithCspDetection(url, {
    method: 'POST',
    mode: 'cors',
    credentials: 'omit',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': cleanKey,
    },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [{ text: promptText }],
        },
      ],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: cfg.voiceName,
            },
          },
        },
      },
    }),
    signal: params.signal,
  });

  if (!resp.ok) {
    const errInfo = await readGoogleApiError(resp);
    throw new Error(formatGoogleApiHttpError(resp.status, errInfo, cleanKey, 'Generative Language API'));
  }

  const data = (await resp.json()) as {
    promptFeedback?: { blockReason?: string };
    candidates?: Array<{
      finishReason?: string;
      content?: {
        parts?: Array<{
          inlineData?: { mimeType?: string; data?: string };
        }>;
      };
    }>;
  };

  const firstCandidate = data?.candidates?.[0];
  const parts = firstCandidate?.content?.parts ?? [];
  const audioParts = parts
    .map((p) => p?.inlineData)
    .filter((d): d is { mimeType?: string; data: string } => Boolean(d?.data));

  if (audioParts.length === 0) {
    const blockReason = data?.promptFeedback?.blockReason;
    const finishReason = firstCandidate?.finishReason;
    const detail = blockReason
      ? `blockReason=${blockReason}`
      : finishReason && finishReason !== 'STOP'
        ? `finishReason=${finishReason}`
        : '';
    throw new Error(
      detail
        ? `Geminiから音声データが返されませんでした (${detail})`
        : 'Geminiから音声データが返されませんでした'
    );
  }

  const rawMime = (audioParts[0].mimeType || 'audio/L16;codec=pcm;rate=24000').toLowerCase();
  const decodedChunks = audioParts.map((part) => base64ToUint8Array(part.data));
  const bytes = concatUint8Arrays(decodedChunks);
  if (bytes.byteLength === 0) {
    throw new Error('Geminiから返された音声データが空でした');
  }

  if (rawMime.includes('pcm') || rawMime.includes('l16')) {
    const rateMatch = /rate=(\d+)/i.exec(rawMime);
    const chMatch = /channels?=(\d+)/i.exec(rawMime);
    const sampleRate = rateMatch ? Math.max(8000, Math.min(96000, Number(rateMatch[1]))) : 24000;
    const channels = chMatch ? Math.max(1, Math.min(2, Number(chMatch[1]))) : 1;
    return {
      audioData: wrapPcmAsWav(bytes, sampleRate, channels, 16),
      mimeType: 'audio/wav',
      volumeScale: cfg.volumeScale,
    };
  }

  return {
    audioData: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer,
    mimeType: audioParts[0].mimeType || 'audio/wav',
    volumeScale: cfg.volumeScale,
  };
}

// ============================================================================
// AivisSpeech Engine (ローカルPC動作・VOICEVOX互換HTTP API)
// ============================================================================

interface AivisSpeakerApiItem {
  name?: string;
  speaker_uuid?: string;
  styles?: Array<{
    id?: number;
    name?: string;
  }>;
}

interface AivisAudioQueryPayload {
  speedScale?: number;
  pitchScale?: number;
  intonationScale?: number;
  tempoDynamicsScale?: number;
  volumeScale?: number;
  prePhonemeLength?: number;
  postPhonemeLength?: number;
  pauseLengthScale?: number;
  [key: string]: unknown;
}

function combineAbortSignals(
  parentSignal: AbortSignal | undefined,
  timeoutMs: number,
  engineLabel: string
): { signal: AbortSignal; cleanup: () => void; isTimedOut: () => boolean } {
  const controller = new AbortController();
  let timedOut = false;

  const onParentAbort = () => {
    try {
      controller.abort();
    } catch {
      // 無視
    }
  };

  if (parentSignal) {
    if (parentSignal.aborted) {
      controller.abort();
    } else {
      parentSignal.addEventListener('abort', onParentAbort, { once: true });
    }
  }

  const timerId =
    typeof window !== 'undefined'
      ? window.setTimeout(() => {
          timedOut = true;
          try {
            controller.abort();
          } catch {
            // 無視
          }
        }, timeoutMs)
      : setTimeout(() => {
          timedOut = true;
          try {
            controller.abort();
          } catch {
            // 無視
          }
        }, timeoutMs);

  return {
    signal: controller.signal,
    isTimedOut: () => timedOut,
    cleanup: () => {
      if (typeof window !== 'undefined') {
        window.clearTimeout(timerId as number);
      } else {
        clearTimeout(timerId as ReturnType<typeof setTimeout>);
      }
      if (parentSignal) {
        parentSignal.removeEventListener('abort', onParentAbort);
      }
    },
  };
}

/**
 * ローカルの AivisSpeech Engine から利用可能な話者・スタイル一覧を取得する。
 */
export async function fetchAivisSpeechSpeakers(
  baseUrl: string,
  signal?: AbortSignal
): Promise<AivisSpeechStyleOption[]> {
  const cleanBase = normalizeAivisSpeechBaseUrl(baseUrl);
  const url = `${cleanBase}/speakers`;
  const guard = combineAbortSignals(signal, AIVISSPEECH_SPEAKERS_TIMEOUT_MS, 'AivisSpeech');

  try {
    const resp = await fetchWithCspDetection(url, {
      method: 'GET',
      mode: 'cors',
      credentials: 'omit',
      signal: guard.signal,
    });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}: 話者一覧の取得に失敗しました`);
    }
    const raw = (await resp.json()) as AivisSpeakerApiItem[];
    if (!Array.isArray(raw)) {
      throw new Error('話者一覧のレスポンス形式が不正です');
    }
    const list: AivisSpeechStyleOption[] = [];
    for (const sp of raw) {
      const speakerName = typeof sp?.name === 'string' && sp.name.trim() ? sp.name.trim() : '話者';
      const speakerUuid = typeof sp?.speaker_uuid === 'string' ? sp.speaker_uuid : speakerName;
      const styles = Array.isArray(sp?.styles) ? sp.styles : [];
      for (const st of styles) {
        if (typeof st?.id !== 'number' || !Number.isFinite(st.id)) continue;
        const styleName = typeof st.name === 'string' && st.name.trim() ? st.name.trim() : '標準';
        list.push({
          speakerName,
          speakerUuid,
          styleId: st.id,
          styleName,
          label: `${speakerName}（${styleName}）`,
        });
      }
    }
    return list;
  } catch (err) {
    if (guard.isTimedOut()) {
      throw new TtsTimeoutError(AIVISSPEECH_SPEAKERS_TIMEOUT_MS, 'AivisSpeech');
    }
    throw err;
  } finally {
    guard.cleanup();
  }
}

/**
 * 指定話者の音声モデルを事前に初期化（ウォームアップ）し、初回発話時の遅延を軽減する。
 */
export async function initializeAivisSpeechSpeaker(
  baseUrl: string,
  styleId: number,
  signal?: AbortSignal
): Promise<void> {
  const cleanBase = normalizeAivisSpeechBaseUrl(baseUrl);
  const url = `${cleanBase}/initialize_speaker?speaker=${encodeURIComponent(String(styleId))}&skip_reinit=true`;
  const guard = combineAbortSignals(signal, AIVISSPEECH_SYNTH_TIMEOUT_MS, 'AivisSpeech');
  try {
    await fetchWithCspDetection(url, {
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      signal: guard.signal,
    });
  } catch {
    // ウォームアップ失敗は致命的ではないため握りつぶす
  } finally {
    guard.cleanup();
  }
}

export interface AivisUserDictSyncResult {
  totalCount: number;
  addedCount: number;
  existingCount: number;
  method: 'import' | 'word' | 'noop';
}

function normalizeUserDictSurfaceKey(raw: string): string {
  // OpenJTalk/VOICEVOX はASCIIを全角に正規化して保存することがあるため NFKC で比較する
  return raw.normalize('NFKC').trim();
}

/**
 * ローカルの AivisSpeech Engine に登録済みのユーザー辞書（GET /user_dict）を取得する。
 */
export async function fetchAivisSpeechUserDict(
  baseUrl: string,
  signal?: AbortSignal
): Promise<Record<string, { surface?: string; pronunciation?: string }>> {
  const cleanBase = normalizeAivisSpeechBaseUrl(baseUrl);
  const url = `${cleanBase}/user_dict`;
  const guard = combineAbortSignals(signal, AIVISSPEECH_SPEAKERS_TIMEOUT_MS, 'AivisSpeech');
  try {
    const resp = await fetchWithCspDetection(url, {
      method: 'GET',
      mode: 'cors',
      credentials: 'omit',
      signal: guard.signal,
    });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}: ユーザー辞書の取得に失敗しました`);
    }
    const data = (await resp.json()) as Record<string, { surface?: string; pronunciation?: string }>;
    return data && typeof data === 'object' ? data : {};
  } catch (err) {
    if (guard.isTimedOut()) {
      throw new TtsTimeoutError(AIVISSPEECH_SPEAKERS_TIMEOUT_MS, 'AivisSpeech');
    }
    throw err;
  } finally {
    guard.cleanup();
  }
}

/**
 * アプリ内蔵の難読語辞書をローカルの AivisSpeech Engine へ安全に自動同期する。
 * 既にユーザーが登録済みの単語は一切上書きせず、未登録の単語のみを登録する。
 */
export async function syncAivisSpeechUserDict(
  baseUrl: string,
  entries: readonly AivisUserDictEntry[] = AIVIS_USER_DICT_ENTRIES,
  signal?: AbortSignal
): Promise<AivisUserDictSyncResult> {
  const cleanBase = normalizeAivisSpeechBaseUrl(baseUrl);
  const existingMap = await fetchAivisSpeechUserDict(cleanBase, signal);
  const existingSurfaces = new Set<string>();
  for (const item of Object.values(existingMap)) {
    if (typeof item?.surface === 'string' && item.surface.trim()) {
      existingSurfaces.add(normalizeUserDictSurfaceKey(item.surface));
    }
  }

  const missingEntries = entries.filter(
    (entry) => !existingSurfaces.has(normalizeUserDictSurfaceKey(entry.surface))
  );
  const existingCount = entries.length - missingEntries.length;

  if (missingEntries.length === 0) {
    return {
      totalCount: entries.length,
      addedCount: 0,
      existingCount,
      method: 'noop',
    };
  }

  // 1. まず /import_user_dict?override=false で一括登録を試みる
  const importPayload = buildAivisUserDictImportPayload(missingEntries);
  const importUrl = `${cleanBase}/import_user_dict?override=false`;
  const importGuard = combineAbortSignals(signal, AIVISSPEECH_SYNTH_TIMEOUT_MS, 'AivisSpeech');
  try {
    const resp = await fetchWithCspDetection(importUrl, {
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(importPayload),
      signal: importGuard.signal,
    });
    if (resp.ok) {
      return {
        totalCount: entries.length,
        addedCount: missingEntries.length,
        existingCount,
        method: 'import',
      };
    }
  } catch {
    // 個別登録へフォールバック
  } finally {
    importGuard.cleanup();
  }

  // 2. 一括インポートが非対応・拒否された場合は POST /user_dict_word で個別登録
  let added = 0;
  for (const entry of missingEntries) {
    if (signal?.aborted) break;
    const qs = new URLSearchParams({
      surface: entry.surface,
      pronunciation: entry.pronunciation,
      accent_type: String(entry.accentType),
      word_type: entry.wordType,
      priority: String(entry.priority),
    });
    const wordUrl = `${cleanBase}/user_dict_word?${qs.toString()}`;
    const wordGuard = combineAbortSignals(signal, AIVISSPEECH_QUERY_TIMEOUT_MS, 'AivisSpeech');
    try {
      const resp = await fetchWithCspDetection(wordUrl, {
        method: 'POST',
        mode: 'cors',
        credentials: 'omit',
        signal: wordGuard.signal,
      });
      if (resp.ok) {
        added++;
      }
    } finally {
      wordGuard.cleanup();
    }
  }

  if (added === 0 && missingEntries.length > 0) {
    throw new Error('ユーザー辞書への単語登録に失敗しました');
  }

  return {
    totalCount: entries.length,
    addedCount: added,
    existingCount,
    method: 'word',
  };
}

/**
 * AivisSpeech Engine で1セグメントの日本語テキストを音声合成し、WAV ArrayBuffer を返す。
 * ユーザー辞書同期済み時は登録語を漢字のまま渡して自然な文脈・アクセントを活かし、
 * 未同期時はフロントエンド側で難読語かな補正へ自動フォールバックする。
 */
export async function synthesizeAivisSpeechTts(params: {
  text: string;
  baseUrl: string;
  styleId: number;
  presetId: NarrationVoicePresetId;
  nightMode: boolean;
  adjustments?: Partial<AivisSpeechUserAdjustments> | null;
  userDictSynced?: boolean;
  signal?: AbortSignal;
}): Promise<SynthesizedAudioResult> {
  const cleanBase = normalizeAivisSpeechBaseUrl(params.baseUrl);
  const normalized = normalizeJapaneseForTts(params.text, {
    mode: params.userDictSynced ? 'neural_with_user_dict' : 'neural',
  });
  const safeText = insertHalfWidthSpacePauses(clampUtf8Bytes(normalized, 1800));
  if (!safeText) {
    throw new Error('朗読テキストが空です');
  }

  const effective = resolveAivisSpeechEffectiveParams(params.presetId, params.nightMode, params.adjustments);
  const speakerParam = encodeURIComponent(String(params.styleId));

  // 1. /audio_query で音素・韻律クエリを作成
  const queryUrl = `${cleanBase}/audio_query?text=${encodeURIComponent(safeText)}&speaker=${speakerParam}`;
  const queryGuard = combineAbortSignals(params.signal, AIVISSPEECH_QUERY_TIMEOUT_MS, 'AivisSpeech');
  let queryJson: AivisAudioQueryPayload;
  try {
    const qResp = await fetchWithCspDetection(queryUrl, {
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      signal: queryGuard.signal,
    });
    if (!qResp.ok) {
      throw new Error(`HTTP ${qResp.status}: 音声クエリ作成に失敗しました`);
    }
    queryJson = (await qResp.json()) as AivisAudioQueryPayload;
  } catch (err) {
    if (queryGuard.isTimedOut()) {
      throw new TtsTimeoutError(AIVISSPEECH_QUERY_TIMEOUT_MS, 'AivisSpeech');
    }
    throw err;
  } finally {
    queryGuard.cleanup();
  }

  // プリセット基準＋ナイトモード＋ユーザー相対補正を合成した実効値を反映
  queryJson.speedScale = effective.speedScale;
  queryJson.pitchScale = effective.pitchScale;
  queryJson.intonationScale = effective.intonationScale;
  queryJson.tempoDynamicsScale = effective.tempoDynamicsScale;
  queryJson.pauseLengthScale = effective.pauseLengthScale;
  queryJson.prePhonemeLength = effective.prePhonemeLength;
  queryJson.postPhonemeLength = effective.postPhonemeLength;
  queryJson.volumeScale = effective.volumeScale;

  // 2. /synthesis で WAV データを合成
  const synthUrl = `${cleanBase}/synthesis?speaker=${speakerParam}`;
  const synthGuard = combineAbortSignals(params.signal, AIVISSPEECH_SYNTH_TIMEOUT_MS, 'AivisSpeech');
  try {
    const sResp = await fetchWithCspDetection(synthUrl, {
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'audio/wav',
      },
      body: JSON.stringify(queryJson),
      signal: synthGuard.signal,
    });
    if (!sResp.ok) {
      throw new Error(`HTTP ${sResp.status}: 音声合成に失敗しました`);
    }
    const audioData = await sResp.arrayBuffer();
    if (!audioData || audioData.byteLength <= 44) {
      throw new Error('AivisSpeechから返された音声データが空でした');
    }
    // 声量スケールはエンジン側の volumeScale に適用済みのため Web Audio 側は 1.0 を返す
    return {
      audioData,
      mimeType: 'audio/wav',
      volumeScale: 1.0,
    };
  } catch (err) {
    if (synthGuard.isTimedOut()) {
      throw new TtsTimeoutError(AIVISSPEECH_SYNTH_TIMEOUT_MS, 'AivisSpeech');
    }
    throw err;
  } finally {
    synthGuard.cleanup();
  }
}

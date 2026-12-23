import { isChibiTtsSupported, sharedChibiTtsClient } from './chibiTtsClient';
import { EraBgmEngine } from './eraBgm';
import {
  insertHalfWidthSpacePauses,
  normalizeJapaneseForTts,
  stripDecorativeSymbolsAndBrokenSurrogates,
  stripStatDeltaParentheticals,
  toJapaneseSpeechReading,
} from './jaPronunciation';
import {
  computeAivisTargetInterSegmentGapSec,
  DEFAULT_AIVISSPEECH_BASE_URL,
  DEFAULT_AIVISSPEECH_USER_ADJUSTMENTS,
  DEFAULT_CHIBI_TONE,
  DEFAULT_CHIBI_VOICE,
  fetchAivisSpeechSpeakers,
  formatTtsNetworkOrUnknownError,
  formatTtsPlaybackError,
  GEMINI_TTS_TIMEOUT_MS,
  getExternalVoiceSummary,
  GOOGLE_CLOUD_TTS_TIMEOUT_MS,
  initializeAivisSpeechSpeaker,
  isValidChibiTone,
  isValidChibiVoice,
  isValidGoogleCloudVoice,
  isValidTtsEngine,
  measureWavEdgeSilenceSec,
  normalizeAivisSpeechBaseUrl,
  normalizeApiKey,
  resolveAivisSpeechEffectiveParams,
  resolveAivisSpeechStyle,
  resolveChibiTtsParams,
  sanitizeAivisSpeechAdjustments,
  serializeAivisSpeechAdjustments,
  syncAivisSpeechUserDict,
  synthesizeAivisSpeechTts,
  synthesizeGeminiTts,
  synthesizeGoogleCloudTts,
  TtsAudioCache,
  TtsTimeoutError,
  type AivisUserDictSyncResult,
  type SynthesizedAudioResult,
} from './ttsProviders';
import {
  ERA_BGM_STYLE_LABELS,
  computeWideSubtitleFontPx,
  type AivisSpeechSpeakerSelection,
  type AivisSpeechStyleOption,
  type AivisSpeechUserAdjustments,
  type ChibiTtsStatus,
  type ChibiTtsToneId,
  type ChibiTtsVoiceId,
  type ChronicleEvent,
  type EraBgmStyle,
  type FontSizeSetting,
  type GoogleCloudVoiceSelection,
  type NarrationVoicePresetId,
  type TerrainCataclysmKind,
  type TtsEngineId,
} from './types';

export {
  DEFAULT_AIVISSPEECH_BASE_URL,
  DEFAULT_AIVISSPEECH_USER_ADJUSTMENTS,
  DEFAULT_CHIBI_TONE,
  DEFAULT_CHIBI_VOICE,
  getExternalVoiceSummary,
  isChibiTtsSupported,
  isValidChibiTone,
  isValidChibiVoice,
  isValidGoogleCloudVoice,
  isValidTtsEngine,
  normalizeAivisSpeechBaseUrl,
  resolveAivisSpeechEffectiveParams,
  resolveChibiTtsParams,
  sanitizeAivisSpeechAdjustments,
};

export type JaVoiceQualityTier = 'neural' | 'standard' | 'legacy' | 'fallback';

export interface NarrationVoicePreset {
  id: NarrationVoicePresetId;
  label: string;
  genderPreference: 'male' | 'female' | 'any';
  voiceIndexBias: number;
  voicePatterns: RegExp[];
  pitch: number;
  fallbackPitch: number;
  rate: number;
  volume: number;
  bgmDuckRatio: number;
  previewText: string;
}

export interface ActiveNarrationVoiceInfo {
  presetId: NarrationVoicePresetId;
  label: string;
  voiceName: string | null;
  voiceLang: string;
  localService: boolean | null;
  voiceQualityTier: JaVoiceQualityTier;
  matchedPreferredVoice: boolean;
  pitch: number;
  rate: number;
  volume: number;
  availableJaVoicesCount: number;
}

// Low-accuracy novelty / Eloquence voices that severely misread Japanese kanji
const LOW_ACCURACY_NOVELTY_VOICE_RE =
  /eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|espeak|mbrola|festival/i;

const MALE_JA_VOICE_RE =
  /otoya|hattori|keita|ichiro|daichi|naoki|takumi|kenji|masaru|show|male|男性|ja-jp-x-jad|ja-jp-x-htm/i;
const FEMALE_JA_VOICE_RE =
  /kyoko|nanami|o-ren|haruka|ayumi|sayaka|shiori|mayu|aoi|mizuki|female|女性|ja-jp-x-jab|ja-jp-x-jac/i;
// Chrome's remote "Google 日本語" is a single female voice that ignores/clamps utterance.pitch
const GOOGLE_REMOTE_JA_VOICE_RE = /google\s*(日本語|japanese)/i;

const NEURAL_JA_VOICE_RE =
  /online.*natural|natural.*online|google\s*(日本語|japanese)|ja-jp-x-(jab|jac|jad|htm)-network|(kyoko|otoya|hattori|o-ren).*(premium|enhanced)|siri|microsoft\s*(nanami|keita|mayu|daichi|shiori|naoki|aoi)/i;
const STANDARD_JA_VOICE_RE =
  /kyoko|otoya|hattori|o-ren|ja-jp-x-(jab|jac|jad|htm)-local|ja-jp-x-(jab|jac|jad|htm)/i;
const LEGACY_SAPI_JA_VOICE_RE = /microsoft\s*(haruka|ichiro|ayumi|sayaka)/i;

export const NARRATION_VOICE_PRESETS: Record<NarrationVoicePresetId, NarrationVoicePreset> = {
  deep_male: {
    id: 'deep_male',
    label: '渋い男性',
    genderPreference: 'male',
    voiceIndexBias: 0,
    voicePatterns: [
      /otoya|keita|daichi|ja-jp-x-jad/i,
      /ichiro|hattori|naoki|ja-jp-x-htm/i,
      MALE_JA_VOICE_RE,
    ],
    pitch: 0.72,
    fallbackPitch: 0.54,
    rate: 0.94,
    volume: 0.84,
    bgmDuckRatio: 0.44,
    previewText: '渋い男性の声で、五千年の歴史を朗読します。',
  },
  calm_female: {
    id: 'calm_female',
    label: '落ち着いた女性',
    genderPreference: 'female',
    voiceIndexBias: 1,
    voicePatterns: [
      /kyoko|nanami|haruka|ja-jp-x-jab/i,
      /ayumi|sayaka|shiori|o-ren|mayu|ja-jp-x-jac/i,
      FEMALE_JA_VOICE_RE,
    ],
    pitch: 1.08,
    fallbackPitch: 1.14,
    rate: 0.98,
    volume: 0.78,
    bgmDuckRatio: 0.46,
    previewText: '落ち着いた女性の声で、穏やかに歴史をお届けします。',
  },
  sleep_whisper: {
    id: 'sleep_whisper',
    label: '入眠ささやき',
    genderPreference: 'female',
    voiceIndexBias: 2,
    voicePatterns: [
      /o-ren|ayumi|sayaka|shiori|ja-jp-x-jac/i,
      /kyoko|nanami|haruka|aoi|ja-jp-x-jab/i,
      FEMALE_JA_VOICE_RE,
    ],
    pitch: 0.88,
    fallbackPitch: 0.88,
    rate: 0.9,
    volume: 0.52,
    bgmDuckRatio: 0.56,
    previewText: '入眠ささやきの声で、静かに歴史を語ります。',
  },
  historian: {
    id: 'historian',
    label: '歴史家風',
    genderPreference: 'male',
    voiceIndexBias: 3,
    voicePatterns: [
      /hattori|ichiro|naoki|ja-jp-x-htm/i,
      /otoya|keita|daichi|ja-jp-x-jad/i,
      MALE_JA_VOICE_RE,
    ],
    pitch: 0.86,
    fallbackPitch: 0.7,
    rate: 1.0,
    volume: 0.86,
    bgmDuckRatio: 0.42,
    previewText: '歴史家風の語りで、文明の興亡を紐解いてまいります。',
  },
  midnight_dj: {
    id: 'midnight_dj',
    label: '深夜ラジオDJ',
    genderPreference: 'any',
    voiceIndexBias: 4,
    voicePatterns: [
      /sayaka|mayu|aoi|keita|ja-jp-x-jad/i,
      /kyoko|otoya|o-ren|haruka|ayumi|nanami|ja-jp-x-jab/i,
    ],
    pitch: 1.12,
    fallbackPitch: 1.24,
    rate: 1.05,
    volume: 0.82,
    bgmDuckRatio: 0.44,
    previewText: '深夜ラジオDJ風にお届けします。今夜も架空世界歴程へようこそ。',
  },
};

export function isValidNarrationPreset(val: string): val is NarrationVoicePresetId {
  return val in NARRATION_VOICE_PRESETS;
}

export interface AmbientContextState {
  activeWar: boolean;
  activeWorldWar: boolean;
  activeCrisis: boolean;
}

export interface NarrationSubtitleChunk {
  text: string;
  start: number;
  end: number;
}

export interface NarrationSubtitleState {
  visible: boolean;
  text: string;
  chunkIndex: number;
  chunkCount: number;
  fullText: string;
}

const CLOSING_OR_PUNCT_RE = /^[」』）)】\]。、，,！？!?…・：；]/;

export interface SpeechUtteranceSegment {
  text: string;
  spokenText: string;
  start: number;
  end: number;
  mapSpokenIndexToDisplay: (spokenIndex: number) => number;
}

export function splitNarrationIntoChunks(text: string, maxChars = 32): NarrationSubtitleChunk[] {
  const clean = text.trim();
  if (!clean) return [];
  const limit = Math.max(12, Math.floor(maxChars));

  // 1. Break into primary sentences keeping exact offsets into original text
  const rawPieces: Array<{ start: number; end: number }> = [];
  const sentenceRe = /[^。！？!?]+[。！？!?]*[」』）)】\]]*|[。！？!?]+[」』）)】\]]*/g;
  let m: RegExpExecArray | null;
  while ((m = sentenceRe.exec(text)) !== null) {
    const segStart = m.index;
    const segEnd = segStart + m[0].length;
    if (!m[0].trim()) continue;

    if (m[0].trim().length <= limit) {
      rawPieces.push({ start: segStart, end: segEnd });
      continue;
    }

    // 2. Sentence exceeds limit: break at secondary pauses (commas, ellipsis, dots, spaces)
    const clauseRe = /[^、，,…・：；\s]+[、，,…・：；\s]*[」』）)】\]]*|[、，,…・：；\s]+/g;
    let cm: RegExpExecArray | null;
    while ((cm = clauseRe.exec(m[0])) !== null) {
      const cStart = segStart + cm.index;
      const cEnd = cStart + cm[0].length;
      const cLen = cEnd - cStart;
      if (!cm[0].trim()) continue;

      if (cLen <= limit) {
        rawPieces.push({ start: cStart, end: cEnd });
      } else {
        // 3. Long unpunctuated clause: split into balanced pieces <= limit
        const partCount = Math.ceil(cLen / limit);
        const targetLen = Math.ceil(cLen / partCount);
        let pos = cStart;
        while (pos < cEnd) {
          let nextEnd = Math.min(cEnd, pos + targetLen);
          // Avoid starting the next slice with a closing bracket or punctuation
          while (nextEnd < cEnd && nextEnd - pos < limit + 2 && CLOSING_OR_PUNCT_RE.test(text[nextEnd])) {
            nextEnd++;
          }
          // Avoid leaving a tiny 1-2 char orphan at the very end
          if (cEnd - nextEnd > 0 && cEnd - nextEnd <= 2 && cEnd - pos <= limit + 2) {
            nextEnd = cEnd;
          }
          rawPieces.push({ start: pos, end: nextEnd });
          pos = nextEnd;
        }
      }
    }
  }

  if (rawPieces.length === 0) {
    return [{ text: clean, start: 0, end: text.length }];
  }

  // 4. Greedily pack short consecutive pieces up to limit
  const merged: Array<{ start: number; end: number }> = [];
  for (const piece of rawPieces) {
    const prev = merged[merged.length - 1];
    if (prev && text.slice(prev.start, piece.end).trim().length <= limit) {
      prev.end = piece.end;
    } else {
      merged.push({ start: piece.start, end: piece.end });
    }
  }

  return merged
    .map((span) => {
      const slice = text.slice(span.start, span.end);
      const trimmed = slice.trim();
      const lead = slice.length - slice.trimStart().length;
      return {
        text: trimmed,
        start: span.start + lead,
        end: span.start + lead + trimmed.length,
      };
    })
    .filter((c) => c.text.length > 0);
}

/**
 * Splits a full narration text into sequential Web Speech API utterance segments
 * so every event is read in full without hitting Chromium's ~15-second / long-utterance
 * cutoff bug. Always prefers sentence boundaries (。！？) and falls back to clause
 * boundaries (、，…：；) for extra-long sentences — never cutting mid-word unless a
 * single unpunctuated clause exceeds the hard safety ceiling.
 */
export function splitSpeechUtteranceSegments(
  text: string,
  maxDisplayChars = 64,
  maxSpokenChars = 88
): SpeechUtteranceSegment[] {
  const trimmedAll = text.trim();
  if (!trimmedAll) return [];

  const displayLimit = Math.max(24, Math.floor(maxDisplayChars));
  const spokenLimit = Math.max(36, Math.floor(maxSpokenChars));

  const fitsLimit = (slice: string): boolean => {
    const trimmed = slice.trim();
    if (!trimmed) return true;
    if (trimmed.length > displayLimit) return false;
    const spokenLen = toJapaneseSpeechReading(trimmed).spokenText.length;
    return spokenLen <= spokenLimit;
  };

  const makeSegment = (start: number, end: number): SpeechUtteranceSegment | null => {
    const slice = text.slice(start, end);
    const trimmed = slice.trim();
    if (!trimmed) return null;
    const lead = slice.length - slice.trimStart().length;
    const reading = toJapaneseSpeechReading(trimmed);
    const spokenText = reading.spokenText.trim();
    if (!spokenText) return null;
    return {
      text: trimmed,
      spokenText,
      start: start + lead,
      end: start + lead + trimmed.length,
      mapSpokenIndexToDisplay: reading.mapSpokenIndexToDisplay,
    };
  };

  // Fast path: short text fits comfortably in a single utterance
  if (fitsLimit(trimmedAll)) {
    const single = makeSegment(0, text.length);
    if (single) return [single];
  }

  // 1. Split at sentence boundaries (句点「。」「！」「？」, keeping trailing closing brackets)
  const rawPieces: Array<{ start: number; end: number }> = [];
  const sentenceRe = /[^。！？!?]+[。！？!?]*[」』）)】\]]*|[。！？!?]+[」』）)】\]]*/g;
  let m: RegExpExecArray | null;
  while ((m = sentenceRe.exec(text)) !== null) {
    const segStart = m.index;
    const segEnd = segStart + m[0].length;
    if (!m[0].trim()) continue;

    if (fitsLimit(m[0])) {
      rawPieces.push({ start: segStart, end: segEnd });
      continue;
    }

    // 2. Long sentence: split at clause boundaries (読点「、」 and secondary pauses)
    const clauseRe = /[^、，,…：；―—\s]+[、，,…：；―—\s]*[」』）)】\]]*|[、，,…：；―—\s]+/g;
    let cm: RegExpExecArray | null;
    while ((cm = clauseRe.exec(m[0])) !== null) {
      const cStart = segStart + cm.index;
      const cEnd = cStart + cm[0].length;
      if (!cm[0].trim()) continue;

      if (fitsLimit(cm[0])) {
        rawPieces.push({ start: cStart, end: cEnd });
      } else {
        // 3. Extremely long unpunctuated clause (no 。 or 、): only split if it exceeds
        // a generous hard ceiling so normal Japanese clauses stay intact.
        const cTrimmed = cm[0].trim();
        const cSpokenLen = toJapaneseSpeechReading(cTrimmed).spokenText.length;
        const hardDisplayCeiling = Math.max(displayLimit + 24, 96);
        const hardSpokenCeiling = Math.max(spokenLimit + 36, 130);
        if (cTrimmed.length <= hardDisplayCeiling && cSpokenLen <= hardSpokenCeiling) {
          rawPieces.push({ start: cStart, end: cEnd });
        } else {
          const partCount = Math.max(
            Math.ceil(cTrimmed.length / displayLimit),
            Math.ceil(cSpokenLen / spokenLimit)
          );
          const targetLen = Math.max(16, Math.ceil((cEnd - cStart) / partCount));
          let pos = cStart;
          while (pos < cEnd) {
            let nextEnd = Math.min(cEnd, pos + targetLen);
            while (
              nextEnd < cEnd &&
              nextEnd - pos < hardDisplayCeiling &&
              CLOSING_OR_PUNCT_RE.test(text[nextEnd])
            ) {
              nextEnd++;
            }
            if (cEnd - nextEnd > 0 && cEnd - nextEnd <= 4 && cEnd - pos <= hardDisplayCeiling) {
              nextEnd = cEnd;
            }
            rawPieces.push({ start: pos, end: nextEnd });
            pos = nextEnd;
          }
        }
      }
    }
  }

  if (rawPieces.length === 0) {
    const fallback = makeSegment(0, text.length);
    return fallback ? [fallback] : [];
  }

  // 4. Greedily pack consecutive sentences/clauses up to the safe utterance limit
  const merged: Array<{ start: number; end: number }> = [];
  for (const piece of rawPieces) {
    const prev = merged[merged.length - 1];
    if (prev && fitsLimit(text.slice(prev.start, piece.end))) {
      prev.end = piece.end;
    } else {
      merged.push({ start: piece.start, end: piece.end });
    }
  }

  const segments: SpeechUtteranceSegment[] = [];
  for (const span of merged) {
    const seg = makeSegment(span.start, span.end);
    if (seg) segments.push(seg);
  }

  if (segments.length === 0) {
    const reading = toJapaneseSpeechReading(trimmedAll);
    const lead = text.length - text.trimStart().length;
    return [
      {
        text: trimmedAll,
        spokenText: reading.spokenText || trimmedAll,
        start: lead,
        end: lead + trimmedAll.length,
        mapSpokenIndexToDisplay: reading.mapSpokenIndexToDisplay,
      },
    ];
  }

  return segments;
}

/**
 * AivisSpeech の低遅延・先読みパイプライン向けに朗読テキストを自然な文単位へ分割する。
 * - 句点（。！？!?）で原則 1 文ずつ分割し、短文であっても文末ごとに自然な一呼吸を確保する
 *   （記号のみ・1文字だけの極端な断片のみ隣接文へ結合して合成崩れを防ぐ）
 * - 75文字を超える長文は読点（、，…：；―—）で自然に分割し、極端に短い句断片のみ同一文内で結合する
 */
export function splitAivisSpeechSegments(text: string, maxChars = 75, minChars = 10): string[] {
  const clean = text.trim();
  if (!clean) return [];

  const countSubstantiveChars = (s: string): number =>
    s.replace(/[\s。！？!?、，,…：；―—「」『』（）()【】\[\]]/g, '').length;

  const sentenceRe = /[^。！？!?]+[。！？!?]*[」』）)】\]]*|[。！？!?]+[」』）)】\]]*/g;
  const rawSentences: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = sentenceRe.exec(clean)) !== null) {
    const s = m[0].trim();
    if (!s) continue;
    rawSentences.push(s);
  }
  if (rawSentences.length === 0) return [clean];

  // 記号のみ・1文字だけの極端な断片のみ隣接文と結合し、2文字以上の実質内容がある文は独立保持する
  const normalizedSentences: string[] = [];
  for (const s of rawSentences) {
    const substantiveLen = countSubstantiveChars(s);
    if (normalizedSentences.length > 0 && substantiveLen < 2) {
      normalizedSentences[normalizedSentences.length - 1] += s;
    } else if (
      normalizedSentences.length > 0 &&
      countSubstantiveChars(normalizedSentences[normalizedSentences.length - 1]) < 2
    ) {
      normalizedSentences[normalizedSentences.length - 1] += s;
    } else {
      normalizedSentences.push(s);
    }
  }

  const finalSegments: string[] = [];
  const clauseRe = /[^、，,…：；―—]+[、，,…：；―—]*[」』）)】\]]*|[、，,…：；―—]+/g;

  for (const sentence of normalizedSentences) {
    if (sentence.length <= maxChars) {
      finalSegments.push(sentence);
      continue;
    }

    // 75文字を超える長文は読点・三点リーダー等で分割し、同一文内の極短断片だけ結合する
    const clauses: string[] = [];
    let cm: RegExpExecArray | null;
    clauseRe.lastIndex = 0;
    while ((cm = clauseRe.exec(sentence)) !== null) {
      const c = cm[0].trim();
      if (c) clauses.push(c);
    }

    const packed: string[] = [];
    let buf = '';
    for (const c of clauses) {
      if (buf && buf.length + c.length > maxChars) {
        packed.push(buf);
        buf = c;
      } else {
        buf += c;
      }
    }
    if (buf) packed.push(buf);

    const mergedClauses: string[] = [];
    for (const seg of packed) {
      if (
        mergedClauses.length > 0 &&
        seg.length < minChars &&
        mergedClauses[mergedClauses.length - 1].length + seg.length <= maxChars + 12
      ) {
        mergedClauses[mergedClauses.length - 1] += seg;
      } else if (
        mergedClauses.length > 0 &&
        mergedClauses[mergedClauses.length - 1].length < minChars &&
        mergedClauses[mergedClauses.length - 1].length + seg.length <= maxChars + 12
      ) {
        mergedClauses[mergedClauses.length - 1] += seg;
      } else {
        mergedClauses.push(seg);
      }
    }

    for (const seg of mergedClauses) {
      finalSegments.push(seg);
    }
  }

  return finalSegments.length > 0 ? finalSegments : [clean];
}

export class AtlasAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmFilter: BiquadFilterNode | null = null;
  private bgmGain: GainNode | null = null;
  private eraBgm: EraBgmEngine | null = null;
  private currentEraId = 'mythic_dawn_age';
  private currentBgmStyle: EraBgmStyle = 'dungeon_synth';
  private bgmEl: HTMLAudioElement | null = null;
  private usingHtmlFallback = false;

  // Continuous soothing ambient rain soundscape
  private rainSource: AudioBufferSourceNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private thunderCooldown = 12;
  private rainSurgeTimer = 0;

  private muted = false;
  private wantPlayback = false;
  private nightMode = false;
  private iosUnlocked = false;
  private lastSfxTime = 0;

  // Radio / BGM & Slow Event Narration state (ON by default)
  private bgmVolume = 0.34;
  private narrationEnabled = true;
  private narrationPresetId: NarrationVoicePresetId = 'deep_male';
  private fullNarrationMode = false;
  private autoFocusMode = true;
  private isSpeaking = false;
  private narrationQueue: Array<{ text: string; priority: number; event?: ChronicleEvent }> = [];
  private currentNarratedEvent: ChronicleEvent | null = null;
  private speechToken = 0;
  private startWatchdogTimer: number | null = null;
  private maxDurationTimer: number | null = null;
  private segmentContinueTimer: number | null = null;
  private fallbackTimer: number | null = null;
  private previewTimer: number | null = null;
  private subtitleTimer: number | null = null;
  private activeUtterance: SpeechSynthesisUtterance | null = null;
  private lastSpokenText = '';
  private lastSpokenReading = '';
  private subtitleChunks: NarrationSubtitleChunk[] = [];
  private subtitleChunkIndex = 0;
  private subtitleFullText = '';
  private subtitleState: NarrationSubtitleState | null = null;
  private jaVoices: SpeechSynthesisVoice[] = [];
  private speechUnlocked = false;
  private speechBlockedByAutoplay = false;
  private failedVoiceNames = new Set<string>();
  private ttsEngine: TtsEngineId = isChibiTtsSupported() ? 'chibi_tts' : 'browser';
  private chibiVoice: ChibiTtsVoiceId = DEFAULT_CHIBI_VOICE;
  private chibiTone: ChibiTtsToneId = DEFAULT_CHIBI_TONE;
  private googleCloudVoice: GoogleCloudVoiceSelection = 'auto';
  private googleCloudApiKey = '';
  private geminiApiKey = '';
  private aivisBaseUrl = DEFAULT_AIVISSPEECH_BASE_URL;
  private aivisSpeakerSelection: AivisSpeechSpeakerSelection = 'auto';
  private aivisSpeakers: AivisSpeechStyleOption[] = [];
  private aivisSpeakersLoading = false;
  private aivisSpeakersError: string | null = null;
  private aivisAdjustments: AivisSpeechUserAdjustments = { ...DEFAULT_AIVISSPEECH_USER_ADJUSTMENTS };
  private aivisUserDictSyncedUrl: string | null = null;
  private aivisUserDictSyncing = false;
  private aivisUserDictStatusText: string | null = null;
  private aivisUserDictError: string | null = null;
  private aivisUserDictSyncPromise: Promise<AivisUserDictSyncResult | null> | null = null;
  private aivisPrefetchAbortController: AbortController | null = null;
  private lastTtsFallbackReason: string | null = null;
  private ttsSynthesizing = false;
  private ttsAudioCache = new TtsAudioCache(60, 32 * 1024 * 1024);
  private ttsCacheHits = 0;
  private ttsApiRequestCount = 0;
  private ttsSkippedRequests = 0;
  private externalTtsDebounceTimer: number | null = null;
  private pendingExternalTts: {
    text: string;
    priority: number;
    ev?: ChronicleEvent;
    token: number;
    engine: 'google_cloud' | 'gemini';
    apiKey: string;
    cacheKey: string;
  } | null = null;
  private inFlightTtsKey: string | null = null;
  private lastExternalTtsRequestAt = 0;
  private ttsAbortController: AbortController | null = null;
  private activeTtsSource: AudioBufferSourceNode | null = null;
  private activeTtsGain: GainNode | null = null;
  private activeTtsAudioEl: HTMLAudioElement | null = null;
  private activeTtsObjectUrl: string | null = null;
  private activeTtsVolumeScale = 1.0;
  public onNarrationStateChange?: (speaking: boolean) => void;
  public onNarrationEventStart?: (ev: ChronicleEvent) => void;
  public onSubtitleChange?: (state: NarrationSubtitleState | null) => void;
  public onTtsStatusChange?: () => void;

  constructor() {
    this.initSpeechVoices();
    this.bindMobileGestureUnlock();
    sharedChibiTtsClient.addStatusListener(() => {
      this.onTtsStatusChange?.();
    });
  }

  /**
   * iOS Safari & Android Chrome strictly require AudioContext creation/resume
   * and a silent buffer trigger synchronously inside a user gesture (touchstart,
   * touchend, pointerdown, click, or keydown). Listening in capture phase ensures
   * BGM, ambient SFX, and Web Speech TTS reliably unlock on the very first tap.
   */
  private bindMobileGestureUnlock(): void {
    if (typeof window === 'undefined') return;
    const onGesture = () => {
      this.ensureAudioUnlocked(true);
    };
    const events: Array<keyof WindowEventMap> = [
      'touchstart',
      'touchend',
      'pointerdown',
      'click',
      'keydown',
    ];
    for (const ev of events) {
      window.addEventListener(ev, onGesture, { capture: true, passive: true });
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
          if (this.wantPlayback && !this.muted) {
            this.ensureAudioUnlocked(false);
          }
          if ('speechSynthesis' in window) {
            try {
              if (window.speechSynthesis.paused) {
                window.speechSynthesis.resume();
              }
            } catch {
              // Ignore
            }
          }
        }
      });
    }
  }

  /**
   * Synchronously unlocks Web Speech API inside a user gesture (required on iOS Safari,
   * Android Chrome, and Desktop Chrome autoplay policies). If an earlier utterance was
   * blocked by autoplay and is currently displaying fallback subtitles, immediately
   * retries speaking it aloud.
   */
  private unlockSpeechSynthesis(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      this.refreshJaVoices();
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      if (!this.speechUnlocked) {
        this.speechUnlocked = true;
        if (!this.isSpeaking && !window.speechSynthesis.speaking && !window.speechSynthesis.pending) {
          const silentUtter = new SpeechSynthesisUtterance(' ');
          silentUtter.lang = 'ja-JP';
          silentUtter.volume = 0;
          silentUtter.rate = 10;
          window.speechSynthesis.speak(silentUtter);
        }
      }
      if (this.speechBlockedByAutoplay) {
        this.speechBlockedByAutoplay = false;
        if (
          this.narrationEnabled &&
          !this.muted &&
          this.isSpeaking &&
          this.fallbackTimer !== null &&
          this.lastSpokenText
        ) {
          const textToSpeak = this.lastSpokenText;
          const evToSpeak = this.currentNarratedEvent ?? undefined;
          this.speakNow(textToSpeak, 5, evToSpeak);
        }
      }
    } catch {
      // Ignore browser speech unlock errors
    }
  }

  private ensureContextGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        this.enableHtmlAudioFallback();
        return null;
      }
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 1;
      this.masterGain.connect(this.ctx.destination);

      // Sleep-friendly per-era procedural BGM chain: EraBgmEngine -> LowPassFilter -> Gain -> Master
      this.bgmFilter = this.ctx.createBiquadFilter();
      this.bgmFilter.type = 'lowpass';
      this.bgmFilter.frequency.value = this.nightMode ? 1450 : 2500;
      this.bgmFilter.Q.value = 0.55;

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.0001;

      this.bgmFilter.connect(this.bgmGain);
      this.bgmGain.connect(this.masterGain);

      this.eraBgm = new EraBgmEngine(
        this.ctx,
        this.bgmFilter,
        this.currentEraId,
        this.currentBgmStyle
      );
      this.eraBgm.setNightMode(this.nightMode);

      this.ctx.onstatechange = () => {
        if (this.ctx?.state === 'running' && this.wantPlayback && !this.muted) {
          this.startBgmAndAmbientIfReady();
        }
      };
    }
    return this.ctx;
  }

  private ensureAudioUnlocked(fromUserGesture: boolean): void {
    if (fromUserGesture) {
      this.unlockSpeechSynthesis();
    }
    const ctx = this.ensureContextGraph();
    if (!ctx) {
      if (fromUserGesture && this.usingHtmlFallback && this.bgmEl && this.wantPlayback && !this.muted) {
        if (this.bgmEl.paused) {
          this.bgmEl.play().catch(() => {});
        }
      }
      return;
    }

    if (fromUserGesture && !this.iosUnlocked) {
      try {
        // Play a 1-sample silent buffer synchronously to unlock iOS Safari Web Audio
        const silent = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = silent;
        src.connect(ctx.destination);
        src.start(0);
        this.iosUnlocked = true;
      } catch {
        // Ignore
      }
    }

    if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') {
      ctx
        .resume()
        .then(() => {
          if (this.wantPlayback && !this.muted) {
            this.startBgmAndAmbientIfReady();
          }
        })
        .catch(() => {});
    } else if (ctx.state === 'running' && this.wantPlayback && !this.muted) {
      this.startBgmAndAmbientIfReady();
    }
  }

  private enableHtmlAudioFallback(): void {
    if (this.usingHtmlFallback) return;
    this.usingHtmlFallback = true;
    try {
      this.bgmEl = new Audio('assets/audio/lofi_atlas.mp3');
      this.bgmEl.loop = true;
      this.bgmEl.preload = 'auto';
      this.bgmEl.setAttribute('playsinline', '');
      this.bgmEl.volume = Math.min(1, this.computeTargetBgmGain());
      if (this.wantPlayback && !this.muted) {
        this.bgmEl.play().catch(() => {});
      }
    } catch {
      // Ignore
    }
  }

  private startBgmAndAmbientIfReady(): void {
    if (this.muted || !this.wantPlayback) return;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;

    // 1. Start procedural per-era sleep-friendly BGM synthesizer
    if (this.eraBgm && this.bgmFilter && this.bgmGain) {
      this.eraBgm.start();
      this.applyBgmTargetParams(1.2);
    } else if (this.usingHtmlFallback && this.bgmEl && this.bgmEl.paused) {
      this.bgmEl.volume = Math.min(1, this.computeTargetBgmGain());
      this.bgmEl.play().catch(() => {});
    }

    // 2. Start continuous velvety rain/breeze ambient soundscape bed
    this.ensureRainBedRunning();
  }

  /**
   * Smoothly transitions the procedural BGM to the given world era and its assigned
   * sleep-friendly musical style. Safe to call before AudioContext unlock.
   */
  public setWorldEra(eraId: string, style: EraBgmStyle): void {
    this.currentEraId = eraId;
    this.currentBgmStyle = style;
    if (this.eraBgm) {
      this.eraBgm.setEra(eraId, style);
    }
  }

  public getCurrentBgmInfo(): { eraId: string; style: EraBgmStyle; styleLabel: string } {
    return {
      eraId: this.currentEraId,
      style: this.currentBgmStyle,
      styleLabel: ERA_BGM_STYLE_LABELS[this.currentBgmStyle],
    };
  }

  private ensureRainBedRunning(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.masterGain || this.rainSource) return;

    const rainBuf = this.createVelvetRainBuffer(6.0);
    if (!rainBuf) return;

    const src = ctx.createBufferSource();
    src.buffer = rainBuf;
    src.loop = true;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 180;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = this.nightMode ? 1050 : 1550;
    lp.Q.value = 0.5;

    const gain = ctx.createGain();
    gain.gain.value = 0.0001;

    src.connect(hp);
    hp.connect(lp);
    lp.connect(gain);
    gain.connect(this.masterGain);
    src.start(0);

    this.rainSource = src;
    this.rainFilter = lp;
    this.rainGain = gain;
    this.applyRainTargetParams(2.5);
  }

  /**
   * Generates a seamless looping soft-rain / cozy-room brown-pink noise buffer
   * with crossfaded ends so the loop boundary is completely inaudible.
   */
  private createVelvetRainBuffer(durationSec: number): AudioBuffer | null {
    if (!this.ctx) return null;
    const sr = this.ctx.sampleRate;
    const sampleCount = Math.max(1, Math.floor(sr * durationSec));
    const buf = this.ctx.createBuffer(2, sampleCount, sr);

    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let lastOut = 0;
      for (let i = 0; i < sampleCount; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.996 * b0 + white * 0.025;
        b1 = 0.982 * b1 + white * 0.028;
        b2 = 0.942 * b2 + white * 0.036;
        const pink = b0 + b1 + b2 + white * 0.015;
        // Gentle one-pole smoothing for silky rain texture
        lastOut = lastOut * 0.65 + pink * 0.35;
        data[i] = Math.max(-1, Math.min(1, lastOut * 1.4));
      }
      // Seamless loop crossfade over last 0.35s
      const fadeSamples = Math.min(Math.floor(sr * 0.35), Math.floor(sampleCount * 0.2));
      for (let i = 0; i < fadeSamples; i++) {
        const t = i / fadeSamples;
        const tailIdx = sampleCount - fadeSamples + i;
        data[tailIdx] = data[tailIdx] * (1 - t) + data[i] * t;
      }
    }
    return buf;
  }

  private computeTargetBgmGain(): number {
    if (this.muted) return 0;
    const preset = NARRATION_VOICE_PRESETS[this.narrationPresetId];
    const nightScale = this.nightMode ? 0.8 : 1.0;
    // Calibrated for soft, low-dynamic-range procedural synth voices
    const base = Math.min(1.0, this.bgmVolume * nightScale * 1.45);
    return this.isSpeaking ? Math.max(0.03, base * preset.bgmDuckRatio) : base;
  }

  private computeTargetRainGain(): number {
    if (this.muted || this.bgmVolume <= 0.005) return 0;
    // Gently scale ambient rain with BGM volume slider; slightly more cozy in Night Mode or during floods
    const volScale = Math.min(1.2, this.bgmVolume / 0.34);
    const base = this.nightMode ? 0.052 : 0.022;
    const surge = this.rainSurgeTimer > 0 ? 0.028 : 0;
    const duck = this.isSpeaking ? 0.68 : 1.0;
    return (base + surge) * volScale * duck;
  }

  private applyBgmTargetParams(timeConstant = 0.35): void {
    const targetGain = this.computeTargetBgmGain();
    if (this.ctx && this.bgmGain && this.bgmFilter) {
      const now = this.ctx.currentTime;
      this.bgmGain.gain.setTargetAtTime(Math.max(0.0001, targetGain), now, timeConstant);
      const targetCutoff = this.nightMode ? 1450 : 2500;
      this.bgmFilter.frequency.setTargetAtTime(targetCutoff, now, Math.max(0.4, timeConstant));
    }
    if (this.usingHtmlFallback && this.bgmEl) {
      try {
        this.bgmEl.volume = Math.min(1, targetGain);
      } catch {
        // iOS Safari treats HTMLAudioElement.volume as read-only; ignore
      }
    }
  }

  private applyRainTargetParams(timeConstant = 1.2): void {
    if (!this.ctx || !this.rainGain || !this.rainFilter) return;
    const now = this.ctx.currentTime;
    const target = this.computeTargetRainGain();
    this.rainGain.gain.setTargetAtTime(Math.max(0.0001, target), now, timeConstant);
    const cutoff = this.nightMode ? 1050 : this.rainSurgeTimer > 0 ? 1850 : 1500;
    this.rainFilter.frequency.setTargetAtTime(cutoff, now, timeConstant);
  }

  private getSfxScale(): number {
    // Soften SFX slightly in Night Mode so nothing jolts a sleepy listener
    return this.nightMode ? 0.62 : 1.0;
  }

  public setNightMode(enabled: boolean): void {
    this.nightMode = enabled;
    this.eraBgm?.setNightMode(enabled);
    this.applyBgmTargetParams(0.8);
    this.applyRainTargetParams(1.6);
    this.updateActiveExternalTtsVolume();
  }

  public isNightMode(): boolean {
    return this.nightMode;
  }

  /**
   * Called from the main animation loop to smoothly evolve ambient soundscapes
   * (soft rain surges and gentle distant thunder during major wars/crises).
   */
  public updateAmbientContext(dt: number, state: AmbientContextState): void {
    if (this.rainSurgeTimer > 0) {
      this.rainSurgeTimer = Math.max(0, this.rainSurgeTimer - dt);
      if (this.rainSurgeTimer === 0) {
        this.applyRainTargetParams(2.2);
      }
    }

    if (this.muted || !this.wantPlayback || !this.ctx || this.ctx.state !== 'running') return;

    const stormActive = state.activeWorldWar || state.activeCrisis || state.activeWar;
    if (stormActive) {
      this.thunderCooldown -= dt;
      if (this.thunderCooldown <= 0) {
        this.playDistantThunder(state.activeWorldWar || state.activeCrisis);
        // Calm spacing between distant rumbles (14s - 28s)
        this.thunderCooldown = (state.activeWorldWar ? 13 : 20) + Math.random() * 14;
      }
    } else {
      this.thunderCooldown = Math.max(this.thunderCooldown, 8);
    }
  }

  /** Very soft, distant, heavily low-passed rolling thunder for major wars */
  private playDistantThunder(intense: boolean): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running' || !this.masterGain) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const dur = intense ? 4.4 : 3.4;
    const buf = this.createSoftNoiseBuffer(dur);
    if (!buf) return;

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(this.nightMode ? 115 : 155, t);
    lp.frequency.exponentialRampToValueAtTime(58, t + dur);
    lp.Q.value = 0.9;

    const gain = ctx.createGain();
    const peak = (intense ? 0.048 : 0.032) * this.getSfxScale() * Math.min(1.2, this.bgmVolume / 0.34);
    gain.gain.setValueAtTime(0.0005, t);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, peak), t + 1.05);
    gain.gain.linearRampToValueAtTime(Math.max(0.0008, peak * 0.65), t + 1.9);
    gain.gain.exponentialRampToValueAtTime(0.0004, t + dur);

    src.connect(lp);
    lp.connect(gain);
    gain.connect(this.masterGain);
    src.start(t);
  }

  private refreshJaVoices(): SpeechSynthesisVoice[] {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return this.jaVoices;
    try {
      const voices = window.speechSynthesis.getVoices();
      const filtered = voices.filter((v) =>
        (v.lang || '').toLowerCase().replace('_', '-').startsWith('ja')
      );
      if (filtered.length > 0) {
        this.jaVoices = filtered;
      }
    } catch {
      // Ignore browser voice enumeration errors
    }
    return this.jaVoices;
  }

  private initSpeechVoices(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const onVoicesChanged = () => {
      this.refreshJaVoices();
    };
    this.refreshJaVoices();
    try {
      if (typeof window.speechSynthesis.addEventListener === 'function') {
        window.speechSynthesis.addEventListener('voiceschanged', onVoicesChanged);
      } else if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = onVoicesChanged;
      }
    } catch {
      // Ignore
    }
  }

  private classifyJaVoiceQuality(voice: SpeechSynthesisVoice): {
    tier: JaVoiceQualityTier;
    baseScore: number;
  } {
    const name = voice.name || '';
    if (LOW_ACCURACY_NOVELTY_VOICE_RE.test(name)) {
      return { tier: 'fallback', baseScore: -200 };
    }
    if (/online.*natural|natural.*online/i.test(name)) {
      return { tier: 'neural', baseScore: 125 };
    }
    if (/(kyoko|otoya|hattori|o-ren).*(premium|enhanced)|siri/i.test(name)) {
      return { tier: 'neural', baseScore: 120 };
    }
    if (/google\s*(日本語|japanese)|ja-jp-x-(jab|jac|jad|htm)-network/i.test(name)) {
      return { tier: 'neural', baseScore: 115 };
    }
    if (/microsoft\s*(nanami|keita|mayu|daichi|shiori|naoki|aoi)/i.test(name)) {
      return { tier: 'neural', baseScore: 110 };
    }
    if (NEURAL_JA_VOICE_RE.test(name)) {
      return { tier: 'neural', baseScore: 108 };
    }
    if (STANDARD_JA_VOICE_RE.test(name)) {
      return { tier: 'standard', baseScore: 92 };
    }
    if (LEGACY_SAPI_JA_VOICE_RE.test(name)) {
      return { tier: 'legacy', baseScore: 55 };
    }
    // Unknown remote/cloud Japanese voice is usually neural; unknown local voice is fallback
    if (!voice.localService) {
      return { tier: 'standard', baseScore: 80 };
    }
    return { tier: 'fallback', baseScore: 40 };
  }

  private resolveVoiceForPreset(preset: NarrationVoicePreset): {
    voice: SpeechSynthesisVoice | null;
    matchedPreferredVoice: boolean;
    voiceQualityTier: JaVoiceQualityTier;
  } {
    const voices = this.refreshJaVoices();
    if (voices.length === 0) {
      return { voice: null, matchedPreferredVoice: false, voiceQualityTier: 'fallback' };
    }

    // Filter out voices that previously errored or hung in this session
    const workingVoices =
      this.failedVoiceNames.size > 0
        ? voices.filter((v) => !this.failedVoiceNames.has(v.name || ''))
        : voices;
    if (workingVoices.length === 0) {
      return { voice: null, matchedPreferredVoice: false, voiceQualityTier: 'fallback' };
    }

    // Filter out novelty / Eloquence voices that severely misread Japanese unless no other JA voice exists.
    const nonNovelty = workingVoices.filter((v) => !LOW_ACCURACY_NOVELTY_VOICE_RE.test(v.name || ''));
    const pool = nonNovelty.length > 0 ? nonNovelty : workingVoices;

    // Prioritize preset character/gender match AND pitch-reliable local OS voices over remote
    // single-voice cloud engines (e.g. Chrome's "Google 日本語", which is female-only and
    // ignores/clamps utterance.pitch). Kanji reading accuracy is already normalized via
    // toJapaneseSpeechReading(), so local OS voices remain accurate while preserving distinct
    // male/female voices and audible pitch differentiation.
    const tierBonus: Record<JaVoiceQualityTier, number> = {
      neural: 18,
      standard: 12,
      legacy: 6,
      fallback: 0,
    };

    let bestVoice: SpeechSynthesisVoice = pool[0];
    let bestScore = -Infinity;
    let bestTier: JaVoiceQualityTier = 'fallback';
    let bestMatched = false;

    for (let idx = 0; idx < pool.length; idx++) {
      const v = pool[idx];
      const name = v.name || '';
      const { tier } = this.classifyJaVoiceQuality(v);
      let score = tierBonus[tier];
      let matchedPatternIndex = -1;
      let matched = false;

      // 1. Preset voice / gender pattern affinity (strongest factor so presets stay distinct)
      for (let p = 0; p < preset.voicePatterns.length; p++) {
        if (preset.voicePatterns[p].test(name)) {
          matchedPatternIndex = p;
          score += p === 0 ? 100 : p === 1 ? 70 : 40;
          matched =
            preset.genderPreference === 'male'
              ? MALE_JA_VOICE_RE.test(name)
              : preset.genderPreference === 'female'
                ? FEMALE_JA_VOICE_RE.test(name)
                : p === 0 && pool.length > 1;
          break;
        }
      }

      // 2. Local OS voices reliably obey SpeechSynthesisUtterance.pitch; remote cloud voices
      // like "Google 日本語" frequently ignore pitch and flatten all presets into one voice.
      if (v.localService) {
        score += 35;
      } else if (matchedPatternIndex === -1) {
        score -= 50;
      }

      // 3. Strongly avoid opposite-gender voices (including Chrome's female "Google 日本語"
      // for male presets) whenever a matching or pitch-shiftable local voice is available.
      const isFemaleVoice = FEMALE_JA_VOICE_RE.test(name) || GOOGLE_REMOTE_JA_VOICE_RE.test(name);
      const isMaleVoice = MALE_JA_VOICE_RE.test(name);
      if (preset.genderPreference === 'male' && isFemaleVoice && !isMaleVoice) {
        score -= 40;
      } else if (preset.genderPreference === 'female' && isMaleVoice && !isFemaleVoice) {
        score -= 40;
      }

      // 4. Deterministic tie-breaker so presets distribute across equal-scoring voices
      if (pool.length > 1 && idx === preset.voiceIndexBias % pool.length) {
        score += 2;
      }

      if (score > bestScore) {
        bestScore = score;
        bestVoice = v;
        bestTier = tier;
        bestMatched = matched;
      }
    }

    return {
      voice: bestVoice,
      matchedPreferredVoice: bestMatched,
      voiceQualityTier: bestTier,
    };
  }

  private resolveUtteranceParams(preset: NarrationVoicePreset): {
    voice: SpeechSynthesisVoice | null;
    lang: string;
    matchedPreferredVoice: boolean;
    voiceQualityTier: JaVoiceQualityTier;
    pitch: number;
    rate: number;
    volume: number;
  } {
    const { voice, matchedPreferredVoice, voiceQualityTier } = this.resolveVoiceForPreset(preset);
    const rawPitch = matchedPreferredVoice ? preset.pitch : preset.fallbackPitch;
    const pitch = Math.max(0.45, Math.min(1.6, Number(rawPitch.toFixed(2))));
    const rawRate = this.nightMode ? preset.rate * 0.95 : preset.rate;
    const rate = Math.max(0.75, Math.min(1.35, Number(rawRate.toFixed(2))));
    const rawVol = this.nightMode ? preset.volume * 0.85 : preset.volume;
    const volume = Math.max(0.25, Math.min(1.0, Number(rawVol.toFixed(2))));
    const lang = voice?.lang ? voice.lang.replace('_', '-') : 'ja-JP';
    return { voice, lang, matchedPreferredVoice, voiceQualityTier, pitch, rate, volume };
  }

  public getActiveNarrationVoiceInfo(): ActiveNarrationVoiceInfo {
    const preset = NARRATION_VOICE_PRESETS[this.narrationPresetId];
    const params = this.resolveUtteranceParams(preset);
    return {
      presetId: preset.id,
      label: preset.label,
      voiceName: params.voice?.name ?? null,
      voiceLang: params.lang,
      localService: params.voice ? Boolean(params.voice.localService) : null,
      voiceQualityTier: params.voiceQualityTier,
      matchedPreferredVoice: params.matchedPreferredVoice,
      pitch: params.pitch,
      rate: params.rate,
      volume: params.volume,
      availableJaVoicesCount: this.jaVoices.length,
    };
  }

  public unlockAndStart(): void {
    this.wantPlayback = true;
    this.ensureAudioUnlocked(true);
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isNarrationEnabled(): boolean {
    return this.narrationEnabled;
  }

  public getNarrationPreset(): NarrationVoicePresetId {
    return this.narrationPresetId;
  }

  public getLastSpokenText(): string {
    return this.lastSpokenText;
  }

  public getLastSpokenReading(): string {
    return this.lastSpokenReading;
  }

  public getTtsEngine(): TtsEngineId {
    return this.ttsEngine;
  }

  public setTtsEngine(engine: TtsEngineId): void {
    if (!isValidTtsEngine(engine)) return;
    if (this.ttsEngine !== engine) {
      this.ttsEngine = engine;
      this.lastTtsFallbackReason = null;
      this.ttsAudioCache.clear();
      this.clearExternalTtsDebounce();
      if (this.ttsAbortController) {
        try {
          this.ttsAbortController.abort();
        } catch {
          // Ignore
        }
        this.ttsAbortController = null;
      }
      this.inFlightTtsKey = null;
      if (engine === 'chibi_tts' && isChibiTtsSupported()) {
        sharedChibiTtsClient.warmup();
      }
      this.onTtsStatusChange?.();
    }
  }

  public getChibiVoice(): ChibiTtsVoiceId {
    return this.chibiVoice;
  }

  public setChibiVoice(voice: ChibiTtsVoiceId, previewIfEnabled = false): void {
    if (!isValidChibiVoice(voice)) return;
    if (this.chibiVoice !== voice) {
      this.chibiVoice = voice;
      this.lastTtsFallbackReason = null;
      this.onTtsStatusChange?.();
    }
    if (previewIfEnabled && this.ttsEngine === 'chibi_tts') {
      this.previewCurrentNarrationVoice();
    }
  }

  public getChibiTone(): ChibiTtsToneId {
    return this.chibiTone;
  }

  public setChibiTone(tone: ChibiTtsToneId, previewIfEnabled = false): void {
    if (!isValidChibiTone(tone)) return;
    if (this.chibiTone !== tone) {
      this.chibiTone = tone;
      this.lastTtsFallbackReason = null;
      this.onTtsStatusChange?.();
    }
    if (previewIfEnabled && this.ttsEngine === 'chibi_tts') {
      this.previewCurrentNarrationVoice();
    }
  }

  public getChibiStatus(): ChibiTtsStatus {
    return sharedChibiTtsClient.getStatus();
  }

  public warmupChibiTts(): boolean {
    return sharedChibiTtsClient.warmup();
  }

  public getGoogleCloudVoice(): GoogleCloudVoiceSelection {
    return this.googleCloudVoice;
  }

  public setGoogleCloudVoice(voice: GoogleCloudVoiceSelection, previewIfEnabled = false): void {
    if (!isValidGoogleCloudVoice(voice)) return;
    if (this.googleCloudVoice !== voice) {
      this.googleCloudVoice = voice;
      this.lastTtsFallbackReason = null;
      this.onTtsStatusChange?.();
    }
    if (previewIfEnabled && this.ttsEngine === 'google_cloud' && this.hasConfiguredApiKey('google_cloud')) {
      this.previewCurrentNarrationVoice();
    }
  }

  public getAivisSpeechBaseUrl(): string {
    return this.aivisBaseUrl;
  }

  public setAivisSpeechBaseUrl(url: string): void {
    const clean = normalizeAivisSpeechBaseUrl(url);
    if (this.aivisBaseUrl !== clean) {
      this.aivisBaseUrl = clean;
      this.aivisSpeakers = [];
      this.aivisSpeakersError = null;
      this.aivisUserDictSyncedUrl = null;
      this.aivisUserDictStatusText = null;
      this.aivisUserDictError = null;
      this.lastTtsFallbackReason = null;
      this.ttsAudioCache.clear();
      this.onTtsStatusChange?.();
    }
  }

  public getAivisSpeechSpeaker(): AivisSpeechSpeakerSelection {
    return this.aivisSpeakerSelection;
  }

  public setAivisSpeechSpeaker(speaker: AivisSpeechSpeakerSelection, previewIfEnabled = false): void {
    const clean = speaker && speaker.trim() ? speaker.trim() : 'auto';
    if (this.aivisSpeakerSelection !== clean) {
      this.aivisSpeakerSelection = clean;
      this.lastTtsFallbackReason = null;
      this.onTtsStatusChange?.();
      // 選択変更時に新話者のモデルを裏でウォームアップ
      const resolved = resolveAivisSpeechStyle(this.aivisSpeakers, this.aivisSpeakerSelection, this.narrationPresetId);
      if (resolved) {
        void initializeAivisSpeechSpeaker(this.aivisBaseUrl, resolved.styleId);
      }
    }
    if (previewIfEnabled && this.ttsEngine === 'aivisspeech') {
      this.previewCurrentNarrationVoice();
    }
  }

  public getAivisSpeechSpeakers(): AivisSpeechStyleOption[] {
    return this.aivisSpeakers.slice();
  }

  public isAivisSpeechSpeakersLoading(): boolean {
    return this.aivisSpeakersLoading;
  }

  public getAivisSpeechSpeakersError(): string | null {
    return this.aivisSpeakersError;
  }

  public getAivisSpeechAdjustments(): AivisSpeechUserAdjustments {
    return { ...this.aivisAdjustments };
  }

  public setAivisSpeechAdjustments(partial: Partial<AivisSpeechUserAdjustments>): void {
    const next = sanitizeAivisSpeechAdjustments({ ...this.aivisAdjustments, ...partial });
    if (serializeAivisSpeechAdjustments(this.aivisAdjustments) !== serializeAivisSpeechAdjustments(next)) {
      this.aivisAdjustments = next;
      this.lastTtsFallbackReason = null;
      this.onTtsStatusChange?.();
    }
  }

  public resetAivisSpeechAdjustments(): void {
    this.setAivisSpeechAdjustments(DEFAULT_AIVISSPEECH_USER_ADJUSTMENTS);
  }

  public isAivisSpeechUserDictSynced(): boolean {
    return this.aivisUserDictSyncedUrl === this.aivisBaseUrl;
  }

  public isAivisSpeechUserDictSyncing(): boolean {
    return this.aivisUserDictSyncing;
  }

  public getAivisSpeechUserDictStatus(): {
    synced: boolean;
    syncing: boolean;
    statusText: string | null;
    error: string | null;
  } {
    return {
      synced: this.isAivisSpeechUserDictSynced(),
      syncing: this.aivisUserDictSyncing,
      statusText: this.aivisUserDictStatusText,
      error: this.aivisUserDictError,
    };
  }

  /**
   * ローカルの AivisSpeech Engine へアプリ専用難読語ユーザー辞書を同期する。
   * 既にユーザーが登録した単語は一切上書きせず、未登録の単語のみを追加する。
   */
  public async syncAivisSpeechUserDict(force = false): Promise<AivisUserDictSyncResult | null> {
    const targetUrl = this.aivisBaseUrl;
    if (!force && this.aivisUserDictSyncedUrl === targetUrl) {
      return null;
    }
    if (this.aivisUserDictSyncPromise) {
      return this.aivisUserDictSyncPromise;
    }
    this.aivisUserDictSyncing = true;
    this.aivisUserDictError = null;
    this.onTtsStatusChange?.();

    const task = (async (): Promise<AivisUserDictSyncResult | null> => {
      try {
        const res = await syncAivisSpeechUserDict(targetUrl);
        if (this.aivisBaseUrl === targetUrl) {
          this.aivisUserDictSyncedUrl = targetUrl;
          this.aivisUserDictStatusText =
            res.addedCount > 0
              ? `登録済み（全${res.totalCount}語 / 新規追加${res.addedCount}語・既存維持${res.existingCount}語）`
              : `登録済み（全${res.totalCount}語・すべて登録済み）`;
          this.aivisUserDictError = null;
          if (res.addedCount > 0) {
            // 新規登録語を即時反映させるため古いキャッシュをクリア
            this.ttsAudioCache.clear();
          }
        }
        return res;
      } catch (err) {
        if (this.aivisBaseUrl === targetUrl) {
          this.aivisUserDictError = formatTtsNetworkOrUnknownError(err, '', 'aivisspeech');
        }
        return null;
      } finally {
        this.aivisUserDictSyncing = false;
        this.aivisUserDictSyncPromise = null;
        this.onTtsStatusChange?.();
      }
    })();

    this.aivisUserDictSyncPromise = task;
    return task;
  }

  /**
   * ローカルの AivisSpeech Engine から話者・スタイル一覧を取得し、
   * 選択中の話者モデルをバックグラウンドで事前初期化する。
   */
  public async refreshAivisSpeechSpeakers(): Promise<AivisSpeechStyleOption[]> {
    this.aivisSpeakersLoading = true;
    this.aivisSpeakersError = null;
    this.onTtsStatusChange?.();
    try {
      const speakers = await fetchAivisSpeechSpeakers(this.aivisBaseUrl);
      this.aivisSpeakers = speakers;
      this.aivisSpeakersError = speakers.length === 0 ? '利用可能な話者が見つかりませんでした' : null;
      this.lastTtsFallbackReason = null;
      const resolved = resolveAivisSpeechStyle(speakers, this.aivisSpeakerSelection, this.narrationPresetId);
      if (resolved) {
        void initializeAivisSpeechSpeaker(this.aivisBaseUrl, resolved.styleId);
      }
      if (speakers.length > 0 && this.aivisUserDictSyncedUrl !== this.aivisBaseUrl) {
        void this.syncAivisSpeechUserDict(false);
      }
      return speakers;
    } catch (err) {
      this.aivisSpeakers = [];
      this.aivisSpeakersError = formatTtsNetworkOrUnknownError(err, '', 'aivisspeech');
      return [];
    } finally {
      this.aivisSpeakersLoading = false;
      this.onTtsStatusChange?.();
    }
  }

  public isTtsSynthesizing(): boolean {
    return this.ttsSynthesizing;
  }

  public getTtsApiKey(engine: 'google_cloud' | 'gemini'): string {
    return engine === 'google_cloud' ? this.googleCloudApiKey : this.geminiApiKey;
  }

  public setTtsApiKey(engine: 'google_cloud' | 'gemini', apiKey: string): void {
    const clean = normalizeApiKey(apiKey);
    const prev = engine === 'google_cloud' ? this.googleCloudApiKey : this.geminiApiKey;
    if (engine === 'google_cloud') {
      this.googleCloudApiKey = clean;
    } else {
      this.geminiApiKey = clean;
    }
    if (prev !== clean) {
      this.ttsAudioCache.clear();
    }
    this.lastTtsFallbackReason = null;
    this.onTtsStatusChange?.();
  }

  public clearTtsAudioCache(): void {
    this.ttsAudioCache.clear();
  }

  public getTtsCacheStats(): {
    cacheSize: number;
    cacheHits: number;
    apiRequests: number;
    skippedRequests: number;
  } {
    return {
      cacheSize: this.ttsAudioCache.size,
      cacheHits: this.ttsCacheHits,
      apiRequests: this.ttsApiRequestCount,
      skippedRequests: this.ttsSkippedRequests,
    };
  }

  public hasConfiguredApiKey(engine: TtsEngineId = this.ttsEngine): boolean {
    if (engine === 'google_cloud') return this.googleCloudApiKey.trim().length > 0;
    if (engine === 'gemini') return this.geminiApiKey.trim().length > 0;
    if (engine === 'aivisspeech') return this.aivisBaseUrl.trim().length > 0;
    return true;
  }

  public getLastTtsFallbackReason(): string | null {
    return this.lastTtsFallbackReason;
  }

  public getTtsActiveVoiceSummary(): string {
    if (this.ttsEngine === 'chibi_tts') {
      return getExternalVoiceSummary(
        'chibi_tts',
        this.narrationPresetId,
        this.googleCloudVoice,
        null,
        this.chibiVoice
      );
    }
    if (this.ttsEngine === 'browser') {
      const info = this.getActiveNarrationVoiceInfo();
      return info.voiceName ? `ブラウザ標準 (${info.voiceName})` : 'ブラウザ標準 (日本語)';
    }
    if (this.ttsEngine === 'aivisspeech') {
      const resolved = resolveAivisSpeechStyle(
        this.aivisSpeakers,
        this.aivisSpeakerSelection,
        this.narrationPresetId
      );
      const label = resolved
        ? this.aivisSpeakerSelection === 'auto'
          ? `${resolved.label}・自動`
          : resolved.label
        : null;
      return getExternalVoiceSummary('aivisspeech', this.narrationPresetId, this.googleCloudVoice, label);
    }
    return getExternalVoiceSummary(this.ttsEngine, this.narrationPresetId, this.googleCloudVoice);
  }

  private getCurrentVoiceCacheVariant(engine: 'google_cloud' | 'gemini' | 'aivisspeech'): string {
    if (engine === 'google_cloud') return this.googleCloudVoice;
    if (engine === 'aivisspeech') {
      const resolved = resolveAivisSpeechStyle(
        this.aivisSpeakers,
        this.aivisSpeakerSelection,
        this.narrationPresetId
      );
      return `${this.aivisBaseUrl}#${resolved ? resolved.styleId : this.aivisSpeakerSelection}`;
    }
    return 'preset';
  }

  private canUseAnySpeechEngine(): boolean {
    if (typeof window === 'undefined') return false;
    if ('speechSynthesis' in window) return true;
    return this.ttsEngine !== 'browser' && this.hasConfiguredApiKey();
  }

  private computeExternalTtsVolume(volumeScale = 1.0): number {
    if (this.muted) return 0;
    const preset = NARRATION_VOICE_PRESETS[this.narrationPresetId];
    const nightScale = this.nightMode ? 0.85 : 1.0;
    return Math.max(0.15, Math.min(1.0, preset.volume * volumeScale * nightScale));
  }

  private updateActiveExternalTtsVolume(): void {
    const vol = this.computeExternalTtsVolume(this.activeTtsVolumeScale);
    if (this.ctx && this.activeTtsGain) {
      try {
        this.activeTtsGain.gain.setTargetAtTime(Math.max(0.0001, vol), this.ctx.currentTime, 0.08);
      } catch {
        // Ignore
      }
    }
    if (this.activeTtsAudioEl) {
      try {
        this.activeTtsAudioEl.volume = Math.max(0, Math.min(1, vol));
      } catch {
        // iOS Safari treats HTMLAudioElement.volume as read-only
      }
    }
  }

  private clearExternalTtsDebounce(): void {
    if (this.externalTtsDebounceTimer !== null) {
      window.clearTimeout(this.externalTtsDebounceTimer);
      this.externalTtsDebounceTimer = null;
    }
    this.pendingExternalTts = null;
  }

  private stopActiveExternalAudio(): void {
    this.clearExternalTtsDebounce();
    this.inFlightTtsKey = null;
    this.ttsSynthesizing = false;
    if (this.ttsAbortController) {
      try {
        this.ttsAbortController.abort();
      } catch {
        // Ignore
      }
      this.ttsAbortController = null;
    }
    if (this.aivisPrefetchAbortController) {
      try {
        this.aivisPrefetchAbortController.abort();
      } catch {
        // Ignore
      }
      this.aivisPrefetchAbortController = null;
    }
    if (this.activeTtsSource) {
      const src = this.activeTtsSource;
      this.activeTtsSource = null;
      src.onended = null;
      try {
        src.stop();
      } catch {
        // Ignore if already stopped
      }
      try {
        src.disconnect();
      } catch {
        // Ignore
      }
    }
    if (this.activeTtsGain) {
      try {
        this.activeTtsGain.disconnect();
      } catch {
        // Ignore
      }
      this.activeTtsGain = null;
    }
    if (this.activeTtsAudioEl) {
      const el = this.activeTtsAudioEl;
      this.activeTtsAudioEl = null;
      el.onended = null;
      el.onerror = null;
      el.onloadedmetadata = null;
      try {
        el.pause();
        el.removeAttribute('src');
        el.load();
      } catch {
        // Ignore
      }
    }
    if (this.activeTtsObjectUrl) {
      try {
        URL.revokeObjectURL(this.activeTtsObjectUrl);
      } catch {
        // Ignore
      }
      this.activeTtsObjectUrl = null;
    }
  }

  public previewCurrentNarrationVoice(): void {
    if (this.muted) {
      this.lastTtsFallbackReason = 'ミュート中のためテスト朗読できません（🔇を解除してください）';
      this.onTtsStatusChange?.();
      return;
    }
    if (!this.canUseAnySpeechEngine()) return;
    this.ensureAudioUnlocked(true);
    const preset = NARRATION_VOICE_PRESETS[this.narrationPresetId];
    if (!this.narrationEnabled) {
      this.narrationEnabled = true;
    }
    this.triggerVoicePreview(preset, true);
  }

  private triggerVoicePreview(preset: NarrationVoicePreset, immediate = false): void {
    const isExternalConfigured = this.ttsEngine !== 'browser' && this.hasConfiguredApiKey(this.ttsEngine);
    // ローカルの AivisSpeech / 内蔵 chibi-tts は無料・低遅延のためクラウド用の人工デバウンスを挟まず即時再生する
    if (this.ttsEngine === 'aivisspeech' || this.ttsEngine === 'chibi_tts') {
      this.speakNow(preset.previewText, 5, undefined, true);
      return;
    }
    const previewCacheKey =
      isExternalConfigured && (this.ttsEngine === 'google_cloud' || this.ttsEngine === 'gemini')
        ? TtsAudioCache.buildKey(
            this.ttsEngine,
            this.narrationPresetId,
            this.nightMode,
            preset.previewText,
            this.getCurrentVoiceCacheVariant(this.ttsEngine)
          )
        : null;
    const isPreviewCached = previewCacheKey !== null && this.ttsAudioCache.has(previewCacheKey);

    // Prevent rapid repeated preview taps from firing duplicate in-flight API requests
    if (previewCacheKey && this.inFlightTtsKey === previewCacheKey) {
      this.ttsSkippedRequests++;
      this.onTtsStatusChange?.();
      return;
    }

    let browserBusy = this.isSpeaking;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        browserBusy = browserBusy || Boolean(window.speechSynthesis.speaking || window.speechSynthesis.pending);
      } catch {
        // Ignore
      }
    }

    // Explicit test-narration button clicks should start external synthesis immediately
    // without artificial debounce delay so audio playback stays close to the user gesture.
    if (immediate && isExternalConfigured) {
      this.speakNow(preset.previewText, 5, undefined, true);
      return;
    }

    if (browserBusy || (isExternalConfigured && !isPreviewCached)) {
      // Cancel current old-voice utterance cleanly while preserving queued events,
      // then speak the new-voice preview after a debounce delay to avoid Chromium's
      // cancel()+speak() drop bug and prevent wasted external API calls on rapid toggling.
      if (this.previewTimer !== null && isExternalConfigured && !isPreviewCached) {
        this.ttsSkippedRequests++;
      }
      this.speechToken++;
      this.clearSpeechTimers();
      this.stopActiveExternalAudio();
      this.clearSubtitleState(true);
      this.activeUtterance = null;
      this.isSpeaking = false;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }
      const previewToken = this.speechToken;
      const delayMs = isExternalConfigured && !isPreviewCached ? 380 : 65;
      this.previewTimer = window.setTimeout(() => {
        this.previewTimer = null;
        if (previewToken !== this.speechToken) return;
        if (!this.narrationEnabled || this.muted) return;
        this.speakNow(preset.previewText, 5);
      }, delayMs);
    } else {
      // Speak synchronously inside the user gesture so iOS Safari unlocks speechSynthesis.
      this.speakNow(preset.previewText, 5);
    }
  }

  public setNarrationPreset(presetId: NarrationVoicePresetId, previewIfEnabled = false): void {
    if (!isValidNarrationPreset(presetId)) return;
    this.narrationPresetId = presetId;
    this.onTtsStatusChange?.();

    if (this.isSpeaking) {
      this.duckBgmVolume();
      this.updateActiveExternalTtsVolume();
    }

    if (!previewIfEnabled || !this.narrationEnabled || this.muted) return;
    if (!this.canUseAnySpeechEngine()) return;

    const preset = NARRATION_VOICE_PRESETS[presetId];
    this.triggerVoicePreview(preset);
  }

  public getBgmVolume(): number {
    return this.bgmVolume;
  }

  public setBgmVolume(vol: number): void {
    this.bgmVolume = Math.max(0, Math.min(1, vol));
    this.applyBgmTargetParams(0.12);
    this.applyRainTargetParams(0.25);
  }

  public setMuted(muted: boolean, fromUserGesture = false): boolean {
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.08);
    }
    if (this.usingHtmlFallback && this.bgmEl) {
      if (this.muted) {
        this.bgmEl.pause();
      } else if (this.wantPlayback) {
        this.bgmEl.play().catch(() => {});
      }
    }
    if (this.muted) {
      this.eraBgm?.stop();
      this.stopNarration();
    } else if (this.wantPlayback) {
      this.ensureAudioUnlocked(fromUserGesture);
      this.eraBgm?.start();
      this.applyBgmTargetParams(0.35);
      this.applyRainTargetParams(0.6);
    }
    return this.muted;
  }

  public toggleMute(): boolean {
    return this.setMuted(!this.muted, true);
  }

  public toggleNarration(): boolean {
    return this.setNarrationEnabled(!this.narrationEnabled);
  }

  public setNarrationEnabled(enabled: boolean): boolean {
    this.narrationEnabled = enabled;
    if (!this.narrationEnabled) {
      this.stopNarration();
    } else {
      this.unlockSpeechSynthesis();
    }
    return this.narrationEnabled;
  }

  public setFullNarrationMode(enabled: boolean): void {
    this.fullNarrationMode = enabled;
    if (!enabled) {
      if (this.narrationQueue.length > 1) {
        this.narrationQueue.sort((a, b) => b.priority - a.priority);
        this.narrationQueue = [this.narrationQueue[0]];
      }
      if (!this.autoFocusMode && this.fallbackTimer !== null) {
        this.clearSpeechTimers();
        this.isSpeaking = false;
        this.currentNarratedEvent = null;
        this.clearSubtitleState(true);
        this.restoreBgmVolume();
        this.onNarrationStateChange?.(false);
      }
    }
  }

  public setAutoFocusMode(enabled: boolean): void {
    this.autoFocusMode = enabled;
    if (!enabled && !this.fullNarrationMode && this.fallbackTimer !== null) {
      this.clearSpeechTimers();
      this.isSpeaking = false;
      this.currentNarratedEvent = null;
      this.clearSubtitleState(true);
      this.restoreBgmVolume();
      this.onNarrationStateChange?.(false);
    }
  }

  public isAutoFocusMode(): boolean {
    return this.autoFocusMode;
  }

  public getCurrentNarratedEvent(): ChronicleEvent | null {
    return this.currentNarratedEvent;
  }

  public isCurrentlySpeaking(): boolean {
    return this.isSpeaking || this.narrationQueue.length > 0;
  }

  public getSubtitleState(): NarrationSubtitleState | null {
    return this.subtitleState ? { ...this.subtitleState } : null;
  }

  private getSubtitleMaxChars(): number {
    if (typeof window === 'undefined') return 32;
    const w = window.innerWidth || 1024;
    const h = window.innerHeight || 768;
    if (w < 760 || w <= h) {
      if (w <= 420) return 28;
      if (w <= 640) return 32;
      return 38;
    }

    // Wide landscape (PC / tablet): adapt chunk length to actual caption width & font size
    const bodyClass = typeof document !== 'undefined' ? document.body.classList : null;
    const currentSize: FontSizeSetting = bodyClass?.contains('font-size-max')
      ? 'max'
      : bodyClass?.contains('font-size-xxxlarge')
        ? 'xxxlarge'
        : bodyClass?.contains('font-size-xxlarge')
          ? 'xxlarge'
          : bodyClass?.contains('font-size-xlarge')
            ? 'xlarge'
            : bodyClass?.contains('font-size-large')
              ? 'large'
              : 'normal';
    const fontPx = computeWideSubtitleFontPx(currentSize, w);

    let boxWidth = Math.min(960, Math.max(480, w * 0.62));
    if (typeof document !== 'undefined') {
      const hudRoot = document.getElementById('hud-root');
      const cssW = hudRoot ? parseFloat(hudRoot.style.getPropertyValue('--subtitle-width')) : NaN;
      if (Number.isFinite(cssW) && cssW >= 240) {
        boxWidth = cssW;
      }
    }

    const innerWidth = Math.max(220, boxWidth - 48);
    const charsPerLine = Math.max(8, Math.floor(innerWidth / (fontPx * 1.05)));
    const targetLines = h <= 480 ? 2 : 2.6;
    return Math.max(18, Math.min(96, Math.round(charsPerLine * targetLines)));
  }

  private estimateChunkWeight(chunkText: string): number {
    const majorStops = (chunkText.match(/[。！？!?]/g) ?? []).length;
    const minorStops = (chunkText.match(/[、，,…：；]/g) ?? []).length;
    return Math.max(4, chunkText.length + majorStops * 2.2 + minorStops * 1.1);
  }

  private estimateChunkDurationMs(chunkText: string, rate: number): number {
    const majorStops = (chunkText.match(/[。！？!?]/g) ?? []).length;
    const minorStops = (chunkText.match(/[、，,…：；]/g) ?? []).length;
    const effRate = Math.max(0.55, Math.min(1.4, rate));
    const rawMs = (chunkText.length * 165 + majorStops * 260 + minorStops * 120) / effRate;
    return Math.max(850, Math.min(6800, Math.round(rawMs)));
  }

  private clearSubtitleTimer(): void {
    if (this.subtitleTimer !== null) {
      window.clearTimeout(this.subtitleTimer);
      this.subtitleTimer = null;
    }
  }

  private emitSubtitleChunk(index: number): void {
    if (!this.narrationEnabled || this.muted || this.subtitleChunks.length === 0) {
      this.clearSubtitleState(true);
      return;
    }
    const clamped = Math.max(0, Math.min(this.subtitleChunks.length - 1, index));
    this.subtitleChunkIndex = clamped;
    const chunk = this.subtitleChunks[clamped];
    this.subtitleState = {
      visible: true,
      text: chunk.text,
      chunkIndex: clamped,
      chunkCount: this.subtitleChunks.length,
      fullText: this.subtitleFullText,
    };
    this.onSubtitleChange?.({ ...this.subtitleState });
  }

  private clearSubtitleState(notify: boolean): void {
    this.clearSubtitleTimer();
    this.subtitleChunks = [];
    this.subtitleChunkIndex = 0;
    this.subtitleFullText = '';
    const wasVisible = Boolean(this.subtitleState?.visible);
    this.subtitleState = null;
    if (notify && wasVisible) {
      this.onSubtitleChange?.(null);
    }
  }

  private scheduleNextSubtitleChunk(
    token: number,
    rate: number,
    fixedChunkDurationsMs?: number[]
  ): void {
    this.clearSubtitleTimer();
    if (token !== this.speechToken || !this.narrationEnabled || this.muted) return;
    const nextIndex = this.subtitleChunkIndex + 1;
    if (nextIndex >= this.subtitleChunks.length) return;

    const currentChunk = this.subtitleChunks[this.subtitleChunkIndex];
    const delayMs =
      fixedChunkDurationsMs && fixedChunkDurationsMs[this.subtitleChunkIndex]
        ? fixedChunkDurationsMs[this.subtitleChunkIndex]
        : this.estimateChunkDurationMs(currentChunk.text, rate);

    this.subtitleTimer = window.setTimeout(() => {
      this.subtitleTimer = null;
      if (token !== this.speechToken || !this.narrationEnabled || this.muted) return;
      if (nextIndex >= this.subtitleChunks.length) return;
      this.emitSubtitleChunk(nextIndex);
      this.scheduleNextSubtitleChunk(token, rate, fixedChunkDurationsMs);
    }, delayMs);
  }

  private startSubtitleSequence(
    token: number,
    text: string,
    rate: number,
    fixedTotalDurationMs?: number,
    fullEventText?: string
  ): void {
    this.clearSubtitleTimer();
    if (!this.narrationEnabled || this.muted) {
      this.clearSubtitleState(true);
      return;
    }
    const chunks = splitNarrationIntoChunks(text, this.getSubtitleMaxChars());
    if (chunks.length === 0) {
      this.clearSubtitleState(true);
      return;
    }
    this.subtitleChunks = chunks;
    this.subtitleFullText = fullEventText ?? text;
    this.subtitleChunkIndex = 0;
    this.emitSubtitleChunk(0);

    if (chunks.length <= 1) return;

    let fixedDurations: number[] | undefined;
    if (fixedTotalDurationMs && fixedTotalDurationMs > 0) {
      const weights = chunks.map((c) => this.estimateChunkWeight(c.text));
      const totalWeight = weights.reduce((a, b) => a + b, 0) || 1;
      // Leave a small tail margin so the final chunk stays visible until speech completes
      const usableMs = Math.max(450 * chunks.length, fixedTotalDurationMs * 0.94);
      fixedDurations = weights.map((w) => Math.max(420, Math.round((w / totalWeight) * usableMs)));
    }
    this.scheduleNextSubtitleChunk(token, rate, fixedDurations);
  }

  private handleSubtitleBoundary(token: number, charIndex: number, rate: number): void {
    if (token !== this.speechToken || !this.narrationEnabled || this.muted) return;
    if (this.subtitleChunks.length <= 1) return;

    let matchedIndex = this.subtitleChunkIndex;
    for (let i = 0; i < this.subtitleChunks.length; i++) {
      const c = this.subtitleChunks[i];
      if (charIndex >= c.start && charIndex < c.end) {
        matchedIndex = i;
        break;
      }
      if (charIndex >= c.start) {
        matchedIndex = i;
      }
    }

    if (matchedIndex !== this.subtitleChunkIndex) {
      this.emitSubtitleChunk(matchedIndex);
    }
    // Re-anchor fallback timer from this boundary in case onboundary stops firing mid-utterance
    this.scheduleNextSubtitleChunk(token, rate);
  }

  private clearSpeechTimers(): void {
    if (this.startWatchdogTimer !== null) {
      window.clearTimeout(this.startWatchdogTimer);
      this.startWatchdogTimer = null;
    }
    if (this.maxDurationTimer !== null) {
      window.clearTimeout(this.maxDurationTimer);
      this.maxDurationTimer = null;
    }
    if (this.segmentContinueTimer !== null) {
      window.clearTimeout(this.segmentContinueTimer);
      this.segmentContinueTimer = null;
    }
    if (this.fallbackTimer !== null) {
      window.clearTimeout(this.fallbackTimer);
      this.fallbackTimer = null;
    }
    if (this.previewTimer !== null) {
      window.clearTimeout(this.previewTimer);
      this.previewTimer = null;
    }
    this.clearExternalTtsDebounce();
    this.clearSubtitleTimer();
  }

  public stopNarration(): void {
    this.speechToken++;
    this.clearSpeechTimers();
    this.stopActiveExternalAudio();
    this.clearSubtitleState(true);
    this.activeUtterance = null;
    this.narrationQueue = [];
    this.currentNarratedEvent = null;
    const wasSpeaking = this.isSpeaking;
    this.isSpeaking = false;
    this.restoreBgmVolume();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    if (wasSpeaking) {
      this.onNarrationStateChange?.(false);
    }
  }

  public pruneNarrationQueue(predicate: (ev: ChronicleEvent) => boolean): void {
    this.narrationQueue = this.narrationQueue.filter((item) => !item.event || predicate(item.event));

    if (this.currentNarratedEvent && !predicate(this.currentNarratedEvent)) {
      this.speechToken++;
      this.clearSpeechTimers();
      this.stopActiveExternalAudio();
      this.clearSubtitleState(true);
      this.activeUtterance = null;
      this.currentNarratedEvent = null;
      this.isSpeaking = false;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }
      this.advanceQueueOrRestore();
    }
  }

  private formatEventForPreset(ev: ChronicleEvent): string {
    const cleanTitle = stripStatDeltaParentheticals(
      stripDecorativeSymbolsAndBrokenSurrogates(ev.title, ' ')
        .replace(/\s+/g, ' ')
        .trim()
    );
    const cleanDesc = stripStatDeltaParentheticals(
      stripDecorativeSymbolsAndBrokenSurrogates(ev.description, ' ')
        .replace(/\r?\n+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
    );
    // タイトル末尾がすでに「！」「？」「。」等で終わっている場合は余計な「。」を付けない
    const hasEndPunct = /[。！？!?]$/.test(cleanTitle);
    const titleEnd = hasEndPunct ? cleanTitle : `${cleanTitle}。`;
    const whisperEnd = hasEndPunct ? `${cleanTitle}……` : `${cleanTitle}……。`;

    switch (this.narrationPresetId) {
      case 'calm_female':
        return `紀元${ev.year}年、${titleEnd}${cleanDesc}`;
      case 'sleep_whisper':
        return `紀元${ev.year}年……、${whisperEnd}${cleanDesc}`;
      case 'historian':
        return `史料によれば、紀元${ev.year}年。${titleEnd}${cleanDesc}`;
      case 'midnight_dj':
        return `続いて、紀元${ev.year}年。${titleEnd}${cleanDesc}`;
      case 'deep_male':
      default:
        return `紀元${ev.year}年。${titleEnd}${cleanDesc}`;
    }
  }

  private isDuplicateNarration(text: string, ev?: ChronicleEvent): boolean {
    if (this.isSpeaking) {
      if (ev && this.currentNarratedEvent?.id === ev.id) return true;
      if (this.lastSpokenText === text) return true;
    }
    if (this.pendingExternalTts) {
      if (ev && this.pendingExternalTts.ev?.id === ev.id) return true;
      if (this.pendingExternalTts.text === text) return true;
    }
    const tail = this.narrationQueue[this.narrationQueue.length - 1];
    if (tail) {
      if (ev && tail.event?.id === ev.id) return true;
      if (tail.text === text) return true;
    }
    return false;
  }

  public narrateEvent(ev: ChronicleEvent, currentSpeed: number, isFullNarration = false): void {
    const fullMode = isFullNarration || this.fullNarrationMode;
    const text = this.formatEventForPreset(ev);
    const priority = ev.category === 'global_crisis' ? 4 : ev.importance;
    const isExternalConfigured = this.ttsEngine !== 'browser' && this.hasConfiguredApiKey(this.ttsEngine);

    if (this.isDuplicateNarration(text, ev)) {
      if (isExternalConfigured) {
        this.ttsSkippedRequests++;
        this.onTtsStatusChange?.();
      }
      return;
    }

    if (fullMode) {
      const canUseSpeech = this.narrationEnabled && !this.muted && this.canUseAnySpeechEngine();

      if (!this.isSpeaking) {
        if (canUseSpeech) {
          this.speakNow(text, priority, ev);
        } else {
          this.speakFallbackTimer(text, ev);
        }
      } else if (this.narrationQueue.length < 16) {
        this.narrationQueue.push({ text, priority, event: ev });
      }
      return;
    }

    if (!this.narrationEnabled || this.muted) return;
    if (currentSpeed >= 5) return;

    if (currentSpeed > 1 && ev.importance < 2 && ev.category !== 'global_crisis') return;

    const canUseSpeech = this.canUseAnySpeechEngine();
    if (!canUseSpeech) {
      if (this.autoFocusMode) {
        if (!this.isSpeaking) {
          this.speakFallbackTimer(text, ev);
        } else if (this.narrationQueue.length === 0 || priority >= this.narrationQueue[0].priority) {
          this.narrationQueue = [{ text, priority, event: ev }];
        }
      }
      return;
    }

    // Coalesce rapid bursts before the external TTS API fetch is actually sent:
    // if an external request is still in its short pre-fetch debounce window, replace it
    // directly with the newer higher/equal-priority event so the superseded line never fires an API call.
    if (
      isExternalConfigured &&
      this.pendingExternalTts &&
      this.externalTtsDebounceTimer !== null &&
      priority >= this.pendingExternalTts.priority
    ) {
      const pending = this.pendingExternalTts;
      pending.text = text;
      pending.priority = priority;
      pending.ev = ev;
      pending.cacheKey = TtsAudioCache.buildKey(
        pending.engine,
        this.narrationPresetId,
        this.nightMode,
        text,
        this.getCurrentVoiceCacheVariant(pending.engine)
      );
      this.lastSpokenText = text;
      this.lastSpokenReading = text;
      this.currentNarratedEvent = ev;
      this.ttsSkippedRequests++;
      this.onNarrationEventStart?.(ev);
      this.onTtsStatusChange?.();
      return;
    }

    if (!this.isSpeaking) {
      this.speakNow(text, priority, ev);
    } else if (this.narrationQueue.length === 0 || priority >= this.narrationQueue[0].priority) {
      if (isExternalConfigured && this.narrationQueue.length > 0) {
        this.ttsSkippedRequests++;
        this.onTtsStatusChange?.();
      }
      this.narrationQueue = [{ text, priority, event: ev }];
    } else if (isExternalConfigured) {
      this.ttsSkippedRequests++;
      this.onTtsStatusChange?.();
    }
  }

  private advanceQueueOrRestore(): void {
    if (this.narrationQueue.length > 0) {
      const next = this.narrationQueue.shift()!;
      const canUseSpeech = this.narrationEnabled && !this.muted && this.canUseAnySpeechEngine();
      if (canUseSpeech) {
        this.speakNow(next.text, next.priority, next.event);
        return;
      }
      if (this.fullNarrationMode || this.autoFocusMode) {
        this.speakFallbackTimer(next.text, next.event);
        return;
      }
      this.narrationQueue = [];
    }
    this.currentNarratedEvent = null;
    this.clearSubtitleState(true);
    this.restoreBgmVolume();
    // Re-ensure AudioContext stays running after iOS speechSynthesis finishes
    if (this.wantPlayback && !this.muted && this.ctx && this.ctx.state !== 'running') {
      this.ctx.resume().catch(() => {});
    }
    this.onNarrationStateChange?.(false);
  }

  private speakFallbackTimer(text: string, ev?: ChronicleEvent): void {
    this.clearSpeechTimers();
    this.stopActiveExternalAudio();
    const token = ++this.speechToken;
    const reading = toJapaneseSpeechReading(text);
    this.lastSpokenText = text;
    this.lastSpokenReading = reading.spokenText;
    this.currentNarratedEvent = ev ?? null;
    this.isSpeaking = true;
    const preset = NARRATION_VOICE_PRESETS[this.narrationPresetId];
    const delayMs = Math.max(1600, Math.min(6800, 1000 + text.length * 32));
    if (this.narrationEnabled && !this.muted) {
      this.startSubtitleSequence(token, text, preset.rate, delayMs);
    } else {
      this.clearSubtitleState(true);
    }
    this.onNarrationStateChange?.(true);
    if (ev) {
      this.onNarrationEventStart?.(ev);
    }

    this.fallbackTimer = window.setTimeout(() => {
      if (token !== this.speechToken) return;
      this.fallbackTimer = null;
      this.isSpeaking = false;
      this.advanceQueueOrRestore();
    }, delayMs);
  }

  private speakNow(text: string, priority: number, ev?: ChronicleEvent, immediate = false): void {
    this.clearSpeechTimers();
    this.stopActiveExternalAudio();
    const token = ++this.speechToken;

    if (this.ttsEngine === 'chibi_tts') {
      void this.speakWithChibiTtsPipeline(text, priority, ev, token);
      return;
    }

    if (this.ttsEngine === 'aivisspeech') {
      void this.speakWithAivisSpeechPipeline(text, priority, ev, token);
      return;
    }

    if (this.ttsEngine !== 'browser') {
      const apiKey = this.getTtsApiKey(this.ttsEngine).trim();
      if (!apiKey) {
        this.lastTtsFallbackReason = 'APIキー未設定のためブラウザ標準TTSを使用中';
        this.onTtsStatusChange?.();
        this.speakWithBrowserTts(text, priority, ev, token, false);
        return;
      }
      void this.speakWithExternalTts(text, priority, ev, token, this.ttsEngine, apiKey, immediate);
      return;
    }

    if (this.lastTtsFallbackReason !== null) {
      this.lastTtsFallbackReason = null;
      this.onTtsStatusChange?.();
    }
    this.speakWithBrowserTts(text, priority, ev, token, false);
  }

  /**
   * 内蔵 chibi-tts (WASM SIMD / Web Worker) 向けの文単位分割＆先読みパイプライン再生。
   * - 全TTS共通の誤読防止マスター辞書（normalizeJapaneseForTts mode: 'neural'）を適用してから合成する。
   * - 初回モデルロード中に発話要求が来た場合はロード完了を待って chibi-tts で再生し、
   *   非対応環境・タイムアウト・エラー時のみブラウザ標準 TTS へ自動フォールバックする。
   */
  private async speakWithChibiTtsPipeline(
    text: string,
    priority: number,
    ev: ChronicleEvent | undefined,
    token: number
  ): Promise<void> {
    const preset = NARRATION_VOICE_PRESETS[this.narrationPresetId];
    const voice = this.chibiVoice;
    const tone = this.chibiTone;

    this.lastSpokenText = text;
    this.lastSpokenReading = toJapaneseSpeechReading(text, { mode: 'neural' }).spokenText || text;
    this.currentNarratedEvent = ev ?? null;
    this.isSpeaking = true;
    this.duckBgmVolume();
    this.clearSubtitleState(true);
    this.onNarrationStateChange?.(true);
    if (ev) {
      this.onNarrationEventStart?.(ev);
    }

    const ac = new AbortController();
    const prefetchAc = new AbortController();
    this.ttsAbortController = ac;
    this.aivisPrefetchAbortController = prefetchAc;

    const fallbackToBrowser = (err: unknown, remainingText: string) => {
      if (this.ttsAbortController === ac) this.ttsAbortController = null;
      if (this.aivisPrefetchAbortController === prefetchAc) this.aivisPrefetchAbortController = null;
      try {
        prefetchAc.abort();
      } catch {
        // 無視
      }
      this.ttsSynthesizing = false;
      if (token !== this.speechToken || !this.narrationEnabled || this.muted) {
        this.onTtsStatusChange?.();
        return;
      }
      const detail = err instanceof Error ? err.message : String(err || '合成エラー');
      this.lastTtsFallbackReason = `chibi-tts (${detail}) のためブラウザ標準TTSへフォールバック`;
      this.onTtsStatusChange?.();
      this.speakWithBrowserTts(remainingText || text, priority, ev, token, true);
    };

    if (!isChibiTtsSupported()) {
      fallbackToBrowser(
        new Error('非対応環境（WebAssembly SIMD または https / localhost が必要）'),
        text
      );
      return;
    }

    const chibiParams = resolveChibiTtsParams(this.narrationPresetId, tone, this.nightMode);
    const voiceVariant = `${voice}#${tone}#s${chibiParams.speed.toFixed(2)}`;
    const segments = splitAivisSpeechSegments(text);
    if (segments.length === 0) {
      this.ttsSynthesizing = false;
      this.clearSubtitleState(true);
      this.isSpeaking = false;
      this.advanceQueueOrRestore();
      return;
    }

    type SegmentFetchOutcome =
      | { ok: true; audio: SynthesizedAudioResult }
      | { ok: false; error: unknown };

    const fetchSegment = async (
      segText: string,
      signal: AbortSignal,
      isPrefetch: boolean
    ): Promise<SegmentFetchOutcome> => {
      const cacheKey = TtsAudioCache.buildKey(
        'chibi_tts',
        this.narrationPresetId,
        this.nightMode,
        segText,
        voiceVariant
      );
      const cached = this.ttsAudioCache.get(cacheKey);
      if (cached) {
        if (!isPrefetch) {
          this.ttsCacheHits++;
          this.onTtsStatusChange?.();
        }
        return { ok: true, audio: cached };
      }

      const normalized = insertHalfWidthSpacePauses(
        normalizeJapaneseForTts(segText, { mode: 'neural' })
      );
      if (!normalized) {
        return { ok: false, error: new Error('朗読テキストが空です') };
      }

      try {
        if (!isPrefetch) {
          this.ttsSynthesizing = true;
          this.ttsApiRequestCount++;
          this.onTtsStatusChange?.();
        } else {
          this.ttsApiRequestCount++;
        }
        const audio = await sharedChibiTtsClient.synthesize({
          text: normalized,
          voice,
          speed: chibiParams.speed,
          pitchShift: chibiParams.pitchShift,
          pitchRange: chibiParams.pitchRange,
          volumeScale: chibiParams.volumeScale,
          seed: 0,
          signal,
        });
        if (this.ttsEngine === 'chibi_tts' && this.chibiVoice === voice && this.chibiTone === tone) {
          this.ttsAudioCache.set(cacheKey, audio);
        }
        return { ok: true, audio };
      } catch (err) {
        return { ok: false, error: err };
      } finally {
        if (!isPrefetch) {
          this.ttsSynthesizing = false;
          this.onTtsStatusChange?.();
        }
      }
    };

    const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const gapParams = { pauseLengthScale: 1.0 };

    let currentOutcome: SegmentFetchOutcome = await fetchSegment(segments[0], ac.signal, false);
    let lastTrailingSilenceSec = 0.04;

    for (let i = 0; i < segments.length; i++) {
      if (token !== this.speechToken || !this.narrationEnabled || this.muted) {
        return;
      }

      if (!currentOutcome.ok) {
        const remainingText = segments.slice(i).join('');
        fallbackToBrowser(currentOutcome.error, remainingText);
        return;
      }

      if (this.lastTtsFallbackReason !== null) {
        this.lastTtsFallbackReason = null;
        this.onTtsStatusChange?.();
      }

      const currentSilence = measureWavEdgeSilenceSec(currentOutcome.audio.audioData);
      const currentTrailingSec = currentSilence?.trailingSilenceSec ?? 0.04;
      lastTrailingSilenceSec = currentTrailingSec;

      // 再生と並行して次文（最終文なら次キューイベントの1文目）を先読み合成
      let nextPromise: Promise<SegmentFetchOutcome> | null = null;
      if (i + 1 < segments.length) {
        nextPromise = fetchSegment(segments[i + 1], prefetchAc.signal, true);
      } else if (this.narrationQueue.length > 0) {
        const nextEvText = this.narrationQueue[0]?.text;
        if (nextEvText) {
          const nextFirstSeg = splitAivisSpeechSegments(nextEvText)[0];
          if (nextFirstSeg) {
            void fetchSegment(nextFirstSeg, prefetchAc.signal, true);
          }
        }
      }

      try {
        await this.playAivisSpeechSegmentBuffer(
          currentOutcome.audio.audioData,
          currentOutcome.audio.mimeType,
          currentOutcome.audio.volumeScale,
          segments[i],
          text,
          preset,
          token
        );
      } catch (playErr) {
        if (token !== this.speechToken || !this.narrationEnabled || this.muted) {
          return;
        }
        const remainingText = segments.slice(i).join('');
        this.lastTtsFallbackReason = `${formatTtsPlaybackError(playErr)}のためブラウザ標準TTSへフォールバック`;
        this.onTtsStatusChange?.();
        this.speakWithBrowserTts(remainingText || text, priority, ev, token, true);
        return;
      }

      if (token !== this.speechToken || !this.narrationEnabled || this.muted) {
        return;
      }

      if (nextPromise) {
        const segEndedAt = nowMs();
        const nextOutcome = await nextPromise;
        if (token !== this.speechToken || !this.narrationEnabled || this.muted) {
          return;
        }
        if (nextOutcome.ok) {
          const elapsedWaitSec = Math.max(0, (nowMs() - segEndedAt) / 1000);
          const nextSilence = measureWavEdgeSilenceSec(nextOutcome.audio.audioData);
          const nextLeadingSec = nextSilence?.leadingSilenceSec ?? 0.03;
          const targetGapSec = computeAivisTargetInterSegmentGapSec(
            segments[i],
            gapParams,
            this.nightMode
          );
          const remainingWaitSec = targetGapSec - (currentTrailingSec + elapsedWaitSec + nextLeadingSec);
          if (remainingWaitSec >= 0.015) {
            await this.waitAivisSegmentPause(Math.round(remainingWaitSec * 1000), token);
            if (token !== this.speechToken || !this.narrationEnabled || this.muted) {
              return;
            }
          }
        }
        currentOutcome = nextOutcome;
      }
    }

    if (token !== this.speechToken) return;
    this.clearSpeechTimers();
    this.stopActiveExternalAudio();
    this.clearSubtitleState(true);

    if (this.narrationQueue.length > 0 && this.narrationEnabled && !this.muted) {
      const lastTargetGapSec = computeAivisTargetInterSegmentGapSec(
        segments[segments.length - 1],
        gapParams,
        this.nightMode
      );
      const eventBoundaryWaitSec = lastTargetGapSec - (lastTrailingSilenceSec + 0.03);
      if (eventBoundaryWaitSec >= 0.015) {
        await this.waitAivisSegmentPause(Math.round(eventBoundaryWaitSec * 1000), token);
        if (token !== this.speechToken || !this.narrationEnabled || this.muted) {
          return;
        }
      }
    }

    this.isSpeaking = false;
    this.advanceQueueOrRestore();
  }

  /**
   * AivisSpeech Engine 向けの低遅延・文単位分割＆先読みパイプライン再生。
   * - イベント開始時の合成待機中は字幕を出さず、1文目の再生開始と同時に字幕を表示する。
   * - 同一イベント内の文と文の間では、万が一先読みが間に合わず待機が発生しても
   *   直前の文の字幕を維持し、次文の再生開始と同時に切り替える。
   * - 1つのイベントの全文を再生終了した瞬間に字幕を消去し、次イベントの1文目が
   *   再生開始されるまで非表示にする。
   * - 最終文の再生中にキュー内の次イベントの先頭文をキャッシュへ先読み合成する。
   * - 接続エラー・未起動時はクールダウンを入れず都度ブラウザ標準TTSへフォールバックする。
   */
  private async speakWithAivisSpeechPipeline(
    text: string,
    priority: number,
    ev: ChronicleEvent | undefined,
    token: number
  ): Promise<void> {
    const preset = NARRATION_VOICE_PRESETS[this.narrationPresetId];
    const baseUrl = this.aivisBaseUrl;

    this.lastSpokenText = text;
    this.lastSpokenReading = toJapaneseSpeechReading(text, { mode: 'neural' }).spokenText || text;
    this.currentNarratedEvent = ev ?? null;
    this.isSpeaking = true;
    this.duckBgmVolume();
    // イベント開始時の合成待機中は字幕を出さない
    this.clearSubtitleState(true);
    this.onNarrationStateChange?.(true);
    if (ev) {
      this.onNarrationEventStart?.(ev);
    }

    const ac = new AbortController();
    const prefetchAc = new AbortController();
    this.ttsAbortController = ac;
    this.aivisPrefetchAbortController = prefetchAc;

    const fallbackToBrowser = (err: unknown, remainingText: string) => {
      if (this.ttsAbortController === ac) this.ttsAbortController = null;
      if (this.aivisPrefetchAbortController === prefetchAc) this.aivisPrefetchAbortController = null;
      try {
        prefetchAc.abort();
      } catch {
        // 無視
      }
      this.ttsSynthesizing = false;
      if (token !== this.speechToken || !this.narrationEnabled || this.muted) {
        this.onTtsStatusChange?.();
        return;
      }
      const detail = formatTtsNetworkOrUnknownError(err, '', 'aivisspeech');
      this.lastTtsFallbackReason = `AivisSpeechエラー (${detail}) のためブラウザ標準TTSへフォールバック`;
      this.onTtsStatusChange?.();
      this.speakWithBrowserTts(remainingText || text, priority, ev, token, true);
    };

    // 1. 話者一覧が未取得ならここで取得してスタイルIDを確定する
    let resolvedStyle = resolveAivisSpeechStyle(
      this.aivisSpeakers,
      this.aivisSpeakerSelection,
      this.narrationPresetId
    );
    if (!resolvedStyle) {
      this.ttsSynthesizing = true;
      this.onTtsStatusChange?.();
      try {
        const speakers = await fetchAivisSpeechSpeakers(baseUrl, ac.signal);
        if (token !== this.speechToken || !this.narrationEnabled || this.muted) {
          this.ttsSynthesizing = false;
          this.onTtsStatusChange?.();
          return;
        }
        this.aivisSpeakers = speakers;
        this.aivisSpeakersError = speakers.length === 0 ? '利用可能な話者が見つかりませんでした' : null;
        resolvedStyle = resolveAivisSpeechStyle(speakers, this.aivisSpeakerSelection, this.narrationPresetId);
        if (!resolvedStyle) {
          throw new Error('AivisSpeechに利用可能な話者・スタイルがありません');
        }
      } catch (err) {
        fallbackToBrowser(err, text);
        return;
      }
    }

    // 初回接続時にユーザー辞書が未同期であれば自動登録を完了させてから合成する
    // （失敗してもフォールバックかな置換でそのまま朗読を継続する）
    if (this.aivisUserDictSyncedUrl !== baseUrl) {
      await this.syncAivisSpeechUserDict(false);
      if (token !== this.speechToken || !this.narrationEnabled || this.muted) {
        return;
      }
    }

    const userDictSynced = this.aivisUserDictSyncedUrl === baseUrl;
    const styleId = resolvedStyle.styleId;
    const adjustmentsSnapshot = { ...this.aivisAdjustments };
    const effectiveParams = resolveAivisSpeechEffectiveParams(
      this.narrationPresetId,
      this.nightMode,
      adjustmentsSnapshot
    );
    const voiceVariant = `${baseUrl}#${styleId}#d${userDictSynced ? 1 : 0}#${serializeAivisSpeechAdjustments(adjustmentsSnapshot)}`;
    const segments = splitAivisSpeechSegments(text);
    if (segments.length === 0) {
      this.ttsSynthesizing = false;
      this.clearSubtitleState(true);
      this.isSpeaking = false;
      this.advanceQueueOrRestore();
      return;
    }

    type SegmentFetchOutcome =
      | { ok: true; audio: SynthesizedAudioResult }
      | { ok: false; error: unknown };

    const fetchSegment = async (
      segText: string,
      signal: AbortSignal,
      isPrefetch: boolean
    ): Promise<SegmentFetchOutcome> => {
      const cacheKey = TtsAudioCache.buildKey(
        'aivisspeech',
        this.narrationPresetId,
        this.nightMode,
        segText,
        voiceVariant
      );
      const cached = this.ttsAudioCache.get(cacheKey);
      if (cached) {
        if (!isPrefetch) {
          this.ttsCacheHits++;
          this.onTtsStatusChange?.();
        }
        return { ok: true, audio: cached };
      }

      try {
        if (!isPrefetch) {
          this.ttsSynthesizing = true;
          this.ttsApiRequestCount++;
          this.onTtsStatusChange?.();
        } else {
          this.ttsApiRequestCount++;
        }
        const audio = await synthesizeAivisSpeechTts({
          text: segText,
          baseUrl,
          styleId,
          presetId: this.narrationPresetId,
          nightMode: this.nightMode,
          adjustments: adjustmentsSnapshot,
          userDictSynced,
          signal,
        });
        if (this.ttsEngine === 'aivisspeech' && this.aivisBaseUrl === baseUrl) {
          this.ttsAudioCache.set(cacheKey, audio);
        }
        return { ok: true, audio };
      } catch (err) {
        return { ok: false, error: err };
      } finally {
        if (!isPrefetch) {
          this.ttsSynthesizing = false;
          this.onTtsStatusChange?.();
        }
      }
    };

    const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

    // 1文目の合成を即時開始
    let currentOutcome: SegmentFetchOutcome = await fetchSegment(segments[0], ac.signal, false);
    let lastTrailingSilenceSec = effectiveParams.postPhonemeLength;

    for (let i = 0; i < segments.length; i++) {
      if (token !== this.speechToken || !this.narrationEnabled || this.muted) {
        return;
      }

      if (!currentOutcome.ok) {
        const remainingText = segments.slice(i).join('');
        fallbackToBrowser(currentOutcome.error, remainingText);
        return;
      }

      if (this.lastTtsFallbackReason !== null) {
        this.lastTtsFallbackReason = null;
        this.onTtsStatusChange?.();
      }

      const currentSilence = measureWavEdgeSilenceSec(currentOutcome.audio.audioData);
      const currentTrailingSec = currentSilence?.trailingSilenceSec ?? effectiveParams.postPhonemeLength;
      lastTrailingSilenceSec = currentTrailingSec;

      // 現在の文の再生と同時に、次文（最終文なら次キューイベントの1文目）を裏で先読み合成する
      let nextPromise: Promise<SegmentFetchOutcome> | null = null;
      if (i + 1 < segments.length) {
        nextPromise = fetchSegment(segments[i + 1], prefetchAc.signal, true);
      } else if (this.narrationQueue.length > 0) {
        const nextEvText = this.narrationQueue[0]?.text;
        if (nextEvText) {
          const nextFirstSeg = splitAivisSpeechSegments(nextEvText)[0];
          if (nextFirstSeg) {
            void fetchSegment(nextFirstSeg, prefetchAc.signal, true);
          }
        }
      }

      try {
        await this.playAivisSpeechSegmentBuffer(
          currentOutcome.audio.audioData,
          currentOutcome.audio.mimeType,
          currentOutcome.audio.volumeScale,
          segments[i],
          text,
          preset,
          token
        );
      } catch (playErr) {
        if (token !== this.speechToken || !this.narrationEnabled || this.muted) {
          return;
        }
        const remainingText = segments.slice(i).join('');
        this.lastTtsFallbackReason = `${formatTtsPlaybackError(playErr)}のためブラウザ標準TTSへフォールバック`;
        this.onTtsStatusChange?.();
        this.speakWithBrowserTts(remainingText || text, priority, ev, token, true);
        return;
      }

      if (token !== this.speechToken || !this.narrationEnabled || this.muted) {
        return;
      }

      if (nextPromise) {
        const segEndedAt = nowMs();
        const nextOutcome = await nextPromise;
        if (token !== this.speechToken || !this.narrationEnabled || this.muted) {
          return;
        }

        // 話者モデルの波形余白差を吸収するため、実際の前後無音＋先読み待機時間の不足分だけ一呼吸補う
        if (nextOutcome.ok) {
          const elapsedWaitSec = Math.max(0, (nowMs() - segEndedAt) / 1000);
          const nextSilence = measureWavEdgeSilenceSec(nextOutcome.audio.audioData);
          const nextLeadingSec = nextSilence?.leadingSilenceSec ?? effectiveParams.prePhonemeLength;
          const targetGapSec = computeAivisTargetInterSegmentGapSec(
            segments[i],
            effectiveParams,
            this.nightMode
          );
          const remainingWaitSec = targetGapSec - (currentTrailingSec + elapsedWaitSec + nextLeadingSec);
          if (remainingWaitSec >= 0.015) {
            await this.waitAivisSegmentPause(Math.round(remainingWaitSec * 1000), token);
            if (token !== this.speechToken || !this.narrationEnabled || this.muted) {
              return;
            }
          }
        }
        currentOutcome = nextOutcome;
      }
    }

    // 1つのイベントの全文再生が完了した瞬間に字幕を消去し、次イベントがある場合は一呼吸おいてから移行する
    if (token !== this.speechToken) return;
    this.clearSpeechTimers();
    this.stopActiveExternalAudio();
    this.clearSubtitleState(true);

    if (this.narrationQueue.length > 0 && this.narrationEnabled && !this.muted) {
      const lastTargetGapSec = computeAivisTargetInterSegmentGapSec(
        segments[segments.length - 1],
        effectiveParams,
        this.nightMode
      );
      const eventBoundaryWaitSec =
        lastTargetGapSec - (lastTrailingSilenceSec + effectiveParams.prePhonemeLength);
      if (eventBoundaryWaitSec >= 0.015) {
        await this.waitAivisSegmentPause(Math.round(eventBoundaryWaitSec * 1000), token);
        if (token !== this.speechToken || !this.narrationEnabled || this.muted) {
          return;
        }
      }
    }

    this.isSpeaking = false;
    this.advanceQueueOrRestore();
  }

  /**
   * AivisSpeech セグメント間の自然な一呼吸を待機する。
   * clearSpeechTimers() や speechToken 変更で安全に中断される。
   */
  private waitAivisSegmentPause(delayMs: number, token: number): Promise<void> {
    const safeMs = Math.max(0, Math.min(2500, Math.round(delayMs)));
    if (safeMs <= 0 || token !== this.speechToken || !this.narrationEnabled || this.muted) {
      return Promise.resolve();
    }
    return new Promise<void>((resolve) => {
      if (this.segmentContinueTimer !== null) {
        window.clearTimeout(this.segmentContinueTimer);
        this.segmentContinueTimer = null;
      }
      this.segmentContinueTimer = window.setTimeout(() => {
        this.segmentContinueTimer = null;
        resolve();
      }, safeMs);
    });
  }

  /**
   * AivisSpeech の1セグメント分の WAV バッファを再生し、再生終了時に resolve する。
   * 音声の再生開始と同時に当該セグメントの字幕を表示し、再生終了時は字幕を消さずに
   * 呼び出し元（イベント完了処理または次セグメント再生）へ制御を戻す。
   */
  private async playAivisSpeechSegmentBuffer(
    audioData: ArrayBuffer,
    mimeType: string,
    volumeScale: number,
    segmentText: string,
    fullEventText: string,
    preset: NarrationVoicePreset,
    token: number
  ): Promise<void> {
    this.activeTtsVolumeScale = volumeScale;

    const cleanupCurrentNode = () => {
      if (this.maxDurationTimer !== null) {
        window.clearTimeout(this.maxDurationTimer);
        this.maxDurationTimer = null;
      }
      if (this.activeTtsSource) {
        const src = this.activeTtsSource;
        this.activeTtsSource = null;
        src.onended = null;
        try {
          src.stop();
        } catch {
          // 無視
        }
        try {
          src.disconnect();
        } catch {
          // 無視
        }
      }
      if (this.activeTtsGain) {
        try {
          this.activeTtsGain.disconnect();
        } catch {
          // 無視
        }
        this.activeTtsGain = null;
      }
      if (this.activeTtsAudioEl) {
        const el = this.activeTtsAudioEl;
        this.activeTtsAudioEl = null;
        el.onended = null;
        el.onerror = null;
        el.onloadedmetadata = null;
        try {
          el.pause();
          el.removeAttribute('src');
          el.load();
        } catch {
          // 無視
        }
      }
      if (this.activeTtsObjectUrl) {
        try {
          URL.revokeObjectURL(this.activeTtsObjectUrl);
        } catch {
          // 無視
        }
        this.activeTtsObjectUrl = null;
      }
    };

    // 1. Web Audio API を優先使用（正確な実尺取得とギャップレス再生に最適）
    const ctx = this.ensureContextGraph();
    if (ctx && this.masterGain) {
      if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') {
        try {
          await Promise.race([
            ctx.resume(),
            new Promise<void>((resolve) => window.setTimeout(resolve, 1500)),
          ]);
        } catch {
          // HTMLAudioElement へフォールバック
        }
      }
      if (token !== this.speechToken || !this.narrationEnabled || this.muted) return;

      if (ctx.state === 'running') {
        try {
          const decoded = await ctx.decodeAudioData(audioData.slice(0));
          if (token !== this.speechToken || !this.narrationEnabled || this.muted) return;

          await new Promise<void>((resolve) => {
            let settled = false;
            const finish = () => {
              if (settled) return;
              settled = true;
              cleanupCurrentNode();
              resolve();
            };

            const source = ctx.createBufferSource();
            source.buffer = decoded;
            const gain = ctx.createGain();
            const now = ctx.currentTime;
            const targetVol = Math.max(0.0001, this.computeExternalTtsVolume(volumeScale));
            const durSec = decoded.duration;
            // 先頭・末尾に約5msの極短フェードを入れて波形境界のクリックノイズを防止
            const fadeSec = Math.min(0.005, durSec * 0.25);
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.linearRampToValueAtTime(targetVol, now + fadeSec);
            if (durSec > fadeSec * 2) {
              gain.gain.setValueAtTime(targetVol, now + durSec - fadeSec);
              gain.gain.linearRampToValueAtTime(0.0001, now + durSec);
            }
            source.connect(gain);
            gain.connect(this.masterGain!);

            this.activeTtsSource = source;
            this.activeTtsGain = gain;

            const durationMs = Math.max(350, Math.round(decoded.duration * 1000));
            if (this.narrationEnabled && !this.muted) {
              this.startSubtitleSequence(token, segmentText, preset.rate, durationMs, fullEventText);
            }

            source.onended = () => {
              if (this.activeTtsSource === source) {
                finish();
              } else {
                resolve();
              }
            };
            this.maxDurationTimer = window.setTimeout(() => {
              finish();
            }, durationMs + 4500);

            source.start(now);
          });
          return;
        } catch {
          // HTMLAudioElement フォールバックへ
        }
      }
    }

    // 2. HTMLAudioElement フォールバック
    if (token !== this.speechToken || !this.narrationEnabled || this.muted) return;
    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        cleanupCurrentNode();
        resolve();
      };
      const fail = (err: unknown) => {
        if (settled) return;
        settled = true;
        cleanupCurrentNode();
        reject(err);
      };

      const blob = new Blob([audioData], { type: mimeType || 'audio/wav' });
      const objectUrl = URL.createObjectURL(blob);
      const el = new Audio(objectUrl);
      el.setAttribute('playsinline', '');
      try {
        el.volume = this.computeExternalTtsVolume(volumeScale);
      } catch {
        // iOS Safari 等では読み取り専用
      }

      this.activeTtsAudioEl = el;
      this.activeTtsObjectUrl = objectUrl;

      let elPlaying = false;
      let elSubtitleStarted = false;
      const startElSubtitleOnce = () => {
        if (elSubtitleStarted) return;
        if (token !== this.speechToken || !this.narrationEnabled || this.muted) return;
        elSubtitleStarted = true;
        const durationMs =
          Number.isFinite(el.duration) && el.duration > 0
            ? Math.max(350, Math.round(el.duration * 1000))
            : undefined;
        this.startSubtitleSequence(token, segmentText, preset.rate, durationMs, fullEventText);
      };

      el.onloadedmetadata = () => {
        if (token !== this.speechToken || !this.narrationEnabled || this.muted) return;
        if (Number.isFinite(el.duration) && el.duration > 0) {
          const durationMs = Math.max(350, Math.round(el.duration * 1000));
          if (this.maxDurationTimer !== null) {
            window.clearTimeout(this.maxDurationTimer);
          }
          this.maxDurationTimer = window.setTimeout(() => {
            finish();
          }, durationMs + 4500);
          if (elPlaying && !elSubtitleStarted) {
            startElSubtitleOnce();
          }
        }
      };

      el.onended = () => {
        if (this.activeTtsAudioEl === el) {
          finish();
        } else {
          resolve();
        }
      };

      el.onerror = () => {
        fail(new Error('音声再生エラー'));
      };

      const estMaxMs = Math.max(10000, Math.ceil(segmentText.length * 420) + 8000);
      this.maxDurationTimer = window.setTimeout(() => {
        finish();
      }, estMaxMs);

      el.play()
        .then(() => {
          elPlaying = true;
          startElSubtitleOnce();
        })
        .catch(fail);
    });
  }

  private async speakWithExternalTts(
    text: string,
    priority: number,
    ev: ChronicleEvent | undefined,
    token: number,
    engine: 'google_cloud' | 'gemini',
    apiKey: string,
    immediate = false
  ): Promise<void> {
    const preset = NARRATION_VOICE_PRESETS[this.narrationPresetId];
    const cacheKey = TtsAudioCache.buildKey(
      engine,
      this.narrationPresetId,
      this.nightMode,
      text,
      this.getCurrentVoiceCacheVariant(engine)
    );
    this.lastSpokenText = text;
    this.lastSpokenReading = toJapaneseSpeechReading(text).spokenText || text;
    this.currentNarratedEvent = ev ?? null;
    this.isSpeaking = true;
    this.duckBgmVolume();
    // Wait until external TTS audio is decoded/ready before displaying subtitles so slow engines
    // like Gemini TTS do not play through an entire silent subtitle pass before audio begins.
    this.clearSubtitleState(true);
    this.onNarrationStateChange?.(true);
    if (ev) {
      this.onNarrationEventStart?.(ev);
    }

    // 1. Reuse cached audio immediately (0 API calls)
    const cached = this.ttsAudioCache.get(cacheKey);
    if (cached) {
      this.ttsCacheHits++;
      if (this.lastTtsFallbackReason !== null) {
        this.lastTtsFallbackReason = null;
      }
      this.onTtsStatusChange?.();
      try {
        await this.playExternalTtsBuffer(cached.audioData, cached.mimeType, cached.volumeScale, text, preset, token);
      } catch (playErr) {
        if (token === this.speechToken && this.narrationEnabled && !this.muted) {
          this.lastTtsFallbackReason = `${formatTtsPlaybackError(playErr)}のためブラウザ標準TTSへフォールバック`;
          this.onTtsStatusChange?.();
          this.speakWithBrowserTts(text, priority, ev, token, true);
        }
      }
      return;
    }

    // 2. Pre-fetch debounce & cooldown: coalesces rapid event bursts in normal mode
    //    and prevents rapid duplicate/spam requests across toggles.
    //    Explicit test-narration clicks bypass debounce for immediate response.
    const debounceMs = immediate || this.fullNarrationMode ? 0 : 260;
    const cooldownMs = immediate ? 0 : Math.max(0, 350 - (Date.now() - this.lastExternalTtsRequestAt));
    const waitMs = Math.max(debounceMs, cooldownMs);

    if (waitMs > 0) {
      const pending = {
        text,
        priority,
        ev,
        token,
        engine,
        apiKey,
        cacheKey,
      };
      this.pendingExternalTts = pending;
      this.externalTtsDebounceTimer = window.setTimeout(() => {
        this.externalTtsDebounceTimer = null;
        if (this.pendingExternalTts !== pending) return;
        this.pendingExternalTts = null;
        if (pending.token !== this.speechToken || !this.narrationEnabled || this.muted) return;
        void this.executeExternalTtsFetch(
          pending.text,
          pending.priority,
          pending.ev,
          pending.token,
          pending.engine,
          pending.apiKey,
          pending.cacheKey
        );
      }, waitMs);
      return;
    }

    await this.executeExternalTtsFetch(text, priority, ev, token, engine, apiKey, cacheKey);
  }

  private async executeExternalTtsFetch(
    text: string,
    priority: number,
    ev: ChronicleEvent | undefined,
    token: number,
    engine: 'google_cloud' | 'gemini',
    apiKey: string,
    cacheKey: string
  ): Promise<void> {
    if (token !== this.speechToken || !this.narrationEnabled || this.muted) return;
    const preset = NARRATION_VOICE_PRESETS[this.narrationPresetId];

    // Re-check cache right before issuing network request (may have been populated after coalescing)
    const cached = this.ttsAudioCache.get(cacheKey);
    if (cached) {
      this.ttsCacheHits++;
      if (this.lastTtsFallbackReason !== null) {
        this.lastTtsFallbackReason = null;
      }
      this.onTtsStatusChange?.();
      try {
        await this.playExternalTtsBuffer(cached.audioData, cached.mimeType, cached.volumeScale, text, preset, token);
      } catch (playErr) {
        if (token === this.speechToken && this.narrationEnabled && !this.muted) {
          this.lastTtsFallbackReason = `${formatTtsPlaybackError(playErr)}のためブラウザ標準TTSへフォールバック`;
          this.onTtsStatusChange?.();
          this.speakWithBrowserTts(text, priority, ev, token, true);
        }
      }
      return;
    }

    // In-flight duplicate guard
    if (this.inFlightTtsKey === cacheKey) {
      this.ttsSkippedRequests++;
      this.onTtsStatusChange?.();
      return;
    }

    const ac = new AbortController();
    this.ttsAbortController = ac;
    this.inFlightTtsKey = cacheKey;
    this.ttsSynthesizing = true;
    this.lastTtsFallbackReason = null;
    this.lastExternalTtsRequestAt = Date.now();
    this.ttsApiRequestCount++;
    this.onTtsStatusChange?.();

    const fetchTimeoutMs = engine === 'gemini' ? GEMINI_TTS_TIMEOUT_MS : GOOGLE_CLOUD_TTS_TIMEOUT_MS;
    const engineLabel = engine === 'google_cloud' ? 'Google Cloud TTS' : 'Gemini TTS';
    let didTimeout = false;
    const fetchTimeoutId = window.setTimeout(() => {
      didTimeout = true;
      try {
        ac.abort();
      } catch {
        // Ignore
      }
    }, fetchTimeoutMs);

    let result: SynthesizedAudioResult;
    try {
      // Always send a single TTS API request per full event text (never split per sentence)
      result =
        engine === 'google_cloud'
          ? await synthesizeGoogleCloudTts({
              text,
              apiKey,
              presetId: this.narrationPresetId,
              googleCloudVoice: this.googleCloudVoice,
              nightMode: this.nightMode,
              signal: ac.signal,
            })
          : await synthesizeGeminiTts({
              text,
              apiKey,
              presetId: this.narrationPresetId,
              nightMode: this.nightMode,
              signal: ac.signal,
            });
    } catch (err) {
      window.clearTimeout(fetchTimeoutId);
      if (this.ttsAbortController === ac) {
        this.ttsAbortController = null;
      }
      if (this.inFlightTtsKey === cacheKey) {
        this.inFlightTtsKey = null;
      }
      this.ttsSynthesizing = false;
      if (token !== this.speechToken || !this.narrationEnabled || this.muted) {
        this.onTtsStatusChange?.();
        return;
      }

      const resolvedErr = didTimeout ? new TtsTimeoutError(fetchTimeoutMs, engineLabel) : err;
      const detail = formatTtsNetworkOrUnknownError(resolvedErr, apiKey);
      this.lastTtsFallbackReason = `${engineLabel}エラー (${detail}) のためブラウザ標準TTSへフォールバック`;
      this.onTtsStatusChange?.();

      // Safely fall back to browser standard TTS without breaking subtitles or full-narration queue
      this.speakWithBrowserTts(text, priority, ev, token, true);
      return;
    }

    window.clearTimeout(fetchTimeoutId);
    if (this.ttsAbortController === ac) {
      this.ttsAbortController = null;
    }
    if (this.inFlightTtsKey === cacheKey) {
      this.inFlightTtsKey = null;
    }
    this.ttsSynthesizing = false;

    // Store in bounded in-memory LRU cache if engine & key are still active
    if (this.ttsEngine === engine && this.getTtsApiKey(engine).trim() === apiKey) {
      this.ttsAudioCache.set(cacheKey, result);
    }

    if (token !== this.speechToken || !this.narrationEnabled || this.muted) {
      this.onTtsStatusChange?.();
      return;
    }

    if (this.lastTtsFallbackReason !== null) {
      this.lastTtsFallbackReason = null;
    }
    this.onTtsStatusChange?.();

    try {
      await this.playExternalTtsBuffer(result.audioData, result.mimeType, result.volumeScale, text, preset, token);
    } catch (playErr) {
      if (token !== this.speechToken || !this.narrationEnabled || this.muted) {
        return;
      }
      this.lastTtsFallbackReason = `${formatTtsPlaybackError(playErr)}のためブラウザ標準TTSへフォールバック`;
      this.onTtsStatusChange?.();
      this.speakWithBrowserTts(text, priority, ev, token, true);
    }
  }

  private async playExternalTtsBuffer(
    audioData: ArrayBuffer,
    mimeType: string,
    volumeScale: number,
    text: string,
    preset: NarrationVoicePreset,
    token: number
  ): Promise<void> {
    this.activeTtsVolumeScale = volumeScale;
    const finishPlayback = () => {
      if (token !== this.speechToken) return;
      this.clearSpeechTimers();
      this.stopActiveExternalAudio();
      this.isSpeaking = false;
      this.advanceQueueOrRestore();
    };

    // 1. Prefer Web Audio API for reliable volume control (including iOS Safari) and exact duration sync
    const ctx = this.ensureContextGraph();
    if (ctx && this.masterGain) {
      if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') {
        try {
          await Promise.race([
            ctx.resume(),
            new Promise<void>((resolve) => window.setTimeout(resolve, 1500)),
          ]);
        } catch {
          // Will try HTMLAudioElement fallback below if still not running
        }
      }
      if (token !== this.speechToken || !this.narrationEnabled || this.muted) return;

      if (ctx.state === 'running') {
        try {
          const decoded = await ctx.decodeAudioData(audioData.slice(0));
          if (token !== this.speechToken || !this.narrationEnabled || this.muted) return;

          const source = ctx.createBufferSource();
          source.buffer = decoded;
          const gain = ctx.createGain();
          gain.gain.value = this.computeExternalTtsVolume(volumeScale);
          source.connect(gain);
          gain.connect(this.masterGain);

          this.activeTtsSource = source;
          this.activeTtsGain = gain;

          const durationMs = Math.max(800, Math.round(decoded.duration * 1000));
          if (this.narrationEnabled && !this.muted) {
            this.startSubtitleSequence(token, text, preset.rate, durationMs);
          }

          source.onended = () => {
            if (this.activeTtsSource === source) {
              finishPlayback();
            }
          };
          this.maxDurationTimer = window.setTimeout(() => {
            finishPlayback();
          }, durationMs + 4500);

          source.start(0);
          return;
        } catch {
          // Fall through to HTMLAudioElement fallback
        }
      }
    }

    // 2. HTMLAudioElement fallback when Web Audio context is unavailable or suspended
    if (token !== this.speechToken || !this.narrationEnabled || this.muted) return;
    const blob = new Blob([audioData], { type: mimeType || 'audio/mpeg' });
    const objectUrl = URL.createObjectURL(blob);
    const el = new Audio(objectUrl);
    el.setAttribute('playsinline', '');
    try {
      el.volume = this.computeExternalTtsVolume(volumeScale);
    } catch {
      // Ignore read-only volume on iOS Safari
    }

    this.activeTtsAudioEl = el;
    this.activeTtsObjectUrl = objectUrl;

    let elPlaying = false;
    let elSubtitleStarted = false;
    const startElSubtitleOnce = () => {
      if (elSubtitleStarted) return;
      if (token !== this.speechToken || !this.narrationEnabled || this.muted) return;
      elSubtitleStarted = true;
      const durationMs =
        Number.isFinite(el.duration) && el.duration > 0
          ? Math.max(800, Math.round(el.duration * 1000))
          : undefined;
      this.startSubtitleSequence(token, text, preset.rate, durationMs);
    };

    el.onloadedmetadata = () => {
      if (token !== this.speechToken || !this.narrationEnabled || this.muted) return;
      if (Number.isFinite(el.duration) && el.duration > 0) {
        const durationMs = Math.max(800, Math.round(el.duration * 1000));
        if (this.maxDurationTimer !== null) {
          window.clearTimeout(this.maxDurationTimer);
        }
        this.maxDurationTimer = window.setTimeout(() => {
          finishPlayback();
        }, durationMs + 4500);
        if (elPlaying && !elSubtitleStarted) {
          startElSubtitleOnce();
        }
      }
    };

    el.onended = () => {
      if (this.activeTtsAudioEl === el) {
        finishPlayback();
      }
    };

    el.onerror = () => {
      if (token !== this.speechToken) return;
      this.stopActiveExternalAudio();
      const ev = this.currentNarratedEvent ?? undefined;
      this.lastTtsFallbackReason = '音声再生エラーのためブラウザ標準TTSへフォールバック';
      this.onTtsStatusChange?.();
      this.speakWithBrowserTts(text, 3, ev, token, true);
    };

    const estMaxMs = Math.max(15000, Math.ceil(text.length * 420) + 10000);
    this.maxDurationTimer = window.setTimeout(() => {
      finishPlayback();
    }, estMaxMs);

    await el.play();
    elPlaying = true;
    startElSubtitleOnce();
  }

  private speakWithBrowserTts(
    text: string,
    _priority: number,
    ev: ChronicleEvent | undefined,
    token: number,
    alreadyNotifiedStart: boolean
  ): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      if (this.fullNarrationMode || this.autoFocusMode) {
        this.speakFallbackTimer(text, ev);
      } else {
        this.isSpeaking = false;
        this.currentNarratedEvent = null;
        this.clearSubtitleState(true);
        this.restoreBgmVolume();
        this.onNarrationStateChange?.(false);
      }
      return;
    }

    this.clearSpeechTimers();

    try {
      const preset = NARRATION_VOICE_PRESETS[this.narrationPresetId];
      const params = this.resolveUtteranceParams(preset);
      const fullReading = toJapaneseSpeechReading(text);
      const segments = splitSpeechUtteranceSegments(text);
      if (segments.length === 0) {
        this.isSpeaking = false;
        this.advanceQueueOrRestore();
        return;
      }

      this.lastSpokenText = text;
      this.lastSpokenReading = fullReading.spokenText || text;
      this.currentNarratedEvent = ev ?? null;

      let finishedAll = false;
      let anySegmentStarted = false;
      let resumeNudgeTimer: number | null = null;
      let speakDelayTimer: number | null = null;

      const clearSegmentWatchdogs = () => {
        if (this.startWatchdogTimer !== null) {
          window.clearTimeout(this.startWatchdogTimer);
          this.startWatchdogTimer = null;
        }
        if (this.maxDurationTimer !== null) {
          window.clearTimeout(this.maxDurationTimer);
          this.maxDurationTimer = null;
        }
        if (this.segmentContinueTimer !== null) {
          window.clearTimeout(this.segmentContinueTimer);
          this.segmentContinueTimer = null;
        }
        if (resumeNudgeTimer !== null) {
          window.clearTimeout(resumeNudgeTimer);
          resumeNudgeTimer = null;
        }
        if (speakDelayTimer !== null) {
          window.clearTimeout(speakDelayTimer);
          speakDelayTimer = null;
        }
      };

      const finishAll = () => {
        if (finishedAll || token !== this.speechToken) return;
        finishedAll = true;
        clearSegmentWatchdogs();
        this.clearSpeechTimers();
        this.activeUtterance = null;
        this.isSpeaking = false;
        this.advanceQueueOrRestore();
      };

      const enterUnavailableFallback = () => {
        if (finishedAll || token !== this.speechToken) return;
        finishedAll = true;
        clearSegmentWatchdogs();
        this.clearSpeechTimers();
        this.activeUtterance = null;
        // Keep spotlight, subtitle & hold active for a readable duration when OS TTS is unavailable
        const delayMs = Math.max(1600, Math.min(6800, 1000 + text.length * 32));
        if (this.narrationEnabled && !this.muted) {
          this.startSubtitleSequence(token, text, params.rate, delayMs);
        }
        this.fallbackTimer = window.setTimeout(() => {
          if (token !== this.speechToken) return;
          this.fallbackTimer = null;
          this.isSpeaking = false;
          this.advanceQueueOrRestore();
        }, delayMs);
      };

      type VoiceAttemptMode = 'primary' | 'alt_voice' | 'default_voice';

      const speakSegment = (segIndex: number, attemptMode: VoiceAttemptMode = 'primary') => {
        if (finishedAll || token !== this.speechToken) return;
        if (segIndex >= segments.length) {
          finishAll();
          return;
        }

        const seg = segments[segIndex];
        const segParams =
          attemptMode === 'primary'
            ? params
            : attemptMode === 'alt_voice'
              ? this.resolveUtteranceParams(preset)
              : { ...params, voice: null, lang: 'ja-JP', pitch: 1.0, rate: 1.0 };

        const usedVoice = attemptMode === 'default_voice' ? null : segParams.voice;
        const utter = new SpeechSynthesisUtterance(seg.spokenText);
        utter.lang = segParams.lang || 'ja-JP';
        if (usedVoice) utter.voice = usedVoice;
        utter.rate = segParams.rate;
        utter.pitch = segParams.pitch;
        utter.volume = segParams.volume;
        // Retain strong reference on the instance so browsers do not GC the active utterance
        this.activeUtterance = utter;

        let segSettled = false;
        let segStarted = false;

        const retryWithFallbackVoice = (reason: 'error' | 'timeout'): boolean => {
          if (usedVoice?.name) {
            this.failedVoiceNames.add(usedVoice.name);
          }
          const nextMode: VoiceAttemptMode | null =
            attemptMode === 'primary' && usedVoice
              ? 'alt_voice'
              : attemptMode !== 'default_voice'
                ? 'default_voice'
                : null;
          if (!nextMode) return false;
          segSettled = true;
          clearSegmentWatchdogs();
          if (this.activeUtterance === utter) {
            this.activeUtterance = null;
          }
          try {
            window.speechSynthesis.cancel();
          } catch {
            // Ignore
          }
          const retryDelayMs = reason === 'timeout' ? 90 : 75;
          this.segmentContinueTimer = window.setTimeout(() => {
            this.segmentContinueTimer = null;
            speakSegment(segIndex, nextMode);
          }, retryDelayMs);
          return true;
        };

        const completeSegment = (delayAfterCancelMs = 0) => {
          if (segSettled || finishedAll || token !== this.speechToken) return;
          segSettled = true;
          clearSegmentWatchdogs();
          if (this.activeUtterance === utter) {
            this.activeUtterance = null;
          }
          const nextIndex = segIndex + 1;
          if (nextIndex >= segments.length) {
            finishAll();
            return;
          }
          if (delayAfterCancelMs > 0) {
            this.segmentContinueTimer = window.setTimeout(() => {
              this.segmentContinueTimer = null;
              speakSegment(nextIndex, attemptMode === 'default_voice' ? 'default_voice' : 'primary');
            }, delayAfterCancelMs);
          } else {
            speakSegment(nextIndex, attemptMode === 'default_voice' ? 'default_voice' : 'primary');
          }
        };

        utter.onstart = () => {
          if (segSettled || finishedAll || token !== this.speechToken) return;
          segStarted = true;
          anySegmentStarted = true;
          this.speechUnlocked = true;
          this.speechBlockedByAutoplay = false;
          if (this.startWatchdogTimer !== null) {
            window.clearTimeout(this.startWatchdogTimer);
            this.startWatchdogTimer = null;
          }
          if (resumeNudgeTimer !== null) {
            window.clearTimeout(resumeNudgeTimer);
            resumeNudgeTimer = null;
          }
          this.isSpeaking = true;
          this.duckBgmVolume();
          if (segIndex === 0) {
            // Re-anchor subtitle chunk timer from actual speech start
            if (this.subtitleChunks.length > 1) {
              this.scheduleNextSubtitleChunk(token, segParams.rate);
            }
            this.onNarrationStateChange?.(true);
          } else {
            // Snap subtitle to the exact start offset of this chained sentence/clause segment
            this.handleSubtitleBoundary(token, seg.start, segParams.rate);
          }
        };

        utter.onboundary = (event: SpeechSynthesisEvent) => {
          if (segSettled || finishedAll || token !== this.speechToken) return;
          if (typeof event.charIndex === 'number' && event.charIndex >= 0) {
            const localDisplayIdx = seg.mapSpokenIndexToDisplay(event.charIndex);
            const globalDisplayIdx = Math.min(text.length - 1, seg.start + localDisplayIdx);
            this.handleSubtitleBoundary(token, globalDisplayIdx, segParams.rate);
          }
        };

        utter.onend = () => {
          completeSegment(0);
        };

        utter.onerror = (errEvent: SpeechSynthesisErrorEvent) => {
          if (segSettled || finishedAll || token !== this.speechToken) return;
          const errCode = errEvent?.error;
          if (errCode === 'canceled' || errCode === 'interrupted') {
            segSettled = true;
            finishAll();
            return;
          }
          if (errCode === 'not-allowed') {
            // Blocked by browser autoplay policy before user gesture; remember so the next tap unlocks and speaks
            this.speechUnlocked = false;
            this.speechBlockedByAutoplay = true;
            if (!anySegmentStarted && segIndex === 0 && (this.fullNarrationMode || this.autoFocusMode)) {
              segSettled = true;
              enterUnavailableFallback();
              return;
            }
            segSettled = true;
            finishAll();
            return;
          }
          // Try a fallback voice (another JA voice or browser default voice) before giving up
          if (!segStarted && retryWithFallbackVoice('error')) {
            return;
          }
          if (!anySegmentStarted && segIndex === 0 && (this.fullNarrationMode || this.autoFocusMode)) {
            segSettled = true;
            enterUnavailableFallback();
            return;
          }
          completeSegment(0);
        };

        // Early nudge in case Chrome left speechSynthesis paused after tab switch or idle
        resumeNudgeTimer = window.setTimeout(() => {
          resumeNudgeTimer = null;
          if (segSettled || segStarted || finishedAll || token !== this.speechToken) return;
          try {
            if (window.speechSynthesis.paused) {
              window.speechSynthesis.resume();
            }
          } catch {
            // Ignore
          }
        }, 700);

        // Guard against silent TTS engine hang (including stuck pending/paused queues).
        // Allow slightly longer buffering for remote/network voices than local voices.
        const watchdogMs = usedVoice && !usedVoice.localService ? 4500 : 2800;
        this.startWatchdogTimer = window.setTimeout(() => {
          if (segSettled || segStarted || finishedAll || token !== this.speechToken) return;
          try {
            if (window.speechSynthesis.paused) {
              window.speechSynthesis.resume();
            }
          } catch {
            // Ignore
          }
          // If onstart still never fired, the chosen voice or native queue is hung — try fallback voice first
          if (retryWithFallbackVoice('timeout')) {
            return;
          }
          try {
            window.speechSynthesis.cancel();
          } catch {
            // Ignore
          }
          if (!anySegmentStarted && segIndex === 0 && (this.fullNarrationMode || this.autoFocusMode)) {
            segSettled = true;
            enterUnavailableFallback();
          } else {
            completeSegment(70);
          }
        }, watchdogMs);

        // Per-segment generous timeout based on both display and expanded kana spoken length
        const charCount = Math.max(seg.text.length, seg.spokenText.length);
        const maxDurationMs = Math.max(
          12000,
          Math.ceil((charCount * 480) / Math.max(0.5, segParams.rate)) + 8000
        );
        this.maxDurationTimer = window.setTimeout(() => {
          if (segSettled || finishedAll || token !== this.speechToken) return;
          try {
            window.speechSynthesis.cancel();
          } catch {
            // Ignore
          }
          completeSegment(70);
        }, maxDurationMs);

        const issueSpeak = () => {
          if (segSettled || finishedAll || token !== this.speechToken) return;
          try {
            if (window.speechSynthesis.paused) {
              window.speechSynthesis.resume();
            }
            window.speechSynthesis.speak(utter);
            if (window.speechSynthesis.paused) {
              window.speechSynthesis.resume();
            }
          } catch {
            if (!retryWithFallbackVoice('error')) {
              enterUnavailableFallback();
            }
          }
        };

        // If a stale/orphan utterance is clogging the native queue before segment 0,
        // cancel it and wait a tick so Chrome does not drop the new speak() call.
        let staleQueueBusy = false;
        if (segIndex === 0 && attemptMode === 'primary') {
          try {
            staleQueueBusy = Boolean(window.speechSynthesis.speaking || window.speechSynthesis.pending);
          } catch {
            staleQueueBusy = false;
          }
        }
        if (staleQueueBusy) {
          try {
            window.speechSynthesis.cancel();
          } catch {
            // Ignore
          }
          speakDelayTimer = window.setTimeout(() => {
            speakDelayTimer = null;
            issueSpeak();
          }, 60);
        } else {
          issueSpeak();
        }
      };

      this.isSpeaking = true;
      this.duckBgmVolume();
      if (this.narrationEnabled && !this.muted) {
        this.startSubtitleSequence(token, text, params.rate);
      }
      if (!alreadyNotifiedStart) {
        this.onNarrationStateChange?.(true);
        if (ev) {
          this.onNarrationEventStart?.(ev);
        }
      }
      speakSegment(0, 'primary');
    } catch {
      this.clearSpeechTimers();
      this.activeUtterance = null;
      this.isSpeaking = false;
      if (this.fullNarrationMode || this.autoFocusMode) {
        this.speakFallbackTimer(text, ev);
      } else {
        this.currentNarratedEvent = null;
        this.clearSubtitleState(true);
        this.restoreBgmVolume();
        this.onNarrationStateChange?.(false);
      }
    }
  }

  private duckBgmVolume(): void {
    this.applyBgmTargetParams(0.32);
    this.applyRainTargetParams(0.45);
  }

  private restoreBgmVolume(): void {
    this.applyBgmTargetParams(0.65);
    this.applyRainTargetParams(0.8);
  }

  private canPlaySfx(minGapMs = 120): boolean {
    if (this.muted) return false;
    if (!this.ctx || !this.masterGain) return false;
    if (this.ctx.state !== 'running') {
      this.ctx.resume().catch(() => {});
      return false;
    }
    const now = performance.now();
    if (now - this.lastSfxTime < minGapMs) return false;
    this.lastSfxTime = now;
    return true;
  }

  private sfxOut(): AudioNode {
    return this.masterGain ?? this.ctx!.destination;
  }

  /** Soft wooden/parchment UI click */
  public playClick(): void {
    if (!this.canPlaySfx(50) || !this.ctx) return;
    const t = this.ctx.currentTime;
    const s = this.getSfxScale();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(this.nightMode ? 420 : 520, t);
    osc.frequency.exponentialRampToValueAtTime(210, t + 0.045);
    gain.gain.setValueAtTime(0.065 * s, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    osc.connect(gain);
    gain.connect(this.sfxOut());
    osc.start(t);
    osc.stop(t + 0.055);
  }

  /** Gentle parchment page-turn brush */
  public playPageTurn(): void {
    if (!this.canPlaySfx(80) || !this.ctx) return;
    const t = this.ctx.currentTime;
    const s = this.getSfxScale();
    const dur = 0.14;
    const sampleCount = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      const env = Math.sin((i / sampleCount) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.25;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(this.nightMode ? 1100 : 1600, t);
    filter.Q.setValueAtTime(1.1, t);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.095 * s, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxOut());
    src.start(t);
  }

  /** Warm Rhodes-like chime for discoveries, golden ages, heroes */
  public playChime(): void {
    if (!this.canPlaySfx(320) || !this.ctx) return;
    const t = this.ctx.currentTime;
    const s = this.getSfxScale();
    const notes = [440.0, 523.25, 659.25, 783.99];
    const base = notes[Math.floor(Math.random() * 2)];
    const pair = [base, base * 1.5];
    pair.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + idx * 0.08);
      gain.gain.setValueAtTime(0.001, t + idx * 0.08);
      gain.gain.linearRampToValueAtTime(0.042 * s, t + idx * 0.08 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + idx * 0.08 + 0.65);
      osc.connect(gain);
      gain.connect(this.sfxOut());
      osc.start(t + idx * 0.08);
      osc.stop(t + idx * 0.08 + 0.68);
    });
  }

  /** Muted soft war drum/horn resonance */
  public playWarDrum(): void {
    if (!this.canPlaySfx(450) || !this.ctx) return;
    const t = this.ctx.currentTime;
    const s = this.getSfxScale();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(this.nightMode ? 96 : 114, t);
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.28);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.085 * s, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
    osc.connect(gain);
    gain.connect(this.sfxOut());
    osc.start(t);
    osc.stop(t + 0.36);
  }

  /** Peaceful warm major-9th chord for 5000-year ending */
  public playEndingChord(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const s = this.getSfxScale();
    const freqs = [261.63, 329.63, 392.0, 493.88, 587.33]; // Cmaj9
    freqs.forEach((f, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + i * 0.11);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(this.nightMode ? 950 : 1600, t + i * 0.11);
      gain.gain.setValueAtTime(0.001, t + i * 0.11);
      gain.gain.linearRampToValueAtTime(0.038 * s, t + i * 0.11 + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.0006, t + i * 0.11 + 2.8);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(this.sfxOut());
      osc.start(t + i * 0.11);
      osc.stop(t + i * 0.11 + 2.9);
    });
  }

  /** Deep warm horn chord for global threat outbreak (softened in Night Mode) */
  public playCrisisAlarm(): void {
    if (!this.canPlaySfx(500) || !this.ctx) return;
    const t = this.ctx.currentTime;
    const s = this.getSfxScale();
    const freqs = [110, 155.56, 220];
    freqs.forEach((f, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = this.nightMode ? 'sine' : i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.96, t + 1.1);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(this.nightMode ? 320 : 460, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.04 * s, t + 0.22);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 1.15);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxOut());
      osc.start(t);
      osc.stop(t + 1.2);
    });
  }

  /** Warm uplifting triad for overcoming a global crisis together */
  public playVictoryFanfare(): void {
    if (!this.canPlaySfx(400) || !this.ctx) return;
    const t = this.ctx.currentTime;
    const s = this.getSfxScale();
    const freqs = [392.0, 493.88, 587.33, 783.99];
    freqs.forEach((f, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + i * 0.09);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(this.nightMode ? 1000 : 1800, t + i * 0.09);
      gain.gain.setValueAtTime(0.001, t + i * 0.09);
      gain.gain.linearRampToValueAtTime(0.042 * s, t + i * 0.09 + 0.07);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + i * 0.09 + 1.05);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(this.sfxOut());
      osc.start(t + i * 0.09);
      osc.stop(t + i * 0.09 + 1.1);
    });
  }

  /** Creates a soft pink-ish noise buffer for warm lo-fi ambient textures */
  private createSoftNoiseBuffer(durationSec: number): AudioBuffer | null {
    if (!this.ctx) return null;
    const sampleCount = Math.max(1, Math.floor(this.ctx.sampleRate * durationSec));
    const buf = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < sampleCount; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.02) * 1.6));
    }
    return buf;
  }

  /**
   * Tailored chill lo-fi procedural ambient SFX for each terrain cataclysm.
   * Gently low-pass filtered and volume-balanced (and extra-smooth in Night Mode).
   */
  public playCataclysmAmbient(kind: TerrainCataclysmKind): void {
    if (kind === 'flood') {
      // Gently swell the continuous rain ambient bed during floods
      this.rainSurgeTimer = 14;
      this.applyRainTargetParams(1.8);
    }

    if (!this.canPlaySfx(600) || !this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const s = this.getSfxScale();
    const out = this.sfxOut();

    if (kind === 'meteor') {
      const whistle = ctx.createOscillator();
      const wGain = ctx.createGain();
      const wFilter = ctx.createBiquadFilter();
      whistle.type = 'sine';
      whistle.frequency.setValueAtTime(this.nightMode ? 480 : 600, t);
      whistle.frequency.exponentialRampToValueAtTime(140, t + 0.6);
      wFilter.type = 'lowpass';
      wFilter.frequency.setValueAtTime(this.nightMode ? 520 : 850, t);
      wGain.gain.setValueAtTime(0.001, t);
      wGain.gain.linearRampToValueAtTime(0.03 * s, t + 0.18);
      wGain.gain.exponentialRampToValueAtTime(0.001, t + 0.64);
      whistle.connect(wFilter);
      wFilter.connect(wGain);
      wGain.connect(out);
      whistle.start(t);
      whistle.stop(t + 0.68);

      const thump = ctx.createOscillator();
      const tGain = ctx.createGain();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(86, t + 0.48);
      thump.frequency.exponentialRampToValueAtTime(34, t + 1.45);
      tGain.gain.setValueAtTime(0.001, t + 0.48);
      tGain.gain.linearRampToValueAtTime(0.068 * s, t + 0.6);
      tGain.gain.exponentialRampToValueAtTime(0.0008, t + 1.55);
      thump.connect(tGain);
      tGain.connect(out);
      thump.start(t + 0.48);
      thump.stop(t + 1.6);

      const noiseBuf = this.createSoftNoiseBuffer(2.2);
      if (noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(this.nightMode ? 260 : 380, t + 0.48);
        lp.frequency.exponentialRampToValueAtTime(120, t + 2.5);
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.001, t + 0.48);
        nGain.gain.linearRampToValueAtTime(0.044 * s, t + 0.72);
        nGain.gain.exponentialRampToValueAtTime(0.0008, t + 2.55);
        src.connect(lp);
        lp.connect(nGain);
        nGain.connect(out);
        src.start(t + 0.48);
      }
    } else if (kind === 'nuke') {
      const sub = ctx.createOscillator();
      const sGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(64, t);
      sub.frequency.exponentialRampToValueAtTime(28, t + 2.2);
      const sLp = ctx.createBiquadFilter();
      sLp.type = 'lowpass';
      sLp.frequency.setValueAtTime(140, t);
      sGain.gain.setValueAtTime(0.001, t);
      sGain.gain.linearRampToValueAtTime(0.062 * s, t + 0.25);
      sGain.gain.exponentialRampToValueAtTime(0.0008, t + 2.3);
      sub.connect(sLp);
      sLp.connect(sGain);
      sGain.connect(out);
      sub.start(t);
      sub.stop(t + 2.35);

      const noiseBuf = this.createSoftNoiseBuffer(2.6);
      if (noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(this.nightMode ? 240 : 400, t);
        lp.frequency.exponentialRampToValueAtTime(95, t + 2.5);
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.001, t);
        nGain.gain.linearRampToValueAtTime(0.046 * s, t + 0.38);
        nGain.gain.exponentialRampToValueAtTime(0.0008, t + 2.55);
        src.connect(lp);
        lp.connect(nGain);
        nGain.connect(out);
        src.start(t);
      }
    } else if (kind === 'grand_magic') {
      const notes = [293.66, 369.99, 440.0, 554.37, 659.25];
      notes.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const lp = ctx.createBiquadFilter();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, t + idx * 0.14);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(this.nightMode ? 950 : 1550, t + idx * 0.14);
        gain.gain.setValueAtTime(0.001, t + idx * 0.14);
        gain.gain.linearRampToValueAtTime(0.03 * s, t + idx * 0.14 + 0.12);
        gain.gain.exponentialRampToValueAtTime(0.0006, t + idx * 0.14 + 1.8);
        osc.connect(lp);
        lp.connect(gain);
        gain.connect(out);
        osc.start(t + idx * 0.14);
        osc.stop(t + idx * 0.14 + 1.85);
      });
    } else if (kind === 'flood') {
      const noiseBuf = this.createSoftNoiseBuffer(2.8);
      if (noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.setValueAtTime(0.8, t);
        bp.frequency.setValueAtTime(340, t);
        bp.frequency.linearRampToValueAtTime(this.nightMode ? 620 : 840, t + 1.0);
        bp.frequency.exponentialRampToValueAtTime(260, t + 2.75);
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.001, t);
        nGain.gain.linearRampToValueAtTime(0.052 * s, t + 0.75);
        nGain.gain.exponentialRampToValueAtTime(0.0008, t + 2.75);
        src.connect(bp);
        bp.connect(nGain);
        nGain.connect(out);
        src.start(t);
      }
      [440.0, 523.25].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t + 0.4 + idx * 0.28);
        g.gain.setValueAtTime(0.001, t + 0.4 + idx * 0.28);
        g.gain.linearRampToValueAtTime(0.02 * s, t + 0.46 + idx * 0.28);
        g.gain.exponentialRampToValueAtTime(0.0006, t + 1.2 + idx * 0.28);
        osc.connect(g);
        g.connect(out);
        osc.start(t + 0.4 + idx * 0.28);
        osc.stop(t + 1.25 + idx * 0.28);
      });
    } else if (kind === 'volcano') {
      const rumble = ctx.createOscillator();
      const rGain = ctx.createGain();
      rumble.type = 'sine';
      rumble.frequency.setValueAtTime(54, t);
      rumble.frequency.linearRampToValueAtTime(40, t + 2.2);
      rGain.gain.setValueAtTime(0.001, t);
      rGain.gain.linearRampToValueAtTime(0.06 * s, t + 0.42);
      rGain.gain.exponentialRampToValueAtTime(0.0008, t + 2.3);
      rumble.connect(rGain);
      rGain.connect(out);
      rumble.start(t);
      rumble.stop(t + 2.35);

      const noiseBuf = this.createSoftNoiseBuffer(2.4);
      if (noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(this.nightMode ? 220 : 320, t);
        lp.frequency.linearRampToValueAtTime(this.nightMode ? 320 : 460, t + 0.6);
        lp.frequency.exponentialRampToValueAtTime(140, t + 2.35);
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.001, t);
        nGain.gain.linearRampToValueAtTime(0.044 * s, t + 0.45);
        nGain.gain.exponentialRampToValueAtTime(0.0008, t + 2.35);
        src.connect(lp);
        lp.connect(nGain);
        nGain.connect(out);
        src.start(t);
      }
    } else if (kind === 'great_freeze') {
      // Shimmering icy wind sweep + high crystalline chime
      const noiseBuf = this.createSoftNoiseBuffer(2.4);
      if (noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.setValueAtTime(2.2, t);
        bp.frequency.setValueAtTime(980, t);
        bp.frequency.exponentialRampToValueAtTime(420, t + 2.3);
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.001, t);
        nGain.gain.linearRampToValueAtTime(0.036 * s, t + 0.5);
        nGain.gain.exponentialRampToValueAtTime(0.0008, t + 2.35);
        src.connect(bp);
        bp.connect(nGain);
        nGain.connect(out);
        src.start(t);
      }
      [659.25, 880.0, 1174.66].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t + idx * 0.16);
        g.gain.setValueAtTime(0.001, t + idx * 0.16);
        g.gain.linearRampToValueAtTime(0.018 * s, t + idx * 0.16 + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0005, t + idx * 0.16 + 1.4);
        osc.connect(g);
        g.connect(out);
        osc.start(t + idx * 0.16);
        osc.stop(t + idx * 0.16 + 1.45);
      });
    } else if (kind === 'mega_drought') {
      // Dry desert wind sweep + warm low drone
      const noiseBuf = this.createSoftNoiseBuffer(2.5);
      if (noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.setValueAtTime(1.1, t);
        bp.frequency.setValueAtTime(380, t);
        bp.frequency.linearRampToValueAtTime(640, t + 1.1);
        bp.frequency.exponentialRampToValueAtTime(280, t + 2.4);
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.001, t);
        nGain.gain.linearRampToValueAtTime(0.04 * s, t + 0.6);
        nGain.gain.exponentialRampToValueAtTime(0.0008, t + 2.45);
        src.connect(bp);
        bp.connect(nGain);
        nGain.connect(out);
        src.start(t);
      }
      const drone = ctx.createOscillator();
      const dGain = ctx.createGain();
      drone.type = 'triangle';
      drone.frequency.setValueAtTime(110, t);
      drone.frequency.linearRampToValueAtTime(98, t + 2.0);
      dGain.gain.setValueAtTime(0.001, t);
      dGain.gain.linearRampToValueAtTime(0.024 * s, t + 0.5);
      dGain.gain.exponentialRampToValueAtTime(0.0006, t + 2.1);
      drone.connect(dGain);
      dGain.connect(out);
      drone.start(t);
      drone.stop(t + 2.15);
    } else if (kind === 'magnetic_storm' || kind === 'mana_maelstrom') {
      // Ethereal auroral / arcane harmonic shimmer
      const notes = kind === 'magnetic_storm' ? [220, 329.63, 493.88, 739.99] : [261.63, 392.0, 523.25, 783.99];
      notes.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const lp = ctx.createBiquadFilter();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, t + idx * 0.12);
        osc.frequency.linearRampToValueAtTime(f * (idx % 2 === 0 ? 1.03 : 0.97), t + idx * 0.12 + 1.6);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(this.nightMode ? 900 : 1450, t + idx * 0.12);
        g.gain.setValueAtTime(0.001, t + idx * 0.12);
        g.gain.linearRampToValueAtTime(0.026 * s, t + idx * 0.12 + 0.18);
        g.gain.exponentialRampToValueAtTime(0.0006, t + idx * 0.12 + 1.85);
        osc.connect(lp);
        lp.connect(g);
        g.connect(out);
        osc.start(t + idx * 0.12);
        osc.stop(t + idx * 0.12 + 1.9);
      });
    } else if (kind === 'miasma_eruption') {
      // Deep subterranean hiss + eerie low minor fifth
      const noiseBuf = this.createSoftNoiseBuffer(2.4);
      if (noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(this.nightMode ? 260 : 380, t);
        lp.frequency.exponentialRampToValueAtTime(140, t + 2.3);
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.001, t);
        nGain.gain.linearRampToValueAtTime(0.042 * s, t + 0.45);
        nGain.gain.exponentialRampToValueAtTime(0.0008, t + 2.35);
        src.connect(lp);
        lp.connect(nGain);
        nGain.connect(out);
        src.start(t);
      }
      [65.41, 92.5].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.linearRampToValueAtTime(f * 0.94, t + 2.1);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime((idx === 0 ? 0.044 : 0.024) * s, t + 0.45);
        g.gain.exponentialRampToValueAtTime(0.0007, t + 2.15);
        osc.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 2.2);
      });
    } else {
      [44, 58].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.linearRampToValueAtTime(f * 0.86, t + 2.1);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime((idx === 0 ? 0.052 : 0.032) * s, t + 0.42);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 2.2);
        osc.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 2.25);
      });
    }
  }

  /**
   * Tailored chill lo-fi ambient pad swell for World Era transitions.
   * Slow breathing attack & warm low-pass rolloff so it blends effortlessly into the Lo-Fi BGM.
   */
  public playEraTransitionAmbient(phase: 'start' | 'end', eraId = ''): void {
    if (!this.canPlaySfx(650) || !this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const s = this.getSfxScale();
    const out = this.sfxOut();

    if (phase === 'start') {
      const isMystic = /magic|alchemy|myth|spirit/i.test(eraId);
      const isFuturistic = /space|cyber|quantum|star|singularity|discovery/i.test(eraId);
      const freqs = isMystic
        ? [293.66, 369.99, 440.0, 554.37, 659.25] // Dmaj9
        : isFuturistic
          ? [261.63, 329.63, 392.0, 493.88, 587.33] // Cmaj9 (warm wonder)
          : [220.0, 277.18, 329.63, 415.3, 493.88]; // Amaj9

      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, t + idx * 0.16);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(this.nightMode ? 760 : 1250, t + idx * 0.16);
        gain.gain.setValueAtTime(0.001, t + idx * 0.16);
        gain.gain.linearRampToValueAtTime(0.028 * s, t + idx * 0.16 + 0.36);
        gain.gain.exponentialRampToValueAtTime(0.0005, t + idx * 0.16 + 3.1);
        osc.connect(lp);
        lp.connect(gain);
        gain.connect(out);
        osc.start(t + idx * 0.16);
        osc.stop(t + idx * 0.16 + 3.2);
      });
    } else {
      const freqs = [392.0, 329.63, 293.66, 246.94]; // G4 E4 D4 B3
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t + idx * 0.2);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(this.nightMode ? 720 : 1150, t + idx * 0.2);
        gain.gain.setValueAtTime(0.001, t + idx * 0.2);
        gain.gain.linearRampToValueAtTime(0.024 * s, t + idx * 0.2 + 0.25);
        gain.gain.exponentialRampToValueAtTime(0.0005, t + idx * 0.2 + 2.4);
        osc.connect(lp);
        lp.connect(gain);
        gain.connect(out);
        osc.start(t + idx * 0.2);
        osc.stop(t + idx * 0.2 + 2.5);
      });
    }
  }

  /** Warm antique chime when an ancient ruin or mythic dungeon is excavated */
  public playRuinDiscoveryChime(): void {
    if (!this.canPlaySfx(350) || !this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const s = this.getSfxScale();
    const out = this.sfxOut();
    const freqs = [329.63, 440.0, 554.37, 659.25];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + idx * 0.11);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(this.nightMode ? 920 : 1600, t + idx * 0.11);
      gain.gain.setValueAtTime(0.001, t + idx * 0.11);
      gain.gain.linearRampToValueAtTime(0.032 * s, t + idx * 0.11 + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0006, t + idx * 0.11 + 1.45);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(out);
      osc.start(t + idx * 0.11);
      osc.stop(t + idx * 0.11 + 1.5);
    });
  }
}

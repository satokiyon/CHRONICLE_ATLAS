import { ERA_BGM_STYLE_LABELS, type EraBgmStyle } from './types';

export interface EraBgmProfile {
  eraId: string;
  style: EraBgmStyle;
  styleLabel: string;
  /** Root MIDI note (e.g. 48 = C3 .. 60 = C4) */
  rootMidi: number;
  /** Semitone chord voicings relative to rootMidi (4-bar cycle) */
  progression: number[][];
  /** Melodic scale intervals relative to rootMidi + 12 */
  melodyScale: number[];
  /** Duration of one harmonic bar in seconds (slow, sleep-friendly) */
  barSec: number;
  /** Low-pass cutoff frequency in Hz (strictly warm & sleep-friendly) */
  warmthHz: number;
  /** Gentle detune in cents for analog warmth */
  detuneCents: number;
  /** Subtle melody density (0..1) */
  melodyDensity: number;
  /** Whether to layer a subtle warm sub-octave sine drone */
  hasSubDrone: boolean;
  /** Whether to layer delicate high-register sine shimmer */
  hasShimmer: boolean;
  /** Whether to layer ultra-soft lo-fi vinyl/air warmth */
  hasVinylAir: boolean;
  /** Deterministic variation seed for arpeggio/motif ordering */
  variant: number;
}

const LOFI_PROGRESSIONS: number[][][] = [
  // Warm jazz-lofi maj7 -> vi7 -> ii9 -> V13sus
  [
    [0, 4, 7, 11, 14],
    [9, 12, 16, 19, 23],
    [2, 5, 9, 12, 16],
    [7, 12, 14, 17, 21],
  ],
  // Dreamy IVmaj7 -> iii7 -> ii7 -> Imaj9
  [
    [5, 9, 12, 16, 19],
    [4, 7, 11, 14, 19],
    [2, 5, 9, 12, 16],
    [0, 4, 7, 11, 14],
  ],
  // Mellow minor-9th nocturnal drift: i9 -> VI7 -> iv9 -> v7
  [
    [0, 3, 7, 10, 14],
    [8, 12, 15, 19, 22],
    [5, 8, 12, 15, 19],
    [7, 10, 14, 17, 22],
  ],
  // Cozy add9 / suspended Rhodes cycle
  [
    [0, 2, 7, 11, 16],
    [5, 7, 12, 16, 19],
    [9, 12, 14, 19, 23],
    [7, 11, 14, 17, 21],
  ],
];

const DUNGEON_SYNTH_PROGRESSIONS: number[][][] = [
  // Dorian medieval cathedral pad: i -> IV -> VII -> i(add9)
  [
    [0, 7, 12, 15, 19],
    [5, 9, 12, 17, 21],
    [10, 14, 17, 22, 26],
    [0, 7, 14, 15, 19],
  ],
  // Aeolian ancient forest / ruin: i -> VI -> III -> VII
  [
    [0, 7, 12, 15, 19],
    [8, 12, 15, 20, 24],
    [3, 7, 10, 15, 19],
    [10, 14, 17, 22, 26],
  ],
  // Open-fifth mystic shrine: i5 -> iv(add9) -> bVI(maj7) -> v5
  [
    [0, 7, 12, 19],
    [5, 12, 14, 17, 20],
    [8, 12, 15, 19, 24],
    [7, 14, 19, 22],
  ],
  // Gentle Lydian-minor mythic wanderer
  [
    [0, 7, 10, 14, 19],
    [2, 9, 12, 17, 21],
    [8, 12, 15, 19, 22],
    [5, 12, 15, 19],
  ],
];

const QUIET_CLASSICAL_PROGRESSIONS: number[][][] = [
  // Gymnopedie-inspired slow major7/minor7 nocturne
  [
    [0, 7, 11, 16, 19],
    [5, 12, 16, 21, 24],
    [2, 9, 12, 17, 21],
    [7, 11, 14, 19, 23],
  ],
  // Delicate chamber strings & harp: I -> vi -> IV -> I/5
  [
    [0, 4, 7, 12, 16],
    [9, 12, 16, 21, 24],
    [5, 9, 12, 17, 21],
    [7, 12, 16, 19, 24],
  ],
  // Impressionist Debussy-like sus2 / maj9
  [
    [0, 2, 7, 11, 14],
    [4, 7, 11, 14, 18],
    [9, 11, 16, 19, 23],
    [5, 7, 12, 16, 19],
  ],
  // Wistful minor nocturne: i -> VII -> VI -> Vsus4
  [
    [0, 3, 7, 12, 14],
    [10, 14, 17, 22, 26],
    [8, 12, 15, 20, 24],
    [7, 12, 14, 19, 22],
  ],
];

const AMBIENT_COSMIC_PROGRESSIONS: number[][][] = [
  // Floating Lydian starfield: Imaj9(#11) -> II/I -> vi9 -> IVmaj7
  [
    [0, 7, 11, 14, 18],
    [2, 9, 14, 18, 21],
    [9, 12, 16, 19, 23],
    [5, 12, 16, 19, 24],
  ],
  // Deep ocean / orbital drift: open suspended intervals
  [
    [0, 7, 14, 19, 24],
    [5, 12, 19, 21, 26],
    [7, 14, 19, 23, 28],
    [2, 9, 14, 19, 21],
  ],
  // Warm crystal shimmer: Imaj7 -> Vadd9 -> vi11 -> IVmaj9
  [
    [0, 4, 11, 14, 19],
    [7, 11, 14, 18, 21],
    [9, 12, 14, 19, 23],
    [5, 9, 12, 16, 19],
  ],
  // Ethereal pentatonic cloud drift
  [
    [0, 7, 12, 16, 21],
    [4, 11, 16, 19, 23],
    [5, 12, 17, 21, 24],
    [7, 14, 19, 21, 26],
  ],
];

const SCALES_BY_STYLE: Record<EraBgmStyle, number[][]> = {
  chill_lofi: [
    [0, 2, 4, 7, 9, 11, 14],
    [0, 3, 5, 7, 10, 12, 14],
    [0, 2, 4, 7, 9, 12, 16],
  ],
  dungeon_synth: [
    [0, 2, 3, 5, 7, 9, 10, 12], // Dorian
    [0, 2, 3, 5, 7, 8, 10, 12], // Aeolian
    [0, 2, 3, 7, 8, 12, 14],    // Soft modal pentatonic
  ],
  quiet_classical: [
    [0, 2, 4, 5, 7, 9, 11, 12],
    [0, 2, 4, 7, 9, 11, 14, 16],
    [0, 2, 3, 5, 7, 8, 10, 12],
  ],
  ambient_cosmic: [
    [0, 2, 4, 6, 7, 9, 11, 12], // Lydian
    [0, 2, 4, 7, 9, 12, 14, 16],
    [0, 2, 5, 7, 9, 12, 14],
  ],
};

function hashEraId(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Deterministically builds a unique, strictly sleep-friendly musical profile
 * for any of the 50+ world eras based on its eraId and assigned BGM style.
 */
export function buildEraBgmProfile(eraId: string, style: EraBgmStyle): EraBgmProfile {
  const h = hashEraId(eraId || 'mythic_dawn_age');
  // Choose a warm, soothing root key (D3..B3 range: MIDI 50..59)
  const warmKeys = [48, 50, 52, 53, 55, 57, 50, 53, 55, 57];
  const rootMidi = warmKeys[h % warmKeys.length];

  const scales = SCALES_BY_STYLE[style];
  const melodyScale = scales[(h >>> 4) % scales.length];
  const variant = (h >>> 12) % 16;

  if (style === 'chill_lofi') {
    const prog = LOFI_PROGRESSIONS[(h >>> 8) % LOFI_PROGRESSIONS.length];
    return {
      eraId,
      style,
      styleLabel: ERA_BGM_STYLE_LABELS[style],
      rootMidi,
      progression: prog,
      melodyScale,
      barSec: 3.6 + ((h >>> 16) % 5) * 0.28, // 3.6s .. 4.72s per chord
      warmthHz: 1180 + ((h >>> 20) % 5) * 90, // 1180..1540 Hz warm Rhodes rolloff
      detuneCents: 3 + ((h >>> 24) % 4),
      melodyDensity: 0.55,
      hasSubDrone: false,
      hasShimmer: false,
      hasVinylAir: true,
      variant,
    };
  }

  if (style === 'dungeon_synth') {
    const prog = DUNGEON_SYNTH_PROGRESSIONS[(h >>> 8) % DUNGEON_SYNTH_PROGRESSIONS.length];
    return {
      eraId,
      style,
      styleLabel: ERA_BGM_STYLE_LABELS[style],
      rootMidi: Math.max(45, rootMidi - 2), // Slightly deeper warm medieval register
      progression: prog,
      melodyScale,
      barSec: 4.8 + ((h >>> 16) % 5) * 0.35, // 4.8s .. 6.2s slow cathedral swells
      warmthHz: 740 + ((h >>> 20) % 5) * 65, // 740..1000 Hz velvet analog pad
      detuneCents: 5 + ((h >>> 24) % 4),
      melodyDensity: 0.48,
      hasSubDrone: true,
      hasShimmer: false,
      hasVinylAir: false,
      variant,
    };
  }

  if (style === 'quiet_classical') {
    const prog = QUIET_CLASSICAL_PROGRESSIONS[(h >>> 8) % QUIET_CLASSICAL_PROGRESSIONS.length];
    return {
      eraId,
      style,
      styleLabel: ERA_BGM_STYLE_LABELS[style],
      rootMidi,
      progression: prog,
      melodyScale,
      barSec: 4.0 + ((h >>> 16) % 5) * 0.3, // 4.0s .. 5.2s rubato chamber feel
      warmthHz: 1320 + ((h >>> 20) % 5) * 95, // 1320..1700 Hz felt piano & harp warmth
      detuneCents: 2 + ((h >>> 24) % 3),
      melodyDensity: 0.65,
      hasSubDrone: false,
      hasShimmer: false,
      hasVinylAir: false,
      variant,
    };
  }

  // ambient_cosmic
  const prog = AMBIENT_COSMIC_PROGRESSIONS[(h >>> 8) % AMBIENT_COSMIC_PROGRESSIONS.length];
  return {
    eraId,
    style,
    styleLabel: ERA_BGM_STYLE_LABELS[style],
    rootMidi,
    progression: prog,
    melodyScale,
    barSec: 5.8 + ((h >>> 16) % 5) * 0.45, // 5.8s .. 7.6s floating cosmic breath
    warmthHz: 880 + ((h >>> 20) % 5) * 80, // 880..1200 Hz dreamy cosmic haze
    detuneCents: 4 + ((h >>> 24) % 5),
    melodyDensity: 0.42,
    hasSubDrone: true,
    hasShimmer: true,
    hasVinylAir: false,
    variant,
  };
}

interface CrossfadeSlot {
  gain: GainNode;
  vinylSource: AudioBufferSourceNode | null;
  vinylGain: GainNode | null;
}

/**
 * Sleep-friendly Procedural Web Audio BGM Synthesizer with smooth dual-slot crossfading
 * across World Eras. Supports 4 distinct calm styles:
 * - chill_lofi (warm Rhodes chords, soft bass, gentle vinyl air)
 * - dungeon_synth (velvet cathedral analog pads, modal flute/lute notes, soft drone)
 * - quiet_classical (felt piano / harp arpeggios, muted chamber string swells)
 * - ambient_cosmic (slow sine/triangle drones, soft distant starlight shimmer)
 */
export class EraBgmEngine {
  private ctx: AudioContext;
  private compressor: DynamicsCompressorNode;
  private dryBus: GainNode;
  private delayNode: DelayNode;
  private delayFeedback: GainNode;
  private delayFilter: BiquadFilterNode;
  private delayWet: GainNode;

  private slots: [CrossfadeSlot, CrossfadeSlot];
  private activeSlotIdx: 0 | 1 = 0;

  private currentProfile: EraBgmProfile;
  private running = false;
  private nightMode = false;
  private barIndex = 0;
  private stepTimer: number | null = null;
  private vinylBuffer: AudioBuffer | null = null;

  constructor(ctx: AudioContext, destination: AudioNode, initialEraId = 'mythic_dawn_age', initialStyle: EraBgmStyle = 'dungeon_synth') {
    this.ctx = ctx;
    this.currentProfile = buildEraBgmProfile(initialEraId, initialStyle);

    // Gentle mastering compressor to guarantee low dynamic range & zero sudden spikes
    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -16;
    this.compressor.knee.value = 24;
    this.compressor.ratio.value = 3;
    this.compressor.attack.value = 0.08;
    this.compressor.release.value = 0.45;
    this.compressor.connect(destination);

    this.dryBus = ctx.createGain();
    this.dryBus.gain.value = 0.85;
    this.dryBus.connect(this.compressor);

    // Soft dreamy hall/tape delay wash (heavily low-passed in the feedback loop)
    this.delayNode = ctx.createDelay(1.5);
    this.delayNode.delayTime.value = 0.44;
    this.delayFilter = ctx.createBiquadFilter();
    this.delayFilter.type = 'lowpass';
    this.delayFilter.frequency.value = 1050;
    this.delayFilter.Q.value = 0.5;
    this.delayFeedback = ctx.createGain();
    this.delayFeedback.gain.value = 0.34;
    this.delayWet = ctx.createGain();
    this.delayWet.gain.value = 0.36;

    this.delayNode.connect(this.delayFilter);
    this.delayFilter.connect(this.delayFeedback);
    this.delayFeedback.connect(this.delayNode);
    this.delayFilter.connect(this.delayWet);
    this.delayWet.connect(this.compressor);

    const makeSlot = (initialGain: number): CrossfadeSlot => {
      const g = ctx.createGain();
      g.gain.value = initialGain;
      g.connect(this.dryBus);
      g.connect(this.delayNode);
      return { gain: g, vinylSource: null, vinylGain: null };
    };

    this.slots = [makeSlot(0.0001), makeSlot(0.0001)];
    this.vinylBuffer = this.createSoftVinylBuffer(4.0);
  }

  private createSoftVinylBuffer(durationSec: number): AudioBuffer | null {
    try {
      const sr = this.ctx.sampleRate;
      const len = Math.max(1, Math.floor(sr * durationSec));
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.994 * b0 + w * 0.022;
        b1 = 0.97 * b1 + w * 0.02;
        // Occasional ultra-gentle warm vinyl dust tick (extremely soft, never jarring)
        const dust = Math.random() < 0.00012 ? (Math.random() * 2 - 1) * 0.06 : 0;
        data[i] = Math.max(-0.5, Math.min(0.5, (b0 + b1) * 0.9 + dust));
      }
      // Seamless loop crossfade
      const fade = Math.min(Math.floor(sr * 0.25), Math.floor(len * 0.2));
      for (let i = 0; i < fade; i++) {
        const t = i / fade;
        const tail = len - fade + i;
        data[tail] = data[tail] * (1 - t) + data[i] * t;
      }
      return buf;
    } catch {
      return null;
    }
  }

  public getProfile(): EraBgmProfile {
    return this.currentProfile;
  }

  public setNightMode(enabled: boolean): void {
    this.nightMode = enabled;
    const now = this.ctx.currentTime;
    this.delayFilter.frequency.setTargetAtTime(enabled ? 780 : 1080, now, 0.8);
  }

  public start(): void {
    if (this.running) return;
    this.running = true;
    const now = this.ctx.currentTime;
    const active = this.slots[this.activeSlotIdx];
    active.gain.gain.cancelScheduledValues(now);
    active.gain.gain.setTargetAtTime(1.0, now, 0.9);
    this.syncSlotVinyl(this.activeSlotIdx, this.currentProfile.hasVinylAir);
    this.scheduleCurrentBarAndNext();
  }

  public stop(): void {
    this.running = false;
    if (this.stepTimer !== null) {
      window.clearTimeout(this.stepTimer);
      this.stepTimer = null;
    }
    const now = this.ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const slot = this.slots[i];
      slot.gain.gain.cancelScheduledValues(now);
      slot.gain.gain.setTargetAtTime(0.0001, now, 0.4);
      this.stopSlotVinyl(i as 0 | 1);
    }
  }

  /**
   * Smoothly crossfades to a new era's procedural BGM profile.
   */
  public setEra(eraId: string, style: EraBgmStyle): void {
    const nextProfile = buildEraBgmProfile(eraId, style);
    if (this.currentProfile.eraId === nextProfile.eraId && this.currentProfile.style === nextProfile.style) {
      return;
    }

    this.currentProfile = nextProfile;
    this.barIndex = 0;

    if (!this.running) {
      return;
    }

    const now = this.ctx.currentTime;
    const oldIdx = this.activeSlotIdx;
    const newIdx: 0 | 1 = oldIdx === 0 ? 1 : 0;
    this.activeSlotIdx = newIdx;

    // Crossfade out outgoing slot over ~2.8s
    const oldSlot = this.slots[oldIdx];
    oldSlot.gain.gain.cancelScheduledValues(now);
    oldSlot.gain.gain.setTargetAtTime(0.0001, now, 0.85);
    this.stopSlotVinyl(oldIdx, 2.2);

    // Crossfade in incoming slot over ~2.8s
    const newSlot = this.slots[newIdx];
    newSlot.gain.gain.cancelScheduledValues(now);
    newSlot.gain.gain.setValueAtTime(Math.max(0.0001, newSlot.gain.gain.value), now);
    newSlot.gain.gain.setTargetAtTime(1.0, now, 0.85);
    this.syncSlotVinyl(newIdx, nextProfile.hasVinylAir);

    // Restart bar scheduler cleanly for the new era
    if (this.stepTimer !== null) {
      window.clearTimeout(this.stepTimer);
      this.stepTimer = null;
    }
    this.scheduleCurrentBarAndNext();
  }

  private syncSlotVinyl(slotIdx: 0 | 1, enable: boolean): void {
    const slot = this.slots[slotIdx];
    if (!enable) {
      this.stopSlotVinyl(slotIdx);
      return;
    }
    if (slot.vinylSource || !this.vinylBuffer) return;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.vinylBuffer;
      src.loop = true;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 900;
      bp.Q.value = 0.6;

      const g = this.ctx.createGain();
      g.gain.value = 0.0001;
      g.gain.setTargetAtTime(0.022, this.ctx.currentTime, 1.2);

      src.connect(bp);
      bp.connect(g);
      g.connect(slot.gain);
      src.start(0);

      slot.vinylSource = src;
      slot.vinylGain = g;
    } catch {
      // Ignore
    }
  }

  private stopSlotVinyl(slotIdx: 0 | 1, fadeSec = 0.6): void {
    const slot = this.slots[slotIdx];
    if (!slot.vinylSource) return;
    const src = slot.vinylSource;
    const g = slot.vinylGain;
    slot.vinylSource = null;
    slot.vinylGain = null;
    try {
      const now = this.ctx.currentTime;
      if (g) {
        g.gain.setTargetAtTime(0.0001, now, Math.max(0.15, fadeSec * 0.35));
      }
      src.stop(now + fadeSec + 0.1);
    } catch {
      // Ignore
    }
  }

  private scheduleCurrentBarAndNext(): void {
    if (!this.running) return;
    const profile = this.currentProfile;
    const slot = this.slots[this.activeSlotIdx];

    if (this.ctx.state === 'running' && (typeof document === 'undefined' || !document.hidden)) {
      this.playBar(profile, slot.gain, this.barIndex);
      this.barIndex = (this.barIndex + 1) % profile.progression.length;
    }

    // Slight organic rubato drift for classical & ambient so it breathes naturally
    const rubato =
      profile.style === 'quiet_classical'
        ? (Math.random() - 0.5) * 0.22
        : profile.style === 'ambient_cosmic'
          ? (Math.random() - 0.5) * 0.3
          : 0;
    const nextMs = Math.max(2200, Math.round((profile.barSec + rubato) * 1000));
    this.stepTimer = window.setTimeout(() => {
      this.stepTimer = null;
      this.scheduleCurrentBarAndNext();
    }, nextMs);
  }

  private getEffectiveCutoff(baseHz: number): number {
    return this.nightMode ? Math.max(420, baseHz * 0.64) : baseHz;
  }

  private playBar(profile: EraBgmProfile, out: GainNode, barIdx: number): void {
    const now = this.ctx.currentTime + 0.05;
    const chord = profile.progression[barIdx % profile.progression.length];
    const barDur = profile.barSec;

    if (profile.style === 'chill_lofi') {
      this.playChillLofiBar(profile, out, chord, now, barDur, barIdx);
    } else if (profile.style === 'dungeon_synth') {
      this.playDungeonSynthBar(profile, out, chord, now, barDur, barIdx);
    } else if (profile.style === 'quiet_classical') {
      this.playQuietClassicalBar(profile, out, chord, now, barDur, barIdx);
    } else {
      this.playAmbientCosmicBar(profile, out, chord, now, barDur, barIdx);
    }
  }

  /** Warm Rhodes / electric piano chords, mellow sub-bass, sleepy pentatonic melody */
  private playChillLofiBar(
    profile: EraBgmProfile,
    out: GainNode,
    chord: number[],
    t0: number,
    barDur: number,
    barIdx: number
  ): void {
    const cutoff = this.getEffectiveCutoff(profile.warmthHz);

    // 1. Mellow sine sub-bass on root
    const bassFreq = midiToFreq(profile.rootMidi + chord[0] - 12);
    this.spawnWarmVoice({
      out,
      freq: bassFreq,
      type: 'sine',
      startTime: t0,
      attack: 0.16,
      sustain: barDur * 0.65,
      release: 1.1,
      peakGain: 0.12,
      cutoffHz: Math.min(340, cutoff),
    });

    // 2. Warm Rhodes chord (staggered soft roll like fingers on keys)
    chord.forEach((semi, idx) => {
      const f = midiToFreq(profile.rootMidi + semi);
      const stagger = idx * 0.045;
      // Fundamental warm sine
      this.spawnWarmVoice({
        out,
        freq: f,
        type: 'sine',
        startTime: t0 + stagger,
        attack: 0.055,
        sustain: barDur * 0.55,
        release: 1.6,
        peakGain: 0.055,
        cutoffHz: cutoff,
        detuneCents: (idx % 2 === 0 ? 1 : -1) * profile.detuneCents,
      });
      // Soft Rhodes bell overtone (2x harmonic, faster decay)
      this.spawnWarmVoice({
        out,
        freq: f * 2,
        type: 'sine',
        startTime: t0 + stagger,
        attack: 0.025,
        sustain: 0.12,
        release: 0.9,
        peakGain: 0.011,
        cutoffHz: cutoff * 0.9,
      });
    });

    // 3. Soft gentle Rhodes re-articulation halfway through the bar (very subtle sway)
    if (barIdx % 2 === 1 && chord.length >= 3) {
      const midT = t0 + barDur * 0.52;
      for (let i = 1; i < Math.min(4, chord.length); i++) {
        const f = midiToFreq(profile.rootMidi + chord[i]);
        this.spawnWarmVoice({
          out,
          freq: f,
          type: 'sine',
          startTime: midT + i * 0.04,
          attack: 0.07,
          sustain: barDur * 0.25,
          release: 1.3,
          peakGain: 0.032,
          cutoffHz: cutoff * 0.85,
        });
      }
    }

    // 4. Sparse sleepy upper-register Rhodes melody (1–2 gentle notes)
    const noteCount = (barIdx + profile.variant) % 3 === 0 ? 2 : 1;
    for (let n = 0; n < noteCount; n++) {
      if (Math.random() > profile.melodyDensity + 0.2) continue;
      const deg = profile.melodyScale[(barIdx * 3 + n * 2 + profile.variant) % profile.melodyScale.length];
      const f = midiToFreq(profile.rootMidi + 12 + deg);
      const offset = n === 0 ? barDur * 0.28 : barDur * 0.68;
      this.spawnWarmVoice({
        out,
        freq: f,
        type: 'sine',
        startTime: t0 + offset,
        attack: 0.06,
        sustain: 0.25,
        release: 1.8,
        peakGain: 0.034,
        cutoffHz: cutoff,
      });
    }
  }

  /** Velvet cathedral / medieval analog pad, deep warm drone, soft modal flute notes */
  private playDungeonSynthBar(
    profile: EraBgmProfile,
    out: GainNode,
    chord: number[],
    t0: number,
    barDur: number,
    barIdx: number
  ): void {
    const cutoff = this.getEffectiveCutoff(profile.warmthHz);

    // 1. Deep cathedral drone on root + fifth
    if (profile.hasSubDrone) {
      const rootF = midiToFreq(profile.rootMidi + chord[0] - 12);
      this.spawnWarmVoice({
        out,
        freq: rootF,
        type: 'sine',
        startTime: t0,
        attack: 1.5,
        sustain: barDur * 0.55,
        release: 2.6,
        peakGain: 0.095,
        cutoffHz: 260,
      });
    }

    // 2. Lush warm analog pad (detuned triangle + sine layers, very slow breathing envelope)
    chord.slice(0, 4).forEach((semi, idx) => {
      const f = midiToFreq(profile.rootMidi + semi);
      this.spawnWarmVoice({
        out,
        freq: f,
        type: 'triangle',
        startTime: t0 + idx * 0.09,
        attack: 1.45,
        sustain: barDur * 0.45,
        release: 2.8,
        peakGain: 0.034,
        cutoffHz: cutoff,
        detuneCents: -profile.detuneCents,
      });
      this.spawnWarmVoice({
        out,
        freq: f,
        type: 'sine',
        startTime: t0 + idx * 0.09,
        attack: 1.6,
        sustain: barDur * 0.45,
        release: 2.9,
        peakGain: 0.036,
        cutoffHz: cutoff,
        detuneCents: profile.detuneCents,
      });
    });

    // 3. Soft contemplative medieval flute / recorder motif (gentle vibrato)
    const steps = (barIdx + profile.variant) % 2 === 0 ? [0.22, 0.58] : [0.36];
    steps.forEach((frac, idx) => {
      const deg = profile.melodyScale[(barIdx * 2 + idx * 3 + profile.variant) % profile.melodyScale.length];
      const f = midiToFreq(profile.rootMidi + 12 + deg);
      this.spawnWarmVoice({
        out,
        freq: f,
        type: 'sine',
        startTime: t0 + barDur * frac,
        attack: 0.35,
        sustain: 0.75,
        release: 2.1,
        peakGain: 0.032,
        cutoffHz: cutoff * 1.1,
        vibratoHz: 4.1,
        vibratoDepthHz: 2.2,
      });
    });
  }

  /** Delicate harp / felt-piano arpeggios over soft chamber string swells */
  private playQuietClassicalBar(
    profile: EraBgmProfile,
    out: GainNode,
    chord: number[],
    t0: number,
    barDur: number,
    barIdx: number
  ): void {
    const cutoff = this.getEffectiveCutoff(profile.warmthHz);

    // 1. Soft chamber strings pad underneath
    [chord[0], chord[Math.min(2, chord.length - 1)]].forEach((semi, idx) => {
      const f = midiToFreq(profile.rootMidi + semi);
      this.spawnWarmVoice({
        out,
        freq: f,
        type: 'triangle',
        startTime: t0,
        attack: 1.6,
        sustain: barDur * 0.45,
        release: 2.4,
        peakGain: idx === 0 ? 0.038 : 0.026,
        cutoffHz: Math.min(780, cutoff),
        detuneCents: idx === 0 ? -3 : 3,
      });
    });

    // 2. Delicate felt-piano / harp arpeggio across the bar
    const arpOrder =
      profile.variant % 3 === 0
        ? [0, 1, 2, 3, 2, 1]
        : profile.variant % 3 === 1
          ? [0, 2, 1, 3, 4, 2]
          : [0, 1, 3, 2, 4, 3];
    const stepDur = barDur / arpOrder.length;

    arpOrder.forEach((chordPos, idx) => {
      const semi = chord[chordPos % chord.length];
      const octBoost = idx >= 4 && chord.length < 5 ? 12 : 0;
      const f = midiToFreq(profile.rootMidi + semi + octBoost);
      const jitter = (Math.random() - 0.5) * 0.035; // gentle human rubato
      const start = Math.max(t0, t0 + idx * stepDur + jitter);

      // Felt-muted piano/harp fundamental
      this.spawnWarmVoice({
        out,
        freq: f,
        type: 'sine',
        startTime: start,
        attack: 0.045,
        sustain: 0.14,
        release: 2.3,
        peakGain: idx === 0 ? 0.052 : 0.038,
        cutoffHz: cutoff,
      });
      // Delicate harp/celesta harmonic overtone
      this.spawnWarmVoice({
        out,
        freq: f * 2,
        type: 'triangle',
        startTime: start,
        attack: 0.03,
        sustain: 0.06,
        release: 1.0,
        peakGain: 0.009,
        cutoffHz: cutoff * 0.85,
      });
    });

    // 3. Occasional tender high nocturne melody note
    if ((barIdx + profile.variant) % 2 === 0) {
      const deg = profile.melodyScale[(barIdx * 3 + profile.variant) % profile.melodyScale.length];
      const f = midiToFreq(profile.rootMidi + 12 + deg);
      this.spawnWarmVoice({
        out,
        freq: f,
        type: 'sine',
        startTime: t0 + barDur * 0.5,
        attack: 0.08,
        sustain: 0.28,
        release: 2.5,
        peakGain: 0.032,
        cutoffHz: cutoff,
      });
    }
  }

  /** Warm sine/triangle harmonic drones with soft starlight shimmer */
  private playAmbientCosmicBar(
    profile: EraBgmProfile,
    out: GainNode,
    chord: number[],
    t0: number,
    barDur: number,
    barIdx: number
  ): void {
    const cutoff = this.getEffectiveCutoff(profile.warmthHz);

    // 1. Deep enveloping sub-drone
    const subF = midiToFreq(profile.rootMidi + chord[0] - 12);
    this.spawnWarmVoice({
      out,
      freq: subF,
      type: 'sine',
      startTime: t0,
      attack: 2.0,
      sustain: barDur * 0.55,
      release: 3.2,
      peakGain: 0.09,
      cutoffHz: 280,
    });

    // 2. Slow-beating warm harmonic cloud
    chord.slice(0, 4).forEach((semi, idx) => {
      const f = midiToFreq(profile.rootMidi + semi);
      this.spawnWarmVoice({
        out,
        freq: f,
        type: idx % 2 === 0 ? 'sine' : 'triangle',
        startTime: t0 + idx * 0.28,
        attack: 2.1,
        sustain: barDur * 0.48,
        release: 3.4,
        peakGain: 0.034,
        cutoffHz: cutoff,
        detuneCents: (idx % 2 === 0 ? 1 : -1) * (profile.detuneCents + 2),
      });
    });

    // 3. Soft distant shimmer notes drifting in upper octave
    if (profile.hasShimmer) {
      const shimmerSlots = [0.24, 0.66];
      shimmerSlots.forEach((frac, idx) => {
        if (Math.random() > 0.72) return;
        const deg = profile.melodyScale[(barIdx * 2 + idx * 3 + profile.variant) % profile.melodyScale.length];
        const f = midiToFreq(profile.rootMidi + 24 + deg);
        this.spawnWarmVoice({
          out,
          freq: f,
          type: 'sine',
          startTime: t0 + barDur * frac,
          attack: 0.55,
          sustain: 0.4,
          release: 3.2,
          peakGain: 0.015,
          cutoffHz: Math.min(1800, cutoff * 1.45),
        });
      });
    }
  }

  private spawnWarmVoice(opts: {
    out: GainNode;
    freq: number;
    type: OscillatorType;
    startTime: number;
    attack: number;
    sustain: number;
    release: number;
    peakGain: number;
    cutoffHz: number;
    detuneCents?: number;
    vibratoHz?: number;
    vibratoDepthHz?: number;
  }): void {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = opts.type;
    osc.frequency.setValueAtTime(opts.freq, opts.startTime);
    if (opts.detuneCents) {
      osc.detune.setValueAtTime(opts.detuneCents, opts.startTime);
    }

    let lfo: OscillatorNode | null = null;
    if (opts.vibratoHz && opts.vibratoDepthHz) {
      lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(opts.vibratoHz, opts.startTime);
      lfoGain.gain.setValueAtTime(opts.vibratoDepthHz, opts.startTime);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
    }

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(opts.cutoffHz, opts.startTime);
    lp.Q.value = 0.55;

    const t0 = opts.startTime;
    const tPeak = t0 + opts.attack;
    const tRel = tPeak + opts.sustain;
    const tEnd = tRel + opts.release;

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(Math.max(0.0005, opts.peakGain), tPeak);
    gain.gain.setValueAtTime(Math.max(0.0005, opts.peakGain * 0.85), tRel);
    gain.gain.exponentialRampToValueAtTime(0.0001, tEnd);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(opts.out);

    osc.start(t0);
    osc.stop(tEnd + 0.05);
    if (lfo) {
      lfo.start(t0);
      lfo.stop(tEnd + 0.05);
    }
  }
}

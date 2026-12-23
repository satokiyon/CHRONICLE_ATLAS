export type BiomeType =
  | 'deep_ocean'
  | 'shallow_ocean'
  | 'coast'
  | 'fertile_basin'
  | 'plains'
  | 'forest'
  | 'desert'
  | 'wasteland'
  | 'hills'
  | 'mountain'
  | 'snow_peak';

export type CivGenre = 'historical' | 'fantasy' | 'scifi';

export type MapIconKind = 'capital' | 'fantasy' | 'scifi';

export type EraStatus =
  | '黎明'
  | '興隆'
  | '黄金期'
  | '安定期'
  | '停滞'
  | '衰退'
  | '戦乱'
  | '共闘'
  | '支配下'
  | '滅亡';

export type DiplomacyState = 'neutral' | 'trade' | 'ally' | 'rival' | 'war';

export type EventCategory =
  | 'world_era'
  | 'war'
  | 'growth'
  | 'industry_primary'
  | 'industry_secondary'
  | 'industry_tertiary'
  | 'industry_quaternary'
  | 'economy_politics'
  | 'revolution_decline'
  | 'invention'
  | 'academia_culture'
  | 'folklore_occult'
  | 'religion_art'
  | 'science_magic'
  | 'tragedy_comedy'
  | 'hero_betrayal'
  | 'evolution'
  | 'diplomacy'
  | 'global_crisis';

export type IndustrySector = 'primary' | 'secondary' | 'tertiary' | 'quaternary';

export const EVENT_CATEGORY_LABELS: Record<EventCategory, string> = {
  world_era: '時代の幕開け・終焉',
  war: '戦争・闘争',
  growth: '建国・発展',
  industry_primary: '第一次産業',
  industry_secondary: '第二次産業',
  industry_tertiary: '第三次産業',
  industry_quaternary: '第四次産業',
  economy_politics: '経済・政治学',
  revolution_decline: '革命・分裂・衰退',
  invention: '発明・兵器工学',
  academia_culture: '学術・文学・歴史',
  folklore_occult: '伝説・神話・伝承・民俗',
  religion_art: '宗教・芸術',
  science_magic: '科学・工学・魔法',
  tragedy_comedy: '悲劇・喜劇',
  hero_betrayal: '偉人・裏切り',
  evolution: '生物進化・異変',
  diplomacy: '外交・同盟・統合',
  global_crisis: '世界的脅威・共闘',
};

export const EVENT_CATEGORY_COLORS: Record<EventCategory, string> = {
  world_era: '#8f6224',
  war: '#a63429',
  growth: '#2e6f4e',
  industry_primary: '#4d7c3f',
  industry_secondary: '#8c552b',
  industry_tertiary: '#2d7873',
  industry_quaternary: '#3f5894',
  economy_politics: '#2b6e58',
  revolution_decline: '#9e3a2e',
  invention: '#1f7a7a',
  academia_culture: '#435e8a',
  folklore_occult: '#6d437a',
  religion_art: '#8a528a',
  science_magic: '#2c688a',
  tragedy_comedy: '#b06d27',
  hero_betrayal: '#b5862e',
  evolution: '#3e7a48',
  diplomacy: '#4a6b82',
  global_crisis: '#7a2255',
};

export type EventFilterGroupId =
  | 'military'
  | 'politics'
  | 'industry'
  | 'heroes'
  | 'culture'
  | 'crisis_era';

export interface EventFilterGroupDef {
  id: EventFilterGroupId;
  label: string;
  shortLabel: string;
  icon: string;
  color: string;
  description: string;
  categories: EventCategory[];
  includePersonTagged?: boolean;
}

export const ALL_EVENT_CATEGORIES: EventCategory[] = [
  'world_era',
  'war',
  'growth',
  'industry_primary',
  'industry_secondary',
  'industry_tertiary',
  'industry_quaternary',
  'economy_politics',
  'revolution_decline',
  'invention',
  'academia_culture',
  'folklore_occult',
  'religion_art',
  'science_magic',
  'tragedy_comedy',
  'hero_betrayal',
  'evolution',
  'diplomacy',
  'global_crisis',
];

export const EVENT_FILTER_GROUPS: EventFilterGroupDef[] = [
  {
    id: 'military',
    label: '軍事・戦乱',
    shortLabel: '軍事',
    icon: '⚔',
    color: '#a63429',
    description: '戦争・闘争、革命・分裂・衰退',
    categories: ['war', 'revolution_decline'],
  },
  {
    id: 'politics',
    label: '政治・外交',
    shortLabel: '政治',
    icon: '🏛',
    color: '#2b6e58',
    description: '建国・発展、外交・同盟・統合、経済・政治学',
    categories: ['growth', 'diplomacy', 'economy_politics'],
  },
  {
    id: 'industry',
    label: '産業・経済',
    shortLabel: '産業',
    icon: '⚒',
    color: '#4d7c3f',
    description: '第一次〜第四次産業の発展',
    categories: [
      'industry_primary',
      'industry_secondary',
      'industry_tertiary',
      'industry_quaternary',
    ],
  },
  {
    id: 'heroes',
    label: '偉人・人物',
    shortLabel: '偉人',
    icon: '★',
    color: '#b5862e',
    description: '英雄・奇才・天才の登場、裏切り、悲劇・喜劇、人物イベント',
    categories: ['hero_betrayal', 'tragedy_comedy'],
    includePersonTagged: true,
  },
  {
    id: 'culture',
    label: '文化・宗教・学術',
    shortLabel: '文化',
    icon: '📖',
    color: '#435e8a',
    description: '学術・文学、宗教・芸術、伝説・神話・伝承・民俗、科学・魔法・発明',
    categories: ['academia_culture', 'religion_art', 'folklore_occult', 'science_magic', 'invention'],
  },
  {
    id: 'crisis_era',
    label: '脅威・異変・時代',
    shortLabel: '脅威・時代',
    icon: '☄',
    color: '#7a2255',
    description: '時代の幕開け・終焉、世界的脅威・共闘、生物進化・異変',
    categories: ['world_era', 'global_crisis', 'evolution'],
  },
];

export interface EventFilterPresetDef {
  id: string;
  label: string;
  groups: EventFilterGroupId[];
}

export const EVENT_FILTER_PRESETS: EventFilterPresetDef[] = [
  { id: 'all', label: 'すべて', groups: ['military', 'politics', 'industry', 'heroes', 'culture', 'crisis_era'] },
  { id: 'military_politics', label: '軍事・政治', groups: ['military', 'politics'] },
  { id: 'industry', label: '産業フォーカス', groups: ['industry'] },
  { id: 'heroes', label: '英雄のみ', groups: ['heroes'] },
  { id: 'culture', label: '文化・学術', groups: ['culture'] },
  { id: 'crisis_era', label: '脅威・時代', groups: ['crisis_era'] },
];

export function categoriesForFilterGroups(groups: EventFilterGroupId[]): EventCategory[] {
  const set = new Set<EventCategory>();
  for (const gid of groups) {
    const def = EVENT_FILTER_GROUPS.find((g) => g.id === gid);
    if (def) {
      for (const c of def.categories) set.add(c);
    }
  }
  return [...set];
}

export function matchesEventFilter(
  ev: ChronicleEvent,
  enabledCategories: ReadonlySet<EventCategory>
): boolean {
  if (enabledCategories.has(ev.category)) return true;
  if (ev.personId && enabledCategories.has('hero_betrayal')) return true;
  return false;
}


export type GlobalThreatKind =
  | 'pandemic'
  | 'demon_lord'
  | 'alien_invasion'
  | 'subterranean_invasion'
  | 'ancient_leviathan'
  | 'astral_cataclysm';

export type GlobalCrisisStage = 'outbreak' | 'spreading' | 'coalition' | 'climax' | 'domination';

export type GlobalCrisisOutcomeKind =
  | 'coalition_victory'
  | 'destroy_origin'
  | 'found_nation'
  | 'temporary_domination';

export type CrisisCoercionKind = 'tribute' | 'puppet_rule' | 'conversion';

export const CRISIS_COERCION_LABELS: Record<CrisisCoercionKind, string> = {
  tribute: '朝貢・資源搾取',
  puppet_rule: '傀儡統治・占領',
  conversion: '思想・信仰の強制改宗',
};

export interface ActiveGlobalCrisis {
  id: string;
  kind: GlobalThreatKind;
  stage: GlobalCrisisStage;
  plannedOutcome: GlobalCrisisOutcomeKind;
  coercionKind?: CrisisCoercionKind;
  title: string;
  threatName: string;
  originLocationName: string;
  originNationId: string | null;
  originNationName: string | null;
  epicenterGx: number;
  epicenterGy: number;
  epicenterX: number;
  epicenterY: number;
  spreadRadius: number;
  maxRadius: number;
  threatLevel: number;
  startYear: number;
  durationYears: number;
  progress: number;
  severity: number;
  color: string;
  icon: string;
  affectedNationIds: string[];
  affectedNationNames: string[];
  coalitionNationIds: string[];
  coalitionNationNames: string[];
  subjugatedNationIds: string[];
  subjugatedNationNames: string[];
  dominationStartedYear: number | null;
  dominationDurationYears: number;
  dominationPulseCount: number;
  originDestroyed: boolean;
  foundedNationId: string | null;
  foundedNationName: string | null;
  reluctantNationId: string | null;
  reluctantNationName: string | null;
  leaderPersonId: string | null;
  leaderPersonName: string | null;
  previousRelations: Array<{ aId: string; bId: string; prev: DiplomacyState }>;
  keywords: string[];
  coalitionView: string;
  rivalOrThreatView: string;
  midpointTriggered: boolean;
  coalitionFormedYear: number | null;
  scarredCells: number;
  abandonedCells: number;
  populationLost: number;
  fallenNationNames: string[];
  lastScarRadiusCells: number;
}

export type WorldWarStage = 'spark' | 'escalation' | 'total_war' | 'climax';

export interface ActiveWorldWar {
  id: string;
  name: string;
  stage: WorldWarStage;
  sparkCause: string;
  sparkNationAId: string;
  sparkNationAName: string;
  sparkNationBId: string;
  sparkNationBName: string;
  mode: 'two_blocs' | 'multipolar';
  blocAName: string;
  blocBName: string;
  blocAIds: string[];
  blocBIds: string[];
  participantIds: string[];
  startYear: number;
  proclaimedGlobalYear: number | null;
  durationYears: number;
  progress: number;
  escalationStepsDone: number;
  warExhaustion: number;
  cellsShifted: number;
  populationLost: number;
  scarredCells: number;
  epicenterX: number;
  epicenterY: number;
  frontlines: Array<{ x: number; y: number; color: string }>;
  midpointTriggered: boolean;
}

export const GENRE_LABELS: Record<CivGenre, string> = {
  historical: '歴史系',
  fantasy: 'ファンタジー',
  scifi: 'SF・魔導技術',
};

export interface CivArchetype {
  id: string;
  label: string;
  genre: CivGenre;
  iconKind: MapIconKind;
  preferredBiomes: BiomeType[];
  expansionBias: number;
  techBias: number;
  magicBias: number;
  cultureBias: number;
  militaryBias: number;
  economyBias: number;
  politicsBias: number;
  nameSuffixes: string[];
  mottoList: string[];
}

export interface City {
  id: string;
  name: string;
  nationId: string;
  gx: number;
  gy: number;
  x: number;
  y: number;
  population: number;
  isCapital: boolean;
  foundedYear: number;
  tier: 1 | 2 | 3;
  hasRiver: boolean;
}

export type HeroBookStyle =
  | 'classic'
  | 'humor'
  | 'horror'
  | 'riddle'
  | 'tall_tale'
  | 'archaic'
  | 'bullet_list'
  | 'diary'
  | 'disciple'
  | 'historian'
  | 'cryptic';

export interface BookChapter {
  year: number;
  chapterTitle: string;
  prose: string;
  rivalFootnote: string;
}

export type HeroRoleCategory = 'hero' | 'maverick' | 'genius';

export const GREAT_PERSON_CLASS_LABELS: Record<HeroRoleCategory, '英雄' | '奇才' | '天才'> = {
  hero: '英雄',
  maverick: '奇才',
  genius: '天才',
};

export const HERO_ROLE_CATEGORY_LABELS: Record<HeroRoleCategory, string> = {
  hero: '英雄（国家・軍事）',
  maverick: '奇才（宗教・芸術）',
  genius: '天才（科学・魔導・他）',
};

export interface NotablePerson {
  id: string;
  name: string;
  title: string;
  role: string;
  nationId: string;
  nationName: string;
  eraName: string;
  turningPoint: string;
  episode: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  birthYear: number;
  deathYear: number | null;
  alive: boolean;
  fame: number;
  biography: string;
  mottoQuote: string;
  bookStyle?: HeroBookStyle;
  bookTitle: string;
  bookChapters: BookChapter[];
  rivalNationId: string | null;
  rivalNationName: string | null;
  color: string;
}

export type DiffusionDomain = 'religion' | 'culture' | 'music';
export type DiffusionVector = 'trade' | 'war';

export interface CulturalInfluenceRecord {
  domain: DiffusionDomain;
  trait: string;
  fromNationId: string;
  fromNationName: string;
  via: DiffusionVector;
  year: number;
  adopted: boolean;
}

export interface DiffusionWave {
  id: string;
  domain: DiffusionDomain;
  via: DiffusionVector;
  trait: string;
  fromNationId: string;
  toNationId: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  color: string;
  age: number;
  maxAge: number;
}

export interface NationHistoryPoint {
  year: number;
  power: number;
  population: number;
  techLevel: number;
  magicLevel: number;
  cultureLevel: number;
  militaryPower: number;
  economyLevel: number;
  politicsLevel: number;
}

export interface Nation {
  id: string;
  name: string;
  archetypeId: string;
  archetypeLabel: string;
  genre: CivGenre;
  iconKind: MapIconKind;
  color: string;
  fillRgba: string;
  borderColor: string;
  capitalId: string;
  cityIds: string[];
  territoryCount: number;
  centroidX: number;
  centroidY: number;
  population: number;
  techLevel: number;
  magicLevel: number;
  cultureLevel: number;
  militaryPower: number;
  economyLevel: number;
  politicsLevel: number;
  stability: number;
  eraStatus: EraStatus;
  alive: boolean;
  foundedYear: number;
  fallenYear: number | null;
  religion: string;
  artStyle: string;
  musicStyle: string;
  culturalInfluences: CulturalInfluenceRecord[];
  history: NationHistoryPoint[];
  motto: string;
  relations: Record<string, DiplomacyState>;
  warsWon: number;
  goldenAges: number;
  originCrisisKind?: GlobalThreatKind;
  originCrisisName?: string;
  formerNames?: Array<{ name: string; changedYear: number; reason: string }>;
  /** True while still an early settlement/civilization (集落/村/都市/文明) during Mythic Dawn */
  isEarlySettlement?: boolean;
  /** Cultural root stem shared between early settlement name and formal nation name */
  nameStem?: string;
  /** Planned formal nation name adopted upon statehood after the Mythic/Dawn era */
  plannedNationName?: string;
  /** Target year (at or shortly after Mythic Dawn ends) to proclaim formal statehood */
  statehoodTargetYear?: number;
  subjugatedBy?: {
    threatName: string;
    kind: GlobalThreatKind;
    coercionKind: CrisisCoercionKind;
    startYear: number;
  } | null;
  activeProhibition?: ActiveProhibition | null;
}

export type ProhibitionKind =
  | 'ban_magic'
  | 'ban_science'
  | 'ban_war'
  | 'ban_culture_art';

export const PROHIBITION_KIND_LABELS: Record<ProhibitionKind, string> = {
  ban_magic: '魔法禁止令',
  ban_science: '科学禁止令',
  ban_war: '不戦・戦争禁止令',
  ban_culture_art: '芸術・文化統制令',
};

export interface ActiveProhibition {
  id: string;
  kind: ProhibitionKind;
  title: string;
  shortLabel: string;
  icon: string;
  color: string;
  startYear: number;
  endYear: number;
  reason: string;
  effectSummary: string;
  backlashTriggered: boolean;
}

export type DeclineDomain = 'magic' | 'science' | 'industry' | 'culture' | 'art';

export interface ChronicleEvent {
  id: string;
  year: number;
  category: EventCategory;
  title: string;
  description: string;
  nationIds: string[];
  nationNames: string[];
  personId?: string;
  personName?: string;
  x: number;
  y: number;
  importance: 1 | 2 | 3;
  highlighted?: boolean;
  highlightReason?: string;
  tags?: string[];
  dualNote?: {
    leftLabel: string;
    leftText: string;
    rightLabel: string;
    rightText: string;
  };
}

export interface MapEffect {
  id: string;
  x: number;
  y: number;
  color: string;
  label?: string;
  age: number;
  maxAge: number;
  maxRadius: number;
  kind: 'ripple' | 'battle' | 'golden' | 'star' | 'crisis' | 'coalition';
}

export type TerrainCataclysmKind =
  | 'meteor'
  | 'nuke'
  | 'grand_magic'
  | 'flood'
  | 'volcano'
  | 'earthquake'
  | 'great_freeze'
  | 'mega_drought'
  | 'magnetic_storm'
  | 'mana_maelstrom'
  | 'miasma_eruption';

export interface SingularitySite {
  id: string;
  name: string;
  kind: TerrainCataclysmKind;
  categoryLabel: string;
  originYear: number;
  originEventId: string;
  gx: number;
  gy: number;
  x: number;
  y: number;
  radiusCells: number;
  color: string;
  icon: string;
  lore: string;
  ongoingEffectLabel: string;
  ongoingEffectSummary: string;
  affectedNationNames: string[];
  paramImpactSummary: string;
  terrainChangeSummary: string;
  auraBonus: {
    tech?: number;
    magic?: number;
    culture?: number;
    military?: number;
    economy?: number;
    politics?: number;
    stability?: number;
  };
}

export interface ScreenAtmosphereEvent {
  kind: 'cataclysm' | 'era_start' | 'era_end';
  cataclysmKind?: TerrainCataclysmKind;
  eraId?: string;
  eraName?: string;
  color: string;
  x: number;
  y: number;
  label: string;
}

export type RuinSiteKind = 'ruin' | 'dungeon' | 'legend_monument' | 'legend_ruin';

export type ExpeditionOutcomeKind =
  | 'lost_tech'
  | 'mythic_relic'
  | 'ancient_curse'
  | 'forgotten_lore';

export interface SealedRuinThreat {
  /** 封印された脅威の種別 */
  kind: GlobalThreatKind | 'cursed_blade' | 'ancient_miasma' | 'forbidden_magic';
  /** 封印されている存在の名前（例: 魔王名・呪われし魔剣名など） */
  threatName: string;
  /** 封印された年 */
  sealedYear: number;
  /** 封印の経緯・要約 */
  originSummary: string;
  /** 世界的危機として再臨し得るか */
  canReigniteGlobalCrisis: boolean;
}

export interface AncientRuin {
  id: string;
  siteKind: RuinSiteKind;
  name: string;
  formerNationId: string;
  formerNationName: string;
  formerGenre: CivGenre;
  formerReligion: string;
  formerArtStyle: string;
  formerMusicStyle: string;
  foundedYear: number;
  fallenYear: number;
  gx: number;
  gy: number;
  x: number;
  y: number;
  excavated: boolean;
  excavatedYear: number | null;
  excavatedByNationId: string | null;
  excavatedByNationName: string | null;
  relicTitle: string | null;
  bonusSummary: string | null;
  excavationProgress: number;
  color: string;
  /** 過去に悪いものを封印した遺跡の場合、その封印対象を記録（発掘時に整合性ある復活を起こす） */
  sealedThreat?: SealedRuinThreat;
  legendCategoryLabel?: string;
  legendEraName?: string;
  legendOriginStory?: string;
  legendQuote?: string;
  legendEventId?: string;
  legendTag?: string;
}

export interface DungeonExpedition {
  id: string;
  teamName: string;
  leaderName: string;
  nationId: string;
  nationName: string;
  nationColor: string;
  targetRuinId: string;
  targetRuinName: string;
  targetSiteKind: RuinSiteKind;
  startX: number;
  startY: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  phase: 'traveling' | 'exploring';
  progress: number; // 0..100
  startedYear: number;
}

export type MegastructureStatus = 'standing' | 'ruined' | 'destroyed';

export interface MegastructureEpisode {
  year: number;
  title: string;
  text: string;
}

export interface Megastructure {
  id: string;
  name: string;
  categoryLabel: string;
  nationId: string;
  nationName: string;
  cityName: string;
  gx: number;
  gy: number;
  x: number;
  y: number;
  builtYear: number;
  status: MegastructureStatus;
  ruinedYear: number | null;
  destroyedYear: number | null;
  fateSummary: string | null;
  architectNote: string;
  color: string;
  episodes: MegastructureEpisode[];
}

export type FocusTarget =
  | { type: 'nation'; id: string }
  | { type: 'person'; id: string }
  | { type: 'city'; id: string }
  | { type: 'ruin'; id: string }
  | { type: 'megastructure'; id: string }
  | { type: 'singularity'; id: string }
  | null;

export interface NarrationSpotlight {
  eventId: string;
  x: number;
  y: number;
  color: string;
  label: string;
  target: FocusTarget;
  zoom: number;
  threatKind?: 'global_crisis' | 'world_war';
  expeditionId?: string;
}

export interface TerrainPatchRecord {
  centerGx: number;
  centerGy: number;
  radiusCells: number;
  visual: string;
  seed: number;
}

export interface WorldMapData {
  seed: number;
  gridW: number;
  gridH: number;
  cellSize: number;
  worldW: number;
  worldH: number;
  elevation: Float32Array;
  moisture: Float32Array;
  temperature: Float32Array;
  riverFlow: Float32Array;
  biomes: BiomeType[];
  owner: Int16Array; // -1 for unowned, else nation numeric index
  rivers: Array<Array<{ gx: number; gy: number }>>;
  fertileSpots: Array<{ gx: number; gy: number; score: number }>;
  terrainCanvas: HTMLCanvasElement;
  terrainPatches: TerrainPatchRecord[];
}

export type NarrationVoicePresetId =
  | 'deep_male'
  | 'calm_female'
  | 'sleep_whisper'
  | 'historian'
  | 'midnight_dj';

export type TtsEngineId = 'chibi_tts' | 'browser' | 'google_cloud' | 'gemini' | 'aivisspeech';

export type ChibiTtsVoiceId = 'shizuka' | 'kasumi' | 'mio' | 'genbu' | 'oboro' | 'yamato';

export type ChibiTtsToneId = 'standard' | 'dignified' | 'gentle' | 'clear';

export type ChibiTtsLoadState = 'idle' | 'loading' | 'ready' | 'error' | 'unsupported';

export interface ChibiTtsStatus {
  supported: boolean;
  state: ChibiTtsLoadState;
  progress: number;
  lastError: string | null;
  availableVoices: string[];
}

export interface AivisSpeechStyleOption {
  speakerName: string;
  speakerUuid: string;
  styleId: number;
  styleName: string;
  label: string;
}

/** 'auto' または styleId の文字列表現（例: "888753760"） */
export type AivisSpeechSpeakerSelection = 'auto' | string;

/** AivisSpeech Engine パラメータのユーザー相対補正値（プリセット基準） */
export interface AivisSpeechUserAdjustments {
  /** 話速の倍率 (デフォルト: 1.0) */
  speedScale: number;
  /** テンポの緩急の倍率 (デフォルト: 1.0) */
  tempoDynamicsScale: number;
  /** 感情・抑揚の倍率 (デフォルト: 1.0) */
  intonationScale: number;
  /** 声高のオフセット (デフォルト: 0.0) */
  pitchScale: number;
  /** 声量（音量）の倍率 (デフォルト: 1.0) */
  volumeScale: number;
  /** 句読点の間の倍率 (デフォルト: 1.0) */
  pauseLengthScale: number;
  /** 開始無音のオフセット秒 (デフォルト: 0.0) */
  prePhonemeLength: number;
  /** 終了無音のオフセット秒 (デフォルト: 0.0) */
  postPhonemeLength: number;
}

export type GoogleCloudVoiceId =
  | 'ja-JP-Neural2-B'
  | 'ja-JP-Neural2-C'
  | 'ja-JP-Neural2-D'
  | 'ja-JP-Wavenet-A'
  | 'ja-JP-Wavenet-B'
  | 'ja-JP-Wavenet-C'
  | 'ja-JP-Wavenet-D'
  | 'ja-JP-Standard-A'
  | 'ja-JP-Standard-B'
  | 'ja-JP-Standard-C'
  | 'ja-JP-Standard-D';

export type GoogleCloudVoiceSelection = 'auto' | GoogleCloudVoiceId;

export const TTS_ENGINE_LABELS: Record<TtsEngineId, string> = {
  chibi_tts: 'chibi-tts (内蔵AI)',
  browser: 'ブラウザ標準',
  google_cloud: 'Google Cloud TTS',
  gemini: 'Gemini TTS',
  aivisspeech: 'AivisSpeech (ローカル)',
};

export type MiracleTarget =
  | { type: 'nation'; id: string }
  | { type: 'person'; id: string };

export interface DivineMiracleChoice {
  id: string;
  kind: string;
  target: MiracleTarget;
  targetName: string;
  icon: string;
  tag: string;
  title: string;
  description: string;
  effectSummary: string;
  accentColor: string;
}

export const MYTHIC_DAWN_END_YEAR_MIN = 200;
export const MYTHIC_DAWN_END_YEAR_MAX = 700;
export const MYTHIC_DAWN_END_YEAR = 700;

export type EraBgmStyle =
  | 'chill_lofi'
  | 'dungeon_synth'
  | 'quiet_classical'
  | 'ambient_cosmic';

export const ERA_BGM_STYLE_LABELS: Record<EraBgmStyle, string> = {
  chill_lofi: 'チル・ローファイ',
  dungeon_synth: 'ダンジョンシンセ',
  quiet_classical: '静かなクラシック',
  ambient_cosmic: 'アンビエント・宇宙',
};

export interface WorldEraPhaseBoundaries {
  phase1Start: number;
  phase2Start: number;
  phase3Start: number;
  phase4Start: number;
  phase5Start: number;
}

/** 自動フォーカス時に画面端のHUD（右ドック・朗読字幕）を除いた可視マップ領域を計算するためのインセット */
export interface AutoFocusViewportInsets {
  rightPx: number;
  bottomPx: number;
}

export type SpeedSetting = number | 'full_narration';

export type FontSizeSetting =
  | 'normal'
  | 'large'
  | 'xlarge'
  | 'xxlarge'
  | 'xxxlarge'
  | 'max';

export const FONT_SIZE_SCALE_MAP: Record<FontSizeSetting, number> = {
  normal: 1.0,
  large: 1.2,
  xlarge: 1.42,
  xxlarge: 1.75,
  xxxlarge: 2.15,
  max: 2.6,
};

export const FONT_SIZE_SCALED_VALUES: ReadonlyArray<Exclude<FontSizeSetting, 'normal'>> = [
  'large',
  'xlarge',
  'xxlarge',
  'xxxlarge',
  'max',
];

export function isValidFontSizeSetting(val: string): val is FontSizeSetting {
  return val in FONT_SIZE_SCALE_MAP;
}

/** ワイド横画面での朗読字幕フォントサイズ（px）を文字サイズ設定に応じて算出する */
export function computeWideSubtitleFontPx(size: FontSizeSetting, viewportWidth: number): number {
  switch (size) {
    case 'max':
      return Math.min(54, Math.max(38, viewportWidth * 0.04));
    case 'xxxlarge':
      return Math.min(44, Math.max(32, viewportWidth * 0.0335));
    case 'xxlarge':
      return Math.min(36, Math.max(27, viewportWidth * 0.0275));
    case 'xlarge':
      return Math.min(30, Math.max(23, viewportWidth * 0.0225));
    case 'large':
      return Math.min(25, Math.max(20, viewportWidth * 0.019));
    default:
      return Math.min(21, Math.max(17, viewportWidth * 0.0155));
  }
}

export type GraphMetric =
  | 'power'
  | 'population'
  | 'techLevel'
  | 'magicLevel'
  | 'cultureLevel'
  | 'militaryPower'
  | 'economyLevel'
  | 'politicsLevel';

export const GRAPH_METRICS_ORDER: GraphMetric[] = [
  'power',
  'population',
  'techLevel',
  'magicLevel',
  'cultureLevel',
  'militaryPower',
  'economyLevel',
  'politicsLevel',
];

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover';
    score: number;
    year: number;
    currentEraId: string;
    currentWorldEraName: string;
    currentBgmStyle: EraBgmStyle;
    currentBgmStyleLabel: string;
    totalWorldEraTemplates: number;
    isMythicDawnAge: boolean;
    mythicDawnEndYear: number;
    activeWorldEraPlannedEndYear: number | null;
    eraPhaseBoundaries: WorldEraPhaseBoundaries;
    speed: number;
    speedMode: 'normal' | 'full_narration';
    fullNarrationMode: boolean;
    autoFocusMode: boolean;
    autoFocusBarVisible: boolean;
    isNarrating: boolean;
    narrationSpotlight: {
      eventId: string;
      x: number;
      y: number;
      label: string;
      target: FocusTarget;
    } | null;
    camera: {
      x: number;
      y: number;
      zoom: number;
      targetX: number;
      targetY: number;
      targetZoom: number;
    };
    seed: number;
    aliveNations: number;
    earlySettlementCount: number;
    nationNames: string[];
    totalNations: number;
    totalEvents: number;
    highlightEventsCount: number;
    totalHeroes: number;
    ruinsCount: number;
    excavatedRuinsCount: number;
    legendSitesCount: number;
    legendEventsCount: number;
    megastructuresCount: number;
    standingMegastructuresCount: number;
    ruinedMegastructuresCount: number;
    destroyedMegastructuresCount: number;
    expeditionsCount: number;
    activeExpeditionsCount: number;
    nightMode: boolean;
    compactMode: boolean;
    compactFocusCardVisible: boolean;
    compactFocusCardShown: boolean;
    compactFocusLabel: string | null;
    fontSize: FontSizeSetting;
    graphWidgetVisible: boolean;
    graphWidgetCompact: boolean;
    graphMetric: GraphMetric;
    graphAutoRotate: boolean;
    graphRotateIntervalSec: number;
    landCoverage: number;
    activeCrisis: {
      kind: GlobalThreatKind;
      stage: GlobalCrisisStage;
      plannedOutcome: GlobalCrisisOutcomeKind;
      coercionKind?: CrisisCoercionKind;
      title: string;
      originLocationName: string;
      spreadRadius: number;
      maxRadius: number;
      threatLevel: number;
      progress: number;
      affectedCount: number;
      coalitionCount: number;
      subjugatedCount: number;
      originDestroyed: boolean;
      foundedNationName: string | null;
      scarredCells: number;
      populationLost: number;
    } | null;
    activeWorldWar: {
      name: string;
      stage: WorldWarStage;
      sparkCause: string;
      mode: 'two_blocs' | 'multipolar';
      progress: number;
      warExhaustion: number;
      participants: number;
      cellsShifted: number;
      scarredCells: number;
    } | null;
    worldWarsCount: number;
    crisesResolved: number;
    cataclysmsCount: number;
    singularitiesCount: number;
    prohibitionsCount: number;
    activeProhibitionsCount: number;
    diffusionCount: number;
    industryEventCount: number;
    bgmVolume: number;
    bgmMuted: boolean;
    narrationEnabled: boolean;
    narrationPreset: NarrationVoicePresetId;
    ttsEngine: TtsEngineId;
    ttsChibiVoice: ChibiTtsVoiceId;
    ttsChibiTone: ChibiTtsToneId;
    ttsChibiStatus: ChibiTtsStatus;
    ttsGoogleCloudVoice: GoogleCloudVoiceSelection;
    ttsAivisSpeechUrl: string;
    ttsAivisSpeechSpeaker: AivisSpeechSpeakerSelection;
    ttsAivisSpeechSpeakersCount: number;
    ttsAivisSpeechParams: AivisSpeechUserAdjustments;
    ttsApiKeyConfigured: boolean;
    ttsLastFallbackReason: string | null;
    ttsCacheSize: number;
    ttsCacheHits: number;
    ttsApiRequestCount: number;
    ttsSkippedRequests: number;
    narrationVoiceInfo: {
      presetId: NarrationVoicePresetId;
      label: string;
      voiceName: string | null;
      voiceLang: string;
      localService: boolean | null;
      voiceQualityTier: 'neural' | 'standard' | 'legacy' | 'fallback';
      matchedPreferredVoice: boolean;
      pitch: number;
      rate: number;
      volume: number;
      availableJaVoicesCount: number;
    };
    lastSpokenText: string;
    lastSpokenReading: string;
    narrationSubtitle: {
      visible: boolean;
      text: string;
      chunkIndex: number;
      chunkCount: number;
      fullText: string;
    } | null;
    archiveOpen: boolean;
    archiveHighlightOnly: boolean;
    graphOpen: boolean;
    heroCodexOpen: boolean;
    miracleModalOpen: boolean;
    pastWorldsModalOpen: boolean;
    confirmNewWorldOpen: boolean;
    pastWorldsCount: number;
    worldName: string;
    autoFocusPausedByUser: boolean;
    effectiveSpeed: number;
    focused: FocusTarget;
    eventFilter: {
      isFiltered: boolean;
      enabledCategories: EventCategory[];
      enabledGroups: EventFilterGroupId[];
      popoverOpen: boolean;
      tickerVisibleCount: number;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setSpeed(speed: SpeedSetting): void;
  setAutoFocusMode(enabled: boolean): void;
  setAutoFocusBarVisible(visible: boolean): void;
  resumeAutoFocus(): void;
  setNightMode(enabled: boolean): void;
  setCompactMode(enabled: boolean): void;
  setFontSize(size: FontSizeSetting): void;
  setGraphWidgetVisible(visible: boolean): void;
  setCompactFocusCardVisible(visible: boolean): void;
  setGraphAutoRotate(enabled: boolean): void;
  setGraphRotateInterval(seconds: number): void;
  setGraphMetric(metric: GraphMetric): void;
  setNarrationEnabled(enabled: boolean): boolean;
  setNarrationPreset(preset: NarrationVoicePresetId): void;
  setTtsEngine(engine: TtsEngineId): void;
  setChibiVoice(voice: ChibiTtsVoiceId): void;
  setChibiTone(tone: ChibiTtsToneId): void;
  setGoogleCloudVoice(voice: GoogleCloudVoiceSelection): void;
  setAivisSpeechUrl(url: string): void;
  setAivisSpeechSpeaker(speaker: AivisSpeechSpeakerSelection): void;
  setAivisSpeechParams(params: Partial<AivisSpeechUserAdjustments>): void;
  resetAivisSpeechParams(): void;
  refreshAivisSpeechSpeakers(): Promise<AivisSpeechStyleOption[]>;
  setTtsApiKey(engine: 'google_cloud' | 'gemini', apiKey: string): void;
  setEventFilterCategories(categories: EventCategory[]): void;
  setEventFilterGroups(groups: EventFilterGroupId[]): void;
  resetEventFilter(): void;
  openMiracleModal(target?: MiracleTarget): DivineMiracleChoice[];
  selectMiracle(choiceIndex: number): boolean;
  closeMiracleModal(): void;
  openArchive(isEnding?: boolean): void;
  closeArchive(): void;
  openGraph(nationId?: string | null): void;
  closeGraph(): void;
  openHeroCodex(): void;
  closeHeroCodex(): void;
  openPastWorlds(): void;
  closePastWorlds(): void;
  newWorld(seed?: number): void;
  jumpToYear(year: number): void;
  triggerGlobalCrisis(kind?: GlobalThreatKind, outcome?: GlobalCrisisOutcomeKind): boolean;
  triggerWorldWar(): boolean;
  triggerTerrainCataclysm(kind?: TerrainCataclysmKind): boolean;
  triggerNationProhibition(kind?: ProhibitionKind, nationId?: string): boolean;
  liftNationProhibition(nationId?: string): boolean;
  triggerCulturalDiffusion(domain?: DiffusionDomain): boolean;
  triggerWorldEraTransition(eraId?: string): boolean;
  triggerDeclineEra(eraId?: string): boolean;
  triggerDeclineEvent(domain?: DeclineDomain): boolean;
  triggerNationFracture(): boolean;
  triggerRegimeChange(mode?: 'revolution' | 'coup' | 'unification'): boolean;
  triggerRuinExcavation(): boolean;
  triggerDungeonExpedition(outcomeKind?: ExpeditionOutcomeKind): boolean;
  triggerIndustryEvent(sector?: IndustrySector): boolean;
  triggerMegastructureBuild(): boolean;
  triggerMegastructureFate(fate?: 'ruined' | 'destroyed'): boolean;
  triggerLegendEvent(templateId?: string): boolean;
}

export function formatHistoricalYear(year: number): string {
  const y = Math.round(year);
  if (y < 0) return `紀元前${Math.abs(y)}年`;
  return `紀元${y}年`;
}

export interface StatRankInfo {
  rank: 'E' | 'D' | 'C' | 'B' | 'A' | 'S' | 'SS';
  tierLabel: string;
  color: string;
  gaugePct: number;
  nextRank: string | null;
  nextThreshold: number | null;
}

const STAT_RANK_TIERS: Array<{
  rank: StatRankInfo['rank'];
  tierLabel: string;
  min: number;
  max: number;
  color: string;
}> = [
  { rank: 'E', tierLabel: '初歩', min: 0, max: 40, color: '#7d6c56' },
  { rank: 'D', tierLabel: '黎明', min: 40, max: 100, color: '#5b7d4e' },
  { rank: 'C', tierLabel: '発展', min: 100, max: 200, color: '#2d7873' },
  { rank: 'B', tierLabel: '先進', min: 200, max: 350, color: '#2c6496' },
  { rank: 'A', tierLabel: '強国', min: 350, max: 550, color: '#764799' },
  { rank: 'S', tierLabel: '覇権', min: 550, max: 800, color: '#bf7d19' },
  { rank: 'SS', tierLabel: '超越', min: 800, max: 999, color: '#b52f28' },
];

export const NATION_STAT_MAX = 999;

export function getNationStatRank(value: number): StatRankInfo {
  const v = Math.max(0, Math.min(NATION_STAT_MAX, Math.round(value)));
  const tierCount = STAT_RANK_TIERS.length;
  for (let i = 0; i < tierCount; i++) {
    const t = STAT_RANK_TIERS[i];
    const isLast = i === tierCount - 1;
    if (v < t.max || isLast) {
      const span = Math.max(1, t.max - t.min);
      const localFrac = Math.max(0, Math.min(1, (v - t.min) / span));
      const gaugePct = Math.min(100, Math.max(2, ((i + localFrac) / tierCount) * 100));
      const next = isLast ? null : STAT_RANK_TIERS[i + 1];
      return {
        rank: t.rank,
        tierLabel: t.tierLabel,
        color: t.color,
        gaugePct,
        nextRank: next ? next.rank : null,
        nextThreshold: next ? next.min : null,
      };
    }
  }
  return {
    rank: 'SS',
    tierLabel: '超越',
    color: '#b52f28',
    gaugePct: 100,
    nextRank: null,
    nextThreshold: null,
  };
}

export interface PastWorldNationSummary {
  name: string;
  archetypeLabel: string;
  foundedYear: number;
  fallenYear: number | null;
  alive: boolean;
  population: number;
  color: string;
}

export interface PastWorldHeroSummary {
  name: string;
  title: string;
  role: string;
  nationName: string;
  fame: number;
  birthYear: number;
  deathYear: number | null;
}

export interface PastWorldEventSummary {
  year: number;
  category: EventCategory;
  title: string;
  description: string;
}

export interface PastWorldRecord {
  id: string;
  worldName: string;
  seed: number;
  savedAt: string;
  finalYear: number;
  completed5000: boolean;
  finalEraName: string;
  totalNations: number;
  aliveNations: number;
  totalEvents: number;
  totalHeroes: number;
  worldWarsCount: number;
  crisesResolvedCount: number;
  topNations: PastWorldNationSummary[];
  topHeroes: PastWorldHeroSummary[];
  highlights: PastWorldEventSummary[];
}

declare global {
  interface Window {
    game?: GameHandle;
    pillowfort?: {
      storage?: {
        get?<T = unknown>(key: string, defaultValue?: T): Promise<T | null>;
        set?<T>(key: string, value: T): Promise<T>;
        getItem?(key: string): Promise<string | null> | string | null;
        setItem?(key: string, value: string): Promise<void> | void;
      };
      gamepad?: {
        setControls?(config: unknown): void;
      };
      multiplayer?: unknown;
    };
  }
}

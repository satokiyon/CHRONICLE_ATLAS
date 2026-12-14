import { BETRAYAL_EVENT_TEMPLATES, type BetrayalStatDelta } from './betrayalEvents';
import {
  ALLIANCE_FORMED_TEMPLATES,
  CEASEFIRE_TEMPLATES,
  TRADE_PACT_TEMPLATES,
  TRADE_TO_ALLIANCE_TEMPLATES,
} from './diplomacyEvents';
import {
  BATTLE_COMEBACK_TEMPLATES,
  RIVAL_TOTAL_WAR_TEMPLATES,
  WAR_OUTBREAK_TEMPLATES,
} from './warEvents';
import {
  CIVIL_REVOLUTION_TEMPLATES,
  GOLDEN_AGE_TEMPLATES,
  MILITARY_COUP_TEMPLATES,
  NATION_COLLAPSE_TEMPLATES,
  NATION_UNION_TEMPLATES,
  NEW_CITY_TEMPLATES,
  REMOTE_COLONY_TEMPLATES,
  SECESSION_TEMPLATES,
} from './nationLifecycleEvents';
import {
  ART_RENAISSANCE_TEMPLATES,
  COMEDY_TEMPLATES,
  EVOLUTION_TEMPLATES,
  RELIGION_SPREAD_TEMPLATES,
  TRAGEDY_TEMPLATES,
} from './cultureNatureEvents';
import {
  EventShuffleBag,
  applyEventStatDelta,
  formatEventStatDeltaSummary,
  renderEventTemplate,
} from './eventVarietyUtils';
import {
  CIV_ARCHETYPES,
  MYTHIC_PERSON_ROLES,
  NATION_PALETTES,
  PERSON_ROLES,
  extractKnownNameWordsFromText,
  generateArtStyle,
  generateCityName,
  generateMusicStyle,
  generateNationIdentity,
  generateNationName,
  generatePersonIdentity,
  generateReligion,
  getGreatPersonClassLabel,
  getHeroRoleCategory,
  getWorldEraName,
  pick,
  registerUsedNameWords,
} from './civData';
import { pickCrisisTemplate } from './crisisData';
import { pickCultureCrossroads } from './cultureEvents';
import { BIOME_LABELS_JA, generateExpandedEvent, generateIndustryEvent, type EventGenContext } from './eventCatalog';
import { pickLegendTemplate } from './legendEvents';
import {
  EXPEDITION_LEADER_NAMES,
  EXPEDITION_OUTCOMES,
  EXPEDITION_TEAM_PREFIXES,
  MYTHIC_DUNGEON_TEMPLATES,
  pickExcavationDiscovery,
} from './expeditionData';
import {
  generateFinalChapter,
  generateGreatPersonAppearanceText,
  generateHeroBookTitle,
  generateMidlifeChapter,
  generateMiracleChapter,
  generateNationRivalComment,
  generateOpeningChapter,
  generateRivalFootnote,
  pickHeroBookStyle,
} from './heroBiography';
import { buildNationMiracleChoices, buildPersonMiracleChoices } from './miracles';
import {
  getWorldEraById,
  pickNextWorldEra,
  rollEraDuration,
  rollEraPhaseBoundaries,
  rollInterEraGap,
  type ActiveWorldEra,
} from './worldEras';
import {
  DECLINE_ERA_CONFIGS,
  DECLINE_WORLD_ERA_TEMPLATES,
  buildDeclineEvent,
  generateRenamedNationName,
} from './declineEras';
import {
  type ActiveGlobalCrisis,
  type ActiveProhibition,
  type ActiveWorldWar,
  type AncientRuin,
  type BiomeType,
  type BookChapter,
  type ChronicleEvent,
  type City,
  type CrisisCoercionKind,
  CRISIS_COERCION_LABELS,
  type DeclineDomain,
  type DiffusionDomain,
  type DiffusionVector,
  type DiffusionWave,
  type DiplomacyState,
  type DivineMiracleChoice,
  type DungeonExpedition,
  type EraBgmStyle,
  type EventCategory,
  type ExpeditionOutcomeKind,
  type GlobalCrisisOutcomeKind,
  type GlobalThreatKind,
  type IndustrySector,
  type MapEffect,
  type Megastructure,
  type WorldEraPhaseBoundaries,
  type MiracleTarget,
  type Nation,
  type NotablePerson,
  type ProhibitionKind,
  type RuinSiteKind,
  type SingularitySite,
  type TerrainCataclysmKind,
  type WorldMapData,
  formatHistoricalYear,
} from './types';
import { buildCataclysmSpec } from './cataclysms';
import {
  buildProhibitionBacklash,
  buildProhibitionEnactment,
  buildProhibitionRepeal,
} from './prohibitions';
import {
  CALAMITY_OUTCOME_PROFILES,
  buildDevastationEndEvent,
  buildDominationEndEvent,
  buildDominationPulseEvent,
  buildDominationStartEvent,
  buildFoundNationEvent,
  buildOriginDestroyedEvent,
  pickCalamityNationName,
} from './crisisOutcomes';
import { mulberry32, repaintTerrainRegion, type TerrainCataclysmVisual } from './worldGen';

export const MAX_YEAR = 5000;

const WORLD_NAME_PREFIXES = [
  'アルカディア',
  'セレスティア',
  'ヴァルハリア',
  'エリュシオン',
  'アヴァロニア',
  'ソラリス',
  'ノヴァリス',
  'ミストラル',
  'オリオニア',
  'カルディア',
  'アストレア',
  'ルミナリア',
  'イグニシア',
  'ヴェスペリア',
  'テラノヴァ',
  'クロノス',
];

const WORLD_NAME_SUFFIXES = [
  '大陸紀',
  '星暦録',
  '大河年代記',
  '諸国興亡史',
  '世界地図帳',
  '文明記',
];

function generateWorldName(seed: number): string {
  const r = mulberry32((seed ^ 0x1a2b3c4d) >>> 0);
  const pre = WORLD_NAME_PREFIXES[Math.floor(r() * WORLD_NAME_PREFIXES.length)];
  const suf = WORLD_NAME_SUFFIXES[Math.floor(r() * WORLD_NAME_SUFFIXES.length)];
  return `${pre}${suf}`;
}

function isLandBiome(b: BiomeType): boolean {
  return b !== 'deep_ocean' && b !== 'shallow_ocean';
}

export interface DualPerspective {
  selfName: string;
  selfTag: string;
  selfText: string;
  rivalId: string | null;
  rivalName: string;
  rivalTag: string;
  rivalText: string;
}

export class WorldSimulation {
  public map: WorldMapData;
  public readonly worldName: string;
  public rng: () => number;
  public year = 0;
  public finished = false;
  public nations: Nation[] = [];
  public cities: City[] = [];
  public people: NotablePerson[] = [];
  public ruins: AncientRuin[] = [];
  public singularities: SingularitySite[] = [];
  public expeditions: DungeonExpedition[] = [];
  public events: ChronicleEvent[] = [];
  public effects: MapEffect[] = [];
  public diffusionWaves: DiffusionWave[] = [];
  public territoryDirty = true;

  public totalLandCells = 0;
  public ownedLandCells = 0;
  public landCoverage = 0; // 0..100

  public activeCrisis: ActiveGlobalCrisis | null = null;
  public activeWorldWar: ActiveWorldWar | null = null;
  public worldWarsCount = 0;
  public crisesResolvedCount = 0;
  public cataclysmsCount = 0;
  public prohibitionsCount = 0;
  public diffusionCount = 0;
  public excavatedRuinsCount = 0;
  public expeditionsCount = 0;
  public industryEventCount = 0;
  public legendEventsCount = 0;

  public activeWorldEra: ActiveWorldEra | null = null;
  public currentWorldEraName = '神話時代・人類の黎明期';
  public readonly eraPhaseBoundaries: WorldEraPhaseBoundaries;
  public readonly mythicDawnEndYear: number;
  public megastructures: Megastructure[] = [];

  private usedNationNames = new Set<string>();
  private usedCityNames = new Set<string>();
  private usedNameWords = new Set<string>();
  private usedWorldEraIds = new Set<string>();
  private usedDungeonNames = new Set<string>();
  private usedLegendIds = new Set<string>();
  private usedSingularityNames = new Set<string>();
  private nextWorldEraStartYear = 0;
  private eventBag = new EventShuffleBag();
  private recentExpandedEventIds: string[] = [];
  private recentCrisisKinds: GlobalThreatKind[] = [];
  private nextCrisisEarliestYear = 880;
  private nextWorldWarEarliestYear = 1220;
  private nextCataclysmEarliestYear = 520;
  private nextProhibitionEarliestYear = 640;
  private nextId = 1;
  private yearAccumulator = 0;
  private lastTickYear = 0;

  public onMajorEvent?: (ev: ChronicleEvent) => void;
  public onCrisisStart?: (crisis: ActiveGlobalCrisis) => void;
  public onCrisisResolved?: (crisis: ActiveGlobalCrisis) => void;
  public onTerrainCataclysm?: (info: {
    kind: TerrainCataclysmKind;
    x: number;
    y: number;
    color: string;
    label: string;
  }) => void;
  public onWorldEraTransition?: (info: {
    phase: 'start' | 'end';
    eraId: string;
    eraName: string;
    bgmStyle: EraBgmStyle;
    color: string;
    x: number;
    y: number;
  }) => void;
  public onRuinExcavated?: (ruin: AncientRuin) => void;
  public onEnding?: () => void;

  constructor(map: WorldMapData) {
    this.map = map;
    this.worldName = generateWorldName(map.seed);
    this.rng = mulberry32(map.seed ^ 0x55aa33cc);
    this.eraPhaseBoundaries = rollEraPhaseBoundaries(this.rng);
    this.mythicDawnEndYear = this.eraPhaseBoundaries.phase1Start;
    this.nextCrisisEarliestYear = this.mythicDawnEndYear + 80 + Math.floor(this.rng() * 340);
    this.nextWorldWarEarliestYear = this.mythicDawnEndYear + 360 + Math.floor(this.rng() * 440);
    this.nextCataclysmEarliestYear = Math.floor(this.mythicDawnEndYear * 0.48) + Math.floor(this.rng() * 260);
    this.nextProhibitionEarliestYear = this.mythicDawnEndYear + 40 + Math.floor(this.rng() * 140);
    for (let i = 0; i < map.biomes.length; i++) {
      if (isLandBiome(map.biomes[i])) this.totalLandCells++;
    }
    this.seedInitialCivilizations();
    this.seedMythicDungeons(5);
    this.recomputeLandCoverage();
    this.startWorldEra(0, this.nations.filter((n) => n.alive));
    // Record founding Mythic Dawn heroes so the Hero Codex (英雄録) begins with the cradle's legends
    const initialAlive = this.nations.filter((n) => n.alive);
    if (initialAlive.length > 0) {
      this.spawnNotablePerson(initialAlive[0], initialAlive[1] ?? null, 0, {
        roleOverride: '始祖英雄',
        turningPoint: '原初集落の誕生・黎明の始祖',
        quiet: true,
      });
    }
    if (initialAlive.length > 1) {
      this.spawnNotablePerson(initialAlive[1], initialAlive[0], 0, {
        roleOverride: pick(['語り部', '火の賢者', '星詠みの巫女'], this.rng),
        turningPoint: '神話時代・最初の伝承者',
        quiet: true,
      });
    }
  }

  private uid(prefix: string): string {
    return `${prefix}_${this.nextId++}`;
  }

  private seedInitialCivilizations(): void {
    // Shuffle archetypes so every world mixes historical, fantasy, and sci-fi unpredictably
    const shuffledArch = [...CIV_ARCHETYPES];
    for (let i = shuffledArch.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [shuffledArch[i], shuffledArch[j]] = [shuffledArch[j], shuffledArch[i]];
    }

    const initialCount = 6 + Math.floor(this.rng() * 3); // 6 to 8 starting civilizations
    const chosenSpots: Array<{ gx: number; gy: number }> = [];

    for (const spot of this.map.fertileSpots) {
      if (chosenSpots.length >= initialCount) break;
      if (chosenSpots.some((c) => Math.hypot(c.gx - spot.gx, c.gy - spot.gy) < 26)) continue;
      chosenSpots.push({ gx: spot.gx, gy: spot.gy });
    }

    // Fallback if fertileSpots were clustered
    if (chosenSpots.length < 4) {
      for (let attempt = 0; attempt < 200 && chosenSpots.length < 5; attempt++) {
        const gx = 16 + Math.floor(this.rng() * (this.map.gridW - 32));
        const gy = 16 + Math.floor(this.rng() * (this.map.gridH - 32));
        const b = this.map.biomes[gy * this.map.gridW + gx];
        if (b !== 'deep_ocean' && b !== 'shallow_ocean' && b !== 'snow_peak' && b !== 'mountain') {
          if (!chosenSpots.some((c) => Math.hypot(c.gx - gx, c.gy - gy) < 22)) {
            chosenSpots.push({ gx, gy });
          }
        }
      }
    }

    // Stagger cradle founding years so ancient river-basin civilizations have distinct origins
    // (oldest fertile basins founded centuries before Year 0, while the newest initial cradle anchors Year 0)
    const cradleYears: number[] = [];
    const totalSpots = chosenSpots.length;
    for (let idx = 0; idx < totalSpots; idx++) {
      if (idx === totalSpots - 1) {
        cradleYears.push(0);
      } else {
        const remaining = totalSpots - 1 - idx;
        const baseBack = remaining * 48 + Math.floor(this.rng() * 34);
        cradleYears.push(-Math.max(12, baseBack));
      }
    }

    chosenSpots.forEach((spot, idx) => {
      const arch = shuffledArch[idx % shuffledArch.length];
      this.createNation(spot.gx, spot.gy, arch, cradleYears[idx] ?? 0, true);
    });

    this.recomputeCentroids();
    this.territoryDirty = true;
  }

  private createNation(
    gx: number,
    gy: number,
    archetype = pick(CIV_ARCHETYPES, this.rng),
    year = Math.floor(this.year),
    isCradle = false
  ): Nation {
    const nationIdx = this.nations.length;
    const palette = NATION_PALETTES[nationIdx % NATION_PALETTES.length];
    const isMythicDawn = year < this.mythicDawnEndYear && (!this.activeWorldEra || this.activeWorldEra.template.phase === 0);
    const identity = generateNationIdentity(archetype, this.usedNationNames, this.rng, isMythicDawn, this.usedNameWords);
    const name = identity.name;
    const id = this.uid('nat');
    const capitalId = this.uid('city');
    const capitalName = generateCityName(this.usedCityNames, this.rng, this.usedNameWords);
    const wx = gx * this.map.cellSize + this.map.cellSize * 0.5;
    const wy = gy * this.map.cellSize + this.map.cellSize * 0.5;
    const hasRiver = this.map.riverFlow[gy * this.map.gridW + gx] > 0.1 || this.map.biomes[gy * this.map.gridW + gx] === 'fertile_basin';

    const capital: City = {
      id: capitalId,
      name: capitalName,
      nationId: id,
      gx,
      gy,
      x: wx,
      y: wy,
      population: 1200 + Math.floor(this.rng() * 1400),
      isCapital: true,
      foundedYear: year,
      tier: 1,
      hasRiver,
    };
    this.cities.push(capital);

    const nation: Nation = {
      id,
      name,
      archetypeId: archetype.id,
      archetypeLabel: archetype.label,
      genre: archetype.genre,
      iconKind: archetype.iconKind,
      color: palette.color,
      fillRgba: palette.fillRgba,
      borderColor: palette.borderColor,
      capitalId,
      cityIds: [capitalId],
      territoryCount: 0,
      centroidX: wx,
      centroidY: wy,
      population: capital.population,
      techLevel: Math.round((8 + this.rng() * 10) * archetype.techBias),
      magicLevel: Math.round((6 + this.rng() * 10) * archetype.magicBias),
      cultureLevel: Math.round((8 + this.rng() * 10) * archetype.cultureBias),
      militaryPower: Math.round((10 + this.rng() * 10) * archetype.militaryBias),
      economyLevel: Math.round((8 + this.rng() * 10) * archetype.economyBias),
      politicsLevel: Math.round((8 + this.rng() * 10) * archetype.politicsBias),
      stability: 68 + Math.floor(this.rng() * 20),
      eraStatus: '黎明',
      alive: true,
      foundedYear: year,
      fallenYear: null,
      religion: generateReligion(this.rng),
      artStyle: generateArtStyle(this.rng),
      musicStyle: generateMusicStyle(this.rng),
      culturalInfluences: [],
      history: [],
      motto: pick(archetype.mottoList, this.rng),
      relations: {},
      warsWon: 0,
      goldenAges: 0,
      isEarlySettlement: isMythicDawn,
      nameStem: identity.stem,
      plannedNationName: identity.plannedNationName,
      statehoodTargetYear: isMythicDawn
        ? this.mythicDawnEndYear + Math.floor(this.rng() * 21)
        : undefined,
    };

    // Initialize neutral relations with existing nations
    for (const other of this.nations) {
      nation.relations[other.id] = 'neutral';
      other.relations[nation.id] = 'neutral';
    }

    this.nations.push(nation);

    // Claim initial cluster around capital
    const radius = isCradle ? 4 : 3;
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy > radius * radius + 1) continue;
        const nx = gx + dx;
        const ny = gy + dy;
        if (nx < 1 || nx >= this.map.gridW - 1 || ny < 1 || ny >= this.map.gridH - 1) continue;
        const cIdx = ny * this.map.gridW + nx;
        const b = this.map.biomes[cIdx];
        if (b === 'deep_ocean' || b === 'shallow_ocean') continue;
        if (this.map.owner[cIdx] === -1) {
          this.map.owner[cIdx] = nationIdx;
          nation.territoryCount++;
        }
      }
    }

    nation.history.push({
      year,
      power: this.computeNationPower(nation),
      population: nation.population,
      techLevel: Math.round(nation.techLevel),
      magicLevel: Math.round(nation.magicLevel),
      cultureLevel: Math.round(nation.cultureLevel),
      militaryPower: Math.round(nation.militaryPower),
      economyLevel: Math.round(nation.economyLevel),
      politicsLevel: Math.round(nation.politicsLevel),
    });

    this.addEvent({
      year,
      category: 'growth',
      title: isMythicDawn ? `${name}が誕生` : `${name}の建国`,
      description: isMythicDawn
        ? hasRiver
          ? `肥沃な大河のほとり「${capitalName}」にて、原初の民が焚き火を囲み「${name}」を形成した。語り継がれる誓いは「${nation.motto}」。`
          : `辺境の要衝「${capitalName}」に、新たな部族が火を灯し「${name}」が芽生えた。`
        : hasRiver
          ? `肥沃な大河のほとり「${capitalName}」にて、${archetype.label}たる${name}が産声を上げた。掲げられた理念は「${nation.motto}」。`
          : `辺境の要衝「${capitalName}」を中心に、新たな勢力・${name}（${archetype.label}）が建国を宣言した。`,
      nationIds: [nation.id],
      nationNames: [nation.name],
      x: wx,
      y: wy,
      importance: 2,
    });

    this.spawnEffect(wx, wy, nation.color, isMythicDawn ? `${name} 黎明` : `${name} 建国`, 'golden', 55);
    return nation;
  }

  public step(deltaYears: number, realDtSeconds: number): void {
    const safeRealDt = Number.isFinite(realDtSeconds) ? Math.max(0, realDtSeconds) : 0;
    deltaYears = Number.isFinite(deltaYears) ? Math.max(0, deltaYears) : 0;

    // Update visual map effects in real time
    for (let i = this.effects.length - 1; i >= 0; i--) {
      this.effects[i].age += safeRealDt;
      if (this.effects[i].age >= this.effects[i].maxAge) {
        this.effects.splice(i, 1);
      }
    }

    // Update animated cultural/religious/musical diffusion waves
    for (let i = this.diffusionWaves.length - 1; i >= 0; i--) {
      this.diffusionWaves[i].age += safeRealDt;
      if (this.diffusionWaves[i].age >= this.diffusionWaves[i].maxAge) {
        this.diffusionWaves.splice(i, 1);
      }
    }

    // Smoothly move living heroes toward their targets on the map
    for (const p of this.people) {
      if (!p.alive) continue;
      const dx = p.targetX - p.x;
      const dy = p.targetY - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 2) {
        const move = Math.min(dist, safeRealDt * 22);
        p.x += (dx / dist) * move;
        p.y += (dy / dist) * move;
      }
    }

    // Smoothly move active expedition teams toward ancient ruins & mythic dungeons
    for (let i = this.expeditions.length - 1; i >= 0; i--) {
      const exp = this.expeditions[i];
      if (exp.phase === 'traveling') {
        const dx = exp.targetX - exp.x;
        const dy = exp.targetY - exp.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 8) {
          exp.x = exp.targetX;
          exp.y = exp.targetY;
          exp.phase = 'exploring';
          exp.progress = Math.max(exp.progress, 5);
        } else {
          const move = Math.min(dist, safeRealDt * 48);
          exp.x += (dx / dist) * move;
          exp.y += (dy / dist) * move;
        }
      } else if (exp.phase === 'exploring' && deltaYears > 0) {
        exp.progress = Math.min(100, exp.progress + safeRealDt * 22 + deltaYears * 1.6);
        const site = this.ruins.find((r) => r.id === exp.targetRuinId);
        if (site && !site.excavated) {
          site.excavationProgress = Math.max(site.excavationProgress, Math.round(exp.progress));
        }
        if (exp.progress >= 100) {
          this.expeditions.splice(i, 1);
          this.resolveDungeonExpedition(exp, Math.floor(this.year));
        }
      }
    }

    if (this.finished || deltaYears <= 0) return;

    this.year = Math.min(MAX_YEAR, this.year + deltaYears);
    this.yearAccumulator += deltaYears;

    // Run discrete historical ticks every 4 years of simulation time
    while (this.yearAccumulator >= 4) {
      this.yearAccumulator -= 4;
      this.lastTickYear = Math.min(MAX_YEAR, this.lastTickYear + 4);
      this.runHistoricalTick(this.lastTickYear);
      if (this.lastTickYear >= MAX_YEAR) break;
    }

    if (this.year >= MAX_YEAR && !this.finished) {
      this.finished = true;
      this.year = MAX_YEAR;
      this.recordNationHistorySnapshots(MAX_YEAR);
      this.addEvent({
        year: MAX_YEAR,
        category: 'growth',
        title: '五千年の大河、ここに結実す',
        description: `紀元0年から五千年。数多の国家と英雄、科学と魔法、愛憎と大逆転が織りなした世界史の壮大な一章が幕を閉じた。`,
        nationIds: [],
        nationNames: [],
        x: this.map.worldW * 0.5,
        y: this.map.worldH * 0.5,
        importance: 3,
      });
      this.onEnding?.();
    }
  }

  private runHistoricalTick(curYear: number): void {
    const aliveNations = this.nations.filter((n) => n.alive);
    const isMythicDawn = curYear < this.mythicDawnEndYear;

    // 1. Expand territories organically across river basins, interiors, mountains, and islands
    this.expandTerritories(aliveNations, curYear);

    // 2. Grow cities, stats, and occasionally found daughter cities
    this.updateNationsAndCities(aliveNations, curYear);

    // 3. Age and update notable people (heroes/geniuses)
    this.updatePeople(curYear);

    // 3.5. World Era / Movement transitions (〇〇時代の開始・終焉)
    this.updateWorldEraTransitions(aliveNations, curYear);

    // 3.6. Transition early settlements (集落/村/都市/文明) into formal nations once Mythic/Dawn ends
    this.updateEarlySettlementStatehood(aliveNations, curYear);

    // 4. Active Global Threat & International Coalition progression (unlocked after Mythic/Dawn era)
    if (this.activeCrisis) {
      this.updateActiveCrisis(curYear);
    } else if (
      !isMythicDawn &&
      !this.activeWorldWar &&
      curYear >= this.nextCrisisEarliestYear &&
      curYear < MAX_YEAR - 120 &&
      aliveNations.length >= 2 &&
      curYear % 16 === 0 &&
      this.rng() < 0.14
    ) {
      this.triggerGlobalCrisis(undefined, curYear);
    }

    // 4.5. Rare Global-Scale World War (世界大戦) & Dramatic Border Redrawing
    if (this.activeWorldWar) {
      this.updateActiveWorldWar(curYear);
    } else if (
      !isMythicDawn &&
      !this.activeCrisis &&
      curYear >= this.nextWorldWarEarliestYear &&
      curYear < MAX_YEAR - 140 &&
      aliveNations.length >= 4 &&
      curYear % 24 === 0 &&
      this.rng() < 0.08
    ) {
      this.triggerWorldWar(curYear);
    }

    // 5. Occasional Terrain-Altering Cataclysm & Singularity emergence
    if (
      curYear >= this.nextCataclysmEarliestYear &&
      curYear < MAX_YEAR - 100 &&
      curYear % 20 === 0 &&
      this.rng() < (isMythicDawn ? 0.1 : 0.22)
    ) {
      this.triggerTerrainCataclysm(undefined, curYear);
    }

    // 5.5. Temporary Nation Prohibitions (魔法禁止・科学禁止・戦争禁止・芸術文化禁止) lifecycle & random enactment
    this.updateActiveProhibitions(aliveNations, curYear);
    if (
      !isMythicDawn &&
      curYear >= this.nextProhibitionEarliestYear &&
      curYear < MAX_YEAR - 120 &&
      aliveNations.length >= 2 &&
      curYear % 16 === 0 &&
      this.rng() < 0.24
    ) {
      const activeCount = aliveNations.filter((n) => Boolean(n.activeProhibition)).length;
      if (activeCount < 2) {
        this.triggerNationProhibition(undefined, undefined, curYear);
      }
    }

    // 6. Diplomacy & active interstate wars (full-scale diplomacy unlocks after Mythic Dawn ends)
    if (!isMythicDawn && curYear % 12 === 0) {
      this.updateDiplomacyAndWars(aliveNations, curYear);
    }

    // 6.5. Dynamic Cultural, Religious & Musical Style Diffusion between neighbors (after Mythic Dawn)
    if (!isMythicDawn && curYear % 16 === 0 && aliveNations.length >= 2) {
      this.updateCulturalDiffusion(aliveNations, curYear);
    }

    // 6.75. Ancient Ruins excavation & Dungeon Expeditions (adventurers & expedition teams)
    if (!isMythicDawn && curYear % 12 === 0 && this.ruins.length > 0 && aliveNations.length > 0) {
      this.updateAncientRuins(aliveNations, curYear);
    }
    if (curYear >= 200 && curYear % 28 === 0 && aliveNations.length > 0) {
      this.updateDungeonExpeditions(aliveNations, curYear);
    }

    // 6.85. Megastructure lifecycle (episodes, ruination into ruins, or complete collapse)
    if (!isMythicDawn && curYear % 32 === 0 && this.megastructures.length > 0) {
      this.updateMegastructures(aliveNations, curYear);
    }

    // 7. Procedural Drama Engine (Mythic/Dawn events before Dawn ends; full civilization afterward)
    if (curYear % 16 === 0 && aliveNations.length > 0) {
      this.triggerProceduralDrama(aliveNations, curYear);
    }

    // 8. Occasional emergence of a brand-new frontier nation or regional independence rebellion
    if (curYear % 140 === 0 && aliveNations.length < 10 && curYear < 4600) {
      this.trySpawnNewFrontierNation(curYear);
    }

    if (curYear % 20 === 0) {
      this.recomputeCentroids();
      this.recomputeLandCoverage();
      this.recordNationHistorySnapshots(curYear);
    }
  }

  private expandTerritories(aliveNations: Nation[], curYear: number): void {
    if (aliveNations.length === 0) return;

    const { gridW, gridH, biomes, owner, riverFlow } = this.map;
    let changed = false;

    // Build quick lookup from nation index -> expansion multiplier
    const nationBias = new Float32Array(this.nations.length);
    for (let i = 0; i < this.nations.length; i++) {
      const n = this.nations[i];
      if (!n.alive) continue;
      const arch = CIV_ARCHETYPES.find((a) => a.id === n.archetypeId) ?? CIV_ARCHETYPES[0];
      const statusMult =
        n.eraStatus === '黄金期' ? 1.25 : n.eraStatus === '衰退' ? 0.45 : n.eraStatus === '戦乱' ? 0.75 : 1.0;
      const econExpMult = 0.92 + Math.min(0.24, (n.economyLevel / 600) * 0.24);
      const polExpMult = 0.94 + Math.min(0.16, (n.politicsLevel / 600) * 0.16);
      nationBias[i] = arch.expansionBias * statusMult * econExpMult * polExpMult;
    }

    // Progressive era pacing:
    // Year 0..mythicDawnEndYear (500..800): gentle organic tribal/river-basin spread
    // Post-dawn..1950: organized civilizations boom across interiors, highlands & seas
    const dawnEnd = this.mythicDawnEndYear;
    const isMythicDawn = curYear < dawnEnd;
    const postDawnSpan = Math.max(800, 1950 - dawnEnd);
    const eraProgress = isMythicDawn
      ? (curYear / dawnEnd) * 0.25
      : Math.min(1, 0.25 + ((curYear - dawnEnd) / postDawnSpan) * 0.75);
    const useDiagonals = !isMythicDawn;
    const baseExpansionScale = isMythicDawn
      ? 0.032 + (curYear / dawnEnd) * 0.028
      : 0.068 + Math.pow(Math.min(1, (curYear - dawnEnd) / postDawnSpan), 2) * 0.34;

    // Snapshot frontier claims so expansion is simultaneous and fair across all nations
    const claims: Array<{ idx: number; nIdx: number }> = [];
    let unownedLandCount = 0;

    for (let gy = 0; gy < gridH; gy++) {
      const rowOffset = gy * gridW;
      for (let gx = 0; gx < gridW; gx++) {
        const idx = rowOffset + gx;
        if (owner[idx] !== -1) continue;
        const b = biomes[idx];
        if (!isLandBiome(b)) continue;
        unownedLandCount++;

        // Collect alive neighboring nation owners
        let cand0 = -1;
        let candCount = 0;
        let chosen = -1;

        const consider = (nIdx: number) => {
          if (nIdx < 0 || nationBias[nIdx] <= 0) return;
          candCount++;
          if (candCount === 1) {
            cand0 = nIdx;
            chosen = nIdx;
          } else if (this.rng() * candCount < 1) {
            chosen = nIdx;
          }
        };

        if (gx > 0) consider(owner[idx - 1]);
        if (gx < gridW - 1) consider(owner[idx + 1]);
        if (gy > 0) consider(owner[idx - gridW]);
        if (gy < gridH - 1) consider(owner[idx + gridW]);

        if (useDiagonals && candCount === 0) {
          if (gx > 0 && gy > 0) consider(owner[idx - gridW - 1]);
          if (gx < gridW - 1 && gy > 0) consider(owner[idx - gridW + 1]);
          if (gx > 0 && gy < gridH - 1) consider(owner[idx + gridW - 1]);
          if (gx < gridW - 1 && gy < gridH - 1) consider(owner[idx + gridW + 1]);
        }

        if (chosen === -1) continue;

        // Terrain suitability grows over the centuries as tech/exploration improves
        let terrainFactor = 0.72;
        if (b === 'fertile_basin' || riverFlow[idx] > 0.15) {
          terrainFactor = 1.25;
        } else if (b === 'plains' || b === 'coast' || b === 'forest') {
          terrainFactor = 0.92;
        } else if (b === 'hills') {
          terrainFactor = isMythicDawn ? 0.36 : 0.56 + eraProgress * 0.65;
        } else if (b === 'desert' || b === 'wasteland') {
          terrainFactor = isMythicDawn ? 0.18 : 0.36 + eraProgress * 0.85;
        } else if (b === 'mountain') {
          terrainFactor = isMythicDawn ? 0.08 : 0.2 + eraProgress * 0.95;
        } else if (b === 'snow_peak') {
          terrainFactor = isMythicDawn ? 0.02 : 0.16 + eraProgress * 1.05;
        }

        // Strongly boost claiming surrounded pockets (2+ owned neighbors) to avoid Swiss-cheese holes
        const pocketBonus = candCount >= 2 ? 1.75 : 1.0;
        let chance = baseExpansionScale * terrainFactor * nationBias[chosen] * pocketBonus;
        if (curYear >= 1820) {
          chance = Math.max(chance, 0.58 + Math.min(0.42, (curYear - 1820) / 150));
        }

        if (this.rng() < Math.min(0.98, chance)) {
          claims.push({ idx, nIdx: chosen });
        }
      }
    }

    for (const c of claims) {
      if (owner[c.idx] === -1) {
        owner[c.idx] = c.nIdx;
        this.nations[c.nIdx].territoryCount++;
        changed = true;
        unownedLandCount--;
      }
    }

    // Maritime / Overseas Island Colonization (大航海・海外入植 — begins after Mythic Dawn ends)
    // Ensures isolated islands and separate continents without a cradle nation get settled well before Year 2000
    if (unownedLandCount > 0 && curYear >= dawnEnd + 20) {
      const seaInterval =
        curYear >= this.eraPhaseBoundaries.phase2Start ? 8 : curYear >= dawnEnd + 250 ? 12 : 20;
      if (curYear % seaInterval === 0) {
        if (this.colonizeIsolatedLand(aliveNations, curYear)) {
          changed = true;
        }
      }
    }

    // Final absorption pass around Year 1900-2000 so 100% of land tiles are claimed by ~Year 2000
    if (unownedLandCount > 0 && curYear >= 1900) {
      const absorbed = this.absorbRemainingUnclaimedPockets(aliveNations, curYear >= 1980 ? 99999 : 60);
      if (absorbed > 0) {
        changed = true;
      }
    }

    if (changed) {
      this.territoryDirty = true;
      this.recomputeLandCoverage();
    }
  }

  /**
   * Finds unowned land tiles (especially isolated islands or remote continents) and establishes
   * a maritime colony bridgehead from the nearest alive nation.
   */
  private colonizeIsolatedLand(aliveNations: Nation[], curYear: number): boolean {
    const { gridW, gridH, biomes, owner, cellSize } = this.map;
    let colonized = false;
    const maxLandings = curYear >= 1600 ? 4 : curYear >= 1100 ? 2 : 1;

    for (let landing = 0; landing < maxLandings; landing++) {
      // Sample up to 80 random spots to find an unowned land cell not currently adjacent to any nation
      let targetGx = -1;
      let targetGy = -1;
      for (let tries = 0; tries < 80; tries++) {
        const gx = Math.floor(this.rng() * gridW);
        const gy = Math.floor(this.rng() * gridH);
        const idx = gy * gridW + gx;
        if (owner[idx] !== -1 || !isLandBiome(biomes[idx])) continue;
        const hasAdj =
          (gx > 0 && owner[idx - 1] !== -1) ||
          (gx < gridW - 1 && owner[idx + 1] !== -1) ||
          (gy > 0 && owner[idx - gridW] !== -1) ||
          (gy < gridH - 1 && owner[idx + gridW] !== -1);
        if (!hasAdj) {
          targetGx = gx;
          targetGy = gy;
          break;
        }
      }
      if (targetGx === -1) break;

      const wx = targetGx * cellSize + cellSize * 0.5;
      const wy = targetGy * cellSize + cellSize * 0.5;

      // Pick nearest alive nation to launch the maritime expedition
      let bestNation = aliveNations[0];
      let bestDist = Infinity;
      for (const n of aliveNations) {
        const d = Math.hypot(n.centroidX - wx, n.centroidY - wy);
        if (d < bestDist) {
          bestDist = d;
          bestNation = n;
        }
      }
      const nIdx = this.nations.indexOf(bestNation);
      if (nIdx === -1) continue;

      // Plant a small coastal/island bridgehead (radius 2)
      let claimedHere = 0;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          if (dx * dx + dy * dy > 5) continue;
          const nx = targetGx + dx;
          const ny = targetGy + dy;
          if (nx < 0 || nx >= gridW || ny < 0 || ny >= gridH) continue;
          const cIdx = ny * gridW + nx;
          if (owner[cIdx] === -1 && isLandBiome(biomes[cIdx])) {
            owner[cIdx] = nIdx;
            bestNation.territoryCount++;
            claimedHere++;
          }
        }
      }

      if (claimedHere > 0) {
        colonized = true;
        if (this.rng() < 0.22) {
          const tpl = this.eventBag.pick('remote_colony', REMOTE_COLONY_TEMPLATES, this.rng);
          const vars = { n: bestNation.name };
          applyEventStatDelta(bestNation, tpl.deltaA);
          this.addEvent({
            year: curYear,
            category: 'growth',
            title: renderEventTemplate(tpl.title, vars),
            description: renderEventTemplate(tpl.desc, vars),
            nationIds: [bestNation.id],
            nationNames: [bestNation.name],
            x: wx,
            y: wy,
            importance: 1,
            tags: ['遠隔入植', tpl.tag, bestNation.name],
          });
          this.spawnEffect(wx, wy, bestNation.color, tpl.effectLabel ?? '遠隔入植', 'ripple', 38);
        }
      }
    }
    return colonized;
  }

  /**
   * Assigns remaining tiny unclaimed land pockets / remote islets to the nearest alive nation.
   */
  private absorbRemainingUnclaimedPockets(aliveNations: Nation[], maxCells: number): number {
    const { gridW, gridH, biomes, owner, cellSize } = this.map;
    const nationIndices = aliveNations.map((n) => ({
      nation: n,
      nIdx: this.nations.indexOf(n),
    })).filter((x) => x.nIdx !== -1);
    if (nationIndices.length === 0) return 0;

    let absorbed = 0;
    for (let gy = 0; gy < gridH; gy++) {
      for (let gx = 0; gx < gridW; gx++) {
        const idx = gy * gridW + gx;
        if (owner[idx] !== -1 || !isLandBiome(biomes[idx])) continue;

        // First prefer an immediate owned neighbor
        let chosenIdx = -1;
        if (gx > 0 && owner[idx - 1] >= 0) chosenIdx = owner[idx - 1];
        else if (gx < gridW - 1 && owner[idx + 1] >= 0) chosenIdx = owner[idx + 1];
        else if (gy > 0 && owner[idx - gridW] >= 0) chosenIdx = owner[idx - gridW];
        else if (gy < gridH - 1 && owner[idx + gridW] >= 0) chosenIdx = owner[idx + gridW];

        if (chosenIdx === -1) {
          const wx = gx * cellSize + cellSize * 0.5;
          const wy = gy * cellSize + cellSize * 0.5;
          let bestDist = Infinity;
          for (const entry of nationIndices) {
            const d = Math.hypot(entry.nation.centroidX - wx, entry.nation.centroidY - wy);
            if (d < bestDist) {
              bestDist = d;
              chosenIdx = entry.nIdx;
            }
          }
        }

        if (chosenIdx >= 0) {
          owner[idx] = chosenIdx;
          this.nations[chosenIdx].territoryCount++;
          absorbed++;
          if (absorbed >= maxCells) return absorbed;
        }
      }
    }
    return absorbed;
  }

  private recomputeLandCoverage(): void {
    if (this.totalLandCells <= 0) {
      this.landCoverage = 0;
      return;
    }
    const { owner, biomes } = this.map;
    let owned = 0;
    for (let i = 0; i < owner.length; i++) {
      if (owner[i] >= 0 && isLandBiome(biomes[i])) owned++;
    }
    this.ownedLandCells = owned;
    this.landCoverage = Math.round((owned / this.totalLandCells) * 1000) / 10;
  }

  private updateNationsAndCities(aliveNations: Nation[], curYear: number): void {
    const { gridW, gridH, owner, biomes, riverFlow } = this.map;
    const isMythicDawn = curYear < this.mythicDawnEndYear;

    for (let nIdx = 0; nIdx < this.nations.length; nIdx++) {
      const nation = this.nations[nIdx];
      if (!nation.alive) continue;
      const arch = CIV_ARCHETYPES.find((a) => a.id === nation.archetypeId) ?? CIV_ARCHETYPES[0];

      // Natural progression over 5000 years (gentler during the Mythic Age & Dawn of Humanity)
      const goldenMult = nation.eraStatus === '黄金期' ? 1.5 : nation.eraStatus === '衰退' ? 0.5 : 1.0;
      const dawnTechMult = isMythicDawn ? 0.35 : 1.0;
      const dawnMilMult = isMythicDawn ? 0.55 : 1.0;
      const dawnCulMult = isMythicDawn ? 0.75 : 1.0;
      const dawnEconMult = isMythicDawn ? 0.45 : 1.0;
      const dawnPolMult = isMythicDawn ? 0.5 : 1.0;
      const econNorm = Math.min(1, nation.economyLevel / 600);
      const polNorm = Math.min(1, nation.politicsLevel / 600);
      const adminEffMult = nation.stability >= 50 ? 1 + polNorm * 0.12 : 1.0;
      const tradePartners = Object.values(nation.relations).filter((r) => r === 'trade' || r === 'ally').length;
      const tradeEconBonus = isMythicDawn ? 0 : Math.min(0.28, tradePartners * 0.06);
      const warEconMult = nation.eraStatus === '戦乱' ? 0.65 : 1.0;

      const prohib = nation.activeProhibition?.kind ?? null;
      const techDelta =
        prohib === 'ban_science'
          ? -0.45
          : (0.28 + this.rng() * 0.4) * arch.techBias * goldenMult * dawnTechMult * adminEffMult +
            (prohib === 'ban_magic' ? 0.55 : 0);
      const magicDelta =
        prohib === 'ban_magic'
          ? -0.45
          : (0.24 + this.rng() * 0.38) * arch.magicBias * goldenMult * dawnCulMult +
            (prohib === 'ban_science' ? 0.55 : 0);
      const cultureDelta =
        prohib === 'ban_culture_art'
          ? -0.45
          : (0.28 + this.rng() * 0.42) * arch.cultureBias * goldenMult * dawnCulMult * adminEffMult +
            (prohib === 'ban_science' ? 0.35 : prohib === 'ban_war' ? 0.5 : 0);
      const milDelta =
        prohib === 'ban_war'
          ? -0.4
          : (0.22 + this.rng() * 0.35) * arch.militaryBias * goldenMult * dawnMilMult +
            (!isMythicDawn && nation.territoryCount > 120 ? 0.2 : 0) +
            (prohib === 'ban_culture_art' ? 0.55 : 0);
      const econMult = prohib === 'ban_science' ? 0.72 : 1.0;
      const econDelta =
        (0.25 + this.rng() * 0.36) * arch.economyBias * goldenMult * dawnEconMult * warEconMult * adminEffMult * econMult +
        tradeEconBonus +
        (prohib === 'ban_war' ? 0.65 : prohib === 'ban_culture_art' ? 0.45 : 0);
      const polDelta =
        (0.24 + this.rng() * 0.35) * arch.politicsBias * goldenMult * dawnPolMult +
        (nation.stability >= 65 ? 0.08 : nation.stability < 35 ? -0.1 : 0) +
        (prohib === 'ban_magic' ? 0.25 : prohib === 'ban_war' ? 0.4 : 0);

      nation.techLevel = Math.max(5, Math.min(999, nation.techLevel + techDelta));
      nation.magicLevel = Math.max(5, Math.min(999, nation.magicLevel + magicDelta));
      nation.cultureLevel = Math.max(5, Math.min(999, nation.cultureLevel + cultureDelta));
      nation.militaryPower = Math.max(5, Math.min(999, nation.militaryPower + milDelta));
      nation.economyLevel = Math.max(5, Math.min(999, nation.economyLevel + econDelta));
      nation.politicsLevel = Math.max(5, Math.min(999, nation.politicsLevel + polDelta));

      // Apply ongoing aura influence from nearby Singularities (特異点)
      if (this.singularities.length > 0) {
        for (const sing of this.singularities) {
          const influenceRange = Math.max(115, sing.radiusCells * this.map.cellSize * 2.2);
          if (Math.hypot(nation.centroidX - sing.x, nation.centroidY - sing.y) <= influenceRange) {
            const b = sing.auraBonus;
            if (b.tech && prohib !== 'ban_science') nation.techLevel = Math.max(5, Math.min(999, nation.techLevel + b.tech));
            if (b.magic && prohib !== 'ban_magic') nation.magicLevel = Math.max(5, Math.min(999, nation.magicLevel + b.magic));
            if (b.culture && prohib !== 'ban_culture_art') nation.cultureLevel = Math.max(5, Math.min(999, nation.cultureLevel + b.culture));
            if (b.military && prohib !== 'ban_war') nation.militaryPower = Math.max(5, Math.min(999, nation.militaryPower + b.military));
            if (b.economy) nation.economyLevel = Math.max(5, Math.min(999, nation.economyLevel + b.economy));
            if (b.politics) nation.politicsLevel = Math.max(5, Math.min(999, nation.politicsLevel + b.politics));
            if (b.stability) nation.stability = Math.max(15, Math.min(98, nation.stability + b.stability));
          }
        }
      }

      // Update cities (Economy gently boosts population growth & urban infrastructure capacity)
      let totalPop = 0;
      const nationCities = this.cities.filter((c) => c.nationId === nation.id);
      const econPopBonus = econNorm * (isMythicDawn ? 0.002 : 0.0055);
      const econCapMult = 1 + econNorm * 0.15;
      for (const c of nationCities) {
        const baseGrowth = isMythicDawn ? (c.hasRiver ? 1.007 : 1.004) : c.hasRiver ? 1.014 : 1.009;
        const growthRate = baseGrowth + econPopBonus;
        const warPenalty = nation.eraStatus === '戦乱' ? 0.994 : 1.0;
        const popCap = Math.floor((isMythicDawn ? 24000 : 850000) * econCapMult);
        c.population = Math.min(popCap, Math.floor(c.population * growthRate * warPenalty + (isMythicDawn ? 18 : 40)));
        c.tier = c.population > 120000 ? 3 : c.population > 25000 ? 2 : 1;
        totalPop += c.population;
      }
      nation.population = Math.max(1000, totalPop + nation.territoryCount * 35);

      // Found a new settlement/city inside own territory if growing (Economy improves urban infrastructure capacity)
      const maxCities = isMythicDawn ? 3 : 6;
      const cityTerrThreshold = Math.round((isMythicDawn ? 55 : 42) * (1 - econNorm * 0.12));
      const cityFoundChance = (isMythicDawn ? 0.04 : 0.08) * (1 + econNorm * 0.25);
      if (nationCities.length < maxCities && nation.territoryCount > nationCities.length * cityTerrThreshold && this.rng() < cityFoundChance) {
        for (let tries = 0; tries < 25; tries++) {
          const gx = 4 + Math.floor(this.rng() * (gridW - 8));
          const gy = 4 + Math.floor(this.rng() * (gridH - 8));
          const idx = gy * gridW + gx;
          if (owner[idx] !== nIdx) continue;
          const b = biomes[idx];
          if (b === 'mountain' || b === 'snow_peak') continue;
          if (this.cities.some((c) => Math.hypot(c.gx - gx, c.gy - gy) < 12)) continue;

          const cityId = this.uid('city');
          const cityName = generateCityName(this.usedCityNames, this.rng, this.usedNameWords);
          const wx = gx * this.map.cellSize + 5;
          const wy = gy * this.map.cellSize + 5;
          const newCity: City = {
            id: cityId,
            name: cityName,
            nationId: nation.id,
            gx,
            gy,
            x: wx,
            y: wy,
            population: isMythicDawn ? 900 + Math.floor(this.rng() * 900) : 2500 + Math.floor(this.rng() * 2000),
            isCapital: false,
            foundedYear: curYear,
            tier: 1,
            hasRiver: riverFlow[idx] > 0.1 || b === 'fertile_basin',
          };
          this.cities.push(newCity);
          nation.cityIds.push(cityId);
          if (isMythicDawn) {
            this.addEvent({
              year: curYear,
              category: 'growth',
              title: `${nation.name}の民が新集落「${cityName}」を開く`,
              description: `${nation.name}の狩人と採集民が${newCity.hasRiver ? '豊かな水辺に' : '新たな森と草原の境に'}焚き火を移し、新集落「${cityName}」が芽生えた。`,
              nationIds: [nation.id],
              nationNames: [nation.name],
              x: wx,
              y: wy,
              importance: 1,
              tags: ['新集落', nation.name],
            });
          } else {
            const tpl = this.eventBag.pick('new_city', NEW_CITY_TEMPLATES, this.rng);
            const land = newCity.hasRiver ? '豊かな水流を望む地に' : '交易と開拓の要衝に';
            const vars = { n: nation.name, city: cityName, land };
            applyEventStatDelta(nation, tpl.deltaA);
            this.addEvent({
              year: curYear,
              category: 'growth',
              title: renderEventTemplate(tpl.title, vars),
              description: renderEventTemplate(tpl.desc, vars),
              nationIds: [nation.id],
              nationNames: [nation.name],
              x: wx,
              y: wy,
              importance: 1,
              tags: ['新都市', tpl.tag, nation.name],
            });
          }
          break;
        }
      }

      // Era status transitions (keep 支配下 while subjugated; keep 共闘 while in coalition; keep 黎明 during Mythic/Dawn era)
      const isSubjugated = Boolean(nation.subjugatedBy);
      const inCoalition = this.activeCrisis?.coalitionNationIds.includes(nation.id) ?? false;
      const inWar = Object.values(nation.relations).includes('war');
      if (isSubjugated) {
        nation.eraStatus = '支配下';
      } else if (inCoalition) {
        nation.eraStatus = '共闘';
      } else if (inWar) {
        nation.eraStatus = '戦乱';
      } else if (isMythicDawn) {
        nation.eraStatus = '黎明';
      } else if (nation.eraStatus === '戦乱' || nation.eraStatus === '共闘' || nation.eraStatus === '黎明' || nation.eraStatus === '支配下') {
        nation.eraStatus = '興隆';
      } else if (this.rng() < 0.015) {
        const goldenThreshold = 72 - Math.round((econNorm + polNorm) * 4);
        const declineThreshold = 36 - Math.round(econNorm * 5);
        if (nation.stability > goldenThreshold && nation.eraStatus !== '黄金期') {
          nation.eraStatus = '黄金期';
          nation.goldenAges++;
          const tpl = this.eventBag.pick('golden_age', GOLDEN_AGE_TEMPLATES, this.rng);
          const vars = { n: nation.name };
          applyEventStatDelta(nation, tpl.deltaA);
          this.addEvent({
            year: curYear,
            category: 'growth',
            title: renderEventTemplate(tpl.title, vars),
            description: renderEventTemplate(tpl.desc, vars),
            nationIds: [nation.id],
            nationNames: [nation.name],
            x: nation.centroidX,
            y: nation.centroidY,
            importance: 2,
            tags: ['黄金期', tpl.tag, nation.name],
          });
          this.spawnEffect(nation.centroidX, nation.centroidY, '#d4a64a', `${nation.name} ${tpl.effectLabel ?? '黄金期'}`, 'golden', 65);
        } else if (nation.stability < declineThreshold) {
          nation.eraStatus = '衰退';
        } else {
          nation.eraStatus = pick(['興隆', '安定期', '停滞'], this.rng);
        }
      }

      // Stability drift (Politics stabilizes internal order; overextension beyond administrative capacity drags stability)
      const polStabBias = (polNorm - 0.35) * 0.9;
      const overextensionPenalty = !isMythicDawn && nation.territoryCount > 180 + nation.politicsLevel * 0.6 ? -0.35 : 0;
      nation.stability = Math.max(
        15,
        Math.min(98, nation.stability + (this.rng() - 0.48) * 3 + polStabBias + overextensionPenalty)
      );
    }

    // Remove dead check if territory dropped to 0
    for (const n of aliveNations) {
      if (n.territoryCount <= 0 && n.alive) {
        this.collapseNation(n, curYear, null);
      }
    }
  }

  private updatePeople(curYear: number): void {
    for (const p of this.people) {
      if (!p.alive) continue;
      const nation = this.nations.find((n) => n.id === p.nationId);
      const lifespan = nation?.genre === 'fantasy' ? 160 : nation?.genre === 'scifi' ? 140 : 76;

      // Wander between nation's cities or near borders
      if (nation && nation.alive && this.rng() < 0.25) {
        const nCities = this.cities.filter((c) => c.nationId === nation.id);
        if (nCities.length > 0) {
          const dest = pick(nCities, this.rng);
          p.targetX = dest.x + (this.rng() - 0.5) * 45;
          p.targetY = dest.y + (this.rng() - 0.5) * 45;
        }
      }

      // Mid-life legendary chapter!
      if (p.bookChapters.length === 1 && curYear - p.birthYear >= Math.floor(lifespan * 0.45) && this.rng() < 0.14) {
        this.appendMidlifeChapter(p, nation ?? null, curYear);
      }

      // Natural passing
      if (curYear - p.birthYear >= lifespan + Math.floor(this.rng() * 18)) {
        p.alive = false;
        p.deathYear = curYear;
        const rivalLabel = p.rivalNationName ?? '近隣諸国';
        const style = p.bookStyle ?? 'classic';
        p.bookChapters.push(
          generateFinalChapter(
            style,
            {
              name: p.name,
              title: p.title,
              role: p.role,
              nationName: p.nationName,
              rivalName: rivalLabel,
              curYear,
            },
            this.rng
          )
        );
      }
    }
  }

  private appendMidlifeChapter(p: NotablePerson, nation: Nation | null, curYear: number): void {
    const rival = nation ? this.findPrimaryRival(nation) : null;
    const rivalName = rival?.name ?? p.rivalNationName ?? '敵対勢力';
    if (rival) {
      p.rivalNationId = rival.id;
      p.rivalNationName = rival.name;
    }
    p.fame = Math.min(100, p.fame + 14);

    const style = p.bookStyle ?? 'classic';
    const chapter = generateMidlifeChapter(
      style,
      {
        name: p.name,
        title: p.title,
        role: p.role,
        nationName: p.nationName,
        rivalName,
        curYear,
      },
      this.rng
    );
    p.bookChapters.push(chapter);
    p.episode = `${p.episode}\n\n【紀元${curYear}年】${chapter.prose}`;
  }

  private updateDiplomacyAndWars(aliveNations: Nation[], curYear: number): void {
    if (aliveNations.length < 2) return;

    // 1. Resolve ongoing wars (border skirmishes, conquests, dramatic comebacks, peace treaties)
    for (let i = 0; i < aliveNations.length; i++) {
      const a = aliveNations[i];
      for (let j = i + 1; j < aliveNations.length; j++) {
        const b = aliveNations[j];
        if (!a.alive || !b.alive) continue;
        if (a.relations[b.id] !== 'war') continue;

        const powerA =
          a.militaryPower * (0.75 + this.rng() * 0.5) +
          a.techLevel * 0.25 +
          a.magicLevel * 0.2 +
          a.economyLevel * 0.14 +
          a.politicsLevel * 0.08;
        const powerB =
          b.militaryPower * (0.75 + this.rng() * 0.5) +
          b.techLevel * 0.25 +
          b.magicLevel * 0.2 +
          b.economyLevel * 0.14 +
          b.politicsLevel * 0.08;

        // Check for dramatic comeback (大逆転) when the weaker side wins!
        const weakerIsA = a.militaryPower < b.militaryPower * 0.78;
        const weakerIsB = b.militaryPower < a.militaryPower * 0.78;
        let winner = powerA >= powerB ? a : b;
        let loser = winner === a ? b : a;
        let isComeback = false;

        if ((weakerIsA && this.rng() < 0.24) || (weakerIsB && this.rng() < 0.24)) {
          winner = weakerIsA ? a : b;
          loser = weakerIsA ? b : a;
          isComeback = true;
        }

        const stolen = this.transferBorderCells(winner, loser, isComeback ? 24 : 14);
        const midX = (winner.centroidX + loser.centroidX) * 0.5;
        const midY = (winner.centroidY + loser.centroidY) * 0.5;

        if (isComeback) {
          const tpl = this.eventBag.pick('battle_comeback', BATTLE_COMEBACK_TEMPLATES, this.rng);
          const vars = { a: winner.name, b: loser.name };
          applyEventStatDelta(winner, tpl.deltaA);
          applyEventStatDelta(loser, tpl.deltaB);
          this.addEvent({
            year: curYear,
            category: 'war',
            title: renderEventTemplate(tpl.title, vars),
            description: renderEventTemplate(tpl.desc, vars),
            nationIds: [winner.id, loser.id],
            nationNames: [winner.name, loser.name],
            x: midX,
            y: midY,
            importance: 3,
            tags: ['大逆転', tpl.tag, winner.name, loser.name],
          });
          this.spawnEffect(midX, midY, '#d4a64a', `${tpl.effectLabel ?? '大逆転！'} ${winner.name}`, 'battle', 72);
        } else if (stolen > 0 && this.rng() < 0.35) {
          this.spawnEffect(midX, midY, '#a63429', `激戦`, 'battle', 46);
        }

        // War-driven cultural/religious/musical diffusion between warring neighbors
        if (stolen > 0 && winner.alive && loser.alive && this.rng() < 0.24) {
          const src = this.rng() < 0.72 ? winner : loser;
          const dst = src === winner ? loser : winner;
          this.propagateCultureBetween(src, dst, 'war', curYear);
        }

        // Check total collapse of loser
        if (loser.territoryCount <= 6) {
          this.collapseNation(loser, curYear, winner);
          winner.warsWon++;
        } else if (this.rng() < 0.26) {
          // Peace treaty
          a.relations[b.id] = 'rival';
          b.relations[a.id] = 'rival';
          winner.warsWon++;
          const tpl = this.eventBag.pick('ceasefire', CEASEFIRE_TEMPLATES, this.rng);
          const vars = { a: a.name, b: b.name };
          applyEventStatDelta(a, tpl.deltaA);
          applyEventStatDelta(b, tpl.deltaB);
          this.addEvent({
            year: curYear,
            category: 'diplomacy',
            title: renderEventTemplate(tpl.title, vars),
            description: renderEventTemplate(tpl.desc, vars),
            nationIds: [a.id, b.id],
            nationNames: [a.name, b.name],
            x: midX,
            y: midY,
            importance: 2,
            tags: ['停戦', tpl.tag, a.name, b.name],
          });
        }
      }
    }

    // 2. Spark new alliances, trade pacts, rivalries, wars, or betrayals
    if (this.rng() < 0.48) {
      const a = pick(aliveNations, this.rng);
      const others = aliveNations.filter((n) => n.id !== a.id);
      if (others.length === 0) return;

      // Prefer closer neighbors
      others.sort(
        (u, v) =>
          Math.hypot(u.centroidX - a.centroidX, u.centroidY - a.centroidY) -
          Math.hypot(v.centroidX - a.centroidX, v.centroidY - a.centroidY)
      );
      const b = others[Math.floor(this.rng() * Math.min(3, others.length))];
      // Maintain truce between coalition partners or subjugated vassals during an active global threat
      if (
        this.activeCrisis &&
        ((this.activeCrisis.coalitionNationIds.includes(a.id) &&
          this.activeCrisis.coalitionNationIds.includes(b.id)) ||
          a.subjugatedBy ||
          b.subjugatedBy)
      ) {
        return;
      }
      const curRel = a.relations[b.id] ?? 'neutral';
      const midX = (a.centroidX + b.centroidX) * 0.5;
      const midY = (a.centroidY + b.centroidY) * 0.5;
      const avgPolNorm = Math.min(1, ((a.politicsLevel + b.politicsLevel) * 0.5) / 600);
      const avgEconNorm = Math.min(1, ((a.economyLevel + b.economyLevel) * 0.5) / 600);
      const betrayChance = Math.max(0.08, 0.24 - avgPolNorm * 0.12);
      const warBannedPair =
        a.activeProhibition?.kind === 'ban_war' || b.activeProhibition?.kind === 'ban_war';

      if (curRel === 'ally' && !warBannedPair && this.rng() < betrayChance) {
        // 裏切りイベント（30パターン：軍事10・外交経済10・奸臣/占い師等のそそのかしによる周辺被害10）
        a.relations[b.id] = 'war';
        b.relations[a.id] = 'war';
        a.eraStatus = '戦乱';
        b.eraStatus = '戦乱';

        const tpl = pick(BETRAYAL_EVENT_TEMPLATES, this.rng);
        const applyBetrayalDelta = (target: Nation, d: BetrayalStatDelta | undefined) => {
          if (!d) return;
          if (d.military) target.militaryPower = Math.max(5, Math.min(999, target.militaryPower + d.military));
          if (d.politics) target.politicsLevel = Math.max(5, Math.min(999, target.politicsLevel + d.politics));
          if (d.economy) target.economyLevel = Math.max(5, Math.min(999, target.economyLevel + d.economy));
          if (d.culture) target.cultureLevel = Math.max(5, Math.min(999, target.cultureLevel + d.culture));
          if (d.stability) target.stability = Math.max(12, Math.min(98, target.stability + d.stability));
        };

        applyBetrayalDelta(a, tpl.betrayerDelta);
        applyBetrayalDelta(b, tpl.victimDelta);

        // そそのかし系など周辺波及がある場合は、近隣の生存国最大2か国にも被害を与える
        const bystanders: Nation[] = [];
        if (tpl.bystanderDelta) {
          const candidates = this.nations
            .filter((n) => n.alive && n.id !== a.id && n.id !== b.id)
            .sort((n1, n2) => {
              const d1 = (n1.centroidX - midX) ** 2 + (n1.centroidY - midY) ** 2;
              const d2 = (n2.centroidX - midX) ** 2 + (n2.centroidY - midY) ** 2;
              return d1 - d2;
            })
            .slice(0, 2);
          for (const other of candidates) {
            applyBetrayalDelta(other, tpl.bystanderDelta);
            bystanders.push(other);
          }
        }

        const bystanderNames = bystanders.map((n) => n.name);
        this.addEvent({
          year: curYear,
          category: 'hero_betrayal',
          title: tpl.title(a.name, b.name),
          description: tpl.description(a.name, b.name, bystanderNames),
          nationIds: [a.id, b.id, ...bystanders.map((n) => n.id)],
          nationNames: [a.name, b.name, ...bystanderNames],
          x: midX,
          y: midY,
          importance: 3,
          tags: [...tpl.tags, a.name, b.name],
          dualNote: {
            leftLabel: tpl.leftLabel(a.name),
            leftText: tpl.leftText(a.name, b.name),
            rightLabel: tpl.rightLabel(b.name),
            rightText: tpl.rightText(a.name, b.name),
          },
        });
        this.spawnEffect(midX, midY, '#a63429', tpl.effectLabel, 'battle', 66);
      } else if (curRel === 'neutral') {
        const roll = this.rng();
        const tradeCut = 0.34 + avgEconNorm * 0.08;
        const allyCut = tradeCut + 0.22 + avgPolNorm * 0.08;
        const rivalCut = Math.min(0.88, allyCut + 0.20);
        if (roll < tradeCut) {
          a.relations[b.id] = 'trade';
          b.relations[a.id] = 'trade';
          const tpl = this.eventBag.pick('trade_pact', TRADE_PACT_TEMPLATES, this.rng);
          const vars = { a: a.name, b: b.name };
          applyEventStatDelta(a, tpl.deltaA);
          applyEventStatDelta(b, tpl.deltaB);
          const statNote = formatEventStatDeltaSummary(tpl.deltaA);
          this.addEvent({
            year: curYear,
            category: 'diplomacy',
            title: renderEventTemplate(tpl.title, vars),
            description: `${renderEventTemplate(tpl.desc, vars)}${statNote ? `（${statNote}）` : ''}`,
            nationIds: [a.id, b.id],
            nationNames: [a.name, b.name],
            x: midX,
            y: midY,
            importance: 1,
            tags: ['交易', '通商', tpl.tag, a.name, b.name],
          });
          this.spawnEffect(midX, midY, '#2f7c78', tpl.effectLabel ?? '交易路開通', 'ripple', 48);
          if (this.rng() < 0.55) {
            this.propagateCultureBetween(a, b, 'trade', curYear);
          }
        } else if (roll < allyCut || warBannedPair) {
          a.relations[b.id] = 'ally';
          b.relations[a.id] = 'ally';
          const tpl = this.eventBag.pick('alliance_formed', ALLIANCE_FORMED_TEMPLATES, this.rng);
          const vars = { a: a.name, b: b.name };
          applyEventStatDelta(a, tpl.deltaA);
          applyEventStatDelta(b, tpl.deltaB);
          const statNote = formatEventStatDeltaSummary(tpl.deltaA);
          this.addEvent({
            year: curYear,
            category: 'diplomacy',
            title: renderEventTemplate(tpl.title, vars),
            description: `${renderEventTemplate(tpl.desc, vars)}${statNote ? `（${statNote}）` : ''}`,
            nationIds: [a.id, b.id],
            nationNames: [a.name, b.name],
            x: midX,
            y: midY,
            importance: 2,
            tags: ['同盟', tpl.tag, a.name, b.name],
          });
          this.spawnEffect(midX, midY, '#2e6f4e', tpl.effectLabel ?? '同盟締結', 'ripple', 50);
        } else if (roll < rivalCut) {
          a.relations[b.id] = 'rival';
          b.relations[a.id] = 'rival';
        } else {
          a.relations[b.id] = 'war';
          b.relations[a.id] = 'war';
          a.eraStatus = '戦乱';
          b.eraStatus = '戦乱';
          const tpl = this.eventBag.pick('war_outbreak', WAR_OUTBREAK_TEMPLATES, this.rng);
          const vars = { a: a.name, b: b.name };
          applyEventStatDelta(a, tpl.deltaA);
          applyEventStatDelta(b, tpl.deltaB);
          this.addEvent({
            year: curYear,
            category: 'war',
            title: renderEventTemplate(tpl.title, vars),
            description: renderEventTemplate(tpl.desc, vars),
            nationIds: [a.id, b.id],
            nationNames: [a.name, b.name],
            x: midX,
            y: midY,
            importance: 2,
            tags: ['開戦', tpl.tag, a.name, b.name],
          });
          this.spawnEffect(midX, midY, '#a63429', tpl.effectLabel ?? '開戦！', 'battle', 60);
        }
      } else if (curRel === 'trade') {
        const roll = this.rng();
        const upgradeCut = 0.42 + avgPolNorm * 0.1;
        if (roll < upgradeCut) {
          a.relations[b.id] = 'ally';
          b.relations[a.id] = 'ally';
          const tpl = this.eventBag.pick('trade_to_alliance', TRADE_TO_ALLIANCE_TEMPLATES, this.rng);
          const vars = { a: a.name, b: b.name };
          applyEventStatDelta(a, tpl.deltaA);
          applyEventStatDelta(b, tpl.deltaB);
          const statNote = formatEventStatDeltaSummary(tpl.deltaA);
          this.addEvent({
            year: curYear,
            category: 'diplomacy',
            title: renderEventTemplate(tpl.title, vars),
            description: `${renderEventTemplate(tpl.desc, vars)}${statNote ? `（${statNote}）` : ''}`,
            nationIds: [a.id, b.id],
            nationNames: [a.name, b.name],
            x: midX,
            y: midY,
            importance: 2,
            tags: ['同盟', '交易発展', tpl.tag, a.name, b.name],
          });
          this.spawnEffect(midX, midY, '#2e6f4e', tpl.effectLabel ?? '同盟締結', 'ripple', 50);
        } else if (roll < 0.78) {
          this.propagateCultureBetween(a, b, 'trade', curYear);
        } else if (!warBannedPair) {
          a.relations[b.id] = 'rival';
          b.relations[a.id] = 'rival';
        }
      } else if (curRel === 'rival' && !warBannedPair && this.rng() < 0.45) {
        a.relations[b.id] = 'war';
        b.relations[a.id] = 'war';
        a.eraStatus = '戦乱';
        b.eraStatus = '戦乱';
        const tpl = this.eventBag.pick('rival_total_war', RIVAL_TOTAL_WAR_TEMPLATES, this.rng);
        const vars = { a: a.name, b: b.name };
        applyEventStatDelta(a, tpl.deltaA);
        applyEventStatDelta(b, tpl.deltaB);
        this.addEvent({
          year: curYear,
          category: 'war',
          title: renderEventTemplate(tpl.title, vars),
          description: renderEventTemplate(tpl.desc, vars),
          nationIds: [a.id, b.id],
          nationNames: [a.name, b.name],
          x: midX,
          y: midY,
          importance: 2,
          tags: ['宿敵対決', '全面戦争', tpl.tag, a.name, b.name],
        });
        this.spawnEffect(midX, midY, '#a63429', tpl.effectLabel ?? '宿敵激突', 'battle', 60);
      }
    }
  }

  private transferBorderCells(winner: Nation, loser: Nation, count: number): number {
    const wIdx = this.nations.indexOf(winner);
    const lIdx = this.nations.indexOf(loser);
    if (wIdx === -1 || lIdx === -1) return 0;

    const { gridW, gridH, owner } = this.map;
    const borderCells: number[] = [];

    for (let gy = 1; gy < gridH - 1; gy++) {
      for (let gx = 1; gx < gridW - 1; gx++) {
        const idx = gy * gridW + gx;
        if (owner[idx] !== lIdx) continue;
        if (
          owner[idx - 1] === wIdx ||
          owner[idx + 1] === wIdx ||
          owner[idx - gridW] === wIdx ||
          owner[idx + gridW] === wIdx
        ) {
          borderCells.push(idx);
        }
      }
    }

    // If non-adjacent naval war, pick loser cells closest to winner centroid
    if (borderCells.length === 0) {
      for (let gy = 1; gy < gridH - 1; gy += 2) {
        for (let gx = 1; gx < gridW - 1; gx += 2) {
          const idx = gy * gridW + gx;
          if (owner[idx] === lIdx) borderCells.push(idx);
        }
      }
      borderCells.sort((aIdx, bIdx) => {
        const ax = (aIdx % gridW) * this.map.cellSize;
        const ay = Math.floor(aIdx / gridW) * this.map.cellSize;
        const bx = (bIdx % gridW) * this.map.cellSize;
        const by = Math.floor(bIdx / gridW) * this.map.cellSize;
        return (
          Math.hypot(ax - winner.centroidX, ay - winner.centroidY) -
          Math.hypot(bx - winner.centroidX, by - winner.centroidY)
        );
      });
    }

    let transferred = 0;
    const limit = Math.min(count, borderCells.length);
    for (let i = 0; i < limit; i++) {
      const idx = borderCells[i];
      owner[idx] = wIdx;
      winner.territoryCount++;
      loser.territoryCount--;
      transferred++;
    }

    if (transferred > 0) {
      // Capture any cities sitting on newly won tiles
      for (const c of this.cities) {
        if (c.nationId === loser.id && owner[c.gy * gridW + c.gx] === wIdx) {
          c.nationId = winner.id;
          c.isCapital = false;
          loser.cityIds = loser.cityIds.filter((id) => id !== c.id);
          winner.cityIds.push(c.id);
        }
      }
      this.territoryDirty = true;
    }
    return transferred;
  }

  private collapseNation(
    nation: Nation,
    curYear: number,
    conqueror: Nation | null,
    options?: {
      leaveUnclaimed?: boolean;
      scarWasteland?: boolean;
      skipEvent?: boolean;
      customTitle?: string;
      customDescription?: string;
      category?: EventCategory;
      tags?: string[];
      highlighted?: boolean;
      highlightReason?: string;
      dualNote?: ChronicleEvent['dualNote'];
      ruinSiteKind?: RuinSiteKind;
    }
  ): void {
    nation.alive = false;
    nation.fallenYear = curYear;
    nation.eraStatus = '滅亡';
    nation.subjugatedBy = null;
    const nIdx = this.nations.indexOf(nation);
    let cIdx = conqueror ? this.nations.indexOf(conqueror) : -1;

    // After Year 1800, if a nation collapses without a conqueror, partition to nearest alive neighbor
    // unless leaveUnclaimed is requested (e.g., annihilated by a Great Calamity)
    if (cIdx === -1 && curYear >= 1800 && !options?.leaveUnclaimed) {
      const nearest = this.nations
        .filter((other) => other.alive && other.id !== nation.id)
        .sort(
          (a, b) =>
            Math.hypot(a.centroidX - nation.centroidX, a.centroidY - nation.centroidY) -
            Math.hypot(b.centroidX - nation.centroidX, b.centroidY - nation.centroidY)
        )[0];
      if (nearest) {
        cIdx = this.nations.indexOf(nearest);
        conqueror = nearest;
      }
    }

    for (let i = 0; i < this.map.owner.length; i++) {
      if (this.map.owner[i] === nIdx) {
        this.map.owner[i] = cIdx;
        if (conqueror) conqueror.territoryCount++;
        if (options?.scarWasteland && isLandBiome(this.map.biomes[i]) && this.rng() < 0.45) {
          this.map.biomes[i] = 'wasteland';
        }
      }
    }
    nation.territoryCount = 0;
    nation.population = 0;
    nation.history.push({
      year: curYear,
      power: 0,
      population: 0,
      techLevel: Math.round(nation.techLevel),
      magicLevel: Math.round(nation.magicLevel),
      cultureLevel: Math.round(nation.cultureLevel),
      militaryPower: Math.round(nation.militaryPower),
      economyLevel: Math.round(nation.economyLevel),
      politicsLevel: Math.round(nation.politicsLevel),
    });
    this.territoryDirty = true;

    // Leave an Ancient Ruin / Dungeon marker at the fallen nation's former capital / heartland
    const ruin = this.createAncientRuinForNation(nation, curYear);
    if (ruin && options?.ruinSiteKind) {
      ruin.siteKind = options.ruinSiteKind;
    }
    this.handleMegastructuresOnNationCollapse(nation, conqueror, curYear);

    if (!options?.skipEvent) {
      this.addEvent({
        year: curYear,
        category: options?.category ?? 'tragedy_comedy',
        title: options?.customTitle ?? `${nation.name}の滅亡`,
        description:
          options?.customDescription ??
          (conqueror
            ? `${conqueror.name}の猛攻の前に抗しきれず、${formatHistoricalYear(nation.foundedYear)}から続いた${nation.name}はついに歴史の舞台から姿を消し、旧都は古代遺跡として地図に刻まれた。`
            : `長年の衰退と内乱の果てに、かつて栄華を誇った${nation.name}は静かに崩壊し、その都は古代遺跡へと還った。`),
        nationIds: conqueror ? [nation.id, conqueror.id] : [nation.id],
        nationNames: conqueror ? [nation.name, conqueror.name] : [nation.name],
        x: nation.centroidX,
        y: nation.centroidY,
        importance: 3,
        highlighted: options?.highlighted,
        highlightReason: options?.highlightReason,
        tags: options?.tags ?? ['滅亡', '遺跡', nation.name],
        dualNote: options?.dualNote,
      });
    }
  }

  private createAncientRuinForNation(nation: Nation, curYear: number): AncientRuin | null {
    const cap =
      this.cities.find((c) => c.id === nation.capitalId) ??
      this.cities.find((c) => c.nationId === nation.id);
    const gx = cap ? cap.gx : Math.max(1, Math.min(this.map.gridW - 2, Math.floor(nation.centroidX / this.map.cellSize)));
    const gy = cap ? cap.gy : Math.max(1, Math.min(this.map.gridH - 2, Math.floor(nation.centroidY / this.map.cellSize)));
    const x = cap ? cap.x : (gx + 0.5) * this.map.cellSize;
    const y = cap ? cap.y : (gy + 0.5) * this.map.cellSize;

    // Avoid overlapping an existing ruin directly on the same tile
    if (this.ruins.some((r) => Math.hypot(r.gx - gx, r.gy - gy) < 4)) {
      return null;
    }

    const siteName = cap ? `旧${nation.name}・${cap.name}遺跡` : `旧${nation.name}古代遺跡`;
    const ruin: AncientRuin = {
      id: this.uid('ruin'),
      siteKind: 'ruin',
      name: siteName,
      formerNationId: nation.id,
      formerNationName: nation.name,
      formerGenre: nation.genre,
      formerReligion: nation.religion,
      formerArtStyle: nation.artStyle,
      formerMusicStyle: nation.musicStyle,
      foundedYear: nation.foundedYear,
      fallenYear: curYear,
      gx,
      gy,
      x,
      y,
      excavated: false,
      excavatedYear: null,
      excavatedByNationId: null,
      excavatedByNationName: null,
      relicTitle: null,
      bonusSummary: null,
      excavationProgress: 0,
      color: nation.borderColor,
    };

    this.ruins.push(ruin);
    if (this.ruins.length > 40) {
      // Drop oldest excavated ruin first to keep map clean
      const oldIdx = this.ruins.findIndex((r) => r.excavated);
      this.ruins.splice(oldIdx >= 0 ? oldIdx : 0, 1);
    }
    this.spawnEffect(x, y, '#7d6242', `🏛 遺跡誕生：${siteName}`, 'ripple', 52);
    return ruin;
  }

  private findNationControllingOrBorderingRuin(ruin: AncientRuin): Nation | null {
    const { gridW, gridH, owner } = this.map;
    const directIdx = owner[ruin.gy * gridW + ruin.gx];
    if (directIdx >= 0 && directIdx < this.nations.length) {
      const n = this.nations[directIdx];
      if (n.alive && n.id !== ruin.formerNationId) return n;
    }
    // Check bordering tiles within 3 cells
    for (let rad = 1; rad <= 3; rad++) {
      for (let dy = -rad; dy <= rad; dy++) {
        for (let dx = -rad; dx <= rad; dx++) {
          if (Math.abs(dx) !== rad && Math.abs(dy) !== rad) continue;
          const nx = ruin.gx + dx;
          const ny = ruin.gy + dy;
          if (nx < 0 || nx >= gridW || ny < 0 || ny >= gridH) continue;
          const o = owner[ny * gridW + nx];
          if (o >= 0 && o < this.nations.length) {
            const n = this.nations[o];
            if (n.alive && n.id !== ruin.formerNationId) return n;
          }
        }
      }
    }
    return null;
  }

  private updateAncientRuins(aliveNations: Nation[], curYear: number): void {
    if (aliveNations.length === 0) return;
    for (const ruin of this.ruins) {
      if (ruin.excavated || ruin.siteKind === 'legend_monument') continue;
      // Give fallen civilizations a brief historical interval before later nations excavate them
      if (curYear - ruin.fallenYear < 32) continue;

      const explorer = this.findNationControllingOrBorderingRuin(ruin);
      if (!explorer) continue;

      const techBonus = Math.min(10, Math.floor(explorer.techLevel / 35));
      ruin.excavationProgress = Math.min(
        100,
        ruin.excavationProgress + 12 + techBonus + Math.floor(this.rng() * 14)
      );
      if (ruin.excavationProgress >= 100) {
        this.completeRuinExcavation(ruin, explorer, curYear);
        break; // At most one excavation celebration per tick
      }
    }
  }

  /**
   * 過去に悪いものを封印した遺跡を発掘した際の整合性ある復活処理。
   * 無関係な遺物を出さず、封印されていた存在そのものが復活して発掘国・周辺国へ被害を波及させる。
   * 世界的脅威の封印跡かつ現在進行中の危機が無い場合は、一定確率で世界的危機として再臨させる。
   */
  private triggerSealedRuinRevival(
    ruin: AncientRuin,
    nation: Nation,
    curYear: number,
    teamName?: string,
    leaderName?: string
  ): void {
    const sealed = ruin.sealedThreat;
    if (!sealed) return;

    ruin.excavated = true;
    ruin.excavatedYear = curYear;
    ruin.excavatedByNationId = nation.id;
    ruin.excavatedByNationName = nation.name;
    ruin.excavationProgress = 100;
    this.excavatedRuinsCount++;

    // 近隣の生存国（最大3か国）を波及対象として抽出
    const neighbors = this.nations
      .filter((n) => n.alive && n.id !== nation.id)
      .sort((a, b) => {
        const da = (a.centroidX - ruin.x) ** 2 + (a.centroidY - ruin.y) ** 2;
        const db = (b.centroidX - ruin.x) ** 2 + (b.centroidY - ruin.y) ** 2;
        return da - db;
      })
      .slice(0, 3);
    const neighborNames = neighbors.map((n) => n.name);
    const neighborText = neighborNames.length > 0 ? neighborNames.join('・') : '周辺諸国';
    const teamIntro = teamName && leaderName ? `${nation.name}の${teamName}（隊長${leaderName}）` : `${nation.name}の発掘調査隊`;

    let title = '';
    let description = '';
    let bonusSummary = '';
    let fxLabel = '';
    let leftText = '';
    let rightText = '';
    let reignitedCrisis = false;

    if (sealed.kind === 'cursed_blade') {
      // 呪われし魔剣の復活：強大な武力と引き換えに国内の安定・政治が急落し隣国と戦乱へ
      nation.militaryPower = Math.min(999, nation.militaryPower + 22);
      nation.magicLevel = Math.min(999, nation.magicLevel + 12);
      nation.stability = Math.max(12, nation.stability - 18);
      nation.politicsLevel = Math.max(5, nation.politicsLevel - 14);
      nation.eraStatus = '戦乱';
      for (const nb of neighbors) {
        nb.stability = Math.max(12, nb.stability - 9);
        nb.economyLevel = Math.max(5, nb.economyLevel - 8);
      }
      if (neighbors[0] && nation.relations[neighbors[0].id] !== 'war') {
        nation.relations[neighbors[0].id] = 'war';
        neighbors[0].relations[nation.id] = 'war';
        neighbors[0].eraStatus = '戦乱';
      }
      bonusSummary = '軍事+22・魔導+12・安定-18・政治-14（周辺国へ戦乱波及）';
      title = `【封印解除・魔剣復活】${nation.name}が「${ruin.name}」の封印を解き、呪われし魔剣「${sealed.threatName}」が復活！`;
      description = `${teamIntro}が紀元${sealed.sealedYear}年に封じられた「${ruin.name}」の封印を破った瞬間、呪われし魔剣「${sealed.threatName}」が再び世に放たれた！ 魔剣の怨念は${nation.name}の将兵を狂暴な戦意へ駆り立て、国内の秩序を乱すとともに${neighborText}へ戦乱の火種を広げた。（${bonusSummary}）`;
      fxLabel = `⚔ 魔剣復活：${sealed.threatName}`;
      leftText = `「封印を解いた途端、刃から血のような冷気が噴き出した……あれは人の手に余る災いだ。」`;
      rightText = `「かつて老鍛冶師が命懸けで封じた『${sealed.threatName}』が、ついに再び歴史へ牙を剥いたのだ。」`;
    } else {
      // 魔王・地底勢力・古竜・疫病など過去の災厄の復活
      nation.stability = Math.max(12, nation.stability - 16);
      nation.economyLevel = Math.max(5, nation.economyLevel - 14);
      nation.militaryPower = Math.max(5, nation.militaryPower - 10);
      nation.eraStatus = '戦乱';
      for (const nb of neighbors) {
        nb.stability = Math.max(12, nb.stability - 10);
        nb.economyLevel = Math.max(5, nb.economyLevel - 10);
        nb.militaryPower = Math.max(5, nb.militaryPower - 6);
      }

      // 世界的脅威の封印跡で、現在進行中の危機がなければ45%の確率で世界的危機として再臨
      if (
        sealed.canReigniteGlobalCrisis &&
        !this.activeCrisis &&
        this.rng() < 0.45 &&
        sealed.kind !== 'ancient_miasma' &&
        sealed.kind !== 'forbidden_magic'
      ) {
        const started = this.triggerGlobalCrisis(sealed.kind as GlobalThreatKind, curYear);
        const revived = this.activeCrisis as { threatName: string } | null;
        if (started && revived) {
          revived.threatName = `${sealed.threatName}（再臨）`;
          reignitedCrisis = true;
        }
      }

      bonusSummary = reignitedCrisis
        ? '安定-16・経済-14・軍事-10・世界的危機が再臨！'
        : '安定-16・経済-14・軍事-10（周辺諸国へ災厄波及）';
      title = reignitedCrisis
        ? `【封印崩壊・災厄再臨】${nation.name}が「${ruin.name}」を発掘し、「${sealed.threatName}」が完全復活！`
        : `【封印崩壊・災厄復活】${nation.name}が「${ruin.name}」の封印を破り、「${sealed.threatName}」の残滓が復活！`;
      description = `${teamIntro}が紀元${sealed.sealedYear}年に封じられた「${ruin.name}」を開封してしまった結果、かつて大陸を震撼させた「${sealed.threatName}」が再び目覚めた！ 溢れ出した災厄は${nation.name}のみならず${neighborText}の領土と民を激しく襲い、${reignitedCrisis ? 'ついに新たな世界的危機として大陸全土を巻き込み始めた。' : '一帯に深い傷跡と戦慄を残した。'}（${bonusSummary}）`;
      fxLabel = `☢ 封印崩壊：${sealed.threatName}`;
      leftText = `「遺跡の奥に眠っていたのは宝ではなかった……かつて封じられた『${sealed.threatName}』そのものだったのだ！」`;
      rightText = `「紀元${sealed.sealedYear}年の悪夢が蘇った。歴史の警告を忘れた代償はあまりにも大きい。」`;
    }

    ruin.relicTitle = `${sealed.threatName}（封印復活）`;
    ruin.bonusSummary = bonusSummary;

    this.addEvent({
      year: curYear,
      category: reignitedCrisis ? 'global_crisis' : 'folklore_occult',
      title,
      description,
      nationIds: [nation.id, ...neighbors.map((n) => n.id)],
      nationNames: [nation.name, ...neighborNames],
      x: ruin.x,
      y: ruin.y,
      importance: 3,
      highlighted: true,
      highlightReason: '封印遺跡の災厄復活',
      tags: ['遺跡', '封印解除', '災厄復活', sealed.threatName, nation.name],
      dualNote: {
        leftLabel: teamName ? `${teamName}の緊急報告` : `${nation.name}発掘隊の緊急報告`,
        leftText,
        rightLabel: '年代記の語り部',
        rightText,
      },
    });

    this.spawnEffect(ruin.x, ruin.y, '#9e2e24', fxLabel, 'crisis', 92);
    this.onRuinExcavated?.(ruin);
  }

  private completeRuinExcavation(ruin: AncientRuin, nation: Nation, curYear: number): void {
    // 過去に悪いものを封印した遺跡の場合は、必ず封印対象の復活イベントを起こす
    if (ruin.sealedThreat) {
      this.triggerSealedRuinRevival(ruin, nation, curYear);
      return;
    }

    ruin.excavated = true;
    ruin.excavatedYear = curYear;
    ruin.excavatedByNationId = nation.id;
    ruin.excavatedByNationName = nation.name;
    ruin.excavationProgress = 100;
    this.excavatedRuinsCount++;

    const discovery = pickExcavationDiscovery(ruin.formerGenre, this.rng);
    nation.techLevel = Math.max(1, Math.min(999, nation.techLevel + discovery.techDelta));
    nation.magicLevel = Math.max(1, Math.min(999, nation.magicLevel + discovery.magicDelta));
    nation.cultureLevel = Math.max(1, Math.min(999, nation.cultureLevel + discovery.cultureDelta));
    nation.militaryPower = Math.max(5, Math.min(999, nation.militaryPower + discovery.militaryDelta));
    nation.economyLevel = Math.max(5, Math.min(999, nation.economyLevel + discovery.economyDelta));
    nation.politicsLevel = Math.max(5, Math.min(999, nation.politicsLevel + discovery.politicsDelta));
    nation.stability = Math.max(12, Math.min(98, nation.stability + discovery.stabilityDelta));

    const parts: string[] = [];
    if (discovery.techDelta !== 0) parts.push(`科学${discovery.techDelta > 0 ? '+' : ''}${discovery.techDelta}`);
    if (discovery.magicDelta !== 0) parts.push(`魔導${discovery.magicDelta > 0 ? '+' : ''}${discovery.magicDelta}`);
    if (discovery.cultureDelta !== 0) parts.push(`文化${discovery.cultureDelta > 0 ? '+' : ''}${discovery.cultureDelta}`);
    if (discovery.militaryDelta !== 0) parts.push(`軍事${discovery.militaryDelta > 0 ? '+' : ''}${discovery.militaryDelta}`);
    if (discovery.economyDelta !== 0) parts.push(`経済${discovery.economyDelta > 0 ? '+' : ''}${discovery.economyDelta}`);
    if (discovery.politicsDelta !== 0) parts.push(`政治${discovery.politicsDelta > 0 ? '+' : ''}${discovery.politicsDelta}`);
    if (discovery.stabilityDelta !== 0) parts.push(`安定${discovery.stabilityDelta > 0 ? '+' : ''}${discovery.stabilityDelta}`);
    const bonusSummary = parts.join('・');

    ruin.relicTitle = discovery.relicTitle;
    ruin.bonusSummary = bonusSummary;

    const teamName = pick(EXPEDITION_TEAM_PREFIXES, this.rng);
    const leaderName = pick(EXPEDITION_LEADER_NAMES, this.rng);
    const isLegendRuin = ruin.siteKind === 'legend_ruin';
    const isNegative = discovery.polarity === 'negative';
    const eventCategory: EventCategory =
      isNegative || discovery.kind === 'ancient_curse'
        ? 'folklore_occult'
        : discovery.kind === 'lost_tech'
          ? 'science_magic'
          : discovery.kind === 'mythic_relic'
            ? 'religion_art'
            : 'academia_culture';

    const descBody = discovery.descTemplate(teamName, leaderName, nation.name, ruin.name);
    this.addEvent({
      year: curYear,
      category: eventCategory,
      title: isNegative
        ? `【遺跡異変・${discovery.headlineTag}】${nation.name}が「${ruin.name}」で「${discovery.relicTitle}」に遭遇！`
        : isLegendRuin
          ? `【伝承遺跡調査・${discovery.headlineTag}】${nation.name}が「${ruin.name}」から「${discovery.relicTitle}」を発見！`
          : `【遺跡発掘・${discovery.headlineTag}】${nation.name}が${ruin.name}から「${discovery.relicTitle}」を発掘！`,
      description: `${descBody}（${bonusSummary}）`,
      nationIds: [nation.id, ruin.formerNationId],
      nationNames: [nation.name, ruin.formerNationName],
      x: ruin.x,
      y: ruin.y,
      importance: 3,
      tags: ['遺跡', '発掘', '考古学', discovery.headlineTag, ruin.formerNationName, nation.name],
      dualNote: {
        leftLabel: `${nation.name}・${teamName}`,
        leftText: discovery.leftNote(leaderName, discovery.relicTitle),
        rightLabel: '古代史の語り部',
        rightText: discovery.rightNote(ruin.name),
      },
    });

    const fxColor = isNegative ? '#9e3a2e' : discovery.polarity === 'mixed' ? '#7d4b8a' : '#b5862e';
    this.spawnEffect(
      ruin.x,
      ruin.y,
      fxColor,
      `${isNegative ? '⚠' : '🏛'} ${discovery.headlineTag}：${discovery.relicTitle}`,
      isNegative ? 'ripple' : 'golden',
      76
    );
    this.onRuinExcavated?.(ruin);
  }

  /** Helper for deterministic testing: ensures a ruin exists and excavates it with a controlling/alive nation */
  public triggerRuinExcavation(): boolean {
    const alive = this.nations.filter((n) => n.alive);
    if (alive.length === 0) return false;
    const curYear = Math.floor(this.year);

    let ruin = this.ruins.find((r) => !r.excavated);
    if (!ruin) {
      // Create a relic site from an ancient forerunner civilization near the first alive nation
      const host = alive[0];
      const cap = this.cities.find((c) => c.id === host.capitalId);
      const gx = cap ? Math.max(2, Math.min(this.map.gridW - 3, cap.gx + 2)) : Math.floor(host.centroidX / this.map.cellSize);
      const gy = cap ? Math.max(2, Math.min(this.map.gridH - 3, cap.gy + 2)) : Math.floor(host.centroidY / this.map.cellSize);
      ruin = {
        id: this.uid('ruin'),
        siteKind: 'ruin',
        name: '先史大河文明の古代遺跡',
        formerNationId: 'ancient_forerunner',
        formerNationName: '先史大河文明',
        formerGenre: pick(['historical', 'fantasy', 'scifi'] as const, this.rng),
        formerReligion: '原初星辰信仰',
        formerArtStyle: '古代彩陶様式',
        formerMusicStyle: '石笛と骨琴の調べ',
        foundedYear: 0,
        fallenYear: Math.max(0, curYear - 120),
        gx,
        gy,
        x: (gx + 0.5) * this.map.cellSize,
        y: (gy + 0.5) * this.map.cellSize,
        excavated: false,
        excavatedYear: null,
        excavatedByNationId: null,
        excavatedByNationName: null,
        relicTitle: null,
        bonusSummary: null,
        excavationProgress: 0,
        color: '#7d6242',
      };
      this.ruins.push(ruin);
    }

    const explorer = this.findNationControllingOrBorderingRuin(ruin) ?? alive[0];
    this.completeRuinExcavation(ruin, explorer, curYear);
    return true;
  }

  /**
   * Seeds mythic ancient dungeons & prehistoric ruin sites across remote biomes
   * so adventurer teams and expeditions can discover and delve them throughout history.
   */
  private seedMythicDungeons(count: number, curYear = 0): void {
    const { gridW, gridH, biomes, cellSize } = this.map;
    const pool = MYTHIC_DUNGEON_TEMPLATES.filter((t) => !this.usedDungeonNames.has(t.name));
    if (pool.length === 0) return;

    // Shuffle templates deterministically
    const shuffled = [...pool];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    let placed = 0;
    for (const tmpl of shuffled) {
      if (placed >= count) break;
      for (let tries = 0; tries < 90; tries++) {
        const gx = 10 + Math.floor(this.rng() * (gridW - 20));
        const gy = 10 + Math.floor(this.rng() * (gridH - 20));
        const b = biomes[gy * gridW + gx];
        if (!isLandBiome(b)) continue;
        // Prefer mysterious/dramatic biomes (hills, desert, forest, mountain, coast, wasteland)
        if (tries < 55 && b === 'plains') continue;
        if (this.ruins.some((r) => Math.hypot(r.gx - gx, r.gy - gy) < 18)) continue;
        if (this.cities.some((c) => Math.hypot(c.gx - gx, c.gy - gy) < 12)) continue;

        const wx = (gx + 0.5) * cellSize;
        const wy = (gy + 0.5) * cellSize;
        this.usedDungeonNames.add(tmpl.name);
        this.ruins.push({
          id: this.uid('dung'),
          siteKind: 'dungeon',
          name: tmpl.name,
          formerNationId: 'mythic_precursor',
          formerNationName: tmpl.formerNationName,
          formerGenre: tmpl.genre,
          formerReligion: tmpl.religion,
          formerArtStyle: tmpl.artStyle,
          formerMusicStyle: tmpl.musicStyle,
          foundedYear: 0,
          fallenYear: curYear,
          gx,
          gy,
          x: wx,
          y: wy,
          excavated: false,
          excavatedYear: null,
          excavatedByNationId: null,
          excavatedByNationName: null,
          relicTitle: null,
          bonusSummary: null,
          excavationProgress: 0,
          color: tmpl.color,
        });
        placed++;
        break;
      }
    }
  }

  /**
   * Launches adventurer & archaeological expedition teams from nations toward unexcavated ruins/dungeons.
   * Also occasionally uncovers new mythic dungeons in later eras as frontiers open.
   */
  private updateDungeonExpeditions(aliveNations: Nation[], curYear: number): void {
    if (aliveNations.length === 0) return;

    // Occasionally uncover a newly discovered mythic dungeon if few remain unexcavated
    const unexcavated = this.ruins.filter((r) => !r.excavated && r.siteKind !== 'legend_monument');
    if (unexcavated.length < 2 && curYear < MAX_YEAR - 200 && this.rng() < 0.35) {
      this.seedMythicDungeons(1, curYear);
    }

    // Limit concurrent active expeditions on the map to keep visuals calm & clear
    if (this.expeditions.length >= 2) return;
    if (this.rng() > 0.42) return;

    const busySiteIds = new Set(this.expeditions.map((e) => e.targetRuinId));
    const candidates = this.ruins.filter(
      (r) =>
        !r.excavated &&
        r.siteKind !== 'legend_monument' &&
        !busySiteIds.has(r.id) &&
        (r.siteKind === 'dungeon' || curYear - r.fallenYear >= 24)
    );
    if (candidates.length === 0) return;

    const target = pick(candidates, this.rng);
    // Prefer nations that are not currently overwhelmed, with a slight bias toward nearby nations
    const sorted = [...aliveNations].sort(
      (a, b) =>
        Math.hypot(a.centroidX - target.x, a.centroidY - target.y) -
        Math.hypot(b.centroidX - target.x, b.centroidY - target.y)
    );
    const pool = sorted.slice(0, Math.min(4, sorted.length));
    const sender = pick(pool, this.rng);

    this.launchDungeonExpedition(sender, target, curYear);
  }

  private launchDungeonExpedition(
    nation: Nation,
    target: AncientRuin,
    curYear: number
  ): DungeonExpedition {
    const cap =
      this.cities.find((c) => c.id === nation.capitalId) ??
      this.cities.find((c) => c.nationId === nation.id);
    const startX = cap ? cap.x : nation.centroidX;
    const startY = cap ? cap.y : nation.centroidY;
    const teamPrefix = pick(EXPEDITION_TEAM_PREFIXES, this.rng);
    const leaderName = pick(EXPEDITION_LEADER_NAMES, this.rng);

    const exp: DungeonExpedition = {
      id: this.uid('exp'),
      teamName: `${nation.name}${teamPrefix}`,
      leaderName,
      nationId: nation.id,
      nationName: nation.name,
      nationColor: nation.color,
      targetRuinId: target.id,
      targetRuinName: target.name,
      targetSiteKind: target.siteKind,
      startX,
      startY,
      x: startX,
      y: startY,
      targetX: target.x,
      targetY: target.y,
      phase: 'traveling',
      progress: 0,
      startedYear: curYear,
    };
    this.expeditions.push(exp);

    const siteWord = target.siteKind === 'dungeon' ? '古代迷宮' : '古代遺跡';
    this.addEvent({
      year: curYear,
      category: 'academia_culture',
      title: `【遺跡探索隊派遣】${nation.name}が「${target.name}」へ遠征隊を派遣`,
      description: `${nation.name}から${leaderName}率いる${teamPrefix}が出立し、${siteWord}「${target.name}」の踏破と発掘調査を目指して旅立った。`,
      nationIds: [nation.id],
      nationNames: [nation.name],
      x: startX,
      y: startY,
      importance: 1,
      tags: ['遺跡', '迷宮', '探索', '遠征', nation.name, target.name],
    });
    this.spawnEffect(startX, startY, nation.color, `🧭 探索隊出発`, 'ripple', 42);
    return exp;
  }

  private resolveDungeonExpedition(
    exp: DungeonExpedition,
    curYear: number,
    forcedKind?: ExpeditionOutcomeKind
  ): void {
    const nation = this.nations.find((n) => n.id === exp.nationId);
    const site = this.ruins.find((r) => r.id === exp.targetRuinId);
    if (!nation || !nation.alive || !site) return;

    this.expeditionsCount++;

    // 封印遺跡への遠征が完了した場合は、無関係な遺物ではなく封印対象の復活イベントを起こす
    if (site.sealedThreat && !forcedKind) {
      this.triggerSealedRuinRevival(site, nation, curYear, exp.teamName, exp.leaderName);
      return;
    }

    const template = pickExcavationDiscovery(site.formerGenre, this.rng, forcedKind);
    const kind = template.kind;

    // 発見結果のパラメータ変動を適用（プラス・諸刃・純マイナス対応）
    nation.techLevel = Math.max(1, Math.min(999, nation.techLevel + template.techDelta));
    nation.magicLevel = Math.max(1, Math.min(999, nation.magicLevel + template.magicDelta));
    nation.cultureLevel = Math.max(1, Math.min(999, nation.cultureLevel + template.cultureDelta));
    nation.militaryPower = Math.max(5, Math.min(999, nation.militaryPower + template.militaryDelta));
    nation.economyLevel = Math.max(5, Math.min(999, nation.economyLevel + template.economyDelta));
    nation.politicsLevel = Math.max(5, Math.min(999, nation.politicsLevel + template.politicsDelta));
    nation.stability = Math.max(12, Math.min(98, nation.stability + template.stabilityDelta));

    const parts: string[] = [];
    if (template.techDelta !== 0) parts.push(`科学${template.techDelta > 0 ? '+' : ''}${template.techDelta}`);
    if (template.magicDelta !== 0) parts.push(`魔導${template.magicDelta > 0 ? '+' : ''}${template.magicDelta}`);
    if (template.cultureDelta !== 0) parts.push(`文化${template.cultureDelta > 0 ? '+' : ''}${template.cultureDelta}`);
    if (template.militaryDelta !== 0) parts.push(`軍事${template.militaryDelta > 0 ? '+' : ''}${template.militaryDelta}`);
    if (template.economyDelta !== 0) parts.push(`経済${template.economyDelta > 0 ? '+' : ''}${template.economyDelta}`);
    if (template.politicsDelta !== 0) parts.push(`政治${template.politicsDelta > 0 ? '+' : ''}${template.politicsDelta}`);
    if (template.stabilityDelta !== 0) parts.push(`安定${template.stabilityDelta > 0 ? '+' : ''}${template.stabilityDelta}`);
    const bonusSummary = parts.join('・');

    // Mark site excavated / explored
    if (!site.excavated) {
      site.excavated = true;
      site.excavatedYear = curYear;
      site.excavatedByNationId = nation.id;
      site.excavatedByNationName = nation.name;
      site.excavationProgress = 100;
      site.relicTitle = template.relicTitle;
      site.bonusSummary = bonusSummary;
      this.excavatedRuinsCount++;
    }

    const eventCategory: EventCategory =
      kind === 'lost_tech'
        ? 'science_magic'
        : kind === 'mythic_relic'
          ? 'religion_art'
          : kind === 'ancient_curse'
            ? 'folklore_occult'
            : 'academia_culture';

    const titlePrefix = site.siteKind === 'dungeon' ? '迷宮踏破' : '遺跡発掘';
    const desc = template.descTemplate(exp.teamName, exp.leaderName, nation.name, site.name);

    this.addEvent({
      year: curYear,
      category: eventCategory,
      title: `【${titlePrefix}・${template.headlineTag}】${nation.name}が「${site.name}」で「${template.relicTitle}」を発見！`,
      description: `${desc}（${bonusSummary}）`,
      nationIds: [nation.id],
      nationNames: [nation.name],
      x: site.x,
      y: site.y,
      importance: 3,
      highlighted: true,
      highlightReason: `${titlePrefix}・${template.headlineTag}`,
      tags: ['遺跡', '迷宮', '探索', template.headlineTag, nation.name, site.name],
      dualNote: {
        leftLabel: `${exp.teamName}の記録`,
        leftText: template.leftNote(exp.leaderName, template.relicTitle),
        rightLabel: '古代迷宮の語り部',
        rightText: template.rightNote(site.name),
      },
    });

    const fxColor =
      kind === 'ancient_curse'
        ? '#7d4b8a'
        : kind === 'lost_tech'
          ? '#2c688a'
          : '#b5862e';
    this.spawnEffect(
      site.x,
      site.y,
      fxColor,
      `${site.siteKind === 'dungeon' ? '🗝' : '🏛'} ${template.headlineTag}：${template.relicTitle}`,
      kind === 'ancient_curse' ? 'ripple' : 'golden',
      74
    );
    this.onRuinExcavated?.(site);

    // Occasionally immortalize the expedition leader as a notable hero in the Hero Codex
    if (this.rng() < template.spawnHeroChance) {
      const rival = this.findPrimaryRival(nation);
      this.spawnNotablePerson(nation, rival, curYear, {
        roleOverride: kind === 'ancient_curse' ? '迷宮踏破の冒険家' : '伝説の遺跡探検家',
        turningPoint: `「${site.name}」踏破と「${template.relicTitle}」の発見`,
        quiet: true,
      });
    }
  }

  /** Helper for deterministic testing: launches and resolves a dungeon expedition immediately */
  public triggerDungeonExpedition(outcomeKind?: ExpeditionOutcomeKind): boolean {
    const alive = this.nations.filter((n) => n.alive);
    if (alive.length === 0) return false;
    const curYear = Math.floor(this.year);

    let site = this.ruins.find((r) => !r.excavated);
    if (!site) {
      this.seedMythicDungeons(1, curYear);
      site = this.ruins.find((r) => !r.excavated) ?? this.ruins[0];
    }
    if (!site) return false;

    const exp = this.launchDungeonExpedition(alive[0], site, curYear);
    // Remove from active queue and resolve immediately for deterministic check
    const idx = this.expeditions.indexOf(exp);
    if (idx >= 0) this.expeditions.splice(idx, 1);
    this.resolveDungeonExpedition(exp, curYear, outcomeKind);
    return true;
  }

  public computeNationPower(n: Nation): number {
    if (!n.alive) return 0;
    return Math.round(
      n.territoryCount * 0.42 +
        n.militaryPower * 0.85 +
        n.techLevel * 0.6 +
        n.magicLevel * 0.45 +
        n.cultureLevel * 0.5 +
        n.economyLevel * 0.55 +
        n.politicsLevel * 0.5 +
        n.cityIds.length * 16
    );
  }

  private recordNationHistorySnapshots(curYear: number): void {
    for (const n of this.nations) {
      if (!n.alive) continue;
      const last = n.history[n.history.length - 1];
      if (last && last.year === curYear) continue;
      n.history.push({
        year: curYear,
        power: this.computeNationPower(n),
        population: n.population,
        techLevel: Math.round(n.techLevel),
        magicLevel: Math.round(n.magicLevel),
        cultureLevel: Math.round(n.cultureLevel),
        militaryPower: Math.round(n.militaryPower),
        economyLevel: Math.round(n.economyLevel),
        politicsLevel: Math.round(n.politicsLevel),
      });
    }
  }

  /**
   * Triggers a cultural, religious, or musical style diffusion wave between neighboring nations.
   */
  public triggerCulturalDiffusion(preferredDomain?: DiffusionDomain, yearOverride?: number): boolean {
    const alive = this.nations.filter((n) => n.alive);
    if (alive.length < 2) return false;
    const curYear = yearOverride ?? Math.floor(this.year);

    // Collect neighboring pairs weighted by active trade/alliance/war
    const candidates: Array<{ a: Nation; b: Nation; via: DiffusionVector; weight: number }> = [];
    for (let i = 0; i < alive.length; i++) {
      const a = alive[i];
      // Find up to 3 closest alive neighbors
      const nearest = alive
        .filter((o) => o.id !== a.id)
        .sort(
          (u, v) =>
            Math.hypot(u.centroidX - a.centroidX, u.centroidY - a.centroidY) -
            Math.hypot(v.centroidX - a.centroidX, v.centroidY - a.centroidY)
        )
        .slice(0, 3);
      for (const b of nearest) {
        if (a.id > b.id) continue;
        const rel = a.relations[b.id] ?? 'neutral';
        const via: DiffusionVector = rel === 'war' ? 'war' : 'trade';
        const weight = rel === 'trade' ? 3.2 : rel === 'war' ? 2.6 : rel === 'ally' ? 2.4 : 1.0;
        candidates.push({ a, b, via, weight });
      }
    }
    if (candidates.length === 0) return false;

    let totalW = candidates.reduce((s, c) => s + c.weight, 0);
    let r = this.rng() * totalW;
    let chosen = candidates[0];
    for (const c of candidates) {
      r -= c.weight;
      if (r <= 0) {
        chosen = c;
        break;
      }
    }

    // Higher cultural/military prestige more often acts as source
    const scoreA = chosen.a.cultureLevel + (chosen.via === 'war' ? chosen.a.militaryPower * 0.6 : chosen.a.territoryCount * 0.15);
    const scoreB = chosen.b.cultureLevel + (chosen.via === 'war' ? chosen.b.militaryPower * 0.6 : chosen.b.territoryCount * 0.15);
    const aIsSrc = this.rng() < scoreA / Math.max(1, scoreA + scoreB);
    const src = aIsSrc ? chosen.a : chosen.b;
    const dst = aIsSrc ? chosen.b : chosen.a;

    if (this.propagateCultureBetween(src, dst, chosen.via, curYear, preferredDomain)) {
      return true;
    }
    return this.propagateCultureBetween(dst, src, chosen.via, curYear, preferredDomain);
  }

  private updateCulturalDiffusion(aliveNations: Nation[], curYear: number): void {
    if (aliveNations.length < 2) return;
    // Steady organic diffusion across the world map
    if (this.rng() < 0.36) {
      this.triggerCulturalDiffusion(undefined, curYear);
    }
  }

  private propagateCultureBetween(
    src: Nation,
    dst: Nation,
    via: DiffusionVector,
    curYear: number,
    preferredDomain?: DiffusionDomain
  ): boolean {
    if (!src.alive || !dst.alive || src.id === dst.id) return false;

    const availableDomains: DiffusionDomain[] = [];
    if (src.religion !== dst.religion) availableDomains.push('religion');
    if (src.artStyle !== dst.artStyle) availableDomains.push('culture');
    if (src.musicStyle !== dst.musicStyle) availableDomains.push('music');

    if (availableDomains.length === 0) return false;
    const domain: DiffusionDomain =
      preferredDomain && availableDomains.includes(preferredDomain)
        ? preferredDomain
        : pick(availableDomains, this.rng);

    const trait = domain === 'religion' ? src.religion : domain === 'culture' ? src.artStyle : src.musicStyle;
    const prevTrait = domain === 'religion' ? dst.religion : domain === 'culture' ? dst.artStyle : dst.musicStyle;
    const domainLabel = domain === 'religion' ? '宗教・信仰' : domain === 'culture' ? '文化・芸術' : '音楽様式';
    const domainShort = domain === 'religion' ? '信仰' : domain === 'culture' ? '文化様式' : '音楽様式';
    const glyph = domain === 'music' ? '♪' : domain === 'religion' ? '✦' : '◈';
    const color = domain === 'religion' ? '#8a528a' : domain === 'culture' ? '#b5862e' : '#2f7c78';

    // Determine whether dst fully adopts the spreading tradition or absorbs it as an influential trend
    const prestigeAdvantage = src.cultureLevel >= dst.cultureLevel * 0.85;
    const adopted = this.rng() < (prestigeAdvantage ? 0.62 : 0.4);
    if (adopted) {
      if (domain === 'religion') dst.religion = trait;
      else if (domain === 'culture') dst.artStyle = trait;
      else dst.musicStyle = trait;
    }

    // Record incoming influence on destination nation
    dst.culturalInfluences = [
      {
        domain,
        trait,
        fromNationId: src.id,
        fromNationName: src.name,
        via,
        year: curYear,
        adopted,
      },
      ...dst.culturalInfluences.filter((inf) => !(inf.domain === domain && inf.trait === trait)),
    ].slice(0, 6);

    dst.cultureLevel = Math.min(999, dst.cultureLevel + 5);
    src.cultureLevel = Math.min(999, src.cultureLevel + 3);
    this.diffusionCount++;

    // Spawn animated map diffusion wave
    this.diffusionWaves.push({
      id: this.uid('diff'),
      domain,
      via,
      trait,
      fromNationId: src.id,
      toNationId: dst.id,
      fromX: src.centroidX,
      fromY: src.centroidY,
      toX: dst.centroidX,
      toY: dst.centroidY,
      color,
      age: 0,
      maxAge: 5.8,
    });
    if (this.diffusionWaves.length > 10) {
      this.diffusionWaves.shift();
    }

    const viaLabel = via === 'war' ? '戦乱' : '交易';
    const title = adopted
      ? `【${viaLabel}伝播】${src.name}の「${trait}」が${dst.name}へ定着`
      : `【${viaLabel}伝播】${src.name}の${domainShort}「${trait}」が${dst.name}へ波及`;

    const description =
      via === 'war'
        ? adopted
          ? `${src.name}と${dst.name}の戦役と兵士・捕虜の往来を通じ、${src.name}独自の${domainLabel}「${trait}」が${dst.name}各地へ急速に浸透し、従来の「${prevTrait}」に代わって主流となった。`
          : `${src.name}との戦乱の最中、占領地や前線の陣営から${src.name}の${domainLabel}「${trait}」が${dst.name}の民衆の間へ広がり、独自の流行を生み出した。`
        : adopted
          ? `両国を結ぶ交易路と隊商・楽師・宣教師の往来によって、${src.name}の${domainLabel}「${trait}」が${dst.name}へ伝播し、やがて「${prevTrait}」と交わりながら国の新たな主流様式として定着した。`
          : `活発な通商と使節の往来を通じ、${src.name}の${domainLabel}「${trait}」が${dst.name}の港市や酒場・宮廷で人気を博し、隣国文化の華やかな影響をもたらした。`;

    const midX = (src.centroidX + dst.centroidX) * 0.5;
    const midY = (src.centroidY + dst.centroidY) * 0.5;

    this.addEvent({
      year: curYear,
      category: 'religion_art',
      title,
      description,
      nationIds: [dst.id, src.id],
      nationNames: [dst.name, src.name],
      x: midX,
      y: midY,
      importance: 2,
      tags: ['文化伝播', domainLabel, via === 'war' ? '戦争伝播' : '交易伝播', trait, src.name, dst.name],
      dualNote: {
        leftLabel: `${src.name}（発信国）の視点`,
        leftText:
          via === 'war'
            ? `「剣の勝敗を超え、我が国の${trait}が${dst.name}の民の心まで掴んだのは誇らしい。」`
            : `「交易商人と旅芸人を通じて、我が国の${trait}が隣国へ花開いてゆくのは喜ばしい。」`,
        rightLabel: `${dst.name}（受容国）の視点`,
        rightText: adopted
          ? `「${src.name}から伝わった${trait}は実に魅力的だ。我々の風土に馴染ませ、新たな伝統としよう。」`
          : `「${src.name}の${trait}が街角で流行している。伝統の${prevTrait}とどう調和させるかが議論の的だ。」`,
      },
    });

    this.spawnEffect(dst.centroidX, dst.centroidY, color, `${glyph} ${trait}`, 'ripple', 58);
    return true;
  }

  private getWorldEraPhase(curYear: number): 0 | 1 | 2 | 3 | 4 | 5 {
    if (curYear < this.mythicDawnEndYear - 20) return 0;
    if (curYear < this.eraPhaseBoundaries.phase2Start) return 1;
    if (curYear < this.eraPhaseBoundaries.phase3Start) return 2;
    if (curYear < this.eraPhaseBoundaries.phase4Start) return 3;
    if (curYear < this.eraPhaseBoundaries.phase5Start) return 4;
    return 5;
  }

  private startWorldEra(curYear: number, aliveNations: Nation[], forcedEraId?: string): void {
    const phase = this.getWorldEraPhase(curYear);
    const tpl =
      (forcedEraId ? getWorldEraById(forcedEraId) : undefined) ??
      pickNextWorldEra(phase, this.usedWorldEraIds, aliveNations, this.rng);
    if (!tpl) return;

    this.usedWorldEraIds.add(tpl.id);
    // Mythic Age & Dawn of Humanity (Phase 0) runs from Year 0 to randomized Year 500..800;
    // all other eras roll their own randomized duration within their template range.
    const plannedEndYear =
      curYear === 0 && tpl.id === 'mythic_dawn_age'
        ? this.mythicDawnEndYear
        : Math.min(MAX_YEAR - 16, curYear + rollEraDuration(tpl, this.rng));

    this.activeWorldEra = {
      template: tpl,
      startYear: curYear,
      plannedEndYear,
    };
    this.currentWorldEraName = tpl.name;
    tpl.applyStartEffect(aliveNations);

    const lead =
      aliveNations.length > 0
        ? [...aliveNations].sort((a, b) => b.territoryCount - a.territoryCount)[0]
        : null;
    if (tpl.phase >= 1) {
      if (lead && lead.isEarlySettlement) {
        this.promoteEarlySettlementToNation(lead, curYear);
      }
      for (const n of aliveNations) {
        if (n.alive && n.isEarlySettlement) {
          const capYear = curYear + Math.floor(this.rng() * 17);
          n.statehoodTargetYear =
            n.statehoodTargetYear !== undefined ? Math.min(n.statehoodTargetYear, capYear) : capYear;
        }
      }
    }
    const leadName = lead?.name ?? '大河の諸国';
    const ex = lead?.centroidX ?? this.map.worldW * 0.5;
    const ey = lead?.centroidY ?? this.map.worldH * 0.5;

    this.addEvent({
      year: curYear,
      category: 'world_era',
      title: tpl.startTitle,
      description: tpl.startDesc(leadName),
      nationIds: lead ? [lead.id] : [],
      nationNames: lead ? [lead.name] : [],
      x: ex,
      y: ey,
      importance: 3,
      tags: [...tpl.tags, '開始', tpl.name],
      dualNote: tpl.startDual,
    });
    const isDeclineEra = Boolean(DECLINE_ERA_CONFIGS[tpl.id]);
    this.spawnEffect(ex, ey, tpl.color, `${isDeclineEra ? '❖' : '✦'} ${tpl.name} 開始`, isDeclineEra ? 'ripple' : 'golden', 88);
    if (curYear > 0) {
      this.onWorldEraTransition?.({
        phase: 'start',
        eraId: tpl.id,
        eraName: tpl.name,
        bgmStyle: tpl.bgmStyle,
        color: tpl.color,
        x: ex,
        y: ey,
      });
      if (lead) {
        const eraRolePool =
          curYear >= this.eraPhaseBoundaries.phase4Start
            ? ['量子魔導師', '天才科学者', '進化の先駆者', '革命家', '哲学者']
            : curYear >= this.eraPhaseBoundaries.phase2Start
              ? ['錬金術師', '革命家', '大魔導師', '天才科学者', '剣聖', '芸術の巨匠']
              : ['剣聖', '英雄', '稀代の軍師', '大魔導師', '予言者', '哲学者'];
        const rival = this.findPrimaryRival(lead);
        this.spawnNotablePerson(lead, rival, curYear, {
          roleOverride: pick(eraRolePool, this.rng),
          turningPoint: `「${tpl.name}」の幕開け`,
          quiet: true,
        });
      }
    }
  }

  public triggerWorldEraTransition(eraId?: string): boolean {
    const aliveNations = this.nations.filter((n) => n.alive);
    const curYear = Math.max(10, Math.floor(this.year));
    this.activeWorldEra = null;
    this.startWorldEra(curYear, aliveNations, eraId);
    return this.activeWorldEra !== null;
  }

  public triggerDeclineEra(eraId?: string): boolean {
    const chosenId = eraId ?? pick(DECLINE_WORLD_ERA_TEMPLATES, this.rng).id;
    return this.triggerWorldEraTransition(chosenId);
  }

  public triggerDeclineEvent(domain?: DeclineDomain, targetNation?: Nation): boolean {
    const aliveNations = this.nations.filter((n) => n.alive);
    if (aliveNations.length === 0) return false;
    const nation = targetNation && targetNation.alive ? targetNation : pick(aliveNations, this.rng);
    const curYear = Math.floor(this.year);
    const activeCfg = this.activeWorldEra ? DECLINE_ERA_CONFIGS[this.activeWorldEra.template.id] : undefined;
    const domains: DeclineDomain[] = ['magic', 'science', 'industry', 'culture', 'art'];
    const chosenDomain: DeclineDomain =
      domain ??
      (activeCfg && activeCfg.domain !== 'general' && this.rng() < 0.65
        ? activeCfg.domain
        : pick(domains, this.rng));

    const spec = buildDeclineEvent(nation, chosenDomain, this.rng);
    spec.apply(nation);

    this.addEvent({
      year: curYear,
      category: spec.category,
      title: spec.title,
      description: spec.description,
      nationIds: [nation.id],
      nationNames: [nation.name],
      x: nation.centroidX,
      y: nation.centroidY,
      importance: 2,
      tags: [...spec.tags, this.currentWorldEraName],
      dualNote: spec.dualNote,
    });
    this.spawnEffect(nation.centroidX, nation.centroidY, spec.effectColor, spec.effectLabel, 'ripple', 68);
    return true;
  }

  private updateWorldEraTransitions(aliveNations: Nation[], curYear: number): void {
    // Apply gentle periodic stagnation/regression during active Decline Eras
    if (this.activeWorldEra && curYear % 16 === 0) {
      const cfg = DECLINE_ERA_CONFIGS[this.activeWorldEra.template.id];
      if (cfg) {
        for (const n of aliveNations) {
          const econResilience = 1 - Math.min(0.45, (n.economyLevel / 900) * 0.45);
          if (cfg.techLossPerPulse) n.techLevel = Math.max(8, n.techLevel - cfg.techLossPerPulse * (0.6 + this.rng() * 0.7));
          if (cfg.magicLossPerPulse) n.magicLevel = Math.max(6, n.magicLevel - cfg.magicLossPerPulse * (0.6 + this.rng() * 0.7));
          if (cfg.cultureLossPerPulse) n.cultureLevel = Math.max(8, n.cultureLevel - cfg.cultureLossPerPulse * (0.6 + this.rng() * 0.7));
          if (cfg.economyLossPerPulse) {
            n.economyLevel = Math.max(6, n.economyLevel - cfg.economyLossPerPulse * econResilience * (0.6 + this.rng() * 0.7));
          }
          if (cfg.politicsLossPerPulse) {
            n.politicsLevel = Math.max(6, n.politicsLevel - cfg.politicsLossPerPulse * (0.6 + this.rng() * 0.7));
          }
          if (cfg.stabilityLossPerPulse) {
            n.stability = Math.max(15, n.stability - cfg.stabilityLossPerPulse * (0.5 + this.rng() * 0.8));
          }
          if (cfg.popMultPerPulse) {
            const effPopMult = 1 - (1 - cfg.popMultPerPulse) * econResilience;
            n.population = Math.max(400, Math.floor(n.population * effPopMult));
          }
          if (
            n.eraStatus !== '戦乱' &&
            n.eraStatus !== '共闘' &&
            n.eraStatus !== '支配下' &&
            n.stability < 48 &&
            this.rng() < 0.25
          ) {
            n.eraStatus = n.stability < 36 ? '衰退' : '停滞';
          }
        }
      }
    }

    if (this.activeWorldEra && curYear >= this.activeWorldEra.plannedEndYear) {
      const { template: tpl, startYear } = this.activeWorldEra;
      const dur = Math.max(40, curYear - startYear);
      const lead =
        aliveNations.length > 0
          ? [...aliveNations].sort((a, b) => b.territoryCount - a.territoryCount)[0]
          : null;
      const ex = lead?.centroidX ?? this.map.worldW * 0.5;
      const ey = lead?.centroidY ?? this.map.worldH * 0.5;

      this.addEvent({
        year: curYear,
        category: 'world_era',
        title: tpl.endTitle,
        description: tpl.endDesc(dur),
        nationIds: lead ? [lead.id] : [],
        nationNames: lead ? [lead.name] : [],
        x: ex,
        y: ey,
        importance: 3,
        tags: [...tpl.tags, '終焉', tpl.name],
        dualNote: tpl.endDual,
      });
      this.spawnEffect(ex, ey, tpl.color, `${tpl.name} 終焉`, 'ripple', 78);
      this.onWorldEraTransition?.({
        phase: 'end',
        eraId: tpl.id,
        eraName: tpl.name,
        bgmStyle: tpl.bgmStyle,
        color: tpl.color,
        x: ex,
        y: ey,
      });

      this.activeWorldEra = null;
      this.nextWorldEraStartYear = curYear + rollInterEraGap(tpl.id, this.rng);
      return;
    }

    if (!this.activeWorldEra && curYear >= this.nextWorldEraStartYear && curYear < MAX_YEAR - 60) {
      this.startWorldEra(curYear, aliveNations);
    }
  }

  public triggerIndustryEvent(sector?: IndustrySector): boolean {
    const aliveNations = this.nations.filter((n) => n.alive);
    if (aliveNations.length === 0) return false;
    const nation = pick(aliveNations, this.rng);
    const rival = this.findPrimaryRival(nation);
    this.triggerExpandedProceduralEvent(nation, rival, Math.floor(this.year), sector ?? 'primary');
    return true;
  }

  private triggerExpandedProceduralEvent(
    nation: Nation,
    rival: Nation | null,
    curYear: number,
    forcedIndustrySector?: IndustrySector
  ): void {
    const aliveNations = this.nations.filter((n) => n.alive);
    const aliveAllies = aliveNations.filter((n) => n.id !== nation.id && nation.relations[n.id] === 'ally');
    const ally = aliveAllies.length > 0 ? pick(aliveAllies, this.rng) : null;
    const otherAlive = aliveNations
      .filter((n) => n.id !== nation.id)
      .sort(
        (a, b) =>
          Math.hypot(a.centroidX - nation.centroidX, a.centroidY - nation.centroidY) -
          Math.hypot(b.centroidX - nation.centroidX, b.centroidY - nation.centroidY)
      );
    const neighbor = otherAlive[0] ?? null;

    const nCities = this.cities.filter((c) => c.nationId === nation.id);
    const capital = nCities.find((c) => c.isCapital) ?? nCities[0] ?? null;
    const secondary = nCities.find((c) => !c.isCapital) ?? null;

    const cgx = Math.max(0, Math.min(this.map.gridW - 1, Math.floor(nation.centroidX / this.map.cellSize)));
    const cgy = Math.max(0, Math.min(this.map.gridH - 1, Math.floor(nation.centroidY / this.map.cellSize)));
    const biome = this.map.biomes[cgy * this.map.gridW + cgx] ?? 'plains';
    const biomeLabel = BIOME_LABELS_JA[biome] ?? '広大な大地';

    const livingHero = this.people.find((p) => p.alive && p.nationId === nation.id) ?? null;

    const ctx: EventGenContext = {
      nation,
      rival,
      ally,
      neighbor,
      aliveNationCount: aliveNations.length,
      inCrisis: this.activeCrisis !== null,
      capitalName: capital?.name ?? `${nation.name}首都`,
      secondaryCityName: secondary?.name ?? null,
      biome,
      biomeLabel,
      year: curYear,
      mythicDawnEndYear: this.mythicDawnEndYear,
      eraName: this.currentWorldEraName || getWorldEraName(curYear, this.eraPhaseBoundaries),
      livingHero,
      rng: this.rng,
    };

    const generated = forcedIndustrySector
      ? generateIndustryEvent(ctx, forcedIndustrySector, this.recentExpandedEventIds)
      : generateExpandedEvent(ctx, this.recentExpandedEventIds);
    this.recentExpandedEventIds.push(generated.templateId);
    if (this.recentExpandedEventIds.length > 36) {
      this.recentExpandedEventIds.shift();
    }

    const beforeTech = Math.round(nation.techLevel);
    const beforeMagic = Math.round(nation.magicLevel);
    const beforeCulture = Math.round(nation.cultureLevel);
    const beforeMil = Math.round(nation.militaryPower);
    const beforeEcon = Math.round(nation.economyLevel);
    const beforePol = Math.round(nation.politicsLevel);

    const delta = generated.apply(ctx);
    let finalDesc = generated.description;
    let eventX = nation.centroidX;
    let eventY = nation.centroidY;

    if (delta.buildMegastructure) {
      const built = this.registerMegastructure(
        nation,
        delta.buildMegastructure.name,
        delta.buildMegastructure.cityName,
        curYear,
        delta.buildMegastructure.categoryLabel ?? '巨大建造物・世界遺産',
        delta.buildMegastructure.architectNote ??
          '石と鉄と光の均衡を極めれば、重力すら我らの味方となる。千年後にもこの姿は残ろう！',
        generated.description
      );
      if (built) {
        eventX = built.x;
        eventY = built.y;
      }
    }

    if (delta.popFactor && delta.popFactor !== 1) {
      for (const c of nCities) {
        c.population = Math.max(600, Math.min(850000, Math.floor(c.population * delta.popFactor)));
      }
      nation.population = Math.max(1000, Math.floor(nation.population * delta.popFactor));
    }

    if (delta.relationShift) {
      const target = this.nations.find((n) => n.id === delta.relationShift!.targetId && n.alive);
      if (target) {
        nation.relations[target.id] = delta.relationShift.next;
        target.relations[nation.id] = delta.relationShift.next;
      }
    }

    if (delta.alliancePact) {
      const target = this.nations.find((n) => n.id === delta.alliancePact!.targetId && n.alive);
      if (target) {
        nation.relations[target.id] = 'ally';
        target.relations[nation.id] = 'ally';
        if (!Object.values(nation.relations).includes('war') && nation.eraStatus === '戦乱') {
          nation.eraStatus = '安定期';
        }
        if (!Object.values(target.relations).includes('war') && target.eraStatus === '戦乱') {
          target.eraStatus = '安定期';
        }
        nation.stability = Math.min(98, nation.stability + 8);
        target.stability = Math.min(98, target.stability + 8);
        const boost = delta.alliancePact.statBoost ?? 'culture';
        if (boost === 'tech') {
          nation.techLevel = Math.min(999, nation.techLevel + 10);
          target.techLevel = Math.min(999, target.techLevel + 10);
        } else if (boost === 'military') {
          nation.militaryPower = Math.min(999, nation.militaryPower + 10);
          target.militaryPower = Math.min(999, target.militaryPower + 10);
        } else if (boost === 'magic') {
          nation.magicLevel = Math.min(999, nation.magicLevel + 10);
          target.magicLevel = Math.min(999, target.magicLevel + 10);
        } else if (boost === 'economy') {
          nation.economyLevel = Math.min(999, nation.economyLevel + 12);
          target.economyLevel = Math.min(999, target.economyLevel + 12);
          nation.politicsLevel = Math.min(999, nation.politicsLevel + 6);
          target.politicsLevel = Math.min(999, target.politicsLevel + 6);
        } else if (boost === 'politics') {
          nation.politicsLevel = Math.min(999, nation.politicsLevel + 12);
          target.politicsLevel = Math.min(999, target.politicsLevel + 12);
          nation.economyLevel = Math.min(999, nation.economyLevel + 6);
          target.economyLevel = Math.min(999, target.economyLevel + 6);
        } else {
          nation.cultureLevel = Math.min(999, nation.cultureLevel + 10);
          target.cultureLevel = Math.min(999, target.cultureLevel + 10);
          nation.politicsLevel = Math.min(999, nation.politicsLevel + 5);
          target.politicsLevel = Math.min(999, target.politicsLevel + 5);
        }
        eventX = (nation.centroidX + target.centroidX) * 0.5;
        eventY = (nation.centroidY + target.centroidY) * 0.5;
      }
    }

    if (delta.borderSkirmish) {
      const target = this.nations.find((n) => n.id === delta.borderSkirmish!.targetId && n.alive);
      if (target) {
        const nextRel: DiplomacyState = delta.borderSkirmish.setWar ? 'war' : 'rival';
        nation.relations[target.id] = nextRel;
        target.relations[nation.id] = nextRel;
        if (delta.borderSkirmish.setWar) {
          nation.eraStatus = '戦乱';
          target.eraStatus = '戦乱';
        }
        const powerA =
          nation.militaryPower * (0.75 + this.rng() * 0.5) +
          nation.techLevel * 0.25 +
          nation.magicLevel * 0.2 +
          nation.economyLevel * 0.14 +
          nation.politicsLevel * 0.08;
        const powerB =
          target.militaryPower * (0.75 + this.rng() * 0.5) +
          target.techLevel * 0.25 +
          target.magicLevel * 0.2 +
          target.economyLevel * 0.14 +
          target.politicsLevel * 0.08;
        const winner = powerA >= powerB ? nation : target;
        const loser = winner === nation ? target : nation;
        const stolen = this.transferBorderCells(winner, loser, delta.borderSkirmish.cells);
        eventX = (nation.centroidX + target.centroidX) * 0.5;
        eventY = (nation.centroidY + target.centroidY) * 0.5;
        if (stolen > 0) {
          finalDesc += `（国境の激突で${winner.name}が${stolen}区画の領土を制圧した）`;
        }
        if (loser.territoryCount <= 6 && loser.alive) {
          this.collapseNation(loser, curYear, winner);
          winner.warsWon++;
        }
      }
    }

    const statParts: string[] = [];
    const pushDelta = (label: string, diff: number) => {
      if (diff !== 0) statParts.push(`${label} ${diff > 0 ? '+' : ''}${diff}`);
    };
    pushDelta('経済', Math.round(nation.economyLevel) - beforeEcon);
    pushDelta('政治', Math.round(nation.politicsLevel) - beforePol);
    pushDelta('科学', Math.round(nation.techLevel) - beforeTech);
    pushDelta('魔導', Math.round(nation.magicLevel) - beforeMagic);
    pushDelta('文化', Math.round(nation.cultureLevel) - beforeCulture);
    pushDelta('軍事', Math.round(nation.militaryPower) - beforeMil);
    if (statParts.length > 0) {
      finalDesc += ` (${statParts.join('、')})`;
    }

    if (delta.unifyWithNationId) {
      const absorbed = this.nations.find((n) => n.id === delta.unifyWithNationId && n.alive);
      if (absorbed) {
        eventX = (nation.centroidX + absorbed.centroidX) * 0.5;
        eventY = (nation.centroidY + absorbed.centroidY) * 0.5;
        const oldPrimaryName = nation.name;
        if (this.mergeNations(nation, absorbed, curYear) && nation.name !== oldPrimaryName) {
          finalDesc += `（統合を機に新国号「${nation.name}」へと改称された）`;
        }
      }
    }

    let spawnedRebel: Nation | null = null;
    if (delta.triggerSchism && this.nations.filter((n) => n.alive).length < 10) {
      spawnedRebel = this.spawnSchismNation(nation, curYear, {
        emitEvent: !delta.suppressDefaultSchismEvent,
        hostileWar: delta.schismWar,
      });
      if (spawnedRebel && delta.suppressDefaultSchismEvent) {
        finalDesc += `（新たに「${spawnedRebel.name}」が分離独立した）`;
        eventX = spawnedRebel.centroidX;
        eventY = spawnedRebel.centroidY;
      }
    }

    if (livingHero && delta.heroFameDelta) {
      livingHero.fame = Math.min(100, livingHero.fame + delta.heroFameDelta);
    }
    if (livingHero && delta.heroChapter) {
      livingHero.bookChapters.push({
        year: curYear,
        chapterTitle: delta.heroChapter.title,
        prose: delta.heroChapter.prose,
        rivalFootnote: delta.heroChapter.rivalFootnote,
      });
    }

    const nationIds = [nation.id];
    const nationNames = [nation.name];
    const pushNation = (n: Nation | null) => {
      if (n && !nationIds.includes(n.id)) {
        nationIds.push(n.id);
        nationNames.push(n.name);
      }
    };
    if (generated.involveRival) pushNation(rival);
    if (generated.involveAlly) pushNation(ally);
    if (generated.involveNeighbor) pushNation(neighbor);
    if (spawnedRebel && delta.suppressDefaultSchismEvent) pushNation(spawnedRebel);

    this.addEvent({
      year: curYear,
      category: generated.category,
      title: generated.title,
      description: finalDesc,
      nationIds,
      nationNames,
      personId: generated.involveHero && livingHero ? livingHero.id : undefined,
      personName: generated.involveHero && livingHero ? livingHero.name : undefined,
      x: eventX,
      y: eventY,
      importance: generated.importance,
      tags: [...generated.tags, this.currentWorldEraName],
      dualNote: generated.dualNote,
    });

    this.spawnEffect(
      eventX,
      eventY,
      generated.effect.color,
      generated.effect.label,
      generated.effect.kind,
      generated.effect.radius
    );
  }

  private triggerProceduralDrama(aliveNations: Nation[], curYear: number): void {
    const nation = pick(aliveNations, this.rng);
    const rival = this.findPrimaryRival(nation);
    const roll = this.rng();

    // During the Mythic Age & Dawn of Humanity (Year 0 to randomized 500-800), generate
    // rudimentary discoveries, superstition-based events, oral myths/legends (including world monuments/ruins), and mythic figures!
    if (curYear < this.mythicDawnEndYear) {
      if (roll < 0.72) {
        this.triggerExpandedProceduralEvent(nation, rival, curYear);
      } else if (roll < 0.87) {
        this.triggerLegendEvent(undefined, nation, curYear);
      } else {
        this.spawnNotablePerson(nation, rival, curYear);
      }
      return;
    }

    // During Decline Eras, elevate chance of domain-specific decline/regression events
    const inDeclineEra = Boolean(this.activeWorldEra && DECLINE_ERA_CONFIGS[this.activeWorldEra.template.id]);
    if (roll < (inDeclineEra ? 0.24 : 0.08)) {
      this.triggerDeclineEvent(undefined, nation);
      return;
    }

    // Politics influences internal stability and reduces random fracture/coup/revolution risk when high
    const polRiskFactor = Math.max(0.45, Math.min(1.65, 1.35 - (nation.politicsLevel / 500) * 0.85));

    // Collapsing / declining large nation can dramatically fracture into multiple successor states
    if (
      (nation.eraStatus === '衰退' || nation.stability < 38) &&
      nation.territoryCount >= 110 &&
      aliveNations.length < 10 &&
      this.rng() < (inDeclineEra ? 0.14 : 0.07) * polRiskFactor
    ) {
      if (this.fractureCollapsingNation(nation, curYear)) {
        return;
      }
    }

    // Revolution or Coup d'état renaming an existing nation while keeping its history connected
    if (
      !nation.subjugatedBy &&
      (nation.stability < 55 || inDeclineEra) &&
      this.rng() < 0.06 * polRiskFactor
    ) {
      const mode: 'revolution' | 'coup' = this.rng() < 0.55 ? 'revolution' : 'coup';
      if (this.triggerRegimeChange(mode, nation)) {
        return;
      }
    }

    if (roll < 0.62) {
      // Expanded Combinatorial Historical, Political Restructuring, Academic, Engineering & Invention Event Engine!
      this.triggerExpandedProceduralEvent(nation, rival, curYear);
    } else if (roll < 0.73) {
      // Random Legends, Myths & Folklore Events + World Monuments & Ruins!
      this.triggerLegendEvent(undefined, nation, curYear);
    } else if (roll < 0.81) {
      // Culture/Civilization-Specific Historical Crossroads & Rise/Fall Branching!
      this.triggerCultureCrossroads(nation, rival, curYear);
    } else if (roll < 0.90) {
      // Spawn a Hero or Genius with an exaggerated Chronicle Book!
      this.spawnNotablePerson(nation, rival, curYear);
    } else if (roll < 0.94) {
      // Religion & Art Movement
      if (this.rng() < 0.5) {
        const newRel = generateReligion(this.rng);
        nation.religion = newRel;
        nation.cultureLevel = Math.min(999, nation.cultureLevel + 10);
        const tpl = this.eventBag.pick('religion_spread', RELIGION_SPREAD_TEMPLATES, this.rng);
        const vars = { n: nation.name, rel: newRel };
        applyEventStatDelta(nation, tpl.deltaA);
        this.addEvent({
          year: curYear,
          category: 'religion_art',
          title: renderEventTemplate(tpl.title, vars),
          description: renderEventTemplate(tpl.desc, vars),
          nationIds: [nation.id],
          nationNames: [nation.name],
          x: nation.centroidX,
          y: nation.centroidY,
          importance: 2,
          tags: ['宗教', tpl.tag, newRel],
        });
      } else {
        const newArt = generateArtStyle(this.rng);
        nation.artStyle = newArt;
        nation.cultureLevel = Math.min(999, nation.cultureLevel + 10);
        const tpl = this.eventBag.pick('art_renaissance', ART_RENAISSANCE_TEMPLATES, this.rng);
        const vars = { n: nation.name, art: newArt };
        applyEventStatDelta(nation, tpl.deltaA);
        this.addEvent({
          year: curYear,
          category: 'religion_art',
          title: renderEventTemplate(tpl.title, vars),
          description: renderEventTemplate(tpl.desc, vars),
          nationIds: [nation.id],
          nationNames: [nation.name],
          x: nation.centroidX,
          y: nation.centroidY,
          importance: 2,
          tags: ['芸術', tpl.tag, newArt],
        });
        this.spawnEffect(nation.centroidX, nation.centroidY, '#8a528a', tpl.effectLabel ?? '芸術開花', 'golden', 52);
      }
    } else if (roll < 0.96) {
      // Biological Evolution! (生物の進化)
      const tpl = this.eventBag.pick('evolution', EVOLUTION_TEMPLATES, this.rng);
      const vars = { n: nation.name };
      nation.techLevel = Math.min(999, nation.techLevel + 4);
      nation.magicLevel = Math.min(999, nation.magicLevel + 4);
      applyEventStatDelta(nation, tpl.deltaA);
      this.addEvent({
        year: curYear,
        category: 'evolution',
        title: renderEventTemplate(tpl.title, vars),
        description: renderEventTemplate(tpl.desc, vars),
        nationIds: [nation.id],
        nationNames: [nation.name],
        x: nation.centroidX,
        y: nation.centroidY,
        importance: 2,
        tags: ['生物進化', '生態系', tpl.tag],
      });
      this.spawnEffect(nation.centroidX, nation.centroidY, '#3e7a48', tpl.effectLabel ?? '生物進化', 'ripple', 52);
    } else {
      // Tragedy & Comedy! (悲劇・喜劇)
      if (this.rng() < 0.5) {
        const tpl = this.eventBag.pick('tragedy', TRAGEDY_TEMPLATES, this.rng);
        const vars = { n: nation.name, b: rival ? rival.name : '隣国' };
        nation.stability = Math.max(20, nation.stability - 4);
        applyEventStatDelta(nation, tpl.deltaA);
        this.addEvent({
          year: curYear,
          category: 'tragedy_comedy',
          title: renderEventTemplate(tpl.title, vars),
          description: renderEventTemplate(tpl.desc, vars),
          nationIds: rival ? [nation.id, rival.id] : [nation.id],
          nationNames: rival ? [nation.name, rival.name] : [nation.name],
          x: nation.centroidX,
          y: nation.centroidY,
          importance: 2,
          tags: ['悲劇', tpl.tag],
        });
      } else {
        const tpl = this.eventBag.pick('comedy', COMEDY_TEMPLATES, this.rng);
        const vars = { n: nation.name };
        nation.stability = Math.min(95, nation.stability + 3);
        nation.cultureLevel = Math.min(999, nation.cultureLevel + 3);
        applyEventStatDelta(nation, tpl.deltaA);
        this.addEvent({
          year: curYear,
          category: 'tragedy_comedy',
          title: renderEventTemplate(tpl.title, vars),
          description: renderEventTemplate(tpl.desc, vars),
          nationIds: [nation.id],
          nationNames: [nation.name],
          x: nation.centroidX,
          y: nation.centroidY,
          importance: 1,
          tags: ['喜劇', '風刺', tpl.tag],
        });
      }
    }
  }

  private spawnNotablePerson(
    nation: Nation,
    rival: Nation | null,
    curYear: number,
    options?: {
      roleOverride?: string;
      turningPoint?: string;
      episodeOverride?: string;
      quiet?: boolean;
    }
  ): NotablePerson {
    const isMythicDawn = curYear < this.mythicDawnEndYear;
    const role = options?.roleOverride ?? pick(isMythicDawn ? MYTHIC_PERSON_ROLES : PERSON_ROLES, this.rng);
    const usedPersonNames = new Set(this.people.map((p) => p.name));
    const { name, title } = generatePersonIdentity(role, this.rng, usedPersonNames);
    const id = this.uid('per');
    const rivalName = rival?.name ?? (isMythicDawn ? '隣り合う部族' : '周辺諸国');
    const eraName = this.currentWorldEraName || getWorldEraName(curYear, this.eraPhaseBoundaries);

    const quoteBank: Record<string, string[]> = {
      英雄: ['「剣は誇りのために、盾は明日を生きる民のために！」', '「退路など最初から地図に描いておらぬ。」'],
      剣聖: ['「刃を振るう前に勝負は決している。風さえ斬れぬ剣に用はない。」', '「一太刀に千年の修練を込めよ。さすれば運命すら両断できる。」'],
      天才科学者: ['「世界は巨大な時計仕掛けだ。歯車さえ読めば未来も解ける。」', '「不可能とは、まだ数式が足りないだけの言葉さ。」'],
      錬金術師: ['「鉛を黄金に変えるのではない。世界の理そのものを蒸留して見せるのだ。」', '「等価交換？ 笑わせるな。我が炉は奇跡を利息付きで生み出す。」'],
      大魔導師: ['「星々の囁きが聞こえるか？ それが世界の真の名だ。」', '「魔力とは意志の形。恐れぬ者だけに扉は開く。」'],
      量子魔導師: ['「観測するまで勝敗は重なり合っている。ならば勝利の位相だけを選び取ろう。」', '「魔法と量子力学の境界線など、無知な時代の錯覚に過ぎない。」'],
      予言者: ['「五百年後の星図に、すでに今日の涙が記されていたのだ。」', '「未来は変えられぬのではない。知らぬ者だけが流されるのだ。」'],
      芸術の巨匠: ['「帝国は滅びても、一編の詩と旋律は五千年を生き延びる。」', '「美は権力に仕えぬ。ただ魂を震わせるのみ。」'],
      稀代の軍師: ['「戦わずして敵の陣形を崩す。それが盤上の美学というものだ。」', '「十万の兵より、たった一つの奇策が歴史を覆す。」'],
      革命家: ['「鎖に慣れた瞳を開け！ 今日こそ民が自らの歴史を書き始める日だ！」', '「古き玉座が崩れる音こそ、新しい時代の産声である。」'],
      反逆者: ['「腐りきった玉座ごと、この手で新しい夜明けをこじ開ける！」', '「裏切り者と呼ぶがいい。歴史は勝者が書き換えるものだ。」'],
      進化の先駆者: ['「種とは固定された器ではない。環境に応え、螺旋を描いて昇る詩なのだ。」', '「変異を恐れるな。明日を生き延びるのは、常に変わり続けた命だ。」'],
      哲学者: ['「剣で築いた国は剣で滅びる。問い続ける理性だけが永遠の礎となる。」', '「我らは何処より来たりて、大河の何処へ流れ着くのか。」'],
      始祖英雄: ['「焚き火を絶やすな！ 巨獣の森を越えて、子らのための豊かな河辺を拓くのだ！」', '「石槍一本でも、民を守る心は山より堅い。」'],
      火の賢者: ['「石を打ち、土を焼けば、闇と冬に負けぬ暮らしが生まれる。」', '「自然の恵みをよく見よ。すべての知恵は足元に眠っている。」'],
      星詠みの巫女: ['「月の満ち欠けと風の匂いに、精霊たちの声が宿っているのです。」', '「恐れを祈りに変えれば、大河も空も我らを見守ってくださる。」'],
      語り部: ['「文字はなくとも、焚き火の歌は千年先の子らへ届くのだ。」', '「今夜も語ろう、天地が始まり最初の火が灯った日の物語を。」'],
      薬草の賢者: ['「毒草の隣には必ず癒やしの草が芽吹くものさ。」', '「森の声を聴けば、病を退ける知恵が見つかる。」'],
    };
    const mottoQuote = pick(quoteBank[role] ?? ['「我が名と足跡は、やがて大河の星図に刻まれよう。」'], this.rng);

    const defaultTurningPointByRole: Record<string, string> = {
      英雄: '戦乱と覇権争いの転機',
      剣聖: '決闘と武勇伝の時代',
      天才科学者: '科学技術の飛躍的革新',
      錬金術師: '秘術と物質変成の黎明',
      大魔導師: '魔導体系の黄金期',
      量子魔導師: '科学と魔法の融合点',
      予言者: '大転換期の前兆と啓示',
      芸術の巨匠: '文化ルネサンスの開花',
      稀代の軍師: '大逆転戦役の知略戦',
      革命家: '旧体制の打破と社会変革',
      反逆者: '宮廷の動乱と権力交代',
      進化の先駆者: '生命進化と新秩序の胎動',
      哲学者: '思想革命と法の誕生',
      始祖英雄: '原初集落の建国と生存圏拡大',
      火の賢者: '火と道具の原初発見',
      星詠みの巫女: '星暦と神話儀礼の確立',
      語り部: '口承神話と民族記憶の継承',
      薬草の賢者: '原初医療と森の知恵の確立',
    };
    const turningPoint = options?.turningPoint ?? defaultTurningPointByRole[role] ?? '歴史の転換点';

    const bookStyle = pickHeroBookStyle(this.rng);
    const bioCtx = {
      name,
      title,
      role,
      nationName: nation.name,
      rivalName,
      curYear,
      isMythicDawn,
    };
    const bookTitle = generateHeroBookTitle(bookStyle, bioCtx, this.rng);
    const openingChapter = generateOpeningChapter(bookStyle, bioCtx, this.rng, options?.episodeOverride);

    const personClass = getGreatPersonClassLabel(role);
    const roleDisplay = role === personClass ? `${personClass}・${name}` : `${personClass}（${role}）・${name}`;
    const titleRolePart = role === personClass ? title : role;

    const person: NotablePerson = {
      id,
      name,
      title,
      role,
      nationId: nation.id,
      nationName: nation.name,
      eraName,
      turningPoint,
      episode: openingChapter.prose,
      x: nation.centroidX + (this.rng() - 0.5) * 30,
      y: nation.centroidY + (this.rng() - 0.5) * 30,
      targetX: nation.centroidX,
      targetY: nation.centroidY,
      birthYear: curYear,
      deathYear: null,
      alive: true,
      fame: 68 + Math.floor(this.rng() * 24),
      biography: `${nation.name}に現れた${personClass}${role === personClass ? '' : `（${role}）`}。異名は「${title}」。`,
      mottoQuote,
      bookStyle,
      bookTitle,
      bookChapters: [openingChapter],
      rivalNationId: rival?.id ?? null,
      rivalNationName: rival?.name ?? null,
      color: nation.color,
    };

    this.people.push(person);

    // Boost nation stats based on role
    if (role === '天才科学者' || role === '錬金術師' || role === '量子魔導師') nation.techLevel = Math.min(999, nation.techLevel + 22);
    else if (role === '火の賢者' || role === '薬草の賢者') nation.techLevel = Math.min(999, nation.techLevel + 8);
    if (role === '大魔導師' || role === '量子魔導師' || role === '錬金術師') nation.magicLevel = Math.min(999, nation.magicLevel + 20);
    else if (role === '星詠みの巫女') nation.magicLevel = Math.min(999, nation.magicLevel + 10);
    if (role === '英雄' || role === '剣聖' || role === '稀代の軍師') nation.militaryPower = Math.min(999, nation.militaryPower + 20);
    else if (role === '始祖英雄') nation.militaryPower = Math.min(999, nation.militaryPower + 10);
    if (role === '芸術の巨匠' || role === '哲学者' || role === '予言者' || role === '革命家') nation.cultureLevel = Math.min(999, nation.cultureLevel + 20);
    else if (role === '語り部') nation.cultureLevel = Math.min(999, nation.cultureLevel + 12);
    if (role === '革命家' || role === '哲学者' || role === '英雄' || role === '稀代の軍師') {
      nation.politicsLevel = Math.min(999, nation.politicsLevel + 14);
    } else if (role === '始祖英雄') {
      nation.politicsLevel = Math.min(999, nation.politicsLevel + 8);
    }
    if (role === '天才科学者' || role === '錬金術師' || role === '芸術の巨匠') {
      nation.economyLevel = Math.min(999, nation.economyLevel + 10);
    }

    if (!options?.quiet) {
      const personCategory = getHeroRoleCategory(role);
      const appearance = generateGreatPersonAppearanceText(
        {
          category: personCategory,
          personClass,
          name,
          title,
          role,
          roleDisplay,
          titleRolePart,
          nationName: nation.name,
          rivalName,
          bookTitle,
          isMythicDawn,
        },
        this.rng
      );
      this.addEvent({
        year: curYear,
        category: 'hero_betrayal',
        title: appearance.title,
        description: appearance.description,
        nationIds: [nation.id],
        nationNames: [nation.name],
        personId: person.id,
        personName: person.name,
        x: person.x,
        y: person.y,
        importance: 3,
        tags: isMythicDawn
          ? ['神話時代', '神話・伝説', personClass, '英雄録', role, name]
          : [personClass, '英雄録', role, name],
      });
      this.spawnEffect(person.x, person.y, '#d4a64a', `★ ${name}`, 'star', 62);
    }
    return person;
  }

  private triggerCultureCrossroads(nation: Nation, rival: Nation | null, curYear: number): void {
    const crossroads = pickCultureCrossroads(nation, this.rng);
    const branchIdx = crossroads.pickBranchIndex(nation, this.rng);
    const branch = crossroads.branches[branchIdx];
    const rivalName = rival?.name ?? '周辺諸国';

    const result = branch.apply(nation);
    const title = branch.title(nation, rivalName);
    const description = branch.description(nation, rivalName);

    this.addEvent({
      year: curYear,
      category: branch.category,
      title,
      description,
      nationIds: rival ? [nation.id, rival.id] : [nation.id],
      nationNames: rival ? [nation.name, rival.name] : [nation.name],
      x: nation.centroidX,
      y: nation.centroidY,
      importance: 3,
      tags: [...branch.tags, nation.archetypeLabel, branch.choiceLabel],
      dualNote: {
        leftLabel: branch.dualLeftLabel,
        leftText: branch.dualLeftText(nation),
        rightLabel: branch.dualRightLabel,
        rightText: branch.dualRightText(nation, rivalName),
      },
    });

    this.spawnEffect(nation.centroidX, nation.centroidY, branch.effectColor, branch.effectLabel, branch.effectKind, 64);

    if (result.triggerSchism && this.nations.filter((n) => n.alive).length < 10) {
      this.spawnSchismNation(nation, curYear);
    }
  }

  /**
   * Splits a peripheral region off a large overextended nation as an independent rebel state.
   */
  private spawnSchismNation(
    parent: Nation,
    curYear: number,
    options?: { emitEvent?: boolean; hostileWar?: boolean }
  ): Nation | null {
    if (curYear < this.mythicDawnEndYear) return null;
    const pIdx = this.nations.indexOf(parent);
    if (pIdx === -1 || parent.territoryCount < 250) return null;

    const { gridW, gridH, owner, biomes, cellSize } = this.map;
    // Find a distant cell owned by parent (far from capital)
    const cap = this.cities.find((c) => c.id === parent.capitalId);
    const capGx = cap ? cap.gx : Math.floor(parent.centroidX / cellSize);
    const capGy = cap ? cap.gy : Math.floor(parent.centroidY / cellSize);

    let bestGx = -1;
    let bestGy = -1;
    let bestDist = 0;

    for (let tries = 0; tries < 120; tries++) {
      const gx = 6 + Math.floor(this.rng() * (gridW - 12));
      const gy = 6 + Math.floor(this.rng() * (gridH - 12));
      const idx = gy * gridW + gx;
      if (owner[idx] !== pIdx) continue;
      const b = biomes[idx];
      if (b === 'mountain' || b === 'snow_peak') continue;
      const d = Math.hypot(gx - capGx, gy - capGy);
      if (d > bestDist && d > 16) {
        bestDist = d;
        bestGx = gx;
        bestGy = gy;
      }
    }
    if (bestGx === -1) return null;

    const rebel = this.createNation(bestGx, bestGy, pick(CIV_ARCHETYPES, this.rng), curYear, false);
    const rIdx = this.nations.indexOf(rebel);

    // Carve out a regional cluster (radius 10) from parent territory
    const radius = 10;
    let carved = 0;
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy > radius * radius) continue;
        const nx = bestGx + dx;
        const ny = bestGy + dy;
        if (nx < 0 || nx >= gridW || ny < 0 || ny >= gridH) continue;
        const cIdx = ny * gridW + nx;
        if (owner[cIdx] === pIdx) {
          owner[cIdx] = rIdx;
          parent.territoryCount--;
          rebel.territoryCount++;
          carved++;
        }
      }
    }

    if (carved > 0) {
      // Reassign any non-capital parent cities inside the rebel pocket
      for (const c of this.cities) {
        if (c.nationId === parent.id && !c.isCapital && owner[c.gy * gridW + c.gx] === rIdx) {
          c.nationId = rebel.id;
          parent.cityIds = parent.cityIds.filter((id) => id !== c.id);
          rebel.cityIds.push(c.id);
        }
      }
      const rel: DiplomacyState = options?.hostileWar ? 'war' : 'rival';
      parent.relations[rebel.id] = rel;
      rebel.relations[parent.id] = rel;
      if (options?.hostileWar) {
        parent.eraStatus = '戦乱';
        rebel.eraStatus = '戦乱';
      }
      rebel.techLevel = Math.max(rebel.techLevel, Math.round(parent.techLevel * 0.82));
      rebel.magicLevel = Math.max(rebel.magicLevel, Math.round(parent.magicLevel * 0.82));
      rebel.cultureLevel = Math.max(rebel.cultureLevel, Math.round(parent.cultureLevel * 0.8));
      rebel.militaryPower = Math.max(rebel.militaryPower, Math.round(parent.militaryPower * 0.72));
      rebel.economyLevel = Math.max(rebel.economyLevel, Math.round(parent.economyLevel * 0.78));
      rebel.politicsLevel = Math.max(rebel.politicsLevel, Math.round(parent.politicsLevel * 0.75));

      if (options?.emitEvent !== false) {
        const tpl = this.eventBag.pick('secession', SECESSION_TEMPLATES, this.rng);
        const vars = { parent: parent.name, rebel: rebel.name };
        applyEventStatDelta(rebel, tpl.deltaA);
        applyEventStatDelta(parent, tpl.deltaB);
        this.addEvent({
          year: curYear,
          category: 'revolution_decline',
          title: renderEventTemplate(tpl.title, vars),
          description: renderEventTemplate(tpl.desc, vars),
          nationIds: [rebel.id, parent.id],
          nationNames: [rebel.name, parent.name],
          x: bestGx * cellSize,
          y: bestGy * cellSize,
          importance: 3,
          tags: ['独立', '国家分裂', '分裂', '反乱', tpl.tag, rebel.name, parent.name],
          dualNote: {
            leftLabel: `${rebel.name}独立政府の宣言`,
            leftText: `「長き中央の支配を脱し、今日この地は自由なる主権国家${rebel.name}として歩み始める！」`,
            rightLabel: `${parent.name}中央宮廷の反応`,
            rightText: `「辺境の離反は国体の危機だ。直ちに国境を固め、秩序の回復を急がねばならぬ！」`,
          },
        });
      }
      if (this.rng() < 0.55) {
        this.spawnNotablePerson(rebel, parent, curYear, {
          roleOverride: pick(['革命家', '反逆者', '英雄'], this.rng),
          turningPoint: `${rebel.name}独立革命の旗手`,
          episodeOverride: `紀元${curYear}年、${parent.name}の支配に異を唱え、辺境の民を束ねて「${rebel.name}」の独立を宣言させた立役者。わずか一夜の蜂起で城塞を無血開城させ、新たな国旗を掲げた姿は建国神話として語り継がれている。`,
          quiet: true,
        });
      }
      this.recomputeCentroids();
      this.territoryDirty = true;
    }
    return rebel;
  }

  /**
   * Renames an existing nation (via unification, revolution, coup, or formal statehood) while preserving its history
   * and updating references across living heroes, megastructures, and active expeditions.
   */
  private renameNation(nation: Nation, newName: string, curYear: number, reason: string): string {
    const oldName = nation.name;
    if (!newName || newName === oldName) return oldName;
    if (!nation.formerNames) nation.formerNames = [];
    nation.formerNames.unshift({ name: oldName, changedYear: curYear, reason });
    if (nation.formerNames.length > 6) nation.formerNames.length = 6;
    nation.name = newName;
    nation.isEarlySettlement = false;
    nation.statehoodTargetYear = undefined;

    for (const p of this.people) {
      if (p.alive && p.nationId === nation.id) {
        p.nationName = newName;
      }
      if (p.alive && p.rivalNationId === nation.id) {
        p.rivalNationName = newName;
      }
    }
    for (const m of this.megastructures) {
      if (m.nationId === nation.id && m.status !== 'destroyed') {
        m.nationName = newName;
      }
    }
    for (const exp of this.expeditions) {
      if (exp.nationId === nation.id) {
        exp.nationName = newName;
      }
    }
    this.territoryDirty = true;
    return oldName;
  }

  private hasAnnouncedFirstStatehood = false;

  /**
   * Once the Mythic Age / Dawn of Humanity ends (or a Phase 1+ world era begins),
   * transitions surviving early settlements (〇〇集落/村/都市/文明) into full nations.
   */
  private updateEarlySettlementStatehood(aliveNations: Nation[], curYear: number): void {
    const pastMythicDawn =
      curYear >= this.mythicDawnEndYear ||
      (this.activeWorldEra !== null && this.activeWorldEra.template.phase >= 1);
    if (!pastMythicDawn) return;

    for (const n of aliveNations) {
      if (!n.alive || !n.isEarlySettlement) continue;
      const targetYear = n.statehoodTargetYear ?? this.mythicDawnEndYear;
      if (curYear >= targetYear) {
        this.promoteEarlySettlementToNation(n, curYear);
      }
    }
  }

  private promoteEarlySettlementToNation(nation: Nation, curYear: number): boolean {
    if (!nation.alive || !nation.isEarlySettlement) return false;
    const arch = CIV_ARCHETYPES.find((a) => a.id === nation.archetypeId) ?? CIV_ARCHETYPES[0];
    const newName =
      nation.plannedNationName && nation.plannedNationName !== nation.name
        ? nation.plannedNationName
        : generateNationName(arch, this.usedNationNames, this.rng, this.usedNameWords);
    this.usedNationNames.add(newName);

    const oldName = this.renameNation(nation, newName, curYear, '国家樹立・建国宣言');
    if (nation.eraStatus === '黎明') {
      nation.eraStatus = '興隆';
    }
    nation.politicsLevel = Math.min(999, nation.politicsLevel + 6);
    nation.stability = Math.min(96, nation.stability + 4);

    const isFirst = !this.hasAnnouncedFirstStatehood;
    this.hasAnnouncedFirstStatehood = true;

    const capital = this.cities.find((c) => c.id === nation.capitalId);
    const capitalLabel = capital ? `「${capital.name}」` : '中心地';

    this.addEvent({
      year: curYear,
      category: 'growth',
      title: `【正式建国】${oldName}が発展し、「${newName}」として建国を宣言！`,
      description: `神話時代の霧が晴れた大地で、${oldName}が人口と統治機構を大きく発展させ、${capitalLabel}を都として正式に「${newName}」（${nation.archetypeLabel}）の建国を宣言した。掲げられた理念は「${nation.motto}」。`,
      nationIds: [nation.id],
      nationNames: [newName],
      x: nation.centroidX,
      y: nation.centroidY,
      importance: isFirst ? 3 : 2,
      highlighted: isFirst,
      highlightReason: isFirst ? '黎明期からの正式建国' : undefined,
      tags: ['建国', '正式建国', '国家樹立', newName, oldName],
      dualNote: {
        leftLabel: `${newName}の初代指導者`,
        leftText: `「${oldName}として火を守り続けてきた日々を超え、今日より我らは法と旗を掲げる『${newName}』として歴史に名を刻む！」`,
        rightLabel: '古き世代の語り部',
        rightText: `「小さな${oldName}が立派な国になったものだ……だが、始まりの焚き火の記憶は忘れぬよう歌い継いでゆこう。」`,
      },
    });
    this.spawnEffect(nation.centroidX, nation.centroidY, nation.color, `⚑ ${newName} 建国！`, 'golden', 76);
    return true;
  }

  /**
   * Unifies two nations by merging `absorbed` into `primary` (territories, cities, heroes, and stats),
   * optionally adopting a new grand unified nation name while keeping history connected.
   */
  private mergeNations(
    primary: Nation,
    absorbed: Nation,
    curYear: number,
    options?: { allowRename?: boolean; forceRename?: boolean }
  ): boolean {
    if (curYear < this.mythicDawnEndYear && !options?.forceRename) return false;
    if (!primary.alive || !absorbed.alive || primary.id === absorbed.id) return false;
    const aliveCount = this.nations.filter((n) => n.alive).length;
    if (aliveCount < 3) return false;

    const pIdx = this.nations.indexOf(primary);
    const aIdx = this.nations.indexOf(absorbed);
    if (pIdx === -1 || aIdx === -1) return false;

    // Transfer all map territory cells
    const { owner } = this.map;
    for (let i = 0; i < owner.length; i++) {
      if (owner[i] === aIdx) {
        owner[i] = pIdx;
        primary.territoryCount++;
      }
    }
    absorbed.territoryCount = 0;

    // Transfer all cities
    for (const c of this.cities) {
      if (c.nationId === absorbed.id) {
        c.nationId = primary.id;
        c.isCapital = false;
        if (!primary.cityIds.includes(c.id)) {
          primary.cityIds.push(c.id);
        }
      }
    }
    absorbed.cityIds = [];

    // Optionally rename the unified nation into a grand unified empire/federation
    const shouldRename = options?.forceRename || (options?.allowRename !== false && this.rng() < 0.65);
    if (shouldRename) {
      const unifiedName = generateRenamedNationName(
        primary.name,
        'unification',
        this.usedNationNames,
        this.rng,
        absorbed.name
      );
      this.renameNation(primary, unifiedName, curYear, `${absorbed.name}との国家統合`);
    }

    // Transfer living notable people to the unified nation
    for (const p of this.people) {
      if (p.alive && p.nationId === absorbed.id) {
        p.nationId = primary.id;
        p.nationName = primary.name;
        p.color = primary.color;
      }
    }

    // Merge civilization strengths & population
    primary.techLevel = Math.min(999, Math.max(primary.techLevel, absorbed.techLevel) + 8);
    primary.magicLevel = Math.min(999, Math.max(primary.magicLevel, absorbed.magicLevel) + 8);
    primary.cultureLevel = Math.min(999, Math.max(primary.cultureLevel, absorbed.cultureLevel) + 10);
    primary.militaryPower = Math.min(999, Math.max(primary.militaryPower, absorbed.militaryPower) + 10);
    primary.economyLevel = Math.min(999, Math.max(primary.economyLevel, absorbed.economyLevel) + 10);
    primary.politicsLevel = Math.min(999, Math.max(primary.politicsLevel, absorbed.politicsLevel) + 10);
    primary.population += absorbed.population;

    // Finalize absorbed nation state
    absorbed.alive = false;
    absorbed.fallenYear = curYear;
    absorbed.eraStatus = '滅亡';
    absorbed.subjugatedBy = null;
    absorbed.population = 0;
    absorbed.history.push({
      year: curYear,
      power: 0,
      population: 0,
      techLevel: Math.round(absorbed.techLevel),
      magicLevel: Math.round(absorbed.magicLevel),
      cultureLevel: Math.round(absorbed.cultureLevel),
      militaryPower: Math.round(absorbed.militaryPower),
      economyLevel: Math.round(absorbed.economyLevel),
      politicsLevel: Math.round(absorbed.politicsLevel),
    });

    this.recomputeCentroids();
    this.recomputeLandCoverage();
    this.territoryDirty = true;
    return true;
  }

  /**
   * Fractures a collapsing or declining nation into 2-3 smaller successor states across its former territory.
   */
  private fractureCollapsingNation(nation: Nation, curYear: number): boolean {
    if (!nation.alive) return false;
    const nIdx = this.nations.indexOf(nation);
    if (nIdx === -1) return false;

    const { gridW, gridH, owner, biomes, cellSize } = this.map;
    const ownedCells: Array<{ gx: number; gy: number; idx: number }> = [];
    for (let gy = 1; gy < gridH - 1; gy++) {
      const row = gy * gridW;
      for (let gx = 1; gx < gridW - 1; gx++) {
        const idx = row + gx;
        if (owner[idx] === nIdx) {
          ownedCells.push({ gx, gy, idx });
        }
      }
    }
    if (ownedCells.length < 48) return false;

    const targetCount = ownedCells.length >= 160 && this.rng() < 0.5 ? 3 : 2;
    const seeds: Array<{ gx: number; gy: number }> = [];

    // Pick spatially separated seed points inside the collapsing nation's territory
    const first = pick(ownedCells, this.rng);
    seeds.push({ gx: first.gx, gy: first.gy });
    for (let k = 1; k < targetCount; k++) {
      let bestCell = ownedCells[0];
      let bestMinDist = -1;
      for (let tries = 0; tries < 90; tries++) {
        const cand = pick(ownedCells, this.rng);
        const b = biomes[cand.idx];
        if (b === 'mountain' || b === 'snow_peak') continue;
        let minD = Infinity;
        for (const s of seeds) {
          const d = Math.hypot(cand.gx - s.gx, cand.gy - s.gy);
          if (d < minD) minD = d;
        }
        if (minD > bestMinDist) {
          bestMinDist = minD;
          bestCell = cand;
        }
      }
      seeds.push({ gx: bestCell.gx, gy: bestCell.gy });
    }

    const oldName = nation.name;
    const oldCentroidX = nation.centroidX;
    const oldCentroidY = nation.centroidY;
    const oldPop = nation.population;

    // Create successor nations
    const successors: Nation[] = [];
    const successorIndices: number[] = [];
    for (let k = 0; k < seeds.length; k++) {
      const s = seeds[k];
      const succ = this.createNation(s.gx, s.gy, pick(CIV_ARCHETYPES, this.rng), curYear, false);
      // Inherit cultural/tech heritage with collapse regression
      succ.techLevel = Math.max(10, Math.round(nation.techLevel * (0.76 + this.rng() * 0.14)));
      succ.magicLevel = Math.max(8, Math.round(nation.magicLevel * (0.76 + this.rng() * 0.14)));
      succ.cultureLevel = Math.max(8, Math.round(nation.cultureLevel * (0.78 + this.rng() * 0.14)));
      succ.militaryPower = Math.max(10, Math.round(nation.militaryPower * (0.62 + this.rng() * 0.18)));
      succ.economyLevel = Math.max(8, Math.round(nation.economyLevel * (0.72 + this.rng() * 0.16)));
      succ.politicsLevel = Math.max(8, Math.round(nation.politicsLevel * (0.7 + this.rng() * 0.16)));
      succ.population = Math.max(1200, Math.floor((oldPop / seeds.length) * (0.7 + this.rng() * 0.2)));
      succ.religion = nation.religion;
      succ.artStyle = nation.artStyle;
      succ.musicStyle = nation.musicStyle;
      succ.stability = 44 + Math.floor(this.rng() * 20);
      succ.eraStatus = '戦乱';
      successors.push(succ);
      successorIndices.push(this.nations.indexOf(succ));
    }

    // Partition all owned cells of the collapsing nation to nearest successor seed (Voronoi)
    for (const cell of ownedCells) {
      let bestK = 0;
      let bestDist = Infinity;
      for (let k = 0; k < seeds.length; k++) {
        const d = Math.hypot(cell.gx - seeds[k].gx, cell.gy - seeds[k].gy);
        if (d < bestDist) {
          bestDist = d;
          bestK = k;
        }
      }
      owner[cell.idx] = successorIndices[bestK];
      successors[bestK].territoryCount++;
    }

    // Reassign cities from the collapsing nation to whichever successor owns their tile
    for (const c of this.cities) {
      if (c.nationId === nation.id) {
        const tileOwner = owner[c.gy * gridW + c.gx];
        const sPos = successorIndices.indexOf(tileOwner);
        if (sPos !== -1) {
          c.nationId = successors[sPos].id;
          c.isCapital = false;
          if (!successors[sPos].cityIds.includes(c.id)) {
            successors[sPos].cityIds.push(c.id);
          }
        }
      }
    }
    nation.cityIds = [];

    // Set mutual rivalry / civil war among sibling successor states
    for (let i = 0; i < successors.length; i++) {
      for (let j = i + 1; j < successors.length; j++) {
        const rel: DiplomacyState = this.rng() < 0.6 ? 'war' : 'rival';
        successors[i].relations[successors[j].id] = rel;
        successors[j].relations[successors[i].id] = rel;
      }
    }

    // Collapse the parent empire quietly (leaving an ancient ruin at its former capital)
    nation.alive = false;
    nation.fallenYear = curYear;
    nation.eraStatus = '滅亡';
    nation.subjugatedBy = null;
    nation.territoryCount = 0;
    nation.population = 0;
    nation.history.push({
      year: curYear,
      power: 0,
      population: 0,
      techLevel: Math.round(nation.techLevel),
      magicLevel: Math.round(nation.magicLevel),
      cultureLevel: Math.round(nation.cultureLevel),
      militaryPower: Math.round(nation.militaryPower),
      economyLevel: Math.round(nation.economyLevel),
      politicsLevel: Math.round(nation.politicsLevel),
    });
    this.createAncientRuinForNation(nation, curYear);
    this.handleMegastructuresOnNationCollapse(nation, successors[0], curYear);

    this.recomputeCentroids();
    this.recomputeLandCoverage();
    this.territoryDirty = true;

    const succNames = successors.map((s) => s.name);
    const collapseTpl = this.eventBag.pick('nation_collapse', NATION_COLLAPSE_TEMPLATES, this.rng);
    const collapseVars = { old: oldName, succ: succNames.join('・'), count: successors.length };
    this.addEvent({
      year: curYear,
      category: 'revolution_decline',
      title: renderEventTemplate(collapseTpl.title, collapseVars),
      description: renderEventTemplate(collapseTpl.desc, collapseVars),
      nationIds: [...successors.map((s) => s.id), nation.id],
      nationNames: [...succNames, oldName],
      x: oldCentroidX,
      y: oldCentroidY,
      importance: 3,
      highlighted: true,
      highlightReason: '国家崩壊による分裂',
      tags: ['国家崩壊', '分裂', '後継国家', '群雄割拠', collapseTpl.tag, oldName, ...succNames],
      dualNote: {
        leftLabel: `${succNames[0]}建国派の宣言`,
        leftText: `「腐敗した旧${oldName}の時代は終わった！ 我らこそが正統なる後継国家として新秩序を築く！」`,
        rightLabel: `${succNames[1]}の対抗声明`,
        rightText: `「${succNames[0]}の僭称を認めぬ！ 旧都の栄光を継ぐ資格があるのは我が国だけだ！」`,
      },
    });
    this.spawnEffect(oldCentroidX, oldCentroidY, '#9e3a2e', `⚡ ${oldName} ${collapseTpl.effectLabel ?? '崩壊・分裂'}！`, 'battle', 110);
    for (const s of successors) {
      this.spawnEffect(s.centroidX, s.centroidY, s.color, `⚑ ${s.name} 樹立`, 'ripple', 68);
    }
    return true;
  }

  public triggerNationFracture(): boolean {
    const alive = this.nations
      .filter((n) => n.alive && n.territoryCount >= 48)
      .sort((a, b) => b.territoryCount - a.territoryCount);
    if (alive.length === 0) return false;
    return this.fractureCollapsingNation(alive[0], Math.floor(this.year));
  }

  /**
   * Triggers a dramatic regime change (Revolution, Coup d'État, or Grand Unification)
   * that renames the nation and optionally shifts its government character while keeping its history intact.
   */
  public triggerRegimeChange(
    mode?: 'revolution' | 'coup' | 'unification',
    targetNation?: Nation
  ): boolean {
    const alive = this.nations.filter((n) => n.alive);
    if (alive.length === 0) return false;
    const curYear = Math.floor(this.year);
    const chosenMode = mode ?? pick(['revolution', 'coup', 'unification'] as const, this.rng);

    if (chosenMode === 'unification') {
      if (alive.length < 3) return false;
      const primary = targetNation && targetNation.alive ? targetNation : pick(alive, this.rng);
      const candidates = alive
        .filter((n) => n.id !== primary.id)
        .sort(
          (a, b) =>
            Math.hypot(a.centroidX - primary.centroidX, a.centroidY - primary.centroidY) -
            Math.hypot(b.centroidX - primary.centroidX, b.centroidY - primary.centroidY)
        );
      const absorbed = candidates[0];
      if (!absorbed) return false;
      const oldPrimaryName = primary.name;
      const absorbedName = absorbed.name;
      const midX = (primary.centroidX + absorbed.centroidX) * 0.5;
      const midY = (primary.centroidY + absorbed.centroidY) * 0.5;

      const ok = this.mergeNations(primary, absorbed, curYear, { forceRename: true });
      if (!ok) return false;

      const unionTpl = this.eventBag.pick('nation_union', NATION_UNION_TEMPLATES, this.rng);
      const unionVars = { a: oldPrimaryName, b: absorbedName, union: primary.name };
      applyEventStatDelta(primary, unionTpl.deltaA);
      this.addEvent({
        year: curYear,
        category: 'diplomacy',
        title: renderEventTemplate(unionTpl.title, unionVars),
        description: renderEventTemplate(unionTpl.desc, unionVars),
        nationIds: [primary.id, absorbed.id],
        nationNames: [primary.name, absorbedName],
        x: midX,
        y: midY,
        importance: 3,
        highlighted: true,
        highlightReason: '国家統合・新国号樹立',
        tags: ['国家統合', '国号変更', '改称', unionTpl.tag, primary.name, oldPrimaryName, absorbedName],
        dualNote: {
          leftLabel: `${primary.name}統一議会の宣言`,
          leftText: `「旧${oldPrimaryName}と旧${absorbedName}の垣根は今日消え去った！ 一つの旗の下に永遠の繁栄を築こう！」`,
          rightLabel: '周辺諸国の警戒',
          rightText: `「二大国が統合して『${primary.name}』となったか……大陸の勢力図が一変してしまった。」`,
        },
      });
      this.spawnEffect(midX, midY, primary.color, `✦ ${primary.name} ${unionTpl.effectLabel ?? '統合誕生'}！`, 'golden', 105);
      return true;
    }

    const nation = targetNation && targetNation.alive ? targetNation : pick(alive, this.rng);
    const oldName = nation.name;
    const newName = generateRenamedNationName(oldName, chosenMode, this.usedNationNames, this.rng);

    if (chosenMode === 'revolution') {
      this.renameNation(nation, newName, curYear, '市民革命・体制転換');
      nation.archetypeLabel = '革命立憲共和国';
      nation.motto = '古き玉座を超え、自由と法が民を照らす';
      nation.cultureLevel = Math.min(999, nation.cultureLevel + 14);
      nation.techLevel = Math.min(999, nation.techLevel + 8);
      nation.politicsLevel = Math.min(999, nation.politicsLevel + 16);
      nation.economyLevel = Math.max(5, nation.economyLevel - 6);
      nation.stability = Math.max(32, Math.min(78, nation.stability - 8));
      nation.eraStatus = '興隆';

      const hero = this.spawnNotablePerson(nation, this.findPrimaryRival(nation), curYear, {
        roleOverride: '革命家',
        turningPoint: `${oldName}から${newName}への大革命`,
        quiet: true,
      });

      const revTpl = this.eventBag.pick('civil_revolution', CIVIL_REVOLUTION_TEMPLATES, this.rng);
      const revVars = { old: oldName, new: newName };
      applyEventStatDelta(nation, revTpl.deltaA);
      this.addEvent({
        year: curYear,
        category: 'revolution_decline',
        title: renderEventTemplate(revTpl.title, revVars),
        description: renderEventTemplate(revTpl.desc, revVars),
        nationIds: [nation.id],
        nationNames: [newName],
        personId: hero.id,
        personName: hero.name,
        x: nation.centroidX,
        y: nation.centroidY,
        importance: 3,
        highlighted: true,
        highlightReason: '革命による国号変更',
        tags: ['革命', '国号変更', '改称', '体制転換', revTpl.tag, newName, oldName],
        dualNote: {
          leftLabel: `${newName}革命評議会`,
          leftText: `「旧${oldName}の特権と圧政は終わった！ 今日よりこの国は『${newName}』として民の手に還る！」`,
          rightLabel: '亡命した旧王党派',
          rightText: `「百年続いた${oldName}の伝統を一夜で壊す暴挙だ！ いずれ秩序は取り戻されねばならぬ。」`,
        },
      });
      this.spawnEffect(nation.centroidX, nation.centroidY, '#b5862e', `⚑ ${revTpl.effectLabel ?? '革命'}・${newName}誕生！`, 'golden', 95);
      return true;
    }

    // Coup d'État
    this.renameNation(nation, newName, curYear, 'クーデター・軍事政変');
    nation.archetypeLabel = '軍事執政体制';
    nation.motto = '鉄の規律と剣のみが混沌の世を統べる';
    nation.militaryPower = Math.min(999, nation.militaryPower + 18);
    nation.cultureLevel = Math.max(8, nation.cultureLevel - 8);
    nation.politicsLevel = Math.max(5, nation.politicsLevel - 14);
    nation.economyLevel = Math.max(5, nation.economyLevel - 8);
    nation.stability = Math.max(26, nation.stability - 12);
    nation.eraStatus = '戦乱';

    const general = this.spawnNotablePerson(nation, this.findPrimaryRival(nation), curYear, {
      roleOverride: '稀代の軍師',
      turningPoint: `${oldName}でのクーデターと${newName}樹立`,
      quiet: true,
    });

    const coupTpl = this.eventBag.pick('military_coup', MILITARY_COUP_TEMPLATES, this.rng);
    const coupVars = { old: oldName, new: newName };
    applyEventStatDelta(nation, coupTpl.deltaA);
    this.addEvent({
      year: curYear,
      category: 'revolution_decline',
      title: renderEventTemplate(coupTpl.title, coupVars),
      description: renderEventTemplate(coupTpl.desc, coupVars),
      nationIds: [nation.id],
      nationNames: [newName],
      personId: general.id,
      personName: general.name,
      x: nation.centroidX,
      y: nation.centroidY,
      importance: 3,
      highlighted: true,
      highlightReason: 'クーデターによる国号変更',
      tags: ['クーデター', '政変', '国号変更', '改称', coupTpl.tag, newName, oldName],
      dualNote: {
        leftLabel: `${newName}新執政部の布告`,
        leftText: `「無能な旧${oldName}の指導部では国を守れぬ。これより『${newName}』として鉄の秩序を敷く！」`,
        rightLabel: '追放された旧議会派',
        rightText: `「剣で奪った玉座に正当性はない。民の自由と旧${oldName}の法を奪った罪は重いぞ！」`,
      },
    });
    this.spawnEffect(nation.centroidX, nation.centroidY, '#a63429', `⚔ ${coupTpl.effectLabel ?? '政変'}・${newName}成立！`, 'battle', 95);
    return true;
  }

  private trySpawnNewFrontierNation(curYear: number): void {
    const { gridW, gridH, owner, biomes } = this.map;
    for (let tries = 0; tries < 60; tries++) {
      const gx = 12 + Math.floor(this.rng() * (gridW - 24));
      const gy = 12 + Math.floor(this.rng() * (gridH - 24));
      const idx = gy * gridW + gx;
      if (owner[idx] !== -1) continue;
      const b = biomes[idx];
      if (b === 'deep_ocean' || b === 'shallow_ocean' || b === 'snow_peak' || b === 'mountain') continue;
      if (this.cities.some((c) => Math.hypot(c.gx - gx, c.gy - gy) < 20)) continue;

      this.createNation(gx, gy, pick(CIV_ARCHETYPES, this.rng), curYear, false);
      this.recomputeCentroids();
      this.territoryDirty = true;
      return;
    }

    // Once the world is fully claimed (~Year 2000+), allow occasional regional independence from huge empires
    const alive = this.nations.filter((n) => n.alive);
    if (alive.length < 7) {
      const huge = [...alive].sort((a, b) => b.territoryCount - a.territoryCount)[0];
      if (huge && huge.territoryCount > 1400 && this.rng() < 0.55) {
        this.spawnSchismNation(huge, curYear);
      }
    }
  }

  /**
   * Picks a random, thematically meaningful land epicenter for a Global Threat
   * (e.g. a nation's borderland, forest, coast, or mountain — never artificially centered).
   */
  private pickCrisisEpicenter(
    preferredBiomes: BiomeType[],
    alive: Nation[]
  ): { gx: number; gy: number; wx: number; wy: number; originNation: Nation | null; locationName: string } {
    const { gridW, gridH, cellSize, biomes, owner } = this.map;
    const anchor = pick(alive, this.rng);
    let bestGx = Math.max(12, Math.min(gridW - 13, Math.floor(anchor.centroidX / cellSize)));
    let bestGy = Math.max(12, Math.min(gridH - 13, Math.floor(anchor.centroidY / cellSize)));
    let bestScore = -1e9;

    for (let tries = 0; tries < 180; tries++) {
      const gx = 12 + Math.floor(this.rng() * (gridW - 24));
      const gy = 12 + Math.floor(this.rng() * (gridH - 24));
      const idx = gy * gridW + gx;
      const b = biomes[idx];
      if (!isLandBiome(b)) continue;

      let score = this.rng() * 2.2;
      if (preferredBiomes.includes(b)) score += 3.2;

      const o = owner[idx];
      if (o >= 0 && o < this.nations.length && this.nations[o].alive) {
        score += 2.0;
        // Slight bonus for borderlands so neighboring nations feel the spread naturally
        const isBorder =
          (gx > 0 && owner[idx - 1] !== o) ||
          (gx < gridW - 1 && owner[idx + 1] !== o) ||
          (gy > 0 && owner[idx - gridW] !== o) ||
          (gy < gridH - 1 && owner[idx + gridW] !== o);
        if (isBorder) score += 1.5;
      } else {
        // Check if reasonably close to an alive nation (not isolated far away)
        const wx = (gx + 0.5) * cellSize;
        const wy = (gy + 0.5) * cellSize;
        let minDist = Infinity;
        for (const n of alive) {
          const d = Math.hypot(n.centroidX - wx, n.centroidY - wy);
          if (d < minDist) minDist = d;
        }
        if (minDist < 240) score += 1.4;
        else if (minDist > 480) score -= 2.5;
      }

      if (score > bestScore) {
        bestScore = score;
        bestGx = gx;
        bestGy = gy;
      }
    }

    const wx = (bestGx + 0.5) * cellSize;
    const wy = (bestGy + 0.5) * cellSize;
    const idx = bestGy * gridW + bestGx;
    const biomeLabel = BIOME_LABELS_JA[biomes[idx]] ?? '辺境';
    const o = owner[idx];
    let originNation: Nation | null =
      o >= 0 && o < this.nations.length && this.nations[o].alive ? this.nations[o] : null;
    let locationName = `大陸辺境の${biomeLabel}`;

    if (originNation) {
      locationName = `${originNation.name}領内の${biomeLabel}`;
    } else {
      let nearest: Nation | null = null;
      let nearestDist = 260;
      for (const n of alive) {
        const d = Math.hypot(n.centroidX - wx, n.centroidY - wy);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = n;
        }
      }
      if (nearest) {
        originNation = nearest;
        locationName = `${nearest.name}近郊の${biomeLabel}`;
      }
    }

    return { gx: bestGx, gy: bestGy, wx, wy, originNation, locationName };
  }

  private pickCrisisOutcome(
    kind: GlobalThreatKind,
    hasOriginNation: boolean,
    aliveCount: number
  ): GlobalCrisisOutcomeKind {
    const profile = CALAMITY_OUTCOME_PROFILES[kind];
    const w = { ...profile.outcomeWeights };
    // Avoid wiping out the world if only 2 nations are alive
    if (!hasOriginNation || aliveCount <= 2) {
      w.found_nation += w.destroy_origin * 0.5;
      w.temporary_domination += w.destroy_origin * 0.5;
      w.destroy_origin = 0;
    }
    const total = w.coalition_victory + w.destroy_origin + w.found_nation + w.temporary_domination;
    let r = this.rng() * total;
    if ((r -= w.coalition_victory) < 0) return 'coalition_victory';
    if ((r -= w.destroy_origin) < 0) return 'destroy_origin';
    if ((r -= w.found_nation) < 0) return 'found_nation';
    return 'temporary_domination';
  }

  /**
   * Triggers an organic Global Threat that begins at a random location, spreads over time,
   * damages nations and terrain, and branches into varied historical outcomes:
   * coalition victory, origin-nation annihilation, founding a new calamity nation, or temporary domination.
   */
  public triggerGlobalCrisis(
    preferredKind?: GlobalThreatKind,
    yearOverride?: number,
    preferredOutcome?: GlobalCrisisOutcomeKind
  ): boolean {
    if (this.activeCrisis) return false;
    const alive = this.nations.filter((n) => n.alive);
    if (alive.length < 2) return false;

    const curYear = yearOverride ?? Math.floor(this.year);
    const tpl = pickCrisisTemplate(this.rng, preferredKind, this.recentCrisisKinds);
    const threatName = pick(tpl.threatNames, this.rng);

    this.recentCrisisKinds.push(tpl.kind);
    if (this.recentCrisisKinds.length > 3) this.recentCrisisKinds.shift();

    const epi = this.pickCrisisEpicenter(tpl.preferredBiomes, alive);
    const affectedNationIds = epi.originNation ? [epi.originNation.id] : [];
    const affectedNationNames = epi.originNation ? [epi.originNation.name] : [];

    if (epi.originNation) {
      epi.originNation.eraStatus = '戦乱';
      epi.originNation.stability = Math.max(18, epi.originNation.stability - 6);
    }

    const plannedOutcome =
      preferredOutcome ?? this.pickCrisisOutcome(tpl.kind, Boolean(epi.originNation), alive.length);

    const crisis: ActiveGlobalCrisis = {
      id: this.uid('crisis'),
      kind: tpl.kind,
      stage: 'outbreak',
      plannedOutcome,
      title: `${tpl.shortLabel}：${threatName}`,
      threatName,
      originLocationName: epi.locationName,
      originNationId: epi.originNation?.id ?? null,
      originNationName: epi.originNation?.name ?? null,
      epicenterGx: epi.gx,
      epicenterGy: epi.gy,
      epicenterX: epi.wx,
      epicenterY: epi.wy,
      spreadRadius: 46,
      maxRadius: 260 + Math.floor(this.rng() * 110),
      threatLevel: 14,
      startYear: curYear,
      durationYears: 48 + Math.floor(this.rng() * 24),
      progress: 0,
      severity: 0.72 + this.rng() * 0.28,
      color: tpl.color,
      icon: tpl.icon,
      affectedNationIds,
      affectedNationNames,
      coalitionNationIds: [],
      coalitionNationNames: [],
      subjugatedNationIds: [],
      subjugatedNationNames: [],
      dominationStartedYear: null,
      dominationDurationYears: 52 + Math.floor(this.rng() * 40),
      dominationPulseCount: 0,
      originDestroyed: false,
      foundedNationId: null,
      foundedNationName: null,
      reluctantNationId: null,
      reluctantNationName: null,
      leaderPersonId: null,
      leaderPersonName: null,
      previousRelations: [],
      keywords: [...tpl.keywords, threatName, tpl.shortLabel, epi.locationName],
      coalitionView: tpl.makeCoalitionView(threatName, Math.min(6, alive.length)),
      rivalOrThreatView: tpl.makeRivalOrThreatView(threatName, null),
      midpointTriggered: false,
      coalitionFormedYear: null,
      scarredCells: 0,
      abandonedCells: 0,
      populationLost: 0,
      fallenNationNames: [],
      lastScarRadiusCells: 0,
    };

    this.activeCrisis = crisis;

    this.addEvent({
      year: curYear,
      category: 'global_crisis',
      title: tpl.makeOutbreakTitle(threatName, epi.locationName),
      description: tpl.makeOutbreakDesc(threatName, epi.locationName, epi.originNation?.name ?? null),
      nationIds: affectedNationIds,
      nationNames: affectedNationNames,
      x: epi.wx,
      y: epi.wy,
      importance: 3,
      highlighted: true,
      highlightReason: '世界的脅威の発生',
      tags: [...crisis.keywords, '発生'],
      dualNote: {
        leftLabel: epi.originNation ? `${epi.originNation.name}の緊急報告` : '辺境観測所の急報',
        leftText: `「${epi.locationName}で異常事態が発生！ 周辺住民の避難と局地封鎖を急ぐが、被害圏がじわじわ広がっている……」`,
        rightLabel: '周辺諸国の反応',
        rightText: `「まだ局地的な異変に過ぎぬはずだ。だが万が一、国境を越えて広がれば大陸全体が危うい。」`,
      },
    });

    this.spawnEffect(epi.wx, epi.wy, tpl.color, `${tpl.icon} 異変発生！`, 'crisis', 95);
    this.onCrisisStart?.(crisis);
    return true;
  }

  /**
   * Applies real territorial, demographic, and terrain-scarring damage within the threat's current spread radius.
   */
  private applyCrisisTerritorialImpact(crisis: ActiveGlobalCrisis, curYear: number, intensity: number): void {
    const { gridW, gridH, cellSize, biomes, owner } = this.map;
    const tpl = pickCrisisTemplate(this.rng, crisis.kind);
    const radiusCells = Math.max(3, Math.floor(crisis.spreadRadius / cellSize));
    const coreScarCells = Math.max(2, Math.floor(radiusCells * 0.62));
    const abandonCells = Math.max(2, Math.floor(radiusCells * 0.42));

    const touchedIndices = new Set<number>();
    let terrainChanged = false;
    let ownerChanged = false;

    // 1. Scan cells inside spread radius to detect affected nations, scar terrain, and cause border retreat
    const minGx = Math.max(1, crisis.epicenterGx - radiusCells);
    const maxGx = Math.min(gridW - 2, crisis.epicenterGx + radiusCells);
    const minGy = Math.max(1, crisis.epicenterGy - radiusCells);
    const maxGy = Math.min(gridH - 2, crisis.epicenterGy + radiusCells);

    for (let gy = minGy; gy <= maxGy; gy++) {
      const dy = gy - crisis.epicenterGy;
      const row = gy * gridW;
      for (let gx = minGx; gx <= maxGx; gx++) {
        const dx = gx - crisis.epicenterGx;
        const dist = Math.hypot(dx, dy);
        if (dist > radiusCells) continue;

        const idx = row + gx;
        const o = owner[idx];
        if (o >= 0 && o < this.nations.length && this.nations[o].alive) {
          touchedIndices.add(o);
        }

        const b = biomes[idx];
        if (!isLandBiome(b)) continue;

        // Gradually scar fertile / plains / forest tiles inside the core zone
        if (
          dist <= coreScarCells &&
          (b === 'fertile_basin' || b === 'plains' || b === 'forest' || b === 'coast') &&
          this.rng() < 0.14 * intensity
        ) {
          biomes[idx] = crisis.kind === 'pandemic' && this.rng() < 0.35 ? 'desert' : 'wasteland';
          crisis.scarredCells++;
          terrainChanged = true;
        }

        // Unchecked threat causes border retreat (cells near epicenter abandoned to wasteland/no-man's-land)
        if (
          dist <= abandonCells &&
          o >= 0 &&
          o < this.nations.length &&
          this.nations[o].alive &&
          this.nations[o].territoryCount > 14 &&
          this.rng() < 0.08 * intensity
        ) {
          owner[idx] = -1;
          this.nations[o].territoryCount = Math.max(0, this.nations[o].territoryCount - 1);
          crisis.abandonedCells++;
          ownerChanged = true;
        }
      }
    }

    // Also detect nations whose centroid is close to the spreading edge
    for (let i = 0; i < this.nations.length; i++) {
      const n = this.nations[i];
      if (!n.alive) continue;
      if (Math.hypot(n.centroidX - crisis.epicenterX, n.centroidY - crisis.epicenterY) <= crisis.spreadRadius + 55) {
        touchedIndices.add(i);
      }
    }

    // 2. Register newly engulfed neighboring nations and emit spread chronicle events
    let newlyEngulfedEmitted = 0;
    for (const nIdx of touchedIndices) {
      const n = this.nations[nIdx];
      if (!n.alive) continue;
      if (!crisis.affectedNationIds.includes(n.id)) {
        crisis.affectedNationIds.push(n.id);
        crisis.affectedNationNames.push(n.name);
        if (crisis.stage === 'outbreak') {
          crisis.stage = 'spreading';
        }
        if (crisis.stage === 'spreading' && crisis.affectedNationIds.length <= 4 && newlyEngulfedEmitted < 1) {
          newlyEngulfedEmitted++;
          this.addEvent({
            year: curYear,
            category: 'global_crisis',
            title: tpl.makeSpreadTitle(crisis.threatName, n.name),
            description: tpl.makeSpreadDesc(
              crisis.threatName,
              n.name,
              crisis.affectedNationNames,
              crisis.scarredCells
            ),
            nationIds: [...crisis.affectedNationIds],
            nationNames: [...crisis.affectedNationNames],
            x: n.centroidX,
            y: n.centroidY,
            importance: 2,
            tags: [...crisis.keywords, '拡大', '隣国波及'],
          });
          this.spawnEffect(n.centroidX, n.centroidY, crisis.color, `${crisis.icon} 脅威波及！`, 'crisis', 76);
        }
      }
    }

    // 3. Inflict real population, stability, and military damage on affected nations & cities inside the radius
    for (const c of this.cities) {
      const d = Math.hypot(c.x - crisis.epicenterX, c.y - crisis.epicenterY);
      if (d <= crisis.spreadRadius + 25) {
        const lossRate = (0.04 + this.rng() * 0.06) * intensity;
        const lost = Math.floor(c.population * lossRate);
        if (lost > 0 && c.population > 180) {
          c.population = Math.max(150, c.population - lost);
          crisis.populationLost += lost;
        }
      }
    }

    const aliveCount = this.nations.filter((n) => n.alive).length;
    for (const nId of crisis.affectedNationIds) {
      const n = this.nations.find((x) => x.id === nId);
      if (!n || !n.alive) continue;
      const inCoalition = crisis.coalitionNationIds.includes(n.id);
      if (!inCoalition) n.eraStatus = '戦乱';
      n.stability = Math.max(12, n.stability - (1.8 + this.rng() * 2.2) * intensity);
      n.militaryPower = Math.max(8, n.militaryPower - (0.8 + this.rng() * 1.6) * intensity);
      const popLoss = Math.floor(n.population * (0.025 + this.rng() * 0.03) * intensity);
      if (popLoss > 0 && n.population > 400) {
        n.population = Math.max(350, n.population - popLoss);
        crisis.populationLost += popLoss;
      }

      // If a small nation is completely overwhelmed by the threat, it can collapse!
      if (n.territoryCount < 18 && aliveCount > 3 && this.rng() < 0.45) {
        crisis.fallenNationNames.push(n.name);
        this.collapseNation(n, curYear, null);
      }
    }

    // 4. Visually repaint newly scarred terrain onto the parchment atlas canvas
    if (terrainChanged && coreScarCells >= crisis.lastScarRadiusCells + 2) {
      crisis.lastScarRadiusCells = coreScarCells;
      repaintTerrainRegion(
        this.map,
        crisis.epicenterGx,
        crisis.epicenterGy,
        Math.min(18, coreScarCells),
        tpl.scarVisual,
        this.map.seed ^ (curYear * 31)
      );
    }

    if (ownerChanged) {
      this.territoryDirty = true;
      this.recomputeCentroids();
      this.recomputeLandCoverage();
    }
  }

  /**
   * Forms the global international coalition and elevates a Hero once the spreading threat reaches critical scale.
   */
  private formCrisisCoalition(crisis: ActiveGlobalCrisis, curYear: number): void {
    const alive = this.nations.filter((n) => n.alive);
    if (alive.length < 2) return;
    const tpl = pickCrisisTemplate(this.rng, crisis.kind);

    // Prioritize directly affected nations first, then the strongest remaining powers
    const affectedAlive = alive.filter((n) => crisis.affectedNationIds.includes(n.id));
    const others = alive
      .filter((n) => !crisis.affectedNationIds.includes(n.id))
      .sort((a, b) => b.territoryCount - a.territoryCount);
    const coalition = [...affectedAlive, ...others].slice(0, Math.min(6, alive.length));
    const reluctant = coalition.length >= 3 ? coalition[coalition.length - 1] : null;

    // Suspend wars & rivalries among coalition members to form a grand alliance
    const previousRelations: ActiveGlobalCrisis['previousRelations'] = [];
    for (let i = 0; i < coalition.length; i++) {
      coalition[i].eraStatus = '共闘';
      for (let j = i + 1; j < coalition.length; j++) {
        const a = coalition[i];
        const b = coalition[j];
        const prev = a.relations[b.id] ?? 'neutral';
        previousRelations.push({ aId: a.id, bId: b.id, prev });
        a.relations[b.id] = 'ally';
        b.relations[a.id] = 'ally';
      }
    }

    // Appoint or spawn a legendary Hero to lead the counteroffensive against the threat
    let leader = this.people.find((p) => p.alive && coalition.some((n) => n.id === p.nationId)) ?? null;
    if (!leader) {
      const leadNation = coalition[0];
      const leadRival = coalition[1] ?? null;
      leader = this.spawnNotablePerson(leadNation, leadRival, curYear, {
        roleOverride:
          crisis.kind === 'pandemic'
            ? '聖医・救済者'
            : crisis.kind === 'astral_cataclysm'
              ? '星界の賢者'
              : crisis.kind === 'alien_invasion'
                ? '防衛総司令'
                : '救世の英雄',
        turningPoint: `世界的脅威「${crisis.threatName}」への国際共闘`,
        quiet: true,
      });
    }

    const coalitionNames = coalition.map((n) => n.name);
    if (leader) {
      leader.targetX = crisis.epicenterX;
      leader.targetY = crisis.epicenterY;
      leader.fame = Math.min(100, leader.fame + 18);
      leader.turningPoint = `世界的脅威「${crisis.threatName}」との共闘`;
      const ch = tpl.makeHeroOutbreakChapter(
        leader.name,
        leader.nationName,
        crisis.threatName,
        coalitionNames,
        crisis.originLocationName
      );
      leader.bookChapters.push({
        year: curYear,
        chapterTitle: ch.title,
        prose: ch.prose,
        rivalFootnote: ch.rivalFootnote,
      });
      leader.episode = ch.prose;
    }

    crisis.stage = 'coalition';
    crisis.coalitionFormedYear = curYear;
    crisis.coalitionNationIds = coalition.map((n) => n.id);
    crisis.coalitionNationNames = coalitionNames;
    crisis.reluctantNationId = reluctant?.id ?? null;
    crisis.reluctantNationName = reluctant?.name ?? null;
    crisis.leaderPersonId = leader?.id ?? null;
    crisis.leaderPersonName = leader?.name ?? null;
    crisis.previousRelations = previousRelations;
    crisis.coalitionView = tpl.makeCoalitionView(crisis.threatName, coalition.length);
    crisis.rivalOrThreatView = tpl.makeRivalOrThreatView(crisis.threatName, reluctant?.name ?? null);
    crisis.progress = Math.max(crisis.progress, 12);

    this.addEvent({
      year: curYear,
      category: 'global_crisis',
      title: tpl.makeCoalitionTitle(crisis.threatName),
      description: tpl.makeCoalitionDesc(
        crisis.threatName,
        coalitionNames,
        leader?.name ?? null,
        reluctant?.name ?? null,
        crisis.affectedNationNames
      ),
      nationIds: crisis.coalitionNationIds,
      nationNames: coalitionNames,
      personId: leader?.id,
      personName: leader?.name,
      x: crisis.epicenterX,
      y: crisis.epicenterY,
      importance: 3,
      highlighted: true,
      highlightReason: '国際共闘連合の結成',
      tags: [...crisis.keywords, '国際共闘', '連合結成'],
      dualNote: {
        leftLabel: '国際共闘連合の視点',
        leftText: crisis.coalitionView,
        rightLabel: reluctant ? `${reluctant.name}（慎重派）の視点` : '脅威・外縁からの視点',
        rightText: crisis.rivalOrThreatView,
      },
    });

    for (const n of coalition) {
      this.spawnEffect(n.centroidX, n.centroidY, '#2f7c78', `⚑ 国際共闘参加`, 'coalition', 62);
    }
  }

  private updateActiveCrisis(curYear: number): void {
    const crisis = this.activeCrisis;
    if (!crisis) return;

    const alive = this.nations.filter((n) => n.alive);
    if (alive.length === 0) {
      this.activeCrisis = null;
      return;
    }

    const elapsed = curYear - crisis.startYear;

    if (crisis.stage === 'outbreak' || crisis.stage === 'spreading') {
      // Gradual organic expansion from the random epicenter
      const growth = (24 + this.rng() * 14) * (0.85 + crisis.severity * 0.3);
      crisis.spreadRadius = Math.min(crisis.maxRadius, crisis.spreadRadius + growth);
      crisis.threatLevel = Math.min(100, Math.round((crisis.spreadRadius / crisis.maxRadius) * 96));

      this.applyCrisisTerritorialImpact(crisis, curYear, 1.0);

      if (crisis.stage === 'outbreak' && (crisis.spreadRadius >= 92 || crisis.affectedNationIds.length >= 2 || elapsed >= 8)) {
        crisis.stage = 'spreading';
      }

      // Periodic threat expansion pulse
      if (curYear % 8 === 0) {
        this.spawnEffect(crisis.epicenterX, crisis.epicenterY, crisis.color, '', 'crisis', Math.min(130, crisis.spreadRadius * 0.65));
      }

      // Branch once threat reaches critical scale
      const reachedCriticalScale =
        crisis.stage === 'spreading' &&
        (crisis.threatLevel >= 48 ||
          crisis.spreadRadius >= crisis.maxRadius * 0.52 ||
          crisis.affectedNationIds.length >= 3 ||
          elapsed >= 16);

      if (reachedCriticalScale) {
        if (crisis.plannedOutcome === 'found_nation') {
          this.resolveCrisisFoundNation(curYear);
          return;
        }
        if (crisis.plannedOutcome === 'temporary_domination') {
          this.startCrisisDomination(crisis, curYear);
          return;
        }
        if (crisis.plannedOutcome === 'destroy_origin' && !crisis.originDestroyed) {
          const destroyed = this.annihilateOriginNation(crisis, curYear, false);
          if (destroyed) {
            // After annihilating the origin nation, either surviving nations form a desperate coalition (50%)
            // or the calamity burns out in devastation after a short rampage (50%)
            const remainingAlive = this.nations.filter((n) => n.alive);
            if (remainingAlive.length >= 2 && this.rng() < 0.5) {
              this.formCrisisCoalition(crisis, curYear);
            } else {
              this.resolveCrisisDevastation(curYear);
            }
            return;
          }
        }
        this.formCrisisCoalition(crisis, curYear);
      }
      return;
    }

    // Temporary Domination / Subjugation stage
    if (crisis.stage === 'domination') {
      this.updateCrisisDomination(crisis, curYear);
      return;
    }

    // Coalition or Climax stage
    const coalition = alive.filter((n) => crisis.coalitionNationIds.includes(n.id));
    if (coalition.length === 0) {
      this.activeCrisis = null;
      return;
    }

    // Coalition nations pool their relevant capabilities to push back the threat
    let avgStrength = 0;
    for (const n of coalition) {
      n.eraStatus = '共闘';
      const relevant =
        crisis.kind === 'pandemic'
          ? n.techLevel * 0.5 + n.cultureLevel * 0.35 + n.magicLevel * 0.25
          : crisis.kind === 'demon_lord' || crisis.kind === 'ancient_leviathan'
            ? n.militaryPower * 0.5 + n.magicLevel * 0.4 + n.techLevel * 0.2
            : n.techLevel * 0.5 + n.militaryPower * 0.4 + n.magicLevel * 0.2;
      avgStrength += relevant;
    }
    avgStrength /= coalition.length;

    let heroBonus = 1.0;
    if (crisis.leaderPersonId) {
      const leader = this.people.find((p) => p.id === crisis.leaderPersonId && p.alive);
      if (leader) {
        leader.targetX = crisis.epicenterX + (this.rng() - 0.5) * 26;
        leader.targetY = crisis.epicenterY + (this.rng() - 0.5) * 26;
        const distToEpi = Math.hypot(leader.x - crisis.epicenterX, leader.y - crisis.epicenterY);
        if (distToEpi < 140) heroBonus = 1.22;
      }
    }

    if (crisis.stage === 'coalition') {
      // Threat still creeps slowly until coalition breaks through at climax
      crisis.spreadRadius = Math.min(crisis.maxRadius, crisis.spreadRadius + 8 + this.rng() * 8);
      crisis.threatLevel = Math.min(100, Math.round((crisis.spreadRadius / crisis.maxRadius) * 96));
      this.applyCrisisTerritorialImpact(crisis, curYear, 0.52);
    } else {
      // Climax: threat zone visibly shrinks as coalition + hero push it back!
      crisis.spreadRadius = Math.max(26, crisis.spreadRadius * 0.78 - 10);
      crisis.threatLevel = Math.max(8, Math.round((crisis.spreadRadius / crisis.maxRadius) * 96));
      this.applyCrisisTerritorialImpact(crisis, curYear, 0.2);
    }

    const baseGain = (100 / Math.max(7, crisis.durationYears / 5)) * (0.85 + Math.min(0.45, avgStrength / 420)) * heroBonus;
    crisis.progress = Math.min(100, crisis.progress + baseGain * (0.82 + this.rng() * 0.4));

    if (curYear % 8 === 0) {
      this.spawnEffect(crisis.epicenterX, crisis.epicenterY, crisis.color, '', 'crisis', Math.min(120, crisis.spreadRadius * 0.6));
    }

    // Turning point -> Climax
    if (!crisis.midpointTriggered && crisis.progress >= 55) {
      crisis.midpointTriggered = true;
      crisis.stage = 'climax';
      const tpl = pickCrisisTemplate(this.rng, crisis.kind);
      this.addEvent({
        year: curYear,
        category: 'global_crisis',
        title: tpl.makeMidpointTitle(crisis.threatName),
        description: tpl.makeMidpointDesc(crisis.threatName, crisis.coalitionNationNames, crisis.leaderPersonName),
        nationIds: crisis.coalitionNationIds,
        nationNames: crisis.coalitionNationNames,
        personId: crisis.leaderPersonId ?? undefined,
        personName: crisis.leaderPersonName ?? undefined,
        x: crisis.epicenterX,
        y: crisis.epicenterY,
        importance: 3,
        highlighted: true,
        highlightReason: '世界的脅威への反撃開始',
        tags: [...crisis.keywords, '反撃', '決戦'],
      });
      this.spawnEffect(crisis.epicenterX, crisis.epicenterY, '#2f7c78', `✦ 連合軍・英雄の反撃！`, 'coalition', 105);
    }

    // Resolution when progress hits 100% or duration completes
    if (crisis.progress >= 100 || elapsed >= crisis.durationYears + 24) {
      this.resolveActiveCrisis(curYear);
    }
  }

  /**
   * Outright annihilates the nation at the calamity's origin point, turning its territory
   * into scarred wasteland / unclaimed land and leaving a ruin/dungeon at its former capital.
   */
  private annihilateOriginNation(
    crisis: ActiveGlobalCrisis,
    curYear: number,
    silentCollapse: boolean
  ): boolean {
    if (!crisis.originNationId) return false;
    const alive = this.nations.filter((n) => n.alive);
    if (alive.length <= 1) return false;
    const origin = alive.find((n) => n.id === crisis.originNationId);
    if (!origin) return false;

    const tpl = pickCrisisTemplate(this.rng, crisis.kind);
    const evData = buildOriginDestroyedEvent(
      crisis.kind,
      crisis.threatName,
      origin.name,
      crisis.originLocationName,
      Math.max(12, crisis.scarredCells + Math.floor(origin.territoryCount * 0.45))
    );

    const originGx = Math.max(1, Math.min(this.map.gridW - 2, Math.floor(origin.centroidX / this.map.cellSize)));
    const originGy = Math.max(1, Math.min(this.map.gridH - 2, Math.floor(origin.centroidY / this.map.cellSize)));
    crisis.populationLost += Math.floor(origin.population * 0.6);
    crisis.scarredCells += Math.floor(origin.territoryCount * 0.45);
    crisis.originDestroyed = true;
    if (!crisis.fallenNationNames.includes(origin.name)) {
      crisis.fallenNationNames.push(origin.name);
    }

    this.collapseNation(origin, curYear, null, {
      leaveUnclaimed: true,
      scarWasteland: true,
      skipEvent: silentCollapse,
      category: 'global_crisis',
      customTitle: evData.title,
      customDescription: evData.description,
      highlighted: true,
      highlightReason: '大災厄による国家滅亡',
      tags: [...crisis.keywords, ...evData.tags],
      dualNote: evData.dualNote,
      ruinSiteKind: crisis.kind === 'demon_lord' || crisis.kind === 'subterranean_invasion' ? 'dungeon' : 'ruin',
    });

    repaintTerrainRegion(
      this.map,
      originGx,
      originGy,
      10,
      tpl.scarVisual,
      this.map.seed ^ (curYear * 53)
    );
    this.recomputeCentroids();
    this.recomputeLandCoverage();
    this.spawnEffect(origin.centroidX, origin.centroidY, crisis.color, `${crisis.icon} ${origin.name}滅亡！`, 'crisis', 110);
    return true;
  }

  /**
   * Ends a calamity in devastation (without a clean coalition victory), leaving scarred land and a grim monument.
   */
  private resolveCrisisDevastation(curYear: number): void {
    const crisis = this.activeCrisis;
    if (!crisis) return;

    const tpl = pickCrisisTemplate(this.rng, crisis.kind);
    repaintTerrainRegion(
      this.map,
      crisis.epicenterGx,
      crisis.epicenterGy,
      Math.max(6, Math.min(16, crisis.lastScarRadiusCells || 8)),
      tpl.scarVisual,
      this.map.seed ^ (curYear * 89)
    );

    const monumentName = `${crisis.threatName}・${tpl.monumentSuffix}`;
    const siteKind: RuinSiteKind =
      crisis.kind === 'demon_lord' || crisis.kind === 'subterranean_invasion' ? 'dungeon' : 'ruin';
    this.ruins.push({
      id: this.uid('monument'),
      siteKind,
      name: monumentName,
      formerNationId: crisis.originNationId ?? 'crisis',
      formerNationName: crisis.originNationName ?? crisis.originLocationName,
      formerGenre: 'fantasy',
      formerReligion: `「${crisis.threatName}」災厄の爪痕`,
      formerArtStyle: '廃墟鎮魂様式',
      formerMusicStyle: '廃墟の鎮魂歌',
      foundedYear: crisis.startYear,
      fallenYear: curYear,
      gx: crisis.epicenterGx,
      gy: crisis.epicenterGy,
      x: crisis.epicenterX,
      y: crisis.epicenterY,
      excavated: false,
      excavatedYear: null,
      excavatedByNationId: null,
      excavatedByNationName: null,
      relicTitle: null,
      bonusSummary: null,
      excavationProgress: 0,
      color: crisis.color,
      sealedThreat: {
        kind: crisis.kind,
        threatName: crisis.threatName,
        sealedYear: curYear,
        originSummary: `かつて大陸を荒廃させた「${crisis.threatName}」の爪痕と残滓が封じられた跡地`,
        canReigniteGlobalCrisis: true,
      },
    });

    const aftermathParts: string[] = [];
    if (crisis.scarredCells > 0) aftermathParts.push(`${crisis.scarredCells}区画の荒野`);
    if (crisis.populationLost >= 100) aftermathParts.push(`約${Math.round(crisis.populationLost).toLocaleString()}の犠牲`);
    if (crisis.fallenNationNames.length > 0) aftermathParts.push(`${crisis.fallenNationNames.join('・')}の滅亡`);
    const aftermathSummary =
      aftermathParts.length > 0
        ? `大陸には${aftermathParts.join('・')}と「${monumentName}」という消えぬ爪痕が残された。`
        : `発生地には「${monumentName}」が消えぬ爪痕として残された。`;

    const evData = buildDevastationEndEvent(
      crisis.kind,
      crisis.threatName,
      crisis.originDestroyed ? crisis.originNationName : null,
      aftermathSummary
    );

    const affectedAlive = this.nations.filter((n) => n.alive && crisis.affectedNationIds.includes(n.id));
    for (const n of affectedAlive) {
      n.eraStatus = '衰退';
      n.stability = Math.max(22, n.stability - 8);
    }

    this.addEvent({
      year: curYear,
      category: 'global_crisis',
      title: evData.title,
      description: evData.description,
      nationIds: affectedAlive.map((n) => n.id),
      nationNames: affectedAlive.map((n) => n.name),
      x: crisis.epicenterX,
      y: crisis.epicenterY,
      importance: 3,
      highlighted: true,
      highlightReason: '大災厄の爪痕と沈静化',
      tags: [...crisis.keywords, ...evData.tags],
      dualNote: evData.dualNote,
    });

    this.spawnEffect(crisis.epicenterX, crisis.epicenterY, crisis.color, `${crisis.icon} 災厄沈静・焦土`, 'crisis', 105);
    this.crisesResolvedCount++;
    this.nextCrisisEarliestYear = curYear + 460 + Math.floor(this.rng() * 440);
    this.activeCrisis = null;
    this.onCrisisResolved?.(crisis);
  }

  /**
   * Establishes a brand-new, permanent Nation on the map founded by the calamity
   * (e.g., Demon Empire, Alien Dominion, Subterranean Empire, Astral Realm).
   */
  private createCalamityNation(crisis: ActiveGlobalCrisis, curYear: number): Nation {
    const profile = CALAMITY_OUTCOME_PROFILES[crisis.kind];
    const spec = profile.nationSpec;
    const nationIdx = this.nations.length;
    const name = pickCalamityNationName(spec, this.usedNationNames, this.rng);
    registerUsedNameWords(extractKnownNameWordsFromText(name), this.usedNameWords);
    const id = this.uid('nat');
    const capitalId = this.uid('city');
    const unusedCaps = spec.capitalNames.filter((c) => !this.usedCityNames.has(c));
    const capitalName = unusedCaps.length > 0 ? pick(unusedCaps, this.rng) : `${pick(spec.capitalNames, this.rng)}・新都`;
    this.usedCityNames.add(capitalName);
    registerUsedNameWords(extractKnownNameWordsFromText(capitalName), this.usedNameWords);

    const gx = Math.max(2, Math.min(this.map.gridW - 3, crisis.epicenterGx));
    const gy = Math.max(2, Math.min(this.map.gridH - 3, crisis.epicenterGy));
    const wx = gx * this.map.cellSize + this.map.cellSize * 0.5;
    const wy = gy * this.map.cellSize + this.map.cellSize * 0.5;
    const hasRiver =
      this.map.riverFlow[gy * this.map.gridW + gx] > 0.1 ||
      this.map.biomes[gy * this.map.gridW + gx] === 'fertile_basin';

    // Scale initial power to current world average so calamity-founded nations are genuinely formidable
    const alive = this.nations.filter((n) => n.alive);
    const avgTech = alive.length > 0 ? alive.reduce((s, n) => s + n.techLevel, 0) / alive.length : 45;
    const avgMagic = alive.length > 0 ? alive.reduce((s, n) => s + n.magicLevel, 0) / alive.length : 45;
    const avgCulture = alive.length > 0 ? alive.reduce((s, n) => s + n.cultureLevel, 0) / alive.length : 45;
    const avgMil = alive.length > 0 ? alive.reduce((s, n) => s + n.militaryPower, 0) / alive.length : 50;
    const avgEcon = alive.length > 0 ? alive.reduce((s, n) => s + n.economyLevel, 0) / alive.length : 45;
    const avgPol = alive.length > 0 ? alive.reduce((s, n) => s + n.politicsLevel, 0) / alive.length : 45;
    const avgPop = alive.length > 0 ? alive.reduce((s, n) => s + n.population, 0) / alive.length : 8000;

    const capPop = Math.max(3500, Math.round(avgPop * 0.45));
    const capital: City = {
      id: capitalId,
      name: capitalName,
      nationId: id,
      gx,
      gy,
      x: wx,
      y: wy,
      population: capPop,
      isCapital: true,
      foundedYear: curYear,
      tier: 2,
      hasRiver,
    };
    this.cities.push(capital);

    const nation: Nation = {
      id,
      name,
      archetypeId: spec.archetypeId,
      archetypeLabel: spec.archetypeLabel,
      genre: spec.genre,
      iconKind: spec.iconKind,
      color: spec.palette.color,
      fillRgba: spec.palette.fillRgba,
      borderColor: spec.palette.borderColor,
      capitalId,
      cityIds: [capitalId],
      territoryCount: 0,
      centroidX: wx,
      centroidY: wy,
      population: capPop,
      techLevel: Math.min(999, Math.round(avgTech * (0.8 + spec.techBias * 0.3))),
      magicLevel: Math.min(999, Math.round(avgMagic * (0.8 + spec.magicBias * 0.3))),
      cultureLevel: Math.min(999, Math.round(avgCulture * (0.75 + spec.cultureBias * 0.25))),
      militaryPower: Math.min(999, Math.round(avgMil * (0.95 + spec.militaryBias * 0.25))),
      economyLevel: Math.min(999, Math.round(avgEcon * (0.8 + spec.techBias * 0.2))),
      politicsLevel: Math.min(999, Math.round(avgPol * (0.8 + spec.cultureBias * 0.2))),
      stability: 74 + Math.floor(this.rng() * 16),
      eraStatus: '興隆',
      alive: true,
      foundedYear: curYear,
      fallenYear: null,
      religion: spec.religion,
      artStyle: spec.artStyle,
      musicStyle: spec.musicStyle,
      culturalInfluences: [],
      history: [],
      motto: pick(spec.mottoList, this.rng),
      relations: {},
      warsWon: 0,
      goldenAges: 0,
      originCrisisKind: crisis.kind,
      originCrisisName: crisis.threatName,
    };

    for (const other of this.nations) {
      const wasAffected =
        crisis.affectedNationIds.includes(other.id) || crisis.subjugatedNationIds.includes(other.id);
      const rel: DiplomacyState = wasAffected ? (this.rng() < 0.55 ? 'rival' : 'war') : 'neutral';
      nation.relations[other.id] = rel;
      other.relations[nation.id] = rel;
    }

    this.nations.push(nation);

    // Seize a solid core territory around the epicenter (claiming unowned land and carving from nearby nations)
    const claimRadius = 5;
    for (let dy = -claimRadius; dy <= claimRadius; dy++) {
      for (let dx = -claimRadius; dx <= claimRadius; dx++) {
        if (dx * dx + dy * dy > claimRadius * claimRadius + 2) continue;
        const nx = gx + dx;
        const ny = gy + dy;
        if (nx < 1 || nx >= this.map.gridW - 1 || ny < 1 || ny >= this.map.gridH - 1) continue;
        const cIdx = ny * this.map.gridW + nx;
        const b = this.map.biomes[cIdx];
        if (!isLandBiome(b)) continue;

        const prevOwner = this.map.owner[cIdx];
        if (prevOwner >= 0 && prevOwner < this.nations.length && prevOwner !== nationIdx) {
          const prevNat = this.nations[prevOwner];
          if (prevNat.alive) {
            prevNat.territoryCount = Math.max(0, prevNat.territoryCount - 1);
          }
        }
        this.map.owner[cIdx] = nationIdx;
        nation.territoryCount++;
      }
    }

    nation.history.push({
      year: curYear,
      power: this.computeNationPower(nation),
      population: nation.population,
      techLevel: Math.round(nation.techLevel),
      magicLevel: Math.round(nation.magicLevel),
      cultureLevel: Math.round(nation.cultureLevel),
      militaryPower: Math.round(nation.militaryPower),
      economyLevel: Math.round(nation.economyLevel),
      politicsLevel: Math.round(nation.politicsLevel),
    });

    this.territoryDirty = true;
    this.recomputeCentroids();
    this.recomputeLandCoverage();

    // Collapse any displaced nation whose territory dropped to 0
    for (const other of this.nations) {
      if (other.alive && other.id !== nation.id && other.territoryCount <= 0) {
        this.collapseNation(other, curYear, nation);
      }
    }

    return nation;
  }

  /**
   * Resolves a calamity by establishing a permanent new nation at the epicenter
   * (optionally annihilating the origin nation first).
   */
  private resolveCrisisFoundNation(curYear: number): void {
    const crisis = this.activeCrisis;
    if (!crisis) return;

    const alive = this.nations.filter((n) => n.alive);
    let destroyedOriginName: string | null = null;
    if (crisis.originNationId && alive.length >= 3 && this.rng() < 0.55) {
      const origin = alive.find((n) => n.id === crisis.originNationId);
      if (origin && this.annihilateOriginNation(crisis, curYear, true)) {
        destroyedOriginName = origin.name;
      }
    }

    const newNation = this.createCalamityNation(crisis, curYear);
    const capital = this.cities.find((c) => c.id === newNation.capitalId);
    crisis.foundedNationId = newNation.id;
    crisis.foundedNationName = newNation.name;

    const evData = buildFoundNationEvent(
      crisis.kind,
      crisis.threatName,
      newNation.name,
      capital?.name ?? '新都',
      newNation.archetypeLabel,
      destroyedOriginName,
      crisis.affectedNationNames.filter((name) => name !== destroyedOriginName)
    );

    const affectedAliveIds = this.nations
      .filter((n) => n.alive && crisis.affectedNationIds.includes(n.id))
      .map((n) => n.id);
    const affectedAliveNames = this.nations
      .filter((n) => n.alive && crisis.affectedNationIds.includes(n.id))
      .map((n) => n.name);

    this.crisesResolvedCount++;
    this.nextCrisisEarliestYear = curYear + 460 + Math.floor(this.rng() * 440);
    this.activeCrisis = null;

    this.addEvent({
      year: curYear,
      category: 'global_crisis',
      title: evData.title,
      description: evData.description,
      nationIds: [newNation.id, ...affectedAliveIds],
      nationNames: [newNation.name, ...affectedAliveNames],
      x: newNation.centroidX,
      y: newNation.centroidY,
      importance: 3,
      highlighted: true,
      highlightReason: '大災厄による新国家樹立',
      tags: [...crisis.keywords, ...evData.tags],
      dualNote: evData.dualNote,
    });

    this.spawnEffect(newNation.centroidX, newNation.centroidY, newNation.color, `${crisis.icon} ${newNation.name}建国！`, 'crisis', 120);
    this.onCrisisResolved?.(crisis);
  }

  /**
   * Transitions an active calamity into a Temporary Domination / Subjugation period
   * where affected nations are coerced into tribute, puppet rule, or forced conversion.
   */
  private startCrisisDomination(crisis: ActiveGlobalCrisis, curYear: number): void {
    const alive = this.nations.filter((n) => n.alive);
    if (alive.length === 0) return;

    const profile = CALAMITY_OUTCOME_PROFILES[crisis.kind];
    const coercionKind = pick(profile.preferredCoercions, this.rng);

    const affectedAlive = alive.filter((n) => crisis.affectedNationIds.includes(n.id));
    const sortedByDist = [...alive].sort(
      (a, b) =>
        Math.hypot(a.centroidX - crisis.epicenterX, a.centroidY - crisis.epicenterY) -
        Math.hypot(b.centroidX - crisis.epicenterX, b.centroidY - crisis.epicenterY)
    );
    const pool = affectedAlive.length > 0 ? affectedAlive : sortedByDist;
    const maxVassals = Math.min(3, Math.max(1, alive.length - 1));
    const subjugated = pool.slice(0, maxVassals);

    crisis.stage = 'domination';
    crisis.coercionKind = coercionKind;
    crisis.dominationStartedYear = curYear;
    crisis.subjugatedNationIds = subjugated.map((n) => n.id);
    crisis.subjugatedNationNames = subjugated.map((n) => n.name);
    crisis.progress = 8;

    const previousRelations: ActiveGlobalCrisis['previousRelations'] = [];
    for (let i = 0; i < subjugated.length; i++) {
      const n = subjugated[i];
      n.eraStatus = '支配下';
      n.stability = Math.max(18, n.stability - 8);
      n.subjugatedBy = {
        threatName: crisis.threatName,
        kind: crisis.kind,
        coercionKind,
        startYear: curYear,
      };
      // Suppress wars among subjugated vassals under overlord's order
      for (let j = i + 1; j < subjugated.length; j++) {
        const b = subjugated[j];
        const prev = n.relations[b.id] ?? 'neutral';
        if (prev === 'war') {
          previousRelations.push({ aId: n.id, bId: b.id, prev });
          n.relations[b.id] = 'neutral';
          b.relations[n.id] = 'neutral';
        }
      }
      this.spawnEffect(n.centroidX, n.centroidY, crisis.color, `⛓ ${CRISIS_COERCION_LABELS[coercionKind]}`, 'crisis', 76);
    }
    crisis.previousRelations = previousRelations;

    const evData = buildDominationStartEvent(
      crisis.kind,
      crisis.threatName,
      crisis.subjugatedNationNames,
      coercionKind
    );

    this.addEvent({
      year: curYear,
      category: 'global_crisis',
      title: evData.title,
      description: evData.description,
      nationIds: crisis.subjugatedNationIds,
      nationNames: crisis.subjugatedNationNames,
      x: crisis.epicenterX,
      y: crisis.epicenterY,
      importance: 3,
      highlighted: true,
      highlightReason: '大災厄による一時支配・強制',
      tags: [...crisis.keywords, ...evData.tags],
      dualNote: evData.dualNote,
    });
  }

  /**
   * Advances an active Temporary Domination period, applying ongoing tribute/puppet/conversion coercion
   * and eventually resolving via liberation uprising, withdrawal, or settling into a new nation.
   */
  private updateCrisisDomination(crisis: ActiveGlobalCrisis, curYear: number): void {
    const subjugated = this.nations.filter(
      (n) => n.alive && crisis.subjugatedNationIds.includes(n.id)
    );
    if (subjugated.length === 0) {
      this.endCrisisDomination(curYear, 'withdrawn');
      return;
    }

    const coercionKind = crisis.coercionKind ?? 'puppet_rule';
    const profile = CALAMITY_OUTCOME_PROFILES[crisis.kind];

    for (const n of subjugated) {
      n.eraStatus = '支配下';
      if (coercionKind === 'tribute') {
        n.population = Math.max(400, Math.floor(n.population * 0.985));
        n.militaryPower = Math.max(8, n.militaryPower - 0.5);
        n.stability = Math.max(18, n.stability - 0.6);
      } else if (coercionKind === 'puppet_rule') {
        n.stability = Math.max(16, n.stability - 0.8);
      } else {
        n.stability = Math.max(20, n.stability - 0.4);
      }
    }

    const baseGain = 100 / Math.max(8, crisis.dominationDurationYears / 4);
    crisis.progress = Math.min(100, crisis.progress + baseGain * (0.85 + this.rng() * 0.3));

    if (curYear % 8 === 0) {
      this.spawnEffect(crisis.epicenterX, crisis.epicenterY, crisis.color, '', 'crisis', Math.min(115, crisis.spreadRadius * 0.55));
    }

    // Periodic coercion pulse events during the domination era (at ~35% and ~70%)
    const pulseThreshold = crisis.dominationPulseCount === 0 ? 35 : crisis.dominationPulseCount === 1 ? 70 : 999;
    if (crisis.progress >= pulseThreshold) {
      crisis.dominationPulseCount++;
      const target = pick(subjugated, this.rng);
      let convertedTrait: string | null = null;
      if (coercionKind === 'conversion') {
        const domainRoll = this.rng();
        if (domainRoll < 0.45) {
          target.religion = profile.coercionDoctrine.religion;
          convertedTrait = profile.coercionDoctrine.religion;
          target.culturalInfluences.unshift({
            domain: 'religion',
            trait: convertedTrait,
            fromNationId: 'crisis',
            fromNationName: crisis.threatName,
            via: 'war',
            year: curYear,
            adopted: true,
          });
        } else if (domainRoll < 0.75) {
          target.artStyle = profile.coercionDoctrine.artStyle;
          convertedTrait = profile.coercionDoctrine.artStyle;
          target.culturalInfluences.unshift({
            domain: 'culture',
            trait: convertedTrait,
            fromNationId: 'crisis',
            fromNationName: crisis.threatName,
            via: 'war',
            year: curYear,
            adopted: true,
          });
        } else {
          target.musicStyle = profile.coercionDoctrine.musicStyle;
          convertedTrait = profile.coercionDoctrine.musicStyle;
          target.culturalInfluences.unshift({
            domain: 'music',
            trait: convertedTrait,
            fromNationId: 'crisis',
            fromNationName: crisis.threatName,
            via: 'war',
            year: curYear,
            adopted: true,
          });
        }
        if (target.culturalInfluences.length > 8) {
          target.culturalInfluences.length = 8;
        }
      }

      const pulseEv = buildDominationPulseEvent(crisis.threatName, target.name, coercionKind, convertedTrait);
      this.addEvent({
        year: curYear,
        category: 'global_crisis',
        title: pulseEv.title,
        description: pulseEv.description,
        nationIds: [target.id],
        nationNames: [target.name],
        x: target.centroidX,
        y: target.centroidY,
        importance: 2,
        tags: [...crisis.keywords, ...pulseEv.tags],
      });
      this.spawnEffect(target.centroidX, target.centroidY, crisis.color, `⛓ ${CRISIS_COERCION_LABELS[coercionKind]}`, 'crisis', 68);
    }

    if (crisis.progress >= 100) {
      this.endCrisisDomination(curYear);
    }
  }

  /**
   * Concludes a Temporary Domination period via liberation uprising, overlord withdrawal,
   * or transition into a permanent calamity-founded nation.
   */
  private endCrisisDomination(
    curYear: number,
    forcedMode?: 'overthrown' | 'withdrawn' | 'settled'
  ): void {
    const crisis = this.activeCrisis;
    if (!crisis) return;

    const subjugated = this.nations.filter(
      (n) => n.alive && crisis.subjugatedNationIds.includes(n.id)
    );
    const subNames = subjugated.length > 0 ? subjugated.map((n) => n.name) : crisis.subjugatedNationNames;

    let endMode: 'overthrown' | 'withdrawn' | 'settled' = forcedMode ?? 'overthrown';
    if (!forcedMode) {
      const r = this.rng();
      if (r < 0.45) endMode = 'overthrown';
      else if (r < 0.75) endMode = 'withdrawn';
      else endMode = 'settled';
    }

    // Release subjugated nations
    for (const n of subjugated) {
      n.subjugatedBy = null;
      n.eraStatus = endMode === 'overthrown' ? '興隆' : '安定期';
      n.stability = Math.min(90, n.stability + (endMode === 'overthrown' ? 16 : 8));
      if (endMode === 'overthrown') {
        n.militaryPower = Math.min(999, n.militaryPower + 10);
      }
    }

    let leader: NotablePerson | null = null;
    if (endMode === 'overthrown' && subjugated.length > 0) {
      leader =
        this.people.find((p) => p.alive && subjugated.some((n) => n.id === p.nationId)) ??
        this.spawnNotablePerson(subjugated[0], subjugated[1] ?? null, curYear, {
          roleOverride: '解放の英雄',
          turningPoint: `大災厄「${crisis.threatName}」の支配打倒`,
          quiet: true,
        });
      if (leader) {
        leader.fame = Math.min(100, leader.fame + 22);
        leader.turningPoint = `「${crisis.threatName}」の支配からの解放`;
      }
    }

    let newNation: Nation | null = null;
    if (endMode === 'settled') {
      newNation = this.createCalamityNation(crisis, curYear);
      crisis.foundedNationId = newNation.id;
      crisis.foundedNationName = newNation.name;
    } else {
      const tpl = pickCrisisTemplate(this.rng, crisis.kind);
      const monumentName = `${crisis.threatName}・${tpl.monumentSuffix}`;
      const siteKind: RuinSiteKind =
        crisis.kind === 'demon_lord' || crisis.kind === 'subterranean_invasion' ? 'dungeon' : 'ruin';
      this.ruins.push({
        id: this.uid('monument'),
        siteKind,
        name: monumentName,
        formerNationId: crisis.originNationId ?? 'crisis',
        formerNationName: crisis.originNationName ?? crisis.originLocationName,
        formerGenre: 'fantasy',
        formerReligion: `「${crisis.threatName}」支配の記憶`,
        formerArtStyle: '解放記念碑様式',
        formerMusicStyle: '解放の賛歌',
        foundedYear: crisis.startYear,
        fallenYear: curYear,
        gx: crisis.epicenterGx,
        gy: crisis.epicenterGy,
        x: crisis.epicenterX,
        y: crisis.epicenterY,
        excavated: false,
        excavatedYear: null,
        excavatedByNationId: null,
        excavatedByNationName: null,
        relicTitle: null,
        bonusSummary: null,
        excavationProgress: 0,
        color: crisis.color,
        sealedThreat: {
          kind: crisis.kind,
          threatName: crisis.threatName,
          sealedYear: curYear,
          originSummary: `かつて諸国を支配した「${crisis.threatName}」の残滓が封じられた跡地`,
          canReigniteGlobalCrisis: true,
        },
      });
    }

    const durationActual = Math.max(4, curYear - (crisis.dominationStartedYear ?? crisis.startYear));
    const aftermathSummary = ` 約${durationActual}年に及んだ強制支配の記憶は、諸国の法制度と文化に深い刻印を残した。`;
    const evData = buildDominationEndEvent(
      crisis.kind,
      crisis.threatName,
      endMode,
      subNames,
      leader?.name ?? null,
      newNation?.name ?? null,
      aftermathSummary
    );

    const eventNationIds = newNation
      ? [newNation.id, ...subjugated.map((n) => n.id)]
      : subjugated.map((n) => n.id);
    const eventNationNames = newNation
      ? [newNation.name, ...subjugated.map((n) => n.name)]
      : subNames;

    this.crisesResolvedCount++;
    this.nextCrisisEarliestYear = curYear + 460 + Math.floor(this.rng() * 440);
    this.activeCrisis = null;

    this.addEvent({
      year: curYear,
      category: 'global_crisis',
      title: evData.title,
      description: evData.description,
      nationIds: eventNationIds,
      nationNames: eventNationNames,
      personId: leader?.id,
      personName: leader?.name,
      x: newNation ? newNation.centroidX : crisis.epicenterX,
      y: newNation ? newNation.centroidY : crisis.epicenterY,
      importance: 3,
      highlighted: true,
      highlightReason: evData.highlightReason,
      tags: [...crisis.keywords, ...evData.tags],
      dualNote: evData.dualNote,
    });

    this.spawnEffect(
      newNation ? newNation.centroidX : crisis.epicenterX,
      newNation ? newNation.centroidY : crisis.epicenterY,
      endMode === 'overthrown' ? '#d4a64a' : crisis.color,
      endMode === 'overthrown' ? `✦ 支配打倒・解放！` : endMode === 'settled' ? `${crisis.icon} ${newNation?.name}定着` : `✦ 支配終焉`,
      endMode === 'overthrown' ? 'golden' : 'crisis',
      115
    );
    this.onCrisisResolved?.(crisis);
  }

  private resolveActiveCrisis(curYear: number): void {
    const crisis = this.activeCrisis;
    if (!crisis) return;

    const tpl = pickCrisisTemplate(this.rng, crisis.kind);
    const coalition = this.nations.filter((n) => n.alive && crisis.coalitionNationIds.includes(n.id));
    const participants =
      coalition.length > 0
        ? coalition
        : this.nations.filter((n) => n.alive && crisis.affectedNationIds.includes(n.id));
    const participantNames = participants.map((n) => n.name);

    // Final terrain scar imprint at epicenter so aftermath remains visible on the atlas
    repaintTerrainRegion(
      this.map,
      crisis.epicenterGx,
      crisis.epicenterGy,
      Math.max(4, Math.min(14, crisis.lastScarRadiusCells || 6)),
      tpl.scarVisual,
      this.map.seed ^ (curYear * 97)
    );

    // Leave a permanent Monument / Sealed Site on the map as lasting aftermath
    const monumentName = `${crisis.threatName}・${tpl.monumentSuffix}`;
    const siteKind = crisis.kind === 'demon_lord' || crisis.kind === 'subterranean_invasion' ? 'dungeon' : 'ruin';
    this.ruins.push({
      id: this.uid('monument'),
      siteKind,
      name: monumentName,
      formerNationId: crisis.originNationId ?? 'crisis',
      formerNationName: crisis.originNationName ?? crisis.originLocationName,
      formerGenre: 'fantasy',
      formerReligion: `「${crisis.threatName}」鎮魂の記憶`,
      formerArtStyle: '災厄記念碑様式',
      formerMusicStyle: '鎮魂の祈り',
      foundedYear: crisis.startYear,
      fallenYear: curYear,
      gx: crisis.epicenterGx,
      gy: crisis.epicenterGy,
      x: crisis.epicenterX,
      y: crisis.epicenterY,
      excavated: false,
      excavatedYear: null,
      excavatedByNationId: null,
      excavatedByNationName: null,
      relicTitle: null,
      bonusSummary: null,
      excavationProgress: 0,
      color: crisis.color,
      sealedThreat: {
        kind: crisis.kind,
        threatName: crisis.threatName,
        sealedYear: curYear,
        originSummary: `連合軍が命懸けで討伐・封印した「${crisis.threatName}」の封印跡`,
        canReigniteGlobalCrisis: true,
      },
    });
    if (this.ruins.length > 44) {
      const oldIdx = this.ruins.findIndex((r) => r.excavated);
      if (oldIdx !== -1) this.ruins.splice(oldIdx, 1);
    }

    // Coalition breakthroughs, while heavily affected nations still carry realistic postwar recovery scars
    for (const n of participants) {
      const wasHit = crisis.affectedNationIds.includes(n.id);
      n.eraStatus = wasHit && n.stability < 55 ? '衰退' : n.stability > 65 ? '興隆' : '安定期';
      n.stability = Math.min(92, n.stability + (wasHit ? 6 : 11));
      n.techLevel = Math.min(999, n.techLevel + 14);
      n.magicLevel = Math.min(999, n.magicLevel + 10);
      n.cultureLevel = Math.min(999, n.cultureLevel + 14);
      n.politicsLevel = Math.min(999, n.politicsLevel + 14);
      n.economyLevel = Math.min(999, n.economyLevel + 10);
    }

    // Restore relations: ~55% of former rivals/enemies forge lasting peace, ~45% revert to rivalry
    for (const entry of crisis.previousRelations) {
      const a = this.nations.find((n) => n.id === entry.aId);
      const b = this.nations.find((n) => n.id === entry.bId);
      if (!a || !b || !a.alive || !b.alive) continue;
      if (entry.prev === 'war' || entry.prev === 'rival') {
        const nextRel: DiplomacyState = this.rng() < 0.55 ? 'ally' : 'rival';
        a.relations[b.id] = nextRel;
        b.relations[a.id] = nextRel;
      }
    }

    // Build concrete aftermath summary
    const aftermathParts: string[] = [];
    if (crisis.scarredCells > 0) {
      aftermathParts.push(`${crisis.scarredCells}区画の土地が荒廃`);
    }
    if (crisis.populationLost >= 100) {
      aftermathParts.push(`約${Math.round(crisis.populationLost).toLocaleString()}の民が犠牲`);
    }
    if (crisis.fallenNationNames.length > 0) {
      aftermathParts.push(`${crisis.fallenNationNames.join('・')}が滅亡`);
    }
    const scarLine =
      aftermathParts.length > 0
        ? `この災厄は${aftermathParts.join('・')}という深い傷跡を大陸に残し、`
        : `この災厄は大陸に深い爪痕を残し、`;
    const aftermathSummary = `${scarLine}発生地（${crisis.originLocationName}）には「${monumentName}」が永遠の記憶として刻まれた。`;

    // Append triumphant chapter to coalition leader's chronicle book
    if (crisis.leaderPersonId) {
      const leader = this.people.find((p) => p.id === crisis.leaderPersonId);
      if (leader) {
        leader.fame = 100;
        leader.turningPoint = `世界的脅威「${crisis.threatName}」の救世主`;
        const ch = tpl.makeHeroResolutionChapter(
          leader.name,
          leader.nationName,
          crisis.threatName,
          participantNames,
          aftermathSummary
        );
        leader.bookChapters.push({
          year: curYear,
          chapterTitle: ch.title,
          prose: ch.prose,
          rivalFootnote: ch.rivalFootnote,
        });
        leader.episode = ch.prose;
      }
    }

    this.addEvent({
      year: curYear,
      category: 'global_crisis',
      title: tpl.makeResolutionTitle(crisis.threatName),
      description: tpl.makeResolutionDesc(
        crisis.threatName,
        participantNames,
        crisis.leaderPersonName,
        aftermathSummary
      ),
      nationIds: participants.map((n) => n.id),
      nationNames: participantNames,
      personId: crisis.leaderPersonId ?? undefined,
      personName: crisis.leaderPersonName ?? undefined,
      x: crisis.epicenterX,
      y: crisis.epicenterY,
      importance: 3,
      highlighted: true,
      highlightReason: '世界的脅威の克服と爪痕',
      tags: [...crisis.keywords, '克服', '勝利', '後遺症'],
      dualNote: {
        leftLabel: '共闘諸国の凱旋',
        leftText: `「${participantNames.length}か国の連帯が『${crisis.threatName}』を打ち破った。失われた命と焦土を胸に、新時代を築こう！」`,
        rightLabel: crisis.reluctantNationName ? `${crisis.reluctantNationName}の戦後展望` : '戦後の冷徹な見立て',
        rightText: crisis.reluctantNationName
          ? `${crisis.reluctantNationName}の外交官：「危機は去った。だが荒廃した国境と疲弊した国力の再建を巡り、早くも次の覇権争いが始まる。」`
          : `「共通の敵を失った連合がいつまで友情を保てるか――荒廃した大地の上で、歴史の審判はこれからだ。」`,
      },
    });

    this.spawnEffect(crisis.epicenterX, crisis.epicenterY, '#d4a64a', `✦ 脅威克服！`, 'golden', 115);
    this.crisesResolvedCount++;
    this.nextCrisisEarliestYear = curYear + 480 + Math.floor(this.rng() * 480);
    this.activeCrisis = null;
    this.onCrisisResolved?.(crisis);
  }

  /**
   * Triggers a dramatic Terrain-Altering Cataclysm (天変地異) that physically modifies elevation, biomes,
   * ownership, visually repaints map.terrainCanvas, significantly shifts affected nations' parameters,
   * and spawns a clickable SingularitySite (特異点) on the map.
   */
  public triggerTerrainCataclysm(
    preferredKind?: TerrainCataclysmKind,
    yearOverride?: number
  ): boolean {
    const curYear = yearOverride ?? Math.floor(this.year);
    const { gridW, gridH, cellSize, biomes, elevation, moisture, temperature, owner } = this.map;
    const aliveNations = this.nations.filter((n) => n.alive);

    // Choose kind (natural & weather disasters early; grand magic, mana storm, magnetic storm, nuke later)
    const isMythicDawn = curYear < this.mythicDawnEndYear;
    const canNuke =
      curYear >= 2200 || (curYear >= 1500 && aliveNations.some((n) => n.techLevel >= 130 || n.genre === 'scifi'));
    const pool: TerrainCataclysmKind[] = isMythicDawn
      ? ['earthquake', 'volcano', 'flood', 'great_freeze', 'mega_drought', 'meteor', 'miasma_eruption']
      : [
          'earthquake',
          'volcano',
          'flood',
          'great_freeze',
          'mega_drought',
          'magnetic_storm',
          'mana_maelstrom',
          'miasma_eruption',
          'meteor',
          'grand_magic',
        ];
    if (canNuke) pool.push('nuke');
    const kind = preferredKind ?? pick(pool, this.rng);

    // Find a suitable land tile (prefer near an alive nation's territory for maximum drama)
    let centerGx = -1;
    let centerGy = -1;
    for (let tries = 0; tries < 100; tries++) {
      const gx = 16 + Math.floor(this.rng() * (gridW - 32));
      const gy = 16 + Math.floor(this.rng() * (gridH - 32));
      const idx = gy * gridW + gx;
      if (!isLandBiome(biomes[idx])) continue;
      if (kind === 'flood' && elevation[idx] > 0.62 && tries < 60) continue;
      if (tries < 55 && owner[idx] === -1 && aliveNations.length > 0) continue;
      centerGx = gx;
      centerGy = gy;
      break;
    }
    if (centerGx === -1) return false;

    const wx = (centerGx + 0.5) * cellSize;
    const wy = (centerGy + 0.5) * cellSize;

    // Determine owning nation at epicenter (if any)
    const epiOwnerIdx = owner[centerGy * gridW + centerGx];
    const affectedNation =
      epiOwnerIdx >= 0 && epiOwnerIdx < this.nations.length && this.nations[epiOwnerIdx].alive
        ? this.nations[epiOwnerIdx]
        : null;
    const areaLabel = affectedNation ? `${affectedNation.name}領内` : '大陸の辺境地帯';

    const spec = buildCataclysmSpec(kind, areaLabel, affectedNation, this.usedSingularityNames, this.rng);
    const { visual, radiusCells, title, description, effectLabel, effectColor, tags, dualNote, nationDelta } = spec;

    // Track all alive nations whose territory falls within the cataclysm radius
    const impactedNationIndices = new Set<number>();
    if (epiOwnerIdx >= 0 && epiOwnerIdx < this.nations.length && this.nations[epiOwnerIdx].alive) {
      impactedNationIndices.add(epiOwnerIdx);
    }

    // Apply actual terrain mutations to map.biomes, map.elevation, moisture, temperature, map.owner
    let landLost = 0;
    for (let dy = -radiusCells; dy <= radiusCells; dy++) {
      for (let dx = -radiusCells; dx <= radiusCells; dx++) {
        const dist = Math.hypot(dx, dy);
        if (dist > radiusCells) continue;
        const gx = centerGx + dx;
        const gy = centerGy + dy;
        if (gx < 1 || gx >= gridW - 1 || gy < 1 || gy >= gridH - 1) continue;
        const idx = gy * gridW + gx;
        const cellOwner = owner[idx];
        if (cellOwner >= 0 && cellOwner < this.nations.length && this.nations[cellOwner].alive) {
          impactedNationIndices.add(cellOwner);
        }
        const wasLand = isLandBiome(biomes[idx]);

        if (visual === 'meteor') {
          if (dist <= radiusCells * 0.52) {
            biomes[idx] = 'shallow_ocean';
            elevation[idx] = 0.36;
          } else {
            biomes[idx] = dist < radiusCells * 0.78 ? 'wasteland' : 'hills';
            elevation[idx] = Math.max(elevation[idx], 0.56);
          }
        } else if (visual === 'nuke') {
          biomes[idx] = dist <= radiusCells * 0.7 ? 'wasteland' : 'desert';
          elevation[idx] = Math.max(0.45, elevation[idx] - 0.04);
        } else if (visual === 'grand_magic_forest') {
          if (wasLand) {
            biomes[idx] = dist <= radiusCells * 0.55 ? 'forest' : 'fertile_basin';
          }
        } else if (visual === 'grand_magic_lake' || visual === 'flood') {
          if (dist <= radiusCells * (visual === 'flood' ? 0.68 : 0.72)) {
            biomes[idx] = 'shallow_ocean';
            elevation[idx] = 0.37;
          } else if (wasLand) {
            biomes[idx] = 'fertile_basin';
          }
        } else if (visual === 'grand_magic_mountain' || visual === 'volcano') {
          if (dist <= radiusCells * 0.45) {
            biomes[idx] = visual === 'volcano' ? 'mountain' : 'snow_peak';
            elevation[idx] = 0.84;
          } else if (dist <= radiusCells * 0.72) {
            biomes[idx] = visual === 'volcano' ? 'wasteland' : 'mountain';
            elevation[idx] = 0.74;
          } else if (wasLand) {
            biomes[idx] = visual === 'volcano' ? 'wasteland' : 'hills';
          }
        } else if (visual === 'earthquake') {
          if (dist <= radiusCells * 0.38) {
            biomes[idx] = 'wasteland';
            elevation[idx] = 0.46;
          } else if (dx + dy > 0) {
            biomes[idx] = dist <= radiusCells * 0.72 ? 'mountain' : 'hills';
            elevation[idx] = Math.max(elevation[idx], 0.73);
          } else if (wasLand) {
            biomes[idx] = 'hills';
          }
        } else if (visual === 'great_freeze') {
          if (wasLand) {
            temperature[idx] = Math.max(0.02, temperature[idx] - 0.45);
            biomes[idx] = dist <= radiusCells * 0.52 ? 'snow_peak' : 'wasteland';
            if (dist <= radiusCells * 0.45) elevation[idx] = Math.max(elevation[idx], 0.78);
          }
        } else if (visual === 'mega_drought') {
          if (wasLand) {
            moisture[idx] = Math.max(0.04, moisture[idx] - 0.48);
            temperature[idx] = Math.min(0.98, temperature[idx] + 0.32);
            biomes[idx] = dist <= radiusCells * 0.68 ? 'desert' : 'wasteland';
          }
        } else if (visual === 'magnetic_storm') {
          if (wasLand) {
            biomes[idx] = dist <= radiusCells * 0.48 ? 'wasteland' : 'hills';
          }
        } else if (visual === 'mana_maelstrom') {
          if (wasLand) {
            biomes[idx] = dist <= radiusCells * 0.52 ? 'forest' : dist <= radiusCells * 0.82 ? 'hills' : 'fertile_basin';
          }
        } else if (visual === 'miasma_eruption') {
          if (wasLand) {
            biomes[idx] = 'wasteland';
            elevation[idx] = Math.max(0.45, elevation[idx] - 0.03);
          }
        }

        const isLandNow = isLandBiome(biomes[idx]);
        if (wasLand && !isLandNow) {
          landLost++;
          const prevOwner = owner[idx];
          if (prevOwner >= 0 && prevOwner < this.nations.length) {
            this.nations[prevOwner].territoryCount = Math.max(0, this.nations[prevOwner].territoryCount - 1);
          }
          owner[idx] = -1;
        } else if (!wasLand && isLandNow) {
          this.totalLandCells++;
        }
      }
    }

    if (landLost > 0) {
      this.totalLandCells = Math.max(1, this.totalLandCells - landLost);
    }

    // Impact on nearby cities & collect additional nearby nations
    for (const c of this.cities) {
      const d = Math.hypot(c.gx - centerGx, c.gy - centerGy);
      if (d <= radiusCells + 4) {
        const nIdx = this.nations.findIndex((n) => n.id === c.nationId && n.alive);
        if (nIdx >= 0) impactedNationIndices.add(nIdx);
        const popFactor = nationDelta.popFactor ?? 1.0;
        if (popFactor !== 1.0) {
          c.population = Math.max(800, Math.min(850000, Math.floor(c.population * popFactor)));
        }
      }
    }
    this.handleMegastructuresOnCataclysm(centerGx, centerGy, radiusCells, visual, curYear);

    // Apply significant parameter shifts to all impacted nations
    const impactedNations: Nation[] = [];
    for (const nIdx of impactedNationIndices) {
      const nat = this.nations[nIdx];
      if (!nat || !nat.alive) continue;
      impactedNations.push(nat);
      const scale = nat.id === affectedNation?.id ? 1.0 : 0.65;
      const clampS = (v: number) => Math.max(5, Math.min(999, Math.round(v)));
      if (nationDelta.economy) nat.economyLevel = clampS(nat.economyLevel + nationDelta.economy * scale);
      if (nationDelta.magic) nat.magicLevel = clampS(nat.magicLevel + nationDelta.magic * scale);
      if (nationDelta.military) nat.militaryPower = clampS(nat.militaryPower + nationDelta.military * scale);
      if (nationDelta.tech) nat.techLevel = clampS(nat.techLevel + nationDelta.tech * scale);
      if (nationDelta.culture) nat.cultureLevel = clampS(nat.cultureLevel + nationDelta.culture * scale);
      if (nationDelta.politics) nat.politicsLevel = clampS(nat.politicsLevel + nationDelta.politics * scale);
      if (nationDelta.stability) {
        nat.stability = Math.max(15, Math.min(98, Math.round(nat.stability + nationDelta.stability * scale)));
      }
      if (nationDelta.popFactor && nationDelta.popFactor !== 1.0) {
        const effFactor = 1 + (nationDelta.popFactor - 1) * scale;
        nat.population = Math.max(1000, Math.floor(nat.population * effFactor));
      }
    }

    // Spawn a persistent clickable SingularitySite (特異点) BEFORE addEvent so narration spotlight can lock onto it!
    const singularity: SingularitySite = {
      id: this.uid('sing'),
      ...spec.singularity,
      originYear: curYear,
      originEventId: '',
      gx: centerGx,
      gy: centerGy,
      x: wx,
      y: wy,
      radiusCells,
      affectedNationNames: impactedNations.map((n) => n.name),
    };
    this.singularities.push(singularity);
    if (this.singularities.length > 24) {
      this.singularities.shift();
    }

    // Visually repaint the parchment terrainCanvas!
    repaintTerrainRegion(this.map, centerGx, centerGy, radiusCells, visual, this.map.seed + curYear);
    this.territoryDirty = true;
    this.recomputeLandCoverage();

    this.addEvent({
      year: curYear,
      category: spec.category,
      title,
      description,
      nationIds: impactedNations.map((n) => n.id),
      nationNames: impactedNations.map((n) => n.name),
      x: wx,
      y: wy,
      importance: 3,
      highlighted: true,
      highlightReason: spec.highlightReason,
      tags,
      dualNote,
    });
    if (this.events[0]) {
      singularity.originEventId = this.events[0].id;
    }

    this.spawnEffect(wx, wy, effectColor, effectLabel, 'crisis', 115);
    this.cataclysmsCount++;
    this.nextCataclysmEarliestYear = curYear + 320 + Math.floor(this.rng() * 280);
    this.onTerrainCataclysm?.({
      kind,
      x: wx,
      y: wy,
      color: effectColor,
      label: effectLabel,
    });
    return true;
  }

  /**
   * Enacts a dramatic temporary prohibition (魔法禁止・科学禁止・戦争禁止・芸術文化禁止) on an alive nation.
   */
  public triggerNationProhibition(
    preferredKind?: ProhibitionKind,
    targetNationId?: string,
    yearOverride?: number
  ): boolean {
    const curYear = yearOverride ?? Math.floor(this.year);
    const aliveNations = this.nations.filter((n) => n.alive);
    if (aliveNations.length === 0) return false;

    const candidates = targetNationId
      ? aliveNations.filter((n) => n.id === targetNationId && !n.activeProhibition)
      : aliveNations.filter((n) => !n.activeProhibition && !n.subjugatedBy);
    const nation = candidates.length > 0 ? pick(candidates, this.rng) : targetNationId ? aliveNations.find((n) => n.id === targetNationId) ?? null : null;
    if (!nation) return false;

    const allKinds: ProhibitionKind[] = ['ban_magic', 'ban_science', 'ban_war', 'ban_culture_art'];
    let kind: ProhibitionKind;
    if (preferredKind) {
      kind = preferredKind;
    } else {
      // Weight slightly toward dramatic contrast (e.g., banning magic in a high-magic nation or war in a warlike nation)
      const weighted: ProhibitionKind[] = [...allKinds];
      if (nation.magicLevel >= 40) weighted.push('ban_magic');
      if (nation.techLevel >= 40) weighted.push('ban_science');
      if (nation.militaryPower >= 40 || nation.eraStatus === '戦乱') weighted.push('ban_war');
      if (nation.cultureLevel >= 40) weighted.push('ban_culture_art');
      kind = pick(weighted, this.rng);
    }

    const rival = this.findPrimaryRival(nation);
    const built = buildProhibitionEnactment(
      this.uid('prohib'),
      kind,
      nation,
      rival,
      curYear,
      this.rng
    );

    nation.activeProhibition = built.prohibition;
    built.applyImmediate(nation);

    // If ban_war is enacted, immediately sign ceasefires with current war opponents (unless in World War)
    if (kind === 'ban_war' && !this.activeWorldWar) {
      for (const other of aliveNations) {
        if (other.id === nation.id) continue;
        if (nation.relations[other.id] === 'war') {
          nation.relations[other.id] = 'neutral';
          other.relations[nation.id] = 'neutral';
        }
      }
      if (nation.eraStatus === '戦乱') {
        nation.eraStatus = '安定期';
      }
    }

    this.addEvent({
      year: curYear,
      category: built.category,
      title: built.title,
      description: built.description,
      nationIds: [nation.id],
      nationNames: [nation.name],
      x: nation.centroidX,
      y: nation.centroidY,
      importance: 3,
      highlighted: true,
      highlightReason: built.highlightReason,
      tags: built.tags,
      dualNote: built.dualNote,
    });

    this.spawnEffect(nation.centroidX, nation.centroidY, built.effectColor, built.effectLabel, 'ripple', 88);
    this.prohibitionsCount++;
    this.nextProhibitionEarliestYear = curYear + 140 + Math.floor(this.rng() * 140);
    return true;
  }

  /**
   * Lifts or overturns an active temporary prohibition on a nation and logs the follow-up event.
   */
  public liftNationProhibition(
    targetNationId?: string,
    overturned = false,
    yearOverride?: number
  ): boolean {
    const curYear = yearOverride ?? Math.floor(this.year);
    const nation = targetNationId
      ? this.nations.find((n) => n.id === targetNationId && n.alive && Boolean(n.activeProhibition))
      : this.nations.find((n) => n.alive && Boolean(n.activeProhibition));
    if (!nation || !nation.activeProhibition) return false;

    const prohib = nation.activeProhibition;
    const repeal = buildProhibitionRepeal(prohib, nation, curYear, overturned);
    nation.activeProhibition = null;
    repeal.applyRepeal(nation);

    this.addEvent({
      year: curYear,
      category: repeal.category,
      title: repeal.title,
      description: repeal.description,
      nationIds: [nation.id],
      nationNames: [nation.name],
      x: nation.centroidX,
      y: nation.centroidY,
      importance: 3,
      highlighted: true,
      highlightReason: repeal.highlightReason,
      tags: repeal.tags,
      dualNote: repeal.dualNote,
    });

    this.spawnEffect(nation.centroidX, nation.centroidY, repeal.effectColor, repeal.effectLabel, 'golden', 82);
    return true;
  }

  private updateActiveProhibitions(aliveNations: Nation[], curYear: number): void {
    for (const nation of aliveNations) {
      const prohib = nation.activeProhibition;
      if (!prohib) continue;

      const totalSpan = Math.max(20, prohib.endYear - prohib.startYear);
      const elapsed = curYear - prohib.startYear;

      // Occasional mid-prohibition underground backlash event (once per prohibition)
      if (!prohib.backlashTriggered && elapsed >= totalSpan * 0.42 && curYear < prohib.endYear - 8 && this.rng() < 0.08) {
        prohib.backlashTriggered = true;
        const rival = this.findPrimaryRival(nation);
        const backlash = buildProhibitionBacklash(prohib, nation, rival, this.rng);
        backlash.applyEffect(nation);
        prohib.endYear = Math.max(curYear + 8, prohib.endYear - backlash.shortenYears);
        this.addEvent({
          year: curYear,
          category: backlash.category,
          title: backlash.title,
          description: backlash.description,
          nationIds: [nation.id],
          nationNames: [nation.name],
          x: nation.centroidX,
          y: nation.centroidY,
          importance: 2,
          tags: backlash.tags,
          dualNote: backlash.dualNote,
        });
        this.spawnEffect(nation.centroidX, nation.centroidY, prohib.color, `地下反動`, 'ripple', 58);
        continue;
      }

      // Repeal when duration ends, or early overturn if stability collapses
      const earlyOverturn = elapsed >= 28 && nation.stability <= 26 && this.rng() < 0.14;
      if (curYear >= prohib.endYear || earlyOverturn) {
        this.liftNationProhibition(nation.id, earlyOverturn, curYear);
      }
    }
  }

  public findPrimaryRival(nation: Nation): Nation | null {
    const aliveOthers = this.nations.filter((n) => n.alive && n.id !== nation.id);
    if (aliveOthers.length === 0) return null;

    // 1. Active war enemy first
    const warEnemy = aliveOthers.find((o) => nation.relations[o.id] === 'war');
    if (warEnemy) return warEnemy;

    // 2. Declared rival next
    const rival = aliveOthers.find((o) => nation.relations[o.id] === 'rival');
    if (rival) return rival;

    // 3. Nearest non-allied neighbor
    const nonAllies = aliveOthers.filter((o) => nation.relations[o.id] !== 'ally');
    const pool = nonAllies.length > 0 ? nonAllies : aliveOthers;
    pool.sort(
      (a, b) =>
        Math.hypot(a.centroidX - nation.centroidX, a.centroidY - nation.centroidY) -
        Math.hypot(b.centroidX - nation.centroidX, b.centroidY - nation.centroidY)
    );
    return pool[0] ?? null;
  }

  /**
   * Builds side-by-side self vs. rival/enemy perspective commentary for any Nation or NotablePerson.
   */
  public getDualPerspectives(
    target: { type: 'nation'; nation: Nation } | { type: 'person'; person: NotablePerson }
  ): DualPerspective {
    if (target.type === 'nation') {
      const n = target.nation;
      // Special dual-perspective framing when subjugated by a Great Calamity!
      if (n.subjugatedBy) {
        const sub = n.subjugatedBy;
        const coercionLabel = CRISIS_COERCION_LABELS[sub.coercionKind];
        return {
          selfName: n.name,
          selfTag: `支配下の抵抗視点（${coercionLabel}）`,
          selfText: `「${sub.threatName}による${coercionLabel}の下で屈辱を耐え忍んでいる……だが地下の抵抗網と誇りは決して消えぬ。必ず解放の日を迎える！」`,
          rivalId: null,
          rivalName: sub.threatName,
          rivalTag: '支配者の布告',
          rivalText: `「${n.name}よ、旧き主権はすでに失われた。${coercionLabel}の規律に従う限り、存続だけは許してやろう。」`,
        };
      }

      // Special dual-perspective framing when participating in an active Global Crisis!
      if (this.activeCrisis && this.activeCrisis.coalitionNationIds.includes(n.id)) {
        const c = this.activeCrisis;
        return {
          selfName: n.name,
          selfTag: '国際共闘の視点',
          selfText: c.coalitionView,
          rivalId: c.reluctantNationId && c.reluctantNationId !== n.id ? c.reluctantNationId : null,
          rivalName: c.reluctantNationName && c.reluctantNationId !== n.id ? c.reluctantNationName : c.threatName,
          rivalTag: c.reluctantNationName && c.reluctantNationId !== n.id ? '慎重派・好敵手の本音' : '世界的脅威の視点',
          rivalText: c.rivalOrThreatView,
        };
      }

      // Special dual-perspective framing when a dramatic temporary prohibition is active!
      if (n.activeProhibition && n.alive) {
        const p = n.activeProhibition;
        const rival = this.findPrimaryRival(n);
        const rem = Math.max(1, Math.round(p.endYear - this.year));
        return {
          selfName: n.name,
          selfTag: `${p.icon} ${p.shortLabel}（残り約${rem}年）`,
          selfText: `「『${p.title}』は国家の命運を懸けた断行である。${p.reason}を乗り越え、規律ある新時代を築くまで緩めるわけにはいかぬ！」`,
          rivalId: rival?.id ?? null,
          rivalName: rival?.name ?? '周辺諸国',
          rivalTag: '隣国の論評',
          rivalText: `「${n.name}の『${p.title}』は歴史上でも異例の大実験だ。その歪みと反動がいつ噴き出すか注視している。」`,
        };
      }

      const rival = this.findPrimaryRival(n);
      const rel: DiplomacyState = rival ? n.relations[rival.id] ?? 'neutral' : 'neutral';
      const latestInf = n.culturalInfluences[0];

      const selfMap: Record<string, string> = {
        黄金期: `「我が${n.name}は今や世界の知と繁栄の中心である。${n.musicStyle}の調べと共に、万民に秩序をもたらす使命がある。」`,
        戦乱: `「${rival?.name ?? '敵国'}の横暴を許してはならぬ。この戦は祖国と誇りを守るための正当なる聖戦である！」`,
        共闘: `「今は宿怨を捨て、世界諸国と共に未曾有の危機へ立ち向かう時だ！」`,
        支配下: `「今は支配の鎖に耐える時だが、いつの日か必ず自由を取り戻す。」`,
        衰退: `「一時的な苦難に過ぎぬ。かつての栄光と${n.religion}の教えを胸に、必ずや再興の時を迎える。」`,
        滅亡: `「都は灰となれど、${n.name}が築いた${n.artStyle}と${n.musicStyle}は歴史の星図に永遠に刻まれた。」`,
      };
      const selfText =
        selfMap[n.eraStatus] ??
        (n.originCrisisName
          ? `「かつて大災厄『${n.originCrisisName}』より興りし${n.name}は、いまや${n.religion}と${n.artStyle}を掲げて大陸の新たな秩序を築いている。」`
          : latestInf
            ? `「${latestInf.fromNationName}から伝わった${latestInf.trait}も取り入れつつ、${n.religion}と${n.musicStyle}が息づく豊かな国を築いている。」`
            : `「${n.archetypeLabel}としての誇りを胸に、${n.religion}・${n.artStyle}・${n.musicStyle}を育みつつ版図を広げている。」`);

      if (!rival) {
        return {
          selfName: n.name,
          selfTag: '自国の視点',
          selfText,
          rivalId: null,
          rivalName: '世界の観測者',
          rivalTag: '外からの評',
          rivalText: '「今のところ直接の好敵手は見当たらぬが、その急速な膨張はいずれ大陸の均衡を揺るがすだろう。」',
        };
      }

      const { rivalTag, rivalText } = generateNationRivalComment(n, rival, rel);

      return {
        selfName: n.name,
        selfTag: '自陣営の視点',
        selfText,
        rivalId: rival.id,
        rivalName: rival.name,
        rivalTag,
        rivalText,
      };
    } else {
      const p = target.person;
      const nation = this.nations.find((n) => n.id === p.nationId) ?? null;
      const rival =
        (p.rivalNationId ? this.nations.find((n) => n.id === p.rivalNationId) : null) ??
        (nation ? this.findPrimaryRival(nation) : null);

      const latestChapter = p.bookChapters[p.bookChapters.length - 1];
      const selfText = `${p.mottoQuote} ―― ${p.nationName}の民衆は${p.name}を「${p.title}」と称え、時代の救世主として熱狂的に語り継いでいる。`;
      const rivalText =
        latestChapter?.rivalFootnote ??
        `${rival?.name ?? '敵対勢力'}の評：「${p.name}など過大評価された危険人物に過ぎぬ。奴の策謀には細心の注意を払え。」`;

      return {
        selfName: `${p.name}（${p.nationName}）`,
        selfTag: '本人・自国の視点',
        selfText,
        rivalId: rival?.id ?? null,
        rivalName: rival?.name ?? '敵対陣営',
        rivalTag: '敵対・好敵手の視点',
        rivalText,
      };
    }
  }

  public generateMiracleChoices(target: MiracleTarget): DivineMiracleChoice[] {
    if (target.type === 'nation') {
      const n = this.nations.find((x) => x.id === target.id && x.alive);
      if (!n) return [];
      return buildNationMiracleChoices(n, this.activeCrisis !== null, this.rng);
    } else {
      const p = this.people.find((x) => x.id === target.id);
      if (!p) return [];
      return buildPersonMiracleChoices(p, this.rng);
    }
  }

  private expandNationTerritoryByMiracle(nation: Nation, maxCells: number): number {
    const nIdx = this.nations.indexOf(nation);
    if (nIdx < 0) return 0;
    const { gridW, gridH, biomes, owner } = this.map;
    const candidates: number[] = [];

    for (let gy = 1; gy < gridH - 1; gy++) {
      for (let gx = 1; gx < gridW - 1; gx++) {
        const idx = gy * gridW + gx;
        if (owner[idx] === nIdx || !isLandBiome(biomes[idx])) continue;
        const adjOwn =
          owner[idx - 1] === nIdx ||
          owner[idx + 1] === nIdx ||
          owner[idx - gridW] === nIdx ||
          owner[idx + gridW] === nIdx;
        if (adjOwn) candidates.push(idx);
      }
    }

    // Prefer unowned cells first, then border cells
    candidates.sort((a, b) => (owner[a] === -1 ? 0 : 1) - (owner[b] === -1 ? 0 : 1));
    let claimed = 0;
    for (const idx of candidates) {
      if (claimed >= maxCells) break;
      const prev = owner[idx];
      if (prev >= 0 && prev < this.nations.length) {
        this.nations[prev].territoryCount = Math.max(0, this.nations[prev].territoryCount - 1);
      }
      owner[idx] = nIdx;
      nation.territoryCount++;
      claimed++;
    }

    if (claimed > 0) {
      this.territoryDirty = true;
      this.recomputeCentroids();
      this.recomputeLandCoverage();
    }
    return claimed;
  }

  public applyDivineMiracle(choice: DivineMiracleChoice): { x: number; y: number; ok: boolean } {
    const curYear = Math.floor(this.year);

    if (choice.target.type === 'nation') {
      const n = this.nations.find((x) => x.id === choice.target.id && x.alive);
      if (!n) return { x: this.map.worldW * 0.5, y: this.map.worldH * 0.5, ok: false };

      const nCities = this.cities.filter((c) => c.nationId === n.id);
      let eventCat: EventCategory = 'religion_art';
      let effectKind: MapEffect['kind'] = 'golden';
      let extraDesc = choice.description;

      switch (choice.kind) {
        case 'golden_age': {
          n.eraStatus = '黄金期';
          n.goldenAges++;
          n.stability = Math.min(99, n.stability + 25);
          n.cultureLevel = Math.min(999, n.cultureLevel + 28);
          n.economyLevel = Math.min(999, n.economyLevel + 26);
          for (const c of nCities) c.population = Math.min(850000, Math.floor(c.population * 1.25));
          n.population = Math.floor(n.population * 1.25);
          eventCat = 'growth';
          break;
        }
        case 'economic_prosperity': {
          n.economyLevel = Math.min(999, n.economyLevel + 45);
          n.cultureLevel = Math.min(999, n.cultureLevel + 14);
          n.stability = Math.min(99, n.stability + 12);
          for (const c of nCities) c.population = Math.min(850000, Math.floor(c.population * 1.1));
          n.population = Math.floor(n.population * 1.1);
          eventCat = 'economy_politics';
          effectKind = 'golden';
          break;
        }
        case 'enlightened_governance': {
          n.politicsLevel = Math.min(999, n.politicsLevel + 45);
          n.economyLevel = Math.min(999, n.economyLevel + 14);
          n.stability = Math.min(99, n.stability + 24);
          if (n.eraStatus === '停滞' || n.eraStatus === '衰退') n.eraStatus = '安定期';
          eventCat = 'economy_politics';
          effectKind = 'golden';
          break;
        }
        case 'tech_enlightenment': {
          n.techLevel = Math.min(999, n.techLevel + 45);
          n.economyLevel = Math.min(999, n.economyLevel + 15);
          for (const c of nCities) c.population = Math.min(850000, Math.floor(c.population * 1.08));
          eventCat = 'science_magic';
          effectKind = 'star';
          break;
        }
        case 'magic_awakening': {
          n.magicLevel = Math.min(999, n.magicLevel + 45);
          n.stability = Math.min(99, n.stability + 12);
          eventCat = 'science_magic';
          effectKind = 'star';
          break;
        }
        case 'divine_aegis': {
          n.militaryPower = Math.min(999, n.militaryPower + 45);
          n.stability = Math.min(99, n.stability + 15);
          eventCat = 'war';
          break;
        }
        case 'sacred_expansion': {
          const gained = this.expandNationTerritoryByMiracle(n, 58);
          for (const c of nCities) c.population = Math.min(850000, Math.floor(c.population * 1.15));
          n.population = Math.floor(n.population * 1.15);
          n.economyLevel = Math.min(999, n.economyLevel + 16);
          extraDesc = `${choice.description}（新たに${gained}区画の豊かな領土を獲得した）`;
          eventCat = 'growth';
          effectKind = 'ripple';
          break;
        }
        case 'grand_peace': {
          const reconciled: string[] = [];
          for (const other of this.nations) {
            if (!other.alive || other.id === n.id) continue;
            const rel = n.relations[other.id];
            if (rel === 'war' || rel === 'rival') {
              n.relations[other.id] = 'ally';
              other.relations[n.id] = 'ally';
              if (other.eraStatus === '戦乱') other.eraStatus = '安定期';
              reconciled.push(other.name);
            }
          }
          if (n.eraStatus === '戦乱') n.eraStatus = '安定期';
          n.stability = Math.min(99, n.stability + 22);
          n.cultureLevel = Math.min(999, n.cultureLevel + 16);
          n.politicsLevel = Math.min(999, n.politicsLevel + 28);
          n.economyLevel = Math.min(999, n.economyLevel + 18);
          if (reconciled.length > 0) {
            extraDesc = `${choice.description}（${reconciled.slice(0, 3).join('・')}と歴史的な同盟が成立した）`;
          }
          eventCat = 'diplomacy';
          effectKind = 'coalition';
          break;
        }
        case 'summon_hero': {
          const role = pick(PERSON_ROLES, this.rng);
          const ident = generatePersonIdentity(role, this.rng);
          const heroId = this.uid('per');
          const rival = this.findPrimaryRival(n);
          const heroTitle = `神寵の${ident.title}`;
          const bookStyle = pickHeroBookStyle(this.rng);
          const bioCtx = {
            name: ident.name,
            title: heroTitle,
            role,
            nationName: n.name,
            rivalName: rival?.name ?? '周辺諸国',
            curYear,
            isMiracle: true,
          };
          const bookTitle = generateHeroBookTitle(bookStyle, bioCtx, this.rng);
          const openingChapter = generateOpeningChapter(bookStyle, bioCtx, this.rng);
          const personClass = getGreatPersonClassLabel(role);
          const hero: NotablePerson = {
            id: heroId,
            name: ident.name,
            title: heroTitle,
            role,
            nationId: n.id,
            nationName: n.name,
            eraName: this.currentWorldEraName || getWorldEraName(curYear, this.eraPhaseBoundaries),
            turningPoint: '神の奇跡による降臨',
            episode: openingChapter.prose,
            x: n.centroidX,
            y: n.centroidY,
            targetX: n.centroidX,
            targetY: n.centroidY,
            birthYear: Math.max(0, curYear - 20),
            deathYear: null,
            alive: true,
            fame: 84 + Math.floor(this.rng() * 12),
            biography: `${n.name}に神の奇跡として降臨した希代の${personClass}${role === personClass ? '' : `（${role}）`}。`,
            mottoQuote: `「天の光に導かれ、我らは${n.name}の新たな時代を拓く。」`,
            bookStyle,
            bookTitle,
            bookChapters: [openingChapter],
            rivalNationId: rival?.id ?? null,
            rivalNationName: rival?.name ?? null,
            color: n.color,
          };
          this.people.push(hero);
          n.cultureLevel = Math.min(999, n.cultureLevel + 18);
          n.politicsLevel = Math.min(999, n.politicsLevel + 10);
          extraDesc = `${choice.description}（新たな${personClass}「${hero.name}（${hero.title}）」が誕生した！）`;
          eventCat = 'hero_betrayal';
          effectKind = 'star';
          break;
        }
        case 'cultural_renaissance': {
          n.cultureLevel = Math.min(999, n.cultureLevel + 48);
          n.economyLevel = Math.min(999, n.economyLevel + 12);
          n.stability = Math.min(99, n.stability + 14);
          n.artStyle = generateArtStyle(this.rng);
          eventCat = 'religion_art';
          break;
        }
        case 'trial_of_fire': {
          n.stability = Math.max(15, n.stability - 18);
          n.techLevel = Math.min(999, n.techLevel + 36);
          n.militaryPower = Math.min(999, n.militaryPower + 40);
          n.politicsLevel = Math.min(999, n.politicsLevel + 18);
          n.economyLevel = Math.max(5, n.economyLevel - 10);
          eventCat = 'tragedy_comedy';
          effectKind = 'battle';
          break;
        }
        case 'miracle_city': {
          const nIdx = this.nations.indexOf(n);
          const { gridW, gridH, owner, biomes, riverFlow } = this.map;
          let builtCity: City | null = null;
          for (let tries = 0; tries < 60; tries++) {
            const gx = 4 + Math.floor(this.rng() * (gridW - 8));
            const gy = 4 + Math.floor(this.rng() * (gridH - 8));
            const idx = gy * gridW + gx;
            if (owner[idx] !== nIdx) continue;
            const b = biomes[idx];
            if (b === 'mountain' || b === 'snow_peak') continue;
            if (this.cities.some((c) => Math.hypot(c.gx - gx, c.gy - gy) < 9)) continue;
            const cityId = this.uid('city');
            const cityName = generateCityName(this.usedCityNames, this.rng, this.usedNameWords);
            const wx = gx * this.map.cellSize + 5;
            const wy = gy * this.map.cellSize + 5;
            builtCity = {
              id: cityId,
              name: cityName,
              nationId: n.id,
              gx,
              gy,
              x: wx,
              y: wy,
              population: 18000 + Math.floor(this.rng() * 14000),
              isCapital: false,
              foundedYear: curYear,
              tier: 2,
              hasRiver: riverFlow[idx] > 0.1 || b === 'fertile_basin',
            };
            this.cities.push(builtCity);
            n.cityIds.push(cityId);
            n.population += builtCity.population;
            break;
          }
          if (!builtCity && nCities[0]) {
            nCities[0].population = Math.min(850000, nCities[0].population + 35000);
            n.population += 35000;
          }
          n.economyLevel = Math.min(999, n.economyLevel + 22);
          n.politicsLevel = Math.min(999, n.politicsLevel + 10);
          n.stability = Math.min(99, n.stability + 10);
          if (builtCity) {
            extraDesc = `${choice.description}（新都市「${builtCity.name}」が聖泉のほとりに築かれた）`;
          }
          eventCat = 'growth';
          break;
        }
        case 'crisis_blessing': {
          if (this.activeCrisis) {
            if (this.activeCrisis.stage === 'outbreak' || this.activeCrisis.stage === 'spreading') {
              this.formCrisisCoalition(this.activeCrisis, curYear);
            }
            this.activeCrisis.progress = Math.min(99, this.activeCrisis.progress + 35);
            n.politicsLevel = Math.min(999, n.politicsLevel + 16);
            n.stability = Math.min(99, n.stability + 20);
            eventCat = 'global_crisis';
            effectKind = 'coalition';
          } else {
            n.techLevel = Math.min(999, n.techLevel + 22);
            n.magicLevel = Math.min(999, n.magicLevel + 22);
            n.cultureLevel = Math.min(999, n.cultureLevel + 22);
            n.militaryPower = Math.min(999, n.militaryPower + 22);
            n.economyLevel = Math.min(999, n.economyLevel + 22);
            n.politicsLevel = Math.min(999, n.politicsLevel + 22);
            n.stability = Math.min(99, n.stability + 18);
            eventCat = 'religion_art';
          }
          break;
        }
        case 'rival_reversal': {
          n.militaryPower = Math.min(999, n.militaryPower + 32);
          n.cultureLevel = Math.min(999, n.cultureLevel + 22);
          n.politicsLevel = Math.min(999, n.politicsLevel + 18);
          const rival = this.findPrimaryRival(n);
          if (rival && rival.alive) {
            rival.stability = Math.max(15, rival.stability - 20);
            rival.politicsLevel = Math.max(5, rival.politicsLevel - 14);
            extraDesc = `${choice.description}（好敵手・${rival.name}の宮廷は大きな衝撃を受けた）`;
          }
          eventCat = 'war';
          effectKind = 'battle';
          break;
        }
      }

      this.addEvent({
        year: curYear,
        category: eventCat,
        title: `【神の奇跡】${n.name}に「${choice.title}」が降臨`,
        description: extraDesc,
        nationIds: [n.id],
        nationNames: [n.name],
        x: n.centroidX,
        y: n.centroidY,
        importance: 3,
        tags: ['神の奇跡', choice.tag],
      });
      this.spawnEffect(n.centroidX, n.centroidY, choice.accentColor, `✦ ${choice.title}`, effectKind, 78);
      return { x: n.centroidX, y: n.centroidY, ok: true };
    } else {
      const p = this.people.find((x) => x.id === choice.target.id);
      if (!p) return { x: this.map.worldW * 0.5, y: this.map.worldH * 0.5, ok: false };
      const nation = this.nations.find((n) => n.id === p.nationId) ?? null;
      const rival =
        (p.rivalNationId ? this.nations.find((n) => n.id === p.rivalNationId) : null) ??
        (nation ? this.findPrimaryRival(nation) : null);

      let eventCat: EventCategory = 'hero_betrayal';
      let effectKind: MapEffect['kind'] = 'star';

      switch (choice.kind) {
        case 'longevity_blessing': {
          p.birthYear = Math.min(Math.max(0, curYear - 18), p.birthYear + 65);
          p.fame = Math.min(100, p.fame + 18);
          break;
        }
        case 'divine_epiphany': {
          p.fame = Math.min(100, p.fame + 25);
          if (nation && nation.alive) {
            nation.techLevel = Math.min(999, nation.techLevel + 35);
            nation.cultureLevel = Math.min(999, nation.cultureLevel + 25);
            nation.economyLevel = Math.min(999, nation.economyLevel + 16);
          }
          eventCat = 'science_magic';
          break;
        }
        case 'arcane_ascension': {
          p.fame = Math.min(100, p.fame + 24);
          if (nation && nation.alive) {
            nation.magicLevel = Math.min(999, nation.magicLevel + 40);
          }
          eventCat = 'science_magic';
          break;
        }
        case 'war_god_blessing': {
          p.fame = Math.min(100, p.fame + 24);
          if (nation && nation.alive) {
            nation.militaryPower = Math.min(999, nation.militaryPower + 38);
          }
          eventCat = 'war';
          effectKind = 'golden';
          break;
        }
        case 'healing_miracle': {
          p.fame = Math.min(100, p.fame + 22);
          if (nation && nation.alive) {
            nation.stability = Math.min(99, nation.stability + 28);
            nation.politicsLevel = Math.min(999, nation.politicsLevel + 16);
            const nCities = this.cities.filter((c) => c.nationId === nation.id);
            for (const c of nCities) c.population = Math.min(850000, Math.floor(c.population * 1.15));
            nation.population = Math.floor(nation.population * 1.15);
          }
          eventCat = 'growth';
          effectKind = 'golden';
          break;
        }
        case 'diplomatic_miracle': {
          p.fame = Math.min(100, p.fame + 26);
          if (nation && nation.alive) {
            nation.politicsLevel = Math.min(999, nation.politicsLevel + 28);
            nation.economyLevel = Math.min(999, nation.economyLevel + 16);
            for (const other of this.nations) {
              if (!other.alive || other.id === nation.id) continue;
              if (nation.relations[other.id] === 'war' || nation.relations[other.id] === 'rival') {
                nation.relations[other.id] = 'ally';
                other.relations[nation.id] = 'ally';
                if (other.eraStatus === '戦乱') other.eraStatus = '安定期';
              }
            }
            if (nation.eraStatus === '戦乱') nation.eraStatus = '安定期';
          }
          eventCat = 'diplomacy';
          effectKind = 'coalition';
          break;
        }
        case 'mythic_apotheosis': {
          p.fame = 100;
          if (!p.title.startsWith('神寵の')) {
            p.title = `神寵の${p.title}`;
          }
          if (nation && nation.alive) {
            nation.cultureLevel = Math.min(999, nation.cultureLevel + 32);
            nation.politicsLevel = Math.min(999, nation.politicsLevel + 18);
            nation.eraStatus = '黄金期';
            nation.goldenAges++;
          }
          eventCat = 'religion_art';
          effectKind = 'golden';
          break;
        }
        case 'fateful_upheaval': {
          p.fame = Math.min(100, p.fame + 22);
          if (nation && nation.alive) {
            nation.militaryPower = Math.min(999, nation.militaryPower + 26);
            nation.techLevel = Math.min(999, nation.techLevel + 22);
            nation.politicsLevel = Math.min(999, nation.politicsLevel + 14);
          }
          if (rival && rival.alive) {
            rival.stability = Math.max(15, rival.stability - 18);
          }
          eventCat = 'war';
          effectKind = 'battle';
          break;
        }
        case 'pilgrimage_blessing': {
          p.fame = Math.min(100, p.fame + 20);
          if (nation && nation.alive) {
            nation.economyLevel = Math.min(999, nation.economyLevel + 14);
            this.expandNationTerritoryByMiracle(nation, 36);
          }
          eventCat = 'growth';
          effectKind = 'ripple';
          break;
        }
        case 'resurrection': {
          p.alive = true;
          p.deathYear = null;
          p.birthYear = Math.max(0, curYear - 25);
          p.fame = Math.min(100, p.fame + 20);
          if (nation && nation.alive) {
            p.x = nation.centroidX;
            p.y = nation.centroidY;
            p.targetX = nation.centroidX;
            p.targetY = nation.centroidY;
          }
          eventCat = 'religion_art';
          effectKind = 'golden';
          break;
        }
      }

      const style = p.bookStyle ?? 'classic';
      p.bookChapters.push(
        generateMiracleChapter(
          style,
          {
            name: p.name,
            title: p.title,
            role: p.role,
            nationName: p.nationName,
            rivalName: rival?.name ?? '敵対陣営',
            curYear,
          },
          choice.title,
          choice.description,
          this.rng
        )
      );

      this.addEvent({
        year: curYear,
        category: eventCat,
        title: `【神の奇跡】${p.name}に「${choice.title}」が宿る`,
        description: choice.description,
        nationIds: nation ? [nation.id] : [],
        nationNames: nation ? [nation.name] : [],
        personId: p.id,
        personName: p.name,
        x: p.x,
        y: p.y,
        importance: 3,
        tags: ['神の奇跡', choice.tag],
      });
      this.spawnEffect(p.x, p.y, choice.accentColor, `✦ ${choice.title}`, effectKind, 72);
      return { x: p.x, y: p.y, ok: true };
    }
  }

  private recomputeCentroids(): void {
    const { gridW, gridH, owner, cellSize } = this.map;
    const sumX = new Float64Array(this.nations.length);
    const sumY = new Float64Array(this.nations.length);
    const counts = new Int32Array(this.nations.length);

    for (let gy = 0; gy < gridH; gy++) {
      for (let gx = 0; gx < gridW; gx++) {
        const o = owner[gy * gridW + gx];
        if (o >= 0 && o < this.nations.length) {
          sumX[o] += gx * cellSize + cellSize * 0.5;
          sumY[o] += gy * cellSize + cellSize * 0.5;
          counts[o]++;
        }
      }
    }

    for (let i = 0; i < this.nations.length; i++) {
      this.nations[i].territoryCount = counts[i];
      if (counts[i] > 0) {
        this.nations[i].centroidX = sumX[i] / counts[i];
        this.nations[i].centroidY = sumY[i] / counts[i];
      }
    }
  }

  /**
   * Finds two rival or neighboring nations to serve as the localized spark of a potential World War,
   * along with their actual border midpoint (not the world center).
   */
  private pickWorldWarSparkPair(alive: Nation[]): { a: Nation; b: Nation; borderX: number; borderY: number } {
    let bestA = alive[0];
    let bestB = alive[1];
    let bestScore = -1e9;

    for (let i = 0; i < alive.length; i++) {
      for (let j = i + 1; j < alive.length; j++) {
        const a = alive[i];
        const b = alive[j];
        const rel = a.relations[b.id] ?? 'neutral';
        const dist = Math.hypot(a.centroidX - b.centroidX, a.centroidY - b.centroidY);
        let score = this.rng() * 1.5 - dist / 650;
        if (rel === 'war') score += 3.5;
        else if (rel === 'rival') score += 2.6;
        else if (rel === 'neutral') score += 0.6;
        else if (rel === 'ally') score -= 1.8;
        if (score > bestScore) {
          bestScore = score;
          bestA = a;
          bestB = b;
        }
      }
    }

    // Try to locate an actual shared border cell between bestA and bestB
    const aIdx = this.nations.indexOf(bestA);
    const bIdx = this.nations.indexOf(bestB);
    const { gridW, gridH, cellSize, owner } = this.map;
    let sumX = 0;
    let sumY = 0;
    let borderCount = 0;

    if (aIdx >= 0 && bIdx >= 0) {
      for (let gy = 1; gy < gridH - 1; gy += 2) {
        const row = gy * gridW;
        for (let gx = 1; gx < gridW - 1; gx += 2) {
          const idx = row + gx;
          if (owner[idx] !== aIdx) continue;
          if (
            owner[idx - 1] === bIdx ||
            owner[idx + 1] === bIdx ||
            owner[idx - gridW] === bIdx ||
            owner[idx + gridW] === bIdx
          ) {
            sumX += (gx + 0.5) * cellSize;
            sumY += (gy + 0.5) * cellSize;
            borderCount++;
          }
        }
      }
    }

    const borderX = borderCount > 0 ? sumX / borderCount : (bestA.centroidX + bestB.centroidX) * 0.5;
    const borderY = borderCount > 0 ? sumY / borderCount : (bestA.centroidY + bestB.centroidY) * 0.5;
    return { a: bestA, b: bestB, borderX, borderY };
  }

  public triggerWorldWar(yearOverride?: number): boolean {
    if (this.activeWorldWar) return false;
    const alive = this.nations.filter((n) => n.alive);
    if (alive.length < 3) return false;

    const curYear = yearOverride ?? Math.floor(this.year);
    this.worldWarsCount++;
    const ordinal =
      this.worldWarsCount === 1
        ? '第一次'
        : this.worldWarsCount === 2
          ? '第二次'
          : this.worldWarsCount === 3
            ? '第三次'
            : `第${this.worldWarsCount}次`;

    const subtitles = [
      '覇権と理念の激突',
      '紅蓮の大陸総力戦',
      '星図を塗り替える大戦役',
      '諸国同盟・全面決戦',
      '鉄と魔導の千年決戦',
    ];
    const name = `${ordinal}世界大戦 — ${pick(subtitles, this.rng)}`;
    const mode: 'two_blocs' | 'multipolar' = alive.length >= 4 && this.rng() < 0.74 ? 'two_blocs' : 'multipolar';

    const sparkCauses = [
      '国境地帯での武装衝突',
      '皇太子・外交使節の暗殺事件',
      '大河の通商権と資源を巡る決裂',
      '秘密条約の発覚と外交断絶',
      '古代遺跡の領有権を巡る武力衝突',
    ];
    const sparkCause = pick(sparkCauses, this.rng);

    const { a: sparkA, b: sparkB, borderX, borderY } = this.pickWorldWarSparkPair(alive);

    // Stage 1 (Spark): Only the two rival nations clash initially!
    sparkA.relations[sparkB.id] = 'war';
    sparkB.relations[sparkA.id] = 'war';
    sparkA.eraStatus = '戦乱';
    sparkB.eraStatus = '戦乱';

    const blocAName = `${sparkA.name}陣営`;
    const blocBName = `${sparkB.name}陣営`;

    const ww: ActiveWorldWar = {
      id: this.uid('ww'),
      name,
      stage: 'spark',
      sparkCause,
      sparkNationAId: sparkA.id,
      sparkNationAName: sparkA.name,
      sparkNationBId: sparkB.id,
      sparkNationBName: sparkB.name,
      mode,
      blocAName,
      blocBName,
      blocAIds: [sparkA.id],
      blocBIds: [sparkB.id],
      participantIds: [sparkA.id, sparkB.id],
      startYear: curYear,
      proclaimedGlobalYear: null,
      durationYears: 44 + Math.floor(this.rng() * 24),
      progress: 4,
      escalationStepsDone: 0,
      warExhaustion: 4,
      cellsShifted: 0,
      populationLost: 0,
      scarredCells: 0,
      epicenterX: borderX,
      epicenterY: borderY,
      frontlines: [{ x: borderX, y: borderY, color: '#a63429' }],
      midpointTriggered: false,
    };
    this.activeWorldWar = ww;

    this.addEvent({
      year: curYear,
      category: 'war',
      title: `🔥 【大戦の火種】${sparkA.name}と${sparkB.name}で「${sparkCause}」が発生！`,
      description: `${sparkA.name}と${sparkB.name}の国境付近で「${sparkCause}」が勃発し、両国は即座に戦端を開いた。まだ局地紛争の段階だが、背後に控える同盟網と周辺大国の思惑が不穏な連鎖を予感させている。`,
      nationIds: [sparkA.id, sparkB.id],
      nationNames: [sparkA.name, sparkB.name],
      x: borderX,
      y: borderY,
      importance: 3,
      highlighted: true,
      highlightReason: '世界大戦の発端',
      tags: ['世界大戦', '発端', '局地紛争', sparkCause],
      dualNote: {
        leftLabel: `${sparkA.name}の抗議声明`,
        leftText: `「『${sparkCause}』は${sparkB.name}の明白な挑発だ。主権と威信を懸けて断固反撃する！」`,
        rightLabel: `${sparkB.name}の反論`,
        rightText: `「先に国境を侵したのは${sparkA.name}である。同盟諸国にも事態の重大さを訴える！」`,
      },
    });

    this.spawnEffect(borderX, borderY, '#a63429', `🔥 局地紛争勃発`, 'battle', 72);
    return true;
  }

  /**
   * Pulls 1-2 allies or neighboring powers into an escalating conflict, building opposing blocs step-by-step.
   */
  private escalateWorldWarStep(ww: ActiveWorldWar, alive: Nation[], curYear: number): boolean {
    const uncommitted = alive.filter((n) => !ww.participantIds.includes(n.id));
    if (uncommitted.length === 0) return false;

    const joinedA: Nation[] = [];
    const joinedB: Nation[] = [];
    const joinedMulti: Nation[] = [];

    // Score uncommitted nations by existing alliances/rivalries/proximity to current belligerents
    const scored = uncommitted
      .map((n) => {
        let sideAScore = 0;
        let sideBScore = 0;
        let minDist = Infinity;
        for (const aId of ww.blocAIds) {
          const rel = n.relations[aId];
          if (rel === 'ally') sideAScore += 3.0;
          else if (rel === 'trade') sideAScore += 1.0;
          else if (rel === 'war' || rel === 'rival') sideBScore += 2.2;
          const other = alive.find((x) => x.id === aId);
          if (other) minDist = Math.min(minDist, Math.hypot(n.centroidX - other.centroidX, n.centroidY - other.centroidY));
        }
        for (const bId of ww.blocBIds) {
          const rel = n.relations[bId];
          if (rel === 'ally') sideBScore += 3.0;
          else if (rel === 'trade') sideBScore += 1.0;
          else if (rel === 'war' || rel === 'rival') sideAScore += 2.2;
          const other = alive.find((x) => x.id === bId);
          if (other) minDist = Math.min(minDist, Math.hypot(n.centroidX - other.centroidX, n.centroidY - other.centroidY));
        }
        const urgency = Math.max(sideAScore, sideBScore) + (600 - Math.min(600, minDist)) / 240 + this.rng() * 1.2;
        return { nation: n, sideAScore, sideBScore, urgency };
      })
      .sort((x, y) => y.urgency - x.urgency);

    const pullCount = Math.min(scored.length, uncommitted.length >= 3 ? 2 : 1);
    for (let i = 0; i < pullCount; i++) {
      const entry = scored[i];
      const n = entry.nation;
      n.eraStatus = '戦乱';
      ww.participantIds.push(n.id);

      if (ww.mode === 'two_blocs') {
        // Keep blocs balanced while honoring alliances
        const preferA =
          entry.sideAScore > entry.sideBScore + 0.5
            ? true
            : entry.sideBScore > entry.sideAScore + 0.5
              ? false
              : ww.blocAIds.length <= ww.blocBIds.length;
        if (preferA) {
          ww.blocAIds.push(n.id);
          joinedA.push(n);
          for (const aId of ww.blocAIds) {
            if (aId === n.id) continue;
            const ally = alive.find((x) => x.id === aId);
            if (ally) {
              n.relations[ally.id] = 'ally';
              ally.relations[n.id] = 'ally';
            }
          }
          for (const bId of ww.blocBIds) {
            const foe = alive.find((x) => x.id === bId);
            if (foe) {
              n.relations[foe.id] = 'war';
              foe.relations[n.id] = 'war';
            }
          }
        } else {
          ww.blocBIds.push(n.id);
          joinedB.push(n);
          for (const bId of ww.blocBIds) {
            if (bId === n.id) continue;
            const ally = alive.find((x) => x.id === bId);
            if (ally) {
              n.relations[ally.id] = 'ally';
              ally.relations[n.id] = 'ally';
            }
          }
          for (const aId of ww.blocAIds) {
            const foe = alive.find((x) => x.id === aId);
            if (foe) {
              n.relations[foe.id] = 'war';
              foe.relations[n.id] = 'war';
            }
          }
        }
      } else {
        joinedMulti.push(n);
        for (const pId of ww.participantIds) {
          if (pId === n.id) continue;
          const foe = alive.find((x) => x.id === pId);
          if (foe) {
            n.relations[foe.id] = 'war';
            foe.relations[n.id] = 'war';
          }
        }
      }

      this.spawnEffect(n.centroidX, n.centroidY, '#a63429', `⚔ 参戦・動員`, 'battle', 64);
    }

    ww.escalationStepsDone++;
    const allJoined = [...joinedA, ...joinedB, ...joinedMulti];
    const joinedNames = allJoined.map((n) => n.name).join('・');
    const detailText =
      ww.mode === 'two_blocs'
        ? [
            joinedA.length > 0 ? `${joinedA.map((n) => n.name).join('・')}が${ww.blocAName}側で参戦` : '',
            joinedB.length > 0 ? `${joinedB.map((n) => n.name).join('・')}が${ww.blocBName}側で参戦` : '',
          ]
            .filter(Boolean)
            .join('し、さらに')
        : `${joinedNames}が独自に宣戦布告して戦局へ割り込んだ`;

    this.addEvent({
      year: curYear,
      category: 'war',
      title: `⚔ 【戦火拡大】${joinedNames}が参戦！紛争が周辺諸国へ連鎖`,
      description: `${ww.sparkNationAName}と${ww.sparkNationBName}の局地戦に同盟義務と国境の利害が連鎖し、${detailText}。参戦国は${ww.participantIds.length}か国に達し、大陸全体を巻き込む大戦の様相を呈してきた。`,
      nationIds: allJoined.map((n) => n.id),
      nationNames: allJoined.map((n) => n.name),
      x: allJoined[0].centroidX,
      y: allJoined[0].centroidY,
      importance: 2,
      tags: ['世界大戦', '戦火拡大', '同盟連鎖'],
    });

    return true;
  }

  /**
   * Scars a small contested borderland patch during intense World War battles.
   */
  private scarWarBattlefield(wx: number, wy: number, curYear: number): number {
    const { gridW, gridH, cellSize, biomes } = this.map;
    const cgx = Math.max(3, Math.min(gridW - 4, Math.floor(wx / cellSize)));
    const cgy = Math.max(3, Math.min(gridH - 4, Math.floor(wy / cellSize)));
    const r = 3;
    let scarred = 0;

    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > r * r) continue;
        const gx = cgx + dx;
        const gy = cgy + dy;
        const idx = gy * gridW + gx;
        const b = biomes[idx];
        if ((b === 'fertile_basin' || b === 'plains' || b === 'forest') && this.rng() < 0.45) {
          biomes[idx] = 'wasteland';
          scarred++;
        }
      }
    }

    if (scarred > 0) {
      repaintTerrainRegion(this.map, cgx, cgy, r + 1, 'war_scar', this.map.seed ^ (curYear * 17));
    }
    return scarred;
  }

  private annexWorldWarSwath(winner: Nation, loser: Nation, maxCells: number): number {
    const wIdx = this.nations.indexOf(winner);
    const lIdx = this.nations.indexOf(loser);
    if (wIdx === -1 || lIdx === -1 || !winner.alive || !loser.alive) return 0;

    const { gridW, gridH, owner } = this.map;
    // Collect frontier cells of loser adjacent to winner (or near winner's centroid if separated by sea)
    const frontier: number[] = [];
    for (let gy = 1; gy < gridH - 1; gy++) {
      const row = gy * gridW;
      for (let gx = 1; gx < gridW - 1; gx++) {
        const idx = row + gx;
        if (owner[idx] !== lIdx) continue;
        if (
          owner[idx - 1] === wIdx ||
          owner[idx + 1] === wIdx ||
          owner[idx - gridW] === wIdx ||
          owner[idx + gridW] === wIdx
        ) {
          frontier.push(idx);
        }
      }
    }

    let seedIdx = -1;
    if (frontier.length > 0) {
      seedIdx = pick(frontier, this.rng);
    } else {
      // Overseas amphibious invasion: find loser cell closest to winner centroid
      let bestDist = Infinity;
      const wgx = winner.centroidX / this.map.cellSize;
      const wgy = winner.centroidY / this.map.cellSize;
      for (let tries = 0; tries < 220; tries++) {
        const gx = Math.floor(this.rng() * gridW);
        const gy = Math.floor(this.rng() * gridH);
        const idx = gy * gridW + gx;
        if (owner[idx] !== lIdx) continue;
        const d = (gx - wgx) * (gx - wgx) + (gy - wgy) * (gy - wgy);
        if (d < bestDist) {
          bestDist = d;
          seedIdx = idx;
        }
      }
    }
    if (seedIdx === -1) return 0;

    // BFS flood-fill annexation from seedIdx for organic, dramatic border redrawing
    const queue: number[] = [seedIdx];
    const visited = new Set<number>([seedIdx]);
    let captured = 0;

    while (queue.length > 0 && captured < maxCells && loser.territoryCount > 12) {
      const cur = queue.shift()!;
      if (owner[cur] !== lIdx) continue;
      owner[cur] = wIdx;
      winner.territoryCount++;
      loser.territoryCount--;
      captured++;

      const cx = cur % gridW;
      const cy = Math.floor(cur / gridW);
      const neighbors = [
        cx > 0 ? cur - 1 : -1,
        cx < gridW - 1 ? cur + 1 : -1,
        cy > 0 ? cur - gridW : -1,
        cy < gridH - 1 ? cur + gridW : -1,
      ];
      for (const nb of neighbors) {
        if (nb >= 0 && !visited.has(nb) && owner[nb] === lIdx) {
          visited.add(nb);
          queue.push(nb);
        }
      }
    }

    if (captured > 0) {
      // Transfer any non-capital cities inside newly annexed cells
      for (const c of this.cities) {
        if (c.nationId === loser.id && owner[c.gy * gridW + c.gx] === wIdx) {
          c.nationId = winner.id;
          c.isCapital = false;
          loser.cityIds = loser.cityIds.filter((id) => id !== c.id);
          winner.cityIds.push(c.id);
        }
      }
      this.territoryDirty = true;
    }
    return captured;
  }

  private updateActiveWorldWar(curYear: number): void {
    const ww = this.activeWorldWar;
    if (!ww) return;

    const elapsed = Math.max(0, curYear - ww.startYear);
    ww.progress = Math.min(100, Math.round((elapsed / Math.max(16, ww.durationYears)) * 100));

    const alive = this.nations.filter((n) => n.alive);
    const aliveParticipants = alive.filter((n) => ww.participantIds.includes(n.id));
    if (aliveParticipants.length < 2) {
      this.resolveActiveWorldWar(curYear);
      return;
    }

    // Stage progression: spark -> escalation -> total_war -> climax
    if (ww.stage === 'spark') {
      // First tick: localized skirmish between the two spark nations, then begin escalation
      const a = aliveParticipants.find((n) => n.id === ww.sparkNationAId);
      const b = aliveParticipants.find((n) => n.id === ww.sparkNationBId);
      if (a && b) {
        const winner = a.militaryPower * (0.8 + this.rng() * 0.4) >= b.militaryPower * (0.8 + this.rng() * 0.4) ? a : b;
        const loser = winner === a ? b : a;
        const gained = this.annexWorldWarSwath(winner, loser, 18 + Math.floor(this.rng() * 18));
        ww.cellsShifted += gained;
        ww.warExhaustion = Math.min(100, ww.warExhaustion + 4);
      }
      if (elapsed >= 4) {
        ww.stage = 'escalation';
      }
      return;
    }

    if (ww.stage === 'escalation') {
      const targetParticipants = Math.min(alive.length, Math.max(4, Math.ceil(alive.length * 0.85)));
      if (ww.participantIds.length < targetParticipants && ww.escalationStepsDone < 3) {
        this.escalateWorldWarStep(ww, alive, curYear);
      }

      // Check if we've reached World War scale!
      const updatedParticipants = alive.filter((n) => ww.participantIds.includes(n.id));
      if (updatedParticipants.length >= targetParticipants || ww.escalationStepsDone >= 3 || elapsed >= 16) {
        ww.stage = 'total_war';
        ww.proclaimedGlobalYear = curYear;
        const blocANations = updatedParticipants.filter((n) => ww.blocAIds.includes(n.id));
        const blocBNations = updatedParticipants.filter((n) => ww.blocBIds.includes(n.id));
        if (ww.mode === 'two_blocs') {
          ww.blocAName = `${ww.sparkNationAName}枢軸同盟`;
          ww.blocBName = `${ww.sparkNationBName}協商連合`;
        }

        const desc =
          ww.mode === 'two_blocs'
            ? `「${ww.sparkCause}」に端を発した局地紛争は同盟網の連鎖で止められなくなり、ついに${ww.blocAName}（${blocANations.map((n) => n.name).join('・')}）と${ww.blocBName}（${blocBNations.map((n) => n.name).join('・')}）の全${updatedParticipants.length}か国が激突する「${ww.name}」へと発展した！`
            : `「${ww.sparkCause}」から広がった戦火により外交秩序が崩壊し、${updatedParticipants.map((n) => n.name).join('・')}ら全${updatedParticipants.length}か国が入り乱れる多極総力戦「${ww.name}」へ突入した！`;

        this.addEvent({
          year: curYear,
          category: 'war',
          title: `⚔ 【世界大戦へ発展】${ww.name}`,
          description: desc,
          nationIds: updatedParticipants.map((n) => n.id),
          nationNames: updatedParticipants.map((n) => n.name),
          x: ww.epicenterX,
          y: ww.epicenterY,
          importance: 3,
          highlighted: true,
          highlightReason: '世界大戦への全面発展',
          tags: ['世界大戦', '総力戦', '全面展開', ww.mode === 'two_blocs' ? '二大陣営' : '多極衝突'],
          dualNote:
            ww.mode === 'two_blocs'
              ? {
                  leftLabel: `${ww.blocAName}の総力戦宣言`,
                  leftText: `「局地戦の解決は潰えた。同盟の全戦力を結集し、大陸の新たな秩序を勝ち取る！」`,
                  rightLabel: `${ww.blocBName}の徹底抗戦`,
                  rightText: `「侵略と覇権の連鎖はここで断ち切る。全同盟国の総力で戦線を押し戻す！」`,
                }
              : {
                  leftLabel: '前線司令部の戦況報告',
                  leftText: `「四方八方が戦場だ。一進一退の攻防が大陸の地図を日々書き換えている！」`,
                  rightLabel: '歴史家の記録',
                  rightText: `「小さな火種から始まった戦いが、ついに大陸全土を呑み込む大戦となった。」`,
                },
        });
      }
    }

    // Active frontline battles (moderate during escalation, intense during total_war / climax)
    const isFullScale = ww.stage === 'total_war' || ww.stage === 'climax';
    const currentParticipants = alive.filter((n) => ww.participantIds.includes(n.id));
    const pairs: Array<[Nation, Nation]> = [];
    if (ww.mode === 'two_blocs') {
      const sideA = currentParticipants.filter((n) => ww.blocAIds.includes(n.id));
      const sideB = currentParticipants.filter((n) => ww.blocBIds.includes(n.id));
      if (sideA.length === 0 || sideB.length === 0) {
        this.resolveActiveWorldWar(curYear);
        return;
      }
      const fronts = isFullScale ? Math.min(3, Math.max(1, Math.min(sideA.length, sideB.length))) : 1;
      for (let i = 0; i < fronts; i++) {
        pairs.push([pick(sideA, this.rng), pick(sideB, this.rng)]);
      }
    } else {
      const fronts = isFullScale ? Math.min(3, Math.floor(currentParticipants.length / 2)) : 1;
      for (let i = 0; i < fronts; i++) {
        const a = pick(currentParticipants, this.rng);
        const others = currentParticipants.filter((x) => x.id !== a.id);
        if (others.length > 0) pairs.push([a, pick(others, this.rng)]);
      }
    }

    for (const [a, b] of pairs) {
      if (!a.alive || !b.alive) continue;
      const strA = a.militaryPower * (0.75 + this.rng() * 0.6) + a.techLevel * 0.35 + a.magicLevel * 0.25;
      const strB = b.militaryPower * (0.75 + this.rng() * 0.6) + b.techLevel * 0.35 + b.magicLevel * 0.25;
      const winner = strA >= strB ? a : b;
      const loser = winner === a ? b : a;
      const swath = isFullScale ? 44 + Math.floor(this.rng() * 64) : 22 + Math.floor(this.rng() * 24);
      const gained = this.annexWorldWarSwath(winner, loser, swath);
      ww.cellsShifted += gained;
      winner.warsWon++;
      loser.stability = Math.max(12, loser.stability - (isFullScale ? 4.5 : 2.5));
      winner.stability = Math.max(18, winner.stability - (isFullScale ? 1.8 : 0.8));

      // Real war casualties & exhaustion
      const lossA = Math.floor(a.population * (isFullScale ? 0.022 : 0.01));
      const lossB = Math.floor(b.population * (isFullScale ? 0.032 : 0.014));
      if (a.population > 400) {
        a.population = Math.max(350, a.population - lossA);
        ww.populationLost += lossA;
      }
      if (b.population > 400) {
        b.population = Math.max(350, b.population - lossB);
        ww.populationLost += lossB;
      }

      const fx = (winner.centroidX + loser.centroidX) * 0.5;
      const fy = (winner.centroidY + loser.centroidY) * 0.5;
      ww.frontlines.push({ x: fx, y: fy, color: winner.color });
      if (ww.frontlines.length > 6) ww.frontlines.shift();

      // Occasionally scar fiercely contested battlefields into wasteland
      if (isFullScale && gained > 25 && this.rng() < 0.38) {
        ww.scarredCells += this.scarWarBattlefield(fx, fy, curYear);
      }

      if (gained > 0 && this.rng() < 0.5) {
        this.spawnEffect(fx, fy, winner.color, `⚔ 戦線突破`, 'battle', 56);
      }
      if (loser.territoryCount < 26 && loser.alive) {
        this.collapseNation(loser, curYear, winner);
      }
    }

    ww.warExhaustion = Math.min(100, ww.warExhaustion + (isFullScale ? 9 + this.rng() * 6 : 5));

    if (ww.cellsShifted > 0) {
      this.recomputeCentroids();
      this.recomputeLandCoverage();
    }

    if (isFullScale && !ww.midpointTriggered && (ww.progress >= 55 || ww.warExhaustion >= 58)) {
      ww.midpointTriggered = true;
      ww.stage = 'climax';
      const heroNation = pick(currentParticipants, this.rng);
      const heroRival = currentParticipants.find((n) => n.id !== heroNation.id) ?? null;
      this.spawnNotablePerson(heroNation, heroRival, curYear, {
        roleOverride: pick(['英雄', '剣聖', '稀代の軍師', '量子魔導師'], this.rng),
        turningPoint: `「${ww.name}」の大決戦`,
        quiet: true,
      });

      this.addEvent({
        year: curYear,
        category: 'war',
        title: `【世界大戦・決戦期】${ww.name}、大陸各地で国境線が大きく変動`,
        description: `「${ww.sparkCause}」から始まった戦いは最大の山場を迎え、これまでに${ww.cellsShifted}区画以上の領土が激しく入れ替わった。戦争疲弊は${Math.round(ww.warExhaustion)}%に達し、諸国は決定的勝利か講和会議かの瀬戸際に立っている。`,
        nationIds: currentParticipants.slice(0, 6).map((n) => n.id),
        nationNames: currentParticipants.slice(0, 6).map((n) => n.name),
        x: ww.epicenterX,
        y: ww.epicenterY,
        importance: 3,
        highlighted: true,
        highlightReason: '世界大戦の決戦',
        tags: ['世界大戦', '決戦', '国境変動'],
      });
    }

    if (elapsed >= ww.durationYears || ww.warExhaustion >= 100) {
      this.resolveActiveWorldWar(curYear);
    }
  }

  private resolveActiveWorldWar(curYear: number): void {
    const ww = this.activeWorldWar;
    if (!ww) return;
    this.activeWorldWar = null;
    this.nextWorldWarEarliestYear = curYear + 560 + Math.floor(this.rng() * 340);

    const aliveParticipants = this.nations.filter((n) => n.alive && ww.participantIds.includes(n.id));
    let victors: Nation[] = [];
    let defeated: Nation[] = [];

    if (ww.mode === 'two_blocs') {
      const sideA = aliveParticipants.filter((n) => ww.blocAIds.includes(n.id));
      const sideB = aliveParticipants.filter((n) => ww.blocBIds.includes(n.id));
      const scoreA = sideA.reduce((s, n) => s + n.territoryCount + n.militaryPower * 3, 0);
      const scoreB = sideB.reduce((s, n) => s + n.territoryCount + n.militaryPower * 3, 0);
      if (scoreA >= scoreB) {
        victors = sideA;
        defeated = sideB;
      } else {
        victors = sideB;
        defeated = sideA;
      }
    } else {
      const sorted = [...aliveParticipants].sort(
        (a, b) => b.territoryCount + b.militaryPower * 3 - (a.territoryCount + a.militaryPower * 3)
      );
      const cut = Math.max(1, Math.ceil(sorted.length / 2));
      victors = sorted.slice(0, cut);
      defeated = sorted.slice(cut);
    }

    const endedByExhaustion = ww.warExhaustion >= 95 && victors.length > 0 && defeated.length > 0;
    const resolutionCause = endedByExhaustion ? '極限の戦争疲弊に伴う講和会議' : '戦勝陣営主導の講和条約';

    // Dramatic post-war treaty border redrawing: territorial concessions & potential partition
    let treatyCells = 0;
    const fallenNames: string[] = [];
    const newStates: string[] = [];

    for (const loser of defeated) {
      if (!loser.alive || victors.length === 0) continue;
      const victor = pick(victors, this.rng);
      const concessionScale = endedByExhaustion ? 0.28 : 0.42;
      const concession = Math.min(Math.floor(loser.territoryCount * concessionScale), 130 + Math.floor(this.rng() * 130));
      if (concession > 12) {
        treatyCells += this.annexWorldWarSwath(victor, loser, concession);
      }
      if (loser.territoryCount < 45 && loser.alive) {
        fallenNames.push(loser.name);
        this.collapseNation(loser, curYear, victor);
      } else if (loser.territoryCount > 320 && this.nations.filter((n) => n.alive).length < 11 && this.rng() < 0.6) {
        const partitioned = this.spawnSchismNation(loser, curYear, { emitEvent: false, hostileWar: false });
        if (partitioned) {
          newStates.push(partitioned.name);
        }
      }
    }

    ww.cellsShifted += treatyCells;

    // Leave a permanent battlefield monument / war ruin at the primary frontline as postwar aftermath
    const lastFront = ww.frontlines[ww.frontlines.length - 1] ?? { x: ww.epicenterX, y: ww.epicenterY };
    const fgx = Math.max(2, Math.min(this.map.gridW - 3, Math.floor(lastFront.x / this.map.cellSize)));
    const fgy = Math.max(2, Math.min(this.map.gridH - 3, Math.floor(lastFront.y / this.map.cellSize)));
    const shortWarName = ww.name.split(' — ')[0] ?? ww.name;
    const battlefieldName = `${shortWarName}・古戦場跡`;
    this.ruins.push({
      id: this.uid('war_ruin'),
      siteKind: 'ruin',
      name: battlefieldName,
      formerNationId: victors[0]?.id ?? 'war',
      formerNationName: `${ww.sparkNationAName}・${ww.sparkNationBName}`,
      formerGenre: 'historical',
      formerReligion: '戦没者鎮魂の碑',
      formerArtStyle: '戦後慰霊建築',
      formerMusicStyle: '鎮魂行進曲',
      foundedYear: ww.startYear,
      fallenYear: curYear,
      gx: fgx,
      gy: fgy,
      x: lastFront.x,
      y: lastFront.y,
      excavated: false,
      excavatedYear: null,
      excavatedByNationId: null,
      excavatedByNationName: null,
      relicTitle: null,
      bonusSummary: null,
      excavationProgress: 0,
      color: '#a63429',
    });

    // Establish postwar diplomatic order: victors cement alliances, defeated enter decline/rivalry
    for (const a of aliveParticipants) {
      if (!a.alive) continue;
      const isVictor = victors.some((v) => v.id === a.id);
      a.eraStatus = isVictor ? (endedByExhaustion ? '安定期' : '興隆') : '衰退';
      a.stability = Math.max(24, Math.min(86, isVictor ? a.stability + 8 : a.stability - 10));
      for (const b of aliveParticipants) {
        if (a.id === b.id || !b.alive) continue;
        const bothVictors = isVictor && victors.some((v) => v.id === b.id);
        if (bothVictors) {
          a.relations[b.id] = 'ally';
        } else if (a.relations[b.id] === 'war') {
          a.relations[b.id] = endedByExhaustion && this.rng() < 0.4 ? 'neutral' : 'rival';
        }
      }
    }

    this.recomputeCentroids();
    this.recomputeLandCoverage();
    this.territoryDirty = true;

    const victorText = victors.length > 0 ? victors.map((n) => n.name).join('・') : '生き残った諸国';
    const extraParts: string[] = [];
    if (ww.populationLost >= 100) extraParts.push(`約${Math.round(ww.populationLost).toLocaleString()}の犠牲`);
    if (ww.scarredCells > 0) extraParts.push(`${ww.scarredCells}区画の戦災荒野`);
    if (fallenNames.length > 0) extraParts.push(`${fallenNames.join('・')}の滅亡`);
    if (newStates.length > 0) extraParts.push(`戦後分割による新国家「${newStates.join('・')}」の独立`);
    const aftermathLine =
      extraParts.length > 0
        ? ` 戦後には${extraParts.join('・')}と「${battlefieldName}」が残され、新たな同盟秩序が幕を開けた。`
        : ` 激戦地には「${battlefieldName}」が刻まれ、戦後秩序が幕を開けた。`;

    this.addEvent({
      year: curYear,
      category: 'war',
      title: `🕊 【世界大戦終結・戦後秩序】${ww.name}が講和で閉幕`,
      description: `「${ww.sparkCause}」を火種に${Math.max(4, curYear - ww.startYear)}年間続いた「${ww.name}」が${resolutionCause}によってついに終結。戦勝陣営（${victorText}）のもとで計${ww.cellsShifted}区画もの国境線が塗り替えられた。${aftermathLine}`,
      nationIds: [...victors, ...defeated].slice(0, 6).map((n) => n.id),
      nationNames: [...victors, ...defeated].slice(0, 6).map((n) => n.name),
      x: lastFront.x,
      y: lastFront.y,
      importance: 3,
      highlighted: true,
      highlightReason: '世界大戦の終結・戦後秩序',
      tags: ['世界大戦', '終結', '講和', '国境再編', '戦後秩序'],
      dualNote: {
        leftLabel: '戦勝諸国の講和宣言',
        leftText: `「長き戦火は終わった。新たに引かれた国境線と戦後同盟こそ、流された血の代償であり新時代の平和の礎だ！」`,
        rightLabel: '敗戦・戦災地域の嘆き',
        rightText: `「地図の上の線は一夜で書き換わったが、荒廃した故郷と失われた世代の傷跡は容易に癒えはしない……」`,
      },
    });

    this.spawnEffect(lastFront.x, lastFront.y, '#d4a64a', '🕊 大戦終結・戦後秩序', 'golden', 95);
  }

  private classifyHighlight(input: Omit<ChronicleEvent, 'id'>): { highlighted: boolean; reason?: string } {
    if (input.highlighted) {
      return { highlighted: true, reason: input.highlightReason ?? '歴史的ハイライト' };
    }
    const title = input.title;
    const tags = input.tags ?? [];

    if (input.category === 'world_era') {
      return { highlighted: true, reason: '時代の転換点' };
    }
    if (input.category === 'global_crisis') {
      return { highlighted: true, reason: '世界的脅威・共闘' };
    }
    if (
      tags.includes('天変地異') ||
      tags.includes('地形変動') ||
      title.includes('天変地異') ||
      title.includes('隕石') ||
      title.includes('大噴火') ||
      title.includes('大洪水') ||
      title.includes('大地震')
    ) {
      return { highlighted: true, reason: '天変地異' };
    }
    if (title.includes('滅亡') || tags.includes('滅亡')) {
      return { highlighted: true, reason: '王朝の滅亡' };
    }
    if (title.includes('国家統合') || tags.includes('国家統合') || title.includes('統一帝国')) {
      return { highlighted: true, reason: '国家統合' };
    }
    if (
      input.category === 'growth' &&
      (title.includes('建国') || title.includes('原初集落が誕生') || title.includes('五千年の大河'))
    ) {
      return {
        highlighted: true,
        reason: title.includes('五千年の大河') ? '五千年の結実' : '王朝の建国',
      };
    }
    if (
      input.category === 'revolution_decline' &&
      (input.importance >= 3 || title.includes('独立') || title.includes('分裂') || title.includes('革命'))
    ) {
      return { highlighted: true, reason: '分裂・独立革命' };
    }
    if (
      input.category === 'war' &&
      (input.importance >= 2 ||
        title.includes('全面戦争') ||
        title.includes('大戦') ||
        title.includes('開戦') ||
        title.includes('大逆転') ||
        title.includes('陥落'))
    ) {
      return { highlighted: true, reason: '大戦・激戦' };
    }
    if (
      input.category === 'diplomacy' &&
      (title.includes('停戦') || title.includes('講和') || title.includes('和平'))
    ) {
      return { highlighted: true, reason: '大戦の終結・講和' };
    }
    if (tags.includes('神の奇跡')) {
      return { highlighted: true, reason: '神の奇跡' };
    }
    return { highlighted: false };
  }

  private addEvent(input: Omit<ChronicleEvent, 'id'>): void {
    const hl = this.classifyHighlight(input);
    const ev: ChronicleEvent = {
      id: this.uid('ev'),
      ...input,
      highlighted: hl.highlighted,
      highlightReason: hl.reason,
    };
    if (
      ev.category === 'industry_primary' ||
      ev.category === 'industry_secondary' ||
      ev.category === 'industry_tertiary' ||
      ev.category === 'industry_quaternary'
    ) {
      this.industryEventCount++;
    }
    this.events.unshift(ev);
    if (this.events.length > 1400) {
      // Drop the oldest non-highlighted event first so major highlights remain preserved
      let dropIdx = -1;
      for (let i = this.events.length - 1; i >= 0; i--) {
        if (!this.events[i].highlighted) {
          dropIdx = i;
          break;
        }
      }
      if (dropIdx >= 0) {
        this.events.splice(dropIdx, 1);
      } else {
        this.events.length = 1400;
      }
    }
    this.onMajorEvent?.(ev);
  }

  private spawnEffect(
    x: number,
    y: number,
    color: string,
    label: string,
    kind: MapEffect['kind'],
    maxRadius: number
  ): void {
    this.effects.push({
      id: this.uid('fx'),
      x,
      y,
      color,
      label,
      age: 0,
      maxAge: 2.8,
      maxRadius,
      kind,
    });
    if (this.effects.length > 32) {
      this.effects.shift();
    }
  }

  // ============================================================================
  // Megastructure (巨大建造物) Lifecycle: Construction, Episodes, Ruination & Collapse
  // ============================================================================

  private registerMegastructure(
    nation: Nation,
    name: string,
    cityName: string,
    curYear: number,
    categoryLabel: string,
    architectNote: string,
    foundingDesc: string
  ): Megastructure | null {
    const visibleCount = this.megastructures.filter((m) => m.status !== 'destroyed').length;
    if (visibleCount >= 18) return null;

    const { gridW, gridH, cellSize, biomes, owner } = this.map;
    const nIdx = this.nations.indexOf(nation);
    const anchorCity =
      this.cities.find((c) => c.nationId === nation.id && c.name === cityName) ??
      this.cities.find((c) => c.id === nation.capitalId) ??
      this.cities.find((c) => c.nationId === nation.id);

    const baseGx = anchorCity
      ? anchorCity.gx
      : Math.max(4, Math.min(gridW - 5, Math.floor(nation.centroidX / cellSize)));
    const baseGy = anchorCity
      ? anchorCity.gy
      : Math.max(4, Math.min(gridH - 5, Math.floor(nation.centroidY / cellSize)));

    // Pick a nearby land tile slightly offset from the capital so both icons stay clearly clickable
    let gx = baseGx;
    let gy = baseGy;
    for (let tries = 0; tries < 40; tries++) {
      const ang = this.rng() * Math.PI * 2;
      const dist = 3.5 + this.rng() * (tries < 20 ? 5.5 : 10);
      const cx = Math.max(4, Math.min(gridW - 5, Math.round(baseGx + Math.cos(ang) * dist)));
      const cy = Math.max(4, Math.min(gridH - 5, Math.round(baseGy + Math.sin(ang) * dist)));
      const idx = cy * gridW + cx;
      if (!isLandBiome(biomes[idx])) continue;
      if (tries < 24 && nIdx >= 0 && owner[idx] !== nIdx) continue;
      if (this.megastructures.some((m) => m.status !== 'destroyed' && Math.hypot(m.gx - cx, m.gy - cy) < 6)) continue;
      if (this.cities.some((c) => c.isCapital && Math.hypot(c.gx - cx, c.gy - cy) < 2.8)) continue;
      gx = cx;
      gy = cy;
      break;
    }

    const x = (gx + 0.5) * cellSize;
    const y = (gy + 0.5) * cellSize;
    const mega: Megastructure = {
      id: this.uid('mega'),
      name,
      categoryLabel,
      nationId: nation.id,
      nationName: nation.name,
      cityName,
      gx,
      gy,
      x,
      y,
      builtYear: curYear,
      status: 'standing',
      ruinedYear: null,
      destroyedYear: null,
      fateSummary: null,
      architectNote,
      color: nation.color,
      episodes: [
        {
          year: curYear,
          title: '世紀の竣工・落成式',
          text: foundingDesc,
        },
      ],
    };

    this.megastructures.push(mega);
    return mega;
  }

  private applyMegastructureFate(
    mega: Megastructure,
    fate: 'ruined' | 'destroyed',
    curYear: number,
    causeLabel: string,
    detailText: string
  ): void {
    if (mega.status === 'destroyed') return;
    if (fate === 'ruined' && mega.status === 'ruined') return;

    const ownerNation = this.nations.find((n) => n.id === mega.nationId);
    const nationIds = ownerNation ? [ownerNation.id] : [];
    const nationNames = ownerNation ? [ownerNation.name] : [mega.nationName];

    if (fate === 'ruined') {
      mega.status = 'ruined';
      mega.ruinedYear = curYear;
      mega.fateSummary = `${causeLabel}により本来の機能は失われたが、壮麗な骨格は古代遺跡として地図に刻まれ続けている。`;
      mega.episodes.push({
        year: curYear,
        title: `遺跡化（${causeLabel}）`,
        text: detailText,
      });

      this.addEvent({
        year: curYear,
        category: 'tragedy_comedy',
        title: `【巨大建造物の遺跡化】「${mega.name}」が${causeLabel}を経て遺跡として残る`,
        description: `${detailText} かつての威容は苔と風雪に包まれ、旅人と歴史家が訪れる壮麗な遺跡へと姿を変えた。`,
        nationIds,
        nationNames,
        x: mega.x,
        y: mega.y,
        importance: 3,
        tags: ['巨大建造物', '遺跡化', '世界遺産', mega.name],
        dualNote: {
          leftLabel: '遺跡を訪れた旅人',
          leftText: '「崩れかけた柱とアーチの合間から差し込む光が美しい……往時の栄華が今なお息づいているようだ。」',
          rightLabel: '後世の歴史家',
          rightText: '「完全には滅びず遺跡として残ったことこそ、この建造物が大陸の記憶に刻まれた証である。」',
        },
      });
      this.spawnEffect(mega.x, mega.y, '#8f7d64', `${mega.name} 遺跡化`, 'ripple', 68);
    } else {
      mega.status = 'destroyed';
      mega.destroyedYear = curYear;
      mega.fateSummary = `${causeLabel}によって完全崩壊し、地図上からその姿を消した。`;
      mega.episodes.push({
        year: curYear,
        title: `完全崩壊（${causeLabel}）`,
        text: detailText,
      });

      this.addEvent({
        year: curYear,
        category: 'tragedy_comedy',
        title: `【巨大建造物の完全崩壊】「${mega.name}」が${causeLabel}により完全崩壊！`,
        description: `${detailText} 礎石すら残らぬ完全崩壊となり、かつて空を貫いた大建造物は地図上から完全に姿を消した。`,
        nationIds,
        nationNames,
        x: mega.x,
        y: mega.y,
        importance: 3,
        tags: ['巨大建造物', '完全崩壊', '喪失', mega.name],
        dualNote: {
          leftLabel: '現場を見届けた市民',
          leftText: '「轟音とともに大地が揺れ、誇りだった大建造物が砂塵の中へ消えてしまった……信じられない。」',
          rightLabel: '年代記の記録者',
          rightText: '「どれほど壮大な石造の奇跡も永遠ではない。その姿は今や絵図と伝承の中にのみ生き続ける。」',
        },
      });
      this.spawnEffect(mega.x, mega.y, '#a63429', `${mega.name} 完全崩壊`, 'crisis', 76);
    }
  }

  private handleMegastructuresOnNationCollapse(
    nation: Nation,
    conqueror: Nation | null,
    curYear: number
  ): void {
    const owned = this.megastructures.filter((m) => m.nationId === nation.id && m.status === 'standing');
    for (const mega of owned) {
      const destroyed = this.rng() < 0.28;
      if (destroyed) {
        const cause = conqueror ? `${conqueror.name}との最終攻城戦` : `${nation.name}崩壊時の大火災`;
        const detail = conqueror
          ? `${nation.name}滅亡の混乱と${conqueror.name}の攻城戦に巻き込まれ、「${mega.name}」は激戦の果てに完全崩壊した。`
          : `${nation.name}の崩壊に伴う内乱と大火によって、「${mega.name}」は修復不能のまま完全崩壊した。`;
        this.applyMegastructureFate(mega, 'destroyed', curYear, cause, detail);
      } else {
        const cause = `${nation.name}の滅亡と放棄`;
        const detail = `${nation.name}が歴史の舞台から去った後、「${mega.name}」は維持する民を失い、静かに風化して壮麗な遺跡となった。`;
        this.applyMegastructureFate(mega, 'ruined', curYear, cause, detail);
      }
    }
  }

  private handleMegastructuresOnCataclysm(
    centerGx: number,
    centerGy: number,
    radiusCells: number,
    visual: string,
    curYear: number
  ): void {
    if (visual === 'grand_magic_forest') return;
    const causeMap: Record<string, string> = {
      meteor: '隕石衝突',
      nuke: '超兵器爆発',
      volcano: '巨大火山噴火',
      earthquake: '大陸規模の大地震',
      flood: '大洪水',
      grand_magic_lake: '大魔導災害',
      grand_magic_mountain: '大魔導地殻変動',
    };
    const cause = causeMap[visual] ?? '大天変地異';
    const lethalVisual = visual === 'nuke' || visual === 'meteor' || visual === 'volcano';

    for (const mega of this.megastructures) {
      if (mega.status === 'destroyed') continue;
      const d = Math.hypot(mega.gx - centerGx, mega.gy - centerGy);
      if (d > radiusCells + 4) continue;

      if (mega.status === 'ruined' || lethalVisual || this.rng() < 0.45) {
        this.applyMegastructureFate(
          mega,
          'destroyed',
          curYear,
          cause,
          `${cause}の直撃を受けた「${mega.name}」は衝撃に耐えきれず、瓦礫の山となって完全崩壊した。`
        );
      } else {
        this.applyMegastructureFate(
          mega,
          'ruined',
          curYear,
          cause,
          `${cause}の激しい余波で「${mega.name}」の上部構造が崩落し、壮大な遺跡として残されることとなった。`
        );
      }
    }
  }

  private updateMegastructures(aliveNations: Nation[], curYear: number): void {
    const visible = this.megastructures.filter((m) => m.status !== 'destroyed');
    if (visible.length === 0) return;

    const mega = pick(visible, this.rng);
    const age = curYear - mega.builtYear;
    const ownerNation = aliveNations.find((n) => n.id === mega.nationId) ?? null;

    if (mega.status === 'standing') {
      const stressed = !ownerNation || ownerNation.eraStatus === '戦乱' || ownerNation.eraStatus === '衰退';
      const fateChance = age < 120 ? 0.02 : stressed ? 0.16 : 0.08;

      if (this.rng() < fateChance) {
        if (this.rng() < 0.34) {
          const cause = pick(['構造疲労と大崩落', '戦乱の砲撃と大火', '地盤沈下と大地震'], this.rng);
          this.applyMegastructureFate(
            mega,
            'destroyed',
            curYear,
            cause,
            `築${age}年を迎えた「${mega.name}」は、${cause}により一夜にして完全崩壊を遂げた。`
          );
        } else {
          const cause = pick(['歳月による風化と維持放棄', '戦火による半壊', '時代変遷に伴う閉鎖'], this.rng);
          this.applyMegastructureFate(
            mega,
            'ruined',
            curYear,
            cause,
            `築${age}年を刻んだ「${mega.name}」は、${cause}を経て壮大な遺跡へと姿を変えた。`
          );
        }
        return;
      }

      // Otherwise occasionally record a living historical episode on this monument
      if (this.rng() < 0.22 && mega.episodes.length < 8) {
        const ep = pick(
          [
            {
              title: '大修復と黄金の祝祭',
              text: `${mega.nationName}の職人たちが総力を挙げて「${mega.name}」を改修。落成記念の大祭には大陸各地から巡礼者と楽師が集った。`,
            },
            {
              title: '学者たちの巡礼地',
              text: `「${mega.name}」の驚異的な構造を学ぶため、異国の建築家や魔導技師がスケッチ帳を手に訪れる名所となった。`,
            },
            {
              title: '不朽の叙事詩の舞台',
              text: `夕陽に照らされる「${mega.name}」を詠んだ長編詩が大流行し、${mega.cityName}の象徴として語り継がれるようになった。`,
            },
          ],
          this.rng
        );
        mega.episodes.push({ year: curYear, title: ep.title, text: ep.text });
      }
    } else if (mega.status === 'ruined') {
      const ruinedAge = curYear - (mega.ruinedYear ?? mega.builtYear);
      if (ruinedAge >= 260 && this.rng() < 0.12) {
        this.applyMegastructureFate(
          mega,
          'destroyed',
          curYear,
          '幾世紀もの風化と最終崩落',
          `遺跡として${ruinedAge}年間たたずみ続けた「${mega.name}」の残存アーチがついに崩れ落ち、完全崩壊して大地へ還った。`
        );
      } else if (this.rng() < 0.16 && mega.episodes.length < 8) {
        mega.episodes.push({
          year: curYear,
          title: '古代遺跡としての再発見',
          text: `後世の考古学者と画家の調査隊が「${mega.name}」の遺跡を実測し、失われた建築技術の精密な復元図を書き残した。`,
        });
      }
    }
  }

  public triggerMegastructureBuild(): boolean {
    const aliveNations = this.nations.filter((n) => n.alive);
    if (aliveNations.length === 0) return false;
    const nation = pick(aliveNations, this.rng);
    const cap = this.cities.find((c) => c.id === nation.capitalId) ?? this.cities.find((c) => c.nationId === nation.id);
    const cityName = cap?.name ?? `${nation.name}首都`;
    const curYear = Math.floor(this.year);
    const wonder = pick(
      [
        '螺旋状に雲を貫く白亜の大尖塔',
        '夏至の光が祭壇を射抜く光学ステンドグラス大聖堂',
        '囁き声が最上段まで響く黄金比の音響大円形劇場',
        '密林を貫き春分の光を導く巨石階段ピラミッド大天文台',
        '釘を一本も使わず組み上げられた朱塗りの九重木造大楼閣',
      ],
      this.rng
    );
    const desc = `構造力学の極限に挑んだ世紀の大事業「${wonder}」がついに${cityName}近郊で完成し、大陸各地から旅人と建築家が巡礼のように訪れている。`;
    const built = this.registerMegastructure(
      nation,
      wonder,
      cityName,
      curYear,
      '巨大建造物・世界遺産',
      '石と鉄と光の均衡を極めれば、重力すら我らの味方となる。千年後にもこの姿は残ろう！',
      desc
    );
    if (!built) return false;
    this.addEvent({
      year: curYear,
      category: 'academia_culture',
      title: `【建築の奇跡】${nation.name}の${cityName}に「${wonder}」が竣工！`,
      description: desc,
      nationIds: [nation.id],
      nationNames: [nation.name],
      x: built.x,
      y: built.y,
      importance: 3,
      tags: ['建築', '巨大建造物', 'メガストラクチャー', '世界遺産'],
    });
    this.spawnEffect(built.x, built.y, '#b5862e', '巨大建造物竣工', 'golden', 66);
    return true;
  }

  public triggerMegastructureFate(fate?: 'ruined' | 'destroyed'): boolean {
    const curYear = Math.floor(this.year);
    const targetFate = fate ?? (this.rng() < 0.6 ? 'ruined' : 'destroyed');
    const candidate =
      targetFate === 'ruined'
        ? this.megastructures.find((m) => m.status === 'standing')
        : this.megastructures.find((m) => m.status === 'standing' || m.status === 'ruined');
    if (!candidate) return false;
    if (targetFate === 'ruined') {
      this.applyMegastructureFate(
        candidate,
        'ruined',
        curYear,
        '戦火と歳月の風化',
        `激動の時代を経た「${candidate.name}」は上部構造を失い、荘厳な遺跡として大地に残されることとなった。`
      );
    } else {
      this.applyMegastructureFate(
        candidate,
        'destroyed',
        curYear,
        '大地震と完全崩壊',
        `未曾有の地殻変動と構造崩壊が「${candidate.name}」を襲い、ついに跡形もなく完全崩壊した。`
      );
    }
    return true;
  }

  private findLegendSiteTile(
    nation: Nation,
    preferredBiomes: BiomeType[]
  ): { gx: number; gy: number; biome: BiomeType } {
    const { gridW, gridH, cellSize, biomes, owner } = this.map;
    const nIdx = this.nations.indexOf(nation);
    const cap =
      this.cities.find((c) => c.id === nation.capitalId) ??
      this.cities.find((c) => c.nationId === nation.id);
    const baseGx = cap
      ? cap.gx
      : Math.max(4, Math.min(gridW - 5, Math.floor(nation.centroidX / cellSize)));
    const baseGy = cap
      ? cap.gy
      : Math.max(4, Math.min(gridH - 5, Math.floor(nation.centroidY / cellSize)));

    const preferredSet = new Set<BiomeType>(preferredBiomes);
    const isTooClose = (cx: number, cy: number): boolean =>
      this.ruins.some((r) => Math.hypot(r.gx - cx, r.gy - cy) < 8) ||
      this.cities.some((c) => c.isCapital && Math.hypot(c.gx - cx, c.gy - cy) < 4);

    // Pass 1: Preferred biome near triggering nation (in or adjacent to territory)
    for (let tries = 0; tries < 70; tries++) {
      const ang = this.rng() * Math.PI * 2;
      const dist = 4 + this.rng() * (tries < 35 ? 16 : 32);
      const cx = Math.max(4, Math.min(gridW - 5, Math.round(baseGx + Math.cos(ang) * dist)));
      const cy = Math.max(4, Math.min(gridH - 5, Math.round(baseGy + Math.sin(ang) * dist)));
      const idx = cy * gridW + cx;
      const b = biomes[idx];
      if (!isLandBiome(b)) continue;
      if (!preferredSet.has(b)) continue;
      if (tries < 25 && nIdx >= 0 && owner[idx] !== nIdx && owner[idx] !== -1) continue;
      if (isTooClose(cx, cy)) continue;
      return { gx: cx, gy: cy, biome: b };
    }

    // Pass 2: Any land tile near triggering nation
    for (let tries = 0; tries < 50; tries++) {
      const ang = this.rng() * Math.PI * 2;
      const dist = 4 + this.rng() * 14;
      const cx = Math.max(4, Math.min(gridW - 5, Math.round(baseGx + Math.cos(ang) * dist)));
      const cy = Math.max(4, Math.min(gridH - 5, Math.round(baseGy + Math.sin(ang) * dist)));
      const idx = cy * gridW + cx;
      const b = biomes[idx];
      if (!isLandBiome(b)) continue;
      if (isTooClose(cx, cy)) continue;
      return { gx: cx, gy: cy, biome: b };
    }

    const fallbackBiome = biomes[baseGy * gridW + baseGx] ?? 'plains';
    return { gx: baseGx, gy: baseGy, biome: isLandBiome(fallbackBiome) ? fallbackBiome : 'plains' };
  }

  public triggerLegendEvent(templateId?: string, forcedNation?: Nation, forcedYear?: number): boolean {
    const aliveNations = this.nations.filter((n) => n.alive);
    if (aliveNations.length === 0) return false;

    const curYear = forcedYear ?? Math.floor(this.year);
    const nation = forcedNation && forcedNation.alive ? forcedNation : pick(aliveNations, this.rng);
    const rival = this.findPrimaryRival(nation);
    const tmpl = pickLegendTemplate(curYear, this.usedLegendIds, this.rng, templateId);
    if (!tmpl) return false;

    const spot = this.findLegendSiteTile(nation, tmpl.preferredBiomes);
    const biomeLabel = BIOME_LABELS_JA[spot.biome] ?? '辺境の地';
    const cap =
      this.cities.find((c) => c.id === nation.capitalId) ??
      this.cities.find((c) => c.nationId === nation.id);
    const cityName = cap?.name ?? `${nation.name}首都`;
    const eraName = this.currentWorldEraName || getWorldEraName(curYear, this.eraPhaseBoundaries);

    const built = tmpl.build({
      nation,
      rivalName: rival?.name ?? '周辺諸国',
      cityName,
      biomeLabel,
      year: curYear,
      eraName,
      rng: this.rng,
    });

    this.usedLegendIds.add(tmpl.id);
    this.legendEventsCount++;

    // Apply subtle stat bonuses from the legend
    if (built.statBoost.culture) nation.cultureLevel = Math.min(999, nation.cultureLevel + built.statBoost.culture);
    if (built.statBoost.magic) nation.magicLevel = Math.min(999, nation.magicLevel + built.statBoost.magic);
    if (built.statBoost.tech) nation.techLevel = Math.min(999, nation.techLevel + built.statBoost.tech);
    if (built.statBoost.military) nation.militaryPower = Math.min(999, nation.militaryPower + built.statBoost.military);
    if (built.statBoost.economy) nation.economyLevel = Math.min(999, nation.economyLevel + built.statBoost.economy);
    if (built.statBoost.politics) nation.politicsLevel = Math.min(999, nation.politicsLevel + built.statBoost.politics);
    if (built.statBoost.stability) {
      nation.stability = Math.max(15, Math.min(98, nation.stability + built.statBoost.stability));
    }

    const wx = (spot.gx + 0.5) * this.map.cellSize;
    const wy = (spot.gy + 0.5) * this.map.cellSize;

    // Spawn the corresponding monument or ruin on the world map (up to 24 active legend landmarks)
    const legendSitesCount = this.ruins.filter(
      (r) => r.siteKind === 'legend_monument' || r.siteKind === 'legend_ruin'
    ).length;
    let spawnedSite: AncientRuin | null = null;
    if (legendSitesCount < 24) {
      spawnedSite = {
        id: this.uid('leg'),
        siteKind: tmpl.siteKind,
        name: built.siteName,
        formerNationId: nation.id,
        formerNationName: nation.name,
        formerGenre: nation.genre,
        formerReligion: nation.religion,
        formerArtStyle: nation.artStyle,
        formerMusicStyle: nation.musicStyle,
        foundedYear: curYear,
        fallenYear: curYear,
        gx: spot.gx,
        gy: spot.gy,
        x: wx,
        y: wy,
        excavated: false,
        excavatedYear: null,
        excavatedByNationId: null,
        excavatedByNationName: null,
        relicTitle: null,
        bonusSummary: null,
        excavationProgress: 0,
        color: built.color,
        legendCategoryLabel: built.categoryLabel,
        legendEraName: eraName,
        legendOriginStory: built.siteOriginStory,
        legendQuote: built.siteQuote,
        legendTag: built.legendTag,
        ...(built.sealedThreat
          ? {
              sealedThreat: {
                ...built.sealedThreat,
                sealedYear: curYear,
              },
            }
          : {}),
      };
      this.ruins.push(spawnedSite);
    }

    this.addEvent({
      year: curYear,
      category: 'folklore_occult',
      title: built.title,
      description: built.description,
      nationIds: [nation.id],
      nationNames: [nation.name],
      x: wx,
      y: wy,
      importance: built.importance,
      highlighted: built.highlighted,
      tags: built.tags,
      dualNote: built.dualNote,
    });

    if (spawnedSite && this.events.length > 0) {
      spawnedSite.legendEventId = this.events[0].id;
    }

    this.spawnEffect(wx, wy, built.effect.color, built.effect.label, built.effect.kind, built.effect.radius);
    return true;
  }
}

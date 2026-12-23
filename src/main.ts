import { buildAivisUserDictImportPayload } from './aivisUserDict';
import {
  AtlasAudio,
  isChibiTtsSupported,
  isValidChibiTone,
  isValidChibiVoice,
  isValidGoogleCloudVoice,
  isValidNarrationPreset,
  isValidTtsEngine,
} from './audio';
import { loadSetting, saveSetting } from './platform';
import { AtlasRenderer, type AtlasSprites } from './renderer';
import { MAX_YEAR, WorldSimulation } from './simulation';
import {
  ALL_EVENT_CATEGORIES,
  EVENT_CATEGORY_COLORS,
  EVENT_FILTER_GROUPS,
  FONT_SIZE_SCALED_VALUES,
  FONT_SIZE_SCALE_MAP,
  GRAPH_METRICS_ORDER,
  categoriesForFilterGroups,
  isValidFontSizeSetting,
  matchesEventFilter,
  type AivisSpeechSpeakerSelection,
  type AivisSpeechUserAdjustments,
  type AutoFocusViewportInsets,
  type ChibiTtsToneId,
  type ChibiTtsVoiceId,
  type ChronicleEvent,
  type DivineMiracleChoice,
  type EventCategory,
  type EventFilterGroupId,
  type FocusTarget,
  type FontSizeSetting,
  type GoogleCloudVoiceSelection,
  type GraphMetric,
  type MiracleTarget,
  type NarrationSpotlight,
  type NarrationVoicePresetId,
  type PastWorldRecord,
  type SpeedSetting,
  type TtsEngineId,
} from './types';
import { AtlasUI } from './ui';
import { WORLD_ERA_TEMPLATES } from './worldEras';
import { generateWorldMap } from './worldGen';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function makeFreshSeed(): number {
  return ((Math.floor(Math.random() * 0x7fffffff) ^ Date.now()) >>> 0) || 123456;
}

const PAST_WORLDS_STORAGE_KEY = 'past_worlds_v1';
const MAX_PAST_WORLDS = 12;

function formatSavedTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function buildPastWorldRecord(s: WorldSimulation): PastWorldRecord {
  const finalYear = Math.floor(s.year);
  const topNations = [...s.nations]
    .sort((a, b) => {
      const durA = (a.fallenYear ?? finalYear) - a.foundedYear;
      const durB = (b.fallenYear ?? finalYear) - b.foundedYear;
      return Number(b.alive) - Number(a.alive) || b.population - a.population || durB - durA;
    })
    .slice(0, 5)
    .map((n) => ({
      name: n.name,
      archetypeLabel: n.archetypeLabel,
      foundedYear: n.foundedYear,
      fallenYear: n.fallenYear,
      alive: n.alive,
      population: Math.round(n.population),
      color: n.borderColor,
    }));

  const topHeroes = [...s.people]
    .sort((a, b) => b.fame - a.fame)
    .slice(0, 4)
    .map((p) => ({
      name: p.name,
      title: p.title,
      role: p.role,
      nationName: p.nationName,
      fame: Math.round(p.fame),
      birthYear: p.birthYear,
      deathYear: p.deathYear,
    }));

  const highlightPool = s.events.filter((e) => e.highlighted || e.importance >= 3);
  const pickedEvents = (highlightPool.length >= 4 ? highlightPool : s.events).slice(0, 10);
  const highlights = pickedEvents.map((e) => ({
    year: e.year,
    category: e.category,
    title: e.title,
    description: e.description.length > 110 ? `${e.description.slice(0, 109)}…` : e.description,
  }));

  return {
    id: `world_${s.map.seed}`,
    worldName: s.worldName,
    seed: s.map.seed,
    savedAt: formatSavedTimestamp(new Date()),
    finalYear,
    completed5000: s.finished || finalYear >= MAX_YEAR,
    finalEraName: s.currentWorldEraName,
    totalNations: s.nations.length,
    aliveNations: s.nations.filter((n) => n.alive).length,
    totalEvents: s.events.length,
    totalHeroes: s.people.length,
    worldWarsCount: s.worldWarsCount,
    crisesResolvedCount: s.crisesResolvedCount,
    topNations,
    topHeroes,
    highlights,
  };
}

async function boot(): Promise<void> {
  // Wait briefly for offline fonts
  if (document.fonts?.ready) {
    await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 400))]);
  }

  // Load generated raster atlas assets in parallel
  const [parchment, compass, capital, fantasy, scifi, hero, megastructure, megastructureRuin] = await Promise.all([
    loadImage('assets/textures/parchment_tile.png'),
    loadImage('assets/sprites/compass_rose.png'),
    loadImage('assets/sprites/icon_capital.png'),
    loadImage('assets/sprites/icon_fantasy.png'),
    loadImage('assets/sprites/icon_scifi.png'),
    loadImage('assets/sprites/icon_hero.png'),
    loadImage('assets/sprites/icon_megastructure.png'),
    loadImage('assets/sprites/icon_megastructure_ruin.png'),
  ]);

  const sprites: AtlasSprites = {
    parchment,
    compass,
    capital,
    fantasy,
    scifi,
    hero,
    megastructure,
    megastructureRuin,
  };
  const canvas = document.getElementById('map-canvas') as HTMLCanvasElement;
  const renderer = new AtlasRenderer(canvas, sprites);
  const audio = new AtlasAudio();

  const DEFAULT_SPEED = 0.25;
  const VALID_SAVED_SPEEDS = new Set<number>([0.05, 0.07, 0.1, 0.25, 0.5, 1, 2, 5, 10]);
  let screen: 'title' | 'playing' | 'gameover' = 'title';
  let speed = DEFAULT_SPEED;
  let preferredSpeed: SpeedSetting = DEFAULT_SPEED;
  let speedUserOverridden = false;
  let fullNarrationMode = false;

  function parseSavedPlaybackSpeed(raw: string | null): SpeedSetting | null {
    if (!raw) return null;
    if (raw === 'full_narration') return 'full_narration';
    const n = Number(raw);
    if (Number.isFinite(n) && VALID_SAVED_SPEEDS.has(n)) {
      return n;
    }
    return null;
  }
  let autoFocusMode = true;
  let autoFocusBarVisible = true;
  let autoFocusPausedByUser = false;
  let pastWorlds: PastWorldRecord[] = [];
  let nightMode = false;
  function isSmallScreenViewport(): boolean {
    return (
      window.innerWidth <= 768 ||
      window.innerHeight <= 500 ||
      window.matchMedia('(max-width: 768px)').matches
    );
  }

  function hasRoomForGraphWidget(): boolean {
    return window.innerWidth > window.innerHeight && window.innerWidth >= 1024 && window.innerHeight >= 580;
  }

  let compactMode = false;
  let compactModeUserOverridden = false;
  let bgmVolumeUserOverridden = false;
  let bgmMutedUserOverridden = false;
  let fontSize: FontSizeSetting = 'normal';
  let graphWidgetVisible = false;
  let graphWidgetUserOverridden = false;
  let compactFocusCardVisible = false;
  let compactFocusCardUserOverridden = false;
  let graphAutoRotate = true;
  let graphRotateIntervalSec = 60;
  let enabledEventCategories = new Set<EventCategory>(ALL_EVENT_CATEGORIES);
  let speedBeforeMiracle: SpeedSetting = DEFAULT_SPEED;
  let pausedByModal = false;
  let focused: FocusTarget = null;
  let focusedByAutoFocus = false;
  let activeNarrationSpotlight: NarrationSpotlight | null = null;
  let userOverrodeCurrentNarration = false;
  let sim: WorldSimulation;
  let currentMiracleTarget: MiracleTarget | null = null;
  let currentMiracleChoices: DivineMiracleChoice[] = [];
  const activePointers = new Map<number, { x: number; y: number }>();

  function isHoldingForNarration(): boolean {
    return fullNarrationMode && audio.isCurrentlySpeaking();
  }

  function isAutoFocusSpotlighting(): boolean {
    return (
      autoFocusMode &&
      !autoFocusPausedByUser &&
      Boolean(activeNarrationSpotlight) &&
      !userOverrodeCurrentNarration
    );
  }

  function getEffectiveSpeed(): number {
    if (fullNarrationMode) return FULL_NARRATION_ADVANCE_SPEED;
    return speed;
  }

  function persistPastWorlds(): void {
    saveSetting(PAST_WORLDS_STORAGE_KEY, JSON.stringify(pastWorlds)).catch(() => {});
    ui.setPastWorldsCount(pastWorlds.length);
  }

  function saveCurrentWorldSnapshot(): void {
    if (!sim) return;
    if (sim.year < 1 && sim.events.length === 0) return;
    const rec = buildPastWorldRecord(sim);
    const filtered = pastWorlds.filter((w) => w.id !== rec.id);
    pastWorlds = [rec, ...filtered].slice(0, MAX_PAST_WORLDS);
    persistPastWorlds();
  }

  function getAutoFocusInsets(): AutoFocusViewportInsets {
    return ui.getAutoFocusViewportInsets(audio.isNarrationEnabled());
  }

  function panAutoFocusTo(wx: number, wy: number, zoom?: number): void {
    renderer.panTo(wx, wy, zoom, getAutoFocusInsets());
  }

  function realignActiveAutoFocusCamera(): void {
    if (!sim || screen !== 'playing' || pausedByModal || activePointers.size > 0) return;
    if (!isAutoFocusSpotlighting() || !activeNarrationSpotlight) return;
    if (focusedByAutoFocus && focused?.type === 'person') {
      // 人物追尾は render() 内で毎フレーム最新インセットを適用するためスキップ
      return;
    }
    panAutoFocusTo(activeNarrationSpotlight.x, activeNarrationSpotlight.y, activeNarrationSpotlight.zoom);
  }

  function resetAutoFocusToOverview(): void {
    if (!sim) return;
    activeNarrationSpotlight = null;
    focused = null;
    focusedByAutoFocus = false;
    if (activePointers.size === 0) {
      renderer.fitWorld(sim.map.worldW, sim.map.worldH, false);
    }
  }

  function isFocusTargetValid(target: FocusTarget): boolean {
    if (!target || !sim) return false;
    switch (target.type) {
      case 'person': {
        const p = sim.people.find((x) => x.id === target.id);
        return Boolean(p && p.alive);
      }
      case 'megastructure': {
        const m = sim.megastructures.find((x) => x.id === target.id);
        return Boolean(m && m.status !== 'destroyed');
      }
      case 'singularity':
        return sim.singularities.some((x) => x.id === target.id);
      case 'ruin':
        return sim.ruins.some((x) => x.id === target.id);
      case 'nation': {
        const n = sim.nations.find((x) => x.id === target.id);
        return Boolean(n && n.alive);
      }
      case 'city': {
        const c = sim.cities.find((x) => x.id === target.id);
        if (!c) return false;
        const n = sim.nations.find((x) => x.id === c.nationId);
        return Boolean(n && n.alive);
      }
      default:
        return false;
    }
  }

  function isSpotlightValid(spotlight: NarrationSpotlight | null): boolean {
    if (!spotlight || !sim) return false;
    if (spotlight.target && !isFocusTargetValid(spotlight.target)) {
      return false;
    }
    if (spotlight.threatKind === 'global_crisis' && !sim.activeCrisis) {
      return false;
    }
    if (spotlight.threatKind === 'world_war' && !sim.activeWorldWar) {
      return false;
    }
    if (spotlight.expeditionId && !sim.expeditions.some((e) => e.id === spotlight.expeditionId)) {
      return false;
    }
    return true;
  }

  function validateActiveFocus(): boolean {
    if (!sim) return false;
    let changed = false;
    let shouldResetCameraToOverview = false;

    if (activeNarrationSpotlight && !isSpotlightValid(activeNarrationSpotlight)) {
      const deadTarget = activeNarrationSpotlight.target;
      activeNarrationSpotlight = null;
      changed = true;
      if (
        focused &&
        (focusedByAutoFocus ||
          (deadTarget && focused.type === deadTarget.type && focused.id === deadTarget.id))
      ) {
        focused = null;
        focusedByAutoFocus = false;
      }
      if (autoFocusMode && !userOverrodeCurrentNarration && audio.isCurrentlySpeaking()) {
        shouldResetCameraToOverview = true;
      }
    }

    if (focused) {
      if (focusedByAutoFocus && !isFocusTargetValid(focused)) {
        focused = null;
        focusedByAutoFocus = false;
        changed = true;
        if (autoFocusMode && !userOverrodeCurrentNarration && audio.isCurrentlySpeaking()) {
          shouldResetCameraToOverview = true;
        }
      } else if (focused.type === 'megastructure') {
        const cur = sim.megastructures.find((m) => m.id === focused?.id);
        if (!cur || cur.status === 'destroyed') {
          focused = null;
          focusedByAutoFocus = false;
          changed = true;
        }
      } else if (focused.type === 'singularity' && !sim.singularities.some((s) => s.id === focused?.id)) {
        focused = null;
        focusedByAutoFocus = false;
        changed = true;
      } else if (focused.type === 'ruin' && !sim.ruins.some((r) => r.id === focused?.id)) {
        focused = null;
        focusedByAutoFocus = false;
        changed = true;
      }
    }

    if (shouldResetCameraToOverview && activePointers.size === 0) {
      renderer.fitWorld(sim.map.worldW, sim.map.worldH, false);
    }

    return changed;
  }

  function isAnyBlockingModalOpen(): boolean {
    return (
      ui.isArchiveOpen() ||
      ui.isGraphOpen() ||
      ui.isHeroCodexOpen() ||
      ui.isMiracleModalOpen() ||
      ui.isConfirmNewWorldOpen() ||
      ui.isPastWorldsOpen()
    );
  }

  function updateHudState(): void {
    if (!sim) return;
    const holding = isHoldingForNarration();
    const spotlight = userOverrodeCurrentNarration || autoFocusPausedByUser ? null : activeNarrationSpotlight;
    const spotlighting = isAutoFocusSpotlighting();
    ui.updateHUD(sim, focused, holding, spotlighting, spotlight);
    ui.updateAutoFocusStatus(autoFocusMode, autoFocusPausedByUser, spotlighting);
  }

  function pauseAutoFocusForManualControl(): void {
    userOverrodeCurrentNarration = true;
    if (autoFocusMode && !autoFocusPausedByUser) {
      autoFocusPausedByUser = true;
      if (sim) {
        updateHudState();
        syncWindowGame();
      }
    }
  }

  function resumeAutoFocus(): void {
    if (!autoFocusMode) {
      applyAutoFocusMode(true, true);
      return;
    }
    autoFocusPausedByUser = false;
    userOverrodeCurrentNarration = false;
    if (sim && screen === 'playing' && !pausedByModal) {
      const currentEv = audio.getCurrentNarratedEvent();
      if (currentEv && audio.isCurrentlySpeaking()) {
        const spotlight = resolveNarrationFocusTarget(currentEv);
        activeNarrationSpotlight = spotlight;
        if (spotlight) {
          if (spotlight.target) {
            focused = spotlight.target;
            focusedByAutoFocus = true;
          } else {
            focused = null;
            focusedByAutoFocus = false;
          }
          if (activePointers.size === 0) {
            panAutoFocusTo(spotlight.x, spotlight.y, spotlight.zoom);
          }
        }
      }
    }
    if (sim) {
      updateHudState();
      syncWindowGame();
    }
  }

  function applyCompactMode(enabled: boolean, persist = true): void {
    if (persist) {
      compactModeUserOverridden = true;
    }
    compactMode = enabled;
    document.body.classList.toggle('compact-ui', enabled);
    ui.setCompactModeState(enabled);
    if (enabled) {
      ui.closeEventFilterPopover();
    }
    if (persist) {
      saveSetting('compact_ui_mode', enabled ? '1' : '0').catch(() => {});
    }
    if (sim) {
      updateHudState();
      syncWindowGame();
    }
  }

  function applyNightMode(enabled: boolean, persist = true): void {
    nightMode = enabled;
    document.body.classList.toggle('night-mode', enabled);
    renderer.setNightMode(enabled);
    audio.setNightMode(enabled);
    ui.setNightModeState(enabled);
    syncTtsSettingsUi();
    if (persist) {
      saveSetting('night_mode', enabled ? '1' : '0').catch(() => {});
    }
    if (sim) {
      syncWindowGame();
    }
  }

  // BGMボリュームを音声エンジン・UI・永続ストレージへ同期する
  function applyBgmVolume(vol: number, persist = true): void {
    const clamped = Math.max(0, Math.min(1, Math.round(vol * 100) / 100));
    if (persist) {
      bgmVolumeUserOverridden = true;
    }
    audio.setBgmVolume(clamped);
    ui.setBgmVolumeValue(clamped);
    if (persist) {
      saveSetting('bgm_volume', String(clamped)).catch(() => {});
    }
    if (sim) {
      syncWindowGame();
    }
  }

  // BGMのON/OFF（ミュート状態）を音声エンジン・UI・永続ストレージへ同期する
  function applyBgmMuted(muted: boolean, persist = true, fromUserGesture = false): boolean {
    if (persist) {
      bgmMutedUserOverridden = true;
    }
    const nextMuted = audio.setMuted(muted, fromUserGesture);
    ui.setAudioButtonState(nextMuted);
    if (persist) {
      saveSetting('bgm_muted', nextMuted ? '1' : '0').catch(() => {});
    }
    if (sim) {
      syncWindowGame();
    }
    return nextMuted;
  }

  // タイトル画面へ復帰する共通フロー（朗読は停止し、BGMの状態は維持する）
  function returnToTitleFlow(saveSnapshot: boolean): void {
    ui.closeEventFilterPopover();
    ui.closeTtsSettingsPopover();
    ui.closeConfirmNewWorldModal();
    ui.closePastWorldsModal();
    ui.closeBook();
    ui.closeHeroCodex();
    ui.closeGraph();
    ui.closeArchive();
    if (ui.isMiracleModalOpen()) {
      ui.closeMiracleModal();
      currentMiracleChoices = [];
      currentMiracleTarget = null;
    }
    pausedByModal = false;
    if (saveSnapshot) {
      saveCurrentWorldSnapshot();
    }
    screen = 'title';
    ui.showTitle(true);
    initWorld(makeFreshSeed());
    syncWindowGame();
  }

  function applyFontSize(size: FontSizeSetting, persist = true): void {
    const valid: FontSizeSetting = isValidFontSizeSetting(size) ? size : 'normal';
    fontSize = valid;
    document.body.classList.toggle('font-size-scaled', valid !== 'normal');
    for (const key of FONT_SIZE_SCALED_VALUES) {
      document.body.classList.toggle(`font-size-${key}`, valid === key);
    }
    renderer.setUiFontScale(FONT_SIZE_SCALE_MAP[valid]);
    ui.setFontSizeState(valid);
    if (persist) {
      saveSetting('ui_font_size', valid).catch(() => {});
    }
    if (sim) {
      syncWindowGame();
    }
  }

  function applyGraphWidgetVisible(visible: boolean, persist = true): void {
    if (persist) {
      graphWidgetUserOverridden = true;
    }
    graphWidgetVisible = visible;
    ui.setGraphWidgetVisible(visible, sim);
    if (persist) {
      saveSetting('graph_widget_visible', visible ? '1' : '0').catch(() => {});
    }
    if (sim) {
      syncWindowGame();
    }
  }

  function applyCompactFocusCardVisible(visible: boolean, persist = true): void {
    if (persist) {
      compactFocusCardUserOverridden = true;
    }
    compactFocusCardVisible = visible;
    ui.setCompactFocusCardVisible(visible);
    if (persist) {
      saveSetting('compact_focus_card_visible', visible ? '1' : '0').catch(() => {});
    }
    if (sim) {
      syncWindowGame();
    }
  }

  function applyGraphAutoRotate(enabled: boolean, persist = true): void {
    graphAutoRotate = enabled;
    ui.setGraphAutoRotate(enabled);
    if (persist) {
      saveSetting('graph_auto_rotate', enabled ? '1' : '0').catch(() => {});
    }
    if (sim) {
      syncWindowGame();
    }
  }

  function normalizeGraphRotateInterval(seconds: number): number {
    const clamped = Math.max(5, Math.min(60, Math.round(seconds / 5) * 5));
    return clamped;
  }

  function applyGraphRotateInterval(seconds: number, persist = true): void {
    const clean = normalizeGraphRotateInterval(seconds);
    graphRotateIntervalSec = clean;
    ui.setGraphRotateInterval(clean);
    if (persist) {
      saveSetting('graph_rotate_interval_sec', String(clean)).catch(() => {});
    }
    if (sim) {
      syncWindowGame();
    }
  }

  function applyAutoFocusBarVisible(visible: boolean, persist = true): void {
    autoFocusBarVisible = visible;
    ui.setAutoFocusBarVisible(visible);
    if (persist) {
      saveSetting('autofocus_status_bar_visible', visible ? '1' : '0').catch(() => {});
    }
    if (sim) {
      updateHudState();
      syncWindowGame();
    }
  }

  function applyEventFilter(categories: EventCategory[], persist = true): void {
    const validSet = new Set<EventCategory>(ALL_EVENT_CATEGORIES);
    const cleaned = categories.filter((c): c is EventCategory => validSet.has(c));
    enabledEventCategories = new Set<EventCategory>(cleaned);
    ui.setEventFilterCategories([...enabledEventCategories]);
    audio.pruneNarrationQueue((ev) => matchesEventFilter(ev, enabledEventCategories));
    if (persist) {
      saveSetting('live_event_filter_v1', JSON.stringify([...enabledEventCategories])).catch(() => {});
    }
    if (sim) {
      updateHudState();
      syncWindowGame();
    }
  }

  function applyAutoFocusMode(enabled: boolean, persist = true): void {
    autoFocusMode = enabled;
    autoFocusPausedByUser = false;
    audio.setAutoFocusMode(enabled);
    if (enabled && !audio.isNarrationEnabled()) {
      audio.setNarrationEnabled(true);
      ui.setNarrationButtonState(true);
    }
    if (!enabled) {
      activeNarrationSpotlight = null;
      userOverrodeCurrentNarration = false;
      if (focusedByAutoFocus && !isFocusTargetValid(focused)) {
        focused = null;
      }
      focusedByAutoFocus = false;
    } else if (sim && screen === 'playing' && !pausedByModal) {
      const currentEv = audio.getCurrentNarratedEvent();
      if (currentEv && audio.isCurrentlySpeaking()) {
        userOverrodeCurrentNarration = false;
        const spotlight = resolveNarrationFocusTarget(currentEv);
        activeNarrationSpotlight = spotlight;
        if (spotlight) {
          if (spotlight.target) {
            focused = spotlight.target;
            focusedByAutoFocus = true;
          } else {
            focused = null;
            focusedByAutoFocus = false;
          }
          if (activePointers.size === 0) {
            panAutoFocusTo(spotlight.x, spotlight.y, spotlight.zoom);
          }
        } else {
          resetAutoFocusToOverview();
        }
      }
    }
    ui.setAutoFocusButtonState(enabled);
    if (persist) {
      saveSetting('auto_focus_mode', enabled ? '1' : '0').catch(() => {});
    }
    if (sim) {
      updateHudState();
      syncWindowGame();
    }
  }

  function resolveNarrationFocusTarget(ev: ChronicleEvent): NarrationSpotlight | null {
    const color = EVENT_CATEGORY_COLORS[ev.category] ?? '#b5862e';
    const cleanTitle = ev.title
      .replace(/[【】★✦⚔☢☄🌊🌋⚡♪♫🕊◈🏛🗝🧭]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const shortLabel = cleanTitle.length > 20 ? `${cleanTitle.slice(0, 19)}…` : cleanTitle;
    const hasValidCoords =
      Number.isFinite(ev.x) &&
      Number.isFinite(ev.y) &&
      (ev.x > 0 || ev.y > 0) &&
      ev.x <= sim.map.worldW &&
      ev.y <= sim.map.worldH;

    // 1. Specific notable person / hero (must still be alive)
    if (ev.personId) {
      const p = sim.people.find((x) => x.id === ev.personId);
      if (p && p.alive) {
        return {
          eventId: ev.id,
          x: p.x,
          y: p.y,
          color,
          label: shortLabel || p.name,
          target: { type: 'person', id: p.id },
          zoom: 1.45,
        };
      }
      // Hero no longer exists / already died — skip focusing onto a vanished person
      return null;
    }

    // 2. Megastructure mentioned in event or right at event coordinates (must not be destroyed)
    const namedMega = sim.megastructures.find(
      (m) => ev.title.includes(m.name) || ev.description.includes(m.name)
    );
    if (namedMega) {
      if (namedMega.status === 'destroyed') {
        // Building was completely destroyed — skip focusing onto a vanished structure
        return null;
      }
      return {
        eventId: ev.id,
        x: namedMega.x,
        y: namedMega.y,
        color,
        label: shortLabel || namedMega.name,
        target: { type: 'megastructure', id: namedMega.id },
        zoom: 1.42,
      };
    }

    const nearbyMega = hasValidCoords
      ? sim.megastructures.find(
          (m) => m.status !== 'destroyed' && Math.hypot(m.x - ev.x, m.y - ev.y) < 42
        )
      : undefined;
    if (nearbyMega) {
      return {
        eventId: ev.id,
        x: nearbyMega.x,
        y: nearbyMega.y,
        color,
        label: shortLabel || nearbyMega.name,
        target: { type: 'megastructure', id: nearbyMega.id },
        zoom: 1.42,
      };
    }

    // 2.5. Active dungeon/ruin expedition dispatch (only while expedition is still active)
    if (ev.title.includes('遺跡探索隊派遣')) {
      const activeExp = sim.expeditions.find(
        (exp) =>
          ev.title.includes(exp.targetRuinName) ||
          ev.description.includes(exp.targetRuinName) ||
          (ev.nationIds.includes(exp.nationId) &&
            hasValidCoords &&
            Math.hypot(exp.startX - ev.x, exp.startY - ev.y) < 48)
      );
      if (!activeExp) {
        // Expedition already ended — return to full world map overview
        return null;
      }
      return {
        eventId: ev.id,
        x: activeExp.x,
        y: activeExp.y,
        color,
        label: shortLabel || activeExp.teamName,
        target: null,
        zoom: 1.38,
        expeditionId: activeExp.id,
      };
    }

    // 2.75. Cataclysm Singularity (特異点) spawned or mentioned in event
    const matchedSingularity =
      sim.singularities.find((s) => s.originEventId && s.originEventId === ev.id) ??
      sim.singularities.find(
        (s) =>
          ev.title.includes(s.name) ||
          ev.description.includes(s.name) ||
          (hasValidCoords && Math.hypot(s.x - ev.x, s.y - ev.y) < 36)
      );
    if (matchedSingularity) {
      return {
        eventId: ev.id,
        x: matchedSingularity.x,
        y: matchedSingularity.y,
        color: matchedSingularity.color || color,
        label: shortLabel || matchedSingularity.name,
        target: { type: 'singularity', id: matchedSingularity.id },
        zoom: 1.38,
      };
    }

    // 3. Ancient ruin / dungeon / legend monument or ruin mentioned in event or right at event coordinates
    const matchedRuin =
      sim.ruins.find((r) => r.legendEventId === ev.id) ??
      sim.ruins.find(
        (r) =>
          ev.title.includes(r.name) ||
          ev.description.includes(r.name) ||
          (hasValidCoords && Math.hypot(r.x - ev.x, r.y - ev.y) < 42)
      );
    if (matchedRuin) {
      return {
        eventId: ev.id,
        x: matchedRuin.x,
        y: matchedRuin.y,
        color,
        label: shortLabel || matchedRuin.name,
        target: { type: 'ruin', id: matchedRuin.id },
        zoom: 1.4,
      };
    }

    // 4. Global crisis epicenter (while crisis is still active; if just resolved/founded a nation, fall through to nation focus)
    if (ev.category === 'global_crisis' && sim.activeCrisis) {
      return {
        eventId: ev.id,
        x: hasValidCoords ? ev.x : sim.activeCrisis.epicenterX,
        y: hasValidCoords ? ev.y : sim.activeCrisis.epicenterY,
        color,
        label: shortLabel || sim.activeCrisis.title,
        target: null,
        zoom: 1.16,
        threatKind: 'global_crisis',
      };
    }

    // 5. Related nation (focus capital/event coords & open nation card only if still alive)
    if (ev.nationIds.length > 0) {
      const aliveNation = ev.nationIds
        .map((id) => sim.nations.find((n) => n.id === id))
        .find((n) => n && n.alive);
      if (!aliveNation) {
        // All referenced nations have fallen — skip focusing onto a vanished nation
        return null;
      }
      const cap = sim.cities.find((c) => c.id === aliveNation.capitalId);
      const tx = hasValidCoords ? ev.x : cap ? cap.x : aliveNation.centroidX;
      const ty = hasValidCoords ? ev.y : cap ? cap.y : aliveNation.centroidY;
      const zoom = ev.category === 'war' ? 1.15 : 1.24;
      const isWorldWarEvent = Boolean(
        sim.activeWorldWar &&
          (ev.title.includes(sim.activeWorldWar.name) ||
            ev.description.includes(sim.activeWorldWar.name) ||
            ev.title.includes('世界大戦'))
      );
      return {
        eventId: ev.id,
        x: tx,
        y: ty,
        color,
        label: shortLabel || aliveNation.name,
        target: { type: 'nation', id: aliveNation.id },
        zoom,
        threatKind: isWorldWarEvent ? 'world_war' : undefined,
      };
    }

    // 6. Fallback: world-wide events without a specific target return to full map overview
    if (ev.category === 'world_era' || !hasValidCoords) return null;
    if (
      Math.abs(ev.x - sim.map.worldW * 0.5) < 1 &&
      Math.abs(ev.y - sim.map.worldH * 0.5) < 1
    ) {
      return null;
    }
    return {
      eventId: ev.id,
      x: ev.x,
      y: ev.y,
      color,
      label: shortLabel,
      target: null,
      zoom: 1.2,
    };
  }

  // Base years per real second at 1x speed (so 1x is chill & readable, 10x glides through millennia)
  const YEARS_PER_SEC_AT_1X = 12;
  // Advance rate while waiting for the next event in 全読み上げ mode
  const FULL_NARRATION_ADVANCE_SPEED = 1.25;

  function currentSpeedSetting(): SpeedSetting {
    return fullNarrationMode ? 'full_narration' : speed;
  }

  function applySpeedSetting(newSpeed: SpeedSetting, persist = true): void {
    if (persist) {
      speedUserOverridden = true;
      // 一時停止（0）は次回起動時の初期再生速度として保存しない
      if (newSpeed !== 0) {
        preferredSpeed = newSpeed;
        saveSetting('playback_speed', String(newSpeed)).catch(() => {});
      }
    }
    if (newSpeed === 'full_narration') {
      fullNarrationMode = true;
      audio.setFullNarrationMode(true);
      // Automatically turn narration ON when entering 全読み上げ mode so it never soft-locks silently
      if (!audio.isNarrationEnabled()) {
        audio.setNarrationEnabled(true);
        ui.setNarrationButtonState(true);
      }
      ui.updateSpeedButtons('full_narration');
    } else {
      fullNarrationMode = false;
      audio.setFullNarrationMode(false);
      speed = newSpeed;
      if (speed === 0 || speed >= 5) {
        audio.stopNarration();
      }
      ui.updateSpeedButtons(speed);
    }
    if (sim) {
      updateHudState();
      syncWindowGame();
    }
  }

  function resolveDefaultMiracleTarget(explicit?: MiracleTarget): MiracleTarget | null {
    if (explicit) {
      if (explicit.type === 'nation' && sim.nations.some((n) => n.id === explicit.id && n.alive)) {
        return explicit;
      }
      if (explicit.type === 'person' && sim.people.some((p) => p.id === explicit.id)) {
        return explicit;
      }
    }
    if (focused?.type === 'person' && sim.people.some((p) => p.id === focused!.id)) {
      return { type: 'person', id: focused.id };
    }
    if (focused?.type === 'nation' && sim.nations.some((n) => n.id === focused!.id && n.alive)) {
      return { type: 'nation', id: focused.id };
    }
    const firstAlive = sim.nations.find((n) => n.alive);
    if (firstAlive) return { type: 'nation', id: firstAlive.id };
    if (sim.people.length > 0) return { type: 'person', id: sim.people[0].id };
    return null;
  }

  function openMiracleModalFlow(explicit?: MiracleTarget): DivineMiracleChoice[] {
    if (sim.finished) return [];
    const target = resolveDefaultMiracleTarget(explicit);
    if (!target) return [];

    // Pause progression while choosing a miracle
    if (!ui.isMiracleModalOpen()) {
      speedBeforeMiracle = fullNarrationMode ? 'full_narration' : speed > 0 ? speed : preferredSpeed;
    }
    pausedByModal = true;
    ui.updateSpeedButtons(0);

    currentMiracleTarget = target;
    currentMiracleChoices = sim.generateMiracleChoices(target);
    ui.openMiracleModal(sim, target, currentMiracleChoices);
    syncWindowGame();
    return currentMiracleChoices;
  }

  function selectMiracleFlow(choiceIndex: number): boolean {
    const choice = currentMiracleChoices[choiceIndex];
    if (!choice) return false;

    const res = sim.applyDivineMiracle(choice);
    if (!res.ok) return false;

    audio.playVictoryFanfare();
    ui.closeMiracleModal();
    currentMiracleChoices = [];
    currentMiracleTarget = null;

    // Unpause and automatically resume progression!
    pausedByModal = false;
    if (speedBeforeMiracle === 'full_narration') {
      applySpeedSetting('full_narration', false);
    } else {
      applySpeedSetting(speedBeforeMiracle > 0 ? speedBeforeMiracle : preferredSpeed, false);
    }

    focused = choice.target;
    focusedByAutoFocus = false;
    renderer.panTo(res.x, res.y, Math.max(renderer.targetZoom, 1.12));
    updateHudState();
    syncWindowGame();
    return true;
  }

  function closeMiracleModalFlow(): void {
    ui.closeMiracleModal();
    currentMiracleChoices = [];
    currentMiracleTarget = null;
    if (!isAnyBlockingModalOpen()) {
      pausedByModal = false;
      ui.updateSpeedButtons(currentSpeedSetting());
    }
    syncWindowGame();
  }

  const ui = new AtlasUI({
    onStart: () => {
      audio.unlockAndStart();
      audio.playPageTurn();
      ui.closeTtsSettingsPopover();
      screen = 'playing';
      ui.showTitle(false);
      ui.updateSpeedButtons(currentSpeedSetting());
      syncWindowGame();
    },
    onRerollWorld: () => {
      if (screen !== 'title') {
        saveCurrentWorldSnapshot();
      }
      initWorld(makeFreshSeed());
    },
    onRequestNewWorld: () => {
      if (sim && (sim.year >= 1 || sim.events.length > 0)) {
        pausedByModal = true;
        ui.openConfirmNewWorldModal(sim);
        syncWindowGame();
      } else {
        initWorld(makeFreshSeed());
      }
    },
    onConfirmNewWorld: () => {
      ui.closeConfirmNewWorldModal();
      pausedByModal = isAnyBlockingModalOpen();
      saveCurrentWorldSnapshot();
      initWorld(makeFreshSeed());
    },
    onCancelNewWorld: () => {
      ui.closeConfirmNewWorldModal();
      pausedByModal = isAnyBlockingModalOpen();
      syncWindowGame();
    },
    onRequestReturnTitle: () => {
      if (sim && (sim.year >= 1 || sim.events.length > 0)) {
        pausedByModal = true;
        ui.openConfirmReturnTitleModal(sim);
        syncWindowGame();
      } else {
        returnToTitleFlow(false);
      }
    },
    onConfirmReturnTitle: () => {
      returnToTitleFlow(true);
    },
    onReturnTitleFromEnding: () => {
      returnToTitleFlow(false);
    },
    onSetSpeed: (newSpeed) => {
      audio.unlockAndStart();
      applySpeedSetting(newSpeed);
    },
    onResetCamera: () => {
      pauseAutoFocusForManualControl();
      focused = null;
      focusedByAutoFocus = false;
      renderer.fitWorld(sim.map.worldW, sim.map.worldH, false);
      updateHudState();
      syncWindowGame();
    },
    onToggleAudio: () => {
      audio.unlockAndStart();
      return applyBgmMuted(!audio.isMuted(), true, true);
    },
    onToggleNightMode: () => {
      audio.unlockAndStart();
      applyNightMode(!nightMode, true);
      return nightMode;
    },
    onToggleCompactMode: () => {
      audio.unlockAndStart();
      applyCompactMode(!compactMode, true);
      return compactMode;
    },
    onSetFontSize: (size) => {
      applyFontSize(size, true);
    },
    onToggleGraphWidget: () => {
      audio.unlockAndStart();
      applyGraphWidgetVisible(!graphWidgetVisible, true);
      return graphWidgetVisible;
    },
    onToggleCompactFocusCard: () => {
      audio.unlockAndStart();
      applyCompactFocusCardVisible(!compactFocusCardVisible, true);
      return compactFocusCardVisible;
    },
    onToggleGraphAutoRotate: () => {
      audio.unlockAndStart();
      applyGraphAutoRotate(!graphAutoRotate, true);
      return graphAutoRotate;
    },
    onSetGraphRotateInterval: (seconds: number) => {
      audio.unlockAndStart();
      applyGraphRotateInterval(seconds, true);
    },
    onGraphMetricChanged: () => {
      if (sim) syncWindowGame();
    },
    onToggleNarration: () => {
      audio.unlockAndStart();
      const enabled = audio.toggleNarration();
      if (!enabled) {
        activeNarrationSpotlight = null;
        userOverrodeCurrentNarration = false;
      }
      updateHudState();
      syncWindowGame();
      return enabled;
    },
    onToggleAutoFocus: () => {
      audio.unlockAndStart();
      applyAutoFocusMode(!autoFocusMode, true);
      return autoFocusMode;
    },
    onToggleAutoFocusBar: () => {
      audio.unlockAndStart();
      applyAutoFocusBarVisible(!autoFocusBarVisible, true);
      return autoFocusBarVisible;
    },
    onHideAutoFocusBar: () => {
      audio.unlockAndStart();
      applyAutoFocusBarVisible(false, true);
    },
    onResumeAutoFocus: () => {
      audio.unlockAndStart();
      resumeAutoFocus();
    },
    onDisableAutoFocus: () => {
      audio.unlockAndStart();
      applyAutoFocusMode(false, true);
    },
    onSetNarrationPreset: (preset: NarrationVoicePresetId) => {
      audio.unlockAndStart();
      audio.setNarrationPreset(preset, true);
      saveSetting('narration_voice_preset', preset).catch(() => {});
      syncTtsSettingsUi();
      syncWindowGame();
    },
    onSetTtsEngine: (engine: TtsEngineId) => {
      audio.unlockAndStart();
      audio.setTtsEngine(engine);
      saveSetting('tts_engine', engine).catch(() => {});
      saveSetting('tts_default_migration_v1', 'done').catch(() => {});
      if (engine === 'aivisspeech' && audio.getAivisSpeechSpeakers().length === 0) {
        void audio.refreshAivisSpeechSpeakers();
      }
      syncTtsSettingsUi();
      if (sim) syncWindowGame();
    },
    onSetChibiVoice: (voice: ChibiTtsVoiceId) => {
      audio.unlockAndStart();
      audio.setChibiVoice(voice, false);
      saveSetting('tts_chibi_voice', voice).catch(() => {});
      syncTtsSettingsUi();
      if (sim) syncWindowGame();
    },
    onSetChibiTone: (tone: ChibiTtsToneId) => {
      audio.unlockAndStart();
      audio.setChibiTone(tone, false);
      saveSetting('tts_chibi_tone', tone).catch(() => {});
      syncTtsSettingsUi();
      if (sim) syncWindowGame();
    },
    onSetGoogleCloudVoice: (voice: GoogleCloudVoiceSelection) => {
      audio.unlockAndStart();
      audio.setGoogleCloudVoice(voice, false);
      saveSetting('tts_google_cloud_voice', voice).catch(() => {});
      syncTtsSettingsUi();
      if (sim) syncWindowGame();
    },
    onSetAivisSpeechUrl: (url: string) => {
      audio.setAivisSpeechBaseUrl(url);
      saveSetting('tts_aivisspeech_url', audio.getAivisSpeechBaseUrl()).catch(() => {});
      syncTtsSettingsUi();
      if (sim) syncWindowGame();
    },
    onSetAivisSpeechSpeaker: (speaker: AivisSpeechSpeakerSelection) => {
      audio.unlockAndStart();
      audio.setAivisSpeechSpeaker(speaker, false);
      saveSetting('tts_aivisspeech_speaker', audio.getAivisSpeechSpeaker()).catch(() => {});
      syncTtsSettingsUi();
      if (sim) syncWindowGame();
    },
    onSetAivisSpeechParams: (params: Partial<AivisSpeechUserAdjustments>) => {
      audio.setAivisSpeechAdjustments(params);
      saveSetting('tts_aivisspeech_params', JSON.stringify(audio.getAivisSpeechAdjustments())).catch(() => {});
      syncTtsSettingsUi();
      if (sim) syncWindowGame();
    },
    onResetAivisSpeechParams: () => {
      audio.resetAivisSpeechAdjustments();
      saveSetting('tts_aivisspeech_params', JSON.stringify(audio.getAivisSpeechAdjustments())).catch(() => {});
      syncTtsSettingsUi();
      if (sim) syncWindowGame();
    },
    onRefreshAivisSpeechSpeakers: () => {
      void audio.refreshAivisSpeechSpeakers();
    },
    onSyncAivisSpeechUserDict: () => {
      void audio.syncAivisSpeechUserDict(true);
    },
    onDownloadAivisSpeechUserDict: () => {
      const payload = buildAivisUserDictImportPayload();
      const blob = new Blob([`${JSON.stringify(payload, null, 2)}\n`], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'chronicle-atlas-aivis-user-dict.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    onSetTtsApiKey: (engine: 'google_cloud' | 'gemini', apiKey: string) => {
      audio.setTtsApiKey(engine, apiKey);
      const storageKey = engine === 'google_cloud' ? 'tts_google_cloud_api_key' : 'tts_gemini_api_key';
      saveSetting(storageKey, apiKey.trim()).catch(() => {});
      syncTtsSettingsUi();
      if (sim) syncWindowGame();
    },
    onTestTts: () => {
      audio.unlockAndStart();
      audio.previewCurrentNarrationVoice();
      ui.setNarrationButtonState(audio.isNarrationEnabled());
      syncTtsSettingsUi();
      if (sim) syncWindowGame();
    },
    onChangeEventFilter: (categories: EventCategory[]) => {
      audio.unlockAndStart();
      applyEventFilter(categories, true);
    },
    onSetBgmVolume: (vol) => {
      audio.unlockAndStart();
      applyBgmVolume(vol, true);
    },
    onOpenMiracleModal: (target) => {
      audio.unlockAndStart();
      openMiracleModalFlow(target);
    },
    onChangeMiracleTarget: (target) => {
      openMiracleModalFlow(target);
    },
    onRerollMiracles: () => {
      if (currentMiracleTarget) {
        openMiracleModalFlow(currentMiracleTarget);
      }
    },
    onSelectMiracle: (index) => {
      audio.unlockAndStart();
      selectMiracleFlow(index);
    },
    onCloseMiracleModal: () => {
      closeMiracleModalFlow();
    },
    onFocus: (target, pan = true) => {
      pauseAutoFocusForManualControl();
      focused = target;
      focusedByAutoFocus = false;
      if (pan && target) {
        if (target.type === 'nation') {
          const n = sim.nations.find((x) => x.id === target.id);
          if (n) renderer.panTo(n.centroidX, n.centroidY, Math.max(renderer.targetZoom, 1.08));
        } else if (target.type === 'person') {
          const p = sim.people.find((x) => x.id === target.id);
          if (p) renderer.panTo(p.x, p.y, Math.max(renderer.targetZoom, 1.25));
        } else if (target.type === 'ruin') {
          const r = sim.ruins.find((x) => x.id === target.id);
          if (r) renderer.panTo(r.x, r.y, Math.max(renderer.targetZoom, 1.25));
        } else if (target.type === 'megastructure') {
          const m = sim.megastructures.find((x) => x.id === target.id && x.status !== 'destroyed');
          if (m) renderer.panTo(m.x, m.y, Math.max(renderer.targetZoom, 1.22));
        } else if (target.type === 'singularity') {
          const s = sim.singularities.find((x) => x.id === target.id);
          if (s) renderer.panTo(s.x, s.y, Math.max(renderer.targetZoom, 1.25));
        }
      }
      updateHudState();
      syncWindowGame();
    },
    onJumpToCoords: (x, y, z) => {
      pauseAutoFocusForManualControl();
      renderer.panTo(x, y, z ?? 1.2);
    },
    onOpenArchive: (isEnding = false) => {
      pausedByModal = true;
      ui.openArchive(sim, isEnding || sim.finished);
      syncWindowGame();
    },
    onCloseArchive: () => {
      ui.closeArchive();
      pausedByModal = isAnyBlockingModalOpen();
      syncWindowGame();
    },
    onOpenGraph: (nationId = null) => {
      pausedByModal = true;
      ui.openGraph(sim, nationId);
      syncWindowGame();
    },
    onCloseGraph: () => {
      ui.closeGraph();
      pausedByModal = isAnyBlockingModalOpen();
      syncWindowGame();
    },
    onOpenHeroCodex: () => {
      pausedByModal = true;
      ui.openHeroCodex(sim);
      syncWindowGame();
    },
    onCloseHeroCodex: () => {
      ui.closeHeroCodex();
      pausedByModal = isAnyBlockingModalOpen();
      syncWindowGame();
    },
    onOpenBook: (personId) => {
      pausedByModal = true;
      ui.openBook(sim, personId);
    },
    onCloseBook: () => {
      ui.closeBook();
      pausedByModal = isAnyBlockingModalOpen();
    },
    onOpenPastWorlds: () => {
      pausedByModal = true;
      ui.openPastWorldsModal(pastWorlds);
      syncWindowGame();
    },
    onClosePastWorlds: () => {
      ui.closePastWorldsModal();
      pausedByModal = isAnyBlockingModalOpen();
      syncWindowGame();
    },
    onDeletePastWorld: (id) => {
      pastWorlds = pastWorlds.filter((w) => w.id !== id);
      persistPastWorlds();
      ui.renderPastWorldsList(pastWorlds);
      syncWindowGame();
    },
    onReplayPastWorldSeed: (seed) => {
      ui.closePastWorldsModal();
      pausedByModal = false;
      if (screen !== 'title') {
        saveCurrentWorldSnapshot();
      } else {
        audio.unlockAndStart();
        screen = 'playing';
        ui.showTitle(false);
      }
      initWorld(seed);
    },
    onPlayClick: () => audio.playClick(),
    onPlayPageTurn: () => audio.playPageTurn(),
    onHudLayoutChange: () => {
      realignActiveAutoFocusCamera();
    },
  });

  audio.onNarrationEventStart = (ev) => {
    if (!sim || screen !== 'playing' || pausedByModal || !autoFocusMode || autoFocusPausedByUser) return;
    userOverrodeCurrentNarration = false;
    const spotlight = resolveNarrationFocusTarget(ev);
    activeNarrationSpotlight = spotlight;
    if (!spotlight) {
      resetAutoFocusToOverview();
      updateHudState();
      syncWindowGame();
      return;
    }
    // ドラッグ・ピンチ操作中はフォーカス奪取を避ける
    if (activePointers.size === 0) {
      if (spotlight.target) {
        focused = spotlight.target;
        focusedByAutoFocus = true;
      } else {
        focused = null;
        focusedByAutoFocus = false;
      }
    }
    // フォーカスカード表示状態を先に反映してから可視領域インセットを計測しパンする
    updateHudState();
    if (activePointers.size === 0) {
      panAutoFocusTo(spotlight.x, spotlight.y, spotlight.zoom);
    }
    syncWindowGame();
  };

  audio.onNarrationStateChange = (speaking) => {
    if (!speaking) {
      activeNarrationSpotlight = null;
      userOverrodeCurrentNarration = false;
    }
    if (sim) {
      updateHudState();
      syncWindowGame();
    }
  };

  audio.onSubtitleChange = (subtitle) => {
    ui.updateNarrationSubtitle(subtitle);
    if (sim) {
      syncWindowGame();
    }
  };

  function syncTtsSettingsUi(): void {
    const cacheStats = audio.getTtsCacheStats();
    const dictStatus = audio.getAivisSpeechUserDictStatus();
    ui.updateTtsSettingsState({
      engine: audio.getTtsEngine(),
      chibiVoice: audio.getChibiVoice(),
      chibiTone: audio.getChibiTone(),
      chibiStatus: audio.getChibiStatus(),
      googleCloudVoice: audio.getGoogleCloudVoice(),
      aivisSpeechUrl: audio.getAivisSpeechBaseUrl(),
      aivisSpeechSpeaker: audio.getAivisSpeechSpeaker(),
      aivisSpeechSpeakers: audio.getAivisSpeechSpeakers(),
      aivisSpeechLoading: audio.isAivisSpeechSpeakersLoading(),
      aivisSpeechError: audio.getAivisSpeechSpeakersError(),
      aivisSpeechParams: audio.getAivisSpeechAdjustments(),
      aivisUserDictSynced: dictStatus.synced,
      aivisUserDictSyncing: dictStatus.syncing,
      aivisUserDictStatusText: dictStatus.statusText,
      aivisUserDictError: dictStatus.error,
      nightMode,
      presetId: audio.getNarrationPreset(),
      googleCloudApiKey: audio.getTtsApiKey('google_cloud'),
      geminiApiKey: audio.getTtsApiKey('gemini'),
      voiceSummary: audio.getTtsActiveVoiceSummary(),
      fallbackReason: audio.getLastTtsFallbackReason(),
      synthesizing: audio.isTtsSynthesizing(),
      cacheSize: cacheStats.cacheSize,
      cacheHits: cacheStats.cacheHits,
      apiRequests: cacheStats.apiRequests,
      skippedRequests: cacheStats.skippedRequests,
    });
  }

  audio.onTtsStatusChange = () => {
    syncTtsSettingsUi();
    if (sim) {
      syncWindowGame();
    }
  };
  syncTtsSettingsUi();

  window.addEventListener('pagehide', () => {
    audio.clearTtsAudioCache();
  });

  function initWorld(seed: number): void {
    const map = generateWorldMap(seed, sprites.parchment);
    sim = new WorldSimulation(map);
    focused = null;
    focusedByAutoFocus = false;
    activeNarrationSpotlight = null;
    userOverrodeCurrentNarration = false;
    autoFocusPausedByUser = false;
    if (screen === 'gameover') {
      screen = 'playing';
    }
    audio.setAutoFocusMode(autoFocusMode);
    audio.stopNarration();
    // 新しい世界も保存済みの再生速度で開始する
    if (preferredSpeed === 'full_narration') {
      fullNarrationMode = true;
      audio.setFullNarrationMode(true);
      if (!audio.isNarrationEnabled()) {
        audio.setNarrationEnabled(true);
        ui.setNarrationButtonState(true);
      }
      ui.updateSpeedButtons('full_narration');
    } else {
      fullNarrationMode = false;
      audio.setFullNarrationMode(false);
      speed = preferredSpeed > 0 ? preferredSpeed : DEFAULT_SPEED;
      ui.updateSpeedButtons(speed);
    }
    ui.showRuinTooltip(null, 0, 0);

    sim.onMajorEvent = (ev) => {
      if (screen !== 'playing') return;
      if (!matchesEventFilter(ev, enabledEventCategories)) return;
      const effSpeed = getEffectiveSpeed();
      audio.narrateEvent(ev, effSpeed, fullNarrationMode);
      if (!fullNarrationMode && effSpeed >= 10) return;
      if (ev.category === 'global_crisis') {
        audio.playCrisisAlarm();
      } else if (ev.category === 'world_era') {
        // Era transition ambient chord is played by sim.onWorldEraTransition
      } else if (ev.category === 'war' || ev.category === 'hero_betrayal' || ev.category === 'revolution_decline') {
        if (ev.importance >= 2) audio.playWarDrum();
      } else if (ev.importance >= 2) {
        audio.playChime();
      }
    };

    sim.onTerrainCataclysm = (info) => {
      renderer.triggerScreenEffect({
        kind: 'cataclysm',
        cataclysmKind: info.kind,
        color: info.color,
        x: info.x,
        y: info.y,
        label: info.label,
      });
      if (screen === 'playing' && (fullNarrationMode || getEffectiveSpeed() < 10)) {
        audio.playCataclysmAmbient(info.kind);
      }
    };

    sim.onWorldEraTransition = (info) => {
      if (info.phase === 'start') {
        audio.setWorldEra(info.eraId, info.bgmStyle);
      }
      renderer.triggerScreenEffect({
        kind: info.phase === 'start' ? 'era_start' : 'era_end',
        eraId: info.eraId,
        eraName: info.eraName,
        color: info.color,
        x: info.x,
        y: info.y,
        label: info.phase === 'start' ? `✦ 時代変遷 — ${info.eraName} ✦` : `「${info.eraName}」の終焉`,
      });
      if (screen === 'playing' && (fullNarrationMode || getEffectiveSpeed() < 10)) {
        audio.playEraTransitionAmbient(info.phase, info.eraId);
      }
    };

    sim.onRuinExcavated = () => {
      if (screen === 'playing' && (fullNarrationMode || getEffectiveSpeed() < 10)) {
        audio.playRuinDiscoveryChime();
      }
    };

    sim.onCrisisStart = () => {
      if (screen === 'playing' && (fullNarrationMode || getEffectiveSpeed() < 10)) audio.playCrisisAlarm();
    };

    sim.onCrisisResolved = () => {
      if (screen === 'playing' && (fullNarrationMode || getEffectiveSpeed() < 10)) audio.playVictoryFanfare();
    };

    sim.onEnding = () => {
      screen = 'gameover';
      fullNarrationMode = false;
      audio.setFullNarrationMode(false);
      speed = 0;
      ui.updateSpeedButtons(0);
      saveCurrentWorldSnapshot();
      audio.playEndingChord();
      pausedByModal = true;
      ui.openArchive(sim, true);
      syncWindowGame();
    };

    if (sim.activeWorldEra) {
      audio.setWorldEra(sim.activeWorldEra.template.id, sim.activeWorldEra.template.bgmStyle);
    }

    renderer.fitWorld(map.worldW, map.worldH, true);
    ui.updateHUD(sim, focused, false);
    syncWindowGame();
  }

  function syncWindowGame(): void {
    const aliveNations = sim.nations.filter((n) => n.alive).length;
    const bgmInfo = audio.getCurrentBgmInfo();
    window.game = {
      state: {
        screen,
        score: Math.floor(sim.year),
        year: Math.floor(sim.year),
        currentEraId: sim.activeWorldEra?.template.id ?? bgmInfo.eraId,
        currentWorldEraName: sim.currentWorldEraName,
        currentBgmStyle: bgmInfo.style,
        currentBgmStyleLabel: bgmInfo.styleLabel,
        totalWorldEraTemplates: WORLD_ERA_TEMPLATES.length,
        isMythicDawnAge: sim.year < sim.mythicDawnEndYear,
        mythicDawnEndYear: sim.mythicDawnEndYear,
        activeWorldEraPlannedEndYear: sim.activeWorldEra?.plannedEndYear ?? null,
        eraPhaseBoundaries: { ...sim.eraPhaseBoundaries },
        speed,
        speedMode: fullNarrationMode ? 'full_narration' : 'normal',
        fullNarrationMode,
        autoFocusMode,
        autoFocusBarVisible,
        isNarrating: audio.isCurrentlySpeaking(),
        narrationSpotlight: activeNarrationSpotlight
          ? {
              eventId: activeNarrationSpotlight.eventId,
              x: Math.round(activeNarrationSpotlight.x),
              y: Math.round(activeNarrationSpotlight.y),
              label: activeNarrationSpotlight.label,
              target: activeNarrationSpotlight.target,
            }
          : null,
        camera: {
          x: Math.round(renderer.camX),
          y: Math.round(renderer.camY),
          zoom: Number(renderer.zoom.toFixed(3)),
          targetX: Math.round(renderer.targetCamX),
          targetY: Math.round(renderer.targetCamY),
          targetZoom: Number(renderer.targetZoom.toFixed(3)),
          autoFocusInsets: getAutoFocusInsets(),
        },
        seed: sim.map.seed,
        aliveNations,
        earlySettlementCount: sim.nations.filter((n) => n.alive && n.isEarlySettlement).length,
        nationNames: sim.nations.filter((n) => n.alive).map((n) => n.name),
        totalNations: sim.nations.length,
        totalEvents: sim.events.length,
        highlightEventsCount: sim.events.filter((e) => e.highlighted).length,
        totalHeroes: sim.people.length,
        ruinsCount: sim.ruins.length,
        excavatedRuinsCount: sim.excavatedRuinsCount,
        legendSitesCount: sim.ruins.filter((r) => r.siteKind === 'legend_monument' || r.siteKind === 'legend_ruin').length,
        legendEventsCount: sim.legendEventsCount,
        megastructuresCount: sim.megastructures.filter((m) => m.status !== 'destroyed').length,
        standingMegastructuresCount: sim.megastructures.filter((m) => m.status === 'standing').length,
        ruinedMegastructuresCount: sim.megastructures.filter((m) => m.status === 'ruined').length,
        destroyedMegastructuresCount: sim.megastructures.filter((m) => m.status === 'destroyed').length,
        expeditionsCount: sim.expeditionsCount,
        activeExpeditionsCount: sim.expeditions.length,
        nightMode,
        compactMode,
        compactFocusCardVisible,
        compactFocusCardShown: compactMode && compactFocusCardVisible && Boolean(focused),
        compactFocusLabel: ui.getCompactFocusLabel(),
        fontSize,
        graphWidgetVisible,
        graphWidgetCompact: graphWidgetVisible && compactMode,
        graphMetric: ui.getGraphMetric(),
        graphAutoRotate,
        graphRotateIntervalSec,
        landCoverage: sim.landCoverage,
        activeCrisis: sim.activeCrisis
          ? {
              kind: sim.activeCrisis.kind,
              stage: sim.activeCrisis.stage,
              plannedOutcome: sim.activeCrisis.plannedOutcome,
              coercionKind: sim.activeCrisis.coercionKind,
              title: sim.activeCrisis.title,
              originLocationName: sim.activeCrisis.originLocationName,
              spreadRadius: Math.round(sim.activeCrisis.spreadRadius),
              maxRadius: Math.round(sim.activeCrisis.maxRadius),
              threatLevel: Math.round(sim.activeCrisis.threatLevel),
              progress: Math.round(sim.activeCrisis.progress),
              affectedCount: sim.activeCrisis.affectedNationIds.length,
              coalitionCount: sim.activeCrisis.coalitionNationIds.length,
              subjugatedCount: sim.activeCrisis.subjugatedNationIds.length,
              originDestroyed: sim.activeCrisis.originDestroyed,
              foundedNationName: sim.activeCrisis.foundedNationName,
              scarredCells: sim.activeCrisis.scarredCells,
              populationLost: Math.round(sim.activeCrisis.populationLost),
            }
          : null,
        activeWorldWar: sim.activeWorldWar
          ? {
              name: sim.activeWorldWar.name,
              stage: sim.activeWorldWar.stage,
              sparkCause: sim.activeWorldWar.sparkCause,
              mode: sim.activeWorldWar.mode,
              progress: Math.round(sim.activeWorldWar.progress),
              warExhaustion: Math.round(sim.activeWorldWar.warExhaustion),
              participants: sim.activeWorldWar.participantIds.length,
              cellsShifted: sim.activeWorldWar.cellsShifted,
              scarredCells: sim.activeWorldWar.scarredCells,
            }
          : null,
        worldWarsCount: sim.worldWarsCount,
        crisesResolved: sim.crisesResolvedCount,
        cataclysmsCount: sim.cataclysmsCount,
        singularitiesCount: sim.singularities.length,
        prohibitionsCount: sim.prohibitionsCount,
        activeProhibitionsCount: sim.nations.filter((n) => n.alive && Boolean(n.activeProhibition)).length,
        diffusionCount: sim.diffusionCount,
        industryEventCount: sim.industryEventCount,
        bgmVolume: audio.getBgmVolume(),
        bgmMuted: audio.isMuted(),
        narrationEnabled: audio.isNarrationEnabled(),
        narrationPreset: audio.getNarrationPreset(),
        ttsEngine: audio.getTtsEngine(),
        ttsChibiVoice: audio.getChibiVoice(),
        ttsChibiTone: audio.getChibiTone(),
        ttsChibiStatus: audio.getChibiStatus(),
        ttsGoogleCloudVoice: audio.getGoogleCloudVoice(),
        ttsAivisSpeechUrl: audio.getAivisSpeechBaseUrl(),
        ttsAivisSpeechSpeaker: audio.getAivisSpeechSpeaker(),
        ttsAivisSpeechSpeakersCount: audio.getAivisSpeechSpeakers().length,
        ttsAivisSpeechParams: audio.getAivisSpeechAdjustments(),
        ttsApiKeyConfigured: audio.hasConfiguredApiKey(),
        ttsLastFallbackReason: audio.getLastTtsFallbackReason(),
        ttsCacheSize: audio.getTtsCacheStats().cacheSize,
        ttsCacheHits: audio.getTtsCacheStats().cacheHits,
        ttsApiRequestCount: audio.getTtsCacheStats().apiRequests,
        ttsSkippedRequests: audio.getTtsCacheStats().skippedRequests,
        narrationVoiceInfo: audio.getActiveNarrationVoiceInfo(),
        lastSpokenText: audio.getLastSpokenText(),
        lastSpokenReading: audio.getLastSpokenReading(),
        narrationSubtitle: audio.getSubtitleState(),
        archiveOpen: ui.isArchiveOpen(),
        archiveHighlightOnly: ui.isArchiveHighlightOnly(),
        graphOpen: ui.isGraphOpen(),
        heroCodexOpen: ui.isHeroCodexOpen(),
        miracleModalOpen: ui.isMiracleModalOpen(),
        pastWorldsModalOpen: ui.isPastWorldsOpen(),
        confirmNewWorldOpen: ui.isConfirmNewWorldOpen(),
        pastWorldsCount: pastWorlds.length,
        worldName: sim.worldName,
        autoFocusPausedByUser,
        effectiveSpeed: getEffectiveSpeed(),
        focused,
        eventFilter: {
          isFiltered: enabledEventCategories.size < ALL_EVENT_CATEGORIES.length,
          enabledCategories: [...enabledEventCategories],
          enabledGroups: EVENT_FILTER_GROUPS.filter((g) =>
            g.categories.every((c) => enabledEventCategories.has(c))
          ).map((g) => g.id),
          popoverOpen: ui.isEventFilterPopoverOpen(),
          tickerVisibleCount: ui.getTickerVisibleCount(),
        },
      },
      sim: (seconds: number) => {
        const effSpeed = fullNarrationMode ? FULL_NARRATION_ADVANCE_SPEED : speed > 0 ? speed : DEFAULT_SPEED;
        const steps = Math.max(1, Math.ceil(seconds * 10));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          if (isHoldingForNarration()) {
            sim.step(0, dt);
          } else {
            sim.step(dt * effSpeed * YEARS_PER_SEC_AT_1X, dt);
          }
          validateActiveFocus();
        }
        updateHudState();
        syncWindowGame();
      },
      pause: () => {
        applySpeedSetting(0, false);
      },
      resume: () => {
        if (!fullNarrationMode && speed === 0) {
          applySpeedSetting(preferredSpeed, false);
        } else {
          ui.updateSpeedButtons(currentSpeedSetting());
          syncWindowGame();
        }
      },
      setSpeed: (s: SpeedSetting) => {
        applySpeedSetting(s);
      },
      setAutoFocusMode: (enabled: boolean) => {
        applyAutoFocusMode(enabled, true);
      },
      setAutoFocusBarVisible: (visible: boolean) => {
        applyAutoFocusBarVisible(visible, true);
      },
      resumeAutoFocus: () => {
        resumeAutoFocus();
      },
      setNightMode: (enabled: boolean) => {
        applyNightMode(enabled, true);
      },
      setCompactMode: (enabled: boolean) => {
        applyCompactMode(enabled, true);
      },
      setFontSize: (size: FontSizeSetting) => {
        applyFontSize(size, true);
      },
      setGraphWidgetVisible: (visible: boolean) => {
        applyGraphWidgetVisible(visible, true);
      },
      setCompactFocusCardVisible: (visible: boolean) => {
        applyCompactFocusCardVisible(visible, true);
      },
      setGraphAutoRotate: (enabled: boolean) => {
        applyGraphAutoRotate(enabled, true);
      },
      setGraphRotateInterval: (seconds: number) => {
        applyGraphRotateInterval(seconds, true);
      },
      setGraphMetric: (metric: GraphMetric) => {
        if (!GRAPH_METRICS_ORDER.includes(metric)) return;
        ui.setGraphMetric(metric, sim, true);
        syncWindowGame();
      },
      openPastWorlds: () => {
        pausedByModal = true;
        ui.openPastWorldsModal(pastWorlds);
        syncWindowGame();
      },
      closePastWorlds: () => {
        ui.closePastWorldsModal();
        pausedByModal = isAnyBlockingModalOpen();
        syncWindowGame();
      },
      setNarrationEnabled: (enabled: boolean) => {
        const next = audio.setNarrationEnabled(enabled);
        ui.setNarrationButtonState(next);
        if (!next) {
          activeNarrationSpotlight = null;
          userOverrodeCurrentNarration = false;
        }
        updateHudState();
        syncWindowGame();
        return next;
      },
      setNarrationPreset: (preset: NarrationVoicePresetId) => {
        if (!isValidNarrationPreset(preset)) return;
        audio.setNarrationPreset(preset, false);
        ui.setNarrationPresetValue(preset);
        saveSetting('narration_voice_preset', preset).catch(() => {});
        syncTtsSettingsUi();
        syncWindowGame();
      },
      setTtsEngine: (engine: TtsEngineId) => {
        if (!isValidTtsEngine(engine)) return;
        audio.setTtsEngine(engine);
        saveSetting('tts_engine', engine).catch(() => {});
        saveSetting('tts_default_migration_v1', 'done').catch(() => {});
        syncTtsSettingsUi();
        syncWindowGame();
      },
      setChibiVoice: (voice: ChibiTtsVoiceId) => {
        if (!isValidChibiVoice(voice)) return;
        audio.setChibiVoice(voice, false);
        saveSetting('tts_chibi_voice', voice).catch(() => {});
        syncTtsSettingsUi();
        syncWindowGame();
      },
      setChibiTone: (tone: ChibiTtsToneId) => {
        if (!isValidChibiTone(tone)) return;
        audio.setChibiTone(tone, false);
        saveSetting('tts_chibi_tone', tone).catch(() => {});
        syncTtsSettingsUi();
        syncWindowGame();
      },
      setGoogleCloudVoice: (voice: GoogleCloudVoiceSelection) => {
        if (!isValidGoogleCloudVoice(voice)) return;
        audio.setGoogleCloudVoice(voice, false);
        saveSetting('tts_google_cloud_voice', voice).catch(() => {});
        syncTtsSettingsUi();
        syncWindowGame();
      },
      setAivisSpeechUrl: (url: string) => {
        audio.setAivisSpeechBaseUrl(url);
        saveSetting('tts_aivisspeech_url', audio.getAivisSpeechBaseUrl()).catch(() => {});
        syncTtsSettingsUi();
        syncWindowGame();
      },
      setAivisSpeechSpeaker: (speaker: AivisSpeechSpeakerSelection) => {
        audio.setAivisSpeechSpeaker(speaker, false);
        saveSetting('tts_aivisspeech_speaker', audio.getAivisSpeechSpeaker()).catch(() => {});
        syncTtsSettingsUi();
        syncWindowGame();
      },
      setAivisSpeechParams: (params: Partial<AivisSpeechUserAdjustments>) => {
        audio.setAivisSpeechAdjustments(params);
        saveSetting('tts_aivisspeech_params', JSON.stringify(audio.getAivisSpeechAdjustments())).catch(() => {});
        syncTtsSettingsUi();
        syncWindowGame();
      },
      resetAivisSpeechParams: () => {
        audio.resetAivisSpeechAdjustments();
        saveSetting('tts_aivisspeech_params', JSON.stringify(audio.getAivisSpeechAdjustments())).catch(() => {});
        syncTtsSettingsUi();
        syncWindowGame();
      },
      refreshAivisSpeechSpeakers: () => audio.refreshAivisSpeechSpeakers(),
      setTtsApiKey: (engine: 'google_cloud' | 'gemini', apiKey: string) => {
        audio.setTtsApiKey(engine, apiKey);
        const storageKey = engine === 'google_cloud' ? 'tts_google_cloud_api_key' : 'tts_gemini_api_key';
        saveSetting(storageKey, apiKey.trim()).catch(() => {});
        syncTtsSettingsUi();
        syncWindowGame();
      },
      setEventFilterCategories: (categories: EventCategory[]) => {
        applyEventFilter(categories, true);
      },
      setEventFilterGroups: (groups: EventFilterGroupId[]) => {
        applyEventFilter(categoriesForFilterGroups(groups), true);
      },
      resetEventFilter: () => {
        applyEventFilter([...ALL_EVENT_CATEGORIES], true);
      },
      openMiracleModal: (target?: MiracleTarget) => {
        return openMiracleModalFlow(target);
      },
      selectMiracle: (choiceIndex: number) => {
        return selectMiracleFlow(choiceIndex);
      },
      closeMiracleModal: () => {
        closeMiracleModalFlow();
      },
      openArchive: (isEnding = false) => {
        pausedByModal = true;
        ui.openArchive(sim, isEnding);
        syncWindowGame();
      },
      closeArchive: () => {
        if (!ui.isGraphOpen() && !ui.isHeroCodexOpen() && !ui.isMiracleModalOpen()) pausedByModal = false;
        ui.closeArchive();
        syncWindowGame();
      },
      openGraph: (nationId = null) => {
        pausedByModal = true;
        ui.openGraph(sim, nationId);
        syncWindowGame();
      },
      closeGraph: () => {
        ui.closeGraph();
        if (!ui.isArchiveOpen() && !ui.isHeroCodexOpen() && !ui.isMiracleModalOpen()) pausedByModal = false;
        syncWindowGame();
      },
      openHeroCodex: () => {
        pausedByModal = true;
        ui.openHeroCodex(sim);
        syncWindowGame();
      },
      closeHeroCodex: () => {
        ui.closeHeroCodex();
        if (!ui.isArchiveOpen() && !ui.isGraphOpen() && !ui.isMiracleModalOpen()) pausedByModal = false;
        syncWindowGame();
      },
      newWorld: (seed?: number) => {
        initWorld(seed ?? makeFreshSeed());
      },
      jumpToYear: (targetYear: number) => {
        const clamped = Math.max(sim.year, Math.min(MAX_YEAR, targetYear));
        const diff = clamped - sim.year;
        if (diff > 0) {
          sim.step(diff, 0.016);
          validateActiveFocus();
          updateHudState();
          syncWindowGame();
        }
      },
      triggerGlobalCrisis: (kind, outcome) => {
        const ok = sim.triggerGlobalCrisis(kind, undefined, outcome);
        updateHudState();
        syncWindowGame();
        return ok;
      },
      triggerWorldWar: () => {
        const ok = sim.triggerWorldWar();
        updateHudState();
        syncWindowGame();
        return ok;
      },
      triggerTerrainCataclysm: (kind) => {
        const ok = sim.triggerTerrainCataclysm(kind);
        updateHudState();
        syncWindowGame();
        return ok;
      },
      triggerNationProhibition: (kind, nationId) => {
        const ok = sim.triggerNationProhibition(kind, nationId);
        updateHudState();
        syncWindowGame();
        return ok;
      },
      liftNationProhibition: (nationId) => {
        const ok = sim.liftNationProhibition(nationId);
        updateHudState();
        syncWindowGame();
        return ok;
      },
      triggerCulturalDiffusion: (domain) => {
        const ok = sim.triggerCulturalDiffusion(domain);
        updateHudState();
        syncWindowGame();
        return ok;
      },
      triggerWorldEraTransition: (eraId) => {
        const ok = sim.triggerWorldEraTransition(eraId);
        updateHudState();
        syncWindowGame();
        return ok;
      },
      triggerDeclineEra: (eraId) => {
        const ok = sim.triggerDeclineEra(eraId);
        updateHudState();
        syncWindowGame();
        return ok;
      },
      triggerDeclineEvent: (domain) => {
        const ok = sim.triggerDeclineEvent(domain);
        updateHudState();
        syncWindowGame();
        return ok;
      },
      triggerNationFracture: () => {
        const ok = sim.triggerNationFracture();
        validateActiveFocus();
        updateHudState();
        syncWindowGame();
        return ok;
      },
      triggerRegimeChange: (mode) => {
        const ok = sim.triggerRegimeChange(mode);
        validateActiveFocus();
        updateHudState();
        syncWindowGame();
        return ok;
      },
      triggerRuinExcavation: () => {
        const ok = sim.triggerRuinExcavation();
        updateHudState();
        syncWindowGame();
        return ok;
      },
      triggerDungeonExpedition: (outcomeKind) => {
        const ok = sim.triggerDungeonExpedition(outcomeKind);
        updateHudState();
        syncWindowGame();
        return ok;
      },
      triggerIndustryEvent: (sector) => {
        const ok = sim.triggerIndustryEvent(sector);
        updateHudState();
        syncWindowGame();
        return ok;
      },
      triggerMegastructureBuild: () => {
        const ok = sim.triggerMegastructureBuild();
        updateHudState();
        syncWindowGame();
        return ok;
      },
      triggerMegastructureFate: (fate) => {
        const ok = sim.triggerMegastructureFate(fate);
        validateActiveFocus();
        updateHudState();
        syncWindowGame();
        return ok;
      },
      triggerLegendEvent: (templateId) => {
        const ok = sim.triggerLegendEvent(templateId);
        updateHudState();
        syncWindowGame();
        return ok;
      },
    };
  }

  // Hydrate saved narration voice preset, Night Mode, and Auto-Focus asynchronously without blocking boot
  loadSetting('narration_voice_preset')
    .then((saved) => {
      if (saved && isValidNarrationPreset(saved)) {
        audio.setNarrationPreset(saved, false);
        ui.setNarrationPresetValue(saved);
        syncTtsSettingsUi();
        if (sim) syncWindowGame();
      }
    })
    .catch(() => {});

  Promise.all([
    loadSetting('tts_aivisspeech_url').catch(() => null),
    loadSetting('tts_aivisspeech_speaker').catch(() => null),
    loadSetting('tts_aivisspeech_params').catch(() => null),
    loadSetting('tts_engine').catch(() => null),
    loadSetting('tts_chibi_voice').catch(() => null),
    loadSetting('tts_chibi_tone').catch(() => null),
    loadSetting('tts_default_migration_v1').catch(() => null),
  ])
    .then(([savedUrl, savedSpeaker, savedParams, savedEngine, savedChibiVoice, savedChibiTone, migratedV1]) => {
      if (savedUrl) {
        audio.setAivisSpeechBaseUrl(savedUrl);
      } else if (
        typeof window !== 'undefined' &&
        (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost') &&
        window.location.port === '8787'
      ) {
        // 同梱ローカル中継サーバー経由で開いた場合は、未設定時に自動で /aivis を向ける
        audio.setAivisSpeechBaseUrl('/aivis');
      }
      if (savedSpeaker) {
        audio.setAivisSpeechSpeaker(savedSpeaker, false);
      }
      if (savedParams) {
        try {
          const parsed = JSON.parse(savedParams) as Partial<AivisSpeechUserAdjustments>;
          audio.setAivisSpeechAdjustments(parsed);
        } catch {
          // 破損データは無視してデフォルト値を使用
        }
      }
      if (savedChibiVoice && isValidChibiVoice(savedChibiVoice)) {
        audio.setChibiVoice(savedChibiVoice, false);
      }
      if (savedChibiTone && isValidChibiTone(savedChibiTone)) {
        audio.setChibiTone(savedChibiTone, false);
      }

      const chibiSupported = isChibiTtsSupported();
      // 未設定または過去にブラウザ標準が保存されていた既存ユーザーを初回のみ chibi-tts (shizuka) へ自動移行する
      if (!migratedV1 && (!savedEngine || savedEngine === 'browser')) {
        if (chibiSupported) {
          audio.setTtsEngine('chibi_tts');
          saveSetting('tts_engine', 'chibi_tts').catch(() => {});
          saveSetting('tts_default_migration_v1', 'done').catch(() => {});
        } else {
          audio.setTtsEngine('browser');
        }
      } else if (savedEngine && isValidTtsEngine(savedEngine)) {
        audio.setTtsEngine(savedEngine);
        if (savedEngine === 'aivisspeech') {
          void audio.refreshAivisSpeechSpeakers();
        }
      } else {
        audio.setTtsEngine(chibiSupported ? 'chibi_tts' : 'browser');
      }

      // 起動時に chibi-tts 選択中かつ対応環境ならバックグラウンドでモデルをウォームアップする
      if (audio.getTtsEngine() === 'chibi_tts' && chibiSupported) {
        audio.warmupChibiTts();
      }
      syncTtsSettingsUi();
      if (sim) syncWindowGame();
    })
    .catch(() => {});

  loadSetting('tts_google_cloud_voice')
    .then((saved) => {
      if (saved && isValidGoogleCloudVoice(saved)) {
        audio.setGoogleCloudVoice(saved, false);
        syncTtsSettingsUi();
        if (sim) syncWindowGame();
      }
    })
    .catch(() => {});

  loadSetting('tts_google_cloud_api_key')
    .then((saved) => {
      if (saved) {
        audio.setTtsApiKey('google_cloud', saved);
        syncTtsSettingsUi();
        if (sim) syncWindowGame();
      }
    })
    .catch(() => {});

  loadSetting('tts_gemini_api_key')
    .then((saved) => {
      if (saved) {
        audio.setTtsApiKey('gemini', saved);
        syncTtsSettingsUi();
        if (sim) syncWindowGame();
      }
    })
    .catch(() => {});

  // 初期状態のBGM音量・ミュート表示をUIに同期する
  ui.setBgmVolumeValue(audio.getBgmVolume());
  ui.setAudioButtonState(audio.isMuted());

  loadSetting('bgm_volume')
    .then((saved) => {
      if (bgmVolumeUserOverridden || saved === null) return;
      const n = Number(saved);
      if (Number.isFinite(n) && n >= 0 && n <= 1) {
        applyBgmVolume(n, false);
      }
    })
    .catch(() => {});

  loadSetting('bgm_muted')
    .then((saved) => {
      if (bgmMutedUserOverridden || saved === null) return;
      if (saved === '1' || saved === 'true') {
        applyBgmMuted(true, false, false);
      } else if (saved === '0' || saved === 'false') {
        applyBgmMuted(false, false, false);
      }
    })
    .catch(() => {});

  loadSetting('playback_speed')
    .then((saved) => {
      if (speedUserOverridden) return;
      const parsed = parseSavedPlaybackSpeed(saved);
      if (!parsed) return;
      preferredSpeed = parsed;
      applySpeedSetting(parsed, false);
    })
    .catch(() => {});

  loadSetting('night_mode')
    .then((saved) => {
      if (saved === '1' || saved === 'true') {
        applyNightMode(true, false);
      }
    })
    .catch(() => {});

  // Default to compact UI on small viewports (phones / small tablets) unless overridden by saved preference
  if (isSmallScreenViewport()) {
    applyCompactMode(true, false);
  }

  // Default both always-on graph widget and always-on focus info widget ON unless overridden by saved preference
  applyGraphWidgetVisible(true, false);
  applyCompactFocusCardVisible(true, false);
  applyGraphAutoRotate(true, false);
  applyGraphRotateInterval(graphRotateIntervalSec, false);

  loadSetting('ui_font_size')
    .then((saved) => {
      if (saved && isValidFontSizeSetting(saved)) {
        applyFontSize(saved, false);
      }
    })
    .catch(() => {});

  loadSetting('graph_widget_visible')
    .then((saved) => {
      if (graphWidgetUserOverridden) return;
      if (saved === '1' || saved === 'true') {
        applyGraphWidgetVisible(true, false);
      } else if (saved === '0' || saved === 'false') {
        applyGraphWidgetVisible(false, false);
      }
    })
    .catch(() => {});

  loadSetting('compact_focus_card_visible')
    .then((saved) => {
      if (compactFocusCardUserOverridden) return;
      if (saved === '1' || saved === 'true') {
        applyCompactFocusCardVisible(true, false);
      } else if (saved === '0' || saved === 'false') {
        applyCompactFocusCardVisible(false, false);
      }
    })
    .catch(() => {});

  loadSetting('graph_auto_rotate')
    .then((saved) => {
      if (saved === '0' || saved === 'false') {
        applyGraphAutoRotate(false, false);
      } else if (saved === '1' || saved === 'true') {
        applyGraphAutoRotate(true, false);
      }
    })
    .catch(() => {});

  loadSetting('graph_rotate_interval_sec')
    .then((saved) => {
      if (!saved) return;
      const n = Number(saved);
      if (Number.isFinite(n) && n >= 5 && n <= 60) {
        applyGraphRotateInterval(n, false);
      }
    })
    .catch(() => {});

  loadSetting('autofocus_status_bar_visible')
    .then((saved) => {
      if (saved === '0' || saved === 'false') {
        applyAutoFocusBarVisible(false, false);
      } else if (saved === '1' || saved === 'true') {
        applyAutoFocusBarVisible(true, false);
      }
    })
    .catch(() => {});

  loadSetting('compact_ui_mode')
    .then((saved) => {
      if (compactModeUserOverridden) return;
      if (saved === '1' || saved === 'true') {
        applyCompactMode(true, false);
      } else if (saved === '0' || saved === 'false') {
        applyCompactMode(false, false);
      }
    })
    .catch(() => {});

  loadSetting('auto_focus_mode')
    .then((saved) => {
      if (saved === '0' || saved === 'false') {
        applyAutoFocusMode(false, false);
      } else if (saved === '1' || saved === 'true') {
        applyAutoFocusMode(true, false);
      }
    })
    .catch(() => {});

  loadSetting('live_event_filter_v1')
    .then((saved) => {
      if (!saved) return;
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          applyEventFilter(parsed as EventCategory[], false);
        }
      } catch {
        // Ignore malformed saved filter
      }
    })
    .catch(() => {});

  loadSetting(PAST_WORLDS_STORAGE_KEY)
    .then((saved) => {
      if (!saved) return;
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          pastWorlds = (parsed as PastWorldRecord[])
            .filter((w) => w && typeof w === 'object' && typeof w.id === 'string' && typeof w.worldName === 'string')
            .slice(0, MAX_PAST_WORLDS);
          ui.setPastWorldsCount(pastWorlds.length);
          if (sim) syncWindowGame();
        }
      } catch {
        // Ignore malformed saved history
      }
    })
    .catch(() => {});

  // Initialize first fresh random world (rendered live behind the title screen!)
  initWorld(makeFreshSeed());
  ui.showTitle(true);

  // Camera Pan, Zoom, Touch Pinch & Click-to-Focus Controls
  const keysDown = new Set<string>();
  window.addEventListener('keydown', (e) => {
    if (document.activeElement?.tagName === 'INPUT') return;
    keysDown.add(e.key.toLowerCase());
    if (e.key === ' ' && screen === 'playing' && !pausedByModal) {
      e.preventDefault();
      if (fullNarrationMode || speed > 0) {
        applySpeedSetting(0, false);
      } else {
        applySpeedSetting(preferredSpeed, false);
      }
    } else if (e.key === 'Escape') {
      ui.closeEventFilterPopover();
      ui.closeConfirmNewWorldModal();
      ui.closePastWorldsModal();
      ui.closeBook();
      ui.closeHeroCodex();
      ui.closeGraph();
      ui.closeArchive();
      closeMiracleModalFlow();
      pausedByModal = false;
      syncWindowGame();
    }
  });
  window.addEventListener('keyup', (e) => {
    keysDown.delete(e.key.toLowerCase());
  });

  // Pointer drag + pinch zoom + click-to-focus + ruin hover tooltip
  let dragMoved = false;
  let downPos = { x: 0, y: 0 };
  let lastPinchDist = 0;

  canvas.addEventListener('pointerdown', (e) => {
    audio.unlockAndStart();
    ui.showRuinTooltip(null, 0, 0);
    canvas.setPointerCapture(e.pointerId);
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.size === 1) {
      dragMoved = false;
      downPos = { x: e.clientX, y: e.clientY };
    } else if (activePointers.size === 2) {
      const pts = [...activePointers.values()];
      lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    const prev = activePointers.get(e.pointerId);
    if (!prev) {
      // Hover tooltip for Megastructures, Singularities & Ancient Ruins when not dragging
      if (screen === 'playing' && !pausedByModal && e.pointerType !== 'touch') {
        const hoveredMega = renderer.pickMegastructureAtScreen(sim, e.clientX, e.clientY);
        if (hoveredMega) {
          ui.showMegastructureTooltip(hoveredMega, e.clientX, e.clientY);
        } else {
          const hoveredSing = renderer.pickSingularityAtScreen(sim, e.clientX, e.clientY);
          if (hoveredSing) {
            ui.showSingularityTooltip(hoveredSing, e.clientX, e.clientY);
          } else {
            const hoveredRuin = renderer.pickRuinAtScreen(sim, e.clientX, e.clientY);
            ui.showRuinTooltip(hoveredRuin, e.clientX, e.clientY);
          }
        }
      }
      return;
    }
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.size === 1) {
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) {
        dragMoved = true;
        pauseAutoFocusForManualControl();
        if (focused?.type === 'person') {
          focused = null; // manual pan unlocks hero tracking
          focusedByAutoFocus = false;
        }
      }
      if (dragMoved) {
        renderer.panByScreenDelta(dx, dy);
      }
    } else if (activePointers.size === 2) {
      dragMoved = true;
      pauseAutoFocusForManualControl();
      const pts = [...activePointers.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinchDist > 10 && dist > 10) {
        const cx = (pts[0].x + pts[1].x) * 0.5;
        const cy = (pts[0].y + pts[1].y) * 0.5;
        renderer.zoomAtScreen(cx, cy, dist / lastPinchDist);
      }
      lastPinchDist = dist;
    }
  });

  canvas.addEventListener('pointerleave', () => {
    ui.showRuinTooltip(null, 0, 0);
  });

  const endPointer = (e: PointerEvent) => {
    const wasSingle = activePointers.size === 1;
    activePointers.delete(e.pointerId);
    if (wasSingle && !dragMoved && screen === 'playing' && !pausedByModal) {
      const picked = renderer.pickAtScreen(sim, e.clientX, e.clientY);
      if (picked) {
        audio.playClick();
      }
      pauseAutoFocusForManualControl();
      focused = picked;
      focusedByAutoFocus = false;
      if (picked?.type === 'nation') {
        const n = sim.nations.find((x) => x.id === picked.id);
        if (n) renderer.panTo(n.centroidX, n.centroidY, Math.max(renderer.targetZoom, 1.02));
      } else if (picked?.type === 'person') {
        const p = sim.people.find((x) => x.id === picked.id);
        if (p) renderer.panTo(p.x, p.y, Math.max(renderer.targetZoom, 1.25));
      } else if (picked?.type === 'ruin') {
        const r = sim.ruins.find((x) => x.id === picked.id);
        if (r) renderer.panTo(r.x, r.y, Math.max(renderer.targetZoom, 1.2));
      } else if (picked?.type === 'megastructure') {
        const m = sim.megastructures.find((x) => x.id === picked.id && x.status !== 'destroyed');
        if (m) renderer.panTo(m.x, m.y, Math.max(renderer.targetZoom, 1.22));
      } else if (picked?.type === 'singularity') {
        const s = sim.singularities.find((x) => x.id === picked.id);
        if (s) renderer.panTo(s.x, s.y, Math.max(renderer.targetZoom, 1.25));
      }
      updateHudState();
      syncWindowGame();
    }
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      pauseAutoFocusForManualControl();
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      renderer.zoomAtScreen(e.clientX, e.clientY, factor);
    },
    { passive: false }
  );

  window.addEventListener('resize', () => {
    renderer.resize();
    if (graphWidgetVisible && sim) {
      ui.renderGraphWidget(sim, true);
    }
  });

  // Main Animation Loop
  let lastTime = performance.now();
  function frame(now: number): void {
    const dt = Math.max(0, Math.min(0.1, (now - lastTime) / 1000));
    lastTime = now;

    // Keyboard panning (WASD / Arrow keys)
    if (!pausedByModal) {
      const panSpeed = (460 / renderer.zoom) * dt;
      let kx = 0;
      let ky = 0;
      if (keysDown.has('w') || keysDown.has('arrowup')) ky -= panSpeed;
      if (keysDown.has('s') || keysDown.has('arrowdown')) ky += panSpeed;
      if (keysDown.has('a') || keysDown.has('arrowleft')) kx -= panSpeed;
      if (keysDown.has('d') || keysDown.has('arrowright')) kx += panSpeed;
      if (kx !== 0 || ky !== 0) {
        pauseAutoFocusForManualControl();
        if (focused?.type === 'person') {
          focused = null;
          focusedByAutoFocus = false;
        }
        renderer.targetCamX += kx;
        renderer.targetCamY += ky;
      }
    }

    // Subtle live map drift on title screen, active simulation during playing
    if (screen === 'playing' && !pausedByModal) {
      const holdingOnSpeech = isHoldingForNarration();
      const effSpeed = getEffectiveSpeed();
      const deltaYears = holdingOnSpeech ? 0 : effSpeed * YEARS_PER_SEC_AT_1X * dt;
      sim.step(deltaYears, dt);
      const focusInvalidated = validateActiveFocus();
      const spotlightForHud = userOverrodeCurrentNarration || autoFocusPausedByUser ? null : activeNarrationSpotlight;
      const spotlighting = isAutoFocusSpotlighting();
      ui.updateHUD(sim, focused, holdingOnSpeech, spotlighting, spotlightForHud);
      ui.updateAutoFocusStatus(autoFocusMode, autoFocusPausedByUser, spotlighting);
      if (focusInvalidated) {
        syncWindowGame();
      }

      const activeWar = sim.nations.some((n) => n.alive && n.eraStatus === '戦乱');
      audio.updateAmbientContext(dt, {
        activeWar,
        activeWorldWar: Boolean(sim.activeWorldWar),
        activeCrisis: Boolean(sim.activeCrisis),
      });
    } else if (screen === 'title') {
      // Gentle living animation behind title overlay
      sim.step(0, dt);
    }

    if (screen === 'playing' && sim) {
      ui.tickGraphAutoRotate(dt, sim);
    }

    const spotlightToDraw = userOverrodeCurrentNarration || autoFocusPausedByUser ? null : activeNarrationSpotlight;
    const autoFocusInsets =
      isAutoFocusSpotlighting() && focusedByAutoFocus ? getAutoFocusInsets() : null;
    renderer.render(sim, focused, dt, spotlightToDraw, autoFocusInsets);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot();

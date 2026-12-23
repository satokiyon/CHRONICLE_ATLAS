import {
  DEFAULT_AIVISSPEECH_USER_ADJUSTMENTS,
  DEFAULT_CHIBI_TONE,
  DEFAULT_CHIBI_VOICE,
  NARRATION_VOICE_PRESETS,
  resolveAivisSpeechEffectiveParams,
  sanitizeAivisSpeechAdjustments,
  type NarrationSubtitleState,
} from './audio';
import { CHIBI_VOICE_OPTIONS } from './ttsProviders';
import { getGreatPersonClassLabel, getHeroRoleCategory, getWorldEraName } from './civData';
import { HERO_BOOK_STYLE_LABELS, HERO_BOOK_STYLE_ORNAMENTS } from './heroBiography';
import { MAX_YEAR, type WorldSimulation } from './simulation';
import {
  ALL_EVENT_CATEGORIES,
  CRISIS_COERCION_LABELS,
  EVENT_CATEGORY_COLORS,
  EVENT_CATEGORY_LABELS,
  EVENT_FILTER_GROUPS,
  EVENT_FILTER_PRESETS,
  FONT_SIZE_SCALE_MAP,
  GENRE_LABELS,
  GRAPH_METRICS_ORDER,
  HERO_ROLE_CATEGORY_LABELS,
  NATION_STAT_MAX,
  categoriesForFilterGroups,
  computeWideSubtitleFontPx,
  formatHistoricalYear,
  getNationStatRank,
  matchesEventFilter,
  type AivisSpeechSpeakerSelection,
  type AivisSpeechStyleOption,
  type AivisSpeechUserAdjustments,
  type AncientRuin,
  type AutoFocusViewportInsets,
  type ChibiTtsStatus,
  type ChibiTtsToneId,
  type ChibiTtsVoiceId,
  type DivineMiracleChoice,
  type EventCategory,
  type EventFilterGroupId,
  type FocusTarget,
  type FontSizeSetting,
  type GoogleCloudVoiceSelection,
  type GraphMetric,
  type HeroRoleCategory,
  type Megastructure,
  type MiracleTarget,
  type NarrationSpotlight,
  type NarrationVoicePresetId,
  type NationHistoryPoint,
  type NotablePerson,
  type PastWorldRecord,
  type SingularitySite,
  type SpeedSetting,
  type TtsEngineId,
} from './types';

function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtPop(pop: number): string {
  if (pop >= 10000) return `${(pop / 10000).toFixed(1)}万人`;
  return `${pop.toLocaleString()}人`;
}

export interface UICallbacks {
  onStart: () => void;
  onRerollWorld: () => void;
  onRequestNewWorld: () => void;
  onConfirmNewWorld: () => void;
  onCancelNewWorld: () => void;
  onRequestReturnTitle: () => void;
  onConfirmReturnTitle: () => void;
  onReturnTitleFromEnding: () => void;
  onSetSpeed: (speed: SpeedSetting) => void;
  onResetCamera: () => void;
  onToggleAudio: () => boolean;
  onToggleNightMode: () => boolean;
  onToggleCompactMode: () => boolean;
  onSetFontSize: (size: FontSizeSetting) => void;
  onToggleGraphWidget: () => boolean;
  onToggleCompactFocusCard: () => boolean;
  onToggleGraphAutoRotate: () => boolean;
  onSetGraphRotateInterval: (seconds: number) => void;
  onGraphMetricChanged?: (metric: GraphMetric) => void;
  onToggleNarration: () => boolean;
  onToggleAutoFocus: () => boolean;
  onToggleAutoFocusBar: () => boolean;
  onHideAutoFocusBar: () => void;
  onResumeAutoFocus: () => void;
  onDisableAutoFocus: () => void;
  onSetNarrationPreset: (preset: NarrationVoicePresetId) => void;
  onSetTtsEngine: (engine: TtsEngineId) => void;
  onSetChibiVoice: (voice: ChibiTtsVoiceId) => void;
  onSetChibiTone: (tone: ChibiTtsToneId) => void;
  onSetGoogleCloudVoice: (voice: GoogleCloudVoiceSelection) => void;
  onSetAivisSpeechUrl: (url: string) => void;
  onSetAivisSpeechSpeaker: (speaker: AivisSpeechSpeakerSelection) => void;
  onSetAivisSpeechParams: (params: Partial<AivisSpeechUserAdjustments>) => void;
  onResetAivisSpeechParams: () => void;
  onRefreshAivisSpeechSpeakers: () => void;
  onSyncAivisSpeechUserDict: () => void;
  onDownloadAivisSpeechUserDict: () => void;
  onSetTtsApiKey: (engine: 'google_cloud' | 'gemini', apiKey: string) => void;
  onTestTts: () => void;
  onChangeEventFilter: (categories: EventCategory[]) => void;
  onSetBgmVolume: (vol: number) => void;
  onOpenMiracleModal: (target?: MiracleTarget) => void;
  onChangeMiracleTarget: (target: MiracleTarget) => void;
  onRerollMiracles: () => void;
  onSelectMiracle: (index: number) => void;
  onCloseMiracleModal: () => void;
  onFocus: (target: FocusTarget, pan?: boolean) => void;
  onJumpToCoords: (x: number, y: number, zoom?: number) => void;
  onOpenArchive: (isEnding?: boolean) => void;
  onCloseArchive: () => void;
  onOpenGraph: (nationId?: string | null) => void;
  onCloseGraph: () => void;
  onOpenHeroCodex: () => void;
  onCloseHeroCodex: () => void;
  onOpenBook: (personId: string) => void;
  onCloseBook: () => void;
  onOpenPastWorlds: () => void;
  onClosePastWorlds: () => void;
  onDeletePastWorld: (id: string) => void;
  onReplayPastWorldSeed: (seed: number) => void;
  onPlayClick: () => void;
  onPlayPageTurn: () => void;
  onHudLayoutChange?: () => void;
}

export class AtlasUI {
  private cb: UICallbacks;

  private hudRoot = document.getElementById('hud-root')!;
  private mapTooltip = document.getElementById('map-tooltip')!;
  private titleOverlay = document.getElementById('title-overlay')!;
  private hudYear = document.getElementById('hud-year')!;
  private hudEra = document.getElementById('hud-era')!;
  private hudProgress = document.getElementById('hud-progress')!;
  private hudMiniStats = document.getElementById('hud-mini-stats')!;
  private speedControls = document.getElementById('speed-controls')!;
  private btnAudio = document.getElementById('btn-audio')!;
  private btnNightMode = document.getElementById('btn-night-mode')!;
  private btnTitleNightMode = document.getElementById('btn-title-night-mode');
  private btnCompactMode = document.getElementById('btn-compact-mode')!;
  private btnCompactRestore = document.getElementById('btn-compact-restore')!;
  private btnNarration = document.getElementById('btn-narration')!;
  private btnEventFilter = document.getElementById('btn-event-filter')!;
  private btnTickerFilter = document.getElementById('btn-ticker-filter')!;
  private eventFilterPopover = document.getElementById('event-filter-popover')!;
  private eventFilterPresets = document.getElementById('event-filter-presets')!;
  private eventFilterGroups = document.getElementById('event-filter-groups')!;
  private eventFilterSubcats = document.getElementById('event-filter-subcats')!;
  private eventFilterSummary = document.getElementById('event-filter-summary')!;
  private btnAutoFocus = document.getElementById('btn-auto-focus')!;
  private btnAutofocusBarToggle = document.getElementById('btn-autofocus-bar-toggle')!;
  private autofocusStatusBar = document.getElementById('autofocus-status-bar')!;
  private autofocusStatusText = document.getElementById('autofocus-status-text')!;
  private btnAutofocusResume = document.getElementById('btn-autofocus-resume')!;
  private btnAutofocusDisable = document.getElementById('btn-autofocus-disable')!;
  private btnAutofocusHideBar = document.getElementById('btn-autofocus-hide-bar')!;
  private autoFocusBarVisible = true;
  private btnPastWorlds = document.getElementById('btn-past-worlds')!;
  private btnTitlePastWorlds = document.getElementById('btn-title-past-worlds');
  private narrationVoiceSelect = document.getElementById('narration-voice-select') as HTMLSelectElement;
  private ttsEngineSelect = document.getElementById('tts-engine-select') as HTMLSelectElement;
  private btnTtsSettings = document.getElementById('btn-tts-settings')!;
  private btnTitleTtsSettings = document.getElementById('btn-title-tts-settings');
  private ttsSettingsPopover = document.getElementById('tts-settings-popover')!;
  private ttsEnginePills = document.getElementById('tts-engine-pills')!;
  private ttsLocalNotice = document.getElementById('tts-local-notice');
  private ttsChibiSection = document.getElementById('tts-chibi-section')!;
  private ttsChibiVoiceSelect = document.getElementById('tts-chibi-voice-select') as HTMLSelectElement;
  private btnTtsChibiPreview = document.getElementById('btn-tts-chibi-preview')!;
  private ttsChibiToneSelect = document.getElementById('tts-chibi-tone-select') as HTMLSelectElement;
  private ttsChibiModelStatus = document.getElementById('tts-chibi-model-status')!;
  private ttsBrowserNote = document.getElementById('tts-browser-note')!;
  private ttsGoogleVoiceSection = document.getElementById('tts-google-voice-section')!;
  private ttsGoogleVoiceSelect = document.getElementById('tts-google-voice-select') as HTMLSelectElement;
  private btnTtsGoogleVoicePreview = document.getElementById('btn-tts-google-voice-preview')!;
  private ttsAivisSection = document.getElementById('tts-aivisspeech-section')!;
  private ttsAivisUrlInput = document.getElementById('tts-aivisspeech-url-input') as HTMLInputElement;
  private btnTtsAivisRefresh = document.getElementById('btn-tts-aivisspeech-refresh')!;
  private ttsAivisSpeakerSelect = document.getElementById('tts-aivisspeech-speaker-select') as HTMLSelectElement;
  private btnTtsAivisPreview = document.getElementById('btn-tts-aivisspeech-preview')!;
  private ttsAivisParamsBox = document.getElementById('tts-aivisspeech-params-box')!;
  private btnTtsAivisResetParams = document.getElementById('btn-tts-aivisspeech-reset-params')!;
  private btnTtsAivisSyncDict = document.getElementById('btn-tts-aivisspeech-sync-dict')!;
  private btnTtsAivisDownloadDict = document.getElementById('btn-tts-aivisspeech-download-dict')!;
  private ttsAivisDictStatus = document.getElementById('tts-aivisspeech-dict-status')!;
  private ttsKeySection = document.getElementById('tts-key-section')!;
  private ttsKeyLabel = document.getElementById('tts-key-label')!;
  private ttsKeyNote = document.getElementById('tts-key-note')!;
  private ttsApiKeyInput = document.getElementById('tts-api-key-input') as HTMLInputElement;
  private btnTtsKeyToggle = document.getElementById('btn-tts-key-toggle')!;
  private btnTtsKeyClear = document.getElementById('btn-tts-key-clear')!;
  private ttsStatusVoice = document.getElementById('tts-status-voice')!;
  private ttsStatusMsg = document.getElementById('tts-status-msg')!;
  private btnTtsTest = document.getElementById('btn-tts-test')!;
  private ttsSettingsPopoverOpen = false;
  private ttsEngine: TtsEngineId = 'chibi_tts';
  private ttsChibiVoice: ChibiTtsVoiceId = DEFAULT_CHIBI_VOICE;
  private ttsChibiTone: ChibiTtsToneId = DEFAULT_CHIBI_TONE;
  private ttsChibiStatus: ChibiTtsStatus = {
    supported: true,
    state: 'idle',
    progress: 0,
    lastError: null,
    availableVoices: ['shizuka', 'kasumi', 'mio', 'genbu', 'oboro', 'yamato'],
  };
  private ttsChibiVoicesSignature = '';
  private ttsGoogleCloudVoice: GoogleCloudVoiceSelection = 'auto';
  private ttsPresetId: NarrationVoicePresetId = 'deep_male';
  private ttsGoogleCloudApiKey = '';
  private ttsGeminiApiKey = '';
  private ttsAivisSpeechUrl = 'http://127.0.0.1:10101';
  private ttsAivisSpeechSpeaker: AivisSpeechSpeakerSelection = 'auto';
  private ttsAivisSpeechSpeakers: AivisSpeechStyleOption[] = [];
  private ttsAivisSpeechSpeakersSignature = '';
  private ttsAivisSpeechLoading = false;
  private ttsAivisSpeechError: string | null = null;
  private ttsAivisSpeechParams: AivisSpeechUserAdjustments = { ...DEFAULT_AIVISSPEECH_USER_ADJUSTMENTS };
  private ttsAivisUserDictSynced = false;
  private ttsAivisUserDictSyncing = false;
  private ttsAivisUserDictStatusText: string | null = null;
  private ttsAivisUserDictError: string | null = null;
  private ttsNightMode = false;
  private ttsVoiceSummary = 'ブラウザ標準';
  private ttsFallbackReason: string | null = null;
  private ttsSynthesizing = false;
  private ttsCacheSize = 0;
  private ttsCacheHits = 0;
  private ttsApiRequestCount = 0;
  private ttsSkippedRequests = 0;
  private bgmVolumeSlider = document.getElementById('bgm-volume') as HTMLInputElement;
  private crisisBanner = document.getElementById('crisis-banner')!;
  private crisisBannerTitle = document.getElementById('crisis-banner-title')!;
  private crisisBannerProgressText = document.getElementById('crisis-banner-progress-text')!;
  private crisisBannerProgress = document.getElementById('crisis-banner-progress')!;
  private crisisBannerCoalition = document.getElementById('crisis-banner-coalition')!;
  private tickerPanel = document.getElementById('ticker-panel')!;
  private tickerList = document.getElementById('ticker-list')!;
  private tickerCount = document.getElementById('ticker-count')!;
  private focusCard = document.getElementById('focus-card')!;
  private compactFocusPill = document.getElementById('compact-focus-pill')!;
  private compactFocusDot = document.getElementById('compact-focus-dot')!;
  private compactFocusLabel = document.getElementById('compact-focus-label')!;
  private btnCompactUnfocus = document.getElementById('btn-compact-unfocus')!;
  private narrationSubtitle = document.getElementById('narration-subtitle')!;
  private narrationSubtitleText = document.getElementById('narration-subtitle-text')!;
  private lastSubtitleText = '';
  private lastCompactFocusLabel: string | null = null;
  private lastCompactFocusTarget: FocusTarget = null;
  private lastCompactFocusCoords: { x: number; y: number } | null = null;

  // Archive Modal elements
  private archiveModal = document.getElementById('archive-modal')!;
  private archiveTitle = document.getElementById('archive-title')!;
  private btnArchiveNewWorld = document.getElementById('btn-archive-new-world')!;
  private btnArchiveReturnTitle = document.getElementById('btn-archive-return-title')!;
  private endingBanner = document.getElementById('ending-banner')!;
  private endingEpilogue = document.getElementById('ending-epilogue')!;
  private endingSummaryGrid = document.getElementById('ending-summary-grid')!;
  private filterSearch = document.getElementById('filter-search') as HTMLInputElement;
  private filterNation = document.getElementById('filter-nation') as HTMLSelectElement;
  private filterPerson = document.getElementById('filter-person') as HTMLSelectElement;
  private filterCats = document.getElementById('filter-cats')!;
  private archiveList = document.getElementById('archive-list')!;
  private archiveResultCount = document.getElementById('archive-result-count')!;
  private btnArchiveTabAll = document.getElementById('btn-archive-tab-all')!;
  private btnArchiveTabHighlights = document.getElementById('btn-archive-tab-highlights')!;
  private archiveHighlightOnly = false;

  // Rise & Fall Graph Modal elements
  private graphModal = document.getElementById('graph-modal')!;
  private graphTitle = document.getElementById('graph-title')!;
  private graphMetricTabs = document.getElementById('graph-metric-tabs')!;
  private btnGraphAutoRotate = document.getElementById('btn-graph-auto-rotate')!;
  private graphCanvas = document.getElementById('graph-canvas') as HTMLCanvasElement;
  private graphTooltip = document.getElementById('graph-tooltip')!;
  private graphLegend = document.getElementById('graph-legend')!;
  private graphSummaryText = document.getElementById('graph-summary-text')!;
  private graphMetric: GraphMetric = 'power';
  private graphVisibleNationIds = new Set<string>();
  private graphHighlightNationId: string | null = null;
  private graphCurrentSim: WorldSimulation | null = null;

  // Always-Visible Rise & Fall Graph Widget & Font Size controls
  private titleFontSizeBar = document.getElementById('title-font-size-bar');
  private hudFontSizeSelect = document.getElementById('hud-font-size-select') as HTMLSelectElement | null;
  private btnGraphWidgetToggle = document.getElementById('btn-graph-widget-toggle')!;
  private btnCompactFocusCardToggle = document.getElementById('btn-compact-focus-card-toggle')!;
  private graphWidget = document.getElementById('graph-widget')!;
  private btnGraphWidgetMetric = document.getElementById('btn-graph-widget-metric')!;
  private btnGraphWidgetPrev = document.getElementById('btn-graph-widget-prev')!;
  private btnGraphWidgetNext = document.getElementById('btn-graph-widget-next')!;
  private btnGraphWidgetRotate = document.getElementById('btn-graph-widget-rotate')!;
  private graphWidgetIntervalSelect = document.getElementById('graph-widget-interval') as HTMLSelectElement | null;
  private graphModalIntervalSelect = document.getElementById('graph-modal-interval') as HTMLSelectElement | null;
  private btnGraphWidgetExpand = document.getElementById('btn-graph-widget-expand')!;
  private btnGraphWidgetClose = document.getElementById('btn-graph-widget-close')!;
  private graphWidgetCanvas = document.getElementById('graph-widget-canvas') as HTMLCanvasElement;
  private graphWidgetLegend = document.getElementById('graph-widget-legend')!;
  private fontSize: FontSizeSetting = 'normal';
  private compactMode = false;
  private graphWidgetVisible = false;
  private compactFocusCardVisible = false;
  private graphAutoRotate = true;
  private graphRotateElapsed = 0;
  private graphRotateIntervalSec = 60;
  private lastWidgetSim: WorldSimulation | null = null;
  private lastWidgetRenderYear = -999;
  private lastWidgetRenderMetric: GraphMetric | null = null;
  private lastWidgetRenderCompact: boolean | null = null;
  private lastWidgetRenderNight: boolean | null = null;
  private lastWidgetRenderFontSize: FontSizeSetting | null = null;
  private lastWidgetRenderWidth = 0;
  private lastWidgetRenderHeight = 0;

  // Hero Codex / Encyclopedia (英雄録) Modal elements
  private heroCodexModal = document.getElementById('hero-codex-modal')!;
  private heroCodexSubtitle = document.getElementById('hero-codex-subtitle')!;
  private heroFilterSearch = document.getElementById('hero-filter-search') as HTMLInputElement;
  private heroFilterNation = document.getElementById('hero-filter-nation') as HTMLSelectElement;
  private heroFilterEra = document.getElementById('hero-filter-era') as HTMLSelectElement;
  private heroFilterSort = document.getElementById('hero-filter-sort') as HTMLSelectElement;
  private heroFilterRoleCats = document.getElementById('hero-filter-role-cats')!;
  private heroCodexList = document.getElementById('hero-codex-list')!;
  private heroCodexCount = document.getElementById('hero-codex-count')!;
  private selectedHeroRoleCat: HeroRoleCategory | 'all' = 'all';

  // Book Modal elements
  private bookModal = document.getElementById('book-modal')!;
  private bookSpread = document.getElementById('book-spread')!;
  private bookMetaFooter = document.getElementById('book-meta-footer')!;
  private btnBookJump = document.getElementById('btn-book-jump')!;
  private currentBookPerson: NotablePerson | null = null;

  // Divine Miracle Modal elements
  private miracleModal = document.getElementById('miracle-modal')!;
  private miracleTargetSelect = document.getElementById('miracle-target-select') as HTMLSelectElement;
  private miracleGrid = document.getElementById('miracle-grid')!;
  private miracleSubtitle = document.getElementById('miracle-subtitle')!;

  // Confirm New World / Return Title & Past Worlds Modals
  private confirmNewWorldModal = document.getElementById('confirm-new-world-modal')!;
  private confirmNewWorldTitle = document.getElementById('confirm-new-world-title')!;
  private confirmNewWorldBody = document.getElementById('confirm-new-world-body')!;
  private btnConfirmNewWorldOk = document.getElementById('btn-confirm-new-world-ok')!;
  private confirmModalMode: 'new_world' | 'return_title' = 'new_world';
  private pastWorldsModal = document.getElementById('past-worlds-modal')!;
  private pastWorldsList = document.getElementById('past-worlds-list')!;
  private pastWorldsCountText = document.getElementById('past-worlds-count-text')!;
  private expandedPastWorldId: string | null = null;

  private nightMode = false;
  private selectedCategory: EventCategory | 'all' = 'all';
  private enabledEventCategories = new Set<EventCategory>(ALL_EVENT_CATEGORIES);
  private eventFilterPopoverOpen = false;
  private lastTickerEventId = '';
  private lastTickerFilterKey = '';
  private lastTickerVisibleCount = 0;
  private lastFocusKey = '';
  private lastFocusUpdateTick = 0;
  private lastCrisisCoords: { x: number; y: number } | null = null;
  private actionBar = document.querySelector<HTMLElement>('.action-bar');
  private timePanel = document.querySelector<HTMLElement>('.time-panel');
  private hudStatusStrip = document.querySelector<HTMLElement>('.hud-status-strip');
  private hudBottomLeftDock = document.querySelector<HTMLElement>('.hud-bottom-left-dock');
  private hudBottomLeftTitle = document.getElementById('hud-bottom-left-title');
  private hudBottomRightDock = document.querySelector<HTMLElement>('.hud-bottom-right-dock');
  private layoutObserver: ResizeObserver | null = null;
  private lastWideSubtitleBottomPx = 18;

  constructor(cb: UICallbacks) {
    this.cb = cb;
    this.bindStaticEvents();
    this.buildCategoryPills();
    this.buildHeroRoleCategoryPills();
    this.renderEventFilterUI();
    this.initWideHudLayoutObserver();
  }

  private initWideHudLayoutObserver(): void {
    const scheduleUpdate = () => {
      this.updateWideHudLayout();
    };
    window.addEventListener('resize', scheduleUpdate);
    if (typeof ResizeObserver !== 'undefined') {
      this.layoutObserver = new ResizeObserver(() => {
        this.updateWideHudLayout();
      });
      if (this.actionBar) this.layoutObserver.observe(this.actionBar);
      if (this.timePanel) this.layoutObserver.observe(this.timePanel);
      if (this.hudBottomLeftDock) this.layoutObserver.observe(this.hudBottomLeftDock);
      if (this.hudBottomLeftTitle) this.layoutObserver.observe(this.hudBottomLeftTitle);
      if (this.hudBottomRightDock) this.layoutObserver.observe(this.hudBottomRightDock);
    }
    requestAnimationFrame(() => this.updateWideHudLayout());
  }

  public updateWideHudLayout(): void {
    const rootStyle = this.hudRoot.style;
    if (this.actionBar) {
      const rect = this.actionBar.getBoundingClientRect();
      if (rect.height > 0) {
        const topPx = Math.max(52, Math.ceil(rect.bottom + 8));
        rootStyle.setProperty('--hud-right-top', `${topPx}px`);
      }
    }
    const focusShown =
      this.focusCard.classList.contains('visible') &&
      (!this.compactMode || this.compactFocusCardVisible);
    const anyRightVisible = this.graphWidgetVisible || focusShown;
    let rightDockRect: DOMRect | null = null;
    if (this.hudBottomRightDock) {
      if (anyRightVisible) {
        rightDockRect = this.hudBottomRightDock.getBoundingClientRect();
        const colW = Math.ceil(rightDockRect.width);
        rootStyle.setProperty('--hud-right-col-width', `${colW}px`);
      } else {
        rootStyle.setProperty('--hud-right-col-width', '0px');
      }
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isWideLandscape = vw >= 760 && vw > vh;
    if (!isWideLandscape) {
      rootStyle.removeProperty('--subtitle-left');
      rootStyle.removeProperty('--subtitle-width');
      rootStyle.removeProperty('--subtitle-bottom');
      rootStyle.removeProperty('--subtitle-max-height');
      this.cb.onHudLayoutChange?.();
      return;
    }

    const fontScale = this.getFontScale();
    const isShortLandscape = vh <= 480;
    const edgeMargin = this.compactMode ? 12 : 16;
    const widgetGap = 14;
    const cookieClearBottom = isShortLandscape ? 12 : 58;

    const rightBoundX =
      anyRightVisible && rightDockRect && rightDockRect.width > 4
        ? Math.max(edgeMargin + 260, Math.floor(rightDockRect.left) - widgetGap)
        : vw - edgeMargin;

    let topBoundY = 64;
    const topEls = [this.actionBar, this.timePanel, this.hudStatusStrip, this.crisisBanner];
    for (const el of topEls) {
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (r.height > 4 && r.width > 4) {
        topBoundY = Math.max(topBoundY, Math.ceil(r.bottom) + 10);
      }
    }
    topBoundY = Math.min(topBoundY, Math.floor(vh * 0.42));

    let hasLeftDock = false;
    let leftDockRight = 0;
    let leftDockTop = vh;
    if (this.hudBottomLeftDock) {
      const leftRect = this.hudBottomLeftDock.getBoundingClientRect();
      if (leftRect.width > 4 && leftRect.height > 4) {
        hasLeftDock = true;
        leftDockRight = Math.ceil(leftRect.right);
        leftDockTop = Math.floor(leftRect.top);
      }
    }
    if (this.hudBottomLeftTitle) {
      const titleRect = this.hudBottomLeftTitle.getBoundingClientRect();
      if (titleRect.width > 4 && titleRect.height > 4) {
        hasLeftDock = true;
        leftDockRight = Math.max(leftDockRight, Math.ceil(titleRect.right));
      }
    }

    const maxCapWidth = Math.round(Math.min(vw * 0.86, 1140 * (0.78 + 0.22 * fontScale)));
    const minCorridorWidth = Math.round(520 * (0.85 + 0.15 * fontScale));

    let zoneLeft = edgeMargin;
    let zoneRight = rightBoundX;
    let subtitleBottom = cookieClearBottom;
    let availHeight = Math.max(72, vh - subtitleBottom - topBoundY);

    if (hasLeftDock) {
      const corridorLeft = leftDockRight + widgetGap;
      const corridorWidth = rightBoundX - corridorLeft;
      const aboveBottom = Math.max(cookieClearBottom, vh - leftDockTop + 12);
      const aboveAvailHeight = leftDockTop - 12 - topBoundY;

      if (!this.compactMode && corridorWidth >= minCorridorWidth) {
        // Plenty of open horizontal corridor between left ticker & right dock
        zoneLeft = corridorLeft;
        zoneRight = rightBoundX;
        subtitleBottom = isShortLandscape ? 12 : 18;
        availHeight = Math.max(72, vh - subtitleBottom - topBoundY);
      } else if (aboveAvailHeight >= 84 || corridorWidth < 280) {
        // Place cleanly above the left-bottom dock across the full width left of the right column
        zoneLeft = edgeMargin;
        zoneRight = rightBoundX;
        subtitleBottom = aboveBottom;
        availHeight = Math.max(68, aboveAvailHeight);
      } else {
        // Cramped vertical height (e.g. short landscape phone): use corridor
        zoneLeft = corridorLeft;
        zoneRight = rightBoundX;
        subtitleBottom = 12;
        availHeight = Math.max(68, vh - subtitleBottom - topBoundY);
      }
    }

    const availWidth = Math.max(240, zoneRight - zoneLeft);
    const subtitleWidth = Math.min(maxCapWidth, availWidth);
    const subtitleCenterX = Math.round(zoneLeft + availWidth / 2);

    const fontPx = computeWideSubtitleFontPx(this.fontSize, vw);
    const desiredLines = isShortLandscape ? 2 : 4;
    const verticalPad = Math.round(26 * (0.85 + 0.15 * fontScale));
    const desiredMaxHeight = Math.ceil(fontPx * 1.5 * desiredLines + verticalPad);
    const minTwoLineHeight = Math.ceil(fontPx * 1.5 * 2 + verticalPad);
    const safeHeightCap = Math.max(minTwoLineHeight, Math.floor(availHeight * 0.62));
    const subtitleMaxHeight = Math.min(desiredMaxHeight, Math.max(68, Math.min(availHeight, safeHeightCap)));

    this.lastWideSubtitleBottomPx = Math.round(subtitleBottom);
    rootStyle.setProperty('--subtitle-left', `${subtitleCenterX}px`);
    rootStyle.setProperty('--subtitle-width', `${Math.round(subtitleWidth)}px`);
    rootStyle.setProperty('--subtitle-bottom', `calc(${Math.round(subtitleBottom)}px + env(safe-area-inset-bottom, 0px))`);
    rootStyle.setProperty('--subtitle-max-height', `${Math.round(subtitleMaxHeight)}px`);
    this.cb.onHudLayoutChange?.();
  }

  /** 現在の文字サイズと画面サイズに応じた字幕1行分のボックス高さを算出する */
  private computeSingleLineSubtitleHeight(vw: number, vh: number): number {
    const isWideLandscape = vw >= 760 && vw > vh;
    if (isWideLandscape) {
      const fontPx = computeWideSubtitleFontPx(this.fontSize, vw);
      const isShortLandscape = vh <= 480;
      let lineHeight = 1.5;
      let verticalPad = 24;
      switch (this.fontSize) {
        case 'large':
          verticalPad = 26;
          break;
        case 'xlarge':
          verticalPad = 28;
          break;
        case 'xxlarge':
          lineHeight = 1.48;
          verticalPad = 30;
          break;
        case 'xxxlarge':
          lineHeight = 1.46;
          verticalPad = 32;
          break;
        case 'max':
          lineHeight = 1.44;
          verticalPad = 36;
          break;
        default:
          break;
      }
      if (isShortLandscape) {
        verticalPad = 16;
      }
      return Math.ceil(fontPx * lineHeight + verticalPad);
    }
    const fontScale = this.getFontScale();
    const fontPx = Math.round(14 * fontScale);
    const verticalPad = Math.round(20 * (0.85 + 0.15 * fontScale));
    return Math.ceil(fontPx * 1.45 + verticalPad);
  }

  /**
   * 自動フォーカス時の可視マップ領域（右ドック・朗読字幕を除いた範囲）のインセットを実測する。
   * 文字サイズ変更によるウィジェット幅・字幕高さの変化も自動反映される。
   * 字幕は行数変動で上に寄り過ぎないよう、常に「字幕下端位置＋1行分の高さ」を基準にする。
   */
  public getAutoFocusViewportInsets(narrationEnabled: boolean): AutoFocusViewportInsets {
    const vw = Math.max(1, window.innerWidth);
    const vh = Math.max(1, window.innerHeight);

    // 1. 右ドック（常時グラフ・常時情報／フォーカスカード）の占有幅
    let rightPx = 0;
    const focusShown =
      this.focusCard.classList.contains('visible') &&
      (!this.compactMode || this.compactFocusCardVisible);
    const anyRightVisible = this.graphWidgetVisible || focusShown;
    if (anyRightVisible && this.hudBottomRightDock) {
      const rect = this.hudBottomRightDock.getBoundingClientRect();
      // 画面右側に配置されているレイアウトのみ右インセットとして採用する（縦画面の全幅下部配置を除外）
      if (rect.width > 4 && rect.height > 4 && rect.left > vw * 0.25 && rect.right > vw * 0.5) {
        rightPx = Math.min(Math.floor(vw * 0.52), Math.max(0, Math.round(vw - rect.left)));
      }
    }

    // 2. 朗読字幕の下端位置＋1行分のボックス高さ（3〜4行になっても1行分基準で固定）
    let bottomPx = 0;
    if (narrationEnabled) {
      const isWideLandscape = vw >= 760 && vw > vh;
      let subtitleBottomMargin = isWideLandscape
        ? this.lastWideSubtitleBottomPx
        : this.compactMode
          ? 104
          : 140;
      if (this.narrationSubtitle.classList.contains('visible')) {
        const subRect = this.narrationSubtitle.getBoundingClientRect();
        if (subRect.height > 4 && subRect.width > 4) {
          subtitleBottomMargin = Math.max(0, Math.round(vh - subRect.bottom));
        }
      }
      const singleLineHeight = this.computeSingleLineSubtitleHeight(vw, vh);
      bottomPx = Math.min(Math.floor(vh * 0.45), Math.max(0, subtitleBottomMargin + singleLineHeight));
    }

    return { rightPx, bottomPx };
  }

  private bindStaticEvents(): void {
    document.getElementById('btn-start')!.addEventListener('click', () => {
      this.cb.onStart();
    });
    document.getElementById('btn-title-reroll')!.addEventListener('click', () => {
      this.cb.onPlayPageTurn();
      this.cb.onRerollWorld();
    });
    document.getElementById('btn-hero-codex')!.addEventListener('click', () => {
      this.cb.onPlayPageTurn();
      this.cb.onOpenHeroCodex();
    });
    document.getElementById('btn-archive-hero-codex')!.addEventListener('click', () => {
      this.cb.onPlayPageTurn();
      this.cb.onOpenHeroCodex();
    });
    document.getElementById('btn-hero-codex-close')!.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.cb.onCloseHeroCodex();
    });
    document.getElementById('btn-graph')!.addEventListener('click', () => {
      this.cb.onPlayPageTurn();
      this.cb.onOpenGraph(null);
    });
    document.getElementById('btn-archive-graph')!.addEventListener('click', () => {
      this.cb.onPlayPageTurn();
      this.cb.onOpenGraph(null);
    });
    document.getElementById('btn-archive')!.addEventListener('click', () => {
      this.cb.onPlayPageTurn();
      this.cb.onOpenArchive(false);
    });
    document.getElementById('btn-reset-cam')!.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.cb.onResetCamera();
    });
    document.getElementById('btn-new-world')!.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.cb.onRequestNewWorld();
    });
    document.getElementById('btn-return-title')!.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.cb.onRequestReturnTitle();
    });
    this.btnAudio.addEventListener('click', () => {
      const muted = this.cb.onToggleAudio();
      this.setAudioButtonState(muted);
    });
    this.btnNightMode.addEventListener('click', () => {
      this.cb.onPlayClick();
      const enabled = this.cb.onToggleNightMode();
      this.setNightModeState(enabled);
    });
    this.btnTitleNightMode?.addEventListener('click', () => {
      this.cb.onPlayClick();
      const enabled = this.cb.onToggleNightMode();
      this.setNightModeState(enabled);
    });
    this.btnCompactMode.addEventListener('click', () => {
      this.cb.onPlayClick();
      const enabled = this.cb.onToggleCompactMode();
      this.setCompactModeState(enabled);
    });
    this.btnCompactRestore.addEventListener('click', () => {
      this.cb.onPlayClick();
      const enabled = this.cb.onToggleCompactMode();
      this.setCompactModeState(enabled);
    });
    this.btnCompactUnfocus.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onPlayClick();
      this.cb.onFocus(null, false);
    });
    this.compactFocusPill.addEventListener('click', () => {
      if (this.lastCompactFocusTarget) {
        this.cb.onPlayClick();
        this.cb.onFocus(this.lastCompactFocusTarget, true);
      } else if (this.lastCompactFocusCoords) {
        this.cb.onPlayClick();
        this.cb.onJumpToCoords(this.lastCompactFocusCoords.x, this.lastCompactFocusCoords.y, 1.2);
      }
    });
    this.btnNarration.addEventListener('click', () => {
      const enabled = this.cb.onToggleNarration();
      this.btnNarration.textContent = enabled ? '朗読: ON' : '朗読: OFF';
      this.btnNarration.classList.toggle('active', enabled);
    });
    this.btnEventFilter.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onPlayClick();
      this.toggleEventFilterPopover();
    });
    this.btnTickerFilter.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onPlayClick();
      this.toggleEventFilterPopover();
    });
    document.getElementById('btn-event-filter-close')!.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.closeEventFilterPopover();
    });
    document.getElementById('btn-event-filter-all')!.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.cb.onChangeEventFilter([...ALL_EVENT_CATEGORIES]);
    });
    document.getElementById('btn-event-filter-none')!.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.cb.onChangeEventFilter([]);
    });
    this.eventFilterPresets.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-preset]');
      if (!btn) return;
      const preset = EVENT_FILTER_PRESETS.find((p) => p.id === btn.dataset.preset);
      if (!preset) return;
      this.cb.onPlayClick();
      this.cb.onChangeEventFilter(categoriesForFilterGroups(preset.groups));
    });
    this.eventFilterGroups.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-group]');
      if (!btn) return;
      const group = EVENT_FILTER_GROUPS.find((g) => g.id === (btn.dataset.group as EventFilterGroupId));
      if (!group) return;
      this.cb.onPlayClick();
      const next = new Set(this.enabledEventCategories);
      const allOn = group.categories.every((c) => next.has(c));
      if (allOn) {
        for (const c of group.categories) next.delete(c);
      } else {
        for (const c of group.categories) next.add(c);
      }
      this.cb.onChangeEventFilter([...next]);
    });
    this.eventFilterSubcats.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-subcat]');
      if (!btn) return;
      const cat = btn.dataset.subcat as EventCategory;
      this.cb.onPlayClick();
      const next = new Set(this.enabledEventCategories);
      if (next.has(cat)) {
        next.delete(cat);
      } else {
        next.add(cat);
      }
      this.cb.onChangeEventFilter([...next]);
    });
    document.addEventListener('pointerdown', (e) => {
      const target = e.target as Node | null;
      if (this.eventFilterPopoverOpen) {
        if (
          !target ||
          (!this.eventFilterPopover.contains(target) &&
            !this.btnEventFilter.contains(target) &&
            !this.btnTickerFilter.contains(target))
        ) {
          this.closeEventFilterPopover();
        }
      }
      if (this.ttsSettingsPopoverOpen) {
        if (
          !target ||
          (!this.ttsSettingsPopover.contains(target) &&
            !this.btnTtsSettings.contains(target) &&
            !(this.btnTitleTtsSettings && this.btnTitleTtsSettings.contains(target)) &&
            !this.ttsEngineSelect.contains(target))
        ) {
          this.closeTtsSettingsPopover();
        }
      }
    });
    this.btnAutoFocus.addEventListener('click', () => {
      this.cb.onPlayClick();
      const enabled = this.cb.onToggleAutoFocus();
      this.setAutoFocusButtonState(enabled);
    });
    this.btnAutofocusBarToggle.addEventListener('click', () => {
      this.cb.onPlayClick();
      const visible = this.cb.onToggleAutoFocusBar();
      this.setAutoFocusBarVisible(visible);
    });
    this.btnAutofocusHideBar.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.cb.onHideAutoFocusBar();
    });
    this.narrationVoiceSelect.addEventListener('change', () => {
      this.cb.onPlayClick();
      this.cb.onSetNarrationPreset(this.narrationVoiceSelect.value as NarrationVoicePresetId);
    });
    this.ttsEngineSelect.addEventListener('change', () => {
      const engine = this.ttsEngineSelect.value as TtsEngineId;
      this.cb.onPlayClick();
      this.cb.onSetTtsEngine(engine);
      if (engine === 'google_cloud' || engine === 'gemini') {
        const key = engine === 'google_cloud' ? this.ttsGoogleCloudApiKey : this.ttsGeminiApiKey;
        if (!key.trim()) {
          this.toggleTtsSettingsPopover(true);
        }
      }
    });
    this.btnTtsSettings.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onPlayClick();
      this.closeEventFilterPopover();
      this.toggleTtsSettingsPopover();
    });
    this.btnTitleTtsSettings?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onPlayClick();
      this.toggleTtsSettingsPopover();
    });
    document.getElementById('btn-tts-settings-close')!.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.closeTtsSettingsPopover();
    });
    document.getElementById('btn-tts-settings-done')!.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.closeTtsSettingsPopover();
    });
    this.ttsEnginePills.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-tts-engine]');
      if (!btn) return;
      const engine = btn.dataset.ttsEngine as TtsEngineId;
      this.cb.onPlayClick();
      this.cb.onSetTtsEngine(engine);
    });
    this.ttsChibiVoiceSelect.addEventListener('change', () => {
      this.cb.onPlayClick();
      this.cb.onSetChibiVoice(this.ttsChibiVoiceSelect.value as ChibiTtsVoiceId);
    });
    this.ttsChibiToneSelect.addEventListener('change', () => {
      this.cb.onPlayClick();
      this.cb.onSetChibiTone(this.ttsChibiToneSelect.value as ChibiTtsToneId);
    });
    this.btnTtsChibiPreview.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.cb.onTestTts();
    });
    this.ttsGoogleVoiceSelect.addEventListener('change', () => {
      this.cb.onPlayClick();
      this.cb.onSetGoogleCloudVoice(this.ttsGoogleVoiceSelect.value as GoogleCloudVoiceSelection);
    });
    const syncTypedAivisUrl = () => {
      if (this.ttsEngine === 'aivisspeech') {
        const typed = this.ttsAivisUrlInput.value.trim();
        if (typed && typed !== this.ttsAivisSpeechUrl) {
          this.cb.onSetAivisSpeechUrl(typed);
        }
      }
    };
    this.ttsAivisUrlInput.addEventListener('change', () => {
      this.cb.onSetAivisSpeechUrl(this.ttsAivisUrlInput.value);
    });
    this.btnTtsAivisRefresh.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.cb.onSetAivisSpeechUrl(this.ttsAivisUrlInput.value);
      this.cb.onRefreshAivisSpeechSpeakers();
    });
    this.ttsAivisSpeakerSelect.addEventListener('change', () => {
      this.cb.onPlayClick();
      this.cb.onSetAivisSpeechSpeaker(this.ttsAivisSpeakerSelect.value);
    });
    this.btnTtsAivisPreview.addEventListener('click', () => {
      this.cb.onPlayClick();
      syncTypedAivisUrl();
      this.cb.onTestTts();
    });
    this.ttsAivisParamsBox.addEventListener('input', (e) => {
      const input = e.target as HTMLInputElement | null;
      const key = input?.dataset?.aivisParam as keyof AivisSpeechUserAdjustments | undefined;
      if (!key || !input) return;
      const val = Number(input.value);
      if (!Number.isFinite(val)) return;
      this.ttsAivisSpeechParams = sanitizeAivisSpeechAdjustments({
        ...this.ttsAivisSpeechParams,
        [key]: val,
      });
      this.renderAivisSpeechParamsUI();
      this.cb.onSetAivisSpeechParams({ [key]: val });
    });
    this.btnTtsAivisResetParams.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.ttsAivisSpeechParams = { ...DEFAULT_AIVISSPEECH_USER_ADJUSTMENTS };
      this.renderAivisSpeechParamsUI();
      this.cb.onResetAivisSpeechParams();
    });
    this.btnTtsAivisSyncDict.addEventListener('click', () => {
      this.cb.onPlayClick();
      syncTypedAivisUrl();
      this.cb.onSyncAivisSpeechUserDict();
    });
    this.btnTtsAivisDownloadDict.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.cb.onDownloadAivisSpeechUserDict();
    });
    const syncTypedApiKeyBeforeTest = () => {
      if (this.ttsEngine === 'google_cloud' || this.ttsEngine === 'gemini') {
        const currentStored = this.ttsEngine === 'google_cloud' ? this.ttsGoogleCloudApiKey : this.ttsGeminiApiKey;
        if (this.ttsApiKeyInput.value !== currentStored) {
          this.cb.onSetTtsApiKey(this.ttsEngine, this.ttsApiKeyInput.value);
        }
      } else if (this.ttsEngine === 'aivisspeech') {
        syncTypedAivisUrl();
      }
    };
    this.btnTtsGoogleVoicePreview.addEventListener('click', () => {
      this.cb.onPlayClick();
      syncTypedApiKeyBeforeTest();
      this.cb.onTestTts();
    });
    this.ttsApiKeyInput.addEventListener('input', () => {
      if (this.ttsEngine === 'google_cloud' || this.ttsEngine === 'gemini') {
        this.cb.onSetTtsApiKey(this.ttsEngine, this.ttsApiKeyInput.value);
      }
    });
    this.ttsApiKeyInput.addEventListener('change', () => {
      if (this.ttsEngine === 'google_cloud' || this.ttsEngine === 'gemini') {
        this.cb.onSetTtsApiKey(this.ttsEngine, this.ttsApiKeyInput.value);
      }
    });
    this.btnTtsKeyToggle.addEventListener('click', () => {
      this.cb.onPlayClick();
      const masked = this.ttsApiKeyInput.classList.toggle('masked');
      this.btnTtsKeyToggle.textContent = masked ? '表示' : '隠す';
    });
    this.btnTtsKeyClear.addEventListener('click', () => {
      this.cb.onPlayClick();
      if (this.ttsEngine === 'google_cloud' || this.ttsEngine === 'gemini') {
        this.ttsApiKeyInput.value = '';
        this.cb.onSetTtsApiKey(this.ttsEngine, '');
      }
    });
    this.btnTtsTest.addEventListener('click', () => {
      this.cb.onPlayClick();
      syncTypedApiKeyBeforeTest();
      this.cb.onTestTts();
    });
    this.bgmVolumeSlider.addEventListener('input', () => {
      const val = Number(this.bgmVolumeSlider.value) / 100;
      this.cb.onSetBgmVolume(val);
    });
    this.crisisBanner.addEventListener('click', () => {
      if (this.lastCrisisCoords) {
        this.cb.onPlayClick();
        this.cb.onJumpToCoords(this.lastCrisisCoords.x, this.lastCrisisCoords.y, 1.18);
      }
    });

    this.speedControls.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-speed]');
      if (!btn) return;
      const raw = btn.dataset.speed ?? '1';
      const spd: SpeedSetting = raw === 'full_narration' ? 'full_narration' : Number(raw);
      this.cb.onPlayClick();
      this.cb.onSetSpeed(spd);
    });

    document.getElementById('btn-archive-close')!.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.cb.onCloseArchive();
    });
    this.btnArchiveNewWorld.addEventListener('click', () => {
      this.cb.onPlayPageTurn();
      this.cb.onCloseArchive();
      this.cb.onRerollWorld();
    });
    this.btnArchiveReturnTitle.addEventListener('click', () => {
      this.cb.onPlayPageTurn();
      this.cb.onReturnTitleFromEnding();
    });

    document.getElementById('btn-graph-close')!.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.cb.onCloseGraph();
    });
    this.graphMetricTabs.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-metric]');
      if (!btn) return;
      this.cb.onPlayClick();
      this.setGraphMetric(btn.dataset.metric as GraphMetric, this.graphCurrentSim ?? this.lastWidgetSim, true);
    });
    this.btnGraphAutoRotate.addEventListener('click', () => {
      this.cb.onPlayClick();
      const enabled = this.cb.onToggleGraphAutoRotate();
      this.setGraphAutoRotate(enabled);
    });
    const onIntervalChange = (sel: HTMLSelectElement | null) => {
      if (!sel) return;
      const sec = Number(sel.value);
      if (Number.isFinite(sec)) {
        this.cb.onPlayClick();
        this.cb.onSetGraphRotateInterval(sec);
      }
    };
    this.graphWidgetIntervalSelect?.addEventListener('change', () => onIntervalChange(this.graphWidgetIntervalSelect));
    this.graphModalIntervalSelect?.addEventListener('change', () => onIntervalChange(this.graphModalIntervalSelect));
    this.btnGraphWidgetToggle.addEventListener('click', () => {
      this.cb.onPlayClick();
      const visible = this.cb.onToggleGraphWidget();
      this.setGraphWidgetVisible(visible, this.lastWidgetSim ?? undefined);
    });
    this.btnCompactFocusCardToggle.addEventListener('click', () => {
      this.cb.onPlayClick();
      const visible = this.cb.onToggleCompactFocusCard();
      this.setCompactFocusCardVisible(visible);
    });
    this.btnGraphWidgetClose.addEventListener('click', () => {
      this.cb.onPlayClick();
      const visible = this.cb.onToggleGraphWidget();
      this.setGraphWidgetVisible(visible, this.lastWidgetSim ?? undefined);
    });
    this.btnGraphWidgetExpand.addEventListener('click', () => {
      this.cb.onPlayPageTurn();
      this.cb.onOpenGraph(null);
    });
    this.graphWidgetCanvas.addEventListener('click', () => {
      this.cb.onPlayPageTurn();
      this.cb.onOpenGraph(null);
    });
    this.btnGraphWidgetMetric.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.stepGraphMetric(1, this.lastWidgetSim);
    });
    this.btnGraphWidgetPrev.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.stepGraphMetric(-1, this.lastWidgetSim);
    });
    this.btnGraphWidgetNext.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.stepGraphMetric(1, this.lastWidgetSim);
    });
    this.btnGraphWidgetRotate.addEventListener('click', () => {
      this.cb.onPlayClick();
      const enabled = this.cb.onToggleGraphAutoRotate();
      this.setGraphAutoRotate(enabled);
    });
    this.titleFontSizeBar?.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-font-size]');
      if (!btn) return;
      const size = btn.dataset.fontSize as FontSizeSetting;
      this.cb.onPlayClick();
      this.cb.onSetFontSize(size);
    });
    this.hudFontSizeSelect?.addEventListener('change', () => {
      const size = this.hudFontSizeSelect!.value as FontSizeSetting;
      this.cb.onPlayClick();
      this.cb.onSetFontSize(size);
    });
    document.getElementById('btn-graph-top')!.addEventListener('click', () => {
      if (!this.graphCurrentSim) return;
      this.cb.onPlayClick();
      this.selectTopGraphNations(this.graphCurrentSim, this.graphHighlightNationId);
      this.renderGraphChart(this.graphCurrentSim);
    });
    document.getElementById('btn-graph-all')!.addEventListener('click', () => {
      if (!this.graphCurrentSim) return;
      this.cb.onPlayClick();
      this.graphVisibleNationIds = new Set(this.graphCurrentSim.nations.map((n) => n.id));
      this.renderGraphChart(this.graphCurrentSim);
    });
    this.graphCanvas.addEventListener('pointermove', (e) => {
      if (this.graphCurrentSim && this.isGraphOpen()) {
        this.handleGraphHover(this.graphCurrentSim, e);
      }
    });
    this.graphCanvas.addEventListener('pointerdown', (e) => {
      if (this.graphCurrentSim && this.isGraphOpen()) {
        this.handleGraphHover(this.graphCurrentSim, e);
      }
    });
    this.graphCanvas.addEventListener('pointerleave', () => {
      this.graphTooltip.style.display = 'none';
    });

    document.getElementById('btn-book-close')!.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.cb.onCloseBook();
    });
    this.btnBookJump.addEventListener('click', () => {
      if (this.currentBookPerson) {
        const p = this.currentBookPerson;
        this.cb.onPlayClick();
        this.cb.onCloseBook();
        this.cb.onCloseHeroCodex();
        this.cb.onCloseArchive();
        this.cb.onFocus({ type: 'person', id: p.id }, true);
        this.cb.onJumpToCoords(p.x, p.y, 1.35);
      }
    });

    document.getElementById('btn-miracle')!.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.cb.onOpenMiracleModal();
    });
    document.getElementById('btn-miracle-close')!.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.cb.onCloseMiracleModal();
    });
    document.getElementById('btn-miracle-reroll')!.addEventListener('click', () => {
      this.cb.onPlayPageTurn();
      this.cb.onRerollMiracles();
    });
    this.miracleTargetSelect.addEventListener('change', () => {
      const val = this.miracleTargetSelect.value;
      const sep = val.indexOf(':');
      if (sep <= 0) return;
      const type = val.slice(0, sep) as 'nation' | 'person';
      const id = val.slice(sep + 1);
      this.cb.onPlayClick();
      this.cb.onChangeMiracleTarget({ type, id });
    });

    // Close modals when clicking backdrop
    this.archiveModal.addEventListener('click', (e) => {
      if (e.target === this.archiveModal) this.cb.onCloseArchive();
    });
    this.graphModal.addEventListener('click', (e) => {
      if (e.target === this.graphModal) this.cb.onCloseGraph();
    });
    this.heroCodexModal.addEventListener('click', (e) => {
      if (e.target === this.heroCodexModal) this.cb.onCloseHeroCodex();
    });
    this.bookModal.addEventListener('click', (e) => {
      if (e.target === this.bookModal) this.cb.onCloseBook();
    });
    this.miracleModal.addEventListener('click', (e) => {
      if (e.target === this.miracleModal) this.cb.onCloseMiracleModal();
    });

    this.btnAutofocusResume.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.cb.onResumeAutoFocus();
    });
    this.btnAutofocusDisable.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.cb.onDisableAutoFocus();
    });
    this.btnPastWorlds.addEventListener('click', () => {
      this.cb.onPlayPageTurn();
      this.cb.onOpenPastWorlds();
    });
    this.btnTitlePastWorlds?.addEventListener('click', () => {
      this.cb.onPlayPageTurn();
      this.cb.onOpenPastWorlds();
    });
    document.getElementById('btn-confirm-new-world-cancel')!.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.cb.onCancelNewWorld();
    });
    this.btnConfirmNewWorldOk.addEventListener('click', () => {
      this.cb.onPlayPageTurn();
      if (this.confirmModalMode === 'return_title') {
        this.cb.onConfirmReturnTitle();
      } else {
        this.cb.onConfirmNewWorld();
      }
    });
    this.confirmNewWorldModal.addEventListener('click', (e) => {
      if (e.target === this.confirmNewWorldModal) this.cb.onCancelNewWorld();
    });
    document.getElementById('btn-past-worlds-close')!.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.cb.onClosePastWorlds();
    });
    this.pastWorldsModal.addEventListener('click', (e) => {
      if (e.target === this.pastWorldsModal) this.cb.onClosePastWorlds();
    });
  }

  private buildCategoryPills(): void {
    const entries: Array<[EventCategory | 'all', string]> = [
      ['all', 'すべて'],
      ...(Object.entries(EVENT_CATEGORY_LABELS) as Array<[EventCategory, string]>),
    ];
    this.filterCats.innerHTML = entries
      .map(
        ([key, label]) =>
          `<button class="cat-pill${key === 'all' ? ' active' : ''}" data-cat="${key}">${label}</button>`
      )
      .join('');
  }

  private buildHeroRoleCategoryPills(): void {
    const entries: Array<[HeroRoleCategory | 'all', string]> = [
      ['all', 'すべての系統'],
      ...(Object.entries(HERO_ROLE_CATEGORY_LABELS) as Array<[HeroRoleCategory, string]>),
    ];
    this.heroFilterRoleCats.innerHTML = entries
      .map(
        ([key, label]) =>
          `<button class="cat-pill${key === 'all' ? ' active' : ''}" data-role-cat="${key}">${label}</button>`
      )
      .join('');
  }

  public showTitle(visible: boolean): void {
    if (visible) {
      this.titleOverlay.classList.remove('hidden');
      this.hudRoot.style.display = 'none';
    } else {
      this.titleOverlay.classList.add('hidden');
      this.hudRoot.style.display = 'flex';
      requestAnimationFrame(() => {
        this.updateWideHudLayout();
        if (this.graphWidgetVisible && this.lastWidgetSim) {
          this.renderGraphWidget(this.lastWidgetSim, true);
        }
      });
    }
  }

  public updateSpeedButtons(speed: SpeedSetting): void {
    const btns = this.speedControls.querySelectorAll<HTMLButtonElement>('button[data-speed]');
    btns.forEach((b) => {
      const raw = b.dataset.speed ?? '';
      if (speed === 'full_narration') {
        b.classList.toggle('active', raw === 'full_narration');
      } else {
        const parsed = Number(raw);
        b.classList.toggle('active', raw !== 'full_narration' && Math.abs(parsed - speed) < 0.001);
      }
    });
  }

  public setNarrationButtonState(enabled: boolean): void {
    this.btnNarration.textContent = enabled ? '朗読: ON' : '朗読: OFF';
    this.btnNarration.classList.toggle('active', enabled);
  }

  public setAutoFocusButtonState(enabled: boolean): void {
    this.btnAutoFocus.textContent = enabled ? '🎯 自動フォーカス: ON' : '🎯 自動フォーカス: OFF';
    this.btnAutoFocus.classList.toggle('active', enabled);
    this.btnAutoFocus.setAttribute('aria-pressed', enabled ? 'true' : 'false');
  }

  public setAutoFocusBarVisible(visible: boolean): void {
    this.autoFocusBarVisible = visible;
    this.btnAutofocusBarToggle.textContent = visible ? '追従バー: 表示' : '追従バー: 非表示';
    this.btnAutofocusBarToggle.classList.toggle('active', visible);
    this.btnAutofocusBarToggle.setAttribute('aria-pressed', visible ? 'true' : 'false');
    if (!visible) {
      this.autofocusStatusBar.classList.remove('visible', 'subtle');
    }
  }

  public updateAutoFocusStatus(
    autoFocusEnabled: boolean,
    pausedByUser: boolean,
    spotlighting: boolean
  ): void {
    if (!autoFocusEnabled || !this.autoFocusBarVisible) {
      this.autofocusStatusBar.classList.remove('visible', 'subtle');
      return;
    }
    if (pausedByUser) {
      this.autofocusStatusText.textContent = '✋ 手動操作中：自動フォーカスを一時停止中';
      this.btnAutofocusResume.style.display = '';
      this.btnAutofocusDisable.style.display = '';
      this.autofocusStatusBar.classList.remove('subtle');
      this.autofocusStatusBar.classList.add('visible');
    } else if (spotlighting) {
      this.autofocusStatusText.textContent = '🎯 自動フォーカス追従中（ドラッグで一時停止・右上でOFF可）';
      this.btnAutofocusResume.style.display = 'none';
      this.btnAutofocusDisable.style.display = '';
      this.autofocusStatusBar.classList.add('visible', 'subtle');
    } else {
      this.autofocusStatusBar.classList.remove('visible', 'subtle');
    }
  }

  public setBgmVolumeValue(vol: number): void {
    const pct = Math.round(Math.max(0, Math.min(1, vol)) * 100);
    this.bgmVolumeSlider.value = String(pct);
  }

  public setAudioButtonState(muted: boolean): void {
    this.btnAudio.textContent = muted ? 'BGM: OFF' : 'BGM: ON';
    this.btnAudio.classList.toggle('active', !muted);
  }

  public openConfirmNewWorldModal(sim: WorldSimulation): void {
    this.confirmModalMode = 'new_world';
    const aliveCount = sim.nations.filter((n) => n.alive).length;
    const y = Math.floor(sim.year);
    const era = sim.currentWorldEraName || getWorldEraName(y, sim.eraPhaseBoundaries);
    this.confirmNewWorldTitle.textContent = '新しい世界を生成しますか？';
    this.confirmNewWorldBody.innerHTML = `
      現在の世界「<b>${esc(sim.worldName)}</b>」（紀元${y}年・${esc(era)}・現存${aliveCount}か国・記録${sim.events.length}件）を終了し、新しい世界地図を生成しますか？
    `;
    this.btnConfirmNewWorldOk.textContent = '保存して新しい世界へ';
    this.confirmNewWorldModal.classList.add('open');
  }

  public openConfirmReturnTitleModal(sim: WorldSimulation): void {
    this.confirmModalMode = 'return_title';
    const aliveCount = sim.nations.filter((n) => n.alive).length;
    const y = Math.floor(sim.year);
    const era = sim.currentWorldEraName || getWorldEraName(y, sim.eraPhaseBoundaries);
    this.confirmNewWorldTitle.textContent = 'タイトル画面に戻りますか？';
    this.confirmNewWorldBody.innerHTML = `
      現在の世界「<b>${esc(sim.worldName)}</b>」（紀元${y}年・${esc(era)}・現存${aliveCount}か国・記録${sim.events.length}件）を終了し、タイトル画面に戻りますか？
    `;
    this.btnConfirmNewWorldOk.textContent = '保存してタイトルへ';
    this.confirmNewWorldModal.classList.add('open');
  }

  public closeConfirmNewWorldModal(): void {
    this.confirmNewWorldModal.classList.remove('open');
  }

  public isConfirmNewWorldOpen(): boolean {
    return this.confirmNewWorldModal.classList.contains('open');
  }

  public setPastWorldsCount(count: number): void {
    this.btnPastWorlds.textContent = count > 0 ? `🗺 過去の世界 (${count})` : '🗺 過去の世界';
    if (this.btnTitlePastWorlds) {
      this.btnTitlePastWorlds.style.display = count > 0 ? '' : 'none';
      this.btnTitlePastWorlds.textContent = `🗺 過去の世界 (${count})`;
    }
  }

  public openPastWorldsModal(records: PastWorldRecord[]): void {
    this.renderPastWorldsList(records);
    this.pastWorldsModal.classList.add('open');
  }

  public closePastWorldsModal(): void {
    this.pastWorldsModal.classList.remove('open');
  }

  public isPastWorldsOpen(): boolean {
    return this.pastWorldsModal.classList.contains('open');
  }

  public renderPastWorldsList(records: PastWorldRecord[]): void {
    this.pastWorldsCountText.textContent = `保存済みの世界：${records.length}件（最大12件）`;
    if (records.length === 0) {
      this.pastWorldsList.innerHTML = `
        <div class="past-worlds-empty">
          まだ保存された過去の世界はありません。<br>
          「新しい世界」へ移行した際や紀元5000年を完走した際に、その世界の記録がここに自動保存されます。
        </div>
      `;
      return;
    }

    this.pastWorldsList.innerHTML = records
      .map((rec, idx) => {
        const isExpanded = this.expandedPastWorldId ? this.expandedPastWorldId === rec.id : idx === 0;
        const nationsHtml =
          rec.topNations.length > 0
            ? rec.topNations
                .map(
                  (n) =>
                    `<div><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${esc(n.color)};margin-right:5px;"></span><b>${esc(n.name)}</b>（${formatHistoricalYear(n.foundedYear)}〜${n.alive ? '現存' : formatHistoricalYear(n.fallenYear ?? rec.finalYear)}・人口${fmtPop(n.population)}）</div>`
                )
                .join('')
            : '<div style="color:var(--ink-light);">記録なし</div>';

        const heroesHtml =
          rec.topHeroes.length > 0
            ? rec.topHeroes
                .map(
                  (h) =>
                    `<div>★ <b>${esc(h.name)}</b>「${esc(h.title)}」（${esc(h.nationName)}・名声${h.fame}）</div>`
                )
                .join('')
            : '<div style="color:var(--ink-light);">記録なし</div>';

        const highlightsHtml =
          rec.highlights.length > 0
            ? rec.highlights
                .map((ev) => {
                  const col = EVENT_CATEGORY_COLORS[ev.category] ?? '#8f6224';
                  const catLabel = EVENT_CATEGORY_LABELS[ev.category] ?? '歴史';
                  return `
                    <div style="padding:4px 0; border-bottom:1px dashed rgba(74,52,30,0.14);">
                      <span style="font-weight:700; color:var(--ink-mid);">${formatHistoricalYear(ev.year)}</span>
                      <span class="cat-badge" style="background:${col}; margin:0 4px;">${esc(catLabel)}</span>
                      <b>${esc(ev.title)}</b>
                      <div style="font-size:11px; color:var(--ink-mid); margin-top:1px;">${esc(ev.description)}</div>
                    </div>
                  `;
                })
                .join('')
            : '<div style="color:var(--ink-light);">ハイライト記録なし</div>';

        return `
          <div class="past-world-card${isExpanded ? ' expanded' : ''}" data-world-id="${esc(rec.id)}">
            <div class="past-world-head">
              <div>
                <div class="past-world-title">${esc(rec.worldName)} ${rec.completed5000 ? '<span class="cat-badge" style="background:#b5862e; vertical-align:middle;">5000年完走</span>' : ''}</div>
                <div class="past-world-meta">
                  <span>到達：<b>${formatHistoricalYear(rec.finalYear)}</b>（${esc(rec.finalEraName)}）</span>
                  <span>保存日時：${esc(rec.savedAt)}</span>
                </div>
              </div>
              <div style="display:flex; gap:5px; flex-wrap:wrap;">
                <button class="atlas-btn" data-pw-toggle="${esc(rec.id)}">${isExpanded ? '詳細を閉じる' : '詳細を見る'}</button>
                <button class="atlas-btn" data-pw-replay="${rec.seed}" title="同じ地形シードで新しく観測を始めます">同じ地図で再観測</button>
                <button class="atlas-btn" data-pw-delete="${esc(rec.id)}" style="color:var(--crimson);">削除</button>
              </div>
            </div>
            <div class="past-world-stats-row">
              <span class="genre-pill">興亡国家 ${rec.totalNations}（現存 ${rec.aliveNations}）</span>
              <span class="genre-pill">記録 ${rec.totalEvents}件</span>
              <span class="genre-pill">偉人 ${rec.totalHeroes}名</span>
              <span class="genre-pill">世界大戦 ${rec.worldWarsCount}回</span>
              <span class="genre-pill">災厄対処 ${rec.crisesResolvedCount}回</span>
            </div>
            <div class="past-world-detail">
              <div class="past-world-subgrid">
                <div class="past-world-box">
                  <div class="past-world-box-title">🏛 主な国家</div>
                  ${nationsHtml}
                </div>
                <div class="past-world-box">
                  <div class="past-world-box-title">★ 主な英雄・奇才・天才</div>
                  ${heroesHtml}
                </div>
              </div>
              <div class="past-world-box">
                <div class="past-world-box-title">📜 ハイライト年表サマリー</div>
                ${highlightsHtml}
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    this.pastWorldsList.querySelectorAll<HTMLButtonElement>('[data-pw-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.pwToggle!;
        this.cb.onPlayClick();
        const card = this.pastWorldsList.querySelector<HTMLElement>(`.past-world-card[data-world-id="${CSS.escape(id)}"]`);
        if (!card) return;
        const willExpand = !card.classList.contains('expanded');
        this.expandedPastWorldId = willExpand ? id : null;
        card.classList.toggle('expanded', willExpand);
        btn.textContent = willExpand ? '詳細を閉じる' : '詳細を見る';
      });
    });

    this.pastWorldsList.querySelectorAll<HTMLButtonElement>('[data-pw-replay]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const seed = Number(btn.dataset.pwReplay);
        if (!Number.isFinite(seed)) return;
        this.cb.onPlayPageTurn();
        this.cb.onReplayPastWorldSeed(seed);
      });
    });

    this.pastWorldsList.querySelectorAll<HTMLButtonElement>('[data-pw-delete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.pwDelete!;
        this.cb.onPlayClick();
        this.cb.onDeletePastWorld(id);
      });
    });
  }

  public setNightModeState(enabled: boolean): void {
    this.nightMode = enabled;
    this.btnNightMode.classList.toggle('active', enabled);
    this.btnNightMode.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    if (this.btnTitleNightMode) {
      this.btnTitleNightMode.classList.toggle('active', enabled);
      this.btnTitleNightMode.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    }
    if (this.graphCurrentSim && this.isGraphOpen()) {
      this.renderGraphChart(this.graphCurrentSim);
    }
    if (this.graphWidgetVisible && this.lastWidgetSim) {
      this.renderGraphWidget(this.lastWidgetSim, true);
    }
  }

  public setCompactModeState(enabled: boolean): void {
    this.compactMode = enabled;
    this.btnCompactMode.classList.toggle('active', enabled);
    this.btnCompactMode.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    if (enabled) {
      this.closeEventFilterPopover();
    }
    requestAnimationFrame(() => {
      this.updateWideHudLayout();
      if (this.graphWidgetVisible && this.lastWidgetSim) {
        this.renderGraphWidget(this.lastWidgetSim, true);
      }
    });
  }

  public setFontSizeState(size: FontSizeSetting): void {
    this.fontSize = size;
    if (this.titleFontSizeBar) {
      this.titleFontSizeBar.querySelectorAll<HTMLButtonElement>('button[data-font-size]').forEach((btn) => {
        const active = btn.dataset.fontSize === size;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }
    if (this.hudFontSizeSelect) {
      this.hudFontSizeSelect.value = size;
    }
    if (this.graphCurrentSim && this.isGraphOpen()) {
      this.renderGraphChart(this.graphCurrentSim);
    }
    requestAnimationFrame(() => {
      this.updateWideHudLayout();
      if (this.graphWidgetVisible && this.lastWidgetSim) {
        this.renderGraphWidget(this.lastWidgetSim, true);
      }
    });
  }

  private getFontScale(): number {
    return FONT_SIZE_SCALE_MAP[this.fontSize] ?? 1;
  }

  public getCompactFocusLabel(): string | null {
    return this.lastCompactFocusLabel;
  }

  private updateCompactFocusPill(
    sim: WorldSimulation,
    focused: FocusTarget,
    spotlight: NarrationSpotlight | null
  ): void {
    let label: string | null = null;
    let dotColor: string | null = null;
    let coords: { x: number; y: number } | null = null;
    let target: FocusTarget = null;

    if (focused) {
      target = focused;
      if (focused.type === 'nation') {
        const n = sim.nations.find((x) => x.id === focused.id);
        if (n) {
          label = `🎯 ${n.name}`;
          dotColor = n.borderColor;
          coords = { x: n.centroidX, y: n.centroidY };
        }
      } else if (focused.type === 'person') {
        const p = sim.people.find((x) => x.id === focused.id);
        if (p) {
          label = `🎯 ★ ${p.name}`;
          coords = { x: p.x, y: p.y };
        }
      } else if (focused.type === 'city') {
        const c = sim.cities.find((x) => x.id === focused.id);
        if (c) {
          label = `🎯 ${c.name}`;
          coords = { x: c.x, y: c.y };
        }
      } else if (focused.type === 'ruin') {
        const r = sim.ruins.find((x) => x.id === focused.id);
        if (r) {
          const icon =
            r.siteKind === 'legend_monument'
              ? '✦'
              : r.siteKind === 'legend_ruin'
                ? '◈'
                : r.siteKind === 'dungeon'
                  ? '🗝'
                  : '🏛';
          label = `🎯 ${icon} ${r.name}`;
          dotColor = r.siteKind === 'legend_monument' || r.siteKind === 'legend_ruin' ? r.color : null;
          coords = { x: r.x, y: r.y };
        }
      } else if (focused.type === 'megastructure') {
        const m = sim.megastructures.find((x) => x.id === focused.id && x.status !== 'destroyed');
        if (m) {
          const icon = m.status === 'ruined' ? '🏛' : '✦';
          label = `🎯 ${icon} ${m.name}`;
          dotColor = m.color;
          coords = { x: m.x, y: m.y };
        }
      } else if (focused.type === 'singularity') {
        const s = sim.singularities.find((x) => x.id === focused.id);
        if (s) {
          label = `🎯 ${s.icon} ${s.name}`;
          dotColor = s.color;
          coords = { x: s.x, y: s.y };
        }
      }
    } else if (spotlight) {
      coords = { x: spotlight.x, y: spotlight.y };
      if (spotlight.threatKind === 'global_crisis' && sim.activeCrisis) {
        label = `🎯 ${sim.activeCrisis.icon} ${sim.activeCrisis.title}`;
        dotColor = sim.activeCrisis.color;
      } else if (spotlight.threatKind === 'world_war' && sim.activeWorldWar) {
        label = `🎯 ⚔ ${sim.activeWorldWar.name}`;
        dotColor = '#a63429';
      } else if (spotlight.label) {
        label = `🎯 ${spotlight.label}`;
        dotColor = spotlight.color;
      }
    }

    this.lastCompactFocusLabel = label;
    this.lastCompactFocusTarget = target;
    this.lastCompactFocusCoords = coords;

    if (!label) {
      this.compactFocusPill.classList.remove('visible');
      this.compactFocusLabel.textContent = '';
      this.compactFocusDot.classList.remove('visible');
      return;
    }

    if (this.compactFocusLabel.textContent !== label) {
      this.compactFocusLabel.textContent = label;
    }
    if (dotColor) {
      this.compactFocusDot.style.background = dotColor;
      this.compactFocusDot.classList.add('visible');
    } else {
      this.compactFocusDot.classList.remove('visible');
    }
    this.btnCompactUnfocus.style.display = focused ? '' : 'none';
    this.compactFocusPill.classList.add('visible');
  }

  public setNarrationPresetValue(preset: NarrationVoicePresetId): void {
    this.ttsPresetId = preset;
    if (this.narrationVoiceSelect) {
      this.narrationVoiceSelect.value = preset;
    }
    this.renderTtsSettingsUI();
  }

  public updateTtsSettingsState(state: {
    engine: TtsEngineId;
    chibiVoice?: ChibiTtsVoiceId;
    chibiTone?: ChibiTtsToneId;
    chibiStatus?: ChibiTtsStatus;
    googleCloudVoice: GoogleCloudVoiceSelection;
    aivisSpeechUrl?: string;
    aivisSpeechSpeaker?: AivisSpeechSpeakerSelection;
    aivisSpeechSpeakers?: AivisSpeechStyleOption[];
    aivisSpeechLoading?: boolean;
    aivisSpeechError?: string | null;
    aivisSpeechParams?: AivisSpeechUserAdjustments;
    aivisUserDictSynced?: boolean;
    aivisUserDictSyncing?: boolean;
    aivisUserDictStatusText?: string | null;
    aivisUserDictError?: string | null;
    nightMode?: boolean;
    presetId: NarrationVoicePresetId;
    googleCloudApiKey: string;
    geminiApiKey: string;
    voiceSummary: string;
    fallbackReason: string | null;
    synthesizing?: boolean;
    cacheSize?: number;
    cacheHits?: number;
    apiRequests?: number;
    skippedRequests?: number;
  }): void {
    this.ttsEngine = state.engine;
    if (state.chibiVoice) this.ttsChibiVoice = state.chibiVoice;
    if (state.chibiTone) this.ttsChibiTone = state.chibiTone;
    if (state.chibiStatus) this.ttsChibiStatus = state.chibiStatus;
    this.ttsGoogleCloudVoice = state.googleCloudVoice;
    if (typeof state.aivisSpeechUrl === 'string') this.ttsAivisSpeechUrl = state.aivisSpeechUrl;
    if (typeof state.aivisSpeechSpeaker === 'string') this.ttsAivisSpeechSpeaker = state.aivisSpeechSpeaker;
    if (Array.isArray(state.aivisSpeechSpeakers)) this.ttsAivisSpeechSpeakers = state.aivisSpeechSpeakers;
    if (typeof state.aivisSpeechLoading === 'boolean') this.ttsAivisSpeechLoading = state.aivisSpeechLoading;
    if (state.aivisSpeechError !== undefined) this.ttsAivisSpeechError = state.aivisSpeechError;
    if (state.aivisSpeechParams) this.ttsAivisSpeechParams = sanitizeAivisSpeechAdjustments(state.aivisSpeechParams);
    if (typeof state.aivisUserDictSynced === 'boolean') this.ttsAivisUserDictSynced = state.aivisUserDictSynced;
    if (typeof state.aivisUserDictSyncing === 'boolean') this.ttsAivisUserDictSyncing = state.aivisUserDictSyncing;
    if (state.aivisUserDictStatusText !== undefined) this.ttsAivisUserDictStatusText = state.aivisUserDictStatusText;
    if (state.aivisUserDictError !== undefined) this.ttsAivisUserDictError = state.aivisUserDictError;
    if (typeof state.nightMode === 'boolean') this.ttsNightMode = state.nightMode;
    this.ttsPresetId = state.presetId;
    this.ttsGoogleCloudApiKey = state.googleCloudApiKey;
    this.ttsGeminiApiKey = state.geminiApiKey;
    this.ttsVoiceSummary = state.voiceSummary;
    this.ttsFallbackReason = state.fallbackReason;
    this.ttsSynthesizing = Boolean(state.synthesizing);
    if (typeof state.cacheSize === 'number') this.ttsCacheSize = state.cacheSize;
    if (typeof state.cacheHits === 'number') this.ttsCacheHits = state.cacheHits;
    if (typeof state.apiRequests === 'number') this.ttsApiRequestCount = state.apiRequests;
    if (typeof state.skippedRequests === 'number') this.ttsSkippedRequests = state.skippedRequests;
    this.renderTtsSettingsUI();
  }

  public isTtsSettingsPopoverOpen(): boolean {
    return this.ttsSettingsPopoverOpen;
  }

  public toggleTtsSettingsPopover(force?: boolean): boolean {
    const next = typeof force === 'boolean' ? force : !this.ttsSettingsPopoverOpen;
    this.ttsSettingsPopoverOpen = next;
    this.ttsSettingsPopover.classList.toggle('open', next);
    this.btnTtsSettings.setAttribute('aria-expanded', next ? 'true' : 'false');
    if (next) {
      this.renderTtsSettingsUI();
      if (window.innerWidth > 720) {
        const titleVisible = !this.titleOverlay.classList.contains('hidden');
        if (titleVisible) {
          this.ttsSettingsPopover.style.top = '50%';
          this.ttsSettingsPopover.style.left = '50%';
          this.ttsSettingsPopover.style.right = 'auto';
          this.ttsSettingsPopover.style.transform = 'translate(-50%, -50%)';
          this.ttsSettingsPopover.style.maxHeight = '84dvh';
        } else {
          const bar = this.btnTtsSettings.closest('.action-bar');
          const barBottom = bar ? Math.round(bar.getBoundingClientRect().bottom + 8) : 72;
          const maxTop = Math.max(66, window.innerHeight - 360);
          const topPx = Math.min(maxTop, Math.max(66, barBottom));
          this.ttsSettingsPopover.style.top = `${topPx}px`;
          this.ttsSettingsPopover.style.left = '';
          this.ttsSettingsPopover.style.right = '14px';
          this.ttsSettingsPopover.style.transform = '';
          this.ttsSettingsPopover.style.maxHeight = `${Math.max(260, window.innerHeight - topPx - 14)}px`;
        }
      } else {
        this.ttsSettingsPopover.style.top = '';
        this.ttsSettingsPopover.style.left = '';
        this.ttsSettingsPopover.style.right = '';
        this.ttsSettingsPopover.style.transform = '';
        this.ttsSettingsPopover.style.maxHeight = '';
      }
    }
    return next;
  }

  public closeTtsSettingsPopover(): void {
    if (!this.ttsSettingsPopoverOpen) return;
    this.toggleTtsSettingsPopover(false);
  }

  private renderTtsSettingsUI(): void {
    const engine = this.ttsEngine;
    if (this.ttsEngineSelect && this.ttsEngineSelect.value !== engine) {
      this.ttsEngineSelect.value = engine;
    }

    const pills = this.ttsEnginePills.querySelectorAll<HTMLButtonElement>('button[data-tts-engine]');
    pills.forEach((btn) => {
      const isActive = btn.dataset.ttsEngine === engine;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });

    const isChibi = engine === 'chibi_tts';
    const isCloudKeyEngine = engine === 'google_cloud' || engine === 'gemini';
    const isAivis = engine === 'aivisspeech';
    const isExternalLocalRequired = isCloudKeyEngine || isAivis;
    const isNonBrowser = engine !== 'browser';
    const activeKey =
      engine === 'google_cloud'
        ? this.ttsGoogleCloudApiKey
        : engine === 'gemini'
          ? this.ttsGeminiApiKey
          : '';
    const hasKey = activeKey.trim().length > 0;

    this.ttsLocalNotice?.classList.toggle('highlighted', isExternalLocalRequired);
    this.ttsChibiSection.style.display = isChibi ? 'flex' : 'none';
    if (isChibi) {
      this.syncChibiVoiceOptions();
      if (this.ttsChibiVoiceSelect.value !== this.ttsChibiVoice) {
        this.ttsChibiVoiceSelect.value = this.ttsChibiVoice;
      }
      if (this.ttsChibiToneSelect.value !== this.ttsChibiTone) {
        this.ttsChibiToneSelect.value = this.ttsChibiTone;
      }
      const st = this.ttsChibiStatus;
      if (!st.supported || st.state === 'unsupported') {
        this.ttsChibiModelStatus.textContent =
          '⚠ この環境は chibi-tts（WebAssembly SIMD / https・localhost）非対応のため、ブラウザ標準TTSへ自動フォールバックします。';
      } else if (st.state === 'loading') {
        this.ttsChibiModelStatus.textContent = `⏳ 内蔵AI音声モデルを読み込み中... ${st.progress}%（初回のみ数秒かかります）`;
      } else if (st.state === 'ready') {
        this.ttsChibiModelStatus.textContent = `✓ 内蔵AI音声モデル準備完了（${st.availableVoices.length}話者利用可能・全TTS共通誤読防止辞書を自動適用）`;
      } else if (st.state === 'error') {
        this.ttsChibiModelStatus.textContent = `⚠ モデル読み込みエラー: ${st.lastError || '不明なエラー'}（ブラウザ標準TTSへ自動フォールバック）`;
      } else {
        this.ttsChibiModelStatus.textContent =
          'ブラウザ内 WebAssembly で動作する軽量ニューラル日本語音声です（APIキー不要・全TTS共通誤読防止辞書を自動適用）。';
      }
    }
    this.ttsBrowserNote.style.display = engine === 'browser' ? '' : 'none';
    this.ttsGoogleVoiceSection.style.display = engine === 'google_cloud' ? 'flex' : 'none';
    if (engine === 'google_cloud' && this.ttsGoogleVoiceSelect.value !== this.ttsGoogleCloudVoice) {
      this.ttsGoogleVoiceSelect.value = this.ttsGoogleCloudVoice;
    }
    this.ttsAivisSection.style.display = isAivis ? 'flex' : 'none';
    if (isAivis) {
      if (document.activeElement !== this.ttsAivisUrlInput && this.ttsAivisUrlInput.value !== this.ttsAivisSpeechUrl) {
        this.ttsAivisUrlInput.value = this.ttsAivisSpeechUrl;
      }
      this.btnTtsAivisRefresh.textContent = this.ttsAivisSpeechLoading ? '⏳ 取得中...' : '🔄 接続・更新';
      this.syncAivisSpeechSpeakerOptions();
      this.renderAivisSpeechParamsUI();
      this.btnTtsAivisSyncDict.textContent = this.ttsAivisUserDictSyncing ? '⏳ 同期中...' : '📖 辞書を再同期';
      if (this.ttsAivisUserDictSyncing) {
        this.ttsAivisDictStatus.textContent = '⏳ AivisSpeech Engine へ難読語ユーザー辞書を登録中...';
      } else if (this.ttsAivisUserDictError) {
        this.ttsAivisDictStatus.textContent = `⚠ ユーザー辞書同期失敗（アプリ側のかな補正で代替中）: ${this.ttsAivisUserDictError}`;
      } else if (this.ttsAivisUserDictSynced && this.ttsAivisUserDictStatusText) {
        this.ttsAivisDictStatus.textContent = `✓ ${this.ttsAivisUserDictStatusText}（既存ユーザー単語は保持）`;
      } else {
        this.ttsAivisDictStatus.textContent =
          'AivisSpeech 接続時に未登録の難読語（陽炎・玉響など）を自動登録します（既存のユーザー登録語は上書きしません）。';
      }
    }
    this.ttsKeySection.style.display = isCloudKeyEngine ? 'flex' : 'none';

    if (engine === 'google_cloud') {
      this.ttsKeyLabel.textContent = 'Google Cloud Text-to-Speech APIキー';
      this.ttsKeyNote.textContent =
        'Google Cloud Text-to-Speech APIキーが必要です（お使いのブラウザ内に保存されます）。同一文章のメモリキャッシュや高速進行時の重複抑制によりAPIリクエスト回数を節約します。';
    } else if (engine === 'gemini') {
      this.ttsKeyLabel.textContent = 'Gemini APIキー';
      this.ttsKeyNote.textContent =
        'Gemini APIキーが必要です（お使いのブラウザ内に保存されます）。同一文章のメモリキャッシュや高速進行時の重複抑制によりAPIリクエスト回数を節約します。';
    }

    if (isCloudKeyEngine && document.activeElement !== this.ttsApiKeyInput && this.ttsApiKeyInput.value !== activeKey) {
      this.ttsApiKeyInput.value = activeKey;
    }

    // HUDボタンの表示状態を更新
    this.btnTtsSettings.classList.toggle('active', (isCloudKeyEngine && hasKey) || isAivis || isChibi);
    this.btnTtsSettings.classList.toggle('needs-key', isCloudKeyEngine && !hasKey);
    if (isCloudKeyEngine && !hasKey) {
      this.btnTtsSettings.textContent = '🔑 APIキー未設定';
    } else if (engine === 'google_cloud') {
      this.btnTtsSettings.textContent = '🔑 Cloud設定済';
    } else if (engine === 'gemini') {
      this.btnTtsSettings.textContent = '🔑 Gemini設定済';
    } else if (isAivis) {
      this.btnTtsSettings.textContent =
        this.ttsAivisSpeechSpeakers.length > 0 ? '🎙 Aivis接続済' : '🎙 Aivis設定';
    } else if (isChibi) {
      const st = this.ttsChibiStatus;
      if (st.state === 'loading') {
        this.btnTtsSettings.textContent = `⏳ AI音声 ${st.progress}%`;
      } else if (st.state === 'ready') {
        this.btnTtsSettings.textContent = `🎙 ${this.ttsChibiVoice}`;
      } else {
        this.btnTtsSettings.textContent = '🎙 TTS設定';
      }
    } else {
      this.btnTtsSettings.textContent = '🔑 TTS設定';
    }

    const presetLabel = NARRATION_VOICE_PRESETS[this.ttsPresetId]?.label ?? '渋い男性';
    this.ttsStatusVoice.textContent = `現在の音声: ${presetLabel} → ${this.ttsVoiceSummary}`;

    const savedCalls = this.ttsCacheHits + this.ttsSkippedRequests;
    const optSuffix =
      isNonBrowser && (this.ttsApiRequestCount > 0 || savedCalls > 0 || this.ttsCacheSize > 0)
        ? `（合成: ${this.ttsApiRequestCount}回 / キャッシュ節約: ${savedCalls}回・保持${this.ttsCacheSize}件）`
        : '';

    this.ttsStatusMsg.classList.remove('warn', 'ok');
    if (this.ttsAivisSpeechLoading && isAivis) {
      this.ttsStatusMsg.textContent = '⏳ AivisSpeech Engine から話者一覧を取得中...';
    } else if (isChibi && this.ttsChibiStatus.state === 'loading') {
      this.ttsStatusMsg.textContent = `⏳ chibi-tts モデルを読み込み中... ${this.ttsChibiStatus.progress}%`;
    } else if (this.ttsSynthesizing && isNonBrowser) {
      if (engine === 'gemini') {
        this.ttsStatusMsg.textContent = '⏳ Gemini TTS で音声を合成中...（初回は10〜30秒ほどかかる場合があります）';
      } else if (isAivis) {
        this.ttsStatusMsg.textContent = '⏳ AivisSpeech で音声を合成中...';
      } else if (isChibi) {
        this.ttsStatusMsg.textContent = `⏳ chibi-tts (${this.ttsChibiVoice}) で音声を合成中...`;
      } else {
        this.ttsStatusMsg.textContent = '⏳ Google Cloud TTS で音声を合成中...';
      }
    } else if (this.ttsFallbackReason) {
      this.ttsStatusMsg.textContent = `⚠ ${this.ttsFallbackReason}`;
      this.ttsStatusMsg.classList.add('warn');
    } else if (isChibi && (!this.ttsChibiStatus.supported || this.ttsChibiStatus.state === 'unsupported')) {
      this.ttsStatusMsg.textContent = '⚠ chibi-tts 非対応環境のためブラウザ標準TTSにフォールバックします';
      this.ttsStatusMsg.classList.add('warn');
    } else if (isChibi && this.ttsChibiStatus.state === 'error') {
      this.ttsStatusMsg.textContent = `⚠ chibi-tts エラー: ${this.ttsChibiStatus.lastError || '読み込み失敗'}`;
      this.ttsStatusMsg.classList.add('warn');
    } else if (isChibi) {
      if (this.ttsChibiStatus.state === 'ready') {
        this.ttsStatusMsg.textContent = `✓ chibi-tts (${this.ttsChibiVoice}) 準備完了${optSuffix}`;
        this.ttsStatusMsg.classList.add('ok');
      } else {
        this.ttsStatusMsg.textContent = `chibi-tts (${this.ttsChibiVoice}) 待機中（初回朗読または試聴で自動読み込み）`;
      }
    } else if (isAivis && this.ttsAivisSpeechError) {
      this.ttsStatusMsg.textContent = `⚠ ${this.ttsAivisSpeechError}`;
      this.ttsStatusMsg.classList.add('warn');
    } else if (isCloudKeyEngine && !hasKey) {
      this.ttsStatusMsg.textContent = '⚠ APIキー未設定のため、現在はブラウザ標準TTSにフォールバックします';
      this.ttsStatusMsg.classList.add('warn');
    } else if (isAivis) {
      if (this.ttsAivisSpeechSpeakers.length > 0) {
        this.ttsStatusMsg.textContent = `✓ AivisSpeech 接続済み（${this.ttsAivisSpeechSpeakers.length}スタイル利用可能）${optSuffix}`;
        this.ttsStatusMsg.classList.add('ok');
      } else {
        this.ttsStatusMsg.textContent =
          'AivisSpeech 未取得です。「接続・更新」または「テスト朗読」でローカルエンジンへ接続します';
      }
    } else if (engine === 'google_cloud') {
      this.ttsStatusMsg.textContent = `✓ Google Cloud TTS（Neural2 / WaveNet / Standard）準備完了${optSuffix}`;
      this.ttsStatusMsg.classList.add('ok');
    } else if (engine === 'gemini') {
      this.ttsStatusMsg.textContent = `✓ Gemini TTS（自然な日本語スタイル朗読）準備完了${optSuffix}`;
      this.ttsStatusMsg.classList.add('ok');
    } else {
      this.ttsStatusMsg.textContent = 'ステータス: ブラウザ標準TTSを使用中';
    }
  }

  private syncChibiVoiceOptions(): void {
    const avail = this.ttsChibiStatus.availableVoices;
    const sig = avail.join(',');
    if (sig === this.ttsChibiVoicesSignature) return;
    this.ttsChibiVoicesSignature = sig;
    const availSet = new Set(avail);
    const filtered = CHIBI_VOICE_OPTIONS.filter((opt) => availSet.size === 0 || availSet.has(opt.id));
    const list = filtered.length > 0 ? filtered : CHIBI_VOICE_OPTIONS;
    const sel = this.ttsChibiVoiceSelect;
    sel.innerHTML = '';
    for (const opt of list) {
      const el = document.createElement('option');
      el.value = opt.id;
      el.textContent = opt.label;
      sel.appendChild(el);
    }
    if (list.some((o) => o.id === this.ttsChibiVoice)) {
      sel.value = this.ttsChibiVoice;
    } else {
      sel.value = list[0].id;
    }
  }

  private syncAivisSpeechSpeakerOptions(): void {
    const sig = this.ttsAivisSpeechSpeakers.map((s) => `${s.styleId}:${s.label}`).join('|');
    if (sig !== this.ttsAivisSpeechSpeakersSignature) {
      this.ttsAivisSpeechSpeakersSignature = sig;
      const sel = this.ttsAivisSpeakerSelect;
      sel.innerHTML = '';

      const autoOpt = document.createElement('option');
      autoOpt.value = 'auto';
      autoOpt.textContent = 'プリセット連動（自動）';
      sel.appendChild(autoOpt);

      // 話者名ごとに <optgroup> で整理して見やすく表示する
      const grouped = new Map<string, AivisSpeechStyleOption[]>();
      for (const sp of this.ttsAivisSpeechSpeakers) {
        const list = grouped.get(sp.speakerName) ?? [];
        list.push(sp);
        grouped.set(sp.speakerName, list);
      }
      for (const [speakerName, styles] of grouped.entries()) {
        const grp = document.createElement('optgroup');
        grp.label = speakerName;
        for (const st of styles) {
          const opt = document.createElement('option');
          opt.value = String(st.styleId);
          opt.textContent = st.label;
          grp.appendChild(opt);
        }
        sel.appendChild(grp);
      }
    }

    const targetVal = this.ttsAivisSpeechSpeaker || 'auto';
    if (this.ttsAivisSpeakerSelect.value !== targetVal) {
      const exists = Array.from(this.ttsAivisSpeakerSelect.options).some((o) => o.value === targetVal);
      this.ttsAivisSpeakerSelect.value = exists ? targetVal : 'auto';
    }
  }

  private renderAivisSpeechParamsUI(): void {
    const adj = this.ttsAivisSpeechParams;
    const eff = resolveAivisSpeechEffectiveParams(this.ttsPresetId, this.ttsNightMode, adj);

    const fmtSigned = (v: number, unit = '') => `${v >= 0 ? '+' : ''}${v.toFixed(2)}${unit}`;
    const labelMap: Record<keyof AivisSpeechUserAdjustments, string> = {
      speedScale: `×${adj.speedScale.toFixed(2)} (実効 ${eff.speedScale.toFixed(2)})`,
      tempoDynamicsScale: `×${adj.tempoDynamicsScale.toFixed(2)} (実効 ${eff.tempoDynamicsScale.toFixed(2)})`,
      intonationScale: `×${adj.intonationScale.toFixed(2)} (実効 ${eff.intonationScale.toFixed(2)})`,
      pitchScale: `${fmtSigned(adj.pitchScale)} (実効 ${fmtSigned(eff.pitchScale)})`,
      volumeScale: `×${adj.volumeScale.toFixed(2)} (実効 ${eff.volumeScale.toFixed(2)})`,
      pauseLengthScale: `×${adj.pauseLengthScale.toFixed(2)} (実効 ${eff.pauseLengthScale.toFixed(2)})`,
      prePhonemeLength: `${fmtSigned(adj.prePhonemeLength, 's')} (実効 ${eff.prePhonemeLength.toFixed(2)}s)`,
      postPhonemeLength: `${fmtSigned(adj.postPhonemeLength, 's')} (実効 ${eff.postPhonemeLength.toFixed(2)}s)`,
    };

    const sliders = this.ttsAivisParamsBox.querySelectorAll<HTMLInputElement>('input[data-aivis-param]');
    sliders.forEach((input) => {
      const key = input.dataset.aivisParam as keyof AivisSpeechUserAdjustments;
      if (!(key in adj)) return;
      const valStr = adj[key].toFixed(2);
      if (document.activeElement !== input && input.value !== valStr) {
        input.value = valStr;
      }
      const valEl = this.ttsAivisParamsBox.querySelector<HTMLElement>(`[data-aivis-param-val="${key}"]`);
      if (valEl) {
        valEl.textContent = labelMap[key];
      }
    });
  }

  public updateNarrationSubtitle(state: NarrationSubtitleState | null): void {
    if (!state || !state.visible || !state.text.trim()) {
      this.narrationSubtitle.classList.remove('visible');
      this.lastSubtitleText = '';
      return;
    }

    const nextText = state.text.trim();
    const changed = nextText !== this.lastSubtitleText;
    this.lastSubtitleText = nextText;
    this.updateWideHudLayout();
    this.narrationSubtitleText.textContent = nextText;
    this.narrationSubtitle.classList.add('visible');

    if (changed) {
      this.narrationSubtitleText.classList.remove('chunk-swap');
      // Force reflow so rapid chunk transitions re-trigger the subtle fade animation
      void this.narrationSubtitleText.offsetWidth;
      this.narrationSubtitleText.classList.add('chunk-swap');
    }
    requestAnimationFrame(() => {
      this.cb.onHudLayoutChange?.();
    });
  }

  public showRuinTooltip(ruin: AncientRuin | null, screenX: number, screenY: number): void {
    if (!ruin) {
      this.mapTooltip.style.display = 'none';
      return;
    }
    const isLegendMonument = ruin.siteKind === 'legend_monument';
    const isLegendRuin = ruin.siteKind === 'legend_ruin';
    const isLegend = isLegendMonument || isLegendRuin;
    const isDungeon = ruin.siteKind === 'dungeon';
    const icon = isLegendMonument ? '✦' : isLegendRuin ? '◈' : isDungeon ? '🗝' : '🏛';

    let originLine: string;
    let statusLine: string;
    if (isLegend) {
      const cat = ruin.legendCategoryLabel ?? (isLegendMonument ? '伝説モニュメント' : '神話・伝承遺跡');
      originLine = `${esc(cat)}・ゆかりの地：${esc(ruin.formerNationName)}（${formatHistoricalYear(ruin.foundedYear)}）`;
      statusLine = ruin.legendQuote
        ? `「${esc(ruin.legendQuote)}」（クリックで伝承詳細）`
        : 'クリックで伝説・起源エピソードを表示';
    } else {
      statusLine = ruin.excavated
        ? `踏破・発掘済：${esc(ruin.excavatedByNationName ?? '不明')}（${ruin.excavatedYear}年）<br>発見：<b>${esc(ruin.relicTitle ?? '')}</b>`
        : ruin.excavationProgress > 0
          ? `未踏破（探索・発掘中 ${Math.round(ruin.excavationProgress)}%）`
          : isDungeon
            ? `未踏の古代迷宮（各国の探索隊を待機中）`
            : `未発掘（周辺文明や探索隊の調査待ち）`;

      originLine = isDungeon
        ? `伝承の起源：${esc(ruin.formerNationName)}`
        : `旧文明：${esc(ruin.formerNationName)}（${formatHistoricalYear(ruin.foundedYear)}〜${formatHistoricalYear(ruin.fallenYear)}）`;
    }

    this.mapTooltip.innerHTML = `
      <div class="map-tooltip-title">${icon} ${esc(ruin.name)}</div>
      <div class="map-tooltip-meta">${originLine}</div>
      <div class="map-tooltip-meta">${statusLine}</div>
    `;
    this.mapTooltip.style.display = 'block';
    const maxX = Math.max(12, window.innerWidth - 275);
    const maxY = Math.max(12, window.innerHeight - 110);
    this.mapTooltip.style.left = `${Math.min(maxX, screenX + 14)}px`;
    this.mapTooltip.style.top = `${Math.min(maxY, screenY + 14)}px`;
  }

  public showMegastructureTooltip(m: Megastructure | null, screenX: number, screenY: number): void {
    if (!m || m.status === 'destroyed') {
      this.mapTooltip.style.display = 'none';
      return;
    }
    const isRuined = m.status === 'ruined';
    const icon = isRuined ? '🏛' : '✦';
    const statusLine = isRuined
      ? `遺跡として現存（紀元${m.ruinedYear ?? m.builtYear}年に遺跡化）`
      : `現存する巨大建造物（紀元${m.builtYear}年竣工）`;
    const subLine = `建造：${esc(m.nationName)}・${esc(m.cityName)}（クリックで詳細・エピソード表示）`;

    this.mapTooltip.innerHTML = `
      <div class="map-tooltip-title">${icon} ${esc(m.name)}${isRuined ? '（遺跡）' : ''}</div>
      <div class="map-tooltip-meta">${statusLine}</div>
      <div class="map-tooltip-meta">${subLine}</div>
    `;
    this.mapTooltip.style.display = 'block';
    const maxX = Math.max(12, window.innerWidth - 285);
    const maxY = Math.max(12, window.innerHeight - 115);
    this.mapTooltip.style.left = `${Math.min(maxX, screenX + 14)}px`;
    this.mapTooltip.style.top = `${Math.min(maxY, screenY + 14)}px`;
  }

  public showSingularityTooltip(s: SingularitySite | null, screenX: number, screenY: number): void {
    if (!s) {
      this.mapTooltip.style.display = 'none';
      return;
    }
    this.mapTooltip.innerHTML = `
      <div class="map-tooltip-title">${s.icon} 特異点「${esc(s.name)}」</div>
      <div class="map-tooltip-meta">${esc(s.categoryLabel)}（発生：${formatHistoricalYear(s.originYear)}）</div>
      <div class="map-tooltip-meta">${esc(s.ongoingEffectLabel)}（クリックで詳細）</div>
    `;
    this.mapTooltip.style.display = 'block';
    const maxX = Math.max(12, window.innerWidth - 285);
    const maxY = Math.max(12, window.innerHeight - 115);
    this.mapTooltip.style.left = `${Math.min(maxX, screenX + 14)}px`;
    this.mapTooltip.style.top = `${Math.min(maxY, screenY + 14)}px`;
  }

  public updateHUD(
    sim: WorldSimulation,
    focused: FocusTarget,
    narrationWaiting = false,
    autoFocusHolding = false,
    spotlight: NarrationSpotlight | null = null
  ): void {
    const y = Math.floor(sim.year);
    this.hudYear.textContent = `紀元 ${y}年`;
    this.hudEra.textContent = sim.currentWorldEraName || getWorldEraName(y, sim.eraPhaseBoundaries);
    if (sim.activeWorldEra) {
      const styleLabels: Record<string, string> = {
        chill_lofi: 'チル・ローファイ',
        dungeon_synth: 'ダンジョンシンセ',
        quiet_classical: '静かなクラシック',
        ambient_cosmic: 'アンビエント・宇宙',
      };
      const bgmLabel = styleLabels[sim.activeWorldEra.template.bgmStyle] ?? 'チル・ローファイ';
      this.hudEra.title = `${sim.activeWorldEra.template.name} ／ ♪ BGM: ${bgmLabel}`;
    }
    this.hudProgress.style.width = `${Math.min(100, (sim.year / MAX_YEAR) * 100).toFixed(2)}%`;

    const aliveCount = sim.nations.filter((n) => n.alive).length;
    const cov = Math.round(sim.landCoverage);
    const ruinPart = sim.ruins.length > 0 ? `<span>遺跡: ${sim.ruins.length}</span>` : '';
    const singPart = sim.singularities.length > 0 ? `<span>特異点: ${sim.singularities.length}</span>` : '';
    const waitPart = autoFocusHolding
      ? `<span class="narration-wait-badge">🎯 朗読フォーカス中</span>`
      : narrationWaiting
        ? `<span class="narration-wait-badge">🔊 朗読中</span>`
        : '';
    this.hudMiniStats.innerHTML = `<span>国家: ${aliveCount}</span><span>領土: ${cov}%</span>${ruinPart}${singPart}<span>記録: ${sim.events.length}</span>${waitPart}`;

    // Update Global Crisis / World War Alert Banner
    if (sim.activeCrisis) {
      const c = sim.activeCrisis;
      this.lastCrisisCoords = { x: c.epicenterX, y: c.epicenterY };
      this.crisisBanner.classList.add('visible');
      this.crisisBanner.style.borderColor = c.color;
      const stageLabel =
        c.stage === 'outbreak'
          ? '発生・局地侵食'
          : c.stage === 'spreading'
            ? '拡大中・隣国波及'
            : c.stage === 'domination'
              ? '支配・服属期'
              : c.stage === 'coalition'
                ? '国際共闘・反撃中'
                : '決戦・封鎖進行';
      this.crisisBannerTitle.textContent = `${c.icon} 【${stageLabel}】${c.title}`;
      const pct =
        c.stage === 'outbreak' || c.stage === 'spreading'
          ? Math.min(100, Math.round(c.threatLevel))
          : Math.min(100, Math.round(c.progress));
      this.crisisBannerProgressText.textContent =
        c.stage === 'outbreak' || c.stage === 'spreading'
          ? `脅威拡大 ${pct}%`
          : c.stage === 'domination'
            ? `支配継続 ${pct}%`
            : `対処進捗 ${pct}%`;
      this.crisisBannerProgress.style.width = `${pct}%`;
      if (c.stage === 'domination') {
        const subNames =
          c.subjugatedNationNames.length > 0
            ? c.subjugatedNationNames.slice(0, 3).join('・')
            : c.originLocationName;
        const coercionLabel = c.coercionKind ? CRISIS_COERCION_LABELS[c.coercionKind] : '強制支配';
        this.crisisBannerCoalition.textContent = `⛓ ${coercionLabel}：${subNames}`;
      } else if (c.coalitionNationNames.length >= 2) {
        const names =
          c.coalitionNationNames.length <= 3
            ? c.coalitionNationNames.join('・')
            : `${c.coalitionNationNames.slice(0, 3).join('・')}ら${c.coalitionNationNames.length}か国`;
        const heroPart = c.leaderPersonName ? ` ／ 英雄：${c.leaderPersonName}` : '';
        this.crisisBannerCoalition.textContent = `国際共闘連合：${names}${heroPart}`;
      } else {
        const affNames =
          c.affectedNationNames.length > 0
            ? c.affectedNationNames.slice(0, 3).join('・')
            : c.originLocationName;
        const scarPart = c.scarredCells > 0 ? `（荒廃 ${c.scarredCells}区画）` : '';
        this.crisisBannerCoalition.textContent = `発生地：${c.originLocationName} ／ 被災：${affNames}${scarPart}`;
      }
    } else if (sim.activeWorldWar) {
      const ww = sim.activeWorldWar;
      this.lastCrisisCoords = { x: ww.epicenterX, y: ww.epicenterY };
      this.crisisBanner.classList.add('visible');
      this.crisisBanner.style.borderColor = '#a63429';
      const wwStageLabel =
        ww.stage === 'spark'
          ? '大戦の火種'
          : ww.stage === 'escalation'
            ? '戦火拡大中'
            : ww.stage === 'total_war'
              ? '世界大戦'
              : '世界大戦・決戦期';
      this.crisisBannerTitle.textContent = `⚔ 【${wwStageLabel}】${ww.stage === 'spark' || ww.stage === 'escalation' ? `${ww.sparkNationAName} vs ${ww.sparkNationBName}（${ww.sparkCause}）` : ww.name}`;
      const pct = Math.min(100, Math.round(Math.max(ww.progress, ww.warExhaustion * 0.85)));
      this.crisisBannerProgressText.textContent = `戦局 ${pct}% ／ 疲弊 ${Math.round(ww.warExhaustion)}%`;
      this.crisisBannerProgress.style.width = `${pct}%`;
      const modeLabel =
        ww.stage === 'spark'
          ? `発端：${ww.sparkCause}（局地戦・参戦${ww.participantIds.length}か国）`
          : ww.mode === 'two_blocs'
            ? `${ww.blocAName} vs ${ww.blocBName}（参戦${ww.participantIds.length}か国・変動 ${ww.cellsShifted}区画）`
            : `多極総力戦（参戦${ww.participantIds.length}か国・変動領土 ${ww.cellsShifted}区画）`;
      this.crisisBannerCoalition.textContent = modeLabel;
    } else {
      this.crisisBanner.classList.remove('visible');
      this.lastCrisisCoords = null;
    }

    // Update ticker when latest event or active filter changes
    const latestId = sim.events[0]?.id ?? '';
    const filterKey = this.getEventFilterKey();
    if (latestId !== this.lastTickerEventId || filterKey !== this.lastTickerFilterKey) {
      this.lastTickerEventId = latestId;
      this.lastTickerFilterKey = filterKey;
      this.renderTicker(sim);
    }

    // Update compact focus pill (shown in compact mode for manual focus or active auto-focus spotlight)
    this.updateCompactFocusPill(sim, focused, spotlight);

    // Update focus card on target change or periodically
    const focusKey = focused ? `${focused.type}:${focused.id}` : '';
    const nowTick = Math.floor(sim.year / 4);
    if (focusKey !== this.lastFocusKey || (focused && nowTick !== this.lastFocusUpdateTick)) {
      const hadFocus = this.lastFocusKey !== '';
      const hasFocus = focusKey !== '';
      this.lastFocusKey = focusKey;
      this.lastFocusUpdateTick = nowTick;
      this.renderFocusCard(sim, focused);
      if (hadFocus !== hasFocus && this.compactMode && this.compactFocusCardVisible && this.graphWidgetVisible) {
        requestAnimationFrame(() => {
          if (this.graphWidgetVisible && this.lastWidgetSim) {
            this.renderGraphWidget(this.lastWidgetSim, true);
          }
        });
      }
    }

    // Keep always-visible Rise & Fall graph widget synced with live simulation
    this.lastWidgetSim = sim;
    if (this.graphWidgetVisible) {
      this.renderGraphWidget(sim, false);
    }
  }

  private getEventFilterKey(): string {
    return ALL_EVENT_CATEGORIES.filter((c) => this.enabledEventCategories.has(c)).join(',');
  }

  public isEventFilterActive(): boolean {
    return this.enabledEventCategories.size < ALL_EVENT_CATEGORIES.length;
  }

  public isEventFilterPopoverOpen(): boolean {
    return this.eventFilterPopoverOpen;
  }

  public getTickerVisibleCount(): number {
    return this.lastTickerVisibleCount;
  }

  public toggleEventFilterPopover(force?: boolean): boolean {
    const next = typeof force === 'boolean' ? force : !this.eventFilterPopoverOpen;
    this.eventFilterPopoverOpen = next;
    this.eventFilterPopover.classList.toggle('open', next);
    this.btnEventFilter.setAttribute('aria-expanded', next ? 'true' : 'false');
    if (next) {
      this.renderEventFilterUI();
      if (window.innerWidth > 720) {
        const bar = this.btnEventFilter.closest('.action-bar');
        const barBottom = bar ? Math.round(bar.getBoundingClientRect().bottom + 8) : 72;
        const maxTop = Math.max(66, window.innerHeight - 320);
        const topPx = Math.min(maxTop, Math.max(66, barBottom));
        this.eventFilterPopover.style.top = `${topPx}px`;
        this.eventFilterPopover.style.maxHeight = `${Math.max(240, window.innerHeight - topPx - 14)}px`;
      } else {
        this.eventFilterPopover.style.top = '';
        this.eventFilterPopover.style.maxHeight = '';
      }
    }
    return next;
  }

  public closeEventFilterPopover(): void {
    if (!this.eventFilterPopoverOpen) return;
    this.toggleEventFilterPopover(false);
  }

  public setEventFilterCategories(categories: EventCategory[]): void {
    this.enabledEventCategories = new Set(categories);
    this.lastTickerFilterKey = '';
    this.renderEventFilterUI();
  }

  private renderEventFilterUI(): void {
    const enabled = this.enabledEventCategories;
    const isFiltered = this.isEventFilterActive();
    const activeGroupCount = EVENT_FILTER_GROUPS.filter((g) =>
      g.categories.some((c) => enabled.has(c))
    ).length;

    // Update top action bar button and ticker header button
    if (enabled.size === 0) {
      this.btnEventFilter.textContent = '🔍 フィルタ (非表示)';
      this.btnTickerFilter.textContent = 'フィルタ (0)';
    } else if (isFiltered) {
      this.btnEventFilter.textContent = `🔍 フィルタ (${activeGroupCount}/${EVENT_FILTER_GROUPS.length})`;
      this.btnTickerFilter.textContent = `絞込中 (${activeGroupCount}/${EVENT_FILTER_GROUPS.length})`;
    } else {
      this.btnEventFilter.textContent = '🔍 表示フィルタ';
      this.btnTickerFilter.textContent = 'フィルタ';
    }
    this.btnEventFilter.classList.toggle('active', isFiltered);
    this.btnTickerFilter.classList.toggle('active', isFiltered);

    // Presets
    this.eventFilterPresets.innerHTML = EVENT_FILTER_PRESETS.map((preset) => {
      const targetCats = categoriesForFilterGroups(preset.groups);
      const isExact =
        targetCats.length === enabled.size && targetCats.every((c) => enabled.has(c));
      return `<button class="event-filter-preset-btn${isExact ? ' active' : ''}" data-preset="${preset.id}">${esc(preset.label)}</button>`;
    }).join('');

    // 6 Group Toggle Chips
    this.eventFilterGroups.innerHTML = EVENT_FILTER_GROUPS.map((g) => {
      const onCount = g.categories.filter((c) => enabled.has(c)).length;
      const allOn = onCount === g.categories.length;
      const noneOn = onCount === 0;
      const cls = allOn ? '' : noneOn ? ' off' : ' partial';
      const statusText = allOn ? 'ON' : noneOn ? 'OFF' : `${onCount}/${g.categories.length}`;
      return `
        <button class="event-filter-group-chip${cls}" data-group="${g.id}" style="border-left-color:${g.color}" aria-pressed="${!noneOn}">
          <div class="event-filter-group-top">
            <span>${g.icon} ${esc(g.label)}</span>
            <span class="event-filter-group-status">${statusText}</span>
          </div>
          <div class="event-filter-group-desc">${esc(g.description)}</div>
        </button>
      `;
    }).join('');

    // Detailed 19 sub-categories
    this.eventFilterSubcats.innerHTML = ALL_EVENT_CATEGORIES.map((cat) => {
      const isOn = enabled.has(cat);
      const col = EVENT_CATEGORY_COLORS[cat];
      const label = EVENT_CATEGORY_LABELS[cat];
      return `
        <button class="event-filter-subcat-pill${isOn ? '' : ' off'}" data-subcat="${cat}" aria-pressed="${isOn}">
          <span class="event-filter-subcat-dot" style="background:${col}"></span>
          <span>${esc(label)}</span>
        </button>
      `;
    }).join('');

    // Footer summary
    if (!isFiltered) {
      this.eventFilterSummary.textContent = `すべて表示中（${ALL_EVENT_CATEGORIES.length} / ${ALL_EVENT_CATEGORIES.length}種）`;
    } else if (enabled.size === 0) {
      this.eventFilterSummary.textContent = 'リアルタイム表示・朗読をすべて非表示中';
    } else {
      this.eventFilterSummary.textContent = `絞り込み中（${enabled.size} / ${ALL_EVENT_CATEGORIES.length}種を選択）`;
    }
  }

  private renderTicker(sim: WorldSimulation): void {
    const isFiltered = this.isEventFilterActive();
    const matched = isFiltered
      ? sim.events.filter((ev) => matchesEventFilter(ev, this.enabledEventCategories))
      : sim.events;
    this.lastTickerVisibleCount = matched.length;
    this.tickerCount.textContent = isFiltered
      ? `${matched.length} / ${sim.events.length}件`
      : `${sim.events.length}件`;

    if (matched.length === 0) {
      this.tickerPanel.classList.add('is-empty');
      this.tickerList.innerHTML = isFiltered
        ? `<div class="ticker-empty">選択中のフィルタに一致する出来事はまだありません。<br>（歴史年表には全 ${sim.events.length}件の記録が保存されています）</div>`
        : '';
      return;
    }

    this.tickerPanel.classList.remove('is-empty');

    const slice = matched.slice(0, 6);
    this.tickerList.innerHTML = slice
      .map((ev) => {
        const col = EVENT_CATEGORY_COLORS[ev.category];
        const catLabel = EVENT_CATEGORY_LABELS[ev.category];
        return `
          <div class="ticker-item" data-ev-id="${ev.id}" style="border-left-color:${col}">
            <div class="ticker-meta">
              <span>${ev.year}年</span>
              <span class="cat-badge" style="background:${col}">${catLabel}</span>
            </div>
            <div class="ticker-title">${esc(ev.title)}</div>
          </div>
        `;
      })
      .join('');

    this.tickerList.querySelectorAll<HTMLElement>('.ticker-item').forEach((el) => {
      el.addEventListener('click', () => {
        const ev = sim.events.find((x) => x.id === el.dataset.evId);
        if (!ev) return;
        this.cb.onPlayClick();
        this.cb.onJumpToCoords(ev.x, ev.y, 1.25);
        if (ev.personId) {
          this.cb.onFocus({ type: 'person', id: ev.personId }, false);
        } else if (ev.nationIds.length > 0) {
          this.cb.onFocus({ type: 'nation', id: ev.nationIds[0] }, false);
        }
      });
    });
  }

  private renderFocusCard(sim: WorldSimulation, focused: FocusTarget): void {
    if (!focused) {
      this.focusCard.classList.remove('visible');
      this.focusCard.innerHTML = '';
      this.updateWideHudLayout();
      return;
    }

    if (focused.type === 'nation') {
      const n = sim.nations.find((x) => x.id === focused.id);
      if (!n) {
        this.focusCard.classList.remove('visible');
        this.updateWideHudLayout();
        return;
      }
      const dual = sim.getDualPerspectives({ type: 'nation', nation: n });
      const nPeople = sim.people.filter((p) => p.nationId === n.id).slice(-4).reverse();
      const relEntries = Object.entries(n.relations)
        .filter(([, st]) => st === 'war' || st === 'ally' || st === 'trade' || st === 'rival')
        .slice(0, 6);
      const recentEvs = sim.events.filter((e) => e.nationIds.includes(n.id)).slice(0, 3);
      const sharedSphere = sim.nations.filter(
        (other) =>
          other.alive &&
          other.id !== n.id &&
          (other.religion === n.religion || other.artStyle === n.artStyle || other.musicStyle === n.musicStyle)
      );

      const prohib = n.activeProhibition ?? null;
      const prohibRemYears = prohib ? Math.max(1, Math.round(prohib.endYear - sim.year)) : 0;

      const statBar = (label: string, val: number, color: string, bannedLabel?: string) => {
        const rounded = Math.round(val);
        const r = getNationStatRank(rounded);
        const tip = r.nextRank && r.nextThreshold !== null
          ? `${label}: ${rounded} / ${NATION_STAT_MAX}（ランク${r.rank}・${r.tierLabel} ／ 次ランク${r.nextRank}まであと${Math.max(1, r.nextThreshold - rounded)}）`
          : `${label}: ${rounded} / ${NATION_STAT_MAX}（最高ランク${r.rank}・${r.tierLabel}）`;
        return `
        <div class="stat-item" title="${esc(tip)}">
          <div class="stat-label-row">
            <span>${label}${bannedLabel ? `<span class="stat-banned-tag">${bannedLabel}</span>` : ''}</span>
            <span class="stat-val-group">
              <span class="stat-rank-badge" style="background:${r.color}">${r.rank} ${r.tierLabel}</span>
              <b>${rounded}</b><span class="stat-max-hint">/${NATION_STAT_MAX}</span>
            </span>
          </div>
          <div class="stat-bar"><div class="stat-bar-fill" style="width:${r.gaugePct.toFixed(1)}%; background:${bannedLabel ? '#8a6f6b' : color};"></div></div>
        </div>
      `;
      };

      this.focusCard.innerHTML = `
        <div class="focus-header">
          <div>
            <div class="focus-title" style="color:${n.borderColor}">${esc(n.name)}</div>
            <div class="focus-subtitle">${esc(n.isEarlySettlement ? `${n.archetypeLabel}（黎明期）` : n.archetypeLabel)} ・ ${n.isEarlySettlement ? '発祥' : '建国'} ${formatHistoricalYear(n.foundedYear)}${n.alive ? '' : `〜滅亡 ${formatHistoricalYear(n.fallenYear ?? 0)}`}</div>
            ${
              n.formerNames && n.formerNames.length > 0
                ? `<div class="focus-subtitle focus-subtitle-former">旧称: ${n.formerNames
                    .slice(0, 3)
                    .map((f) => `${esc(f.name)}（${f.changedYear}年・${esc(f.reason)}）`)
                    .join(' ← ')}</div>`
                : ''
            }
          </div>
          <button class="atlas-btn" id="btn-unfocus">✕</button>
        </div>

        <div class="focus-badges">
          <span class="genre-pill">${GENRE_LABELS[n.genre]}</span>
          <span class="genre-pill">状態: ${n.eraStatus}</span>
          <span class="genre-pill">人口: ${fmtPop(n.population)}</span>
          ${n.originCrisisName ? `<span class="genre-pill" style="border-color:${n.borderColor};color:${n.borderColor};">☄ 災厄起源</span>` : ''}
          ${
            n.subjugatedBy
              ? `<span class="genre-pill" style="border-color:#7a2255;color:#7a2255;">⛓ ${esc(n.subjugatedBy.threatName)}の支配下（${CRISIS_COERCION_LABELS[n.subjugatedBy.coercionKind]}）</span>`
              : ''
          }
          ${
            prohib
              ? `<span class="genre-pill" style="border-color:${prohib.color};color:${prohib.color};">${prohib.icon} ${esc(prohib.shortLabel)}</span>`
              : ''
          }
        </div>

        ${
          prohib
            ? `
          <div class="prohibition-banner" style="border-left-color:${prohib.color}; border-color:${prohib.color}66;">
            <div class="prohibition-banner-head" style="color:${prohib.color};">
              <span>${prohib.icon} ${esc(prohib.title)}</span>
              <span class="prohibition-banner-rem">残り約${prohibRemYears}年（〜紀元${prohib.endYear}年）</span>
            </div>
            <div><b>効果:</b> ${esc(prohib.effectSummary)}</div>
            <div class="prohibition-banner-sub">経緯: ${esc(prohib.reason)}</div>
          </div>
        `
            : ''
        }

        ${
          n.alive
            ? `<button class="atlas-btn miracle-trigger-btn" data-miracle-nation="${n.id}">✨ この国家に神の奇跡を起こす</button>`
            : ''
        }
        <button class="atlas-btn focus-graph-btn" data-open-graph="${n.id}">📈 この国の栄枯盛衰グラフを見る</button>

        <div class="stat-grid">
          ${statBar('科学', n.techLevel, '#2c688a', prohib?.kind === 'ban_science' ? '禁止中' : undefined)}
          ${statBar('魔導', n.magicLevel, '#7d4b8a', prohib?.kind === 'ban_magic' ? '禁止中' : undefined)}
          ${statBar('文化', n.cultureLevel, '#b5862e', prohib?.kind === 'ban_culture_art' ? '禁止中' : undefined)}
          ${statBar('軍事', n.militaryPower, '#a63429', prohib?.kind === 'ban_war' ? '不戦令中' : undefined)}
          ${statBar('経済', n.economyLevel, '#2b6e58')}
          ${statBar('政治', n.politicsLevel, '#4a6b82')}
        </div>
        <div class="stat-rank-legend">目安(上限999): E(0-) D(40-) C(100-) B(200-) A(350-) S(550-) SS(800-)</div>

        <div class="focus-section-title">二面視点（自陣営 vs 敵対・好敵手）</div>
        <div class="perspective-grid">
          <div class="perspective-box self">
            <div class="perspective-head"><span>${esc(dual.selfTag)}</span></div>
            <div>${esc(dual.selfText)}</div>
          </div>
          <div class="perspective-box rival">
            <div class="perspective-head">
              <span>${esc(dual.rivalName)}（${esc(dual.rivalTag)}）</span>
              ${dual.rivalId ? `<button class="atlas-btn focus-inline-jump-btn" data-jump-nation="${dual.rivalId}">切替</button>` : ''}
            </div>
            <div>${esc(dual.rivalText)}</div>
          </div>
        </div>

        <div class="focus-meta-block">
          <div>✦ 信仰: <b>${esc(n.religion)}</b></div>
          <div>◈ 芸術: <b>${esc(n.artStyle)}</b></div>
          <div>♪ 音楽: <b>${esc(n.musicStyle)}</b></div>
        </div>

        ${
          n.culturalInfluences.length > 0 || sharedSphere.length > 0
            ? `
          <div class="focus-section-title">文化・宗教・音楽の伝播</div>
          <div class="focus-events">
            ${n.culturalInfluences
              .slice(0, 4)
              .map((inf) => {
                const glyph = inf.domain === 'music' ? '♪' : inf.domain === 'religion' ? '✦' : '◈';
                const viaText = inf.via === 'war' ? '戦乱' : '交易';
                const adoptTag = inf.adopted ? '定着' : '流行';
                return `<div class="focus-event-row"><b>${glyph} ${viaText}・${adoptTag}</b> ${esc(inf.trait)}（${esc(inf.fromNationName)}より・${inf.year}年）</div>`;
              })
              .join('')}
            ${
              sharedSphere.length > 0
                ? `<div class="focus-event-row"><b>共有文化圏：</b>${sharedSphere
                    .slice(0, 4)
                    .map((o) => esc(o.name))
                    .join('・')}</div>`
                : ''
            }
          </div>
        `
            : ''
        }

        ${
          nPeople.length > 0
            ? `
          <div class="focus-section-title">ゆかりの偉人（クリックで追跡 / 伝記）</div>
          <div class="focus-chips">
            ${nPeople
              .map((p) => {
                const cls = getGreatPersonClassLabel(p.role);
                const roleLabel = p.role === cls ? cls : `${cls}・${p.role}`;
                return `<button class="focus-chip" data-open-book="${p.id}">📖 ${esc(p.name)}（${esc(roleLabel)}${p.alive ? '' : '・故'}）</button>`;
              })
              .join('')}
          </div>
        `
            : ''
        }

        ${
          relEntries.length > 0
            ? `
          <div class="focus-section-title">外交関係</div>
          <div class="focus-chips">
            ${relEntries
              .map(([oid, st]) => {
                const other = sim.nations.find((x) => x.id === oid);
                if (!other || !other.alive) return '';
                const sym = st === 'war' ? '⚔交戦' : st === 'ally' ? '✦同盟' : st === 'trade' ? '⛵交易' : '⚡宿敵';
                return `<button class="focus-chip" data-jump-nation="${oid}">${sym}: ${esc(other.name)}</button>`;
              })
              .join('')}
          </div>
        `
            : ''
        }

        ${
          recentEvs.length > 0
            ? `
          <div class="focus-section-title">最近の出来事</div>
          <div class="focus-events">
            ${recentEvs.map((e) => `<div class="focus-event-row"><b>${formatHistoricalYear(e.year)}</b> ${esc(e.title)}</div>`).join('')}
          </div>
        `
            : ''
        }
      `;
      this.focusCard.classList.add('visible');
    } else if (focused.type === 'person') {
      const p = sim.people.find((x) => x.id === focused.id);
      if (!p) {
        this.focusCard.classList.remove('visible');
        return;
      }
      const dual = sim.getDualPerspectives({ type: 'person', person: p });
      const personClass = getGreatPersonClassLabel(p.role);
      const roleSuffix = p.role === personClass ? '' : ` ・ ${esc(p.role)}`;

      this.focusCard.innerHTML = `
        <div class="focus-header">
          <div>
            <div class="focus-title">★ ${esc(p.name)}</div>
            <div class="focus-subtitle">【${esc(personClass)}】異名「${esc(p.title)}」${roleSuffix}</div>
          </div>
          <button class="atlas-btn" id="btn-unfocus">✕</button>
        </div>

        <div class="focus-badges">
          <span class="genre-pill">${esc(p.nationName)}</span>
          <span class="genre-pill">${p.alive ? '活動中' : `没年 ${p.deathYear}年`}</span>
          <span class="genre-pill">名声 ${p.fame}</span>
        </div>

        <button class="atlas-btn primary focus-book-btn" data-open-book="${p.id}">
          📖 ${esc(p.bookTitle)} を読む
        </button>

        <button class="atlas-btn miracle-trigger-btn" data-miracle-person="${p.id}">
          ✨ この人物に神の奇跡を起こす
        </button>

        <div class="focus-section-title">二面視点（本人・自国 vs 敵対・好敵手）</div>
        <div class="perspective-grid">
          <div class="perspective-box self">
            <div class="perspective-head"><span>${esc(dual.selfTag)}</span></div>
            <div>${esc(dual.selfText)}</div>
          </div>
          <div class="perspective-box rival">
            <div class="perspective-head">
              <span>${esc(dual.rivalName)}</span>
              ${dual.rivalId ? `<button class="atlas-btn focus-inline-jump-btn" data-jump-nation="${dual.rivalId}">敵国へ</button>` : ''}
            </div>
            <div>${esc(dual.rivalText)}</div>
          </div>
        </div>

        <div class="focus-chips">
          <button class="focus-chip" data-jump-nation="${p.nationId}">所属国「${esc(p.nationName)}」を見る</button>
        </div>
      `;
      this.focusCard.classList.add('visible');
    } else if (focused.type === 'ruin') {
      const r = sim.ruins.find((x) => x.id === focused.id);
      if (!r) {
        this.focusCard.classList.remove('visible');
        this.updateWideHudLayout();
        return;
      }
      const isLegendMonument = r.siteKind === 'legend_monument';
      const isLegendRuin = r.siteKind === 'legend_ruin';
      const isLegend = isLegendMonument || isLegendRuin;
      const isDungeon = r.siteKind === 'dungeon';

      if (isLegend) {
        const icon = isLegendMonument ? '✦' : '◈';
        const catLabel = r.legendCategoryLabel ?? (isLegendMonument ? '伝説モニュメント' : '神話・伝承遺跡');
        const eraLabel = r.legendEraName ?? '古の時代';
        const originNationAlive = sim.nations.some((n) => n.id === r.formerNationId && n.alive);
        const statusPill = isLegendMonument
          ? '現存・語り継がれる聖地'
          : r.excavated
            ? `調査・踏破済（紀元${r.excavatedYear}年）`
            : r.excavationProgress > 0
              ? `伝承調査中 ${Math.round(r.excavationProgress)}%`
              : '未踏の伝承遺跡';

        this.focusCard.innerHTML = `
          <div class="focus-header">
            <div>
              <div class="focus-title">${icon} ${esc(r.name)}</div>
              <div class="focus-subtitle">ゆかりの地：${esc(r.formerNationName)}（${formatHistoricalYear(r.foundedYear)}・${esc(eraLabel)}）</div>
            </div>
            <button class="atlas-btn" id="btn-unfocus">✕</button>
          </div>

          <div class="focus-badges">
            <span class="genre-pill">${esc(catLabel)}</span>
            ${r.legendTag ? `<span class="genre-pill">${esc(r.legendTag)}</span>` : ''}
            <span class="genre-pill">${statusPill}</span>
          </div>

          ${
            r.legendQuote
              ? `
            <div class="focus-quote-block">
              「${esc(r.legendQuote)}」
            </div>
          `
              : ''
          }

          <div class="focus-section-title">伝説・起源エピソード</div>
          <div class="focus-events">
            <div class="focus-event-row">${esc(r.legendOriginStory ?? 'この地に刻まれた古い伝説と記憶が、今も旅人たちの間で語り継がれている。')}</div>
          </div>

          ${
            isLegendRuin && r.excavated
              ? `
            <div class="focus-section-title">後世の調査記録</div>
            <div class="focus-events">
              <div class="focus-event-row"><b>調査国：</b>${esc(r.excavatedByNationName ?? '不明')}（紀元${r.excavatedYear}年）</div>
              <div class="focus-event-row"><b>発見：</b>${esc(r.relicTitle ?? '伝承遺物')}</div>
              <div class="focus-event-row"><b>効果：</b>${esc(r.bonusSummary ?? '')}</div>
            </div>
          `
              : ''
          }

          ${
            originNationAlive
              ? `
            <div class="focus-chips">
              <button class="focus-chip" data-jump-nation="${r.formerNationId}">ゆかりの国「${esc(r.formerNationName)}」を見る</button>
            </div>
          `
              : ''
          }
        `;
        this.focusCard.classList.add('visible');
      } else {
        const icon = isDungeon ? '🗝' : '🏛';
        const statusBadge = r.excavated
          ? `${isDungeon ? '踏破済' : '発掘済'}（${r.excavatedYear}年）`
          : r.excavationProgress > 0
            ? `探索・発掘中 ${Math.round(r.excavationProgress)}%`
            : isDungeon
              ? '未踏の古代迷宮'
              : '未発掘';

        this.focusCard.innerHTML = `
          <div class="focus-header">
            <div>
              <div class="focus-title">${icon} ${esc(r.name)}</div>
              <div class="focus-subtitle">${
                isDungeon
                  ? `伝承の起源：${esc(r.formerNationName)}`
                  : `旧文明：${esc(r.formerNationName)}（${formatHistoricalYear(r.foundedYear)}〜${formatHistoricalYear(r.fallenYear)}）`
              }</div>
            </div>
            <button class="atlas-btn" id="btn-unfocus">✕</button>
          </div>

          <div class="focus-badges">
            <span class="genre-pill">${isDungeon ? '古代迷宮' : '文明遺跡'}</span>
            <span class="genre-pill">${GENRE_LABELS[r.formerGenre]}</span>
            <span class="genre-pill">${statusBadge}</span>
          </div>

          ${
            !r.excavated
              ? `
            <div class="stat-item">
              <div class="stat-label-row"><span>${isDungeon ? '探索進捗' : '発掘進捗'}</span><b>${Math.round(r.excavationProgress)}%</b></div>
              <div class="stat-bar"><div class="stat-bar-fill" style="width:${Math.min(100, r.excavationProgress)}%; background:var(--gold-accent);"></div></div>
            </div>
            <div class="focus-meta-block">
              ${
                isDungeon
                  ? '各国の冒険者や調査遠征隊がこの迷宮へ挑むと、失われた超技術・神話級遺物・古代の呪いや忘れられた伝承が歴史に刻まれます。'
                  : 'この遺跡を領有、または隣接する後世の文明や探索隊が調査を進めると、失われた技術や秘宝が発掘されます。'
              }
            </div>
          `
              : `
            <div class="focus-section-title">${isDungeon ? '踏破記録と発見された秘宝' : '発掘された遺物と恩恵'}</div>
            <div class="focus-events">
              <div class="focus-event-row"><b>${isDungeon ? '踏破国' : '発掘国'}：</b>${esc(r.excavatedByNationName ?? '不明')}（紀元${r.excavatedYear}年）</div>
              <div class="focus-event-row"><b>発見：</b>${esc(r.relicTitle ?? '古代遺物')}</div>
              <div class="focus-event-row"><b>効果：</b>${esc(r.bonusSummary ?? '')}</div>
            </div>
          `
          }

          <div class="focus-section-title">滅亡文明の文化遺産</div>
          <div class="focus-meta-block">
            <div>✦ 旧信仰: <b>${esc(r.formerReligion)}</b></div>
            <div>◈ 旧芸術: <b>${esc(r.formerArtStyle)}</b></div>
            <div>♪ 旧音楽: <b>${esc(r.formerMusicStyle)}</b></div>
          </div>

          ${
            r.excavatedByNationId && sim.nations.some((n) => n.id === r.excavatedByNationId && n.alive)
              ? `
            <div class="focus-chips">
              <button class="focus-chip" data-jump-nation="${r.excavatedByNationId}">発掘国「${esc(r.excavatedByNationName ?? '')}」を見る</button>
            </div>
          `
              : ''
          }
        `;
        this.focusCard.classList.add('visible');
      }
    } else if (focused.type === 'megastructure') {
      const m = sim.megastructures.find((x) => x.id === focused.id && x.status !== 'destroyed');
      if (!m) {
        this.focusCard.classList.remove('visible');
        this.updateWideHudLayout();
        return;
      }
      const isRuined = m.status === 'ruined';
      const thumbSrc = isRuined
        ? 'assets/sprites/icon_megastructure_ruin.png'
        : 'assets/sprites/icon_megastructure.png';
      const statusBadge = isRuined
        ? `遺跡として現存（紀元${m.ruinedYear ?? m.builtYear}年〜）`
        : `現存・偉容を保つ（紀元${m.builtYear}年竣工）`;
      const ageYears = Math.max(0, Math.floor(sim.year) - m.builtYear);
      const builderAlive = sim.nations.some((n) => n.id === m.nationId && n.alive);
      const episodesHtml = [...m.episodes]
        .reverse()
        .slice(0, 6)
        .map(
          (ep) =>
            `<div class="focus-event-row"><b>紀元${ep.year}年「${esc(ep.title)}」</b><br>${esc(ep.text)}</div>`
        )
        .join('');

      this.focusCard.innerHTML = `
        <div class="focus-header" style="align-items:flex-start; gap:10px;">
          <img src="${thumbSrc}" alt="${esc(m.name)}" style="width:46px; height:46px; object-fit:contain; flex-shrink:0; filter:drop-shadow(0 2px 3px rgba(40,25,10,0.28));" />
          <div style="flex:1; min-width:0;">
            <div class="focus-title">${isRuined ? '🏛' : '✦'} ${esc(m.name)}${isRuined ? '（遺跡）' : ''}</div>
            <div class="focus-subtitle">建造：${esc(m.nationName)}・${esc(m.cityName)}（築${ageYears}年）</div>
          </div>
          <button class="atlas-btn" id="btn-unfocus">✕</button>
        </div>

        <div class="focus-badges">
          <span class="genre-pill">${esc(m.categoryLabel)}</span>
          <span class="genre-pill">${statusBadge}</span>
        </div>

        ${
          isRuined && m.fateSummary
            ? `
          <div class="focus-section-title">遺跡化の経緯</div>
          <div class="focus-meta-block">
            ${esc(m.fateSummary)}
          </div>
        `
            : `
          <div class="focus-quote-block">
            「${esc(m.architectNote)}」
          </div>
        `
        }

        <div class="focus-section-title">建造物の歴史・エピソード（${m.episodes.length}件）</div>
        <div class="focus-events">
          ${episodesHtml}
        </div>

        ${
          builderAlive
            ? `
          <div class="focus-chips">
            <button class="focus-chip" data-jump-nation="${m.nationId}">建造国「${esc(m.nationName)}」を見る</button>
          </div>
        `
            : ''
        }
      `;
      this.focusCard.classList.add('visible');
    } else if (focused.type === 'singularity') {
      const s = sim.singularities.find((x) => x.id === focused.id);
      if (!s) {
        this.focusCard.classList.remove('visible');
        this.updateWideHudLayout();
        return;
      }
      const ageYears = Math.max(0, Math.floor(sim.year) - s.originYear);
      const affectedAliveNations = s.affectedNationNames
        .map((name) => sim.nations.find((n) => n.name === name && n.alive))
        .filter((n): n is NonNullable<typeof n> => Boolean(n));

      this.focusCard.innerHTML = `
        <div class="focus-header">
          <div style="flex:1; min-width:0;">
            <div class="focus-title" style="color:${s.color}">${s.icon} 特異点「${esc(s.name)}」</div>
            <div class="focus-subtitle">${esc(s.categoryLabel)} ・ 発生 ${formatHistoricalYear(s.originYear)}（経過 ${ageYears}年）</div>
          </div>
          <button class="atlas-btn" id="btn-unfocus">✕</button>
        </div>

        <div class="focus-badges">
          <span class="genre-pill" style="border-color:${s.color};color:${s.color};">${s.icon} 天変地異の特異点</span>
          <span class="genre-pill">${esc(s.ongoingEffectLabel)}</span>
        </div>

        <div class="focus-section-title">特異点の由来・伝承</div>
        <div class="focus-meta-block">
          ${esc(s.lore)}
        </div>

        <div class="focus-section-title">地形変化と発生時の影響</div>
        <div class="focus-events">
          <div class="focus-event-row"><b>地形変化：</b>${esc(s.terrainChangeSummary)}</div>
          <div class="focus-event-row"><b>国家への影響：</b>${esc(s.paramImpactSummary)}</div>
          <div class="focus-event-row"><b>継続効果：</b>${esc(s.ongoingEffectSummary)}</div>
        </div>

        ${
          affectedAliveNations.length > 0
            ? `
          <div class="focus-section-title">影響を受けた周辺国家</div>
          <div class="focus-chips">
            ${affectedAliveNations
              .slice(0, 5)
              .map((n) => `<button class="focus-chip" data-jump-nation="${n.id}">${esc(n.name)}</button>`)
              .join('')}
          </div>
        `
            : ''
        }
      `;
      this.focusCard.classList.add('visible');
    }

    this.updateWideHudLayout();

    // Bind dynamic buttons inside focus card
    this.focusCard.querySelector('#btn-unfocus')?.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.cb.onFocus(null, false);
    });
    this.focusCard.querySelectorAll<HTMLElement>('[data-jump-nation]').forEach((el) => {
      el.addEventListener('click', () => {
        const nid = el.dataset.jumpNation!;
        this.cb.onPlayClick();
        this.cb.onFocus({ type: 'nation', id: nid }, true);
      });
    });
    this.focusCard.querySelectorAll<HTMLElement>('[data-open-book]').forEach((el) => {
      el.addEventListener('click', () => {
        const pid = el.dataset.openBook!;
        this.cb.onPlayPageTurn();
        this.cb.onOpenBook(pid);
      });
    });
    this.focusCard.querySelectorAll<HTMLElement>('[data-miracle-nation]').forEach((el) => {
      el.addEventListener('click', () => {
        const nid = el.dataset.miracleNation!;
        this.cb.onPlayClick();
        this.cb.onOpenMiracleModal({ type: 'nation', id: nid });
      });
    });
    this.focusCard.querySelectorAll<HTMLElement>('[data-miracle-person]').forEach((el) => {
      el.addEventListener('click', () => {
        const pid = el.dataset.miraclePerson!;
        this.cb.onPlayClick();
        this.cb.onOpenMiracleModal({ type: 'person', id: pid });
      });
    });
    this.focusCard.querySelectorAll<HTMLElement>('[data-open-graph]').forEach((el) => {
      el.addEventListener('click', () => {
        const nid = el.dataset.openGraph!;
        this.cb.onPlayPageTurn();
        this.cb.onOpenGraph(nid);
      });
    });
  }

  public openMiracleModal(
    sim: WorldSimulation,
    target: MiracleTarget,
    choices: DivineMiracleChoice[]
  ): void {
    const aliveNations = sim.nations.filter((n) => n.alive);
    const peopleSorted = [...sim.people].sort((a, b) => Number(b.alive) - Number(a.alive) || b.fame - a.fame);

    const nationOpts = aliveNations
      .map((n) => `<option value="nation:${n.id}">【${n.isEarlySettlement ? '黎明' : '国家'}】${esc(n.name)}（${esc(n.eraStatus)}）</option>`)
      .join('');
    const personOpts = peopleSorted
      .slice(0, 40)
      .map(
        (p) =>
          `<option value="person:${p.id}">【${esc(getGreatPersonClassLabel(p.role))}】${esc(p.name)}（${esc(p.nationName)}${p.alive ? '' : '・故'}）</option>`
      )
      .join('');

    this.miracleTargetSelect.innerHTML =
      `<optgroup label="現存する国家">${nationOpts}</optgroup>` +
      (personOpts ? `<optgroup label="英雄・奇才・天才">${personOpts}</optgroup>` : '');
    this.miracleTargetSelect.value = `${target.type}:${target.id}`;

    const targetName = choices[0]?.targetName ?? '';
    const kindLabel = target.type === 'nation' ? '国家' : '人物';
    this.miracleSubtitle.textContent = `❚❚ 進行を一時停止中 — ${kindLabel}「${targetName}」への奇跡を4択から選択`;

    this.miracleGrid.innerHTML = choices
      .map(
        (c, idx) => `
          <button class="miracle-choice-card" data-miracle-idx="${idx}" style="border-top-color:${c.accentColor}">
            <div class="miracle-card-head">
              <span class="miracle-card-tag" style="background:${c.accentColor}">${esc(c.icon)} ${esc(c.tag)}</span>
              <span style="font-size:11px; color:var(--ink-light); font-weight:700;">選択肢 ${idx + 1}</span>
            </div>
            <div class="miracle-card-title">${esc(c.title)}</div>
            <div class="miracle-card-desc">${esc(c.description)}</div>
            <div class="miracle-card-effect">効果：${esc(c.effectSummary)}</div>
          </button>
        `
      )
      .join('');

    this.miracleGrid.querySelectorAll<HTMLButtonElement>('[data-miracle-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.miracleIdx ?? '0');
        this.cb.onSelectMiracle(idx);
      });
    });

    this.miracleModal.classList.add('open');
  }

  public closeMiracleModal(): void {
    this.miracleModal.classList.remove('open');
  }

  public isMiracleModalOpen(): boolean {
    return this.miracleModal.classList.contains('open');
  }

  /** Opens the Antique Open-Book Modal for a Great Person */
  public openBook(sim: WorldSimulation, personId: string): void {
    const p = sim.people.find((x) => x.id === personId);
    if (!p) return;
    this.currentBookPerson = p;

    const style = p.bookStyle ?? 'classic';
    const styleLabel = HERO_BOOK_STYLE_LABELS[style];
    const styleOrnament = HERO_BOOK_STYLE_ORNAMENTS[style];
    const personClass = getGreatPersonClassLabel(p.role);
    const roleLabel = p.role === personClass ? personClass : `${personClass}／${p.role}`;

    this.bookSpread.className = `book-spread book-style-${style}`;

    const midSplit = Math.max(1, Math.ceil(p.bookChapters.length / 2));
    const leftChapters = p.bookChapters.slice(0, midSplit);
    const rightChapters = p.bookChapters.slice(midSplit);

    const renderChapter = (ch: NotablePerson['bookChapters'][number]) => `
      <div class="book-chapter">
        <div class="book-chapter-head">${esc(ch.chapterTitle)}（紀元${ch.year}年）</div>
        <div class="book-chapter-prose">${esc(ch.prose)}</div>
        <div class="book-rival-note"><b>【敵対・異聞の注釈】</b> ${esc(ch.rivalFootnote)}</div>
      </div>
    `;

    this.bookSpread.innerHTML = `
      <div class="book-page left">
        <div class="book-ornament">${esc(styleOrnament)}</div>
        <h3 class="book-title">${esc(p.bookTitle)}</h3>
        <div style="text-align:center; font-size:12px; font-family:var(--font-sans); color:var(--ink-mid);">
          ${esc(p.nationName)} ・ ${esc(roleLabel)} ・ 紀元${p.birthYear}年〜${p.deathYear ? `${p.deathYear}年` : '現在'}
        </div>
        <div style="text-align:center;">
          <span class="book-style-badge">文体：${esc(styleLabel)}</span>
        </div>
        <div class="book-epigraph">${esc(p.mottoQuote)}</div>
        ${leftChapters.map(renderChapter).join('')}
      </div>
      <div class="book-page right">
        <div class="book-ornament">LEGEND &amp; RIVALRY</div>
        ${
          rightChapters.length > 0
            ? rightChapters.map(renderChapter).join('')
            : `
          <div class="book-chapter">
            <div class="book-chapter-head">編纂中の余白</div>
            <div class="book-chapter-prose">
              ${esc(p.name)}の物語はまだ続いている。今後の戦乱や発見、そして好敵手との駆け引きによって、新たな章がこの羊皮紙に書き加えられるであろう。
            </div>
          </div>
        `
        }
      </div>
    `;

    this.bookMetaFooter.textContent = `所蔵書物：${p.bookTitle}（${styleLabel}・名声 ${p.fame}）`;
    this.bookModal.classList.add('open');
  }

  public closeBook(): void {
    this.bookModal.classList.remove('open');
    this.currentBookPerson = null;
  }

  /** Opens the Searchable Chronicle Archive (also used for the 5000-Year Ending!) */
  public openArchive(sim: WorldSimulation, isEnding: boolean): void {
    this.archiveTitle.textContent = isEnding
      ? '五千年の世界史 — エンディング振り返り'
      : '世界史クロニクル・アーカイブ';

    this.btnArchiveNewWorld.style.display = isEnding ? 'inline-block' : 'none';
    this.btnArchiveReturnTitle.style.display = isEnding ? 'inline-block' : 'none';

    if (isEnding) {
      this.endingBanner.classList.add('visible');
      const longestNation = [...sim.nations].sort(
        (a, b) => (b.fallenYear ?? MAX_YEAR) - b.foundedYear - ((a.fallenYear ?? MAX_YEAR) - a.foundedYear)
      )[0];
      const topHero = [...sim.people].sort((a, b) => b.fame - a.fame)[0];
      const warCount = sim.events.filter((e) => e.category === 'war').length;
      const aliveEnd = sim.nations.filter((n) => n.alive);

      this.endingEpilogue.textContent = `紀元0年から5000年まで、全${sim.nations.length}の文明が興亡し、${sim.people.length}名の英雄・奇才・天才たちが歴史を動かしました。現在も${aliveEnd.length}の国々が新たな未来へと歩みを続けています。`;
      this.endingSummaryGrid.innerHTML = `
        <div class="ending-stat-box">
          <div class="ending-stat-label">最長命の文明</div>
          <div class="ending-stat-val">${longestNation ? `${esc(longestNation.name)}（${(longestNation.fallenYear ?? MAX_YEAR) - longestNation.foundedYear}年）` : '—'}</div>
        </div>
        <div class="ending-stat-box">
          <div class="ending-stat-label">最も名高き偉人</div>
          <div class="ending-stat-val">${topHero ? `${esc(topHero.name)}（${esc(topHero.title)}）` : '—'}</div>
        </div>
        <div class="ending-stat-box">
          <div class="ending-stat-label">世界的脅威の克服</div>
          <div class="ending-stat-val">${sim.crisesResolvedCount}件</div>
        </div>
        <div class="ending-stat-box">
          <div class="ending-stat-label">天変地異・地形激変</div>
          <div class="ending-stat-val">${sim.cataclysmsCount}件</div>
        </div>
        <div class="ending-stat-box">
          <div class="ending-stat-label">記録された戦争・大逆転</div>
          <div class="ending-stat-val">${warCount}件</div>
        </div>
        <div class="ending-stat-box">
          <div class="ending-stat-label">編纂された歴史記録</div>
          <div class="ending-stat-val">${sim.events.length}件</div>
        </div>
      `;
    } else {
      this.endingBanner.classList.remove('visible');
    }

    // Populate Nation and Person filter dropdowns
    const curNatVal = this.filterNation.value;
    this.filterNation.innerHTML =
      `<option value="">すべての国家（${sim.nations.length}）</option>` +
      sim.nations
        .map((n) => `<option value="${n.id}">${esc(n.name)}${n.alive ? '' : '（滅亡）'}</option>`)
        .join('');
    this.filterNation.value = curNatVal;

    const curPerVal = this.filterPerson.value;
    this.filterPerson.innerHTML =
      `<option value="">すべての人物（${sim.people.length}）</option>` +
      sim.people
        .map((p) => {
          const cls = getGreatPersonClassLabel(p.role);
          const roleText = p.role === cls ? cls : `${cls}・${p.role}`;
          return `<option value="${p.id}">${esc(p.name)}（${esc(roleText)}）</option>`;
        })
        .join('');
    this.filterPerson.value = curPerVal;

    // Bind live filtering & highlight/bookmark tabs
    const rerender = () => this.renderArchiveList(sim);
    this.filterSearch.oninput = rerender;
    this.filterNation.onchange = rerender;
    this.filterPerson.onchange = rerender;
    this.btnArchiveTabAll.onclick = () => {
      this.cb.onPlayClick();
      this.archiveHighlightOnly = false;
      this.btnArchiveTabAll.classList.add('active');
      this.btnArchiveTabHighlights.classList.remove('active');
      rerender();
    };
    this.btnArchiveTabHighlights.onclick = () => {
      this.cb.onPlayClick();
      this.archiveHighlightOnly = true;
      this.btnArchiveTabAll.classList.remove('active');
      this.btnArchiveTabHighlights.classList.add('active');
      rerender();
    };
    this.btnArchiveTabAll.classList.toggle('active', !this.archiveHighlightOnly);
    this.btnArchiveTabHighlights.classList.toggle('active', this.archiveHighlightOnly);

    this.filterCats.onclick = (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('.cat-pill');
      if (!btn) return;
      this.selectedCategory = (btn.dataset.cat as EventCategory | 'all') ?? 'all';
      this.filterCats.querySelectorAll('.cat-pill').forEach((p) => p.classList.toggle('active', p === btn));
      rerender();
    };

    this.renderArchiveList(sim);
    this.archiveModal.classList.add('open');
  }

  public closeArchive(): void {
    this.archiveModal.classList.remove('open');
  }

  public isArchiveOpen(): boolean {
    return this.archiveModal.classList.contains('open');
  }

  public isArchiveHighlightOnly(): boolean {
    return this.archiveHighlightOnly;
  }

  private renderArchiveList(sim: WorldSimulation): void {
    const q = this.filterSearch.value.trim().toLowerCase();
    const natId = this.filterNation.value;
    const perId = this.filterPerson.value;
    const cat = this.selectedCategory;
    const totalHighlights = sim.events.filter((e) => e.highlighted).length;
    this.btnArchiveTabHighlights.textContent = `★ ハイライト／ブックマークのみ (${totalHighlights})`;

    const filtered = sim.events.filter((ev) => {
      if (this.archiveHighlightOnly && !ev.highlighted) return false;
      if (cat !== 'all' && ev.category !== cat) return false;
      if (natId && !ev.nationIds.includes(natId)) return false;
      if (perId && ev.personId !== perId) return false;
      if (q) {
        const tagStr = ev.tags ? ev.tags.join(' ') : '';
        const reasonStr = ev.highlightReason ?? '';
        const hay = `${ev.title} ${ev.description} ${ev.nationNames.join(' ')} ${ev.personName ?? ''} ${tagStr} ${reasonStr}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const scopeLabel = this.archiveHighlightOnly ? `ハイライト ${totalHighlights}件中` : `全${sim.events.length}件中`;
    this.archiveResultCount.textContent = `${filtered.length}件の記録（${scopeLabel}）`;

    if (filtered.length === 0) {
      this.archiveList.innerHTML = `<div style="text-align:center; padding:32px; color:var(--ink-light); font-family:var(--font-sans);">条件に一致する歴史記録はまだありません。</div>`;
      return;
    }

    this.archiveList.innerHTML = filtered
      .slice(0, 180)
      .map((ev) => {
        const col = EVENT_CATEGORY_COLORS[ev.category];
        const catLabel = EVENT_CATEGORY_LABELS[ev.category];
        const isHl = Boolean(ev.highlighted);
        const hlBadge = isHl
          ? `<span class="highlight-badge">★ ${esc(ev.highlightReason || 'ハイライト')}</span>`
          : '';
        const nationChips = ev.nationIds
          .map((nid, idx) => {
            const nName = ev.nationNames[idx] ?? sim.nations.find((x) => x.id === nid)?.name;
            if (!nName) return '';
            const nObj = sim.nations.find((x) => x.id === nid);
            const dot = nObj ? `<span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${nObj.color};"></span>` : '';
            return `<button class="archive-nation-link" data-arch-nation="${nid}" title="クリックでこの国家へフォーカス">${dot}${esc(nName)}</button>`;
          })
          .join('');
        const dualHtml = ev.dualNote
          ? `
            <div class="archive-dual-strip">
              <div class="archive-dual-cell"><b>${esc(ev.dualNote.leftLabel)}：</b>${esc(ev.dualNote.leftText)}</div>
              <div class="archive-dual-cell right"><b>${esc(ev.dualNote.rightLabel)}：</b>${esc(ev.dualNote.rightText)}</div>
            </div>
          `
          : '';
        return `
          <div class="archive-entry${isHl ? ' is-highlighted' : ''}" style="border-left-color:${col}">
            <div class="archive-entry-body">
              <div class="archive-entry-meta">
                <b>紀元 ${ev.year}年</b>
                <span class="cat-badge" style="background:${col}">${catLabel}</span>
                ${hlBadge}
                ${nationChips}
              </div>
              <div class="archive-entry-title">${esc(ev.title)}</div>
              <div class="archive-entry-desc">${esc(ev.description)}</div>
              ${dualHtml}
            </div>
            <div style="display:flex; flex-direction:column; gap:5px; flex-shrink:0;">
              <button class="atlas-btn" data-arch-jump="${ev.id}">🗺 地点へ移動</button>
              <button class="atlas-btn bookmark-toggle-btn${isHl ? ' bookmarked' : ''}" data-arch-bookmark="${ev.id}" title="${isHl ? 'ブックマークを解除' : 'ハイライトにブックマーク'}">${isHl ? '★ 済' : '☆ 記録'}</button>
              ${ev.personId ? `<button class="atlas-btn" data-arch-book="${ev.personId}">📖 伝記</button>` : ''}
            </div>
          </div>
        `;
      })
      .join('');

    this.archiveList.querySelectorAll<HTMLElement>('[data-arch-nation]').forEach((el) => {
      el.addEventListener('click', () => {
        const nid = el.dataset.archNation!;
        this.cb.onPlayClick();
        this.cb.onCloseArchive();
        this.cb.onFocus({ type: 'nation', id: nid }, true);
      });
    });

    this.archiveList.querySelectorAll<HTMLElement>('[data-arch-jump]').forEach((el) => {
      el.addEventListener('click', () => {
        const ev = sim.events.find((x) => x.id === el.dataset.archJump);
        if (!ev) return;
        this.cb.onPlayClick();
        this.cb.onCloseArchive();
        this.cb.onJumpToCoords(ev.x, ev.y, 1.3);
        if (ev.personId) this.cb.onFocus({ type: 'person', id: ev.personId }, false);
        else if (ev.nationIds[0]) this.cb.onFocus({ type: 'nation', id: ev.nationIds[0] }, false);
      });
    });

    this.archiveList.querySelectorAll<HTMLElement>('[data-arch-bookmark]').forEach((el) => {
      el.addEventListener('click', () => {
        const ev = sim.events.find((x) => x.id === el.dataset.archBookmark);
        if (!ev) return;
        this.cb.onPlayClick();
        ev.highlighted = !ev.highlighted;
        if (ev.highlighted && !ev.highlightReason) {
          ev.highlightReason = '手動ブックマーク';
        }
        this.renderArchiveList(sim);
      });
    });

    this.archiveList.querySelectorAll<HTMLElement>('[data-arch-book]').forEach((el) => {
      el.addEventListener('click', () => {
        this.cb.onPlayPageTurn();
        this.cb.onOpenBook(el.dataset.archBook!);
      });
    });
  }

  /** Opens the Rise and Fall (栄枯盛衰) Nation History Graph Modal */
  public openGraph(sim: WorldSimulation, highlightNationId: string | null = null): void {
    this.graphCurrentSim = sim;
    this.lastWidgetSim = sim;
    this.graphHighlightNationId = highlightNationId;
    this.selectTopGraphNations(sim, highlightNationId);

    const hlNation = highlightNationId ? sim.nations.find((n) => n.id === highlightNationId) : null;
    this.graphTitle.textContent = hlNation
      ? `栄枯盛衰グラフ — ${hlNation.name}と諸国の推移`
      : '栄枯盛衰グラフ — 国家の興亡と推移';

    this.syncGraphMetricUI();
    this.graphTooltip.style.display = 'none';
    this.graphModal.classList.add('open');
    // Render on next animation frame so canvas bounding box is laid out
    requestAnimationFrame(() => {
      if (this.graphCurrentSim && this.isGraphOpen()) {
        this.renderGraphChart(this.graphCurrentSim);
      }
    });
  }

  public closeGraph(): void {
    this.graphModal.classList.remove('open');
    this.graphTooltip.style.display = 'none';
    this.graphCurrentSim = null;
  }

  public isGraphOpen(): boolean {
    return this.graphModal.classList.contains('open');
  }

  public setGraphWidgetVisible(visible: boolean, sim?: WorldSimulation): void {
    this.graphWidgetVisible = visible;
    this.graphWidget.classList.toggle('visible', visible);
    document.body.classList.toggle('graph-widget-open', visible);
    this.btnGraphWidgetToggle.classList.toggle('active', visible);
    this.btnGraphWidgetToggle.setAttribute('aria-pressed', visible ? 'true' : 'false');
    if (sim) {
      this.lastWidgetSim = sim;
    }
    this.syncGraphMetricUI();
    requestAnimationFrame(() => {
      this.updateWideHudLayout();
      if (visible && this.lastWidgetSim) {
        this.renderGraphWidget(this.lastWidgetSim, true);
      }
    });
  }

  public isGraphWidgetVisible(): boolean {
    return this.graphWidgetVisible;
  }

  public setCompactFocusCardVisible(visible: boolean): void {
    this.compactFocusCardVisible = visible;
    document.body.classList.toggle('compact-focus-card-on', visible);
    this.btnCompactFocusCardToggle.classList.toggle('active', visible);
    this.btnCompactFocusCardToggle.setAttribute('aria-pressed', visible ? 'true' : 'false');
    requestAnimationFrame(() => {
      this.updateWideHudLayout();
      if (this.graphWidgetVisible && this.lastWidgetSim) {
        this.renderGraphWidget(this.lastWidgetSim, true);
      }
    });
  }

  public isCompactFocusCardVisible(): boolean {
    return this.compactFocusCardVisible;
  }

  public setGraphAutoRotate(enabled: boolean): void {
    this.graphAutoRotate = enabled;
    this.graphRotateElapsed = 0;
    this.btnGraphAutoRotate.classList.toggle('active', enabled);
    this.btnGraphAutoRotate.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    this.btnGraphAutoRotate.textContent = enabled ? '🔄 自動切替: ON' : '🔄 自動切替: OFF';

    this.btnGraphWidgetRotate.classList.toggle('active', enabled);
    this.btnGraphWidgetRotate.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    this.btnGraphWidgetRotate.textContent = enabled ? '🔄 自動' : '🔄 手動';
    // 自動切替ON時は前/次ボタンを隠し、現在の指標バッジを前面・強調表示する
    this.graphWidget.classList.toggle('auto-rotate-on', enabled);
  }

  public setGraphRotateInterval(seconds: number): void {
    const clean = Math.max(5, Math.min(60, Math.round(seconds / 5) * 5));
    this.graphRotateIntervalSec = clean;
    this.graphRotateElapsed = 0;
    if (this.graphWidgetIntervalSelect) {
      this.graphWidgetIntervalSelect.value = String(clean);
    }
    if (this.graphModalIntervalSelect) {
      this.graphModalIntervalSelect.value = String(clean);
    }
  }

  public getGraphRotateInterval(): number {
    return this.graphRotateIntervalSec;
  }

  public isGraphAutoRotate(): boolean {
    return this.graphAutoRotate;
  }

  public getGraphMetric(): GraphMetric {
    return this.graphMetric;
  }

  private syncGraphMetricUI(): void {
    const label = this.getGraphMetricLabel(this.graphMetric);
    const color = this.getGraphMetricColor(this.graphMetric);
    this.graphMetricTabs.querySelectorAll<HTMLButtonElement>('button[data-metric]').forEach((b) => {
      b.classList.toggle('active', b.dataset.metric === this.graphMetric);
    });
    this.btnGraphWidgetMetric.textContent = label;
    this.btnGraphWidgetMetric.style.setProperty('--metric-color', color);
  }

  public setGraphMetric(metric: GraphMetric, sim?: WorldSimulation | null, resetTimer = true): void {
    this.graphMetric = metric;
    if (resetTimer) {
      this.graphRotateElapsed = 0;
    }
    this.syncGraphMetricUI();
    const targetSim = sim ?? this.graphCurrentSim ?? this.lastWidgetSim;
    if (targetSim) {
      this.lastWidgetSim = targetSim;
      if (this.isGraphOpen()) {
        this.renderGraphChart(targetSim);
      }
      if (this.graphWidgetVisible) {
        this.renderGraphWidget(targetSim, true);
      }
    }
    this.cb.onGraphMetricChanged?.(metric);
  }

  public stepGraphMetric(delta: 1 | -1, sim?: WorldSimulation | null): void {
    const idx = GRAPH_METRICS_ORDER.indexOf(this.graphMetric);
    const nextIdx = (idx + delta + GRAPH_METRICS_ORDER.length) % GRAPH_METRICS_ORDER.length;
    this.setGraphMetric(GRAPH_METRICS_ORDER[nextIdx], sim, true);
  }

  public tickGraphAutoRotate(dt: number, sim: WorldSimulation): void {
    if (!this.graphAutoRotate) return;
    const active = this.graphWidgetVisible || this.isGraphOpen();
    if (!active) return;

    this.graphRotateElapsed += dt;
    if (this.graphRotateElapsed >= this.graphRotateIntervalSec) {
      this.graphRotateElapsed = 0;
      this.stepGraphMetric(1, sim);
    }
  }

  public renderGraphWidget(sim: WorldSimulation, force = false): void {
    if (!this.graphWidgetVisible) return;
    const canvas = this.graphWidgetCanvas;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;

    const cssW = Math.floor(rect.width);
    const cssH = Math.floor(rect.height);
    const curYear = Math.floor(sim.year);
    if (
      !force &&
      Math.abs(curYear - this.lastWidgetRenderYear) < 2 &&
      this.lastWidgetRenderMetric === this.graphMetric &&
      this.lastWidgetRenderCompact === this.compactMode &&
      this.lastWidgetRenderNight === this.nightMode &&
      this.lastWidgetRenderFontSize === this.fontSize &&
      Math.abs(cssW - this.lastWidgetRenderWidth) <= 2 &&
      Math.abs(cssH - this.lastWidgetRenderHeight) <= 2
    ) {
      return;
    }

    this.lastWidgetRenderYear = curYear;
    this.lastWidgetRenderMetric = this.graphMetric;
    this.lastWidgetRenderCompact = this.compactMode;
    this.lastWidgetRenderNight = this.nightMode;
    this.lastWidgetRenderFontSize = this.fontSize;
    this.lastWidgetRenderWidth = cssW;
    this.lastWidgetRenderHeight = cssH;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(cssW * dpr);
    canvas.height = Math.floor(cssH * dpr);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cssW, cssH);

    const isMini = cssW < 280 || cssH < 96;
    const fontScale = Math.min(1.65, this.getFontScale());
    const padL = Math.round((isMini ? 30 : 40) * fontScale);
    const padR = 8;
    const padT = Math.max(10, Math.round(9 * fontScale));
    const padB = Math.round((isMini ? 14 : 18) * fontScale);
    const plotW = Math.max(24, cssW - padL - padR);
    const plotH = Math.max(20, cssH - padT - padB);

    const metric = this.graphMetric;
    const maxYear = Math.max(20, Math.ceil(sim.year));

    // Pick top nations by peak value of the currently displayed metric (or power fallback)
    const maxNations = isMini ? 4 : 6;
    const scored = sim.nations.map((n) => {
      const series = this.getNationSeries(sim, n.id);
      const peakMetric = series.reduce((m, pt) => Math.max(m, pt[metric] ?? 0), 0);
      const latestVal = series.length > 0 ? (series[series.length - 1][metric] ?? 0) : 0;
      return { nation: n, series, peakMetric, latestVal };
    });
    scored.sort((a, b) => Number(b.nation.alive) - Number(a.nation.alive) || b.peakMetric - a.peakMetric);
    const topItems = scored.slice(0, maxNations);

    let maxVal = 10;
    for (const item of topItems) {
      for (const pt of item.series) {
        const v = pt[metric] ?? 0;
        if (v > maxVal) maxVal = v;
      }
    }
    const mag = Math.pow(10, Math.max(0, Math.floor(Math.log10(maxVal))));
    const yMax = Math.max(10, Math.ceil((maxVal * 1.12) / (mag * 0.5)) * (mag * 0.5));

    const xOf = (yr: number) => padL + (Math.max(0, Math.min(maxYear, yr)) / maxYear) * plotW;
    const yOf = (val: number) => padT + plotH - (Math.max(0, Math.min(yMax, val)) / yMax) * plotH;

    const axisStroke = this.nightMode ? 'rgba(182, 152, 108, 0.36)' : 'rgba(74, 52, 30, 0.36)';
    const gridStroke = this.nightMode ? 'rgba(182, 152, 108, 0.13)' : 'rgba(74, 52, 30, 0.12)';
    const tickFill = this.nightMode ? '#b59d78' : '#5c4328';
    const dotStroke = this.nightMode ? '#1e1a16' : '#fffaf0';

    const yTicks = isMini ? 2 : 3;
    const axisFontPx = Math.round((isMini ? 8.5 : 9.5) * fontScale);
    ctx.font = `600 ${axisFontPx}px "Hiragino Kaku Gothic ProN", sans-serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= yTicks; i++) {
      const val = (yMax * i) / yTicks;
      const y = yOf(val);
      ctx.strokeStyle = i === 0 ? axisStroke : gridStroke;
      ctx.lineWidth = i === 0 ? 1.1 : 0.8;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + plotW, y);
      ctx.stroke();

      if (i === 0 || i === yTicks || !isMini) {
        ctx.fillStyle = tickFill;
        const shortVal =
          metric === 'population' && val >= 10000
            ? `${(val / 10000).toFixed(0)}万`
            : Math.round(val).toLocaleString();
        ctx.fillText(shortVal, padL - 4, y);
      }
    }

    // Minimal X-axis year labels (start, mid, now)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const xTicks = isMini ? 2 : 3;
    for (let i = 0; i <= xTicks; i++) {
      const yr = Math.round((maxYear * i) / xTicks);
      const x = xOf(yr);
      ctx.strokeStyle = i === 0 ? axisStroke : gridStroke;
      ctx.lineWidth = i === 0 ? 1.1 : 0.8;
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, padT + plotH);
      ctx.stroke();
      ctx.fillStyle = tickFill;
      ctx.textAlign = i === 0 ? 'left' : i === xTicks ? 'right' : 'center';
      ctx.fillText(`${yr}年`, x, padT + plotH + 3);
    }

    if (topItems.length === 0) {
      ctx.fillStyle = tickFill;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('文明の誕生を待機中…', padL + plotW * 0.5, padT + plotH * 0.5);
    } else {
      for (const item of topItems) {
        const { nation: n, series } = item;
        if (series.length === 0) continue;

        // Stroke polyline strictly clipped to the plot area (starts at Year 0 = padL)
        ctx.save();
        ctx.beginPath();
        ctx.rect(padL, padT - 1, plotW + 1, plotH + 2);
        ctx.clip();
        ctx.strokeStyle = n.color;
        ctx.lineWidth = isMini ? 1.7 : 2.1;
        ctx.globalAlpha = this.nightMode ? 0.88 : 0.94;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        if (!n.alive) {
          ctx.setLineDash([4, 2]);
        }
        ctx.beginPath();
        series.forEach((pt, idx) => {
          const px = xOf(pt.year);
          const py = yOf(pt[metric] ?? 0);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.restore();

        const last = series[series.length - 1];
        const lx = xOf(last.year);
        const ly = yOf(last[metric] ?? 0);
        if (n.alive) {
          ctx.save();
          ctx.globalAlpha = this.nightMode ? 0.88 : 0.94;
          ctx.fillStyle = n.color;
          ctx.beginPath();
          ctx.arc(lx, ly, isMini ? 2.3 : 2.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = dotStroke;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    ctx.restore();

    // Update mini legend
    if (topItems.length === 0) {
      this.graphWidgetLegend.innerHTML = `<span style="color:var(--ink-light);">国家データ収集中</span>`;
    } else {
      this.graphWidgetLegend.innerHTML = topItems
        .map(
          ({ nation: n, latestVal }) => `
            <span class="graph-widget-legend-item" title="${esc(n.name)}: ${this.formatGraphValue(metric, latestVal)}">
              <span class="graph-widget-legend-dot" style="background:${n.color}"></span>
              <span>${esc(n.name)}</span>
            </span>
          `
        )
        .join('');
    }
  }

  private selectTopGraphNations(sim: WorldSimulation, highlightNationId: string | null): void {
    const scored = [...sim.nations].map((n) => {
      const peakPower = n.history.reduce((m, pt) => Math.max(m, pt.power), sim.computeNationPower(n));
      return { id: n.id, peakPower };
    });
    scored.sort((a, b) => b.peakPower - a.peakPower);
    const chosen = new Set(scored.slice(0, 6).map((x) => x.id));
    if (highlightNationId) chosen.add(highlightNationId);
    this.graphVisibleNationIds = chosen;
  }

  private getNationSeries(sim: WorldSimulation, nationId: string): NationHistoryPoint[] {
    const n = sim.nations.find((x) => x.id === nationId);
    if (!n) return [];
    const rawPts: NationHistoryPoint[] = [...n.history];
    const curYear = Math.floor(sim.year);
    if (n.alive && (rawPts.length === 0 || rawPts[rawPts.length - 1].year < curYear)) {
      rawPts.push({
        year: curYear,
        power: sim.computeNationPower(n),
        population: n.population,
        techLevel: Math.round(n.techLevel),
        magicLevel: Math.round(n.magicLevel),
        cultureLevel: Math.round(n.cultureLevel),
        militaryPower: Math.round(n.militaryPower),
        economyLevel: Math.round(n.economyLevel),
        politicsLevel: Math.round(n.politicsLevel),
      });
    }

    // Clamp pre-Year-0 founding snapshots to Year 0 so graph lines always begin at the Year 0 axis
    const pts: NationHistoryPoint[] = [];
    let lastPreZero: NationHistoryPoint | null = null;
    for (const pt of rawPts) {
      if (pt.year < 0) {
        lastPreZero = pt;
      } else {
        if (lastPreZero && pts.length === 0 && pt.year > 0) {
          pts.push({ ...lastPreZero, year: 0 });
        }
        pts.push(pt);
      }
    }
    if (pts.length === 0 && lastPreZero) {
      pts.push({ ...lastPreZero, year: 0 });
    }
    return pts;
  }

  private formatGraphValue(metric: GraphMetric, val: number): string {
    if (metric === 'population') return fmtPop(Math.round(val));
    return `${Math.round(val).toLocaleString()}`;
  }

  private getGraphMetricLabel(metric: GraphMetric): string {
    switch (metric) {
      case 'power':
        return '国力';
      case 'population':
        return '人口';
      case 'techLevel':
        return '科学';
      case 'magicLevel':
        return '魔導';
      case 'cultureLevel':
        return '文化';
      case 'militaryPower':
        return '軍事';
      case 'economyLevel':
        return '経済';
      case 'politicsLevel':
        return '政治';
    }
  }

  private getGraphMetricColor(metric: GraphMetric): string {
    switch (metric) {
      case 'power':
        return '#8b5a2b';
      case 'population':
        return '#5c7a3b';
      case 'techLevel':
        return '#2c688a';
      case 'magicLevel':
        return '#7d4b8a';
      case 'cultureLevel':
        return '#b5862e';
      case 'militaryPower':
        return '#a63429';
      case 'economyLevel':
        return '#2b6e58';
      case 'politicsLevel':
        return '#4a6b82';
    }
  }

  private renderGraphChart(sim: WorldSimulation): void {
    const canvas = this.graphCanvas;
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(260, Math.floor(rect.width));
    const cssH = Math.max(160, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(cssW * dpr);
    canvas.height = Math.floor(cssH * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cssW, cssH);

    const compact = cssW < 460;
    const fontScale = Math.min(1.85, this.getFontScale());
    const padL = Math.round((compact ? 52 : 68) * fontScale);
    const padR = compact ? 14 : 24;
    const padT = Math.round(24 * fontScale);
    const padB = Math.round(30 * fontScale);
    const plotW = Math.max(40, cssW - padL - padR);
    const plotH = Math.max(40, cssH - padT - padB);

    const maxYear = Math.max(20, Math.ceil(sim.year));
    const metric = this.graphMetric;
    const metricLabel = this.getGraphMetricLabel(metric);
    const metricColor = this.getGraphMetricColor(metric);

    const visibleNations = sim.nations.filter((n) => this.graphVisibleNationIds.has(n.id));
    let maxVal = 10;
    for (const n of visibleNations) {
      const series = this.getNationSeries(sim, n.id);
      for (const pt of series) {
        const val = pt[metric] ?? 0;
        if (val > maxVal) maxVal = val;
      }
    }
    // Round up Y-axis ceiling cleanly
    const mag = Math.pow(10, Math.max(0, Math.floor(Math.log10(maxVal))));
    const yMax = Math.max(10, Math.ceil((maxVal * 1.12) / (mag * 0.5)) * (mag * 0.5));

    const xOf = (yr: number) => padL + (Math.max(0, Math.min(maxYear, yr)) / maxYear) * plotW;
    const yOf = (val: number) => padT + plotH - (Math.max(0, Math.min(yMax, val)) / yMax) * plotH;

    const axisStroke = this.nightMode ? 'rgba(182, 152, 108, 0.42)' : 'rgba(74, 52, 30, 0.45)';
    const gridStroke = this.nightMode ? 'rgba(182, 152, 108, 0.14)' : 'rgba(74, 52, 30, 0.14)';
    const tickFill = this.nightMode ? '#b59d78' : '#5c4328';
    const titleFill = this.nightMode ? '#d4bc94' : '#3d2815';
    const dotStroke = this.nightMode ? '#1e1a16' : '#fffaf0';

    // Horizontal grid lines & Y-axis labels
    const yTicks = cssH < 200 ? 4 : 5;
    const tickPx = Math.round((compact ? 10 : 11) * fontScale);
    ctx.font = `600 ${tickPx}px "Hiragino Kaku Gothic ProN", sans-serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= yTicks; i++) {
      const val = (yMax * i) / yTicks;
      const y = yOf(val);
      ctx.strokeStyle = i === 0 ? axisStroke : gridStroke;
      ctx.lineWidth = i === 0 ? 1.4 : 1;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + plotW, y);
      ctx.stroke();

      ctx.fillStyle = tickFill;
      ctx.fillText(this.formatGraphValue(metric, val), padL - 6, y);
    }

    // Vertical grid lines & X-axis year labels
    const xTicks = Math.min(6, Math.max(2, Math.floor(plotW / (compact ? 84 : 110))));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let i = 0; i <= xTicks; i++) {
      const yr = Math.round((maxYear * i) / xTicks);
      const x = xOf(yr);
      ctx.strokeStyle = i === 0 ? axisStroke : gridStroke;
      ctx.lineWidth = i === 0 ? 1.4 : 1;
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, padT + plotH);
      ctx.stroke();

      ctx.fillStyle = tickFill;
      ctx.fillText(`${yr}年`, x, padT + plotH + 7);
    }

    // Y-axis metric badge & title
    ctx.save();
    ctx.fillStyle = metricColor;
    ctx.beginPath();
    ctx.arc(padL + 8, Math.round(11 * fontScale), 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `700 ${Math.round(11.5 * fontScale)}px "Hiragino Kaku Gothic ProN", sans-serif`;
    ctx.fillStyle = titleFill;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`指標：${metricLabel}`, padL + 16, 4);
    ctx.restore();

    // Draw nation polylines (highlighted nation last so it sits on top)
    const ordered = [...visibleNations].sort((a, b) => {
      if (a.id === this.graphHighlightNationId) return 1;
      if (b.id === this.graphHighlightNationId) return -1;
      return 0;
    });

    for (const n of ordered) {
      const series = this.getNationSeries(sim, n.id);
      if (series.length === 0) continue;
      const isHl = n.id === this.graphHighlightNationId;
      const lineAlpha = isHl ? (this.nightMode ? 0.92 : 1) : this.graphHighlightNationId ? 0.52 : this.nightMode ? 0.82 : 0.9;

      // Stroke polyline strictly clipped to the plot area (starts at Year 0 = padL)
      ctx.save();
      ctx.beginPath();
      ctx.rect(padL, padT - 1, plotW + 1, plotH + 2);
      ctx.clip();
      ctx.strokeStyle = n.color;
      ctx.lineWidth = isHl ? 3.4 : this.graphHighlightNationId ? 1.8 : 2.3;
      ctx.globalAlpha = lineAlpha;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      if (!n.alive) {
        ctx.setLineDash([6, 3]);
      }

      ctx.beginPath();
      series.forEach((pt, idx) => {
        const px = xOf(pt.year);
        const py = yOf(pt[metric] ?? 0);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();

      // End marker (circle if alive, ✕ if fallen)
      const last = series[series.length - 1];
      const lx = xOf(last.year);
      const ly = yOf(last[metric] ?? 0);
      ctx.save();
      ctx.globalAlpha = lineAlpha;
      if (n.alive) {
        ctx.fillStyle = n.color;
        ctx.beginPath();
        ctx.arc(lx, ly, isHl ? 4.5 : 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = dotStroke;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      } else {
        ctx.strokeStyle = n.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(lx - 4, ly - 4);
        ctx.lineTo(lx + 4, ly + 4);
        ctx.moveTo(lx + 4, ly - 4);
        ctx.lineTo(lx - 4, ly + 4);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();

    // Update summary & interactive legend chips
    this.graphSummaryText.textContent = `表示中：${visibleNations.length} / ${sim.nations.length}か国（指標：${metricLabel}・現在 紀元${Math.floor(sim.year)}年）`;
    this.graphLegend.innerHTML = sim.nations
      .map((n) => {
        const on = this.graphVisibleNationIds.has(n.id);
        const hl = n.id === this.graphHighlightNationId;
        const series = this.getNationSeries(sim, n.id);
        const peak = series.reduce((m, pt) => Math.max(m, pt[metric] ?? 0), 0);
        const statusSuffix = n.alive ? '' : `（${n.fallenYear}年滅亡）`;
        return `
          <button class="graph-legend-chip${on ? '' : ' off'}${hl ? ' highlighted' : ''}" data-graph-nation="${n.id}" title="クリックで表示切替">
            <span class="graph-swatch" style="background:${n.color}"></span>
            <span>${esc(n.name)}${statusSuffix}</span>
            <span style="color:var(--ink-light); font-size:10.5px;">最大 ${this.formatGraphValue(metric, peak)}</span>
          </button>
        `;
      })
      .join('');

    this.graphLegend.querySelectorAll<HTMLButtonElement>('[data-graph-nation]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nid = btn.dataset.graphNation!;
        this.cb.onPlayClick();
        if (this.graphVisibleNationIds.has(nid)) {
          this.graphVisibleNationIds.delete(nid);
        } else {
          this.graphVisibleNationIds.add(nid);
        }
        this.renderGraphChart(sim);
      });
    });
  }

  private handleGraphHover(sim: WorldSimulation, e: MouseEvent): void {
    const rect = this.graphCanvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const compact = rect.width < 460;
    const fontScale = Math.min(1.85, this.getFontScale());
    const padL = Math.round((compact ? 52 : 68) * fontScale);
    const padR = compact ? 14 : 24;
    const plotW = Math.max(40, rect.width - padL - padR);
    if (mx < padL || mx > padL + plotW) {
      this.graphTooltip.style.display = 'none';
      return;
    }

    const maxYear = Math.max(20, Math.ceil(sim.year));
    const hoverYear = Math.round(((mx - padL) / plotW) * maxYear);
    const metric = this.graphMetric;
    const rows: Array<{ name: string; color: string; val: number; alive: boolean }> = [];

    for (const n of sim.nations) {
      if (!this.graphVisibleNationIds.has(n.id)) continue;
      const series = this.getNationSeries(sim, n.id);
      if (series.length === 0) continue;
      if (hoverYear < series[0].year) continue;
      if (!n.alive && n.fallenYear !== null && hoverYear > n.fallenYear + 20) continue;

      // Nearest recorded point <= hoverYear
      let best = series[0];
      for (const pt of series) {
        if (Math.abs(pt.year - hoverYear) <= Math.abs(best.year - hoverYear)) {
          best = pt;
        }
      }
      rows.push({ name: n.name, color: n.color, val: best[metric] ?? 0, alive: n.alive });
    }

    if (rows.length === 0) {
      this.graphTooltip.style.display = 'none';
      return;
    }

    rows.sort((a, b) => b.val - a.val);
    const metricLabel = this.getGraphMetricLabel(metric);
    const metricColor = this.getGraphMetricColor(metric);
    this.graphTooltip.innerHTML =
      `<div style="font-weight:700; margin-bottom:4px; border-bottom:1px solid rgba(74,52,30,0.2); padding-bottom:2px; display:flex; align-items:center; gap:5px;"><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${metricColor};flex-shrink:0;"></span>紀元 ${hoverYear}年頃（${metricLabel}）</div>` +
      rows
        .slice(0, 7)
        .map(
          (r) =>
            `<div style="display:flex; justify-content:space-between; gap:10px; align-items:center;">
              <span><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${r.color};margin-right:5px;"></span>${esc(r.name)}</span>
              <b>${this.formatGraphValue(metric, r.val)}</b>
            </div>`
        )
        .join('');

    const left = mx + 16 + 220 > rect.width ? Math.max(8, mx - 230) : mx + 16;
    const top = Math.max(8, Math.min(rect.height - 140, my - 10));
    this.graphTooltip.style.left = `${left}px`;
    this.graphTooltip.style.top = `${top}px`;
    this.graphTooltip.style.display = 'block';
  }

  /** Opens the Hero Codex / Encyclopedia (英雄録) Modal */
  public openHeroCodex(sim: WorldSimulation): void {
    const aliveHeroes = sim.people.filter((p) => p.alive).length;
    this.heroCodexSubtitle.textContent = `紀元${Math.floor(sim.year)}年時点 — 収録 ${sim.people.length}名（活動中 ${aliveHeroes}名）`;

    // Populate Nation filter dropdown (only nations that have at least one hero, or all nations)
    const curNatVal = this.heroFilterNation.value;
    const heroNationIds = new Set(sim.people.map((p) => p.nationId));
    const nationsWithHeroes = sim.nations.filter((n) => heroNationIds.has(n.id));
    this.heroFilterNation.innerHTML =
      `<option value="">すべての国家（${nationsWithHeroes.length}）</option>` +
      nationsWithHeroes
        .map((n) => `<option value="${n.id}">${esc(n.name)}${n.alive ? '' : '（滅亡）'}</option>`)
        .join('');
    this.heroFilterNation.value = nationsWithHeroes.some((n) => n.id === curNatVal) ? curNatVal : '';

    // Populate Era filter dropdown from distinct eras recorded in sim.people
    const curEraVal = this.heroFilterEra.value;
    const eras: string[] = [];
    const eraSet = new Set<string>();
    for (const p of sim.people) {
      const era = p.eraName || getWorldEraName(p.birthYear, sim.eraPhaseBoundaries);
      if (!eraSet.has(era)) {
        eraSet.add(era);
        eras.push(era);
      }
    }
    this.heroFilterEra.innerHTML =
      `<option value="">すべての時代（${eras.length}）</option>` +
      eras.map((e) => `<option value="${esc(e)}">${esc(e)}</option>`).join('');
    this.heroFilterEra.value = eraSet.has(curEraVal) ? curEraVal : '';

    const rerender = () => this.renderHeroCodexList(sim);
    this.heroFilterSearch.oninput = rerender;
    this.heroFilterNation.onchange = rerender;
    this.heroFilterEra.onchange = rerender;
    this.heroFilterSort.onchange = rerender;
    this.heroFilterRoleCats.onclick = (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('.cat-pill');
      if (!btn) return;
      this.cb.onPlayClick();
      this.selectedHeroRoleCat = (btn.dataset.roleCat as HeroRoleCategory | 'all') ?? 'all';
      this.heroFilterRoleCats
        .querySelectorAll('.cat-pill')
        .forEach((p) => p.classList.toggle('active', p === btn));
      rerender();
    };

    this.renderHeroCodexList(sim);
    this.heroCodexModal.classList.add('open');
  }

  public closeHeroCodex(): void {
    this.heroCodexModal.classList.remove('open');
  }

  public isHeroCodexOpen(): boolean {
    return this.heroCodexModal.classList.contains('open');
  }

  private renderHeroCodexList(sim: WorldSimulation): void {
    const q = this.heroFilterSearch.value.trim().toLowerCase();
    const natId = this.heroFilterNation.value;
    const eraVal = this.heroFilterEra.value;
    const roleCat = this.selectedHeroRoleCat;
    const sortMode = this.heroFilterSort.value || 'year_desc';

    const filtered = sim.people.filter((p) => {
      if (natId && p.nationId !== natId) return false;
      const pEra = p.eraName || getWorldEraName(p.birthYear, sim.eraPhaseBoundaries);
      if (eraVal && pEra !== eraVal) return false;
      if (roleCat !== 'all' && getHeroRoleCategory(p.role) !== roleCat) return false;
      if (q) {
        const styleLabel = HERO_BOOK_STYLE_LABELS[p.bookStyle ?? 'classic'];
        const personClass = getGreatPersonClassLabel(p.role);
        const hay = `${p.name} ${p.title} ${personClass} ${p.role} ${p.nationName} ${pEra} ${p.turningPoint} ${p.episode} ${p.mottoQuote} ${p.biography} ${styleLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (sortMode === 'year_asc') return a.birthYear - b.birthYear || b.fame - a.fame;
      if (sortMode === 'fame_desc') return b.fame - a.fame || b.birthYear - a.birthYear;
      return b.birthYear - a.birthYear || b.fame - a.fame;
    });

    this.heroCodexCount.textContent = `表示中：${filtered.length}名（全${sim.people.length}名中）`;

    if (filtered.length === 0) {
      this.heroCodexList.innerHTML = `
        <div style="grid-column:1 / -1; text-align:center; padding:40px 16px; color:var(--ink-light); font-family:var(--font-sans);">
          条件に一致する偉人はまだ記録されていません。歴史が進むと新たな英雄・奇才・天才たちが刻まれます。
        </div>
      `;
      return;
    }

    this.heroCodexList.innerHTML = filtered
      .map((p) => {
        const pEra = p.eraName || getWorldEraName(p.birthYear, sim.eraPhaseBoundaries);
        const spanText = p.alive ? `紀元${p.birthYear}年〜現在（活動中）` : `紀元${p.birthYear}年〜${p.deathYear ?? p.birthYear}年`;
        const nation = sim.nations.find((n) => n.id === p.nationId);
        const nationSuffix = nation && !nation.alive ? '（滅亡）' : '';
        const episodeText = p.episode || p.bookChapters[0]?.prose || p.biography;
        const styleLabel = HERO_BOOK_STYLE_LABELS[p.bookStyle ?? 'classic'];
        const personClass = getGreatPersonClassLabel(p.role);
        const roleBadgeText = p.role === personClass ? personClass : `${personClass}・${p.role}`;

        return `
          <article class="hero-card" style="border-left-color:${p.color}">
            <div class="hero-card-head">
              <div class="hero-card-name-block">
                <div class="hero-card-name">
                  <span>★ ${esc(p.name)}</span>
                  <span class="hero-role-badge">${esc(roleBadgeText)}</span>
                </div>
                <div class="hero-card-epithet">異名「${esc(p.title)}」</div>
              </div>
              <div class="hero-card-badges">
                <span class="hero-style-badge">${esc(styleLabel)}</span>
                <span class="hero-fame-badge">名声 ${p.fame}</span>
              </div>
            </div>

            <div class="hero-meta-row">
              <button class="hero-nation-btn" data-codex-nation="${p.nationId}" title="クリックで所属国を地図で表示">
                <span class="hero-nation-dot" style="background:${p.color}"></span>
                <span>${esc(p.nationName)}${nationSuffix}</span>
              </button>
              <span>⏳ ${esc(spanText)}</span>
              <span>✦ ${esc(pEra)}</span>
            </div>

            <div class="hero-turning-point">転換点：${esc(p.turningPoint || '歴史の転換点')}</div>

            <div class="hero-episode">${esc(episodeText)}</div>

            <blockquote class="hero-quote-box">
              <span class="hero-quote-label">FAMOUS QUOTE — 名言</span>
              ${esc(p.mottoQuote)}
            </blockquote>

            <div class="hero-card-actions">
              <button class="atlas-btn" data-codex-jump="${p.id}">🗺 地図で追跡</button>
              <button class="atlas-btn" data-codex-book="${p.id}">📖 伝記を開く</button>
            </div>
          </article>
        `;
      })
      .join('');

    this.heroCodexList.querySelectorAll<HTMLElement>('[data-codex-nation]').forEach((el) => {
      el.addEventListener('click', () => {
        const nid = el.dataset.codexNation!;
        this.cb.onPlayClick();
        this.cb.onCloseHeroCodex();
        this.cb.onCloseArchive();
        this.cb.onFocus({ type: 'nation', id: nid }, true);
      });
    });

    this.heroCodexList.querySelectorAll<HTMLElement>('[data-codex-jump]').forEach((el) => {
      el.addEventListener('click', () => {
        const pid = el.dataset.codexJump!;
        const p = sim.people.find((x) => x.id === pid);
        if (!p) return;
        this.cb.onPlayClick();
        this.cb.onCloseHeroCodex();
        this.cb.onCloseArchive();
        this.cb.onFocus({ type: 'person', id: p.id }, true);
        this.cb.onJumpToCoords(p.x, p.y, 1.35);
      });
    });

    this.heroCodexList.querySelectorAll<HTMLElement>('[data-codex-book]').forEach((el) => {
      el.addEventListener('click', () => {
        const pid = el.dataset.codexBook!;
        this.cb.onPlayPageTurn();
        this.cb.onOpenBook(pid);
      });
    });
  }
}

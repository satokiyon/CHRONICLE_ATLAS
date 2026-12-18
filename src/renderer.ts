import type { WorldSimulation } from './simulation';
import type {
  AncientRuin,
  AutoFocusViewportInsets,
  FocusTarget,
  Megastructure,
  NarrationSpotlight,
  ScreenAtmosphereEvent,
  SingularitySite,
  TerrainCataclysmKind,
  WorldMapData,
} from './types';
import { rebuildTerrainCanvas } from './worldGen';

export interface AtlasSprites {
  parchment: HTMLImageElement | null;
  compass: HTMLImageElement | null;
  capital: HTMLImageElement | null;
  fantasy: HTMLImageElement | null;
  scifi: HTMLImageElement | null;
  hero: HTMLImageElement | null;
  megastructure: HTMLImageElement | null;
  megastructureRuin: HTMLImageElement | null;
}

interface ScreenParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
  shape: 'dot' | 'streak' | 'flake' | 'sparkle';
  phase: number;
}

interface ActiveScreenFX {
  kind: 'cataclysm' | 'era_start' | 'era_end';
  cataclysmKind?: TerrainCataclysmKind;
  eraName?: string;
  color: string;
  worldX: number;
  worldY: number;
  label: string;
  age: number;
  duration: number;
  shakeStrength: number;
  particles: ScreenParticle[];
}

export class AtlasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private territoryCanvas: HTMLCanvasElement;
  private territoryCtx: CanvasRenderingContext2D;
  private territorySmallCanvas: HTMLCanvasElement;
  private territorySmallCtx: CanvasRenderingContext2D;
  private terrainProbeCanvas: HTMLCanvasElement;
  private terrainProbeCtx: CanvasRenderingContext2D | null;
  private boundTerrainCanvas: HTMLCanvasElement | null = null;
  private terrainNeedsRebuild = false;
  private territoryNeedsRebuild = false;
  private lastTerrainProbeTime = 0;
  public terrainRebuildCount = 0;
  private sprites: AtlasSprites;

  // Camera state (world coords at viewport center)
  public camX = 1200;
  public camY = 750;
  public zoom = 0.72;
  public targetCamX = 1200;
  public targetCamY = 750;
  public targetZoom = 0.72;
  private activeClampExtraRightPx = 0;
  private activeClampExtraBottomPx = 0;

  private dpr = 1;
  private viewW = 1280;
  private viewH = 720;
  private animTime = 0;
  private nightMode = false;
  private uiFontScale = 1.0;
  private screenEffects: ActiveScreenFX[] = [];

  private readonly onTerrainContextLost = (e: Event): void => {
    e.preventDefault();
    this.terrainNeedsRebuild = true;
  };

  private readonly onTerrainContextRestored = (): void => {
    this.terrainNeedsRebuild = true;
  };

  constructor(canvas: HTMLCanvasElement, sprites: AtlasSprites) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.sprites = sprites;

    this.territoryCanvas = document.createElement('canvas');
    this.territoryCanvas.width = 2400;
    this.territoryCanvas.height = 1500;
    this.territoryCtx = this.territoryCanvas.getContext('2d')!;

    this.territorySmallCanvas = document.createElement('canvas');
    this.territorySmallCanvas.width = 240;
    this.territorySmallCanvas.height = 150;
    this.territorySmallCtx = this.territorySmallCanvas.getContext('2d')!;

    this.terrainProbeCanvas = document.createElement('canvas');
    this.terrainProbeCanvas.width = 2;
    this.terrainProbeCanvas.height = 2;
    this.terrainProbeCtx = this.terrainProbeCanvas.getContext('2d', { willReadFrequently: true });

    // Recover cleanly if the browser GPU process crashes or resets 2D canvas backing stores
    this.canvas.addEventListener('contextlost', (e) => {
      e.preventDefault();
      this.terrainNeedsRebuild = true;
      this.territoryNeedsRebuild = true;
    });
    this.canvas.addEventListener('contextrestored', () => {
      const restored = this.canvas.getContext('2d');
      if (restored) this.ctx = restored;
      this.resize();
      this.terrainNeedsRebuild = true;
      this.territoryNeedsRebuild = true;
    });

    this.bindTerritoryCanvasEvents(this.territoryCanvas);

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        // Trigger an immediate terrain health probe when returning to the tab
        this.lastTerrainProbeTime = 0;
      }
    });

    this.resize();
  }

  private bindTerritoryCanvasEvents(canvas: HTMLCanvasElement): void {
    canvas.addEventListener('contextlost', (e) => {
      e.preventDefault();
      this.territoryNeedsRebuild = true;
    });
    canvas.addEventListener('contextrestored', () => {
      const restored = canvas.getContext('2d');
      if (restored) this.territoryCtx = restored;
      this.territoryNeedsRebuild = true;
    });
  }

  private bindTerrainCanvasEvents(canvas: HTMLCanvasElement): void {
    if (this.boundTerrainCanvas === canvas) return;
    if (this.boundTerrainCanvas) {
      this.boundTerrainCanvas.removeEventListener('contextlost', this.onTerrainContextLost);
      this.boundTerrainCanvas.removeEventListener('contextrestored', this.onTerrainContextRestored);
    }
    canvas.addEventListener('contextlost', this.onTerrainContextLost);
    canvas.addEventListener('contextrestored', this.onTerrainContextRestored);
    this.boundTerrainCanvas = canvas;
  }

  private isTerrainCanvasBlankOrLost(map: WorldMapData): boolean {
    const tc = map.terrainCanvas;
    if (!tc || tc.width !== map.worldW || tc.height !== map.worldH) return true;
    const tCtx = tc.getContext('2d');
    if (!tCtx || (typeof tCtx.isContextLost === 'function' && tCtx.isContextLost())) return true;
    const pCtx = this.terrainProbeCtx;
    if (!pCtx) return false;
    try {
      pCtx.clearRect(0, 0, 2, 2);
      // Sample all 4 corners of the opaque terrain map (each pixel should have alpha === 255).
      // Checking all 4 corners catches full wipes AND partial GPU backing-store evictions even
      // if a local cataclysm patch was drawn in the interior afterward.
      pCtx.drawImage(tc, 2, 2, 1, 1, 0, 0, 1, 1);
      pCtx.drawImage(tc, Math.max(0, map.worldW - 3), 2, 1, 1, 1, 0, 1, 1);
      pCtx.drawImage(tc, 2, Math.max(0, map.worldH - 3), 1, 1, 0, 1, 1, 1);
      pCtx.drawImage(tc, Math.max(0, map.worldW - 3), Math.max(0, map.worldH - 3), 1, 1, 1, 1, 1, 1);
      const d = pCtx.getImageData(0, 0, 2, 2).data;
      return d[3] < 200 || d[7] < 200 || d[11] < 200 || d[15] < 200;
    } catch (err) {
      // file:// 直開き時はローカル画像描画により Canvas が tainted となり SecurityError が発生する。
      // これは Canvas 破損ではないため再生成トリガーにしない。
      if (err instanceof DOMException && err.name === 'SecurityError') {
        return false;
      }
      if (err && typeof err === 'object' && 'name' in err && (err as { name?: unknown }).name === 'SecurityError') {
        return false;
      }
      return true;
    }
  }

  private ensureTerrainHealthy(sim: WorldSimulation): void {
    const map = sim.map;
    this.bindTerrainCanvasEvents(map.terrainCanvas);

    const tCtx = map.terrainCanvas.getContext('2d');
    const contextLost = !tCtx || (typeof tCtx.isContextLost === 'function' && tCtx.isContextLost());
    const dimMismatch = map.terrainCanvas.width !== map.worldW || map.terrainCanvas.height !== map.worldH;

    if (this.terrainNeedsRebuild || contextLost || dimMismatch) {
      rebuildTerrainCanvas(map, this.sprites.parchment);
      this.bindTerrainCanvasEvents(map.terrainCanvas);
      this.terrainNeedsRebuild = false;
      this.territoryNeedsRebuild = true;
      this.lastTerrainProbeTime = performance.now();
      this.terrainRebuildCount++;
      return;
    }

    const now = performance.now();
    if (this.lastTerrainProbeTime === 0 || now - this.lastTerrainProbeTime >= 2500) {
      this.lastTerrainProbeTime = now;
      if (this.isTerrainCanvasBlankOrLost(map)) {
        rebuildTerrainCanvas(map, this.sprites.parchment);
        this.bindTerrainCanvasEvents(map.terrainCanvas);
        this.territoryNeedsRebuild = true;
        this.terrainRebuildCount++;
      }
    }
  }

  public setNightMode(enabled: boolean): void {
    this.nightMode = enabled;
  }

  public setUiFontScale(scale: number): void {
    this.uiFontScale = Math.max(1.0, Math.min(3.0, scale));
  }

  public isNightMode(): boolean {
    return this.nightMode;
  }

  public resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewW = window.innerWidth;
    this.viewH = window.innerHeight;
    this.canvas.width = Math.floor(this.viewW * this.dpr);
    this.canvas.height = Math.floor(this.viewH * this.dpr);
  }

  public fitWorld(worldW: number, worldH: number, immediate = false): void {
    const scaleX = this.viewW / worldW;
    const scaleY = this.viewH / worldH;
    const fitZoom = Math.max(0.38, Math.min(scaleX, scaleY) * 0.98);
    this.targetCamX = worldW * 0.5;
    this.targetCamY = worldH * 0.5;
    this.targetZoom = fitZoom;
    this.activeClampExtraRightPx = 0;
    this.activeClampExtraBottomPx = 0;
    if (immediate) {
      this.camX = this.targetCamX;
      this.camY = this.targetCamY;
      this.zoom = this.targetZoom;
    }
  }

  public panTo(
    wx: number,
    wy: number,
    zoom?: number,
    insets?: AutoFocusViewportInsets
  ): void {
    if (zoom !== undefined) {
      this.targetZoom = Math.max(0.42, Math.min(2.6, zoom));
    }
    const rightPx = Math.max(0, insets?.rightPx ?? 0);
    const bottomPx = Math.max(0, insets?.bottomPx ?? 0);
    const z = Math.max(0.36, this.targetZoom);
    this.targetCamX = wx + rightPx / (2 * z);
    this.targetCamY = wy + bottomPx / (2 * z);
    this.activeClampExtraRightPx = rightPx;
    this.activeClampExtraBottomPx = bottomPx;
  }

  public panByScreenDelta(dx: number, dy: number): void {
    this.activeClampExtraRightPx = 0;
    this.activeClampExtraBottomPx = 0;
    this.targetCamX -= dx / this.zoom;
    this.targetCamY -= dy / this.zoom;
    this.camX = this.targetCamX;
    this.camY = this.targetCamY;
  }

  public zoomAtScreen(sx: number, sy: number, factor: number): void {
    this.activeClampExtraRightPx = 0;
    this.activeClampExtraBottomPx = 0;
    const before = this.screenToWorld(sx, sy);
    this.targetZoom = Math.max(0.36, Math.min(2.8, this.targetZoom * factor));
    this.zoom = this.targetZoom;
    const after = this.screenToWorld(sx, sy);
    this.targetCamX += before.x - after.x;
    this.targetCamY += before.y - after.y;
    this.camX = this.targetCamX;
    this.camY = this.targetCamY;
  }

  public screenToWorld(sx: number, sy: number): { x: number; y: number } {
    return {
      x: (sx - this.viewW * 0.5) / this.zoom + this.camX,
      y: (sy - this.viewH * 0.5) / this.zoom + this.camY,
    };
  }

  public worldToScreen(wx: number, wy: number): { x: number; y: number } {
    return {
      x: (wx - this.camX) * this.zoom + this.viewW * 0.5,
      y: (wy - this.camY) * this.zoom + this.viewH * 0.5,
    };
  }

  public triggerScreenEffect(ev: ScreenAtmosphereEvent): void {
    const W = Math.max(320, this.viewW);
    const H = Math.max(240, this.viewH);
    const particles: ScreenParticle[] = [];

    let duration = 4.6;
    let shakeStrength = 0;

    if (ev.kind === 'cataclysm') {
      duration = 4.6;
      const ck = ev.cataclysmKind ?? 'meteor';
      if (ck === 'meteor') {
        shakeStrength = 6.5;
        for (let i = 0; i < 64; i++) {
          const isSpark = i < 36;
          particles.push({
            x: Math.random() * W,
            y: Math.random() * H,
            vx: isSpark ? (Math.random() - 0.5) * 140 : (Math.random() - 0.3) * 32,
            vy: isSpark ? -(30 + Math.random() * 90) : 18 + Math.random() * 34,
            size: isSpark ? 2 + Math.random() * 3 : 2.5 + Math.random() * 4,
            alpha: isSpark ? 0.85 : 0.45,
            color: isSpark ? (i % 2 === 0 ? '#ffb357' : '#ff6b35') : '#5e4c3e',
            shape: isSpark ? 'dot' : 'flake',
            phase: Math.random() * Math.PI * 2,
          });
        }
      } else if (ck === 'nuke') {
        shakeStrength = 7.0;
        for (let i = 0; i < 68; i++) {
          const isGlow = i < 30;
          particles.push({
            x: Math.random() * W,
            y: Math.random() * H,
            vx: (Math.random() - 0.5) * 34,
            vy: isGlow ? -(12 + Math.random() * 36) : 14 + Math.random() * 28,
            size: isGlow ? 2.5 + Math.random() * 4 : 2 + Math.random() * 3.5,
            alpha: isGlow ? 0.72 : 0.48,
            color: isGlow ? '#ffe8a8' : '#7a6858',
            shape: 'flake',
            phase: Math.random() * Math.PI * 2,
          });
        }
      } else if (ck === 'grand_magic') {
        shakeStrength = 2.0;
        for (let i = 0; i < 62; i++) {
          particles.push({
            x: Math.random() * W,
            y: H * 0.15 + Math.random() * H * 0.85,
            vx: (Math.random() - 0.5) * 28,
            vy: -(24 + Math.random() * 54),
            size: 3 + Math.random() * 4.5,
            alpha: 0.82,
            color: i % 3 === 0 ? '#c38fff' : i % 3 === 1 ? '#72e3d4' : '#f7e2a0',
            shape: 'sparkle',
            phase: Math.random() * Math.PI * 2,
          });
        }
      } else if (ck === 'flood') {
        shakeStrength = 1.5;
        for (let i = 0; i < 78; i++) {
          particles.push({
            x: Math.random() * (W + 160) - 80,
            y: Math.random() * H,
            vx: -70 - Math.random() * 45,
            vy: 260 + Math.random() * 140,
            size: 14 + Math.random() * 16,
            alpha: 0.48,
            color: i % 2 === 0 ? '#6fb3d2' : '#d8f0f8',
            shape: 'streak',
            phase: Math.random() * Math.PI * 2,
          });
        }
      } else if (ck === 'volcano') {
        shakeStrength = 5.5;
        for (let i = 0; i < 70; i++) {
          const isEmber = i < 40;
          particles.push({
            x: Math.random() * W,
            y: isEmber ? H * 0.4 + Math.random() * H * 0.6 : Math.random() * H,
            vx: (Math.random() - 0.5) * 44,
            vy: isEmber ? -(45 + Math.random() * 80) : 22 + Math.random() * 34,
            size: isEmber ? 2 + Math.random() * 3.2 : 2.5 + Math.random() * 4.2,
            alpha: isEmber ? 0.88 : 0.46,
            color: isEmber ? (i % 2 === 0 ? '#ff7c38' : '#ffd166') : '#4a3d35',
            shape: isEmber ? 'dot' : 'flake',
            phase: Math.random() * Math.PI * 2,
          });
        }
      } else if (ck === 'great_freeze') {
        shakeStrength = 2.0;
        for (let i = 0; i < 74; i++) {
          particles.push({
            x: Math.random() * W,
            y: Math.random() * H,
            vx: -35 - Math.random() * 40,
            vy: 42 + Math.random() * 58,
            size: 2.5 + Math.random() * 4,
            alpha: 0.72,
            color: i % 2 === 0 ? '#e8f6ff' : '#9ed2f0',
            shape: 'flake',
            phase: Math.random() * Math.PI * 2,
          });
        }
      } else if (ck === 'mega_drought') {
        shakeStrength = 1.6;
        for (let i = 0; i < 66; i++) {
          particles.push({
            x: Math.random() * W,
            y: Math.random() * H,
            vx: 55 + Math.random() * 65,
            vy: (Math.random() - 0.5) * 18,
            size: 3 + Math.random() * 4.5,
            alpha: 0.45,
            color: i % 2 === 0 ? '#e3b366' : '#c48337',
            shape: 'flake',
            phase: Math.random() * Math.PI * 2,
          });
        }
      } else if (ck === 'magnetic_storm') {
        shakeStrength = 2.4;
        for (let i = 0; i < 64; i++) {
          particles.push({
            x: Math.random() * W,
            y: Math.random() * H,
            vx: (Math.random() - 0.5) * 40,
            vy: -(22 + Math.random() * 46),
            size: 3 + Math.random() * 4.5,
            alpha: 0.78,
            color: i % 3 === 0 ? '#67e8f9' : i % 3 === 1 ? '#a78bfa' : '#5eead4',
            shape: 'sparkle',
            phase: Math.random() * Math.PI * 2,
          });
        }
      } else if (ck === 'mana_maelstrom') {
        shakeStrength = 3.2;
        for (let i = 0; i < 68; i++) {
          particles.push({
            x: Math.random() * W,
            y: Math.random() * H,
            vx: (Math.random() - 0.5) * 65,
            vy: -(28 + Math.random() * 62),
            size: 3 + Math.random() * 5,
            alpha: 0.82,
            color: i % 3 === 0 ? '#d8b4fe' : i % 3 === 1 ? '#c084fc' : '#67e8f9',
            shape: 'sparkle',
            phase: Math.random() * Math.PI * 2,
          });
        }
      } else if (ck === 'miasma_eruption') {
        shakeStrength = 4.2;
        for (let i = 0; i < 64; i++) {
          particles.push({
            x: Math.random() * W,
            y: H * 0.35 + Math.random() * H * 0.65,
            vx: (Math.random() - 0.5) * 32,
            vy: -(24 + Math.random() * 42),
            size: 3.5 + Math.random() * 5.5,
            alpha: 0.54,
            color: i % 2 === 0 ? '#6b8f54' : '#4a3d5c',
            shape: 'flake',
            phase: Math.random() * Math.PI * 2,
          });
        }
      } else {
        // earthquake
        shakeStrength = 7.5;
        for (let i = 0; i < 56; i++) {
          particles.push({
            x: Math.random() * W,
            y: H * 0.3 + Math.random() * H * 0.7,
            vx: (Math.random() - 0.5) * 48,
            vy: -(16 + Math.random() * 36),
            size: 3 + Math.random() * 5,
            alpha: 0.42,
            color: i % 2 === 0 ? '#b89b72' : '#8c7250',
            shape: 'flake',
            phase: Math.random() * Math.PI * 2,
          });
        }
      }
    } else {
      // World Era transition (era_start or era_end)
      duration = 5.0;
      const isStart = ev.kind === 'era_start';
      for (let i = 0; i < 42; i++) {
        particles.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 22,
          vy: isStart ? -(14 + Math.random() * 28) : 10 + Math.random() * 20,
          size: 2.4 + Math.random() * 3.8,
          alpha: 0.75,
          color: i % 2 === 0 ? '#f3d483' : ev.color,
          shape: isStart ? 'sparkle' : 'dot',
          phase: Math.random() * Math.PI * 2,
        });
      }
    }

    this.screenEffects.push({
      kind: ev.kind,
      cataclysmKind: ev.cataclysmKind,
      eraName: ev.eraName,
      color: ev.color,
      worldX: ev.x,
      worldY: ev.y,
      label: ev.label,
      age: 0,
      duration,
      shakeStrength,
      particles,
    });
    if (this.screenEffects.length > 3) {
      this.screenEffects.shift();
    }
  }

  private clampCamera(worldW: number, worldH: number): void {
    const padX = Math.max(120, worldW * 0.12);
    const padY = Math.max(100, worldH * 0.12);
    const z = Math.max(0.36, this.targetZoom);
    const extraRightWorld = this.activeClampExtraRightPx / (2 * z);
    const extraBottomWorld = this.activeClampExtraBottomPx / (2 * z);
    this.targetCamX = Math.max(-padX, Math.min(worldW + padX + extraRightWorld, this.targetCamX));
    this.targetCamY = Math.max(-padY, Math.min(worldH + padY + extraBottomWorld, this.targetCamY));
  }

  private rebuildTerritoryLayer(sim: WorldSimulation): void {
    const { gridW, gridH, cellSize, owner, worldW, worldH } = sim.map;
    if (
      !this.territoryCtx ||
      (typeof this.territoryCtx.isContextLost === 'function' && this.territoryCtx.isContextLost())
    ) {
      this.territoryCanvas.width = 0;
      this.territoryCanvas.height = 0;
      this.territoryCanvas = document.createElement('canvas');
      this.territoryCanvas.width = worldW;
      this.territoryCanvas.height = worldH;
      this.territoryCtx = this.territoryCanvas.getContext('2d')!;
      this.bindTerritoryCanvasEvents(this.territoryCanvas);
    } else if (this.territoryCanvas.width !== worldW || this.territoryCanvas.height !== worldH) {
      this.territoryCanvas.width = worldW;
      this.territoryCanvas.height = worldH;
    }
    const ctx = this.territoryCtx;
    ctx.clearRect(0, 0, worldW, worldH);

    // 1. Smooth watercolor washes via reusable grid-sized offscreen canvas upscaled with bilinear smoothing
    if (this.territorySmallCanvas.width !== gridW || this.territorySmallCanvas.height !== gridH) {
      this.territorySmallCanvas.width = gridW;
      this.territorySmallCanvas.height = gridH;
    }
    const sCtx = this.territorySmallCtx;
    sCtx.clearRect(0, 0, gridW, gridH);
    for (let gy = 0; gy < gridH; gy++) {
      for (let gx = 0; gx < gridW; gx++) {
        const o = owner[gy * gridW + gx];
        if (o < 0 || o >= sim.nations.length) continue;
        const n = sim.nations[o];
        if (!n.alive) continue;
        sCtx.fillStyle = n.fillRgba;
        sCtx.fillRect(gx, gy, 1, 1);
      }
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.territorySmallCanvas, 0, 0, worldW, worldH);

    // 2. Smooth inked national borders using marching-squares diagonal smoothing
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let gy = 0; gy < gridH - 1; gy++) {
      for (let gx = 0; gx < gridW - 1; gx++) {
        const a = owner[gy * gridW + gx];
        const b = owner[gy * gridW + gx + 1];
        const c = owner[(gy + 1) * gridW + gx + 1];
        const d = owner[(gy + 1) * gridW + gx];
        if (a === b && b === c && c === d) continue;

        const px = (gx + 0.5) * cellSize;
        const py = (gy + 0.5) * cellSize;
        const top: [number, number] = [px + cellSize * 0.5, py];
        const right: [number, number] = [px + cellSize, py + cellSize * 0.5];
        const bottom: [number, number] = [px + cellSize * 0.5, py + cellSize];
        const left: [number, number] = [px, py + cellSize * 0.5];

        const unique = new Set<number>();
        if (a >= 0) unique.add(a);
        if (b >= 0) unique.add(b);
        if (c >= 0) unique.add(c);
        if (d >= 0) unique.add(d);

        for (const o of unique) {
          const n = sim.nations[o];
          if (!n || !n.alive) continue;
          const mask = (a === o ? 8 : 0) | (b === o ? 4 : 0) | (c === o ? 2 : 0) | (d === o ? 1 : 0);
          if (mask === 0 || mask === 15) continue;

          ctx.strokeStyle = n.borderColor;
          ctx.beginPath();
          switch (mask) {
            case 1: case 14: ctx.moveTo(left[0], left[1]); ctx.lineTo(bottom[0], bottom[1]); break;
            case 2: case 13: ctx.moveTo(bottom[0], bottom[1]); ctx.lineTo(right[0], right[1]); break;
            case 3: case 12: ctx.moveTo(left[0], left[1]); ctx.lineTo(right[0], right[1]); break;
            case 4: case 11: ctx.moveTo(top[0], top[1]); ctx.lineTo(right[0], right[1]); break;
            case 5:
              ctx.moveTo(left[0], left[1]); ctx.lineTo(top[0], top[1]);
              ctx.moveTo(bottom[0], bottom[1]); ctx.lineTo(right[0], right[1]);
              break;
            case 6: case 9: ctx.moveTo(top[0], top[1]); ctx.lineTo(bottom[0], bottom[1]); break;
            case 7: case 8: ctx.moveTo(left[0], left[1]); ctx.lineTo(top[0], top[1]); break;
            case 10:
              ctx.moveTo(top[0], top[1]); ctx.lineTo(right[0], right[1]);
              ctx.moveTo(left[0], left[1]); ctx.lineTo(bottom[0], bottom[1]);
              break;
          }
          ctx.stroke();
        }
      }
    }

    sim.territoryDirty = false;
  }

  public pickRuinAtScreen(sim: WorldSimulation, sx: number, sy: number): AncientRuin | null {
    const w = this.screenToWorld(sx, sy);
    const ruinRadius = 20 / Math.sqrt(this.zoom);
    let best: AncientRuin | null = null;
    let bestDist = ruinRadius;
    for (const r of sim.ruins) {
      const d = Math.hypot(r.x - w.x, r.y - w.y);
      if (d <= bestDist) {
        bestDist = d;
        best = r;
      }
    }
    return best;
  }

  public pickMegastructureAtScreen(sim: WorldSimulation, sx: number, sy: number): Megastructure | null {
    const w = this.screenToWorld(sx, sy);
    const hitRadius = 26 / Math.sqrt(this.zoom);
    let best: Megastructure | null = null;
    let bestDist = hitRadius;
    for (const m of sim.megastructures) {
      if (m.status === 'destroyed') continue;
      const d = Math.hypot(m.x - w.x, m.y - w.y);
      if (d <= bestDist) {
        bestDist = d;
        best = m;
      }
    }
    return best;
  }

  public pickSingularityAtScreen(sim: WorldSimulation, sx: number, sy: number): SingularitySite | null {
    const w = this.screenToWorld(sx, sy);
    const hitRadius = 24 / Math.sqrt(this.zoom);
    let best: SingularitySite | null = null;
    let bestDist = hitRadius;
    for (const s of sim.singularities) {
      const d = Math.hypot(s.x - w.x, s.y - w.y);
      if (d <= bestDist) {
        bestDist = d;
        best = s;
      }
    }
    return best;
  }

  public pickAtScreen(sim: WorldSimulation, sx: number, sy: number): FocusTarget {
    const w = this.screenToWorld(sx, sy);

    // 1. Check living notable people first (highest priority)
    const personRadius = 24 / Math.sqrt(this.zoom);
    for (const p of sim.people) {
      if (!p.alive) continue;
      if (Math.hypot(p.x - w.x, p.y - w.y) <= personRadius) {
        return { type: 'person', id: p.id };
      }
    }

    // 1.25. Check visible megastructures (standing or ruined)
    const mega = this.pickMegastructureAtScreen(sim, sx, sy);
    if (mega) {
      return { type: 'megastructure', id: mega.id };
    }

    // 1.35. Check cataclysm singularities (特異点)
    const sing = this.pickSingularityAtScreen(sim, sx, sy);
    if (sing) {
      return { type: 'singularity', id: sing.id };
    }

    // 1.5. Check ancient ruins
    const ruin = this.pickRuinAtScreen(sim, sx, sy);
    if (ruin) {
      return { type: 'ruin', id: ruin.id };
    }

    // 2. Check cities
    const cityRadius = 22 / Math.sqrt(this.zoom);
    for (const c of sim.cities) {
      const nat = sim.nations.find((n) => n.id === c.nationId);
      if (!nat?.alive) continue;
      if (Math.hypot(c.x - w.x, c.y - w.y) <= cityRadius) {
        return { type: 'nation', id: nat.id };
      }
    }

    // 3. Check nation territory grid cell
    const gx = Math.floor(w.x / sim.map.cellSize);
    const gy = Math.floor(w.y / sim.map.cellSize);
    if (gx >= 0 && gx < sim.map.gridW && gy >= 0 && gy < sim.map.gridH) {
      const o = sim.map.owner[gy * sim.map.gridW + gx];
      if (o >= 0 && o < sim.nations.length && sim.nations[o].alive) {
        return { type: 'nation', id: sim.nations[o].id };
      }
    }

    return null;
  }

  public render(
    sim: WorldSimulation,
    focused: FocusTarget,
    dt: number,
    narrationSpotlight: NarrationSpotlight | null = null,
    autoFocusInsets: AutoFocusViewportInsets | null = null
  ): void {
    this.animTime += dt;

    if (typeof this.ctx.isContextLost === 'function' && this.ctx.isContextLost()) {
      return;
    }

    // フォーカス中の英雄を滑らかに追尾（自動フォーカス時は可視マップ中央へオフセット）
    if (focused?.type === 'person') {
      const p = sim.people.find((x) => x.id === focused.id);
      if (p && p.alive) {
        const rightPx = Math.max(0, autoFocusInsets?.rightPx ?? 0);
        const bottomPx = Math.max(0, autoFocusInsets?.bottomPx ?? 0);
        const z = Math.max(0.36, this.targetZoom);
        this.targetCamX = p.x + rightPx / (2 * z);
        this.targetCamY = p.y + bottomPx / (2 * z);
        this.activeClampExtraRightPx = rightPx;
        this.activeClampExtraBottomPx = bottomPx;
      }
    }

    this.clampCamera(sim.map.worldW, sim.map.worldH);
    const lerp = Math.min(1, dt * 7.5);
    this.camX += (this.targetCamX - this.camX) * lerp;
    this.camY += (this.targetCamY - this.camY) * lerp;
    this.zoom += (this.targetZoom - this.zoom) * lerp;

    this.ensureTerrainHealthy(sim);

    if (sim.territoryDirty || this.territoryNeedsRebuild) {
      this.territoryNeedsRebuild = false;
      this.rebuildTerritoryLayer(sim);
    }

    // Update active screen-wide atmospheric FX & compute gentle damped shake
    let shakeX = 0;
    let shakeY = 0;
    for (let i = this.screenEffects.length - 1; i >= 0; i--) {
      const fx = this.screenEffects[i];
      fx.age += dt;
      if (fx.age >= fx.duration) {
        this.screenEffects.splice(i, 1);
        continue;
      }
      if (!this.nightMode && fx.shakeStrength > 0 && fx.age < 1.25) {
        const decay = Math.pow(1 - fx.age / 1.25, 2);
        shakeX += Math.sin(fx.age * 42) * fx.shakeStrength * decay;
        shakeY += Math.cos(fx.age * 37) * fx.shakeStrength * decay;
      }
      for (const p of fx.particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.shape === 'streak') {
          if (p.y > this.viewH + 30) {
            p.y = -20;
            p.x = Math.random() * (this.viewW + 160) - 80;
          }
          if (p.x < -80) p.x = this.viewW + 60;
        } else {
          if (p.x < -20) p.x = this.viewW + 20;
          if (p.x > this.viewW + 20) p.x = -20;
          if (p.y < -20) p.y = this.viewH + 20;
          if (p.y > this.viewH + 20) p.y = -20;
        }
      }
    }

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Warm antique backdrop (or deep low-glare obsidian charcoal in Night Mode)
    ctx.fillStyle = this.nightMode ? '#12100e' : '#c5b494';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    // Apply camera transform (with subtle damped cataclysm shake when active; suppressed in Night Mode)
    ctx.save();
    ctx.translate(this.viewW * 0.5 + shakeX, this.viewH * 0.5 + shakeY);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.camX, -this.camY);

    // 1. Base procedural parchment world map (dimmed warm sepia-slate in Night Mode)
    if (this.nightMode) {
      ctx.save();
      ctx.filter = 'brightness(0.32) contrast(1.08) sepia(0.42) saturate(0.68)';
      ctx.drawImage(sim.map.terrainCanvas, 0, 0);
      ctx.restore();

      // Gentle low-glare river highlight so major rivers stay softly legible in Night Mode
      this.drawNightRivers(ctx, sim);
    } else {
      ctx.drawImage(sim.map.terrainCanvas, 0, 0);
    }

    // 2. Dynamic nation territories & borders
    if (this.nightMode) {
      ctx.save();
      ctx.globalAlpha = 0.84;
      ctx.filter = 'brightness(0.76) saturate(0.74)';
      ctx.drawImage(this.territoryCanvas, 0, 0);
      ctx.restore();
    } else {
      ctx.drawImage(this.territoryCanvas, 0, 0);
    }

    // 3. Diplomatic arcs (trade in soft teal dotted, alliances in warm gold dashed, wars in crimson pulsing)
    this.drawDiplomaticLines(ctx, sim);

    // 3a. Cultural, Religious & Musical Diffusion Waves propagating between neighboring nations
    this.drawDiffusionWaves(ctx, sim);

    // 3b. Active Global Threat & International Coalition Cooperation Overlay
    if (sim.activeCrisis) {
      this.drawGlobalCrisis(ctx, sim);
    }

    // 3b2. Active World War Spark & Frontlines Overlay
    if (sim.activeWorldWar) {
      this.drawWorldWar(ctx, sim);
    }

    // 3c. Ancient Ruins & Mythic Dungeons markers
    this.drawRuins(ctx, sim, focused);

    // 3c2. Cataclysm Singularities (特異点) markers
    if (sim.singularities.length > 0) {
      this.drawSingularities(ctx, sim, focused);
    }

    // 3d. Active Adventurer & Dungeon Expedition Teams
    if (sim.expeditions.length > 0) {
      this.drawExpeditions(ctx, sim);
    }

    // 4. Cities & Capitals (using generated atlas icons)
    this.drawCities(ctx, sim);

    // 4b. Great Monuments & Megastructures (standing or ruined; completely destroyed ones are hidden)
    if (sim.megastructures.length > 0) {
      this.drawMegastructures(ctx, sim, focused);
    }

    // 5. Notable Individuals (Heroes / Geniuses)
    this.drawPeople(ctx, sim, focused);

    // 6. Nation Labels
    this.drawNationLabels(ctx, sim, focused);

    // 7. Focus Reticle
    this.drawFocusReticle(ctx, sim, focused);

    // 7b. Active Narration Auto-Focus Spotlight Ring & Callout
    if (narrationSpotlight) {
      this.drawNarrationSpotlight(ctx, sim, narrationSpotlight);
    }

    // 8. Active Event Ripples & Callouts
    this.drawEffects(ctx, sim);

    // 9. Decorative Compass Rose in bottom-left ocean corner of the atlas
    if (this.sprites.compass && this.sprites.compass.complete && this.sprites.compass.naturalWidth > 0) {
      ctx.save();
      ctx.globalAlpha = this.nightMode ? 0.42 : 0.78;
      if (this.nightMode) {
        ctx.filter = 'brightness(0.65) sepia(0.35)';
      }
      ctx.drawImage(this.sprites.compass, 54, sim.map.worldH - 220, 156, 156);
      ctx.restore();
    }

    ctx.restore();

    // Subtle antique screen vignette (deeper warm nocturnal framing in Night Mode)
    const grad = ctx.createRadialGradient(
      this.viewW * 0.5,
      this.viewH * 0.5,
      Math.max(0, Math.min(this.viewW, this.viewH) * 0.35),
      this.viewW * 0.5,
      this.viewH * 0.5,
      Math.max(1, Math.max(this.viewW, this.viewH) * 0.72)
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, this.nightMode ? 'rgba(8, 6, 4, 0.48)' : 'rgba(38, 24, 10, 0.24)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    // Full-screen atmospheric effects (Terrain Cataclysms & World Era transitions)
    if (this.screenEffects.length > 0) {
      this.drawScreenEffects(ctx);
    }

    ctx.restore();
  }

  private drawNightRivers(ctx: CanvasRenderingContext2D, sim: WorldSimulation): void {
    const { rivers, cellSize } = sim.map;
    if (rivers.length === 0) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(104, 138, 146, 0.34)';
    for (const path of rivers) {
      if (path.length < 2) continue;
      ctx.beginPath();
      ctx.moveTo(path[0].gx * cellSize + 5, path[0].gy * cellSize + 5);
      for (let i = 1; i < path.length; i++) {
        ctx.lineTo(path[i].gx * cellSize + 5, path[i].gy * cellSize + 5);
      }
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawDiplomaticLines(ctx: CanvasRenderingContext2D, sim: WorldSimulation): void {
    const alive = sim.nations.filter((n) => n.alive);
    ctx.save();
    for (let i = 0; i < alive.length; i++) {
      const a = alive[i];
      for (let j = i + 1; j < alive.length; j++) {
        const b = alive[j];
        const rel = a.relations[b.id];
        if (rel !== 'ally' && rel !== 'war' && rel !== 'trade') continue;

        const mx = (a.centroidX + b.centroidX) * 0.5;
        const my = (a.centroidY + b.centroidY) * 0.5 - (rel === 'trade' ? 20 : 32);

        ctx.beginPath();
        ctx.moveTo(a.centroidX, a.centroidY);
        ctx.quadraticCurveTo(mx, my, b.centroidX, b.centroidY);

        if (rel === 'trade') {
          ctx.setLineDash([4, 6]);
          ctx.lineDashOffset = -this.animTime * 14;
          ctx.strokeStyle = 'rgba(47, 124, 120, 0.5)';
          ctx.lineWidth = 1.8;
          ctx.stroke();
        } else if (rel === 'ally') {
          ctx.setLineDash([8, 6]);
          ctx.strokeStyle = 'rgba(181, 134, 46, 0.62)';
          ctx.lineWidth = 2.2;
          ctx.stroke();
        } else {
          const pulse = 0.55 + 0.35 * Math.sin(this.animTime * 4.2);
          ctx.setLineDash([6, 4]);
          ctx.strokeStyle = `rgba(166, 46, 36, ${pulse})`;
          ctx.lineWidth = 2.8;
          ctx.stroke();
          // Crossed-swords war indicator at midpoint
          ctx.setLineDash([]);
          ctx.fillStyle = '#9e2e24';
          ctx.beginPath();
          ctx.arc(mx, my + 12, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fdf4df';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.fillStyle = '#fff9eb';
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('⚔', mx, my + 13);
        }
      }
    }
    ctx.restore();
  }

  private drawDiffusionWaves(ctx: CanvasRenderingContext2D, sim: WorldSimulation): void {
    if (sim.diffusionWaves.length === 0) return;
    ctx.save();
    for (const w of sim.diffusionWaves) {
      if (w.maxAge <= 0) continue;
      const t = Math.max(0, Math.min(1, w.age / w.maxAge));
      const fadeIn = Math.min(1, t / 0.14);
      const fadeOut = Math.min(1, (1 - t) / 0.22);
      const alpha = Math.max(0, Math.min(fadeIn, fadeOut));
      if (alpha <= 0.01) continue;

      const dx = w.toX - w.fromX;
      const dy = w.toY - w.fromY;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const bend = Math.min(72, dist * 0.24);
      const nx = -dy / dist;
      const ny = dx / dist;
      const mx = (w.fromX + w.toX) * 0.5 + nx * bend;
      const my = (w.fromY + w.toY) * 0.5 + ny * bend;

      // Glowing propagation arc
      ctx.save();
      ctx.globalAlpha = alpha * 0.72;
      ctx.beginPath();
      ctx.moveTo(w.fromX, w.fromY);
      ctx.quadraticCurveTo(mx, my, w.toX, w.toY);
      ctx.setLineDash(w.via === 'war' ? [10, 5] : [6, 5]);
      ctx.lineDashOffset = -this.animTime * 34;
      ctx.strokeStyle = w.color;
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.restore();

      // Animated traveling diffusion glyphs along the bezier curve
      const glyph = w.domain === 'music' ? '♪' : w.domain === 'religion' ? '✦' : '◈';
      for (let k = 0; k < 2; k++) {
        const u = Math.max(0, Math.min(1, (t * 1.35 - k * 0.22) % 1));
        const inv = 1 - u;
        const px = inv * inv * w.fromX + 2 * inv * u * mx + u * u * w.toX;
        const py = inv * inv * w.fromY + 2 * inv * u * my + u * u * w.toY;

        ctx.save();
        ctx.globalAlpha = alpha * 0.95;
        ctx.fillStyle = w.color;
        ctx.beginPath();
        ctx.arc(px, py, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fdf6e4';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.fillStyle = '#fffdf7';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(glyph, px, py + 0.5);
        ctx.restore();
      }

      // Arrival watercolor ripple at destination nation
      if (t > 0.45) {
        const rt = (t - 0.45) / 0.55;
        const ringR = Math.max(2, 14 + rt * 56);
        ctx.save();
        ctx.globalAlpha = Math.max(0, (1 - rt) * 0.65);
        ctx.strokeStyle = w.color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(w.toX, w.toY, ringR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Concise Japanese diffusion callout near curve midpoint
      if (t < 0.88) {
        const labelX = 0.25 * w.fromX + 0.5 * mx + 0.25 * w.toX;
        const labelY = 0.25 * w.fromY + 0.5 * my + 0.25 * w.toY - 14;
        const viaLabel = w.via === 'war' ? '戦乱伝播' : '交易伝播';
        const text = `${glyph} ${viaLabel}：${w.trait}`;
        ctx.save();
        ctx.globalAlpha = alpha * 0.95;
        ctx.font = '700 11.5px "Hiragino Kaku Gothic ProN", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3.6;
        ctx.strokeStyle = this.nightMode ? 'rgba(18, 15, 12, 0.92)' : 'rgba(255, 250, 238, 0.94)';
        ctx.fillStyle = this.nightMode ? '#d4bc92' : w.color;
        ctx.strokeText(text, labelX, labelY);
        ctx.fillText(text, labelX, labelY);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  private drawCities(ctx: CanvasRenderingContext2D, sim: WorldSimulation): void {
    for (const c of sim.cities) {
      const nat = sim.nations.find((n) => n.id === c.nationId);
      if (!nat || !nat.alive) continue;

      if (c.isCapital) {
        const icon =
          nat.iconKind === 'fantasy'
            ? this.sprites.fantasy
            : nat.iconKind === 'scifi'
              ? this.sprites.scifi
              : this.sprites.capital;

        const size = c.tier === 3 ? 42 : c.tier === 2 ? 36 : 32;
        if (icon && icon.complete && icon.naturalWidth > 0) {
          const aspect = icon.naturalWidth / icon.naturalHeight;
          const dw = size * aspect;
          const dh = size;
          if (this.nightMode) {
            ctx.save();
            ctx.filter = 'brightness(0.78) sepia(0.24)';
            ctx.drawImage(icon, c.x - dw * 0.5, c.y - dh * 0.65, dw, dh);
            ctx.restore();
          } else {
            ctx.drawImage(icon, c.x - dw * 0.5, c.y - dh * 0.65, dw, dh);
          }
        } else {
          ctx.fillStyle = nat.color;
          ctx.beginPath();
          ctx.arc(c.x, c.y, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Secondary city marker
        const r = Math.max(0, c.tier === 3 ? 6.5 : c.tier === 2 ? 5.2 : 4.2);
        ctx.fillStyle = this.nightMode ? '#2b241d' : '#fbf2dd';
        ctx.beginPath();
        ctx.arc(c.x, c.y, Math.max(0, r + 1.5), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = nat.color;
        ctx.beginPath();
        ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = this.nightMode ? '#b89f78' : '#2c1e12';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }

      // Show city names when zoomed in
      if (this.zoom > 0.95 || c.isCapital) {
        ctx.save();
        ctx.font = c.isCapital
          ? '700 12px "Hiragino Mincho ProN", "Yu Mincho", serif'
          : '600 10.5px "Hiragino Kaku Gothic ProN", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.lineWidth = 3;
        ctx.strokeStyle = this.nightMode ? 'rgba(18, 15, 12, 0.92)' : 'rgba(248, 240, 220, 0.88)';
        ctx.fillStyle = this.nightMode ? '#cdb68e' : '#332213';
        const ty = c.isCapital ? c.y + 13 : c.y + 8;
        ctx.strokeText(c.name, c.x, ty);
        ctx.fillText(c.name, c.x, ty);
        ctx.restore();
      }
    }
  }

  private drawMegastructures(ctx: CanvasRenderingContext2D, sim: WorldSimulation, focused: FocusTarget): void {
    const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 2.4);
    for (const m of sim.megastructures) {
      if (m.status === 'destroyed') continue;

      const isFocused = focused?.type === 'megastructure' && focused.id === m.id;
      const isRuined = m.status === 'ruined';
      const sprite = isRuined ? this.sprites.megastructureRuin : this.sprites.megastructure;
      const baseSize = isRuined ? (isFocused ? 48 : 42) : isFocused ? 54 : 46;

      ctx.save();

      // Subtle parchment-atlas aura glow beneath the monument
      const glowR = baseSize * 0.56 + (isFocused ? 5 : pulse * 2.5);
      ctx.beginPath();
      ctx.arc(m.x, m.y, glowR, 0, Math.PI * 2);
      if (isRuined) {
        ctx.fillStyle = this.nightMode
          ? isFocused
            ? 'rgba(164, 140, 102, 0.34)'
            : 'rgba(128, 112, 88, 0.2)'
          : isFocused
            ? 'rgba(154, 130, 92, 0.42)'
            : 'rgba(138, 118, 86, 0.24)';
      } else {
        ctx.fillStyle = this.nightMode
          ? isFocused
            ? 'rgba(206, 160, 74, 0.4)'
            : 'rgba(196, 150, 68, 0.22)'
          : isFocused
            ? 'rgba(226, 178, 72, 0.52)'
            : 'rgba(218, 170, 68, 0.3)';
      }
      ctx.fill();

      if (sprite && sprite.complete && sprite.naturalWidth > 0) {
        const aspect = sprite.naturalWidth / sprite.naturalHeight;
        const dw = baseSize * aspect;
        const dh = baseSize;
        if (this.nightMode) {
          ctx.filter = isRuined ? 'brightness(0.72) sepia(0.32)' : 'brightness(0.84) sepia(0.2)';
        }
        ctx.drawImage(sprite, m.x - dw * 0.5, m.y - dh * 0.62, dw, dh);
        ctx.filter = 'none';
      } else {
        // Fallback cartographic emblem
        ctx.fillStyle = isRuined ? '#8f7d64' : '#c8922d';
        ctx.strokeStyle = this.nightMode ? '#2b241d' : '#fdf4df';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(m.x, m.y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Label when zoomed in or focused
      if (this.zoom > 0.72 || isFocused) {
        ctx.font = '700 11px "Hiragino Kaku Gothic ProN", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.lineWidth = 3.4;
        ctx.strokeStyle = this.nightMode ? 'rgba(16, 13, 10, 0.94)' : 'rgba(254, 248, 232, 0.94)';
        ctx.fillStyle = isRuined
          ? this.nightMode
            ? '#bba682'
            : '#6b5538'
          : this.nightMode
            ? '#e3c481'
            : '#8c5a12';
        const shortName = m.name.length > 14 && !isFocused && this.zoom < 1.15 ? `${m.name.slice(0, 13)}…` : m.name;
        const label = isRuined ? `🏛 ${shortName}（遺跡）` : `✦ ${shortName}`;
        ctx.strokeText(label, m.x, m.y + baseSize * 0.42);
        ctx.fillText(label, m.x, m.y + baseSize * 0.42);
      }

      ctx.restore();
    }
  }

  private drawPeople(ctx: CanvasRenderingContext2D, sim: WorldSimulation, focused: FocusTarget): void {
    const icon = this.sprites.hero;
    for (const p of sim.people) {
      if (!p.alive) continue;
      const isFocused = focused?.type === 'person' && focused.id === p.id;
      const pulse = 1 + 0.08 * Math.sin(this.animTime * 4 + p.birthYear);
      const size = Math.max(0, (isFocused ? 30 : 24) * pulse);

      // Golden glow behind hero
      ctx.save();
      const glowRadius = Math.max(0, size * 0.62);
      if (glowRadius > 0) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, glowRadius, 0, Math.PI * 2);
        ctx.fillStyle = this.nightMode
          ? isFocused
            ? 'rgba(186, 144, 72, 0.36)'
            : 'rgba(186, 144, 72, 0.18)'
          : isFocused
            ? 'rgba(212, 166, 74, 0.55)'
            : 'rgba(212, 166, 74, 0.28)';
        ctx.fill();
      }

      if (icon && icon.complete && icon.naturalWidth > 0) {
        if (this.nightMode) {
          ctx.filter = 'brightness(0.8) sepia(0.22)';
        }
        ctx.drawImage(icon, p.x - size * 0.5, p.y - size * 0.5, size, size);
        ctx.filter = 'none';
      } else {
        ctx.fillStyle = this.nightMode ? '#b8904c' : '#d4a64a';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      if (this.zoom > 0.78 || isFocused) {
        ctx.font = '700 11.5px "Hiragino Kaku Gothic ProN", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = this.nightMode ? 'rgba(18, 15, 12, 0.94)' : 'rgba(255, 248, 232, 0.92)';
        ctx.fillStyle = this.nightMode ? '#d9be8b' : '#6b4112';
        ctx.strokeText(`★${p.name}`, p.x, p.y - size * 0.52);
        ctx.fillText(`★${p.name}`, p.x, p.y - size * 0.52);
      }
      ctx.restore();
    }
  }

  private drawNationLabels(ctx: CanvasRenderingContext2D, sim: WorldSimulation, focused: FocusTarget): void {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const n of sim.nations) {
      if (!n.alive || n.territoryCount < 4) continue;
      const isFocused = focused?.type === 'nation' && focused.id === n.id;
      const fontSize = Math.max(14, Math.min(26, 12 + Math.sqrt(n.territoryCount) * 0.68));
      ctx.font = `700 ${fontSize}px "Spectral", "Hiragino Mincho ProN", "Yu Mincho", serif`;
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = this.nightMode
        ? 'rgba(16, 13, 10, 0.94)'
        : isFocused
          ? 'rgba(255, 247, 214, 0.96)'
          : 'rgba(248, 240, 222, 0.88)';
      ctx.fillStyle = this.nightMode
        ? isFocused
          ? '#e0cba4'
          : '#cbb38a'
        : isFocused
          ? '#1f1207'
          : n.borderColor;
      ctx.strokeText(n.name, n.centroidX, n.centroidY - 22);
      ctx.fillText(n.name, n.centroidX, n.centroidY - 22);

      // Subtle era badge under name if golden age, war, international coalition, or subjugated
      if (
        n.eraStatus === '黄金期' ||
        n.eraStatus === '戦乱' ||
        n.eraStatus === '共闘' ||
        n.eraStatus === '支配下'
      ) {
        ctx.font = '700 11px "Hiragino Kaku Gothic ProN", sans-serif';
        ctx.lineWidth = 3;
        ctx.strokeStyle = this.nightMode ? 'rgba(16, 13, 10, 0.92)' : 'rgba(252, 246, 232, 0.9)';
        ctx.fillStyle = this.nightMode
          ? n.eraStatus === '黄金期'
            ? '#c49d56'
            : n.eraStatus === '共闘'
              ? '#5d9e96'
              : n.eraStatus === '支配下'
                ? '#c478b8'
                : '#c2685b'
          : n.eraStatus === '黄金期'
            ? '#9c6e18'
            : n.eraStatus === '共闘'
              ? '#1f6e6a'
              : n.eraStatus === '支配下'
                ? '#7a2255'
                : '#a63429';
        const tag =
          n.eraStatus === '黄金期'
            ? '✦ 黄金期'
            : n.eraStatus === '共闘'
              ? '⚑ 国際共闘'
              : n.eraStatus === '支配下'
                ? '⛓ 支配下'
                : '⚔ 戦乱';
        ctx.strokeText(tag, n.centroidX, n.centroidY - 4);
        ctx.fillText(tag, n.centroidX, n.centroidY - 4);
      }

      // Active Prohibition badge (魔法禁止 / 科学禁止 / 戦争禁止 / 芸術文化禁止)
      if (n.activeProhibition) {
        const p = n.activeProhibition;
        const hasEraTag =
          n.eraStatus === '黄金期' ||
          n.eraStatus === '戦乱' ||
          n.eraStatus === '共闘' ||
          n.eraStatus === '支配下';
        const tagY = hasEraTag ? n.centroidY + 11 : n.centroidY - 4;
        ctx.font = '700 10.5px "Hiragino Kaku Gothic ProN", sans-serif';
        ctx.lineWidth = 3;
        ctx.strokeStyle = this.nightMode ? 'rgba(16, 13, 10, 0.94)' : 'rgba(252, 246, 232, 0.94)';
        ctx.fillStyle = this.nightMode ? '#e5a4d4' : p.color;
        const pTag = `${p.icon} ${p.shortLabel}`;
        ctx.strokeText(pTag, n.centroidX, tagY);
        ctx.fillText(pTag, n.centroidX, tagY);
      }
    }
    ctx.restore();
  }

  private drawGlobalCrisis(ctx: CanvasRenderingContext2D, sim: WorldSimulation): void {
    const crisis = sim.activeCrisis;
    if (!crisis) return;

    const ex = crisis.epicenterX;
    const ey = crisis.epicenterY;
    const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 3.2);
    const spreadR = Math.max(32, crisis.spreadRadius);

    ctx.save();

    // 1. Organic spreading threat zone covering affected terrain & nations
    const zoneGrad = ctx.createRadialGradient(ex, ey, Math.max(8, spreadR * 0.12), ex, ey, spreadR);
    const alphaScale = this.nightMode ? 0.58 : 1.0;
    const cHex = crisis.color;
    zoneGrad.addColorStop(0, `${cHex}58`);
    zoneGrad.addColorStop(0.55, `${cHex}30`);
    zoneGrad.addColorStop(0.86, `${cHex}18`);
    zoneGrad.addColorStop(1, `${cHex}00`);
    ctx.save();
    ctx.globalAlpha = alphaScale;
    ctx.fillStyle = zoneGrad;
    ctx.beginPath();
    ctx.arc(ex, ey, spreadR, 0, Math.PI * 2);
    ctx.fill();

    // Organic undulating outer frontier contour (creeping blight / miasma / incursion front)
    ctx.beginPath();
    const lobes = crisis.kind === 'alien_invasion' ? 8 : 28;
    for (let i = 0; i <= lobes; i++) {
      const ang = (i / lobes) * Math.PI * 2;
      const wobble =
        crisis.kind === 'alien_invasion'
          ? 0
          : Math.sin(ang * 5 + this.animTime * 1.4) * Math.min(12, spreadR * 0.055) +
            Math.cos(ang * 3 - this.animTime * 0.9) * Math.min(8, spreadR * 0.035);
      const r = spreadR * (0.94 + pulse * 0.03) + wobble;
      const px = ex + Math.cos(ang) * r;
      const py = ey + Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.setLineDash(crisis.kind === 'pandemic' ? [8, 6] : crisis.kind === 'alien_invasion' ? [14, 4] : [10, 6]);
    ctx.lineDashOffset = -this.animTime * 16;
    ctx.strokeStyle = cHex;
    ctx.globalAlpha = 0.65 * alphaScale;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Kind-specific subtle atmospheric details inside the spreading zone
    ctx.setLineDash([]);
    if (crisis.kind === 'pandemic') {
      // Drifting miasma spore rings
      for (let i = 0; i < 4; i++) {
        const ang = i * 1.57 + this.animTime * 0.25;
        const dr = spreadR * (0.35 + (i % 2) * 0.25);
        ctx.fillStyle = `rgba(78, 122, 52, ${0.14 * alphaScale})`;
        ctx.beginPath();
        ctx.arc(ex + Math.cos(ang) * dr, ey + Math.sin(ang) * dr, spreadR * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (crisis.kind === 'alien_invasion') {
      // Geometric orbital scan rings
      ctx.strokeStyle = `rgba(37, 108, 138, ${0.38 * alphaScale})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(ex, ey, spreadR * 0.5, 0, Math.PI * 2);
      ctx.stroke();
    } else if (crisis.kind === 'astral_cataclysm') {
      // Shimmering dimensional cross-rift
      ctx.strokeStyle = `rgba(148, 104, 214, ${0.46 * alphaScale})`;
      ctx.lineWidth = 2.0;
      const rArm = spreadR * 0.45;
      ctx.beginPath();
      ctx.moveTo(ex - rArm, ey);
      ctx.lineTo(ex + rArm, ey);
      ctx.moveTo(ex, ey - rArm);
      ctx.lineTo(ex, ey + rArm);
      ctx.stroke();
    }
    ctx.restore();

    // 2a. Domination coercion tether arcs (during Temporary Domination / Subjugation)
    if (crisis.stage === 'domination' && crisis.subjugatedNationIds.length > 0) {
      const vassals = sim.nations.filter((n) => n.alive && crisis.subjugatedNationIds.includes(n.id));
      for (const n of vassals) {
        const mx = (ex + n.centroidX) * 0.5;
        const my = (ey + n.centroidY) * 0.5 - 32;

        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.quadraticCurveTo(mx, my, n.centroidX, n.centroidY);
        ctx.setLineDash([6, 5]);
        ctx.lineDashOffset = -this.animTime * 22;
        ctx.strokeStyle = crisis.color;
        ctx.globalAlpha = 0.82 * alphaScale;
        ctx.lineWidth = 3.0;
        ctx.stroke();

        // Outward coercion pulse orb from epicenter to subjugated nation
        const u = (this.animTime * 0.4 + (n.centroidX % 90) * 0.01) % 1;
        const inv = 1 - u;
        const px = inv * inv * ex + 2 * inv * u * mx + u * u * n.centroidX;
        const py = inv * inv * ey + 2 * inv * u * my + u * u * n.centroidY;
        ctx.setLineDash([]);
        ctx.fillStyle = '#2a0f24';
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f2c894';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // 2b. Coalition cooperation arcs (only shown once the global coalition has actually formed!)
    if ((crisis.stage === 'coalition' || crisis.stage === 'climax') && crisis.coalitionNationIds.length >= 2) {
      const coalition = sim.nations.filter((n) => n.alive && crisis.coalitionNationIds.includes(n.id));
      for (const n of coalition) {
        const mx = (n.centroidX + ex) * 0.5;
        const my = (n.centroidY + ey) * 0.5 - 38;

        ctx.beginPath();
        ctx.moveTo(n.centroidX, n.centroidY);
        ctx.quadraticCurveTo(mx, my, ex, ey);
        ctx.setLineDash([10, 6]);
        ctx.lineDashOffset = -this.animTime * 28;
        ctx.strokeStyle = 'rgba(42, 134, 128, 0.78)';
        ctx.lineWidth = 3.0;
        ctx.stroke();

        // Animated traveling aid/force dot along the coalition arc
        const u = (this.animTime * 0.45 + (n.centroidX % 100) * 0.01) % 1;
        const inv = 1 - u;
        const px = inv * inv * n.centroidX + 2 * inv * u * mx + u * u * ex;
        const py = inv * inv * n.centroidY + 2 * inv * u * my + u * u * ey;
        ctx.setLineDash([]);
        ctx.fillStyle = '#f8e6a8';
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1f6e6a';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }

    // 3. Rotating epicenter ring & emblem badge
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(-this.animTime * 0.85);
    ctx.setLineDash([10, 7]);
    ctx.strokeStyle = crisis.color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(0, 32 + pulse * 5), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.setLineDash([]);
    ctx.fillStyle = crisis.color;
    ctx.beginPath();
    ctx.arc(ex, ey, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = this.nightMode ? '#2b241d' : '#fdf4df';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.fillStyle = this.nightMode ? '#e6d4b5' : '#fffaf0';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(crisis.icon, ex, ey + 1);

    // Stage & threat label directly beneath the epicenter
    const stageTag =
      crisis.stage === 'outbreak'
        ? '発生・局地侵食'
        : crisis.stage === 'spreading'
          ? '拡大中・隣国波及'
          : crisis.stage === 'domination'
            ? '支配・服属期'
            : crisis.stage === 'coalition'
              ? '国際共闘・反撃中'
              : '決戦・封鎖進行';
    ctx.font = '700 12.5px "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.lineWidth = 4;
    ctx.strokeStyle = this.nightMode ? 'rgba(18, 15, 12, 0.94)' : 'rgba(255, 249, 236, 0.94)';
    ctx.fillStyle = this.nightMode ? '#d9a48c' : crisis.color;
    ctx.strokeText(`【${stageTag}】${crisis.threatName}`, ex, ey + 23);
    ctx.fillText(`【${stageTag}】${crisis.threatName}`, ex, ey + 23);

    const barW = 114;
    const barH = 6;
    const bx = ex - barW * 0.5;
    const by = ey + 41;
    const isContainment = crisis.stage === 'coalition' || crisis.stage === 'climax';
    const isDomination = crisis.stage === 'domination';
    const pct = isContainment || isDomination ? Math.min(100, crisis.progress) : Math.min(100, crisis.threatLevel);
    ctx.fillStyle = 'rgba(44, 30, 18, 0.72)';
    ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
    ctx.fillStyle = isContainment
      ? this.nightMode
        ? '#4a857e'
        : '#2f8a82'
      : isDomination
        ? this.nightMode
          ? '#a3568e'
          : '#7a2255'
        : crisis.color;
    ctx.fillRect(bx, by, (barW * pct) / 100, barH);

    ctx.restore();
  }

  private drawWorldWar(ctx: CanvasRenderingContext2D, sim: WorldSimulation): void {
    const ww = sim.activeWorldWar;
    if (!ww) return;

    const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 4.0);
    const alphaScale = this.nightMode ? 0.62 : 1.0;

    ctx.save();

    // Draw pulsing frontline battle zones across active theaters
    for (let i = 0; i < ww.frontlines.length; i++) {
      const f = ww.frontlines[i];
      const isLatest = i === ww.frontlines.length - 1;
      const r = (isLatest ? 34 : 22) + pulse * 8;
      const grad = ctx.createRadialGradient(f.x, f.y, 4, f.x, f.y, r);
      grad.addColorStop(0, `rgba(166, 52, 41, ${(isLatest ? 0.36 : 0.22) * alphaScale})`);
      grad.addColorStop(1, 'rgba(166, 52, 41, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(166, 52, 41, ${(isLatest ? 0.72 : 0.45) * alphaScale})`;
      ctx.lineWidth = isLatest ? 2.0 : 1.3;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(f.x, f.y, r * 0.75, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Spark / Primary theater emblem
    const ex = ww.epicenterX;
    const ey = ww.epicenterY;
    ctx.setLineDash([]);
    ctx.fillStyle = '#9e2e24';
    ctx.beginPath();
    ctx.arc(ex, ey, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = this.nightMode ? '#2b241d' : '#fdf4df';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#fff9eb';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ww.stage === 'spark' ? '🔥' : '⚔', ex, ey + 0.5);

    const stageLabel =
      ww.stage === 'spark'
        ? `大戦の火種：${ww.sparkCause}`
        : ww.stage === 'escalation'
          ? `戦火拡大中（参戦${ww.participantIds.length}か国）`
          : ww.stage === 'total_war'
            ? `世界大戦・総力戦（${ww.participantIds.length}か国）`
            : `世界大戦・決戦期（疲弊${Math.round(ww.warExhaustion)}%）`;
    ctx.font = '700 12px "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.lineWidth = 3.8;
    ctx.strokeStyle = this.nightMode ? 'rgba(18, 15, 12, 0.94)' : 'rgba(255, 249, 236, 0.94)';
    ctx.fillStyle = this.nightMode ? '#d98a7c' : '#9e2e24';
    ctx.strokeText(stageLabel, ex, ey + 18);
    ctx.fillText(stageLabel, ex, ey + 18);

    ctx.restore();
  }

  private drawRuins(ctx: CanvasRenderingContext2D, sim: WorldSimulation, focused: FocusTarget): void {
    if (sim.ruins.length === 0) return;
    ctx.save();
    for (const r of sim.ruins) {
      const isFocused = focused?.type === 'ruin' && focused.id === r.id;
      const isDungeon = r.siteKind === 'dungeon';
      const isLegendMonument = r.siteKind === 'legend_monument';
      const isLegendRuin = r.siteKind === 'legend_ruin';
      const isLegend = isLegendMonument || isLegendRuin;
      const rx = r.x;
      const ry = r.y;

      // Subtle antique halo (luminous pulse for legend sites and unexcavated ruins/dungeons)
      if (!r.excavated || isLegendMonument) {
        const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 2.8 + r.gx);
        ctx.save();
        ctx.beginPath();
        ctx.arc(rx, ry, (isLegend ? 17 : 15) + pulse * 3.5, 0, Math.PI * 2);
        const alphaScale = this.nightMode ? 0.58 : 1.0;
        ctx.fillStyle = isLegendMonument
          ? `rgba(212, 166, 74, ${(0.22 + pulse * 0.16) * alphaScale})`
          : isLegendRuin
            ? `rgba(116, 86, 168, ${(0.22 + pulse * 0.15) * alphaScale})`
            : isDungeon
              ? `rgba(148, 108, 176, ${(0.18 + pulse * 0.14) * alphaScale})`
              : r.excavationProgress > 0
                ? `rgba(181, 134, 46, ${(0.22 + pulse * 0.16) * alphaScale})`
                : `rgba(148, 118, 78, ${(0.14 + pulse * 0.08) * alphaScale})`;
        ctx.fill();
        ctx.restore();
      }

      // Parchment atlas ruin / dungeon / legend medallion
      ctx.save();
      if (this.nightMode) {
        ctx.fillStyle = isLegendMonument
          ? 'rgba(46, 40, 26, 0.95)'
          : isLegendRuin
            ? 'rgba(38, 32, 48, 0.95)'
            : r.excavated
              ? 'rgba(36, 31, 26, 0.88)'
              : isDungeon
                ? 'rgba(42, 33, 48, 0.94)'
                : 'rgba(44, 37, 29, 0.94)';
        ctx.strokeStyle = isFocused
          ? '#e5be6a'
          : isLegendMonument
            ? '#d4a64a'
            : isLegendRuin
              ? '#a58bd1'
              : r.excavated
                ? '#70604c'
                : isDungeon
                  ? '#9b7eb5'
                  : '#9c7f52';
      } else {
        ctx.fillStyle = isLegendMonument
          ? 'rgba(252, 244, 218, 0.97)'
          : isLegendRuin
            ? 'rgba(240, 234, 248, 0.96)'
            : r.excavated
              ? 'rgba(232, 220, 196, 0.86)'
              : isDungeon
                ? 'rgba(242, 232, 248, 0.94)'
                : 'rgba(248, 238, 214, 0.95)';
        ctx.strokeStyle = isFocused
          ? '#b5862e'
          : isLegendMonument
            ? '#a6741e'
            : isLegendRuin
              ? '#5a4280'
              : r.excavated
                ? '#7c6a52'
                : isDungeon
                  ? '#5f4378'
                  : '#5e4326';
      }
      ctx.lineWidth = isFocused ? 2.6 : isLegend ? 2.0 : 1.6;
      const medRadius = isLegend ? 12.5 : 11.5;
      ctx.beginPath();
      ctx.arc(rx, ry, medRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Excavation progress arc around the medallion if actively being excavated
      if (!r.excavated && !isLegendMonument && r.excavationProgress > 0) {
        ctx.beginPath();
        ctx.strokeStyle = this.nightMode ? '#b8904c' : '#b5862e';
        ctx.lineWidth = 2.4;
        const startA = -Math.PI * 0.5;
        const endA = startA + (Math.PI * 2 * Math.min(100, r.excavationProgress)) / 100;
        ctx.arc(rx, ry, medRadius + 2.3, startA, endA);
        ctx.stroke();
      }

      if (isLegendMonument) {
        // Hand-inked mythic obelisk / star-stele silhouette
        ctx.fillStyle = this.nightMode ? '#e0bc6a' : '#8a5d14';
        ctx.fillRect(rx - 6.5, ry + 4.4, 13, 2);
        ctx.beginPath();
        ctx.moveTo(rx - 3.6, ry + 4.4);
        ctx.lineTo(rx - 2.4, ry - 4.2);
        ctx.lineTo(rx, ry - 7.4);
        ctx.lineTo(rx + 2.4, ry - 4.2);
        ctx.lineTo(rx + 3.6, ry + 4.4);
        ctx.closePath();
        ctx.fill();
        // Tiny star accent inside the stele
        ctx.fillStyle = this.nightMode ? '#2e2618' : '#fdf4df';
        ctx.beginPath();
        ctx.arc(rx, ry - 1.2, 1.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (isLegendRuin) {
        // Hand-inked mythic shrine / broken crescent arch silhouette
        ctx.fillStyle = this.nightMode
          ? r.excavated ? '#857896' : '#c6b0e8'
          : r.excavated ? '#705e82' : '#4d3670';
        ctx.fillRect(rx - 6.6, ry + 4.2, 13.2, 2);
        ctx.fillRect(rx - 5.2, ry - 3.2, 2.4, 7.4);
        ctx.fillRect(rx + 2.8, ry - 1.4, 2.4, 5.6);
        ctx.beginPath();
        ctx.moveTo(rx - 6.8, ry - 3.2);
        ctx.lineTo(rx + 1.4, ry - 6.2);
        ctx.lineTo(rx + 1.8, ry - 3.6);
        ctx.lineTo(rx - 5.8, ry - 2.2);
        ctx.closePath();
        ctx.fill();
        // Small mystic diamond floating above the ruined shrine
        ctx.beginPath();
        ctx.moveTo(rx + 0.5, ry - 2.6);
        ctx.lineTo(rx + 2.4, ry - 0.6);
        ctx.lineTo(rx + 0.5, ry + 1.4);
        ctx.lineTo(rx - 1.4, ry - 0.6);
        ctx.closePath();
        ctx.fill();
      } else if (isDungeon) {
        // Hand-inked mythic dungeon arched portal silhouette
        ctx.fillStyle = this.nightMode
          ? r.excavated ? '#7c6f60' : '#bfa6d4'
          : r.excavated ? '#7a6850' : '#4a3261';
        ctx.beginPath();
        ctx.arc(rx, ry - 0.5, 5.8, Math.PI, 0);
        ctx.lineTo(rx + 5.8, ry + 5.5);
        ctx.lineTo(rx + 2.8, ry + 5.5);
        ctx.lineTo(rx + 2.8, ry + 0.5);
        ctx.arc(rx, ry + 0.5, 2.8, 0, Math.PI, true);
        ctx.lineTo(rx - 2.8, ry + 5.5);
        ctx.lineTo(rx - 5.8, ry + 5.5);
        ctx.closePath();
        ctx.fill();
      } else {
        // Hand-inked 3-column classical ruin silhouette + cracked pediment
        ctx.fillStyle = this.nightMode
          ? r.excavated ? '#7c6f60' : '#cbb38a'
          : r.excavated ? '#7a6850' : '#4a3520';
        ctx.fillRect(rx - 6.5, ry + 4, 13, 2);
        ctx.fillRect(rx - 5.2, ry - 2.5, 2.2, 6.5);
        ctx.fillRect(rx - 1.1, ry - 2.5, 2.2, 6.5);
        ctx.fillRect(rx + 3.0, ry - 0.5, 2.2, 4.5);
        ctx.beginPath();
        ctx.moveTo(rx - 6.8, ry - 2.5);
        ctx.lineTo(rx - 0.5, ry - 6.5);
        ctx.lineTo(rx + 3.4, ry - 3.6);
        ctx.lineTo(rx + 2.2, ry - 2.5);
        ctx.closePath();
        ctx.fill();
      }

      // Small golden sparkle dot if unexcavated or standing legend monument
      if (!r.excavated || isLegendMonument) {
        ctx.fillStyle = isLegendRuin
          ? this.nightMode ? '#c8aef0' : '#7b52b8'
          : this.nightMode ? '#d4a64a' : '#d4a64a';
        ctx.beginPath();
        ctx.arc(rx + 8, ry - 8, isLegend ? 2.9 : 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Label when zoomed in or focused
      if (this.zoom > (isLegend ? 0.76 : 0.84) || isFocused) {
        ctx.save();
        ctx.font = '700 10.5px "Hiragino Kaku Gothic ProN", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.lineWidth = 3;
        ctx.strokeStyle = this.nightMode ? 'rgba(18, 15, 12, 0.92)' : 'rgba(250, 242, 224, 0.92)';
        ctx.fillStyle = isLegendMonument
          ? this.nightMode ? '#e6c57a' : '#8a5812'
          : isLegendRuin
            ? this.nightMode ? '#cbb4eb' : '#53357d'
            : this.nightMode
              ? r.excavated ? '#8f7d64' : isDungeon ? '#c8b0db' : '#d2bc96'
              : r.excavated ? '#6e5c45' : isDungeon ? '#553670' : '#5a3d1c';
        let text: string;
        if (isLegendMonument) {
          const shortName = r.name.length > 14 && !isFocused && this.zoom < 1.15 ? `${r.name.slice(0, 13)}…` : r.name;
          text = `✦ ${shortName}`;
        } else if (isLegendRuin) {
          const shortName = r.name.length > 14 && !isFocused && this.zoom < 1.15 ? `${r.name.slice(0, 13)}…` : r.name;
          text = `◈ ${shortName}`;
        } else {
          const shortLabel = isDungeon
            ? r.excavated ? '迷宮(済)' : '迷宮'
            : r.excavated ? '遺跡(済)' : '遺跡';
          text = isFocused || this.zoom > 1.2 || isDungeon ? r.name : `${shortLabel}・${r.formerNationName}`;
        }
        ctx.strokeText(text, rx, ry + (isLegend ? 15 : 14));
        ctx.fillText(text, rx, ry + (isLegend ? 15 : 14));
        ctx.restore();
      }
    }
    ctx.restore();
  }

  private drawExpeditions(ctx: CanvasRenderingContext2D, sim: WorldSimulation): void {
    ctx.save();
    for (const exp of sim.expeditions) {
      // Dotted expedition route line
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.lineDashOffset = -this.animTime * 18;
      ctx.strokeStyle = this.nightMode ? 'rgba(184, 144, 76, 0.45)' : 'rgba(138, 94, 28, 0.55)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(exp.startX, exp.startY);
      ctx.lineTo(exp.targetX, exp.targetY);
      ctx.stroke();
      ctx.restore();

      // Pulsing lantern ring when actively exploring inside a ruin/dungeon
      if (exp.phase === 'exploring') {
        const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 4.5);
        ctx.save();
        ctx.beginPath();
        ctx.arc(exp.x, exp.y, 16 + pulse * 5, 0, Math.PI * 2);
        ctx.strokeStyle = this.nightMode
          ? `rgba(196, 155, 86, ${0.42 + pulse * 0.2})`
          : `rgba(181, 134, 46, ${0.58 + pulse * 0.25})`;
        ctx.lineWidth = 2.0;
        ctx.stroke();
        ctx.restore();
      }

      // Expedition badge marker
      ctx.save();
      ctx.fillStyle = this.nightMode ? '#2b241c' : '#fcf4df';
      ctx.strokeStyle = this.nightMode ? '#c49b56' : exp.nationColor;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(exp.x, exp.y, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = this.nightMode ? '#dcc396' : '#4a3114';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🧭', exp.x, exp.y + 0.5);

      if (this.zoom > 0.72) {
        const tag = exp.phase === 'exploring' ? `探索中 ${Math.round(exp.progress)}%` : `${exp.nationName} 探索隊`;
        ctx.font = '700 10.5px "Hiragino Kaku Gothic ProN", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.lineWidth = 3;
        ctx.strokeStyle = this.nightMode ? 'rgba(18, 15, 12, 0.92)' : 'rgba(255, 250, 238, 0.92)';
        ctx.fillStyle = this.nightMode ? '#d8be8e' : '#5c3c16';
        ctx.strokeText(tag, exp.x, exp.y - 12);
        ctx.fillText(tag, exp.x, exp.y - 12);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  private drawSingularities(
    ctx: CanvasRenderingContext2D,
    sim: WorldSimulation,
    focused: FocusTarget
  ): void {
    if (sim.singularities.length === 0) return;
    ctx.save();
    for (const s of sim.singularities) {
      const isFocused = focused?.type === 'singularity' && focused.id === s.id;
      const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 2.6 + s.x * 0.03);
      const baseR = isFocused ? 14 : 11.5;

      // Pulsing anomaly aura ring
      ctx.save();
      const auraR = baseR + 6 + pulse * 5;
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = this.nightMode ? 0.42 + pulse * 0.22 : 0.34 + pulse * 0.22;
      ctx.lineWidth = isFocused ? 2.2 : 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(s.x, s.y, auraR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Diamond/compass parchment medallion
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.fillStyle = this.nightMode ? 'rgba(26, 20, 18, 0.92)' : 'rgba(252, 246, 232, 0.94)';
      ctx.strokeStyle = isFocused ? '#d4a64a' : s.color;
      ctx.lineWidth = isFocused ? 2.6 : 2.0;
      ctx.beginPath();
      ctx.moveTo(0, -baseR);
      ctx.lineTo(baseR, 0);
      ctx.lineTo(0, baseR);
      ctx.lineTo(-baseR, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner accent ring
      ctx.strokeStyle = this.nightMode ? 'rgba(220, 195, 150, 0.45)' : 'rgba(64, 44, 24, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.56, 0, Math.PI * 2);
      ctx.stroke();

      // Anomaly glyph
      ctx.font = `${isFocused ? 13 : 11}px "Hiragino Kaku Gothic ProN", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = this.nightMode ? '#f2e4c8' : s.color;
      ctx.fillText(s.icon, 0, 0.5);
      ctx.restore();

      // Label when focused or zoomed in
      if (isFocused || this.zoom >= 0.72) {
        ctx.save();
        ctx.font = '700 10.5px "Hiragino Kaku Gothic ProN", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.lineWidth = 3;
        ctx.strokeStyle = this.nightMode ? 'rgba(16, 13, 10, 0.94)' : 'rgba(252, 246, 232, 0.94)';
        ctx.fillStyle = this.nightMode ? '#e6cba0' : s.color;
        ctx.strokeText(`◈ ${s.name}`, s.x, s.y + baseR + 4);
        ctx.fillText(`◈ ${s.name}`, s.x, s.y + baseR + 4);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  private drawFocusReticle(ctx: CanvasRenderingContext2D, sim: WorldSimulation, focused: FocusTarget): void {
    if (!focused) return;
    let fx = 0;
    let fy = 0;
    let r = 34;

    if (focused.type === 'nation') {
      const n = sim.nations.find((x) => x.id === focused.id);
      if (!n || !n.alive) return;
      fx = n.centroidX;
      fy = n.centroidY;
      r = Math.max(42, Math.min(120, Math.sqrt(Math.max(0, n.territoryCount)) * 6));
    } else if (focused.type === 'person') {
      const p = sim.people.find((x) => x.id === focused.id);
      if (!p) return;
      fx = p.x;
      fy = p.y;
      r = 26;
    } else if (focused.type === 'ruin') {
      const ruin = sim.ruins.find((x) => x.id === focused.id);
      if (!ruin) return;
      fx = ruin.x;
      fy = ruin.y;
      r = 22;
    } else if (focused.type === 'megastructure') {
      const mega = sim.megastructures.find((x) => x.id === focused.id && x.status !== 'destroyed');
      if (!mega) return;
      fx = mega.x;
      fy = mega.y;
      r = 30;
    } else if (focused.type === 'singularity') {
      const sing = sim.singularities.find((x) => x.id === focused.id);
      if (!sing) return;
      fx = sing.x;
      fy = sing.y;
      r = 28;
    } else {
      return;
    }

    const safeR = Math.max(0, r);
    if (safeR <= 0) return;

    ctx.save();
    const rot = this.animTime * 0.7;
    ctx.translate(fx, fy);
    ctx.rotate(rot);
    ctx.setLineDash([10, 7]);
    ctx.strokeStyle = this.nightMode ? '#b8904c' : '#b5862e';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, safeR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  private drawNarrationSpotlight(
    ctx: CanvasRenderingContext2D,
    sim: WorldSimulation,
    spotlight: NarrationSpotlight
  ): void {
    let sx = spotlight.x;
    let sy = spotlight.y;
    let baseR = 34;

    if (spotlight.threatKind === 'global_crisis' && !sim.activeCrisis) {
      return;
    }
    if (spotlight.threatKind === 'world_war' && !sim.activeWorldWar) {
      return;
    }
    if (spotlight.expeditionId) {
      const exp = sim.expeditions.find((e) => e.id === spotlight.expeditionId);
      if (!exp) return;
      sx = exp.x;
      sy = exp.y;
      baseR = 26;
    }

    if (spotlight.target?.type === 'person') {
      const p = sim.people.find((x) => x.id === spotlight.target?.id);
      if (!p || !p.alive) return;
      sx = p.x;
      sy = p.y;
      baseR = 28;
    } else if (spotlight.target?.type === 'megastructure') {
      const m = sim.megastructures.find((x) => x.id === spotlight.target?.id && x.status !== 'destroyed');
      if (!m) return;
      sx = m.x;
      sy = m.y;
      baseR = 34;
    } else if (spotlight.target?.type === 'singularity') {
      const s = sim.singularities.find((x) => x.id === spotlight.target?.id);
      if (!s) return;
      sx = s.x;
      sy = s.y;
      baseR = 32;
    } else if (spotlight.target?.type === 'ruin') {
      const r = sim.ruins.find((x) => x.id === spotlight.target?.id);
      if (!r) return;
      sx = r.x;
      sy = r.y;
      baseR = 26;
    } else if (spotlight.target?.type === 'nation') {
      const n = sim.nations.find((x) => x.id === spotlight.target?.id);
      if (!n || !n.alive) return;
    } else if (spotlight.target?.type === 'city') {
      const c = sim.cities.find((x) => x.id === spotlight.target?.id);
      const n = c ? sim.nations.find((x) => x.id === c.nationId) : null;
      if (!c || !n || !n.alive) return;
    }

    const pulseT = (this.animTime * 0.65) % 1;
    const breath = 0.5 + 0.5 * Math.sin(this.animTime * 3.4);
    const accent = this.nightMode ? '#d4a95d' : spotlight.color || '#b5862e';

    ctx.save();

    // 1. Soft radial spotlight halo
    const haloR = baseR * 1.9 + breath * 6;
    const haloGrad = ctx.createRadialGradient(sx, sy, 4, sx, sy, haloR);
    if (this.nightMode) {
      haloGrad.addColorStop(0, 'rgba(214, 169, 93, 0.22)');
      haloGrad.addColorStop(0.55, 'rgba(184, 144, 76, 0.08)');
      haloGrad.addColorStop(1, 'rgba(184, 144, 76, 0)');
    } else {
      haloGrad.addColorStop(0, 'rgba(226, 178, 72, 0.28)');
      haloGrad.addColorStop(0.55, 'rgba(181, 134, 46, 0.11)');
      haloGrad.addColorStop(1, 'rgba(181, 134, 46, 0)');
    }
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(sx, sy, haloR, 0, Math.PI * 2);
    ctx.fill();

    // 2. Expanding rhythmic sonar wave ring
    const waveR = baseR * 0.85 + pulseT * (baseR * 1.65);
    ctx.save();
    ctx.globalAlpha = Math.max(0, (1 - pulseT) * (this.nightMode ? 0.65 : 0.78));
    ctx.strokeStyle = accent;
    ctx.lineWidth = Math.max(1.2, 3.0 * (1 - pulseT * 0.5));
    ctx.beginPath();
    ctx.arc(sx, sy, waveR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 3. Crisp rotating compass-style focus ring with 4 cardinal ticks
    ctx.save();
    ctx.translate(sx, sy);
    const ringR = baseR + breath * 2.5;
    ctx.strokeStyle = this.nightMode ? 'rgba(232, 198, 128, 0.88)' : accent;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, ringR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(-this.animTime * 0.45);
    ctx.strokeStyle = this.nightMode ? '#e6cc98' : '#785116';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI * 0.5) * i;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      ctx.beginPath();
      ctx.moveTo(cos * (ringR - 5), sin * (ringR - 5));
      ctx.lineTo(cos * (ringR + 7), sin * (ringR + 7));
      ctx.stroke();
    }
    ctx.restore();

    // 4. Concise parchment pill callout above the spotlight
    if (spotlight.label) {
      const text = `🔊 ${spotlight.label}`;
      ctx.save();
      ctx.font = '700 12px "Hiragino Kaku Gothic ProN", sans-serif';
      const metrics = ctx.measureText(text);
      const padX = 9;
      const pillW = metrics.width + padX * 2;
      const pillH = 22;
      const px = sx - pillW * 0.5;
      const py = sy - baseR - 32;

      ctx.fillStyle = this.nightMode ? 'rgba(26, 22, 18, 0.92)' : 'rgba(252, 245, 228, 0.94)';
      ctx.strokeStyle = this.nightMode ? '#b8904c' : accent;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(px, py, pillW, pillH, 11);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = this.nightMode ? '#e8d4ad' : '#2c1e12';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, sx, py + pillH * 0.5 + 0.5);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawEffects(ctx: CanvasRenderingContext2D, sim: WorldSimulation): void {
    ctx.save();
    for (const fx of sim.effects) {
      if (fx.maxAge <= 0) continue;
      const t = Math.max(0, Math.min(1, fx.age / fx.maxAge));
      const alpha = Math.max(0, 1 - t) * (this.nightMode ? 0.72 : 1.0);
      const radius = Math.max(0, 10 + t * Math.max(0, fx.maxRadius));

      if (radius > 0) {
        ctx.strokeStyle = this.nightMode ? '#b8904c' : fx.color;
        ctx.globalAlpha = alpha * 0.85;
        ctx.lineWidth = Math.max(0.5, (fx.kind === 'crisis' ? 3.8 : 2.5) * (1 - t * 0.45));
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, radius, 0, Math.PI * 2);
        ctx.stroke();

        if (fx.kind === 'crisis' || fx.kind === 'coalition') {
          const innerRadius = Math.max(0, radius * 0.65);
          if (innerRadius > 0) {
            ctx.globalAlpha = alpha * 0.55;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.arc(fx.x, fx.y, innerRadius, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }

      if (fx.label && t < 0.85) {
        ctx.globalAlpha = Math.min(1, alpha * 1.4);
        ctx.font = '700 13px "Hiragino Kaku Gothic ProN", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = this.nightMode ? 'rgba(18, 15, 12, 0.94)' : 'rgba(255, 250, 238, 0.94)';
        ctx.fillStyle = this.nightMode ? '#d8c096' : fx.color;
        ctx.strokeText(fx.label, fx.x, fx.y - 16 - t * 24);
        ctx.fillText(fx.label, fx.x, fx.y - 16 - t * 24);
      }
    }
    ctx.restore();
  }

  private drawScreenEffects(ctx: CanvasRenderingContext2D): void {
    const W = this.viewW;
    const H = this.viewH;
    const diag = Math.hypot(W, H);

    for (const fx of this.screenEffects) {
      const t = Math.max(0, Math.min(1, fx.age / fx.duration));
      const fadeIn = Math.min(1, t / 0.12);
      const fadeOut = Math.min(1, (1 - t) / 0.32);
      const env = Math.max(0, Math.min(fadeIn, fadeOut));

      ctx.save();

      if (fx.kind === 'cataclysm') {
        const ck = fx.cataclysmKind ?? 'meteor';
        const origin = this.worldToScreen(fx.worldX, fx.worldY);
        const ox = Math.max(-W * 0.15, Math.min(W * 1.15, origin.x));
        const oy = Math.max(-H * 0.15, Math.min(H * 1.15, origin.y));

        // 1. Atmospheric screen-wide flash (COMPLETELY SUPPRESSED in Night Mode so it never dazzles sleepers)
        if (!this.nightMode) {
          const flashAlpha =
            t < 0.35
              ? Math.sin((t / 0.35) * Math.PI) * (ck === 'nuke' ? 0.52 : ck === 'meteor' ? 0.38 : 0.28)
              : 0;
          if (flashAlpha > 0.005) {
            const flashColor =
              ck === 'nuke'
                ? `rgba(255, 245, 206, ${flashAlpha})`
                : ck === 'meteor' || ck === 'volcano'
                  ? `rgba(255, 168, 92, ${flashAlpha})`
                  : ck === 'grand_magic'
                    ? `rgba(188, 132, 255, ${flashAlpha})`
                    : ck === 'flood'
                      ? `rgba(120, 196, 224, ${flashAlpha})`
                      : `rgba(196, 164, 118, ${flashAlpha})`;
            ctx.fillStyle = flashColor;
            ctx.fillRect(0, 0, W, H);
          }
        }

        // 2. Expanding screen-space shockwave rings from the epicenter (softened in Night Mode)
        if (t < 0.72) {
          const wt = t / 0.72;
          const ringR = Math.max(12, wt * diag * 0.85);
          const ringScale = this.nightMode ? 0.32 : 1.0;
          ctx.save();
          ctx.strokeStyle = this.nightMode ? '#a8844c' : fx.color;
          ctx.globalAlpha = Math.max(0, (1 - wt) * 0.55 * ringScale);
          ctx.lineWidth = Math.max(1, 5.5 * (1 - wt));
          ctx.beginPath();
          ctx.arc(ox, oy, ringR, 0, Math.PI * 2);
          ctx.stroke();

          const ringR2 = Math.max(6, wt * diag * 0.58);
          ctx.globalAlpha = Math.max(0, (1 - wt) * 0.35 * ringScale);
          ctx.lineWidth = Math.max(0.8, 3 * (1 - wt));
          ctx.beginPath();
          ctx.arc(ox, oy, ringR2, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // 3. Cataclysm-tinted atmospheric vignette (very gentle dark amber in Night Mode)
        const vigGrad = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.22, W * 0.5, H * 0.5, diag * 0.62);
        const vigScale = this.nightMode ? 0.42 : 1.0;
        const tintRgba =
          ck === 'meteor' || ck === 'volcano'
            ? `rgba(148, 48, 18, ${0.34 * env * vigScale})`
            : ck === 'nuke'
              ? `rgba(128, 72, 26, ${0.36 * env * vigScale})`
              : ck === 'grand_magic'
                ? `rgba(98, 48, 138, ${0.32 * env * vigScale})`
                : ck === 'flood'
                  ? `rgba(28, 86, 124, ${0.32 * env * vigScale})`
                  : `rgba(112, 84, 48, ${0.3 * env * vigScale})`;
        vigGrad.addColorStop(0, 'rgba(0,0,0,0)');
        vigGrad.addColorStop(1, tintRgba);
        ctx.fillStyle = vigGrad;
        ctx.fillRect(0, 0, W, H);
      } else {
        // World Era Transition: gentle era-tinted vignette (no bright light-band sweep in Night Mode)
        const vigGrad = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.24, W * 0.5, H * 0.5, diag * 0.64);
        vigGrad.addColorStop(0, 'rgba(0,0,0,0)');
        vigGrad.addColorStop(1, this.nightMode ? 'rgba(92, 68, 36, 0.24)' : `${fx.color}55`);
        ctx.save();
        ctx.globalAlpha = env * (this.nightMode ? 0.55 : 0.85);
        ctx.fillStyle = vigGrad;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();

        // Sweeping golden parchment light band (suppressed in Night Mode to avoid bright glare)
        if (!this.nightMode && t < 0.78) {
          const st = t / 0.78;
          const bandX = -W * 0.25 + st * W * 1.5;
          const bandGrad = ctx.createLinearGradient(bandX - 180, 0, bandX + 180, 0);
          bandGrad.addColorStop(0, 'rgba(255, 244, 206, 0)');
          bandGrad.addColorStop(0.5, `rgba(255, 244, 206, ${0.22 * Math.sin(st * Math.PI)})`);
          bandGrad.addColorStop(1, 'rgba(255, 244, 206, 0)');
          ctx.fillStyle = bandGrad;
          ctx.fillRect(0, 0, W, H);
        }

        // Poetic, unobtrusive era watermark banner (always positioned safely below the top controller HUD, including on portrait screens)
        if (fx.label && env > 0.05) {
          let safeTop = 140;
          const topHudEl = document.querySelector<HTMLElement>('.hud-top-row');
          if (topHudEl) {
            const rect = topHudEl.getBoundingClientRect();
            if (rect.height > 0) safeTop = Math.max(safeTop, rect.bottom);
          }
          const crisisBannerEl = document.getElementById('crisis-banner');
          if (crisisBannerEl && crisisBannerEl.classList.contains('visible')) {
            const cRect = crisisBannerEl.getBoundingClientRect();
            if (cRect.height > 0) safeTop = Math.max(safeTop, cRect.bottom);
          }
          ctx.save();
          ctx.globalAlpha = env * (this.nightMode ? 0.78 : 0.92);
          // 時代開始・終焉バナーの文字サイズをUIの文字サイズ倍率に連動させる
          const baseFontSize = Math.min(22, Math.max(14, Math.round(W * 0.045)));
          let fontSize = Math.round(baseFontSize * this.uiFontScale);
          const fontFamily = '"Spectral", "Hiragino Mincho ProN", "Yu Mincho", serif';
          ctx.font = `700 ${fontSize}px ${fontFamily}`;
          const maxTextW = Math.max(180, W - 32);
          const measured = ctx.measureText(fx.label).width;
          if (measured > maxTextW && measured > 0) {
            fontSize = Math.max(12, Math.floor(fontSize * (maxTextW / measured)));
            ctx.font = `700 ${fontSize}px ${fontFamily}`;
          }
          const isPortrait = H > W;
          const minMargin = Math.max(38, Math.round(fontSize * 0.85));
          const preferredY = isPortrait
            ? Math.max(safeTop + minMargin, H * 0.42)
            : Math.max(safeTop + minMargin, Math.min(H * 0.32, 240));
          const bannerY = Math.min(H * 0.64, preferredY);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = Math.max(3.5, fontSize * 0.22);
          ctx.strokeStyle = this.nightMode ? 'rgba(16, 13, 10, 0.94)' : 'rgba(250, 242, 224, 0.94)';
          ctx.fillStyle = this.nightMode ? '#cbb082' : fx.color;
          ctx.strokeText(fx.label, W * 0.5, bannerY);
          ctx.fillText(fx.label, W * 0.5, bannerY);
          ctx.restore();
        }
      }

      // 4. Screen-space atmospheric particles (softened & warm-toned in Night Mode)
      const pAlphaScale = this.nightMode ? 0.34 : 1.0;
      for (const p of fx.particles) {
        const twinkle = 0.65 + 0.35 * Math.sin(this.animTime * 5 + p.phase);
        const pa = p.alpha * env * twinkle * pAlphaScale;
        if (pa <= 0.02) continue;

        const pColor = this.nightMode ? '#b5935c' : p.color;
        ctx.save();
        ctx.globalAlpha = pa;
        if (p.shape === 'streak') {
          ctx.strokeStyle = this.nightMode ? '#7c96a0' : p.color;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.vx * 0.045, p.y + p.vy * 0.045);
          ctx.stroke();
        } else if (p.shape === 'sparkle') {
          ctx.fillStyle = pColor;
          ctx.translate(p.x, p.y);
          ctx.rotate(this.animTime * 1.4 + p.phase);
          const s = p.size;
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.lineTo(s * 0.32, -s * 0.32);
          ctx.lineTo(s, 0);
          ctx.lineTo(s * 0.32, s * 0.32);
          ctx.lineTo(0, s);
          ctx.lineTo(-s * 0.32, s * 0.32);
          ctx.lineTo(-s, 0);
          ctx.lineTo(-s * 0.32, -s * 0.32);
          ctx.closePath();
          ctx.fill();
        } else if (p.shape === 'flake') {
          ctx.fillStyle = pColor;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.size, p.size * 0.62, p.phase + this.animTime * 0.6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = pColor;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.restore();
    }
  }
}

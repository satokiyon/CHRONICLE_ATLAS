import { createNoise2D } from 'simplex-noise';
import type { BiomeType, WorldMapData } from './types';

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GRID_W = 240;
const GRID_H = 150;
const CELL_SIZE = 10;
const WORLD_W = GRID_W * CELL_SIZE;
const WORLD_H = GRID_H * CELL_SIZE;

const SEA_LEVEL = 0.42;

const BIOME_COLORS: Record<BiomeType, [number, number, number]> = {
  deep_ocean: [152, 178, 186],
  shallow_ocean: [179, 200, 202],
  coast: [226, 214, 180],
  fertile_basin: [195, 210, 152],
  plains: [216, 210, 168],
  forest: [168, 189, 138],
  desert: [232, 208, 156],
  wasteland: [198, 181, 156],
  hills: [199, 184, 146],
  mountain: [166, 152, 132],
  snow_peak: [236, 232, 224],
};

function fbm(
  noise: (x: number, y: number) => number,
  x: number,
  y: number,
  octaves: number,
  lacunarity = 2.0,
  gain = 0.5
): number {
  let sum = 0;
  let amp = 1;
  let freq = 1;
  let maxAmp = 0;
  for (let i = 0; i < octaves; i++) {
    sum += noise(x * freq, y * freq) * amp;
    maxAmp += amp;
    amp *= gain;
    freq *= lacunarity;
  }
  return sum / maxAmp;
}

function ridged(
  noise: (x: number, y: number) => number,
  x: number,
  y: number,
  octaves: number
): number {
  let sum = 0;
  let amp = 1;
  let freq = 1;
  let maxAmp = 0;
  for (let i = 0; i < octaves; i++) {
    const n = 1 - Math.abs(noise(x * freq, y * freq));
    sum += n * n * amp;
    maxAmp += amp;
    amp *= 0.5;
    freq *= 2.1;
  }
  return sum / maxAmp;
}

export function generateWorldMap(
  seed: number,
  parchmentImg: HTMLImageElement | null
): WorldMapData {
  const rng = mulberry32(seed);
  const elevNoise = createNoise2D(mulberry32(seed ^ 0x13579bdf));
  const ridgeNoise = createNoise2D(mulberry32(seed ^ 0x2468ace1));
  const moistNoise = createNoise2D(mulberry32(seed ^ 0x9e3779b9));
  const tempNoise = createNoise2D(mulberry32(seed ^ 0x7f4a7c15));
  const warpNoise = createNoise2D(mulberry32(seed ^ 0x517cc1b7));

  const total = GRID_W * GRID_H;
  const elevation = new Float32Array(total);
  const moisture = new Float32Array(total);
  const temperature = new Float32Array(total);
  const riverFlow = new Float32Array(total);
  const biomes: BiomeType[] = new Array(total);
  const owner = new Int16Array(total).fill(-1);

  // Choose 2 to 4 continental centers so every world has distinct landmasses
  const continentCount = 2 + Math.floor(rng() * 3);
  const centers: Array<{ cx: number; cy: number; rx: number; ry: number; weight: number }> = [];
  for (let i = 0; i < continentCount; i++) {
    centers.push({
      cx: 0.2 + rng() * 0.6,
      cy: 0.22 + rng() * 0.56,
      rx: 0.16 + rng() * 0.18,
      ry: 0.16 + rng() * 0.2,
      weight: 0.68 + rng() * 0.25,
    });
  }

  // Pass 1: Elevation, moisture, temperature
  for (let gy = 0; gy < GRID_H; gy++) {
    const ny = gy / GRID_H;
    const latDist = Math.abs(ny - 0.5) * 2; // 0 at equator, 1 at poles
    for (let gx = 0; gx < GRID_W; gx++) {
      const nx = gx / GRID_W;
      const idx = gy * GRID_W + gx;

      // Domain warp for organic coastlines
      const wx = nx + warpNoise(nx * 2.5, ny * 2.5) * 0.06;
      const wy = ny + warpNoise(nx * 2.5 + 17.3, ny * 2.5 - 9.1) * 0.06;

      // Continental mask from blob centers
      let contMask = 0;
      for (const c of centers) {
        const dx = (wx - c.cx) / c.rx;
        const dy = (wy - c.cy) / c.ry;
        const d2 = dx * dx + dy * dy;
        const val = Math.exp(-d2 * 1.15) * c.weight;
        if (val > contMask) contMask = val;
      }

      // Edge falloff so oceans frame the atlas
      const edgeX = Math.min(nx, 1 - nx) / 0.11;
      const edgeY = Math.min(ny, 1 - ny) / 0.11;
      const edgeFade = Math.min(1, edgeX, edgeY);

      const baseNoise = (fbm(elevNoise, wx * 3.8, wy * 3.8, 5) + 1) * 0.5;
      const ridge = ridged(ridgeNoise, wx * 4.4, wy * 4.4, 4);

      let e = (baseNoise * 0.58 + contMask * 0.56) * (0.28 + 0.72 * edgeFade);
      if (e > SEA_LEVEL + 0.08) {
        // Add mountain ranges on continental interiors
        const mBoost = Math.max(0, ridge - 0.48) * 0.72;
        e = Math.min(1, e + mBoost);
      }
      elevation[idx] = e;

      const mRaw = (fbm(moistNoise, nx * 3.2 + 5.1, ny * 3.2 - 3.7, 4) + 1) * 0.5;
      moisture[idx] = mRaw;

      const tRaw = 1 - latDist * 0.82 - Math.max(0, e - SEA_LEVEL) * 0.58 + tempNoise(nx * 3, ny * 3) * 0.12;
      temperature[idx] = Math.max(0, Math.min(1, tRaw));
    }
  }

  // Pass 2: Rain shadow (west-to-east prevailing winds dry out leeward side of mountains)
  for (let gy = 0; gy < GRID_H; gy++) {
    let shadow = 0;
    for (let gx = 0; gx < GRID_W; gx++) {
      const idx = gy * GRID_W + gx;
      const e = elevation[idx];
      if (e > 0.67) {
        shadow = Math.min(0.45, shadow + 0.12);
      } else if (e <= SEA_LEVEL) {
        shadow = Math.max(0, shadow - 0.08);
      } else {
        shadow = Math.max(0, shadow - 0.018);
      }
      moisture[idx] = Math.max(0, Math.min(1, moisture[idx] - shadow));
    }
  }

  // Pass 3: Carve coherent rivers from highlands/mountains down to the ocean
  const springCandidates: Array<{ gx: number; gy: number; e: number }> = [];
  for (let gy = 8; gy < GRID_H - 8; gy += 2) {
    for (let gx = 8; gx < GRID_W - 8; gx += 2) {
      const idx = gy * GRID_W + gx;
      const e = elevation[idx];
      if (e > 0.62 && e < 0.88 && moisture[idx] > 0.36) {
        springCandidates.push({ gx, gy, e });
      }
    }
  }

  // Shuffle candidates deterministically
  for (let i = springCandidates.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = springCandidates[i];
    springCandidates[i] = springCandidates[j];
    springCandidates[j] = tmp;
  }

  const rivers: Array<Array<{ gx: number; gy: number }>> = [];
  const targetRivers = 22;
  const springUsed: Array<{ gx: number; gy: number }> = [];

  for (const cand of springCandidates) {
    if (rivers.length >= targetRivers) break;
    if (springUsed.some((s) => Math.hypot(s.gx - cand.gx, s.gy - cand.gy) < 14)) continue;

    const path: Array<{ gx: number; gy: number }> = [];
    const visited = new Set<number>();
    let cx = cand.gx;
    let cy = cand.gy;
    let reachedSea = false;

    for (let step = 0; step < 260; step++) {
      const cIdx = cy * GRID_W + cx;
      path.push({ gx: cx, gy: cy });
      visited.add(cIdx);

      if (elevation[cIdx] <= SEA_LEVEL) {
        reachedSea = true;
        break;
      }

      // Find lowest neighbor (8-connected)
      let bestX = -1;
      let bestY = -1;
      let bestScore = Infinity;

      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 1 || nx >= GRID_W - 1 || ny < 1 || ny >= GRID_H - 1) continue;
          const nIdx = ny * GRID_W + nx;
          if (visited.has(nIdx)) continue;
          // Prefer merging with existing rivers slightly and flowing downhill
          const mergeBonus = riverFlow[nIdx] > 0 ? -0.025 : 0;
          const score = elevation[nIdx] + mergeBonus + rng() * 0.004;
          if (score < bestScore) {
            bestScore = score;
            bestX = nx;
            bestY = ny;
          }
        }
      }

      if (bestX === -1) break;
      // Gently carve if trapped in tiny local pit
      const nextIdx = bestY * GRID_W + bestX;
      if (elevation[nextIdx] >= elevation[cIdx]) {
        elevation[nextIdx] = Math.max(SEA_LEVEL - 0.01, elevation[cIdx] - 0.008);
      }
      cx = bestX;
      cy = bestY;
    }

    if (reachedSea && path.length >= 10) {
      springUsed.push({ gx: cand.gx, gy: cand.gy });
      rivers.push(path);
      for (let i = 0; i < path.length; i++) {
        const p = path[i];
        const idx = p.gy * GRID_W + p.gx;
        const flowGain = 0.2 + (i / path.length) * 1.4;
        riverFlow[idx] += flowGain;
        // Enrich moisture in river valley
        for (let dy = -3; dy <= 3; dy++) {
          for (let dx = -3; dx <= 3; dx++) {
            const rx = p.gx + dx;
            const ry = p.gy + dy;
            if (rx >= 0 && rx < GRID_W && ry >= 0 && ry < GRID_H) {
              const dist = Math.hypot(dx, dy);
              if (dist <= 3.2) {
                const rIdx = ry * GRID_W + rx;
                moisture[rIdx] = Math.min(1, moisture[rIdx] + (1 - dist / 3.5) * 0.24);
              }
            }
          }
        }
      }
    }
  }

  // Pass 4: Assign coherent biomes & find prime fertile river basin cradle spots
  const fertileSpots: Array<{ gx: number; gy: number; score: number }> = [];

  for (let gy = 0; gy < GRID_H; gy++) {
    for (let gx = 0; gx < GRID_W; gx++) {
      const idx = gy * GRID_W + gx;
      const e = elevation[idx];
      const m = moisture[idx];
      const t = temperature[idx];
      const rf = riverFlow[idx];

      let biome: BiomeType;
      if (e <= SEA_LEVEL - 0.07) {
        biome = 'deep_ocean';
      } else if (e <= SEA_LEVEL) {
        biome = 'shallow_ocean';
      } else if (e > 0.81) {
        biome = 'snow_peak';
      } else if (e > 0.71) {
        biome = 'mountain';
      } else if (e > 0.62) {
        biome = 'hills';
      } else if (e <= SEA_LEVEL + 0.024 && rf < 0.2) {
        biome = 'coast';
      } else {
        // Check nearby river for fertile basin
        let nearRiver = rf > 0;
        if (!nearRiver) {
          for (let dy = -2; dy <= 2 && !nearRiver; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
              const rx = gx + dx;
              const ry = gy + dy;
              if (rx >= 0 && rx < GRID_W && ry >= 0 && ry < GRID_H) {
                if (riverFlow[ry * GRID_W + rx] > 0.35) {
                  nearRiver = true;
                  break;
                }
              }
            }
          }
        }

        if (nearRiver && e < 0.61) {
          biome = 'fertile_basin';
        } else if (m < 0.27 && t > 0.52) {
          biome = 'desert';
        } else if (m < 0.31 && t <= 0.52) {
          biome = 'wasteland';
        } else if (m > 0.56) {
          biome = 'forest';
        } else {
          biome = 'plains';
        }
      }
      biomes[idx] = biome;

      // Score potential civilization cradles (heavily favors major rivers & fertile basins)
      if (
        gx > 12 &&
        gx < GRID_W - 12 &&
        gy > 12 &&
        gy < GRID_H - 12 &&
        (biome === 'fertile_basin' || biome === 'plains' || biome === 'coast')
      ) {
        let score = 0;
        if (biome === 'fertile_basin') score += 5.0;
        else if (biome === 'plains') score += 1.6;
        else if (biome === 'coast') score += 2.2;
        score += Math.min(4, rf * 2.5);
        // Bonus for nearby river cells
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const nIdx = (gy + dy) * GRID_W + (gx + dx);
            if (riverFlow[nIdx] > 0.3) score += 0.35;
            if (elevation[nIdx] <= SEA_LEVEL) score += 0.12; // coastal trade bonus
          }
        }
        if (score >= 4.2) {
          fertileSpots.push({ gx, gy, score });
        }
      }
    }
  }

  fertileSpots.sort((a, b) => b.score - a.score);

  const terrainCanvas = renderParchmentTerrain(
    seed,
    elevation,
    riverFlow,
    biomes,
    rivers,
    parchmentImg
  );

  return {
    seed,
    gridW: GRID_W,
    gridH: GRID_H,
    cellSize: CELL_SIZE,
    worldW: WORLD_W,
    worldH: WORLD_H,
    elevation,
    moisture,
    temperature,
    riverFlow,
    biomes,
    owner,
    rivers,
    fertileSpots,
    terrainCanvas,
    terrainPatches: [],
  };
}

function renderParchmentTerrain(
  seed: number,
  elevation: Float32Array,
  _riverFlow: Float32Array,
  biomes: BiomeType[],
  rivers: Array<Array<{ gx: number; gy: number }>>,
  parchmentImg: HTMLImageElement | null
): HTMLCanvasElement {
  const rng = mulberry32(seed ^ 0xabcdef12);
  const canvas = document.createElement('canvas');
  canvas.width = WORLD_W;
  canvas.height = WORLD_H;
  const ctx = canvas.getContext('2d')!;

  // 1. Render smooth biome pixel map on a grid-sized offscreen canvas then upscale smoothly
  const smallCanvas = document.createElement('canvas');
  smallCanvas.width = GRID_W;
  smallCanvas.height = GRID_H;
  const sCtx = smallCanvas.getContext('2d')!;
  const imgData = sCtx.createImageData(GRID_W, GRID_H);
  const data = imgData.data;

  for (let gy = 0; gy < GRID_H; gy++) {
    for (let gx = 0; gx < GRID_W; gx++) {
      const idx = gy * GRID_W + gx;
      const e = elevation[idx];
      const base = BIOME_COLORS[biomes[idx]];

      // Subtle hillshade from NW light source
      let shade = 0;
      if (e > SEA_LEVEL && gx > 0 && gy > 0) {
        const dx = elevation[idx] - elevation[idx - 1];
        const dy = elevation[idx] - elevation[idx - GRID_W];
        shade = (dx + dy) * 95;
      } else if (e <= SEA_LEVEL) {
        // Depth tinting
        shade = (e - SEA_LEVEL) * 85;
      }

      const p = idx * 4;
      data[p] = Math.max(0, Math.min(255, base[0] + shade));
      data[p + 1] = Math.max(0, Math.min(255, base[1] + shade));
      data[p + 2] = Math.max(0, Math.min(255, base[2] + shade * 0.85));
      data[p + 3] = 255;
    }
  }
  sCtx.putImageData(imgData, 0, 0);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(smallCanvas, 0, 0, WORLD_W, WORLD_H);
  smallCanvas.width = 0;
  smallCanvas.height = 0;

  // 2. Blend seamless parchment paper texture across the whole map
  if (parchmentImg && parchmentImg.complete && parchmentImg.naturalWidth > 0) {
    const pattern = ctx.createPattern(parchmentImg, 'repeat');
    if (pattern) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
      ctx.restore();
    }
  }

  // 3. Subtle cartographic graticule (latitude / longitude lines) in ocean & parchment
  ctx.save();
  ctx.strokeStyle = 'rgba(92, 68, 42, 0.11)';
  ctx.lineWidth = 1;
  for (let x = 200; x < WORLD_W; x += 200) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, WORLD_H);
    ctx.stroke();
  }
  for (let y = 200; y < WORLD_H; y += 200) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WORLD_W, y);
    ctx.stroke();
  }
  ctx.restore();

  // 4. Smooth hand-drawn coastlines & coastal water contour using Marching Squares
  const drawElevationContour = (level: number, strokeStyle: string, lineWidth: number) => {
    ctx.save();
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();

    const interp = (v1: number, v2: number) => {
      const denom = v2 - v1;
      if (Math.abs(denom) < 1e-5) return 0.5;
      return Math.max(0, Math.min(1, (level - v1) / denom));
    };

    for (let gy = 0; gy < GRID_H - 1; gy++) {
      for (let gx = 0; gx < GRID_W - 1; gx++) {
        const tl = elevation[gy * GRID_W + gx];
        const tr = elevation[gy * GRID_W + gx + 1];
        const br = elevation[(gy + 1) * GRID_W + gx + 1];
        const bl = elevation[(gy + 1) * GRID_W + gx];

        const mask =
          (tl > level ? 8 : 0) |
          (tr > level ? 4 : 0) |
          (br > level ? 2 : 0) |
          (bl > level ? 1 : 0);
        if (mask === 0 || mask === 15) continue;

        const px = gx * CELL_SIZE;
        const py = gy * CELL_SIZE;
        const top: [number, number] = [px + interp(tl, tr) * CELL_SIZE, py];
        const right: [number, number] = [px + CELL_SIZE, py + interp(tr, br) * CELL_SIZE];
        const bottom: [number, number] = [px + interp(bl, br) * CELL_SIZE, py + CELL_SIZE];
        const left: [number, number] = [px, py + interp(tl, bl) * CELL_SIZE];

        const seg = (a: [number, number], b: [number, number]) => {
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
        };

        switch (mask) {
          case 1: case 14: seg(left, bottom); break;
          case 2: case 13: seg(bottom, right); break;
          case 3: case 12: seg(left, right); break;
          case 4: case 11: seg(top, right); break;
          case 5: seg(left, top); seg(bottom, right); break;
          case 6: case 9: seg(top, bottom); break;
          case 7: case 8: seg(left, top); break;
          case 10: seg(top, right); seg(left, bottom); break;
        }
      }
    }
    ctx.stroke();
    ctx.restore();
  };

  // Vintage coastal water ripple contours (two subtle rings off the coast)
  drawElevationContour(SEA_LEVEL - 0.032, 'rgba(72, 106, 120, 0.22)', 1.2);
  drawElevationContour(SEA_LEVEL - 0.014, 'rgba(72, 106, 120, 0.34)', 1.4);
  // Crisp hand-inked sepia coastline
  drawElevationContour(SEA_LEVEL, 'rgba(64, 44, 24, 0.82)', 2.1);

  // 5. Winding blue-ink rivers (widening naturally from spring to delta)
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const path of rivers) {
    if (path.length < 2) continue;
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i];
      const b = path[i + 1];
      const ratio = i / path.length;
      const w = 1.6 + ratio * 3.8;
      // Subtle river bank highlight
      ctx.strokeStyle = 'rgba(235, 224, 195, 0.55)';
      ctx.lineWidth = w + 2.2;
      ctx.beginPath();
      ctx.moveTo(a.gx * CELL_SIZE + 5, a.gy * CELL_SIZE + 5);
      ctx.lineTo(b.gx * CELL_SIZE + 5, b.gy * CELL_SIZE + 5);
      ctx.stroke();

      // River ink line
      ctx.strokeStyle = 'rgba(72, 126, 152, 0.85)';
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(a.gx * CELL_SIZE + 5, a.gy * CELL_SIZE + 5);
      ctx.lineTo(b.gx * CELL_SIZE + 5, b.gy * CELL_SIZE + 5);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 6. Hand-drawn atlas cartography details (mountains, forests, dunes, wasteland cracks)
  ctx.save();
  for (let gy = 2; gy < GRID_H - 2; gy += 2) {
    for (let gx = 2; gx < GRID_W - 2; gx += 2) {
      const idx = gy * GRID_W + gx;
      const b = biomes[idx];
      const px = gx * CELL_SIZE + (rng() - 0.5) * 6;
      const py = gy * CELL_SIZE + (rng() - 0.5) * 6;

      if (b === 'mountain' || b === 'snow_peak') {
        const h = b === 'snow_peak' ? 14 : 10;
        const w = b === 'snow_peak' ? 11 : 9;
        // Shaded right slope
        ctx.fillStyle = b === 'snow_peak' ? 'rgba(244, 240, 232, 0.85)' : 'rgba(138, 122, 102, 0.55)';
        ctx.beginPath();
        ctx.moveTo(px, py - h);
        ctx.lineTo(px + w, py + 4);
        ctx.lineTo(px - w, py + 4);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(84, 66, 46, 0.28)';
        ctx.beginPath();
        ctx.moveTo(px, py - h);
        ctx.lineTo(px + w, py + 4);
        ctx.lineTo(px + 1, py + 4);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(66, 48, 30, 0.72)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(px - w, py + 4);
        ctx.lineTo(px, py - h);
        ctx.lineTo(px + w, py + 4);
        ctx.stroke();
      } else if (b === 'hills' && rng() < 0.42) {
        ctx.strokeStyle = 'rgba(98, 76, 48, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(px, py + 4, 7, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      } else if (b === 'forest' && rng() < 0.52) {
        // Tiny hand-drawn pine/canopy tuft
        ctx.fillStyle = 'rgba(72, 106, 62, 0.45)';
        ctx.beginPath();
        ctx.arc(px, py, 4.2, 0, Math.PI * 2);
        ctx.arc(px + 4, py + 1.5, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(48, 72, 40, 0.55)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(px, py, 4.2, Math.PI * 0.9, Math.PI * 2.1);
        ctx.stroke();
      } else if (b === 'desert' && rng() < 0.32) {
        // Soft sand dune wave
        ctx.strokeStyle = 'rgba(156, 118, 62, 0.45)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(px - 7, py);
        ctx.quadraticCurveTo(px, py - 4, px + 7, py);
        ctx.stroke();
      } else if (b === 'wasteland' && rng() < 0.25) {
        // Cracked earth mark
        ctx.strokeStyle = 'rgba(110, 86, 60, 0.38)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px - 4, py - 2);
        ctx.lineTo(px, py + 1);
        ctx.lineTo(px + 5, py - 1);
        ctx.stroke();
      }
    }
  }
  ctx.restore();

  // 7. Subtle decorative atlas border frame
  ctx.save();
  ctx.strokeStyle = 'rgba(74, 52, 30, 0.45)';
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, WORLD_W - 24, WORLD_H - 24);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(20, 20, WORLD_W - 40, WORLD_H - 40);
  ctx.restore();

  return canvas;
}

export type TerrainCataclysmVisual =
  | 'meteor'
  | 'nuke'
  | 'grand_magic_forest'
  | 'grand_magic_lake'
  | 'grand_magic_mountain'
  | 'flood'
  | 'volcano'
  | 'earthquake'
  | 'great_freeze'
  | 'mega_drought'
  | 'magnetic_storm'
  | 'mana_maelstrom'
  | 'miasma_eruption'
  | 'crisis_blight'
  | 'crisis_scorch'
  | 'crisis_astral'
  | 'war_scar';

/**
 * Rebuilds map.terrainCanvas from scratch (preserving all recorded cataclysm/war-scar patches).
 * Used to recover seamlessly if the browser drops or clears the offscreen canvas GPU backing store.
 */
export function rebuildTerrainCanvas(
  map: WorldMapData,
  parchmentImg: HTMLImageElement | null
): HTMLCanvasElement {
  const prevCanvas = map.terrainCanvas;
  const freshCanvas = renderParchmentTerrain(
    map.seed,
    map.elevation,
    map.riverFlow,
    map.biomes,
    map.rivers,
    parchmentImg
  );
  map.terrainCanvas = freshCanvas;

  if (prevCanvas && prevCanvas !== freshCanvas) {
    prevCanvas.width = 0;
    prevCanvas.height = 0;
  }

  for (const p of map.terrainPatches) {
    repaintTerrainRegion(
      map,
      p.centerGx,
      p.centerGy,
      p.radiusCells,
      p.visual as TerrainCataclysmVisual,
      p.seed,
      false
    );
  }

  return freshCanvas;
}

/**
 * Visually repaints a circular region of map.terrainCanvas in parchment atlas style
 * after a terrain-altering cataclysm (meteor, nuke, grand magic, flood, volcano, earthquake).
 */
export function repaintTerrainRegion(
  map: WorldMapData,
  centerGx: number,
  centerGy: number,
  radiusCells: number,
  visual: TerrainCataclysmVisual,
  seed: number,
  recordPatch = true
): void {
  if (recordPatch) {
    map.terrainPatches.push({ centerGx, centerGy, radiusCells, visual, seed });
    if (map.terrainPatches.length > 240) {
      map.terrainPatches.shift();
    }
  }

  const { gridW, gridH, cellSize, biomes, elevation, terrainCanvas } = map;
  const ctx = terrainCanvas.getContext('2d');
  if (!ctx || (typeof ctx.isContextLost === 'function' && ctx.isContextLost())) return;

  const rng = mulberry32(seed ^ (centerGx * 73856093) ^ (centerGy * 19349663));
  const cx = (centerGx + 0.5) * cellSize;
  const cy = (centerGy + 0.5) * cellSize;
  const rPx = (radiusCells + 1.5) * cellSize;

  // 1. Paint updated biome colors into a small patch and composite smoothly
  const minGx = Math.max(0, Math.floor(centerGx - radiusCells - 2));
  const maxGx = Math.min(gridW - 1, Math.ceil(centerGx + radiusCells + 2));
  const minGy = Math.max(0, Math.floor(centerGy - radiusCells - 2));
  const maxGy = Math.min(gridH - 1, Math.ceil(centerGy + radiusCells + 2));
  const patchW = maxGx - minGx + 1;
  const patchH = maxGy - minGy + 1;
  if (patchW <= 0 || patchH <= 0) return;

  const patch = document.createElement('canvas');
  patch.width = patchW;
  patch.height = patchH;
  const pCtx = patch.getContext('2d')!;
  const imgData = pCtx.createImageData(patchW, patchH);
  const data = imgData.data;

  for (let py = 0; py < patchH; py++) {
    const gy = minGy + py;
    for (let px = 0; px < patchW; px++) {
      const gx = minGx + px;
      const idx = gy * gridW + gx;
      const base = BIOME_COLORS[biomes[idx]];
      const dist = Math.hypot(gx - centerGx, gy - centerGy);
      const alphaFactor = Math.max(0, Math.min(1, 1 - (dist - radiusCells * 0.72) / (radiusCells * 0.48 + 1)));

      let r = base[0];
      let g = base[1];
      let b = base[2];

      if (visual === 'nuke' && dist < radiusCells * 0.65) {
        r = Math.max(70, r - 48);
        g = Math.max(64, g - 46);
        b = Math.max(58, b - 40);
      } else if ((visual === 'meteor' || visual === 'volcano') && dist >= radiusCells * 0.35 && dist <= radiusCells * 0.95) {
        r = Math.max(82, r - 32);
        g = Math.max(74, g - 32);
        b = Math.max(66, b - 28);
      } else if (visual === 'grand_magic_forest' && dist < radiusCells * 0.85) {
        r = Math.max(80, r - 18);
        g = Math.min(235, g + 16);
        b = Math.min(210, b + 8);
      } else if (visual === 'crisis_blight' && dist < radiusCells * 0.9) {
        r = Math.max(84, r - 22);
        g = Math.max(88, g - 16);
        b = Math.max(70, b - 26);
      } else if (visual === 'crisis_scorch' && dist < radiusCells * 0.9) {
        r = Math.max(78, r - 34);
        g = Math.max(68, g - 36);
        b = Math.max(62, b - 34);
      } else if (visual === 'crisis_astral' && dist < radiusCells * 0.9) {
        r = Math.max(86, r - 14);
        g = Math.max(76, g - 28);
        b = Math.min(215, b + 14);
      } else if (visual === 'war_scar' && dist < radiusCells * 0.88) {
        r = Math.max(92, r - 24);
        g = Math.max(82, g - 26);
        b = Math.max(72, b - 24);
      } else if (visual === 'great_freeze' && dist < radiusCells * 0.92) {
        r = Math.min(242, r + 24);
        g = Math.min(244, g + 26);
        b = Math.min(250, b + 34);
      } else if (visual === 'mega_drought' && dist < radiusCells * 0.92) {
        r = Math.min(238, r + 18);
        g = Math.max(150, g - 4);
        b = Math.max(115, b - 28);
      } else if (visual === 'magnetic_storm' && dist < radiusCells * 0.9) {
        r = Math.max(96, r - 18);
        g = Math.min(220, g + 12);
        b = Math.min(235, b + 28);
      } else if (visual === 'mana_maelstrom' && dist < radiusCells * 0.9) {
        r = Math.min(216, r + 14);
        g = Math.max(122, g - 16);
        b = Math.min(232, b + 32);
      } else if (visual === 'miasma_eruption' && dist < radiusCells * 0.9) {
        r = Math.max(76, r - 38);
        g = Math.max(90, g - 24);
        b = Math.max(74, b - 34);
      }

      const p = (py * patchW + px) * 4;
      data[p] = r;
      data[p + 1] = g;
      data[p + 2] = b;
      data[p + 3] = Math.round(alphaFactor * 242);
    }
  }
  pCtx.putImageData(imgData, 0, 0);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(patch, minGx * cellSize, minGy * cellSize, patchW * cellSize, patchH * cellSize);
  patch.width = 0;
  patch.height = 0;

  // 2. Hand-inked parchment cartography details for the transformed terrain
  if (radiusCells <= 0) {
    ctx.restore();
    return;
  }
  if (visual === 'meteor' || visual === 'grand_magic_lake' || visual === 'flood') {
    const lakeR = Math.max(0, radiusCells * (visual === 'meteor' ? 0.52 : visual === 'flood' ? 0.68 : 0.72) * cellSize);
    if (lakeR > 0) {
      ctx.strokeStyle = 'rgba(64, 44, 24, 0.82)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(cx, cy, lakeR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(72, 106, 120, 0.42)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(0, lakeR * 0.74), 0, Math.PI * 2);
      ctx.stroke();
    }

    if (visual === 'meteor') {
      ctx.strokeStyle = 'rgba(76, 52, 32, 0.68)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 20; i++) {
        const ang = (i / 20) * Math.PI * 2 + rng() * 0.15;
        const r1 = lakeR + 4;
        const r2 = lakeR + 14 + rng() * 14;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
        ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
        ctx.stroke();
      }
    } else if (visual === 'flood') {
      // Soft marshland ripple lines around flooded basin
      ctx.strokeStyle = 'rgba(72, 126, 152, 0.48)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2 + rng() * 0.2;
        const d = lakeR + 6 + rng() * 14;
        const rx = cx + Math.cos(ang) * d;
        const ry = cy + Math.sin(ang) * d;
        ctx.beginPath();
        ctx.moveTo(rx - 6, ry);
        ctx.quadraticCurveTo(rx, ry - 3, rx + 6, ry);
        ctx.stroke();
      }
    }
  } else if (visual === 'nuke') {
    ctx.fillStyle = 'rgba(54, 44, 36, 0.34)';
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(0, radiusCells * 0.34 * cellSize), 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(92, 42, 30, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(0, radiusCells * 0.58 * cellSize), 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(0, radiusCells * 0.88 * cellSize), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = 'rgba(72, 52, 36, 0.55)';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 16; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = rng() * radiusCells * 0.75 * cellSize;
      const px = cx + Math.cos(ang) * dist;
      const py = cy + Math.sin(ang) * dist;
      ctx.beginPath();
      ctx.moveTo(px - 5, py - 2);
      ctx.lineTo(px, py + 2);
      ctx.lineTo(px + 6, py - 1);
      ctx.stroke();
    }
  } else if (visual === 'grand_magic_forest') {
    ctx.strokeStyle = 'rgba(138, 102, 178, 0.38)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(0, rPx * 0.75), 0, Math.PI * 2);
    ctx.stroke();

    for (let gy = minGy; gy <= maxGy; gy += 2) {
      for (let gx = minGx; gx <= maxGx; gx += 2) {
        if (Math.hypot(gx - centerGx, gy - centerGy) > radiusCells * 0.85) continue;
        const px = gx * cellSize + (rng() - 0.5) * 6;
        const py = gy * cellSize + (rng() - 0.5) * 6;
        ctx.fillStyle = 'rgba(56, 118, 72, 0.58)';
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.arc(px + 4, py + 1.5, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(34, 72, 46, 0.65)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(px, py, 5, Math.PI * 0.9, Math.PI * 2.1);
        ctx.stroke();
      }
    }
  } else if (visual === 'grand_magic_mountain' || visual === 'volcano') {
    for (let gy = minGy; gy <= maxGy; gy += 2) {
      for (let gx = minGx; gx <= maxGx; gx += 2) {
        const d = Math.hypot(gx - centerGx, gy - centerGy);
        if (d > radiusCells * (visual === 'volcano' ? 0.58 : 0.82)) continue;
        const idx = gy * gridW + gx;
        const isPeak = elevation[idx] > 0.8 || d < radiusCells * 0.35;
        const px = gx * cellSize + (rng() - 0.5) * 5;
        const py = gy * cellSize + (rng() - 0.5) * 5;
        const h = isPeak ? 15 : 10;
        const w = isPeak ? 12 : 9;
        ctx.fillStyle =
          visual === 'volcano'
            ? 'rgba(104, 82, 72, 0.78)'
            : isPeak
              ? 'rgba(244, 240, 234, 0.88)'
              : 'rgba(138, 122, 102, 0.65)';
        ctx.beginPath();
        ctx.moveTo(px, py - h);
        ctx.lineTo(px + w, py + 4);
        ctx.lineTo(px - w, py + 4);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(66, 48, 30, 0.8)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(px - w, py + 4);
        ctx.lineTo(px, py - h);
        ctx.lineTo(px + w, py + 4);
        ctx.stroke();
      }
    }
    if (visual === 'volcano') {
      // Glowing volcanic caldera at center
      ctx.fillStyle = 'rgba(196, 72, 34, 0.75)';
      ctx.beginPath();
      ctx.arc(cx, cy - 6, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(66, 32, 18, 0.85)';
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
  } else if (visual === 'earthquake') {
    // Jagged tectonic fault fissure + uplifted ridge line
    const angle = rng() * Math.PI;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const halfLen = radiusCells * 0.9 * cellSize;
    ctx.strokeStyle = 'rgba(62, 40, 22, 0.85)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    const steps = 10;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * 2 - 1;
      const jitter = (rng() - 0.5) * 14;
      const px = cx + dx * t * halfLen - dy * jitter;
      const py = cy + dy * t * halfLen + dx * jitter;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Small uplifted peaks along one side of the fault
    for (let i = -2; i <= 2; i++) {
      const px = cx + dx * i * 16 + dy * 14;
      const py = cy + dy * i * 16 - dx * 14;
      ctx.fillStyle = 'rgba(138, 122, 102, 0.68)';
      ctx.beginPath();
      ctx.moveTo(px, py - 10);
      ctx.lineTo(px + 9, py + 4);
      ctx.lineTo(px - 9, py + 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(66, 48, 30, 0.75)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  } else if (visual === 'great_freeze') {
    // Glacial frost ring and crystalline snow-peak marks
    ctx.strokeStyle = 'rgba(68, 124, 158, 0.52)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(0, rPx * 0.72), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = 'rgba(92, 146, 180, 0.62)';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 14; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = (0.12 + rng() * 0.68) * radiusCells * cellSize;
      const px = cx + Math.cos(ang) * dist;
      const py = cy + Math.sin(ang) * dist;
      ctx.beginPath();
      ctx.moveTo(px - 5, py);
      ctx.lineTo(px + 5, py);
      ctx.moveTo(px, py - 5);
      ctx.lineTo(px, py + 5);
      ctx.moveTo(px - 3.5, py - 3.5);
      ctx.lineTo(px + 3.5, py + 3.5);
      ctx.stroke();
    }
  } else if (visual === 'mega_drought') {
    // Parched salt-flat cracks and wind-swept dunes
    ctx.strokeStyle = 'rgba(150, 104, 46, 0.56)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 16; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = (0.1 + rng() * 0.74) * radiusCells * cellSize;
      const px = cx + Math.cos(ang) * dist;
      const py = cy + Math.sin(ang) * dist;
      ctx.beginPath();
      if (i % 2 === 0) {
        ctx.moveTo(px - 8, py);
        ctx.quadraticCurveTo(px, py - 4, px + 8, py);
      } else {
        ctx.moveTo(px - 5, py - 2);
        ctx.lineTo(px, py + 2);
        ctx.lineTo(px + 5, py - 1);
      }
      ctx.stroke();
    }
  } else if (visual === 'magnetic_storm') {
    // Concentric magnetic field contour rings
    ctx.strokeStyle = 'rgba(45, 127, 163, 0.52)';
    ctx.lineWidth = 1.3;
    ctx.setLineDash([7, 4]);
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(0, rPx * 0.45), 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(0, rPx * 0.76), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (visual === 'mana_maelstrom') {
    // Swirling arcane crystal rings
    ctx.strokeStyle = 'rgba(129, 66, 168, 0.52)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(0, rPx * 0.65), 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + rng() * 0.25;
      const dist = (0.2 + rng() * 0.6) * radiusCells * cellSize;
      const px = cx + Math.cos(ang) * dist;
      const py = cy + Math.sin(ang) * dist;
      ctx.fillStyle = 'rgba(138, 78, 186, 0.46)';
      ctx.beginPath();
      ctx.moveTo(px, py - 5);
      ctx.lineTo(px + 3.5, py);
      ctx.lineTo(px, py + 5);
      ctx.lineTo(px - 3.5, py);
      ctx.closePath();
      ctx.fill();
    }
  } else if (visual === 'miasma_eruption') {
    // Dark subterranean fissure and miasma rings
    ctx.fillStyle = 'rgba(48, 66, 38, 0.44)';
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(0, radiusCells * 0.3 * cellSize), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(58, 86, 44, 0.62)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(0, rPx * 0.68), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 12; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = (0.18 + rng() * 0.65) * radiusCells * cellSize;
      const px = cx + Math.cos(ang) * dist;
      const py = cy + Math.sin(ang) * dist;
      ctx.beginPath();
      ctx.moveTo(px - 5, py - 2);
      ctx.lineTo(px, py + 2);
      ctx.lineTo(px + 5, py - 2);
      ctx.stroke();
    }
  } else if (visual === 'crisis_blight' || visual === 'crisis_scorch' || visual === 'crisis_astral' || visual === 'war_scar') {
    // Subtle hand-inked parchment scar marks so the aftermath remains visible on the atlas
    const markCount = Math.max(6, Math.min(20, Math.round(radiusCells * 1.4)));
    ctx.strokeStyle =
      visual === 'crisis_astral'
        ? 'rgba(91, 54, 138, 0.42)'
        : visual === 'crisis_blight'
          ? 'rgba(72, 92, 48, 0.45)'
          : 'rgba(72, 48, 32, 0.48)';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < markCount; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = (0.15 + rng() * 0.72) * radiusCells * cellSize;
      const px = cx + Math.cos(ang) * dist;
      const py = cy + Math.sin(ang) * dist;
      ctx.beginPath();
      if (visual === 'crisis_astral') {
        // Tiny crystalline fracture star
        ctx.moveTo(px - 4, py);
        ctx.lineTo(px + 4, py);
        ctx.moveTo(px, py - 4);
        ctx.lineTo(px, py + 4);
      } else if (visual === 'war_scar') {
        // Subtle crossed battle/trench hash
        ctx.moveTo(px - 4, py - 2);
        ctx.lineTo(px + 4, py + 2);
        ctx.moveTo(px - 3, py + 2);
        ctx.lineTo(px + 3, py - 2);
      } else {
        // Cracked scorched earth hatch
        ctx.moveTo(px - 5, py - 1);
        ctx.lineTo(px, py + 2);
        ctx.lineTo(px + 5, py - 2);
      }
      ctx.stroke();
    }
  }

  ctx.restore();
}

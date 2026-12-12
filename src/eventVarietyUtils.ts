import type { Nation } from './types';

/** 各種イベントで国家へ適用するパラメータ変動 */
export interface EventStatDelta {
  tech?: number;
  magic?: number;
  culture?: number;
  military?: number;
  economy?: number;
  politics?: number;
  stability?: number;
}

/** 汎用イベントテンプレート定義（プレースホルダ `{a}`, `{b}`, `{n}` 等を展開） */
export interface CompactEventTemplate {
  id: string;
  title: string;
  desc: string;
  tag: string;
  effectLabel?: string;
  deltaA?: EventStatDelta;
  deltaB?: EventStatDelta;
}

/**
 * テンプレート文字列内のプレースホルダ（{a}, {b}, {n} など）を一括置換する。
 */
export function renderEventTemplate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (full, key: string) =>
    key in vars ? String(vars[key]) : full
  );
}

/**
 * 国家へパラメータ変動を安全にクランプ適用する。
 */
export function applyEventStatDelta(nation: Nation, delta?: EventStatDelta): void {
  if (!delta) return;
  if (delta.tech) nation.techLevel = Math.max(1, Math.min(999, nation.techLevel + delta.tech));
  if (delta.magic) nation.magicLevel = Math.max(1, Math.min(999, nation.magicLevel + delta.magic));
  if (delta.culture) nation.cultureLevel = Math.max(1, Math.min(999, nation.cultureLevel + delta.culture));
  if (delta.military) nation.militaryPower = Math.max(5, Math.min(999, nation.militaryPower + delta.military));
  if (delta.economy) nation.economyLevel = Math.max(5, Math.min(999, nation.economyLevel + delta.economy));
  if (delta.politics) nation.politicsLevel = Math.max(5, Math.min(999, nation.politicsLevel + delta.politics));
  if (delta.stability) nation.stability = Math.max(12, Math.min(98, nation.stability + delta.stability));
}

/**
 * パラメータ変動を朗読除外用の括弧表記（例: `経済 +6、文化 +4`）へ整形する。
 */
export function formatEventStatDeltaSummary(delta?: EventStatDelta): string {
  if (!delta) return '';
  const parts: string[] = [];
  const push = (label: string, val?: number) => {
    if (val && val !== 0) parts.push(`${label} ${val > 0 ? '+' : ''}${val}`);
  };
  push('科学', delta.tech);
  push('魔導', delta.magic);
  push('文化', delta.culture);
  push('軍事', delta.military);
  push('経済', delta.economy);
  push('政治', delta.politics);
  push('安定', delta.stability);
  return parts.join('、');
}

/**
 * サブ種別ごとに30パターンが一巡するまで同じパターンを二度出さないシャッフルバッグ。
 * 一巡後の再シャッフル時も、直前に出た要素が先頭に来ないよう境界回避を行う。
 */
export class EventShuffleBag {
  private readonly queues = new Map<string, number[]>();
  private readonly lastPicked = new Map<string, number>();

  public pick<T>(key: string, items: readonly T[], rng: () => number): T {
    if (items.length <= 1) return items[0];

    let queue = this.queues.get(key);
    if (!queue || queue.length === 0) {
      queue = Array.from({ length: items.length }, (_, i) => i);
      // Fisher-Yates シャッフル
      for (let i = queue.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const tmp = queue[i];
        queue[i] = queue[j];
        queue[j] = tmp;
      }
      // 直前の要素が新しい袋の先頭（popされる末尾）に来ないよう入れ替える
      const prev = this.lastPicked.get(key);
      if (prev !== undefined && queue[queue.length - 1] === prev && queue.length > 1) {
        const swapIdx = Math.floor(rng() * (queue.length - 1));
        const tmp = queue[queue.length - 1];
        queue[queue.length - 1] = queue[swapIdx];
        queue[swapIdx] = tmp;
      }
      this.queues.set(key, queue);
    }

    const idx = queue.pop()!;
    this.lastPicked.set(key, idx);
    return items[idx];
  }

  public clear(): void {
    this.queues.clear();
    this.lastPicked.clear();
  }
}

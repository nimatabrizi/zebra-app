/**
 * Aylık sıralama canvas hizalama grid’i.
 * 3 ayrı sistem kaydı (visual_adjustments / studio: siralama):
 *  - grid|award-single  → tek danışman Ödülünüz var
 *  - grid|rank-single   → tek danışman sıralama görseli
 *  - grid|award-team    → takım Ödülünüz var şeridi
 *
 * Giriş görselleri (studio: giris):
 *  - grid|giris → sabit 2 dikey + 2 yatay, her çizgi ayrı konum (%)
 */

export type AlignGridKind = 'award-single' | 'rank-single' | 'award-team';

export type AlignGrid = {
  /** Dikey çizgi sayısı (0–12) */
  v: number;
  /** Yatay çizgi sayısı (0–12) */
  h: number;
};

/** Giriş: 2 dikey + 2 yatay çizgi, her biri yüzde konum (0–100) */
export type GirisAlignGrid = {
  /** Dikey çizgiler sol → sağ */
  v: [number, number];
  /** Yatay çizgiler üst → alt */
  h: [number, number];
};

export const DEFAULT_ALIGN_GRID: AlignGrid = { v: 0, h: 0 };

/** Varsayılan üçte bir / üçte iki hizası */
export const DEFAULT_GIRIS_ALIGN_GRID: GirisAlignGrid = {
  v: [33, 67],
  h: [33, 67],
};

export const GIRIS_ALIGN_GRID_KEY = 'grid|giris';

export const ALIGN_GRID_LINE_MAX = 12;

export const ALIGN_GRID_LABELS: Record<AlignGridKind, string> = {
  'award-single': 'Tek danışman · Ödülünüz var',
  'rank-single': 'Tek danışman · Sıralama',
  'award-team': 'Takım · Ödülünüz var',
};

export function alignGridKey(kind: AlignGridKind) {
  return `grid|${kind}`;
}

export function normalizeAlignGrid(raw: unknown): AlignGrid {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_ALIGN_GRID };
  }
  const obj = raw as Record<string, unknown>;
  const clamp = (n: unknown) =>
    Math.max(0, Math.min(ALIGN_GRID_LINE_MAX, Math.round(Number(n) || 0)));
  return { v: clamp(obj.v), h: clamp(obj.h) };
}

function clampPercent(n: unknown, fallback: number) {
  const value = Number(n);
  if (!Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function readLinePair(
  raw: unknown,
  fallback: [number, number]
): [number, number] {
  if (Array.isArray(raw) && raw.length >= 2) {
    return [clampPercent(raw[0], fallback[0]), clampPercent(raw[1], fallback[1])];
  }
  return [...fallback];
}

/** Giriş: dört çizgi konumu bağımsız; eski ox/oy kayıtları varsayılana düşer. */
export function normalizeGirisAlignGrid(raw: unknown): GirisAlignGrid {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      v: [...DEFAULT_GIRIS_ALIGN_GRID.v],
      h: [...DEFAULT_GIRIS_ALIGN_GRID.h],
    };
  }
  const obj = raw as Record<string, unknown>;
  // Eski sayısal v/h (çizgi sayısı) veya ox/oy kaydı → varsayılan konumlar
  if (typeof obj.v === 'number' || typeof obj.h === 'number') {
    return {
      v: [...DEFAULT_GIRIS_ALIGN_GRID.v],
      h: [...DEFAULT_GIRIS_ALIGN_GRID.h],
    };
  }
  return {
    v: readLinePair(obj.v, DEFAULT_GIRIS_ALIGN_GRID.v),
    h: readLinePair(obj.h, DEFAULT_GIRIS_ALIGN_GRID.h),
  };
}

export function sameAlignGrid(a: AlignGrid, b: AlignGrid) {
  return a.v === b.v && a.h === b.h;
}

export function sameGirisAlignGrid(a: GirisAlignGrid, b: GirisAlignGrid) {
  return (
    a.v[0] === b.v[0] &&
    a.v[1] === b.v[1] &&
    a.h[0] === b.h[0] &&
    a.h[1] === b.h[1]
  );
}

/** Çeyrekte veya çift kişide grid yok; takım şeridi ayrı. */
export function resolveAlignGridKind(input: {
  periodKind: 'month' | 'quarter' | undefined;
  outputKind: 'award' | 'rank';
  isTeam?: boolean;
  peopleCount: number;
}): AlignGridKind | null {
  if (input.periodKind !== 'month') return null;
  if (input.isTeam) return 'award-team';
  if (input.peopleCount !== 1) return null;
  return input.outputKind === 'award' ? 'award-single' : 'rank-single';
}

/**
 * Kira artış oranları görseli (Kurumsal Tasarımlar).
 * Şablon 720×1280; başlık ve KONUT / TİCARİ tablo başlıkları şablona gömülü.
 * Yazılar örnek görselle piksel farkı ölçülerek hizalandı.
 */

import { RANK_FONTS, fillTracked, loadRankImage, trackedWidth } from './rankingVisuals';

export const RENT_CANVAS = { width: 720, height: 1280 } as const;
export const RENT_TEMPLATE_URL = '/templates/kurumsal/kira-artis.png';

const RATE_FONT = {
  family: 'Zebra Rent Rate',
  url: '/fonts/sertifika/zalando-expanded-bold.ttf',
} as const;

export const RENT_LAYOUT = {
  period: {
    centerX: 359,
    baseline: 302,
    size: 39,
    tracking: 0.25,
    color: '#41496C',
    maxWidth: 560,
  },
  rate: {
    /** Tablo hücre ortaları */
    konutX: 206.5,
    ticariX: 494.5,
    baseline: 511,
    size: 32,
    tracking: -0.5,
    color: '#2E365E',
    maxWidth: 250,
  },
} as const;

/** Büyük harfli ay adları (Türkçe İ/Ş/Ğ/Ü doğrudan yazıldı). */
export const RENT_MONTHS = [
  'OCAK',
  'ŞUBAT',
  'MART',
  'NİSAN',
  'MAYIS',
  'HAZİRAN',
  'TEMMUZ',
  'AĞUSTOS',
  'EYLÜL',
  'EKİM',
  'KASIM',
  'ARALIK',
] as const;

const MONTH_FILE_SLUGS = [
  'ocak',
  'subat',
  'mart',
  'nisan',
  'mayis',
  'haziran',
  'temmuz',
  'agustos',
  'eylul',
  'ekim',
  'kasim',
  'aralik',
] as const;

export type RentPeriod = { year: number; month: number };

/** İçinde bulunulan ayın bir önceki ayı (ay: 0 = Ocak). Ocak'ta önceki yılın Aralık'ı. */
export function previousMonthPeriod(now: Date = new Date()): RentPeriod {
  const month = now.getMonth();
  return month === 0
    ? { year: now.getFullYear() - 1, month: 11 }
    : { year: now.getFullYear(), month: month - 1 };
}

export function rentPeriodLabel(period: RentPeriod): string {
  const month = RENT_MONTHS[Math.min(11, Math.max(0, period.month))];
  return `${period.year} ${month} AYI`;
}

export function rentPeriodFileSlug(period: RentPeriod): string {
  return `${period.year}-${MONTH_FILE_SLUGS[Math.min(11, Math.max(0, period.month))]}`;
}

/**
 * Elle girilen oranı temizler: yalnızca rakam, tek ondalık ayracı (virgül), en çok
 * 3 haneli tam kısım ve 2 ondalık. "31.13" ve "%31,13" da kabul edilir.
 */
export function sanitizeRentRateInput(raw: string): string {
  const cleaned = raw.replace(/%/g, '').replace(/\./g, ',').replace(/[^\d,]/g, '');
  const commaAt = cleaned.indexOf(',');
  if (commaAt < 0) return cleaned.slice(0, 3);
  const whole = cleaned.slice(0, commaAt).slice(0, 3);
  const decimals = cleaned
    .slice(commaAt + 1)
    .replace(/,/g, '')
    .slice(0, 2);
  return `${whole},${decimals}`;
}

/** Görselde yazılacak metin; boşsa null. Sondaki virgül atılır. */
export function formatRentRateText(value: string): string | null {
  const clean = sanitizeRentRateInput(value).replace(/,$/, '');
  if (!clean || clean === ',') return null;
  return `%${clean.startsWith(',') ? `0${clean}` : clean}`;
}

let fontsPromise: Promise<void> | null = null;

export function loadRentFonts(): Promise<void> {
  if (typeof document === 'undefined') return Promise.resolve();
  if (fontsPromise) return fontsPromise;
  fontsPromise = (async () => {
    const number = new FontFace(
      RANK_FONTS.number.family,
      `url(${RANK_FONTS.number.url}) format("woff2")`
    );
    const rate = new FontFace(RATE_FONT.family, `url(${RATE_FONT.url}) format("truetype")`);
    await Promise.all([number.load(), rate.load()]);
    document.fonts.add(number);
    document.fonts.add(rate);
  })().catch((error) => {
    fontsPromise = null;
    throw error;
  });
  return fontsPromise;
}

function drawCentered(
  ctx: CanvasRenderingContext2D,
  text: string,
  family: string,
  centerX: number,
  baseline: number,
  size: number,
  tracking: number,
  maxWidth: number,
  color: string
) {
  let fontSize = size;
  ctx.font = `${fontSize}px "${family}"`;
  let width = trackedWidth(ctx, text, tracking);
  if (width > maxWidth) {
    fontSize = (fontSize * maxWidth) / width;
    ctx.font = `${fontSize}px "${family}"`;
    width = trackedWidth(ctx, text, tracking * (fontSize / size));
  }
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  fillTracked(ctx, text, centerX - width / 2, baseline, tracking * (fontSize / size));
}

export type RentVisualInput = {
  period: RentPeriod;
  /** Ham giriş; "31,13" gibi. Boşsa hücre boş kalır. */
  konut: string;
  ticari: string;
};

export async function renderRentIncreaseVisual(
  input: RentVisualInput
): Promise<HTMLCanvasElement> {
  await loadRentFonts();
  const template = await loadRankImage(RENT_TEMPLATE_URL);
  if (!template) throw new Error('Kira artışı şablonu yüklenemedi');

  const canvas = document.createElement('canvas');
  canvas.width = RENT_CANVAS.width;
  canvas.height = RENT_CANVAS.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas desteklenmiyor');
  ctx.drawImage(template, 0, 0, RENT_CANVAS.width, RENT_CANVAS.height);

  const { period, rate } = RENT_LAYOUT;
  drawCentered(
    ctx,
    rentPeriodLabel(input.period),
    RANK_FONTS.number.family,
    period.centerX,
    period.baseline,
    period.size,
    period.tracking,
    period.maxWidth,
    period.color
  );

  const konut = formatRentRateText(input.konut);
  const ticari = formatRentRateText(input.ticari);
  if (konut) {
    drawCentered(
      ctx,
      konut,
      RATE_FONT.family,
      rate.konutX,
      rate.baseline,
      rate.size,
      rate.tracking,
      rate.maxWidth,
      rate.color
    );
  }
  if (ticari) {
    drawCentered(
      ctx,
      ticari,
      RATE_FONT.family,
      rate.ticariX,
      rate.baseline,
      rate.size,
      rate.tracking,
      rate.maxWidth,
      rate.color
    );
  }
  return canvas;
}

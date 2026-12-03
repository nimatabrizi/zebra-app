'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Download, Loader2, RotateCcw } from 'lucide-react';
import { canvasToBlob } from '../lib/rankingVisuals';
import {
  RENT_CANVAS,
  RENT_MONTHS,
  previousMonthPeriod,
  renderRentIncreaseVisual,
  rentPeriodFileSlug,
  rentPeriodLabel,
  sanitizeRentRateInput,
  type RentPeriod,
} from '../lib/rentIncreaseVisuals';

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

const inputClass =
  'mt-2 block min-h-[48px] w-full rounded-xl bg-[var(--z-elevated)] px-4 text-[17px] text-[var(--z-fg)] outline-none placeholder:text-[var(--z-muted)] focus:ring-2 focus:ring-[var(--z-border-strong)]';

function monthLabel(index: number) {
  const upper = RENT_MONTHS[index]!;
  return upper.charAt(0) + upper.slice(1).toLocaleLowerCase('tr-TR');
}

export default function RentIncreaseStudio({ isActive = true }: { isActive?: boolean }) {
  // Varsayılan: içinde bulunulan ayın bir önceki ayı.
  const [period, setPeriod] = useState<RentPeriod>(() => previousMonthPeriod());
  const [konut, setKonut] = useState('');
  const [ticariOwn, setTicariOwn] = useState('');
  const [different, setDifferent] = useState(false);
  const [previewReady, setPreviewReady] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  // Rakamlar aynıysa TİCARİ, KONUT'u izler.
  const ticari = different ? ticariOwn : konut;

  const contentRef = useRef({ period, konut, ticari });
  const renderStateRef = useRef({ busy: false, pending: false });
  useEffect(() => {
    contentRef.current = { period, konut, ticari };
  });

  useEffect(() => {
    if (!isActive) return;
    const state = renderStateRef.current;
    if (state.busy) {
      state.pending = true;
      return;
    }
    const paint = async () => {
      state.busy = true;
      try {
        do {
          state.pending = false;
          const canvas = await renderRentIncreaseVisual(contentRef.current);
          const target = previewCanvasRef.current;
          target?.getContext('2d')?.drawImage(canvas, 0, 0, target.width, target.height);
          setPreviewReady(true);
          setPreviewError('');
        } while (state.pending);
      } catch (error) {
        setPreviewError(error instanceof Error ? error.message : 'Önizleme çizilemedi');
      } finally {
        state.busy = false;
      }
    };
    void paint();
  }, [period, konut, ticari, isActive]);

  const setDifferentMode = (next: boolean) => {
    if (next) setTicariOwn(konut);
    setDifferent(next);
  };

  const download = async () => {
    setDownloading(true);
    try {
      const canvas = await renderRentIncreaseVisual({ period, konut, ticari });
      downloadBlob(await canvasToBlob(canvas), `kira-artis-${rentPeriodFileSlug(period)}.png`);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Görsel oluşturulamadı');
    } finally {
      setDownloading(false);
    }
  };

  const autoPeriod = previousMonthPeriod();
  const periodIsAuto = period.year === autoPeriod.year && period.month === autoPeriod.month;

  const downloadButton = (className: string) => (
    <button
      type="button"
      onClick={download}
      disabled={downloading}
      className={`z-btn-primary items-center justify-center gap-2 px-6 text-[15px] font-semibold disabled:opacity-40 ${className}`}
    >
      {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
      PNG indir
    </button>
  );

  return (
    <div className="panel-enter">
      <header className="flex items-end justify-between gap-6">
        <div>
          <p className="z-page-kicker">Zebra Studio · Kurumsal</p>
          <h1 className="z-page-title mt-3">Kira Artışı</h1>
        </div>
        {downloadButton('hidden min-h-[44px] lg:inline-flex')}
      </header>

      <div className="mt-6 grid gap-10 lg:mt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)] lg:items-start xl:gap-14">
        <section className="min-w-0 space-y-5">
          <div className="z-card space-y-5 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[15px] font-semibold text-[var(--z-fg)]">Dönem</p>
              <button
                type="button"
                disabled={periodIsAuto}
                onClick={() => setPeriod(previousMonthPeriod())}
                className="z-btn-ghost inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] disabled:opacity-40"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Önceki aya dön
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <label className="block">
                <span className="text-[13px] text-[var(--z-muted)]">Ay</span>
                <select
                  value={period.month}
                  onChange={(event) =>
                    setPeriod((current) => ({ ...current, month: Number(event.target.value) }))
                  }
                  className={inputClass}
                >
                  {RENT_MONTHS.map((_, index) => (
                    <option key={index} value={index}>
                      {monthLabel(index)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-[13px] text-[var(--z-muted)]">Yıl</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={2000}
                  max={2100}
                  value={period.year}
                  onChange={(event) => {
                    const year = Number(event.target.value);
                    if (Number.isFinite(year)) setPeriod((current) => ({ ...current, year }));
                  }}
                  className={inputClass}
                />
              </label>
            </div>
            <p className="text-[13px] text-[var(--z-muted)]">Görselde: {rentPeriodLabel(period)}</p>
          </div>

          <div className="z-card space-y-5 p-5 sm:p-6">
            <p className="text-[15px] font-semibold text-[var(--z-fg)]">Kira artış oranı</p>
            <div className={`grid gap-4 ${different ? 'sm:grid-cols-2' : ''}`}>
              <label className="block">
                <span className="text-[13px] text-[var(--z-muted)]">
                  {different ? 'Konut' : 'Konut ve Ticari'}
                </span>
                <input
                  inputMode="decimal"
                  value={konut}
                  onChange={(event) => setKonut(sanitizeRentRateInput(event.target.value))}
                  placeholder="31,13"
                  autoComplete="off"
                  className={inputClass}
                />
              </label>
              {different ? (
                <label className="block">
                  <span className="text-[13px] text-[var(--z-muted)]">Ticari</span>
                  <input
                    inputMode="decimal"
                    value={ticariOwn}
                    onChange={(event) => setTicariOwn(sanitizeRentRateInput(event.target.value))}
                    placeholder="31,13"
                    autoComplete="off"
                    className={inputClass}
                  />
                </label>
              ) : null}
            </div>
            <label className="flex cursor-pointer items-center gap-3 text-[15px] text-[var(--z-fg)]">
              <input
                type="checkbox"
                checked={different}
                onChange={(event) => setDifferentMode(event.target.checked)}
                className="h-4 w-4"
              />
              Rakamlar farklı
            </label>
            <p className="text-[13px] text-[var(--z-muted)]">
              {different
                ? 'Konut ve Ticari oranlarını ayrı girin.'
                : 'Yazdığınız oran Konut ve Ticari için birlikte kullanılır.'}
            </p>
          </div>

          {downloadButton('flex min-h-[50px] w-full rounded-[18px] lg:hidden')}
        </section>

        <aside className="space-y-3 lg:sticky lg:top-6">
          <div className="relative mx-auto aspect-[9/16] w-full max-w-[400px] select-none overflow-hidden rounded-[20px] bg-black shadow-[0_24px_60px_-20px_rgba(0,0,0,0.45)]">
            <canvas
              ref={previewCanvasRef}
              width={RENT_CANVAS.width}
              height={RENT_CANVAS.height}
              className="h-full w-full"
              aria-label={`${rentPeriodLabel(period)} kira artış oranları görseli`}
            />
            {!previewReady || previewError ? (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6 text-center text-[15px] text-white/60">
                {previewError || <Loader2 className="h-6 w-6 animate-spin text-[var(--z-muted)]" />}
              </div>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Point } from '../types';
import { valueAt } from '../lib/currency';
import { fmtDate, fmtTime } from '../lib/format';

export interface ChartSeries {
  key: string;
  label: string;
  color: string;
  points: Point[];
  dashed?: boolean;
  area?: boolean;
  width?: number;
}

interface Props {
  series: ChartSeries[];
  height?: number;
  yFormat: (v: number) => string;
  /** Horizontale Bezugslinie (z. B. 100 oder 0) */
  baseline?: number;
  /** Anteil der Punkte, die gezeichnet werden (0 bis 1), für die Zeitleiste */
  reveal?: number;
  intraday?: boolean;
  logScale?: boolean;
  ariaLabel: string;
  /** Kennzeichnung einzelner Punkte, z. B. Sparplan-Käufe */
  markers?: { d: string; color: string }[];
}

const ts = (d: string) => Date.parse(d.length === 10 ? d + 'T12:00:00Z' : d);

function niceTicks(min: number, max: number, count: number): number[] {
  if (!(max > min)) return [min];
  const span = max - min;
  const step0 = span / Math.max(1, count);
  const mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= count) ?? 10 * mag;
  const out: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) out.push(Number(v.toPrecision(12)));
  return out;
}

export function LineChart(props: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(640);
  const [hover, setHover] = useState<number | null>(null);
  const h = props.height ?? 260;

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver((e) => setW(Math.max(260, Math.floor(e[0].contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const shown = useMemo(() => {
    const r = props.reveal ?? 1;
    if (r >= 1) return props.series;
    return props.series.map((s) => ({ ...s, points: s.points.slice(0, Math.max(2, Math.ceil(s.points.length * r))) }));
  }, [props.series, props.reveal]);

  const geo = useMemo(() => {
    const all = props.series.flatMap((s) => s.points);
    if (all.length < 2) return null;
    const xs = all.map((p) => ts(p.d));
    const tx = (v: number) => (props.logScale ? Math.log(v) : v);
    const ys = all.map((p) => tx(p.c));
    if (props.baseline !== undefined) ys.push(tx(props.baseline));
    let y0 = Math.min(...ys);
    let y1 = Math.max(...ys);
    if (y1 === y0) { y0 -= 1; y1 += 1; }
    const pad = (y1 - y0) * 0.08;
    y0 -= pad; y1 += pad;
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const left = 8, right = 58, top = 10, bottom = 26;
    const iw = w - left - right;
    const ih = h - top - bottom;
    const X = (t: number) => left + (x1 === x0 ? iw / 2 : ((t - x0) / (x1 - x0)) * iw);
    const Y = (v: number) => top + (1 - (tx(v) - y0) / (y1 - y0)) * ih;
    const ticksRaw = props.logScale
      ? niceTicks(Math.exp(y0), Math.exp(y1), 5).filter((v) => v > 0)
      : niceTicks(y0, y1, Math.max(3, Math.floor(ih / 50)));
    // x-Achse: bis zu 5 Beschriftungen
    const n = Math.max(2, Math.min(5, Math.floor(iw / 110)));
    const xt = Array.from({ length: n }, (_, i) => x0 + ((x1 - x0) * i) / (n - 1));
    return { X, Y, x0, x1, left, right, top, bottom, iw, ih, yTicks: ticksRaw, xTicks: xt };
  }, [props.series, props.baseline, props.logScale, w, h]);

  if (!geo) return <div ref={wrap} style={{ height: h }} className="flex items-center justify-center text-sm text-slate-500">Zu wenige Daten für ein Diagramm</div>;

  const base = shown[0]?.points ?? [];
  const path = (pts: Point[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${geo.X(ts(p.d)).toFixed(1)},${geo.Y(p.c).toFixed(1)}`).join('');
  const hp = hover !== null ? base[hover] : null;
  const fmtX = (t: number) => {
    const d = new Date(t);
    if (props.intraday) return fmtTime(d);
    const span = geo.x1 - geo.x0;
    const s = fmtDate(d);
    return span > 400 * 864e5 ? s.slice(3) : s.slice(0, 6) + s.slice(8);
  };

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * w;
    if (!base.length) return;
    let best = 0;
    let bd = Infinity;
    for (let i = 0; i < base.length; i++) {
      const dx = Math.abs(geo.X(ts(base[i].d)) - x);
      if (dx < bd) { bd = dx; best = i; }
    }
    setHover(best);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (!base.length) return;
    if (e.key === 'ArrowLeft') { setHover((h0) => Math.max(0, (h0 ?? base.length) - 1)); e.preventDefault(); }
    if (e.key === 'ArrowRight') { setHover((h0) => Math.min(base.length - 1, (h0 ?? -1) + 1)); e.preventDefault(); }
    if (e.key === 'Escape') setHover(null);
  };

  const tipLeft = hp ? geo.X(ts(hp.d)) : 0;
  return (
    <div ref={wrap} className="relative w-full select-none">
      <svg
        width="100%"
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label={props.ariaLabel}
        tabIndex={0}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
        onKeyDown={onKey}
        className="block touch-pan-y overflow-visible outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/50 rounded-lg"
      >
        {geo.yTicks.map((t) => (
          <g key={t}>
            <line x1={geo.left} x2={w - geo.right} y1={geo.Y(t)} y2={geo.Y(t)} className="stroke-slate-200 dark:stroke-slate-700/70" strokeWidth={1} />
            <text x={w - geo.right + 6} y={geo.Y(t) + 4} className="fill-slate-500 text-[10px] dark:fill-slate-400 num">{props.yFormat(t)}</text>
          </g>
        ))}
        {props.baseline !== undefined && (
          <line x1={geo.left} x2={w - geo.right} y1={geo.Y(props.baseline)} y2={geo.Y(props.baseline)} className="stroke-slate-400 dark:stroke-slate-500" strokeDasharray="3 3" strokeWidth={1} />
        )}
        {geo.xTicks.map((t, i) => (
          <text key={i} x={geo.X(t)} y={h - 6} textAnchor={i === 0 ? 'start' : i === geo.xTicks.length - 1 ? 'end' : 'middle'} className="fill-slate-500 text-[10px] dark:fill-slate-400 num">
            {fmtX(t)}
          </text>
        ))}
        {shown.map((s) =>
          s.area && s.points.length > 1 ? (
            <path
              key={s.key + '-a'}
              d={`${path(s.points)}L${geo.X(ts(s.points[s.points.length - 1].d)).toFixed(1)},${geo.top + geo.ih}L${geo.X(ts(s.points[0].d)).toFixed(1)},${geo.top + geo.ih}Z`}
              fill={s.color}
              opacity={0.09}
            />
          ) : null,
        )}
        {shown.map((s) => (
          <path key={s.key} d={path(s.points)} fill="none" stroke={s.color} strokeWidth={s.width ?? 1.8} strokeDasharray={s.dashed ? '5 4' : undefined} strokeLinejoin="round" strokeLinecap="round" />
        ))}
        {props.markers?.map((m) => {
          const v = valueAt(base, m.d.slice(0, 10));
          return v === null ? null : <circle key={m.d} cx={geo.X(ts(m.d))} cy={geo.Y(v)} r={3} fill={m.color} className="stroke-white dark:stroke-slate-900" strokeWidth={1.5} />;
        })}
        {hp && (
          <g pointerEvents="none">
            <line x1={tipLeft} x2={tipLeft} y1={geo.top} y2={geo.top + geo.ih} className="stroke-slate-400 dark:stroke-slate-500" strokeWidth={1} />
            {shown.map((s) => {
              const v = props.intraday ? s.points.find((p) => p.d === hp.d)?.c ?? null : valueAt(s.points, hp.d.slice(0, 10));
              return v === null ? null : <circle key={s.key} cx={tipLeft} cy={geo.Y(v)} r={3.5} fill={s.color} className="stroke-white dark:stroke-slate-900" strokeWidth={1.5} />;
            })}
          </g>
        )}
      </svg>
      {hp && (
        <div
          className="pointer-events-none absolute top-1 z-10 min-w-36 rounded-lg border border-slate-200 bg-white/95 px-2.5 py-1.5 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900/95"
          style={{ left: Math.min(Math.max(0, tipLeft - 70), w - 190) }}
        >
          <div className="mb-1 font-medium text-slate-700 dark:text-slate-200">{props.intraday ? `${fmtDate(hp.d)}, ${fmtTime(hp.d)}` : fmtDate(hp.d)}</div>
          {shown.map((s) => {
            const v = props.intraday ? s.points.find((p) => p.d === hp.d)?.c ?? null : valueAt(s.points, hp.d.slice(0, 10));
            return (
              <div key={s.key} className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                  <span className="inline-block h-0.5 w-3 rounded" style={{ background: s.color }} />
                  {s.label}
                </span>
                <span className="num font-medium text-slate-900 dark:text-slate-50">{v === null ? 'n. v.' : props.yFormat(v)}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function Legend(props: { items: { key: string; label: string; color: string; dashed?: boolean }[] }) {
  return (
    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
      {props.items.map((i) => (
        <span key={i.key} className="inline-flex items-center gap-1.5">
          <svg width="16" height="4" aria-hidden><line x1="0" x2="16" y1="2" y2="2" stroke={i.color} strokeWidth="2" strokeDasharray={i.dashed ? '4 3' : undefined} /></svg>
          {i.label}
        </span>
      ))}
    </div>
  );
}

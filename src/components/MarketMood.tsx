import { Compass, TrendingDown, TrendingUp, MoveRight } from 'lucide-react';
import { useDash } from '../state';
import { marketMood, type Mood, type MoodResult } from '../lib/stats';
import { MOOD_LABEL, MOOD_TEXT } from '../lib/text';
import { fmtNum } from '../lib/format';
import { Card, Delta, Empty, Note, Section, cn } from './ui';
import type { Point } from '../types';

const MOOD_ICON: Record<Mood, typeof TrendingUp> = { bull: TrendingUp, bear: TrendingDown, sideways: MoveRight };
const MOOD_COLOR: Record<Mood, string> = {
  bull: 'text-[var(--color-gain)] bg-emerald-50 dark:bg-emerald-400/10',
  bear: 'text-[var(--color-loss)] bg-rose-50 dark:bg-rose-400/10',
  sideways: 'text-slate-600 bg-slate-100 dark:text-slate-300 dark:bg-slate-800',
};

function MoodCard(props: { title: string; result: MoodResult | null; currency: string; points: number }) {
  const r = props.result;
  if (!r) {
    return (
      <Card>
        <h3 className="text-sm font-medium text-slate-700 dark:text-slate-200">{props.title}</h3>
        <Empty className="mt-2">Zu wenige Kurse für die Einordnung (nötig sind mindestens 50 Handelstage, vorhanden: {props.points}).</Empty>
      </Card>
    );
  }
  const Icon = MOOD_ICON[r.mood];
  return (
    <Card>
      <div className="flex items-center gap-3">
        <span className={cn('inline-flex h-12 w-12 items-center justify-center rounded-2xl', MOOD_COLOR[r.mood])}>
          <Icon size={28} strokeWidth={1.6} aria-hidden />
        </span>
        <div>
          <h3 className="text-sm text-slate-500 dark:text-slate-400">{props.title}</h3>
          <div className="font-serif text-2xl font-semibold text-slate-900 dark:text-slate-50">{MOOD_LABEL[r.mood]}</div>
        </div>
      </div>
      <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{MOOD_TEXT[r.mood]}</p>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
        <div><dt className="text-xs text-slate-500">Kurs</dt><dd className="num font-medium">{fmtNum(r.price, 2)}</dd></div>
        <div><dt className="text-xs text-slate-500">50-Tage-Schnitt</dt><dd className="num font-medium">{fmtNum(r.sma50, 2)}</dd></div>
        <div><dt className="text-xs text-slate-500">20 Tage</dt><dd><Delta value={r.ret20} /></dd></div>
      </dl>
      <p className="mt-2 text-xs text-slate-500">In {props.currency}.</p>
    </Card>
  );
}

export function MarketMood() {
  const { fund, etfDaily, snap, inCur, cur } = useDash();
  const spx = snap.series.SPX;
  const spxPts: Point[] = spx ? spx.daily : [];
  const spxConv = inCur(spx);
  return (
    <Section
      id="marktlage"
      title="Marktlage"
      icon={Compass}
      intro="Eine einfache Einordnung: Bulle (aufwärts), Bär (abwärts) oder seitwärts. Sie beruht nur auf zwei Signalen, dem 50-Tage-Schnitt und der Rendite der letzten 20 Handelstage."
    >
      <div className="grid gap-3 md:grid-cols-2">
        <MoodCard title={fund.short} result={marketMood(etfDaily)} currency={cur} points={etfDaily.length} />
        <MoodCard title="S&P 500 zum Vergleich" result={marketMood(spxConv.length ? spxConv : spxPts)} currency={spxConv.length ? cur : spx?.currency ?? 'USD'} points={spxPts.length} />
      </div>
      <Note className="mt-3">
        Vereinfachte Faustregel, keine Prognose. Regel: Bulle, wenn der Kurs über dem 50-Tage-Schnitt liegt und die 20-Tage-Rendite positiv ist. Bär, wenn beides negativ ist. Sonst seitwärts.
      </Note>
    </Section>
  );
}

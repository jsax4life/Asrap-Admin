import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { Compliance, EpisodeStatus } from '@/services/replayService';
import { StatusBadge, BadgeTone } from '@/components/community/CommunityUI';

// Small pieces shared by the Replay Radio tabs and the radio space.

/** Current month 'AAAA-MM' in Chad time (UTC+1). */
export function chadMonth(now = new Date()): string {
  return new Date(now.getTime() + 3600000).toISOString().slice(0, 7);
}

/** Today 'AAAA-MM-JJ' in Chad time (UTC+1). */
export function chadDay(now = new Date()): string {
  return new Date(now.getTime() + 3600000).toISOString().slice(0, 10);
}

export function shiftMonth(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
}

export function shiftDay(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** 'AAAA-MM-JJ' → '14/10/2026' */
export const shortDay = (day?: string | null) => (day ? day.split('-').reverse().join('/') : '—');

export function useMonthName() {
  const { i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-US' : 'fr-FR';
  return (month: string) => {
    const [y, m] = month.split('-').map(Number);
    return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 1)));
  };
}

export const duration = (seconds: number) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h) return `${h} h ${String(m).padStart(2, '0')}`;
  return m ? `${m} min${s ? ` ${String(s).padStart(2, '0')} s` : ''}` : `${s} s`;
};

export const megabytes = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(bytes >= 100 * 1024 * 1024 ? 0 : 1).replace('.', ',')} Mo`;

const TONES: Record<EpisodeStatus, BadgeTone> = { pending: 'orange', published: 'neutral', rejected: 'red', deleted: 'neutral' };

export function EpisodeBadge({ status }: { status: EpisodeStatus }) {
  const { t } = useTranslation('replay');
  return <StatusBadge tone={TONES[status]}>{t(`status.${status}`)}</StatusBadge>;
}

export function MonthPicker({ month, onChange }: { month: string; onChange: (month: string) => void }) {
  const { t } = useTranslation('replay');
  const name = useMonthName();
  const button = 'h-[38px] w-[38px] rounded-full border border-white/[0.18] text-white font-bold disabled:opacity-30 hover:bg-white/[0.05]';
  return (
    <div className="flex items-center gap-2.5">
      <button type="button" className={button} aria-label={t('month.previous')} onClick={() => onChange(shiftMonth(month, -1))}>‹</button>
      <b className="text-white text-sm min-w-[130px] text-center capitalize">{name(month)}</b>
      <button type="button" className={button} aria-label={t('month.next')} disabled={month >= chadMonth()} onClick={() => onChange(shiftMonth(month, 1))}>›</button>
    </div>
  );
}

const DAY_COLORS = ['bg-[#4A2B2B]', 'bg-[#8A5A2B]', 'bg-[#B08A2E]', 'bg-[#2E8B57]'];

/** One square per day of the month, coloured by the number of programmes published that day. */
export function ComplianceStrip({ compliance, month, legend = true }: { compliance: Compliance; month: string; legend?: boolean }) {
  const { t } = useTranslation('replay');
  const [y, m] = month.split('-').map(Number);
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const byDay = new Map(compliance.days.map((d) => [d.day, d.programs]));
  return (
    <div className="flex flex-col gap-2.5">
      <div className="grid gap-1 grid-cols-[repeat(auto-fill,minmax(26px,1fr))]">
        {Array.from({ length: count }, (_, i) => {
          const day = `${month}-${String(i + 1).padStart(2, '0')}`;
          const n = byDay.get(day);
          return (
            <span
              key={day}
              title={n === undefined ? t('compliance.future', { day: shortDay(day) }) : t('compliance.dayTitle', { day: shortDay(day), count: n })}
              className={cn(
                'h-[26px] rounded-md text-[11px] flex items-center justify-center tabular-nums',
                n === undefined ? 'bg-white/[0.05] text-[#8A8A8A]' : cn(DAY_COLORS[Math.min(n, 3)], 'text-white')
              )}
            >
              {i + 1}
            </span>
          );
        })}
      </div>
      {legend && (
        <div className="flex flex-wrap gap-3.5 text-xs text-[#C4C4C4]">
          {(['three', 'two', 'one', 'none'] as const).map((k, i) => (
            <span key={k} className="inline-flex items-center gap-1.5">
              <span className={cn('h-2.5 w-2.5 rounded-sm', DAY_COLORS[3 - i])} />
              {t(`compliance.legend.${k}`)}
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-white/[0.05]" />
            {t('compliance.legend.future')}
          </span>
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Info, Loader2 } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AnalyticsMetricCard } from '@/components/analytics/AnalyticsMetricCard';
import { ActivityData, ActivityDay, analyticsService, SubscriptionCounts } from '@/services/analyticsService';

const BAR_COLOR = '#FF0000'; // asra-red
const GRID_COLOR = '#333333';
const AXIS_TEXT = { fill: '#A3A3A3', fontSize: 12 };

/** 'AAAA-MM-JJ' est un jour du Tchad : on l'affiche tel quel, sans le décaler selon l'ordinateur. */
const formatDay = (day: string, locale: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

export function ActivitySection({ period }: { period: string }) {
  const { t, i18n } = useTranslation('analytics');
  const locale = i18n.language === 'en' ? 'en-US' : 'fr-FR';
  const formatNumber = (n: number) => new Intl.NumberFormat(locale).format(n);

  const [data, setData] = useState<ActivityData | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'unavailable'>('loading');

  useEffect(() => {
    let current = true;
    setState('loading');
    analyticsService
      .getActivity(period)
      .then((res) => {
        if (!current) return;
        setData(res.data);
        setState('ready');
      })
      .catch(() => current && setState('unavailable'));
    return () => {
      current = false; // une période choisie entre-temps l'emporte
    };
  }, [period]);

  if (state === 'loading') {
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="w-8 h-8 text-asra-red animate-spin" />
      </div>
    );
  }
  if (state === 'unavailable' || !data) return <Note text={t('activity.unavailable')} />;

  const { daily, listeners, subscriptions, likes, trackingSince } = data;
  const since = trackingSince
    ? new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'Africa/Ndjamena' }).format(new Date(trackingSince))
    : null;

  return (
    <div className="space-y-6">
      <div className="bg-asra-gray-1 rounded-lg p-4 lg:p-6 space-y-4">
        <h3 className="text-white text-lg font-semibold">{t('activity.playsPerDay')}</h3>
        {daily.length === 0 ? (
          <p className="text-asra-gray-6 text-sm">{t('live.emptyRanking')}</p>
        ) : (
          <>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={daily} margin={{ top: 8, right: 0, bottom: 0, left: 0 }} barCategoryGap={2}>
                  <CartesianGrid vertical={false} stroke={GRID_COLOR} />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(day: string) => formatDay(day, locale, { day: 'numeric', month: 'short' })}
                    tick={AXIS_TEXT}
                    axisLine={{ stroke: GRID_COLOR }}
                    tickLine={false}
                    minTickGap={24}
                  />
                  <YAxis allowDecimals={false} tickFormatter={formatNumber} tick={AXIS_TEXT} axisLine={false} tickLine={false} width={44} />
                  <Tooltip
                    cursor={{ fill: 'rgba(255, 255, 255, 0.06)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const day = payload[0].payload as ActivityDay;
                      return (
                        <div className="rounded-md border border-asra-gray-5 bg-asra-gray-2 px-3 py-2 text-sm">
                          <div className="text-asra-gray-6">
                            {formatDay(day.date, locale, { weekday: 'long', day: 'numeric', month: 'long' })}
                          </div>
                          <div className="text-white font-semibold">{t('activity.playsCount', { count: day.plays, value: formatNumber(day.plays) })}</div>
                          <div className="text-white">{t('activity.listenersCount', { count: day.listeners, value: formatNumber(day.listeners) })}</div>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="plays" fill={BAR_COLOR} radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <details className="text-sm">
              <summary className="cursor-pointer text-asra-gray-6 hover:text-white">{t('activity.showTable')}</summary>
              <div className="max-h-64 overflow-auto mt-3">
                <table className="w-full text-left text-white">
                  <thead className="text-asra-gray-6">
                    <tr>
                      <th className="py-1 pr-4 font-normal">{t('activity.day')}</th>
                      <th className="py-1 pr-4 font-normal text-right">{t('metrics.plays')}</th>
                      <th className="py-1 font-normal text-right">{t('filters.listeners')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...daily].reverse().map((day) => (
                      <tr key={day.date} className="border-t border-asra-gray-5">
                        <td className="py-1 pr-4">{formatDay(day.date, locale, { day: 'numeric', month: 'long', year: 'numeric' })}</td>
                        <td className="py-1 pr-4 text-right tabular-nums">{formatNumber(day.plays)}</td>
                        <td className="py-1 text-right tabular-nums">{formatNumber(day.listeners)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </>
        )}
        {since && <p className="text-asra-gray-6 text-xs">{t('activity.since', { date: since })}</p>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AnalyticsMetricCard label={t('activity.listeners')} value={formatNumber(listeners.total)} />
        <AnalyticsMetricCard label={t('activity.loyal')} value={formatNumber(listeners.loyal)} />
        <AnalyticsMetricCard label={t('activity.songLikes')} value={formatNumber(likes.songs)} />
        <AnalyticsMetricCard label={t('activity.shortLikes')} value={formatNumber(likes.shorts)} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Subscriptions title={t('activity.listenerSubscriptions')} counts={subscriptions.listeners} formatNumber={formatNumber} />
        <Subscriptions title={t('activity.artistSubscriptions')} counts={subscriptions.artists} formatNumber={formatNumber} />
      </div>
    </div>
  );
}

function Subscriptions({
  title,
  counts,
  formatNumber,
}: {
  title: string;
  counts: SubscriptionCounts;
  formatNumber: (n: number) => string;
}) {
  const { t } = useTranslation('analytics');
  return (
    <div className="bg-asra-gray-1 rounded-lg p-4 border border-asra-gray-5 space-y-3">
      <h3 className="text-white font-semibold">{title}</h3>
      <dl className="grid grid-cols-3 gap-4">
        {(['started', 'ended', 'failed'] as const).map((key) => (
          <div key={key} className="flex flex-col-reverse justify-end">
            <dt className="text-asra-gray-6 text-sm">{t(`activity.${key}`)}</dt>
            <dd className="text-white text-2xl font-bold">{formatNumber(counts[key])}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Note({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-3 p-4 rounded-lg border border-asra-gray-5 bg-asra-gray-1">
      <Info className="w-5 h-5 text-asra-red flex-shrink-0 mt-0.5" />
      <p className="text-asra-gray-6 text-sm">{text}</p>
    </div>
  );
}

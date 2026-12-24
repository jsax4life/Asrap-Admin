import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, PillButton, StatusBadge } from '@/components/community/CommunityUI';
import { podcastService } from '@/services/podcastService';
import { useFormat } from '../prepaid/shared';
import { usePodcastRun } from './usePodcastRun';
import { EpisodeCard, LoadNotice, ReasonForm, useLoaded } from './shared';

export default function ReportsTab() {
  const { t } = useTranslation('podcasts');
  const fmt = useFormat();
  const { run, busy } = usePodcastRun();
  const { data, state, reload } = useLoaded(podcastService.reports);
  const [withdrawing, setWithdrawing] = useState<string | null>(null);

  if (state !== 'ready' || !data) return <LoadNotice state={state} onRetry={reload} />;

  const act = async (action: () => Promise<unknown>, success: string) => {
    if (await run(action, success)) setWithdrawing(null);
    reload();
  };

  return (
    <Card className="p-5 flex flex-col gap-4" label={t('titles.signalements')}>
      {data.episodes.length === 0
        ? <span className="text-[13px] text-[#C4C4C4]">{t('reports.empty')}</span>
        : <b className="text-white">{t('reports.count', { count: data.episodes.length })}</b>}
      {data.episodes.map((e) => (
        <EpisodeCard
          key={e.id}
          episode={e}
          badges={
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge tone="red">{t('reports.number', { count: e.reports.count })}</StatusBadge>
              {e.reports.reasons.map((r) => <StatusBadge key={r} tone="neutral">{t(`reports.reasons.${r}`)}</StatusBadge>)}
              <span className="text-xs text-[#C4C4C4]">{t('reports.last', { date: fmt.date(e.reports.lastAt) })}</span>
            </div>
          }
        >
          {withdrawing === e.id ? (
            <ReasonForm
              confirm={t('reason.confirmWithdraw')}
              busy={busy}
              onConfirm={(reason) => act(() => podcastService.reject(e.id, reason), t('reports.withdrawn'))}
              onCancel={() => setWithdrawing(null)}
            />
          ) : (
            <div className="flex flex-wrap gap-2.5">
              <PillButton size="sm" disabled={busy} onClick={() => setWithdrawing(e.id)}>{t('reports.withdraw')}</PillButton>
              <PillButton size="sm" variant="outline" disabled={busy} onClick={() => act(() => podcastService.keep(e.id), t('reports.kept'))}>
                {t('reports.keep')}
              </PillButton>
            </div>
          )}
        </EpisodeCard>
      ))}
    </Card>
  );
}

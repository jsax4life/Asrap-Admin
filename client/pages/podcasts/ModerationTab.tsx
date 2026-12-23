import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, PillButton } from '@/components/community/CommunityUI';
import { podcastService } from '@/services/podcastService';
import PaymentRow from './PaymentRow';
import { usePodcastRun } from './usePodcastRun';
import { EpisodeCard, LoadNotice, ReasonForm, useLoaded } from './shared';

export default function ModerationTab() {
  const { t } = useTranslation('podcasts');
  const { run, busy } = usePodcastRun();
  const { data, state, reload } = useLoaded(podcastService.moderationQueue);
  const [rejecting, setRejecting] = useState<string | null>(null);

  if (state !== 'ready' || !data) return <LoadNotice state={state} onRetry={reload} />;

  // Même après un refus du serveur (déjà traité par un collègue), la liste se remet à jour.
  const act = async (action: () => Promise<unknown>, success: string) => {
    if (await run(action, success)) setRejecting(null);
    reload();
  };

  return (
    <Card className="p-5 flex flex-col gap-4" label={t('titles.moderation')}>
      <b className="text-white">{t('moderation.count', { count: data.episodes.length })}</b>
      {data.episodes.length === 0 && <span className="text-[13px] text-[#C4C4C4]">{t('moderation.empty')}</span>}
      {data.episodes.map((e) => (
        <EpisodeCard key={e.id} episode={e} badges={<PaymentRow episode={e} busy={busy} onConfirm={(reference) => act(() => podcastService.confirmPayment(e.id, reference), t('payment.done'))} />}>
          {rejecting === e.id ? (
            <ReasonForm
              confirm={t('reason.confirmReject')}
              busy={busy}
              onConfirm={(reason) => act(() => podcastService.reject(e.id, reason), t('moderation.rejected'))}
              onCancel={() => setRejecting(null)}
            />
          ) : (
            <div className="flex flex-wrap gap-2.5">
              <PillButton size="sm" disabled={busy || !e.audioUrl || e.payment.status !== 'received'} onClick={() => act(() => podcastService.approve(e.id), t('moderation.approved'))}>
                {t('moderation.approve')}
              </PillButton>
              <PillButton size="sm" variant="outline" disabled={busy} onClick={() => setRejecting(e.id)}>{t('moderation.reject')}</PillButton>
            </div>
          )}
        </EpisodeCard>
      ))}
    </Card>
  );
}

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, PillButton } from '@/components/community/CommunityUI';
import { PendingEpisode, podcastService } from '@/services/podcastService';
import PaymentRow from './PaymentRow';
import { usePodcastRun } from './usePodcastRun';
import { EpisodeCard, LoadNotice, ReasonForm, useLoaded } from './shared';

/** À écouter, puis les épisodes acceptés qui paraîtront dès que leur créateur aura payé. */
export default function ModerationTab() {
  const { t } = useTranslation('podcasts');
  const { run, busy } = usePodcastRun();
  const { data, state, reload } = useLoaded(podcastService.moderationQueue);
  const [rejecting, setRejecting] = useState<string | null>(null);

  if (state !== 'ready' || !data) return <LoadNotice state={state} onRetry={reload} />;

  // Même après un refus du serveur (déjà traité par un collègue), la liste se remet à jour.
  const act = async (action: () => Promise<unknown>, success: string | (() => string)) => {
    if (await run(action, success)) setRejecting(null);
    reload();
  };
  // Pendant la période d'essai, un épisode accepté paraît sans paiement : le message suit ce que le serveur a fait.
  const approve = (id: string) => {
    let published = false;
    return act(
      async () => { published = (await podcastService.approve(id)).episode.status === 'published'; },
      () => t(published ? 'moderation.published' : 'moderation.approved'),
    );
  };
  const waiting = data.episodes.filter((e) => e.status === 'pending');
  const accepted = data.episodes.filter((e) => e.status === 'accepted');

  const card = (e: PendingEpisode) => (
    <EpisodeCard
      key={e.id}
      episode={e}
      badges={e.status === 'accepted' && <PaymentRow episode={e} busy={busy} onConfirm={(reference) => act(() => podcastService.confirmPayment(e.id, reference), t('payment.done'))} />}
    >
      {rejecting === e.id ? (
        <ReasonForm
          confirm={t('reason.confirmReject')}
          busy={busy}
          onConfirm={(reason) => act(() => podcastService.reject(e.id, reason), t('moderation.rejected'))}
          onCancel={() => setRejecting(null)}
        />
      ) : (
        <div className="flex flex-wrap gap-2.5">
          {e.status === 'pending' && (
            <PillButton size="sm" disabled={busy || !e.audioUrl} onClick={() => approve(e.id)}>
              {t('moderation.approve')}
            </PillButton>
          )}
          <PillButton size="sm" variant="outline" disabled={busy} onClick={() => setRejecting(e.id)}>{t('moderation.reject')}</PillButton>
        </div>
      )}
    </EpisodeCard>
  );

  return (
    <div className="flex flex-col gap-5">
      <Card className="p-5 flex flex-col gap-4" label={t('titles.moderation')}>
        <b className="text-white">{t('moderation.count', { count: waiting.length })}</b>
        {waiting.length === 0 && <span className="text-[13px] text-[#C4C4C4]">{t('moderation.empty')}</span>}
        {waiting.map(card)}
      </Card>
      {accepted.length > 0 && (
        <Card className="p-5 flex flex-col gap-4" label={t('payment.title')}>
          <b className="text-white">{t('payment.count', { count: accepted.length })}</b>
          <span className="text-[13px] text-[#C4C4C4]">{t('payment.waiting')}</span>
          {accepted.map(card)}
        </Card>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, PillButton } from '@/components/community/CommunityUI';
import { replayService, QueueEpisode } from '@/services/replayService';
import { Banner, textareaClass, useFormat } from '../prepaid/shared';
import { useReplayRun } from './useReplayRun';
import { duration, shortDay } from './shared';

export default function ModerationTab() {
  const { t } = useTranslation('replay');
  const fmt = useFormat();
  const { run, busy } = useReplayRun();
  const [episodes, setEpisodes] = useState<QueueEpisode[] | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    replayService
      .moderationQueue()
      .then((r) => {
        setUnavailable(r.unavailable);
        setEpisodes(r.data?.episodes ?? []);
      })
      .catch((e) => {
        setEpisodes([]);
        run(() => Promise.reject(e), '');
      });
  }, [refresh]);

  if (unavailable) return <Banner>{t('unavailable')}</Banner>;
  if (!episodes) return null;

  const done = () => {
    setRejecting(null);
    setReason('');
    setRefresh((n) => n + 1);
  };

  return (
    <Card className="p-5 flex flex-col gap-4" label={t('titles.moderation')}>
      <b className="text-white">{t('moderation.count', { count: episodes.length })}</b>
      {episodes.length === 0 && <span className="text-[13px] text-[#C4C4C4]">{t('moderation.empty')}</span>}
      {episodes.map((e) => (
        <article key={e.id} className="rounded-2xl border border-white/[0.08] bg-black/30 p-4 flex flex-col gap-2.5">
          <span className="text-[13px] text-[#C4C4C4]">
            <b className="text-white">{e.stationName}</b> · {e.programName}
          </span>
          <h3 className="m-0 text-base font-bold text-white">{e.title}</h3>
          {e.description && <p className="m-0 text-[13px] text-[#C4C4C4]">{e.description}</p>}
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#C4C4C4]">
            <span>{t('moderation.broadcast', { day: shortDay(e.broadcastDay) })}</span>
            <span>{t('moderation.uploaded', { date: fmt.date(e.uploadedAt) })}</span>
            <span>{duration(e.durationSeconds)}</span>
          </div>
          {e.audioUrl && <audio controls preload="none" src={e.audioUrl} className="w-full max-w-[560px]" />}

          {rejecting === e.id ? (
            <div className="flex flex-col gap-2.5">
              <b className="text-white text-[13px]">{t('moderation.reasonTitle')}</b>
              <div className="flex flex-wrap gap-2">
                {(t('moderation.quickReasons', { returnObjects: true }) as string[]).map((r) => (
                  <PillButton key={r} size="sm" variant="outline" onClick={() => setReason(r)}>{r}</PillButton>
                ))}
              </div>
              <textarea value={reason} maxLength={500} onChange={(ev) => setReason(ev.target.value)} placeholder={t('moderation.reasonPlaceholder')} className={textareaClass} />
              <div className="flex flex-wrap gap-2.5">
                <PillButton size="sm" disabled={busy || !reason.trim()}
                  onClick={async () => (await run(() => replayService.reject(e.id, reason.trim()), t('moderation.rejected'))) && done()}>
                  {t('moderation.confirmReject')}
                </PillButton>
                <PillButton size="sm" variant="outline" disabled={busy} onClick={() => setRejecting(null)}>{t('cancel')}</PillButton>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2.5">
              <PillButton size="sm" disabled={busy} onClick={async () => (await run(() => replayService.approve(e.id), t('moderation.approved'))) && done()}>
                {t('moderation.approve')}
              </PillButton>
              <PillButton size="sm" variant="outline" disabled={busy} onClick={() => { setRejecting(e.id); setReason(''); }}>
                {t('moderation.reject')}
              </PillButton>
            </div>
          )}
        </article>
      ))}
    </Card>
  );
}

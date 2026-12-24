import { ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PillButton } from '@/components/community/CommunityUI';
import { Loaded } from '@/services/communityService';
import { PodcastEpisode, PodcastShow } from '@/services/podcastService';
import { Banner, textareaClass, useFormat } from '../prepaid/shared';
import { duration } from '../replay/shared';

/** Charge une liste. `state` : en cours, module éteint, erreur (avec « Réessayer ») ou prête. */
export function useLoaded<T>(load: () => Promise<Loaded<T>>) {
  const [data, setData] = useState<T | null>(null);
  const [state, setState] = useState<'loading' | 'off' | 'error' | 'ready'>('loading');
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    let current = true;
    load().then(
      (r) => {
        if (!current) return;
        setData(r.data);
        setState(r.unavailable ? 'off' : 'ready');
      },
      () => current && setState('error')
    );
    return () => {
      current = false;
    };
    // `load` change à chaque rendu : seul `turn` relance la lecture.
  }, [turn]);
  return { data, state, reload: () => setTurn((n) => n + 1) };
}

export function LoadNotice({ state, onRetry }: { state: 'loading' | 'off' | 'error' | 'ready'; onRetry: () => void }) {
  const { t } = useTranslation('podcasts');
  if (state === 'off') return <Banner>{t('unavailable')}</Banner>;
  if (state !== 'error') return null;
  return (
    <Banner>
      <span className="flex flex-wrap items-center gap-3">
        {t('loadError')}
        <PillButton size="sm" variant="outline" onClick={onRetry}>{t('retry')}</PillButton>
      </span>
    </Banner>
  );
}

export function ShowCover({ show, size }: { show: PodcastShow; size: number }) {
  const style = { width: size, height: size };
  return show.coverUrl
    ? <img src={show.coverUrl} alt="" loading="lazy" style={style} className="rounded-xl object-cover flex-none bg-white/[0.06]" />
    : <span aria-hidden style={style} className="rounded-xl flex-none bg-white/[0.06]" />;
}

/** Un seul son à la fois : lancer un épisode met les autres en pause. */
const pauseOthers = (playing: HTMLMediaElement) =>
  document.querySelectorAll('audio').forEach((a) => a !== playing && a.pause());

export function EpisodeCard({ episode, badges, children }: { episode: PodcastEpisode; badges?: ReactNode; children: ReactNode }) {
  const { t } = useTranslation('podcasts');
  const fmt = useFormat();
  const { show } = episode;
  return (
    <article className="rounded-2xl border border-white/[0.08] bg-black/30 p-4 flex flex-col gap-3">
      <div className="flex gap-3.5">
        <ShowCover show={show} size={72} />
        <div className="min-w-0 flex flex-col gap-1">
          <span className="text-[13px] text-[#C4C4C4] break-words">
            <b className="text-white">{show.title}</b>
            {show.creator && <> · {t('by', { name: show.creator.name })}</>}
          </span>
          <h3 className="m-0 text-base font-bold text-white break-words">{episode.title}</h3>
          <div className="flex flex-wrap gap-x-3.5 gap-y-1 text-xs text-[#C4C4C4]">
            <span>{t(`kind.${show.kind}`)} · {show.category.name}</span>
            <span>{show.language.name}</span>
            <span>{duration(episode.durationSeconds)}</span>
            <span>
              {episode.status === 'published'
                ? t('published', { date: fmt.date(episode.publishedAt) })
                : t('sent', { date: fmt.date(episode.createdAt) })}
            </span>
            {episode.status === 'published' && <span>{t('plays', { count: episode.plays })}</span>}
          </div>
        </div>
      </div>
      {badges}
      {episode.description && <p className="m-0 text-[13px] text-[#C4C4C4] whitespace-pre-line break-words">{episode.description}</p>}
      {episode.audioUrl
        ? <audio controls preload="none" src={episode.audioUrl} aria-label={episode.title} onPlay={(e) => pauseOthers(e.currentTarget)} className="w-full max-w-[560px]" />
        : <span className="text-[13px] text-[#FF8A80]">{t('noAudio')}</span>}
      {show.status === 'hidden' && <Banner>{t('showHidden')}</Banner>}
      {children}
    </article>
  );
}

/** Motif obligatoire, montré au créateur. */
export function ReasonForm({ confirm, busy, onConfirm, onCancel }: { confirm: string; busy: boolean; onConfirm: (reason: string) => void; onCancel: () => void }) {
  const { t } = useTranslation('podcasts');
  const [reason, setReason] = useState('');
  return (
    <div className="flex flex-col gap-2.5">
      <b className="text-white text-[13px]">{t('reason.title')}</b>
      <div className="flex flex-wrap gap-2">
        {(t('reason.quick', { returnObjects: true }) as string[]).map((r) => (
          <PillButton key={r} size="sm" variant="outline" onClick={() => setReason(r)}>{r}</PillButton>
        ))}
      </div>
      <textarea
        value={reason}
        maxLength={500}
        aria-label={t('reason.title')}
        onChange={(e) => setReason(e.target.value)}
        placeholder={t('reason.placeholder')}
        className={textareaClass}
      />
      <div className="flex flex-wrap gap-2.5">
        <PillButton size="sm" disabled={busy || !reason.trim()} onClick={() => onConfirm(reason.trim())}>{confirm}</PillButton>
        <PillButton size="sm" variant="outline" disabled={busy} onClick={onCancel}>{t('cancel')}</PillButton>
      </div>
    </div>
  );
}

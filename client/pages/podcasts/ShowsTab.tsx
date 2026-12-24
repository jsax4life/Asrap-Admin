import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, PillButton, StatusBadge } from '@/components/community/CommunityUI';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ListedShow, PodcastCategory, podcastService, SHOWS_PER_PAGE } from '@/services/podcastService';
import { inputClass, Pill } from '../prepaid/shared';
import { usePodcastRun } from './usePodcastRun';
import { LoadNotice, ShowCover } from './shared';

type StatusFilter = 'all' | 'active' | 'hidden';

export default function ShowsTab() {
  const { t } = useTranslation('podcasts');
  const { run, busy } = usePodcastRun();
  const [status, setStatus] = useState<StatusFilter>('all');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [shows, setShows] = useState<ListedShow[]>([]);
  const [categories, setCategories] = useState<PodcastCategory[]>([]);
  const [total, setTotal] = useState(0);
  const [state, setState] = useState<'loading' | 'off' | 'error' | 'ready'>('loading');
  const [turn, setTurn] = useState(0);
  const [hiding, setHiding] = useState<ListedShow | null>(null);

  useEffect(() => {
    let current = true;
    podcastService.shows({ status: status === 'all' ? undefined : status, category, page }).then(
      ({ data, unavailable }) => {
        if (!current) return;
        setState(unavailable ? 'off' : 'ready');
        if (!data) return;
        setTotal(data.total);
        setCategories(data.categories);
        setShows((before) => (page === 1 ? data.shows : [...before, ...data.shows]));
      },
      () => current && setState('error')
    );
    return () => {
      current = false;
    };
  }, [status, category, page, turn]);

  const restart = () => {
    setPage(1);
    setTurn((n) => n + 1);
  };
  const act = async (show: ListedShow, change: Parameters<typeof podcastService.updateShow>[1], success: string) => {
    await run(() => podcastService.updateShow(show.id, change), success);
    restart();
  };

  if (state === 'loading' || state === 'off') return <LoadNotice state={state} onRetry={restart} />;

  return (
    <Card className="p-5 flex flex-col gap-4" label={t('titles.emissions')}>
      <div className="flex flex-wrap items-center gap-2">
        {(['all', 'active', 'hidden'] as const).map((s) => (
          <Pill key={s} active={status === s} onClick={() => { setStatus(s); setPage(1); }}>{t(`shows.${s}`)}</Pill>
        ))}
        <select aria-label={t('shows.category')} value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className={inputClass}>
          <option value="">{t('shows.allCategories')}</option>
          {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
      </div>
      <LoadNotice state={state} onRetry={restart} />
      <b className="text-white">{total === 0 ? t('shows.empty') : t('shows.count', { count: total })}</b>
      {shows.map((show) => (
        <article key={show.id} className="rounded-2xl border border-white/[0.08] bg-black/30 p-4 flex flex-wrap items-center gap-3.5">
          <ShowCover show={show} size={64} />
          <div className="min-w-0 flex-1 basis-[220px] flex flex-col gap-1">
            <b className="text-white break-words">{show.title}</b>
            <span className="text-[13px] text-[#C4C4C4]">
              {t(`kind.${show.kind}`)}{show.creator && <> · {t('by', { name: show.creator.name })}</>} · {show.language.name}
            </span>
            <span className="text-xs text-[#C4C4C4]">
              {t('shows.episodes', { count: show.episodes })} · {t('plays', { count: show.plays })}
            </span>
            <div className="flex flex-wrap gap-2 empty:hidden">
              {show.status === 'hidden' && <StatusBadge tone="orange">{t('shows.badgeHidden')}</StatusBadge>}
              {!show.ownerActive && <StatusBadge tone="red">{t('shows.badgeOwner')}</StatusBadge>}
            </div>
          </div>
          <select
            aria-label={`${t('shows.category')} · ${show.title}`}
            title={show.kind === 'sketch' ? t('shows.sketchCategory') : undefined}
            value={show.category.slug}
            disabled={busy || show.kind === 'sketch'}
            onChange={(e) => act(show, { category: e.target.value }, t('shows.categorySaved'))}
            className={inputClass}
          >
            {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
          {show.status === 'active' ? (
            <PillButton size="sm" variant="outline" disabled={busy} onClick={() => setHiding(show)}>{t('shows.hide')}</PillButton>
          ) : (
            <PillButton size="sm" disabled={busy} onClick={() => act(show, { status: 'active' }, t('shows.shownDone'))}>{t('shows.show')}</PillButton>
          )}
        </article>
      ))}
      {shows.length >= SHOWS_PER_PAGE * page && shows.length < total && (
        <PillButton variant="outline" className="self-center" onClick={() => setPage(page + 1)}>{t('shows.more')}</PillButton>
      )}

      <AlertDialog open={hiding !== null} onOpenChange={(open) => !open && setHiding(null)}>
        <AlertDialogContent className="bg-[#1C1817] border-white/[0.12] text-[#E0E0E0]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">{t('shows.hide')}</AlertDialogTitle>
            <AlertDialogDescription className="text-[#C4C4C4]">{t('shows.confirmHide', { title: hiding?.title })}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-transparent text-white border-white/[0.22] hover:bg-white/[0.06] hover:text-white">{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-[#FF0000] text-white hover:bg-[#FF0000]/90"
              onClick={() => hiding && act(hiding, { status: 'hidden' }, t('shows.hiddenDone'))}
            >
              {t('shows.hide')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

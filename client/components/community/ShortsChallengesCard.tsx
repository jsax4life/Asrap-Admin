import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import { Card, CardTitle, PillButton, StatusBadge, GridTable, PendingNote, formatCount } from '@/components/community/CommunityUI';
import { communityService, CommunityApiUnavailableError, CommunityChallenge } from '@/services/communityService';
import { songService, SongItem } from '@/services/songService';
import { artistService } from '@/services/artistService';
import { Field, inputClass, textareaClass } from '@/pages/prepaid/shared';
import { chadDay } from '@/pages/replay/shared';

const addDays = (day: string, n: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

/**
 * Défis des Shorts : liste réelle, création (titre, consigne, titre AsraPa,
 * extrait de 60 s au plus, dates), lancement puis fin.
 * Le lancement prévient les abonnés de l'artiste dans l'application.
 */
export function ShortsChallengesCard({ locale }: { locale: string }) {
  const { t } = useTranslation('community');
  const [challenges, setChallenges] = useState<CommunityChallenge[] | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const reload = () =>
    communityService
      .getChallenges()
      .then((r) => {
        setChallenges(r.data);
        setUnavailable(r.unavailable);
      })
      .catch((error) => toast.error(error instanceof Error ? error.message : t('errors.loadFailed')));

  useEffect(() => {
    reload();
  }, []);

  const changeStatus = async (c: CommunityChallenge, status: 'active' | 'ended') => {
    const question = status === 'active' ? t('challengeAdmin.confirmLaunch', { title: c.title }) : t('challengeAdmin.confirmEnd', { title: c.title });
    if (!window.confirm(question)) return;
    setBusyId(c._id);
    try {
      await communityService.setChallengeStatus(c._id, status);
      toast.success(status === 'active' ? t('challengeAdmin.launched') : t('challengeAdmin.ended'));
      await reload();
    } catch (error) {
      toast.error(
        error instanceof CommunityApiUnavailableError
          ? t('errors.apiUnavailable')
          : error instanceof Error ? error.message : t('errors.actionFailed')
      );
    } finally {
      setBusyId(null);
    }
  };

  const day = (iso?: string) => (iso ? new Date(iso).toLocaleDateString(locale, { timeZone: 'Africa/Ndjamena' }) : '—');
  const tone = (s: CommunityChallenge['status']) => (s === 'pending' ? 'orange' : s === 'active' ? 'red' : 'neutral');

  return (
    <Card className="p-5 flex flex-col gap-2.5">
      <div className="flex justify-between items-baseline flex-wrap gap-2">
        <CardTitle>{t('community.challengesTitle')}</CardTitle>
        <span className="flex gap-3 items-baseline">
          <Link to="/moderation/defis" className="text-[13px] text-[#C4C4C4] hover:text-white">
            {t('community.challengesToReview')}
          </Link>
          {!unavailable && !showForm && (
            <PillButton size="sm" onClick={() => setShowForm(true)}>
              {t('challengeAdmin.new')}
            </PillButton>
          )}
        </span>
      </div>

      {showForm && (
        <NewChallengeForm
          onClose={() => setShowForm(false)}
          onDone={() => {
            setShowForm(false);
            reload();
          }}
        />
      )}

      <GridTable
        minWidth={640}
        columns={[
          t('community.challenges.challenge'),
          t('community.challenges.artist'),
          t('challengeAdmin.dates'),
          t('community.challenges.participations'),
          t('community.challenges.status'),
          '',
        ]}
        isEmpty={!challenges || challenges.length === 0}
        empty={challenges ? t('community.challenges.empty') : t('community.notConnected')}
      >
        {challenges?.map((c) => (
          <div key={c._id} className="contents">
            <span className="flex flex-col min-w-0">
              <span className="text-white font-bold truncate">{c.title}</span>
              {c.song?.title && <span className="text-xs text-[#C4C4C4] truncate">{c.song.title}</span>}
            </span>
            <span className="text-[#E0E0E0]">{c.artistName || '—'}</span>
            <span className="text-[#E0E0E0] text-[13px]">
              {day(c.startsAt)} → {day(c.endsAt)}
            </span>
            <span className="text-[#E0E0E0]">
              {formatCount(c.participations, locale)}
              {c.picksCount ? <span className="text-[#C4C4C4]"> · {t('challengeAdmin.picks', { count: c.picksCount })}</span> : null}
            </span>
            <StatusBadge tone={tone(c.status)}>{t(`community.challenges.statuses.${c.status}`)}</StatusBadge>
            <span>
              {c.status === 'pending' && (
                <PillButton size="sm" disabled={busyId === c._id} onClick={() => changeStatus(c, 'active')}>
                  {t('challengeAdmin.launch')}
                </PillButton>
              )}
              {c.status === 'active' && (
                <PillButton size="sm" variant="outline" disabled={busyId === c._id} onClick={() => changeStatus(c, 'ended')}>
                  {t('challengeAdmin.end')}
                </PillButton>
              )}
            </span>
          </div>
        ))}
      </GridTable>
      <PendingNote>{t('challengeAdmin.help')}</PendingNote>
    </Card>
  );
}

function NewChallengeForm({ onDone, onClose }: { onDone: () => void; onClose: () => void }) {
  const { t } = useTranslation('community');
  const today = chadDay();
  const [songs, setSongs] = useState<SongItem[] | null>(null);
  // Noms de scène : la liste des titres ne les donne pas toujours.
  const [artistNames, setArtistNames] = useState<Map<string, string>>(new Map());
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    title: '',
    instructions: '',
    songId: '',
    excerptStart: '0',
    excerptEnd: '15',
    startDay: today,
    endDay: addDays(today, 7),
  });

  useEffect(() => {
    songService
      .listSongs()
      .then(setSongs)
      .catch((error) => toast.error(error instanceof Error ? error.message : t('errors.loadFailed')));
    artistService
      .listArtists({ limit: 500 })
      .then((r) => {
        const names = new Map<string, string>();
        for (const a of r?.data ?? []) {
          const name = a.stageName || a.fullName;
          if (!name) continue;
          names.set(String(a._id), name);
          if (a.artistId) names.set(String(a.artistId), name);
        }
        setArtistNames(names);
      })
      .catch(() => undefined);
  }, []);

  const artistOf = (s: SongItem) =>
    s.artist?.stageName || s.artist?.name || (s.artist?._id ? artistNames.get(String(s.artist._id)) : undefined) || '';

  const matches = useMemo(() => {
    if (!songs) return [];
    const q = query.trim().toLowerCase();
    const list = q
      ? songs.filter((s) => `${s.title} ${artistOf(s)}`.toLowerCase().includes(q))
      : songs;
    return list.slice(0, 50);
  }, [songs, query, artistNames]);

  const song = songs?.find((s) => s._id === form.songId);
  const start = Number(form.excerptStart);
  const end = Number(form.excerptEnd);
  const excerptOk =
    Number.isFinite(start) && Number.isFinite(end) && start >= 0 && end > start && end - start <= 60 && (!song?.duration || end <= song.duration);
  const daysOk = /^\d{4}-\d{2}-\d{2}$/.test(form.startDay) && /^\d{4}-\d{2}-\d{2}$/.test(form.endDay) && form.endDay >= form.startDay && form.endDay <= addDays(form.startDay, 30);
  const ready = form.title.trim().length >= 3 && !!form.songId && excerptOk && daysOk;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    try {
      await communityService.createChallenge({
        title: form.title.trim(),
        instructions: form.instructions.trim(),
        songId: form.songId,
        excerptStart: start,
        excerptEnd: end,
        startDay: form.startDay,
        endDay: form.endDay,
      });
      toast.success(t('challengeAdmin.created'));
      onDone();
    } catch (error) {
      toast.error(
        error instanceof CommunityApiUnavailableError
          ? t('errors.apiUnavailable')
          : error instanceof Error ? error.message : t('errors.actionFailed')
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} aria-label={t('challengeAdmin.new')} className="flex flex-col gap-3.5 rounded-2xl border border-white/[0.08] bg-black/30 p-4">
      <b className="text-white">{t('challengeAdmin.new')}</b>
      <div className="grid gap-3 grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
        <Field label={t('challengeAdmin.title')}>
          <input value={form.title} maxLength={80} disabled={busy} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputClass} />
        </Field>
        <Field label={t('challengeAdmin.searchSong')}>
          <input value={query} disabled={busy || !songs} onChange={(e) => setQuery(e.target.value)} className={inputClass} />
        </Field>
        <Field label={t('challengeAdmin.song')}>
          <select value={form.songId} disabled={busy || !songs} onChange={(e) => setForm({ ...form, songId: e.target.value })} className={inputClass}>
            <option value="">{songs ? t('challengeAdmin.chooseSong') : '…'}</option>
            {matches.map((s) => (
              <option key={s._id} value={s._id}>
                {artistOf(s) ? `${s.title} — ${artistOf(s)}` : s.title}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label={t('challengeAdmin.instructions')}>
        <textarea value={form.instructions} maxLength={400} disabled={busy} onChange={(e) => setForm({ ...form, instructions: e.target.value })} className={textareaClass} />
      </Field>
      <div className="grid gap-3 grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
        <Field label={t('challengeAdmin.excerptStart')}>
          <input type="number" min={0} step={1} value={form.excerptStart} disabled={busy} onChange={(e) => setForm({ ...form, excerptStart: e.target.value })} className={inputClass} />
        </Field>
        <Field label={t('challengeAdmin.excerptEnd')}>
          <input type="number" min={1} step={1} value={form.excerptEnd} disabled={busy} onChange={(e) => setForm({ ...form, excerptEnd: e.target.value })} className={inputClass} />
        </Field>
        <Field label={t('challengeAdmin.startDay')}>
          <input type="date" value={form.startDay} disabled={busy} onChange={(e) => setForm({ ...form, startDay: e.target.value })} className={inputClass} />
        </Field>
        <Field label={t('challengeAdmin.endDay')}>
          <input type="date" value={form.endDay} disabled={busy} onChange={(e) => setForm({ ...form, endDay: e.target.value })} className={inputClass} />
        </Field>
      </div>
      <span className="text-[13px] text-[#C4C4C4]">
        {song?.duration ? t('challengeAdmin.songLength', { seconds: Math.floor(song.duration) }) + ' ' : ''}
        {!excerptOk && form.songId ? t('challengeAdmin.excerptInvalid') : t('challengeAdmin.formHelp')}
      </span>
      <div className="flex flex-wrap gap-2.5">
        <PillButton type="submit" disabled={!ready || busy}>{t('challengeAdmin.create')}</PillButton>
        <PillButton type="button" variant="outline" disabled={busy} onClick={onClose}>{t('challengeAdmin.cancel')}</PillButton>
      </div>
    </form>
  );
}

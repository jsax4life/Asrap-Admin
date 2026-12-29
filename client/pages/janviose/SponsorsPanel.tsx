import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import { TriangleAlert } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { JanvioseAlert, JanvioseFriend, JanvioseSponsor, JanvioseSponsorPage, janvioseService, serverMessage } from '@/services/janvioseService';
import { FIELD } from './SettingsCard';

const BUTTON = 'border border-asra-gray-5 hover:bg-asra-gray-2 px-4 py-2 rounded-lg text-sm transition-colors disabled:opacity-40';
const FILTERS = [['', 'all'], ['winners', 'winners'], ['blocked', 'blockedOnly']] as const;

/** Alertes, liste des parrains, et la fiche de chacun. */
export function SponsorsPanel({ canBlock, onChanged }: { canBlock: boolean; onChanged: () => void }) {
  const { t } = useTranslation('janviose');
  const [alerts, setAlerts] = useState<JanvioseAlert[]>([]);
  const [data, setData] = useState<JanvioseSponsorPage | null>(null);
  const [failed, setFailed] = useState(false);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [opened, setOpened] = useState<string | null>(null);

  // La recherche part quand la personne arrête de taper.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let current = true;
    setFailed(false);
    Promise.all([janvioseService.sponsors(page, query, filter), janvioseService.alerts()])
      .then(([list, found]) => {
        if (!current) return;
        setData(list);
        setAlerts(found);
      })
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [page, query, filter, attempt]);

  const changed = useCallback(() => {
    setAttempt((n) => n + 1);
    onChanged();
  }, [onChanged]);
  const name = (s: { username: string | null }) => s.username ?? t('sponsors.deleted');

  return (
    <>
      <section className="bg-asra-gray-1 rounded-lg p-5 space-y-3">
        <h2 className="text-lg font-semibold">{t('alerts.heading')}</h2>
        {alerts.length === 0 ? <p className="text-sm text-asra-gray-7">{t('alerts.empty')}</p> : (
          <>
            <p className="text-sm text-asra-gray-7">{t('alerts.hint')}</p>
            <ul className="divide-y divide-asra-gray-2">
              {alerts.map((alert) => (
                <li key={`${alert.kind}-${alert.sponsor.id}`} className="py-2 flex flex-wrap items-center gap-3 text-sm">
                  <TriangleAlert className="w-5 h-5 text-amber-500 flex-shrink-0" />
                  <span className="flex-1 min-w-[12rem] break-words"><strong>{name(alert.sponsor)}</strong> : {t(`alerts.${alert.kind}`, { count: alert.count })}</span>
                  <button type="button" onClick={() => setOpened(alert.sponsor.id)} className={BUTTON}>{t('sponsors.see')}</button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="bg-asra-gray-1 rounded-lg p-5 space-y-4">
        <h2 className="text-lg font-semibold">{t('sponsors.heading')}</h2>
        <div className="flex flex-wrap gap-3">
          <input type="search" aria-label={t('sponsors.search')} placeholder={t('sponsors.search')} value={search} maxLength={60} onChange={(e) => setSearch(e.target.value)} className={`${FIELD} sm:max-w-xs`} />
          <div className="flex gap-2">
            {FILTERS.map(([value, key]) => (
              <button key={key} type="button" aria-pressed={filter === value} onClick={() => { setFilter(value); setPage(1); }} className={`${BUTTON} ${filter === value ? 'bg-asra-gray-5 font-semibold' : ''}`}>{t(`sponsors.${key}`)}</button>
            ))}
          </div>
        </div>
        {!data ? (
          <p className="text-asra-gray-7">
            {t(failed ? 'loadFailed' : 'loading')}
            {failed && <button type="button" onClick={() => setAttempt((n) => n + 1)} className="ml-3 text-white underline">{t('retry')}</button>}
          </p>
        ) : data.items.length === 0 ? <p className="text-asra-gray-7">{t('sponsors.empty')}</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-asra-gray-7">
                <tr>{(['name', 'friends', 'reward'] as const).map((key) => <th key={key} scope="col" className="py-2 pr-4 font-medium">{t(`sponsors.${key}`)}</th>)}<th className="py-2" /></tr>
              </thead>
              <tbody>
                {data.items.map((s) => (
                  <tr key={s.id} className="border-t border-asra-gray-2">
                    <td className="py-2 pr-4 break-all">{name(s)}{s.blockedAt && <span className="ml-2 bg-red-700 px-2 py-0.5 rounded-full text-xs">{t('sponsors.blocked')}</span>}</td>
                    <td className="py-2 pr-4 tabular-nums">{s.validated}</td>
                    <td className="py-2 pr-4">{s.reward ? t(s.reward.status === 'credited' ? 'sponsors.credited' : 'sponsors.rank', { rank: s.reward.rank }) : <span className="text-asra-gray-7">{t('sponsors.none')}</span>}</td>
                    <td className="py-2 text-right"><button type="button" onClick={() => setOpened(s.id)} className={BUTTON}>{t('sponsors.see')}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && data.pages > 1 && (
          <div className="flex items-center justify-between gap-3">
            <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className={BUTTON}>{t('sponsors.previous')}</button>
            <span className="text-sm text-asra-gray-7">{t('sponsors.page', { page: data.page, pages: data.pages })}</span>
            <button type="button" disabled={page >= data.pages} onClick={() => setPage(page + 1)} className={BUTTON}>{t('sponsors.next')}</button>
          </div>
        )}
      </section>

      <Dialog open={opened !== null} onOpenChange={(open) => !open && setOpened(null)}>
        {opened && <SponsorDetail key={opened} id={opened} canBlock={canBlock} onChanged={changed} />}
      </Dialog>
    </>
  );
}

function SponsorDetail({ id, canBlock, onChanged }: { id: string; canBlock: boolean; onChanged: () => void }) {
  const { t } = useTranslation('janviose');
  const [data, setData] = useState<(JanvioseSponsor & { friends: JanvioseFriend[] }) | null>(null);
  const [failed, setFailed] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let current = true;
    janvioseService.sponsor(id).then((found) => current && setData(found)).catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [id]);

  const act = async (action: () => Promise<JanvioseSponsor & { friends: JanvioseFriend[] }>, success: string) => {
    setBusy(true);
    try {
      setData(await action());
      setReason('');
      toast.success(success);
      onChanged();
    } catch (e) {
      toast.error(serverMessage(e) ?? t('saveFailed'));
    } finally {
      setBusy(false);
    }
  };
  const step = (f: JanvioseFriend) => {
    if (f.status === 'validated') return 'validated';
    if (!f.phoneVerified) return 'waitPhone';
    return f.reacted ? 'waitCampaign' : 'waitReact';
  };

  return (
    <DialogContent className="bg-asra-gray-1 border-asra-gray-5 text-white max-h-[85vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="break-all">{data ? data.username ?? t('sponsors.deleted') : t(failed ? 'loadFailed' : 'loading')}</DialogTitle>
        <DialogDescription className="text-asra-gray-7">{data?.code}</DialogDescription>
      </DialogHeader>
      {data && (
        <div className="space-y-4 text-sm">
          {data.blockedAt && <p className="bg-red-900/40 border border-red-700 rounded-lg px-4 py-3 break-words">{t('detail.blockedFor', { reason: data.blockedReason ?? '' })}</p>}
          <h3 className="font-semibold">{t('detail.friends')} ({data.friends.length})</h3>
          {data.friends.length === 0 && <p className="text-asra-gray-7">{t('detail.noFriends')}</p>}
          <ul className="divide-y divide-asra-gray-2">
            {data.friends.map((f) => (
              <li key={f.id} className="py-2 flex justify-between gap-4">
                <span className="break-all">{f.username ?? t('sponsors.deleted')}</span>
                <span className="text-asra-gray-7 text-right">{t(`detail.${step(f)}`)}{f.dataGranted && ` · ${t('detail.data')}`}</span>
              </li>
            ))}
          </ul>
          {canBlock && (data.blockedAt ? (
            <button type="button" disabled={busy} onClick={() => act(() => janvioseService.unblock(id), t('done.unblocked'))} className={BUTTON}>{t('detail.unblock')}</button>
          ) : (
            <div className="space-y-2">
              <label className="block space-y-1">
                <span>{t('detail.reason')}</span>
                <input type="text" value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} className={FIELD} />
              </label>
              <button type="button" disabled={busy || !reason.trim()} onClick={() => act(() => janvioseService.block(id, reason.trim()), t('done.blocked'))} className={BUTTON}>{t('detail.block')}</button>
            </div>
          ))}
        </div>
      )}
    </DialogContent>
  );
}

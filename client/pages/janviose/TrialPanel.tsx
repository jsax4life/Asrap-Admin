import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { chadDay, JanvioseTrial, janvioseService, serverMessage, TrialFriend } from '@/services/janvioseService';
import { FoundAccount, verifiedBadgeService } from '@/services/verifiedBadgeService';
import { FIELD } from './SettingsCard';

const REFRESH_MS = 5000;
const BUTTON = 'border border-asra-gray-5 hover:bg-asra-gray-2 px-4 py-2 rounded-lg text-sm transition-colors disabled:opacity-40';
const MAIN = 'bg-asra-red hover:bg-asra-red/90 disabled:opacity-40 px-5 py-2.5 rounded-lg font-medium transition-colors';

const missing = (friend: TrialFriend) => (['phoneVerified', 'reacted'] as const).filter((step) => !friend[step]);

/** Essayer la campagne sur de vrais téléphones, pour quelques comptes seulement. Rien ne touche la vraie campagne. */
export function TrialPanel() {
  const { t } = useTranslation('janviose');
  const [data, setData] = useState<JanvioseTrial | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [found, setFound] = useState<FoundAccount[] | 'failed' | null>(null);
  const [friendsNeeded, setFriendsNeeded] = useState(1);
  const [asking, setAsking] = useState<'start' | 'stop' | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await janvioseService.trial());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  // Pendant un test, le code demandé par l'ami doit apparaître sans recharger la page.
  const running = data?.running ?? false;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => document.visibilityState === 'visible' && load(), REFRESH_MS);
    return () => clearInterval(timer);
  }, [running, load]);

  useEffect(() => {
    setFound(null);
    const q = search.trim();
    if (q.length < 2) return;
    let current = true;
    const timer = setTimeout(() => {
      verifiedBadgeService.search('user', q).then((list) => current && setFound(list)).catch(() => current && setFound('failed'));
    }, 350);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [search]);

  const run = async (action: () => Promise<JanvioseTrial>, success: string) => {
    setBusy(true);
    try {
      setData(await action());
      toast.success(success);
    } catch (e) {
      toast.error(serverMessage(e) ?? t('saveFailed'));
    } finally {
      setBusy(false);
    }
  };
  const add = async (account: FoundAccount) => {
    await run(() => janvioseService.addTester(account.id), t('trial.added'));
    setSearch('');
  };

  if (!data) {
    // Serveur pas encore à jour : la page reste comme avant.
    return failed ? null : <p className="text-sm text-asra-gray-7">{t('loading')}</p>;
  }
  return (
    <section className="bg-asra-gray-1 rounded-lg p-5 space-y-5" aria-labelledby="trial-heading">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h2 id="trial-heading" className="text-lg font-semibold">{t('trial.heading')}</h2>
          <span className={`${running ? 'bg-blue-600' : 'bg-gray-600'} px-3 py-1 rounded-full text-sm font-medium`}>
            {running && data.endsAt ? t('trial.running', { date: chadDay(data.endsAt).split('-').reverse().join('/') }) : t('trial.off')}
          </span>
        </div>
        {running && <button type="button" disabled={busy} onClick={() => setAsking('stop')} className={BUTTON}>{t('trial.stop')}</button>}
      </div>
      <p className="text-sm text-asra-gray-7">{t('trial.hint')}</p>
      {failed && <p role="alert" className="text-sm text-amber-400">{t('loadFailed')}</p>}

      <div className="space-y-3">
        <h3 className="font-medium">{t('trial.testers', { count: data.testers.length, max: data.maxTesters })}</h3>
        {data.testers.length > 0 && (
          <ul className="divide-y divide-asra-gray-2">
            {data.testers.map((tester) => (
              <li key={tester.id} className="py-2 flex flex-wrap items-center gap-3">
                <div className="flex-1 min-w-[12rem] break-words">
                  <p className="font-medium">{tester.username}</p>
                  {running && (
                    <p className="text-sm text-asra-gray-7">
                      {tester.won ? t('trial.won') : tester.joined ? t('trial.progress', { done: tester.validated, total: data.friendsNeeded }) : t('trial.notJoined')}
                    </p>
                  )}
                </div>
                <button type="button" disabled={busy} onClick={() => run(() => janvioseService.removeTester(tester.id), t('trial.removed'))} className={BUTTON}>{t('trial.remove')}</button>
              </li>
            ))}
          </ul>
        )}
        <input type="search" aria-label={t('trial.search')} placeholder={t('trial.search')} value={search} maxLength={80} onChange={(e) => setSearch(e.target.value)} className={FIELD} />
        {found === 'failed' && <p className="text-sm text-asra-gray-7">{t('loadFailed')}</p>}
        {Array.isArray(found) && (found.length === 0 ? <p className="text-sm text-asra-gray-7">{t('trial.noAccount')}</p> : (
          <ul className="divide-y divide-asra-gray-2">
            {found.map((account) => (
              <li key={account.id} className="py-2 flex flex-wrap items-center gap-3">
                <p className="flex-1 min-w-[12rem] break-words">{account.name}</p>
                {data.testers.some((tester) => tester.id === account.id)
                  ? <span className="text-sm text-asra-gray-7">{t('trial.already')}</span>
                  : <button type="button" disabled={busy} onClick={() => add(account)} className={BUTTON}>{t('trial.add')}</button>}
              </li>
            ))}
          </ul>
        ))}
      </div>

      {running && (
        <div className="space-y-3">
          <h3 className="font-medium">{t('trial.friends')}</h3>
          {data.friends.length === 0 ? <p className="text-sm text-asra-gray-7">{t('trial.noFriends')}</p> : (
            <ul className="divide-y divide-asra-gray-2">
              {data.friends.map((friend) => (
                <li key={friend.id} className="py-3 flex flex-wrap items-center gap-3">
                  <div className="flex-1 min-w-[12rem] break-words">
                    <p className="font-medium">{friend.username ?? t('sponsors.deleted')}</p>
                    <p className="text-sm text-asra-gray-7">
                      {[friend.sponsor && t('trial.invitedBy', { name: friend.sponsor }),
                        friend.status === 'validated' ? t('detail.validated') : missing(friend).map((step) => t(step === 'reacted' ? 'detail.waitReact' : 'detail.waitPhone')).join(', '),
                        friend.week && t('detail.week')].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  {friend.code && (
                    <p className="text-right" role="status">
                      <span className="block text-sm text-asra-gray-7">{t('trial.code')}</span>
                      <span className="text-2xl font-bold tabular-nums tracking-widest">{friend.code}</span>
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <label className="block space-y-1 w-40">
          <span className="text-sm">{t('settings.friendsNeeded')}</span>
          <input type="number" min={1} max={10} value={friendsNeeded} onChange={(e) => setFriendsNeeded(Number(e.target.value))} className={FIELD} />
        </label>
        <button
          type="button" disabled={busy || !data.testers.length}
          onClick={() => (running ? setAsking('start') : run(() => janvioseService.startTrial(friendsNeeded), t('trial.started')))}
          className={running ? BUTTON : MAIN}
        >
          {t(running ? 'trial.restart' : 'trial.start')}
        </button>
      </div>

      <AlertDialog open={asking !== null} onOpenChange={(open) => !open && setAsking(null)}>
        {asking && (
          <AlertDialogContent className="bg-asra-gray-1 border-asra-gray-5 text-white">
            <AlertDialogHeader>
              <AlertDialogTitle>{t(`trial.${asking}Title`)}</AlertDialogTitle>
              <AlertDialogDescription className="text-asra-gray-7">{t(`trial.${asking}Body`)}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="bg-asra-gray-2 border-0 text-white hover:bg-asra-gray-5 hover:text-white">{t('confirm.cancel')}</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => (asking === 'stop' ? run(janvioseService.stopTrial, t('trial.stopped')) : run(() => janvioseService.startTrial(friendsNeeded), t('trial.started')))}
                className="bg-asra-red text-white hover:bg-asra-red/90"
              >
                {t(asking === 'stop' ? 'trial.stop' : 'trial.restart')}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </section>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/hooks/useAuth';
import { LanguageToggle } from '@/components/common/LanguageToggle';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { AccountKind, FoundAccount, serverMessage, VerifiedAccount, verifiedBadgeService } from '@/services/verifiedBadgeService';
import { isNotReady } from '@/services/promotionService';

const BUTTON = 'border border-asra-gray-5 hover:bg-asra-gray-2 px-4 py-2 rounded-lg text-sm transition-colors disabled:opacity-40';
const KINDS: AccountKind[] = ['artist', 'user'];
type Asking = { action: 'give' | 'remove'; kind: AccountKind; id: string; name: string };

/** Donner ou retirer le badge vérifié, après contrôle de l'identité. */
const VerifiedBadges = () => {
  const { t, i18n } = useTranslation('verified');
  const { user } = useAuth();
  const isSuper = user?.role === 'super_admin';
  const [accounts, setAccounts] = useState<VerifiedAccount[] | null>(null);
  const [error, setError] = useState<'loadFailed' | 'notReady' | null>(null);
  const [kind, setKind] = useState<AccountKind>('artist');
  const [search, setSearch] = useState('');
  const [found, setFound] = useState<FoundAccount[] | 'failed' | null>(null);
  const [asking, setAsking] = useState<Asking | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setAccounts(await verifiedBadgeService.list());
      setError(null);
    } catch (e) {
      setError(isNotReady(e) ? 'notReady' : 'loadFailed');
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  // La recherche part quand la personne arrête de taper.
  useEffect(() => {
    setFound(null);
    const q = search.trim();
    if (q.length < 2) return;
    let current = true;
    const timer = setTimeout(() => {
      verifiedBadgeService.search(kind, q)
        .then((list) => current && setFound(list))
        .catch(() => current && setFound('failed'));
    }, 350);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [kind, search]);

  const run = async ({ action, kind: accountKind, id }: Asking) => {
    setBusy(true);
    try {
      setAccounts(await verifiedBadgeService[action](accountKind, id));
      toast.success(t(`done.${action}`));
    } catch (e) {
      toast.error(serverMessage(e) ?? t('saveFailed'));
    } finally {
      setBusy(false);
    }
  };
  const date = (value: string) => new Date(value).toLocaleDateString(i18n.language === 'en' ? 'en-GB' : 'fr-FR');
  const verified = (id: string) => accounts?.some((a) => a.id === id && a.valid) ?? false;

  return (
    <div className="min-h-screen bg-asra-dark text-white">
      <div className="border-b border-asra-gray-2 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">{t('title')}</h1>
          <p className="text-sm text-asra-gray-7">{t('intro')}</p>
        </div>
        <LanguageToggle />
      </div>

      <div className="p-6 max-w-4xl">
        {!accounts ? (
          <div className="bg-asra-gray-1 rounded-lg p-12 text-center text-asra-gray-7">
            {t(error ?? 'loading')}
            {error && <button type="button" onClick={load} className="block mx-auto mt-4 text-white underline">{t('retry')}</button>}
          </div>
        ) : (
          <div className="space-y-6">
            <section className="bg-asra-gray-1 rounded-lg p-5 space-y-2">
              <h2 className="text-lg font-semibold">{t('rules.heading')}</h2>
              <ul className="list-disc pl-5 space-y-1 text-sm text-asra-gray-7">
                {(['followers', 'family', 'janviose', 'team'] as const).map((rule) => <li key={rule}>{t(`rules.${rule}`)}</li>)}
              </ul>
            </section>

            {isSuper && (
              <section className="bg-asra-gray-1 rounded-lg p-5 space-y-4">
                <h2 className="text-lg font-semibold">{t('find.heading')}</h2>
                <p className="text-sm text-asra-gray-7">{t('find.hint')}</p>
                <div className="flex flex-wrap gap-3">
                  <div className="flex gap-2">
                    {KINDS.map((k) => (
                      <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={`${BUTTON} ${kind === k ? 'bg-asra-gray-5 font-semibold' : ''}`}>{t(`kind.${k}`)}</button>
                    ))}
                  </div>
                  <input
                    type="search" aria-label={t(`find.${kind}`)} placeholder={t(`find.${kind}`)} value={search} maxLength={80}
                    onChange={(e) => setSearch(e.target.value)}
                    className="flex-1 min-w-[14rem] bg-asra-gray-2 border border-asra-gray-5 rounded-lg px-3 py-2 text-white"
                  />
                </div>
                {found === 'failed' && <p className="text-sm text-asra-gray-7">{t('loadFailed')}</p>}
                {Array.isArray(found) && (found.length === 0 ? <p className="text-sm text-asra-gray-7">{t('find.empty')}</p> : (
                  <ul className="divide-y divide-asra-gray-2">
                    {found.map((account) => (
                      <li key={account.id} className="py-3 flex flex-wrap items-center gap-3">
                        <div className="flex-1 min-w-[12rem] break-words">
                          <p className="font-medium">{account.name}</p>
                          <p className="text-sm text-asra-gray-7">
                            {[account.detail, account.createdAt && t('find.since', { date: date(account.createdAt) })].filter(Boolean).join(' · ')}
                          </p>
                        </div>
                        {verified(account.id)
                          ? <span className="text-sm text-asra-gray-7">{t('find.already')}</span>
                          : <button type="button" disabled={busy} onClick={() => setAsking({ action: 'give', ...account })} className="bg-asra-red hover:bg-asra-red/90 px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40">{t('give')}</button>}
                      </li>
                    ))}
                  </ul>
                ))}
              </section>
            )}

            <section className="bg-asra-gray-1 rounded-lg p-5 space-y-4">
              <h2 className="text-lg font-semibold">{t('list.heading', { count: accounts.length })}</h2>
              {accounts.length === 0 ? <p className="text-asra-gray-7">{t('list.empty')}</p> : (
                <ul className="divide-y divide-asra-gray-2">
                  {accounts.map((account) => (
                    <li key={account.kind + account.id} className="py-3 flex flex-wrap items-center gap-3">
                      <div className="flex-1 min-w-[12rem] break-words">
                        <p className="font-medium">{account.currentName ?? account.name}</p>
                        <p className="text-sm text-asra-gray-7">{t(`kind.${account.kind}`)} · {t(`how.${account.how}`)} · {t('list.since', { date: date(account.since) })}</p>
                        {!account.valid && (
                          <p className="text-sm text-amber-400">{account.currentName === null ? t('list.closed') : t('list.renamed', { name: account.name })}</p>
                        )}
                      </div>
                      {isSuper && !account.valid && account.currentName !== null && (
                        <button type="button" disabled={busy} onClick={() => setAsking({ action: 'give', kind: account.kind, id: account.id, name: account.currentName! })} className={BUTTON}>{t('giveBack')}</button>
                      )}
                      {isSuper && (
                        <button type="button" disabled={busy} onClick={() => setAsking({ action: 'remove', kind: account.kind, id: account.id, name: account.currentName ?? account.name })} className={BUTTON}>{t('remove')}</button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </div>

      <AlertDialog open={asking !== null} onOpenChange={(open) => !open && setAsking(null)}>
        {asking && (
          <AlertDialogContent className="bg-asra-gray-1 border-asra-gray-5 text-white">
            <AlertDialogHeader>
              <AlertDialogTitle>{t(`confirm.${asking.action}Title`, { name: asking.name })}</AlertDialogTitle>
              <AlertDialogDescription className="text-asra-gray-7">{t(`confirm.${asking.action}Body`)}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="bg-asra-gray-2 border-0 text-white hover:bg-asra-gray-5 hover:text-white">{t('confirm.cancel')}</AlertDialogCancel>
              <AlertDialogAction onClick={() => run(asking)} className="bg-asra-red text-white hover:bg-asra-red/90">{t(asking.action)}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </div>
  );
};

export default VerifiedBadges;

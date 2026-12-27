import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import { Send, Smartphone, User } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { LanguageToggle } from '@/components/common/LanguageToggle';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  AppUpdateNotice, AppUpdateOverview, appUpdateService, isQuietTime, isVersion, MAX_MESSAGE, NoticeStatus, serverMessage,
} from '@/services/appUpdateService';
import { isNotReady } from '@/services/promotionService';
import PhoneList from './PhoneList';

const STATUS_COLORS: Record<NoticeStatus, string> = {
  pending: 'bg-blue-600',
  done: 'bg-green-600',
  stopped: 'bg-gray-600',
};
const REFRESH_MS = 15000;

const AppUpdate = () => {
  const { t, i18n } = useTranslation('appUpdate');
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<AppUpdateOverview | null>(null);
  const [error, setError] = useState<'loadFailed' | 'notReady' | null>(null);
  const [version, setVersion] = useState('');
  const [message, setMessage] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showPhones, setShowPhones] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await appUpdateService.overview());
      setError(null);
    } catch (e) {
      setError(isNotReady(e) ? 'notReady' : 'loadFailed');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const pending = data?.notices.some((notice) => notice.status === 'pending') ?? false;

  // Suit l'envoi en cours, sans rien demander au serveur le reste du temps.
  useEffect(() => {
    if (!pending) return;
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [pending, load]);

  const run = async (action: () => Promise<void>, success: string) => {
    setBusy(true);
    try {
      await action();
      toast.success(success);
      await load();
      return true;
    } catch (e) {
      toast.error(serverMessage(e) ?? t('saveFailed'));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    const done = t(isQuietTime() ? 'done.createdQuiet' : 'done.created');
    if (await run(() => appUpdateService.create(version, message), done)) {
      setVersion('');
      setMessage('');
    }
  };
  const stop = (notice: AppUpdateNotice) => run(() => appUpdateService.stop(notice._id), t('done.stopped'));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setConfirming(true);
  };

  const shown = message.trim() || t('form.messageDefault', { version: isVersion(version) ? version.trim() : '…' });
  const canSend = Boolean(data?.enabled) && isVersion(version) && !pending && !busy;
  const field = 'w-full bg-asra-gray-2 rounded-lg px-4 py-2.5 text-white placeholder:text-asra-gray-7 focus:outline-none focus:ring-2 focus:ring-asra-red';
  const date = (value: string) => new Date(value).toLocaleString(i18n.language === 'en' ? 'en-GB' : 'fr-FR', { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <div className="min-h-screen bg-asra-dark text-white">
      <div className="border-b border-asra-gray-2 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">{t('title')}</h1>
          <p className="text-sm text-asra-gray-7">{t('intro')}</p>
        </div>
        <div className="flex items-center space-x-4">
          <LanguageToggle />
          <button onClick={() => navigate('/settings')} className="flex items-center space-x-2 hover:opacity-80 transition-opacity">
            <span className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center"><User className="w-4 h-4" /></span>
            <span className="text-sm">{user?.name || t('defaultAdminName')}</span>
          </button>
        </div>
      </div>

      <div className="p-6 max-w-5xl">
        {!data ? (
          <div className="bg-asra-gray-1 rounded-lg p-12 text-center text-asra-gray-7">
            {t(error ?? 'loading')}
            {error && <button onClick={load} className="block mx-auto mt-4 text-white underline">{t('retry')}</button>}
          </div>
        ) : (
          <div className="space-y-6">
            {!data.enabled && <p role="alert" className="bg-amber-600/20 border border-amber-600 rounded-lg px-4 py-3 text-sm">{t('disabled')}</p>}

            <section className="bg-asra-gray-1 rounded-lg p-5 space-y-4">
              <div className="flex flex-wrap items-center gap-4">
                <Smartphone className="w-8 h-8 text-asra-red flex-shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-asra-gray-7">{t('phones')}</p>
                  <p className="text-3xl font-bold">{data.phones.toLocaleString('fr-FR')}</p>
                  <p className="text-xs text-asra-gray-7">{t('phonesHint')}</p>
                </div>
                <button type="button" aria-expanded={showPhones} onClick={() => setShowPhones(!showPhones)} className="w-full sm:w-auto border border-asra-gray-5 hover:bg-asra-gray-2 px-4 py-2 rounded-lg text-sm transition-colors">
                  {t(showPhones ? 'phoneList.hide' : 'phoneList.show')}
                </button>
              </div>
              {showPhones && <PhoneList />}
            </section>

            <form onSubmit={submit} className="bg-asra-gray-1 rounded-lg p-5 grid gap-6 md:grid-cols-2">
              <div className="space-y-4">
                <h2 className="text-lg font-semibold">{t('form.heading')}</h2>
                <label className="block space-y-1">
                  <span className="text-sm">{t('form.version')}</span>
                  <input type="text" value={version} onChange={(e) => setVersion(e.target.value)} maxLength={20} placeholder="1.0.5" className={field} />
                  <span className="block text-xs text-asra-gray-7">{t('form.versionHint')}</span>
                </label>
                <label className="block space-y-1">
                  <span className="text-sm">{t('form.message')}</span>
                  <textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={MAX_MESSAGE} rows={3} className={field} />
                  <span className="block text-xs text-asra-gray-7">{message.length} / {MAX_MESSAGE}</span>
                </label>
              </div>
              <div className="space-y-4">
                <p className="text-sm text-asra-gray-7">{t('form.preview')}</p>
                <div className="bg-white text-black rounded-2xl px-4 py-3">
                  <p className="text-sm font-bold">AsraPa</p>
                  <p className="text-sm break-words">{shown}</p>
                </div>
                <p className="text-sm text-asra-gray-7">{t('form.reminder')}</p>
                {isQuietTime() && <p className="text-sm text-amber-500">{t('form.quiet')}</p>}
                <button type="submit" disabled={!canSend} className="bg-asra-red hover:bg-asra-red/90 disabled:opacity-40 px-5 py-2.5 rounded-lg font-medium transition-colors flex items-center gap-2">
                  <Send className="w-5 h-5" />
                  {t(busy ? 'form.sending' : 'form.send')}
                </button>
              </div>
            </form>

            <section>
              <h2 className="text-lg font-semibold mb-3">{t('history.heading')}</h2>
              {data.notices.length === 0 && <p className="text-asra-gray-7">{t('history.empty')}</p>}
              <ul className="space-y-3">
                {data.notices.map((notice) => (
                  <li key={notice._id} className="bg-asra-gray-1 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-semibold flex flex-wrap items-center gap-3">
                        {t('history.version', { version: notice.version })}
                        <span className={`${STATUS_COLORS[notice.status]} px-2 py-1 rounded-full text-xs font-medium`}>{t(`status.${notice.status}`)}</span>
                      </p>
                      <p className="text-sm text-asra-gray-7 break-words">{notice.message}</p>
                      <p className="text-xs text-asra-gray-7">
                        {date(notice.createdAt)} · {t('history.sent', { count: notice.sent })}
                        {notice.failed > 0 && ` · ${t('history.failed', { count: notice.failed })}`}
                      </p>
                    </div>
                    {notice.status === 'pending' && (
                      <button onClick={() => stop(notice)} disabled={busy} className="border border-asra-gray-5 hover:bg-asra-gray-2 px-4 py-2 rounded-lg text-sm transition-colors disabled:opacity-40">{t('history.stop')}</button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}
      </div>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent className="bg-asra-gray-1 border-asra-gray-5 text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>{t('confirm.title', { version: version.trim() })}</AlertDialogTitle>
            <AlertDialogDescription className="text-asra-gray-7">{t('confirm.body', { count: data?.phones ?? 0 })}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-asra-gray-2 border-0 text-white hover:bg-asra-gray-5 hover:text-white">{t('confirm.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={send} className="bg-asra-red text-white hover:bg-asra-red/90">{t('confirm.confirm')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AppUpdate;

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppUpdatePhones, appUpdateService } from '@/services/appUpdateService';
import { journalTime } from '@/services/journalService';
import { isNotReady } from '@/services/promotionService';

const BUTTON = 'border border-asra-gray-5 hover:bg-asra-gray-2 px-4 py-2 rounded-lg text-sm transition-colors disabled:opacity-40';

/** Les téléphones comptés dans l'annonce. Lecture seule. */
const PhoneList = () => {
  const { t, i18n } = useTranslation('appUpdate');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AppUpdatePhones | null>(null);
  const [error, setError] = useState<'loadFailed' | 'notReady' | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true; // Une réponse en retard ne remplace pas la page choisie ensuite.
    setData(null);
    setError(null);
    appUpdateService.phones(page)
      .then((result) => current && setData(result))
      .catch((e) => current && setError(isNotReady(e) ? 'notReady' : 'loadFailed'));
    return () => {
      current = false;
    };
  }, [page, attempt]);

  if (!data) {
    return (
      <div className="py-6 text-center text-asra-gray-7">
        <p role={error ? 'alert' : undefined}>{t(error ? `phoneList.${error}` : 'loading')}</p>
        {error && <button type="button" onClick={() => setAttempt((n) => n + 1)} className="mt-3 text-white underline">{t('retry')}</button>}
      </div>
    );
  }
  if (data.items.length === 0) return <p className="text-asra-gray-7">{t('phoneList.empty')}</p>;

  return (
    <div className="space-y-4">
      <table className="w-full text-sm text-left">
        <thead className="text-asra-gray-7">
          <tr>
            <th scope="col" className="py-2 pr-4 font-medium">{t('phoneList.name')}</th>
            <th scope="col" className="py-2 font-medium">{t('phoneList.seen')}</th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((phone) => (
            <tr key={phone.id} className="border-t border-asra-gray-2">
              <td className="py-2 pr-4 break-all">{phone.name ?? <span className="text-asra-gray-7">{t('phoneList.unknown')}</span>}</td>
              <td className="py-2 tabular-nums"><time dateTime={phone.lastSeenAt}>{journalTime(phone.lastSeenAt, i18n.language)}</time></td>
            </tr>
          ))}
        </tbody>
      </table>
      {data.pages > 1 && (
        <div className="flex items-center justify-between gap-3">
          <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className={BUTTON}>{t('phoneList.previous')}</button>
          <span className="text-sm text-asra-gray-7">{t('phoneList.page', { page: data.page, pages: data.pages })}</span>
          <button type="button" disabled={page >= data.pages} onClick={() => setPage(page + 1)} className={BUTTON}>{t('phoneList.next')}</button>
        </div>
      )}
      <p className="text-xs text-asra-gray-7">{t('phoneList.hint')}</p>
    </div>
  );
};

export default PhoneList;

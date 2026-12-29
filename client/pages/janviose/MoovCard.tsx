import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import { Download } from 'lucide-react';
import { chadDay, janvioseService, moovCsv, serverMessage } from '@/services/janvioseService';
import { FIELD } from './SettingsCard';

/** Les numéros ne s'affichent jamais à l'écran : ils partent directement dans le fichier. */
export function MoovCard() {
  const { t } = useTranslation('janviose');
  const [day, setDay] = useState(() => chadDay(new Date()));
  const [busy, setBusy] = useState(false);

  const download = async () => {
    setBusy(true);
    try {
      const list = await janvioseService.moov(day);
      if (!list.count) {
        toast(t('moov.empty'));
        return;
      }
      const url = URL.createObjectURL(new Blob(['\uFEFF', moovCsv(list, [t('moov.phone'), t('moov.at')])], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `janviose-moov-${list.day}.csv`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success(t('moov.ready', { count: list.count }));
    } catch (e) {
      toast.error(serverMessage(e) ?? t('saveFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="bg-asra-gray-1 rounded-lg p-5 space-y-4">
      <h2 className="text-lg font-semibold">{t('moov.heading')}</h2>
      <p className="text-sm text-asra-gray-7">{t('moov.intro')}</p>
      <label className="block space-y-1">
        <span className="text-sm">{t('moov.day')}</span>
        <input type="date" value={day} max={chadDay(new Date())} onChange={(e) => setDay(e.target.value)} className={`${FIELD} [color-scheme:dark]`} />
      </label>
      <button type="button" onClick={download} disabled={busy || !day} className="border border-asra-gray-5 hover:bg-asra-gray-2 disabled:opacity-40 px-5 py-2.5 rounded-lg font-medium transition-colors flex items-center gap-2">
        <Download className="w-5 h-5" />
        {t('moov.download')}
      </button>
    </section>
  );
}

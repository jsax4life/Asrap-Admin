import { FormEvent, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { JanvioseCampaign, JanvioseSettings, settingsOf } from '@/services/janvioseService';

export const FIELD = 'w-full bg-asra-gray-2 rounded-lg px-4 py-2.5 text-white placeholder:text-asra-gray-7 focus:outline-none focus:ring-2 focus:ring-asra-red';
const NUMBERS = ['friendsNeeded', 'maxRewards', 'maxData'] as const;

export function SettingsCard({ campaign, busy, onSave }: { campaign: JanvioseCampaign; busy: boolean; onSave: (settings: JanvioseSettings) => void }) {
  const { t } = useTranslation('janviose');
  const [form, setForm] = useState(() => settingsOf(campaign));
  useEffect(() => setForm(settingsOf(campaign)), [campaign]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSave(form);
  };
  return (
    <form onSubmit={submit} className="bg-asra-gray-1 rounded-lg p-5 space-y-4">
      <h2 className="text-lg font-semibold">{t('settings.heading')}</h2>
      {(['firstDay', 'lastDay'] as const).map((key) => (
        <label key={key} className="block space-y-1">
          <span className="text-sm">{t(`settings.${key}`)}</span>
          <input type="date" required value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={`${FIELD} [color-scheme:dark]`} />
        </label>
      ))}
      {NUMBERS.map((key) => (
        <label key={key} className="block space-y-1">
          <span className="text-sm">{t(`settings.${key}`)}</span>
          <input type="number" required min={key === 'friendsNeeded' ? 1 : 0} value={form[key]} onChange={(e) => setForm({ ...form, [key]: Number(e.target.value) })} className={FIELD} />
        </label>
      ))}
      <button type="submit" disabled={busy} className="bg-asra-red hover:bg-asra-red/90 disabled:opacity-40 px-5 py-2.5 rounded-lg font-medium transition-colors">{t('settings.save')}</button>
    </form>
  );
}

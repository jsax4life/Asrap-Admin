import { FormEvent, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { giftCost, JanvioseCampaign, JanvioseOverview, JanvioseSettings, settingsOf } from '@/services/janvioseService';

export const FIELD = 'w-full bg-asra-gray-2 rounded-lg px-4 py-2.5 text-white placeholder:text-asra-gray-7 focus:outline-none focus:ring-2 focus:ring-asra-red';
const NUMBERS = ['friendsNeeded', 'maxRewards', 'maxWeeks'] as const;

export function SettingsCard({ campaign, cost, busy, onSave }: { campaign: JanvioseCampaign; cost: JanvioseOverview['cost']; busy: boolean; onSave: (settings: JanvioseSettings) => void }) {
  const { t, i18n } = useTranslation('janviose');
  const [form, setForm] = useState(() => settingsOf(campaign));
  useEffect(() => setForm(settingsOf(campaign)), [campaign]);

  const [low, high] = giftCost(cost, form.maxRewards, form.maxWeeks).map((v) => v.toLocaleString(i18n.language === 'en' ? 'en-GB' : 'fr-FR'));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSave(form);
  };
  return (
    <form onSubmit={submit} className="bg-asra-gray-1 rounded-lg p-5 space-y-4 max-w-xl">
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
      <div role="status" className="border border-asra-gray-5 rounded-lg px-4 py-3 space-y-1">
        <p>{t('cost.max', { low, high })}</p>
        <p className="text-sm text-asra-gray-7">{t('cost.hint')}</p>
      </div>
      <button type="submit" disabled={busy} className="bg-asra-red hover:bg-asra-red/90 disabled:opacity-40 px-5 py-2.5 rounded-lg font-medium transition-colors">{t('settings.save')}</button>
    </form>
  );
}

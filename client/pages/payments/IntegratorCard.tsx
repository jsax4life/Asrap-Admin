import { FormEvent, ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/hooks/useAuth';
import { AccountingMonth, accountingService, chadDay } from '@/services/accountingService';
import { toAmount } from '../prepaid/shared';
import { usePaymentText } from './usePaymentText';

const EMPTY = { amount: '', reference: '', receivedOn: '', note: '' };
const input = 'bg-asra-gray-800 text-white px-3 py-2 rounded-lg border border-asra-gray-700 focus:outline-none focus:border-asra-red [color-scheme:dark]';
const quiet = 'text-asra-gray-300 underline hover:text-white disabled:opacity-50';

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="flex flex-col gap-1.5 text-sm text-asra-gray-400">{label}{children}</label>
);

/** Les clients paient l'intégrateur mobile money, qui reverse à AsraPa : encaissé, reversé, reste à recevoir. */
export default function IntegratorCard({ summary, onChanged }: { summary: AccountingMonth; onChanged: () => void }) {
  const { t } = useTranslation('payments', { keyPrefix: 'integrator' });
  const { money } = usePaymentText();
  const { user } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [cancelling, setCancelling] = useState<string | null>(null);
  const isSuper = user?.role === 'super_admin';

  const act = async (action: () => Promise<unknown>, success: string) => {
    setBusy(true);
    try {
      await action();
      toast.success(success);
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('failed'));
      return false;
    } finally {
      setBusy(false);
      onChanged();
    }
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const amount = toAmount(form.amount);
    if (!amount) return void toast.error(t('badAmount'));
    const payout = { amount, reference: form.reference.trim(), receivedOn: form.receivedOn, note: form.note.trim() };
    if (await act(() => accountingService.addPayout(payout), t('saved'))) setForm(EMPTY);
  };

  const cancel = async (id: string) => {
    await act(() => accountingService.cancelPayout(id), t('cancelDone'));
    setCancelling(null);
  };

  const figures: [string, number][] = [
    [t('collected'), summary.collected],
    [t('fees'), summary.fees],
    [t('paidOut'), summary.paidOut],
    [t('remaining'), summary.balance.remaining],
  ];

  return (
    <section className="bg-asra-gray-1 rounded-lg p-6 flex flex-col gap-5" aria-label={t('title')}>
      <div>
        <h3 className="text-xl font-bold text-white">{t('title')}</h3>
        <p className="mt-1 max-w-[80ch] text-sm text-asra-gray-400">{t('intro')}</p>
      </div>
      <dl className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 m-0">
        {figures.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse justify-end gap-1">
            <dt className="text-sm text-asra-gray-400">{label}</dt>
            <dd className="m-0 text-2xl font-bold text-white tabular-nums">{money(value)}</dd>
          </div>
        ))}
      </dl>
      {summary.uncertain > 0 && <p className="text-sm text-amber-300">{t('uncertain', { count: summary.uncertain })}</p>}

      <div className="border-t border-asra-gray-700 pt-5 flex flex-col gap-3">
        <h4 className="font-bold text-white">{t('payouts')}</h4>
        {summary.payouts.length === 0 && <span className="text-sm text-asra-gray-400">{t('none')}</span>}
        {summary.payouts.map((p) => (
          <div key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-asra-gray-300">
            <span className="tabular-nums">{p.receivedOn.split('-').reverse().join('/')}</span>
            <b className={`tabular-nums text-white ${p.cancelled ? 'line-through opacity-60' : ''}`}>{money(p.amount)}</b>
            <span className="break-all">{p.reference}</span>
            {p.note && <span className="break-words">{p.note}</span>}
            {p.cancelled ? <span>({t('cancelled')})</span> : isSuper && (cancelling === p.id ? (
              <>
                <button type="button" disabled={busy} onClick={() => void cancel(p.id)} className="text-red-400 underline disabled:opacity-50">{t('confirmCancel')}</button>
                <button type="button" disabled={busy} onClick={() => setCancelling(null)} className={quiet}>{t('keep')}</button>
              </>
            ) : (
              <button type="button" disabled={busy} onClick={() => setCancelling(p.id)} className={quiet}>{t('cancel')}</button>
            ))}
          </div>
        ))}
        {isSuper ? (
          <form onSubmit={save} className="flex flex-wrap items-end gap-3 pt-2">
            <Field label={t('amount')}>
              <input required inputMode="numeric" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className={`${input} w-40`} />
            </Field>
            <Field label={t('reference')}>
              <input required maxLength={80} value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} className={`${input} w-52`} />
            </Field>
            <Field label={t('receivedOn')}>
              <input required type="date" max={chadDay()} value={form.receivedOn} onChange={(e) => setForm({ ...form, receivedOn: e.target.value })} className={input} />
            </Field>
            <Field label={t('note')}>
              <input maxLength={300} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className={`${input} w-56`} />
            </Field>
            <button type="submit" disabled={busy} className="bg-asra-red text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-600 disabled:opacity-50">{t('save')}</button>
          </form>
        ) : (
          <span className="text-sm text-asra-gray-400">{t('superOnly')}</span>
        )}
      </div>
    </section>
  );
}

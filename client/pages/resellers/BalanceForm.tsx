import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardTitle, PillButton } from '@/components/community/CommunityUI';
import { resellerService, PaymentMethod, Reseller } from '@/services/resellerService';
import { Field, Pill, inputClass, toAmount, useFormat, useRun } from './shared';

const METHODS: PaymentMethod[] = ['cash', 'mobile_money', 'bank_transfer'];
type Mode = 'topUp' | 'add' | 'remove';

/** Recharge (money received) or correction (mistake, with a reason). Always confirmed before it is sent. */
export default function BalanceForm({ reseller, onDone }: { reseller: Reseller; onDone: () => void }) {
  const { t } = useTranslation('resellers');
  const f = useFormat();
  const { run, busy } = useRun();
  const [mode, setMode] = useState<Mode>('topUp');
  const [amountText, setAmountText] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [detail, setDetail] = useState('');
  const [confirming, setConfirming] = useState(false);
  // Kept when the network fails, so that sending the same operation again never counts twice.
  const requestId = useRef(crypto.randomUUID());

  const amount = toAmount(amountText);
  const tooMuch = mode === 'remove' && amount !== null && amount > reseller.balance;
  // Same rule as the server: a payment reference counts once, so it must be given (cash has none).
  const needsReference = mode === 'topUp' && method !== 'cash';
  const detailOk = needsReference ? detail.replace(/[^\p{L}\p{N}]/gu, '').length >= 4 : mode === 'topUp' || detail.trim() !== '';
  const ready = amount !== null && !tooMuch && detailOk;

  const change = (apply: () => void) => {
    apply();
    setConfirming(false);
    requestId.current = crypto.randomUUID();
  };

  const send = async () => {
    if (!amount) return;
    const ok = await run(
      () =>
        mode === 'topUp'
          ? resellerService.topUp(reseller.id, { amount, paymentMethod: method, reference: detail.trim(), requestId: requestId.current })
          : resellerService.adjust(reseller.id, { amount: mode === 'add' ? amount : -amount, reason: detail.trim(), requestId: requestId.current }),
      t(`balance.done.${mode === 'topUp' ? 'topUp' : 'adjust'}`)
    );
    if (ok) {
      change(() => {
        setAmountText('');
        setDetail('');
      });
      onDone();
    }
  };

  return (
    <Card label={t('balance.title')} className="p-5 flex flex-col gap-3.5">
      <CardTitle>{t('balance.title')}</CardTitle>
      <div className="flex flex-wrap gap-2">
        {(['topUp', 'add', 'remove'] as const).map((m) => (
          <Pill key={m} active={mode === m} onClick={() => change(() => setMode(m))}>{t(`balance.modes.${m}`)}</Pill>
        ))}
      </div>
      <div className="grid gap-3 grid-cols-[repeat(auto-fit,minmax(190px,1fr))]">
        <Field label={t('balance.amount')}>
          <input inputMode="numeric" value={amountText} disabled={busy} onChange={(e) => change(() => setAmountText(e.target.value))} className={inputClass} />
        </Field>
        {mode === 'topUp' && (
          <Field label={t('balance.method')}>
            <select value={method} disabled={busy} onChange={(e) => change(() => setMethod(e.target.value as PaymentMethod))} className={inputClass}>
              {METHODS.map((m) => <option key={m} value={m}>{t(`methods.${m}`)}</option>)}
            </select>
          </Field>
        )}
        <Field label={t(mode !== 'topUp' ? 'balance.reason' : needsReference ? 'balance.referenceRequired' : 'balance.reference')}>
          <input value={detail} disabled={busy} maxLength={mode === 'topUp' ? 120 : 300} onChange={(e) => change(() => setDetail(e.target.value))} className={inputClass} />
        </Field>
      </div>
      {needsReference && <span className="text-[13px] text-[#C4C4C4]">{t('balance.referenceHelp')}</span>}
      {tooMuch && <span role="alert" className="text-[13px] text-[#FF8A80]">{t('balance.tooMuch', { balance: f.fcfa(reseller.balance) })}</span>}
      {confirming ? (
        <div className="flex flex-wrap gap-2.5 items-center">
          <b className="flex-1 min-w-[220px] text-sm text-white">{t(`balance.confirm.${mode}`, { amount: f.fcfa(amount), name: reseller.name })}</b>
          <PillButton variant="outline" disabled={busy} onClick={() => setConfirming(false)}>{t('cancel')}</PillButton>
          <PillButton disabled={busy} onClick={send}>{t('balance.yes')}</PillButton>
        </div>
      ) : (
        <PillButton className="self-start" disabled={!ready} onClick={() => setConfirming(true)}>{t(`balance.modes.${mode}`)}</PillButton>
      )}
    </Card>
  );
}

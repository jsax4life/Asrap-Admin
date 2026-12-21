import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardTitle, PillButton } from '@/components/community/CommunityUI';
import { Field, inputClass } from '../prepaid/shared';
import { PlanId, RevenueRules, RulesState, revenueService } from '@/services/revenueService';

const PLANS: PlanId[] = ['student', 'premium', 'family'];
const CHOICES = {
  poolMode: ['global', 'per_user'],
  vatOrder: ['vat_then_commission', 'commission_then_vat'],
  proration: ['days', 'full_month'],
  emptyPool: ['shared', 'carry', 'asrapa'],
} as const;
type ChoiceField = keyof typeof CHOICES;

/** 6500 → "65" ; 1925 → "19,25". */
const bpToText = (bp: number | null) => (bp == null ? '' : String(bp / 100).replace('.', ','));
/** "19,25" → 1925 ; "" → null ; invalid → NaN. */
function textToBp(text: string): number | null {
  const v = text.trim().replace(',', '.');
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n * 100) : NaN;
}
function textToInt(text: string): number | null {
  const v = text.replace(/\s/g, '');
  if (!v) return null;
  const n = Number(v);
  return Number.isInteger(n) ? n : NaN;
}

type Form = Record<string, string>;

function toForm(r: RevenueRules): Form {
  const f: Form = {
    artistShare: bpToText(r.artistShareBp),
    vatRate: bpToText(r.vatRateBp),
    payoutThreshold: String(r.payoutThreshold),
    payoutEveryMonths: String(r.payoutEveryMonths),
    packArtistShare: bpToText(r.packArtistShareBp),
    capPerUserSongDay: r.capPerUserSongDay == null ? '' : String(r.capPerUserSongDay),
    capPerUserDay: r.capPerUserDay == null ? '' : String(r.capPerUserDay),
    gatewayFee: bpToText(r.gatewayFeeBp),
  };
  PLANS.forEach((p) => {
    f[`${p}.price`] = String(r.plans[p].price);
    f[`${p}.commission`] = String(r.plans[p].distributorCommission);
    f[`${p}.vat`] = r.plans[p].vat ? '1' : '0';
  });
  (Object.keys(CHOICES) as ChoiceField[]).forEach((k) => { f[k] = r[k] ?? ''; });
  return f;
}

function toRules(f: Form): RevenueRules {
  const plans = {} as RevenueRules['plans'];
  PLANS.forEach((p) => {
    plans[p] = { price: textToInt(f[`${p}.price`]) as number, vat: f[`${p}.vat`] === '1', distributorCommission: textToInt(f[`${p}.commission`]) as number };
  });
  return {
    artistShareBp: textToBp(f.artistShare) as number,
    vatRateBp: textToBp(f.vatRate) as number,
    payoutThreshold: textToInt(f.payoutThreshold) as number,
    payoutEveryMonths: textToInt(f.payoutEveryMonths) as number,
    packArtistShareBp: textToBp(f.packArtistShare) as number,
    plans,
    capPerUserSongDay: textToInt(f.capPerUserSongDay),
    capPerUserDay: textToInt(f.capPerUserDay),
    gatewayFeeBp: textToBp(f.gatewayFee),
    poolMode: (f.poolMode || null) as RevenueRules['poolMode'],
    vatOrder: (f.vatOrder || null) as RevenueRules['vatOrder'],
    proration: (f.proration || null) as RevenueRules['proration'],
    emptyPool: (f.emptyPool || null) as RevenueRules['emptyPool'],
  };
}

export default function RulesCard({
  state,
  canEdit,
  onSaved,
  run,
  busy,
}: {
  state: RulesState;
  canEdit: boolean;
  onSaved: (s: RulesState) => void;
  run: (action: () => Promise<unknown>, success: string) => Promise<boolean>;
  busy: boolean;
}) {
  const { t } = useTranslation('revenue');
  const [form, setForm] = useState<Form>(() => toForm(state.rules));
  useEffect(() => setForm(toForm(state.rules)), [state]);
  const set = (k: string) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = () => run(async () => {
    const rules = toRules(form);
    const numbers = [rules.artistShareBp, rules.vatRateBp, rules.payoutThreshold, rules.payoutEveryMonths, rules.packArtistShareBp,
      rules.capPerUserSongDay, rules.capPerUserDay, rules.gatewayFeeBp, ...PLANS.flatMap((p) => [rules.plans[p].price, rules.plans[p].distributorCommission])];
    if (numbers.some((n) => Number.isNaN(n))) throw new Error(t('rules.invalidNumber'));
    onSaved(await revenueService.saveRules(rules));
  }, t('rules.saved'));

  const num = (k: string, label: string, suffix?: string) => (
    <Field label={label}>
      <div className="flex items-center gap-2">
        <input aria-label={label} className={`${inputClass} w-full`} inputMode="decimal" value={form[k]} onChange={set(k)} disabled={!canEdit} placeholder={t('rules.notDecided')} />
        {suffix && <span className="text-[13px] text-[#C4C4C4] shrink-0">{suffix}</span>}
      </div>
    </Field>
  );
  const choice = (k: ChoiceField) => (
    <Field label={t(`rules.${k}.label`)}>
      <select className={inputClass} value={form[k]} onChange={set(k)} disabled={!canEdit}>
        <option value="">{t('rules.notDecided')}</option>
        {CHOICES[k].map((v) => <option key={v} value={v}>{t(`rules.${k}.${v}`)}</option>)}
      </select>
    </Field>
  );

  return (
    <Card className="p-5 flex flex-col gap-4" label={t('rules.title')}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <CardTitle>{t('rules.title')}</CardTitle>
        <span className="text-xs text-[#C4C4C4]">{state.saved ? t('rules.savedState') : t('rules.defaultState')}</span>
      </div>
      <p className="m-0 text-[13px] text-[#C4C4C4]">{t('rules.intro')}</p>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {num('artistShare', t('rules.artistShare'), '%')}
        {num('vatRate', t('rules.vatRate'), '%')}
        {num('packArtistShare', t('rules.packArtistShare'), '%')}
        {num('payoutThreshold', t('rules.payoutThreshold'), 'FCFA')}
        {num('payoutEveryMonths', t('rules.payoutEveryMonths'), t('rules.months'))}
        {num('gatewayFee', t('rules.gatewayFee'), '%')}
        {num('capPerUserSongDay', t('rules.capPerUserSongDay'))}
        {num('capPerUserDay', t('rules.capPerUserDay'))}
      </div>

      <div className="flex flex-col gap-2">
        <b className="text-sm text-white">{t('rules.plansTitle')}</b>
        <div className="overflow-x-auto">
          <div className="grid grid-cols-4 gap-x-3.5 gap-y-2 items-center text-[13px] min-w-[560px]">
            <span className="text-[#C4C4C4]">{t('rules.plan')}</span>
            <span className="text-[#C4C4C4]">{t('rules.price')}</span>
            <span className="text-[#C4C4C4]">{t('rules.vat')}</span>
            <span className="text-[#C4C4C4]">{t('rules.commission')}</span>
            {PLANS.map((p) => (
              <div key={p} className="contents">
                <span className="text-white font-bold">{t(`plans.${p}`)}</span>
                <input aria-label={`${t('rules.price')} ${t(`plans.${p}`)}`} className={inputClass} inputMode="numeric" value={form[`${p}.price`]} onChange={set(`${p}.price`)} disabled={!canEdit} />
                <select aria-label={`${t('rules.vat')} ${t(`plans.${p}`)}`} className={inputClass} value={form[`${p}.vat`]} onChange={set(`${p}.vat`)} disabled={!canEdit}>
                  <option value="1">{t('rules.yes')}</option>
                  <option value="0">{t('rules.no')}</option>
                </select>
                <input aria-label={`${t('rules.commission')} ${t(`plans.${p}`)}`} className={inputClass} inputMode="numeric" value={form[`${p}.commission`]} onChange={set(`${p}.commission`)} disabled={!canEdit} />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <b className="text-sm text-white">{t('rules.decisionsTitle')}</b>
        <div className="grid gap-3.5 sm:grid-cols-2">
          {choice('poolMode')}
          {choice('vatOrder')}
          {choice('proration')}
          {choice('emptyPool')}
        </div>
      </div>

      {canEdit ? (
        <div className="flex justify-end">
          <PillButton onClick={save} disabled={busy}>{t('rules.save')}</PillButton>
        </div>
      ) : (
        <span className="text-xs text-[#C4C4C4]">{t('rules.superAdminOnly')}</span>
      )}
    </Card>
  );
}

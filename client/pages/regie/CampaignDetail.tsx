import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardTitle, PillButton, StatusBadge } from '@/components/community/CommunityUI';
import { canCancel, Campaign, CampaignStep, hasPosters, monthLabel, NEXT_STEP, nextMonths, regieService } from '@/services/regieService';
import { Promotion, promotionService } from '@/services/promotionService';
import { DefList, toAmount } from '../prepaid/shared';
import { Field, inputClass, useContents, useFormat, useLocale, useRun } from './shared';
import { TONES } from './CampaignsTab';

export function CampaignDetail({ campaign: c, onDone }: { campaign: Campaign; onDone: (c: Campaign) => void }) {
  const { t } = useTranslation('regie');
  const f = useFormat();
  const locale = useLocale();
  const contents = useContents();
  const { run, busy } = useRun();
  const [price, setPrice] = useState(String(c.price));
  const [month, setMonth] = useState(c.month);
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');
  const next = NEXT_STEP[c.status];
  const needsPhoto = next === 'start' && hasPosters(c.needs) && c.photos.length === 0;

  const act = async (action: () => Promise<{ campaign: Campaign }>, success: string) => {
    let updated: Campaign | undefined;
    if (await run(async () => { updated = (await action()).campaign; }, success) && updated) onDone(updated);
  };
  const step = (action: CampaignStep, note?: string) => act(() => regieService.step(c._id, action, note), t(`done.${action}`));
  const amount = toAmount(price);
  const months = [...new Set([...nextMonths(12), c.month])].sort();

  return (
    <Card className="p-5 flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <CardTitle>{c.clientName}</CardTitle>
        <StatusBadge tone={TONES[c.status]}>{t(`status.${c.status}`)}</StatusBadge>
      </div>
      <DefList
        rows={[
          [t('campaigns.pack'), `${t(`packs.${c.pack}`)} (${t(`audience.${c.audience}`)})`],
          [t('campaigns.month'), monthLabel(c.month, locale)],
          [t('campaigns.price'), f.fcfa(c.price)],
          [t('campaigns.phone'), c.phone || '—'],
          [t('campaigns.subject'), c.subject || '—'],
          [t('campaigns.contents'), contents(c).join(' · ')],
        ]}
      />

      {c.status === 'requested' && (
        <div className="flex flex-wrap items-end gap-3">
          <Field label={t('campaigns.agreedPrice')}><input className={inputClass} inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} /></Field>
          <Field label={t('campaigns.month')}>
            <select className={inputClass} value={month} onChange={(e) => setMonth(e.target.value)}>{months.map((m) => <option key={m} value={m}>{monthLabel(m, locale)}</option>)}</select>
          </Field>
          <PillButton variant="outline" disabled={busy || !amount || (amount === c.price && month === c.month)} onClick={() => act(() => regieService.editCampaign(c._id, { price: amount ?? c.price, month }), t('done.edit'))}>{t('campaigns.save')}</PillButton>
        </div>
      )}

      {c.supports.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="m-0 text-sm font-bold text-white">{t('campaigns.booked', { count: c.supports.length })}</h3>
          <ul className="m-0 pl-4 list-disc text-sm max-h-48 overflow-y-auto">
            {c.supports.map((s, i) => <li key={i}>{t(`types.${s.type}`)} : {s.name}, {s.place}</li>)}
          </ul>
        </section>
      )}

      {(['paid', 'running'].includes(c.status) || c.photos.length > 0) && (
        <section className="flex flex-col gap-2.5">
          <h3 className="m-0 text-sm font-bold text-white">{t('campaigns.photos')}</h3>
          <div className="flex flex-wrap gap-2">
            {c.photos.map((url) => <a key={url} href={url} target="_blank" rel="noreferrer"><img src={url} alt={t('campaigns.photoAlt')} className="h-24 w-32 object-cover rounded-xl" /></a>)}
          </div>
          {['paid', 'running'].includes(c.status) && (
            <Field label={t('campaigns.addPhoto')}>
              <input type="file" accept="image/*" disabled={busy} className="text-sm text-white"
                onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void act(() => regieService.addPhoto(c._id, file), t('done.photo')); }} />
            </Field>
          )}
        </section>
      )}

      {!['requested', 'cancelled'].includes(c.status) && <Report campaign={c} busy={busy} onLink={(ids) => act(() => regieService.linkPromotions(c._id, ids), t('done.link'))} />}

      {needsPhoto && <p className="m-0 text-[13px] text-[#F0995A]">{t('campaigns.photoFirst')}</p>}
      <div className="flex flex-wrap gap-2">
        {next && <PillButton disabled={busy || needsPhoto} onClick={() => step(next)}>{t(`steps.${next}`)}</PillButton>}
        {canCancel(c.status) && !cancelling && <PillButton variant="outline" onClick={() => setCancelling(true)}>{t('steps.cancel')}</PillButton>}
      </div>
      {cancelling && (
        <div className="flex flex-col gap-2.5">
          <Field label={t('campaigns.reason')}><input className={inputClass} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
          {c.status === 'paid' && <p className="m-0 text-[13px] text-[#F0995A]">{t('campaigns.refundWarning')}</p>}
          <div className="flex gap-2">
            <PillButton disabled={busy || !reason.trim()} onClick={() => step('cancel', reason)}>{t('campaigns.confirmCancel')}</PillButton>
            <PillButton variant="outline" onClick={() => setCancelling(false)}>{t('close')}</PillButton>
          </div>
        </div>
      )}

      <details className="text-[13px] text-[#C4C4C4]">
        <summary className="cursor-pointer">{t('campaigns.history')}</summary>
        <ul className="mt-2 pl-4 list-disc">{c.history.map((h, i) => <li key={i}>{new Date(h.at).toLocaleString(locale)} : {t(`history.${h.action}`)}{h.note && h.action === 'cancel' ? ` (${h.note})` : ''}</li>)}</ul>
      </details>
    </Card>
  );
}

/** Vues et clics réels des annonces liées. */
function Report({ campaign, busy, onLink }: { campaign: Campaign; busy: boolean; onLink: (ids: string[]) => void }) {
  const { t } = useTranslation('regie');
  const f = useFormat();
  const [ads, setAds] = useState<Promotion[] | null>(null);
  const linked = campaign.ads.map((a) => a.id);
  useEffect(() => { promotionService.list().then(setAds).catch(() => setAds([])); }, []);
  const available = (ads ?? []).filter((a) => !linked.includes(a._id));
  const total = (key: 'views' | 'clicks') => campaign.ads.reduce((sum, ad) => sum + ad[key], 0);
  return (
    <section className="flex flex-col gap-2.5">
      <h3 className="m-0 text-sm font-bold text-white">{t('report.title')}</h3>
      {campaign.ads.length === 0 ? <p className="m-0 text-[13px] text-[#C4C4C4]">{t('report.none')}</p> : (
        <>
          <p className="m-0 text-white"><b className="text-2xl tabular-nums">{f.count(total('views'))}</b> {t('report.views')} · <b className="text-2xl tabular-nums">{f.count(total('clicks'))}</b> {t('report.clicks')}</p>
          <ul className="m-0 p-0 list-none flex flex-col gap-2">
            {campaign.ads.map((ad) => (
              <li key={ad.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.05] text-sm">
                <span className="min-w-0 break-words">{ad.title} · {t(`placements.${ad.placement}`)} : {f.count(ad.views)} / {f.count(ad.clicks)}</span>
                <PillButton size="sm" variant="outline" disabled={busy} onClick={() => onLink(linked.filter((id) => id !== ad.id))}>{t('report.unlink')}</PillButton>
              </li>
            ))}
          </ul>
        </>
      )}
      {available.length > 0 && (
        <Field label={t('report.link')}>
          <select className={inputClass} disabled={busy} value="" onChange={(e) => e.target.value && onLink([...linked, e.target.value])}>
            <option value="">{t('report.choose')}</option>
            {available.map((a) => <option key={a._id} value={a._id}>{a.title}</option>)}
          </select>
        </Field>
      )}
    </section>
  );
}

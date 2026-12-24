import { FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { BadgeTone, Card, CardTitle, PillButton, StatusBadge } from '@/components/community/CommunityUI';
import { Audience, Campaign, CampaignStatus, monthLabel, nextMonths, RegieOverview, regieService } from '@/services/regieService';
import { EmptyState } from '../shop/shared';
import { CampaignDetail } from './CampaignDetail';
import { Field, inputClass, Pill, useFormat, useLocale, useRun } from './shared';

export const TONES: Record<CampaignStatus, BadgeTone> = {
  requested: 'orange', reserved: 'orange', paid: 'neutral', running: 'neutral', ended: 'neutral', cancelled: 'red',
};
const FILTERS = { open: ['requested', 'reserved', 'paid', 'running'], ended: ['ended'], cancelled: ['cancelled'] } as const;
type Filter = keyof typeof FILTERS;

export default function CampaignsTab({ data, onChange }: { data: RegieOverview; onChange: () => Promise<void> }) {
  const { t } = useTranslation('regie');
  const f = useFormat();
  const locale = useLocale();
  const [filter, setFilter] = useState<Filter>('open');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const inFilter = (name: Filter) => data.campaigns.filter((c) => (FILTERS[name] as readonly string[]).includes(c.status));
  const shown = inFilter(filter);
  const selected = data.campaigns.find((c) => c._id === selectedId);
  const follow = (campaign: Campaign) => {
    setSelectedId(campaign._id);
    setAdding(false);
    setFilter((Object.keys(FILTERS) as Filter[]).find((k) => (FILTERS[k] as readonly string[]).includes(campaign.status)) ?? 'open');
    void onChange();
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2 flex-wrap">
          {(Object.keys(FILTERS) as Filter[]).map((name) => (
            <Pill key={name} active={filter === name} onClick={() => setFilter(name)}>{t(`campaigns.filters.${name}`)} ({inFilter(name).length})</Pill>
          ))}
        </div>
        <PillButton onClick={() => { setAdding(true); setSelectedId(null); }}>{t('campaigns.add')}</PillButton>
      </div>
      <div className="grid gap-4 grid-cols-1 xl:grid-cols-[1fr_1.2fr] items-start">
        <div className="flex flex-col gap-2.5">
          {shown.length === 0 && <EmptyState title={t('campaigns.empty')}>{t('campaigns.emptyHint')}</EmptyState>}
          {shown.map((c) => (
            <button
              key={c._id}
              type="button"
              aria-pressed={c._id === selectedId}
              onClick={() => { setSelectedId(c._id); setAdding(false); }}
              className={cn('text-left rounded-3xl border px-5 py-4 flex flex-wrap justify-between gap-3',
                c._id === selectedId ? 'border-[#FF0000] bg-[rgba(255,0,0,0.08)]' : 'border-white/[0.08] bg-[rgba(28,24,23,0.9)] hover:border-white/[0.25]')}
            >
              <span className="min-w-0 flex flex-col gap-1">
                <b className="text-white break-words">{c.clientName}</b>
                <span className="text-[13px] text-[#C4C4C4]">{t(`audience.${c.audience}`)} · {t(`packs.${c.pack}`)} · {monthLabel(c.month, locale)}</span>
              </span>
              <span className="flex flex-col items-end gap-1.5">
                <StatusBadge tone={TONES[c.status]}>{t(`status.${c.status}`)}</StatusBadge>
                <span className="text-sm tabular-nums">{f.fcfa(c.price)}</span>
              </span>
            </button>
          ))}
        </div>
        {adding ? <NewCampaign data={data} onDone={follow} onClose={() => setAdding(false)} />
          : selected ? <CampaignDetail key={selected._id} campaign={selected} onDone={follow} />
            : shown.length > 0 && <Card className="p-8 text-sm text-[#C4C4C4]">{t('campaigns.choose')}</Card>}
      </div>
    </>
  );
}

/** Demande reçue au téléphone, sur WhatsApp ou au bureau. */
function NewCampaign({ data, onDone, onClose }: { data: RegieOverview; onDone: (c: Campaign) => void; onClose: () => void }) {
  const { t } = useTranslation('regie');
  const f = useFormat();
  const locale = useLocale();
  const { run, busy } = useRun();
  const months = nextMonths(12);
  const [audience, setAudience] = useState<Audience>('advertiser');
  const packs = data.packs.filter((p) => p.audience === audience);
  const [form, setForm] = useState({ clientName: '', phone: '', pack: packs[0]?.id ?? '', month: months[1], subject: '' });
  const set = (change: Partial<typeof form>) => setForm((v) => ({ ...v, ...change }));
  const change = (next: Audience) => { setAudience(next); set({ pack: data.packs.find((p) => p.audience === next)?.id ?? '' }); };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    let created: Campaign | undefined;
    if (await run(async () => { created = (await regieService.createCampaign({ audience, ...form })).campaign; }, t('campaigns.added')) && created) onDone(created);
  };
  return (
    <Card className="p-5">
      <form onSubmit={submit} className="flex flex-col gap-3.5">
        <CardTitle>{t('campaigns.add')}</CardTitle>
        <div className="flex gap-2">
          {(['advertiser', 'artist'] as const).map((a) => <Pill key={a} active={audience === a} onClick={() => change(a)}>{t(`audience.${a}`)}</Pill>)}
        </div>
        <Field label={t('campaigns.client')}><input className={inputClass} required maxLength={80} value={form.clientName} onChange={(e) => set({ clientName: e.target.value })} /></Field>
        <Field label={t('campaigns.phone')}><input className={inputClass} required inputMode="tel" maxLength={20} value={form.phone} onChange={(e) => set({ phone: e.target.value })} /></Field>
        <Field label={t('campaigns.pack')}>
          <select className={inputClass} value={form.pack} onChange={(e) => set({ pack: e.target.value })}>
            {packs.map((p) => <option key={p.id} value={p.id}>{t(`packs.${p.id}`)}, {f.fcfa(p.price)}</option>)}
          </select>
        </Field>
        <Field label={t('campaigns.month')}>
          <select className={inputClass} value={form.month} onChange={(e) => set({ month: e.target.value })}>
            {months.map((m) => <option key={m} value={m}>{monthLabel(m, locale)}</option>)}
          </select>
        </Field>
        <Field label={t('campaigns.subject')}><input className={inputClass} maxLength={200} value={form.subject} onChange={(e) => set({ subject: e.target.value })} /></Field>
        <div className="flex gap-2">
          <PillButton type="submit" disabled={busy}>{t('campaigns.create')}</PillButton>
          <PillButton variant="outline" onClick={onClose}>{t('close')}</PillButton>
        </div>
      </form>
    </Card>
  );
}

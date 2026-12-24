import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardTitle, PillButton, StatusBadge } from '@/components/community/CommunityUI';
import { nextMonths, regieService, Support, SUPPORT_TYPES, SupportForm, SupportType } from '@/services/regieService';
import { EmptyState } from '../shop/shared';
import { Field, inputClass, loadError, useRun } from './shared';

const EMPTY: SupportForm = { type: 'news_board', name: '', place: '', places: 4, authorized: false, isActive: true };

export default function SupportsTab() {
  const { t } = useTranslation('regie');
  const { run, busy } = useRun();
  const [supports, setSupports] = useState<Support[] | null>(null);
  const [form, setForm] = useState<SupportForm>(EMPTY);
  const [editing, setEditing] = useState<string | null>(null);

  const load = useCallback(() =>
    regieService.calendar(nextMonths(1)[0]).then((r) => setSupports(r.supports)).catch((e) => loadError(e, t('loadFailed'))), [t]);
  useEffect(() => { void load(); }, [load]);

  const set = (change: Partial<SupportForm>) => setForm((f) => ({ ...f, ...change }));
  const close = () => { setEditing(null); setForm(EMPTY); };
  const save = async (event: FormEvent) => {
    event.preventDefault();
    const done = await run(() => (editing ? regieService.updateSupport(editing, form) : regieService.createSupport(form)), t(editing ? 'supports.saved' : 'supports.added'));
    if (done) { close(); void load(); }
  };
  const remove = async (support: Support) => {
    if (!window.confirm(t('supports.removeConfirm', { name: support.name, interpolation: { escapeValue: false } }))) return;
    if (await run(() => regieService.removeSupport(support._id), t('supports.removed'))) { if (editing === support._id) close(); void load(); }
  };
  const edit = ({ _id, type, name, place, places, authorized, isActive }: Support) => {
    setEditing(_id);
    setForm({ type, name, place, places, authorized, isActive });
  };

  return (
    <div className="grid gap-4 grid-cols-1 xl:grid-cols-[1.5fr_1fr] items-start">
      <div className="flex flex-col gap-3">
        {supports?.length === 0 && <EmptyState title={t('supports.empty')}>{t('supports.emptyHint')}</EmptyState>}
        {!supports && <p role="status" className="m-0">{t('loading')}</p>}
        {supports?.map((s) => (
          <Card key={s._id} className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex flex-col gap-1">
              <b className="text-white break-words">{s.name}</b>
              <span className="text-[13px] text-[#C4C4C4] break-words">
                {t(`types.${s.type}`)} · {s.place}{s.type === 'news_board' && ` · ${t('supports.placesCount', { count: s.places })}`}
              </span>
              <span className="flex gap-2">
                <StatusBadge tone={s.authorized ? 'neutral' : 'orange'}>{t(s.authorized ? 'supports.authorized' : 'supports.notAuthorized')}</StatusBadge>
                {!s.isActive && <StatusBadge tone="red">{t('supports.inactive')}</StatusBadge>}
              </span>
            </div>
            <div className="flex gap-2">
              <PillButton size="sm" variant="outline" onClick={() => edit(s)}>{t('supports.edit')}</PillButton>
              <PillButton size="sm" variant="outline" disabled={busy} onClick={() => remove(s)}>{t('supports.remove')}</PillButton>
            </div>
          </Card>
        ))}
      </div>

      <Card className="p-5">
        <form onSubmit={save} className="flex flex-col gap-3.5">
          <CardTitle>{t(editing ? 'supports.editTitle' : 'supports.addTitle')}</CardTitle>
          <Field label={t('supports.type')}>
            <select className={inputClass} value={form.type} onChange={(e) => set({ type: e.target.value as SupportType })}>
              {SUPPORT_TYPES.map((type) => <option key={type} value={type}>{t(`types.${type}`)}</option>)}
            </select>
          </Field>
          <Field label={t('supports.name')}>
            <input className={inputClass} required maxLength={80} value={form.name} placeholder={t('supports.namePlaceholder')} onChange={(e) => set({ name: e.target.value })} />
          </Field>
          <Field label={t('supports.place')}>
            <input className={inputClass} required maxLength={160} value={form.place} placeholder={t('supports.placePlaceholder')} onChange={(e) => set({ place: e.target.value })} />
          </Field>
          {form.type === 'news_board' && (
            <Field label={t('supports.places')}>
              <input type="number" className={inputClass} required min={1} max={20} value={form.places} onChange={(e) => set({ places: Number(e.target.value) })} />
            </Field>
          )}
          <label className="flex items-center gap-2.5 text-sm">
            <input type="checkbox" className="size-5 accent-[#FF0000]" checked={form.authorized} onChange={(e) => set({ authorized: e.target.checked })} />
            {t('supports.authorizedLabel')}
          </label>
          <label className="flex items-center gap-2.5 text-sm">
            <input type="checkbox" className="size-5 accent-[#FF0000]" checked={form.isActive} onChange={(e) => set({ isActive: e.target.checked })} />
            {t('supports.activeLabel')}
          </label>
          <p className="m-0 text-[13px] text-[#C4C4C4]">{t('supports.hint')}</p>
          <div className="flex gap-2">
            <PillButton type="submit" disabled={busy}>{t(editing ? 'supports.save' : 'supports.add')}</PillButton>
            {editing && <PillButton variant="outline" onClick={close}>{t('close')}</PillButton>}
          </div>
        </form>
      </Card>
    </div>
  );
}

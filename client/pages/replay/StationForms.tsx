import { FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import { PillButton } from '@/components/community/CommunityUI';
import { generateTemporaryPassword } from '@/lib/password';
import { replayService, RadioStation } from '@/services/replayService';
import { Field, inputClass } from '../prepaid/shared';
import { useReplayRun } from './useReplayRun';
import { chadDay } from './shared';

/** A Chadian number typed without its country code gets +235 (same rule as the reseller form). */
const fullPhone = (value: string) => {
  const digits = value.replace(/\D/g, '');
  return digits.length === 8 ? `+235${digits}` : `+${digits.replace(/^00/, '')}`;
};

export function NewStationForm({ onDone, onClose }: { onDone: () => void; onClose: () => void }) {
  const { t } = useTranslation('replay');
  const { run, busy } = useReplayRun();
  const [form, setForm] = useState({ name: '', logoUrl: '', start: chadDay() });
  const ready = form.name.trim().length >= 2 && /^\d{4}-\d{2}-\d{2}$/.test(form.start);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready || busy) return;
    const body = { name: form.name.trim(), partnershipStart: form.start, ...(form.logoUrl.trim() && { logoUrl: form.logoUrl.trim() }) };
    if (await run(() => replayService.createStation(body), t('newStation.done'))) onDone();
  };

  return (
    <form onSubmit={submit} aria-label={t('newStation.title')} className="flex flex-col gap-3.5 rounded-2xl border border-white/[0.08] bg-black/30 p-4">
      <b className="text-white">{t('newStation.title')}</b>
      <div className="grid gap-3 grid-cols-[repeat(auto-fit,minmax(180px,1fr))]">
        <Field label={t('newStation.name')}>
          <input value={form.name} maxLength={80} disabled={busy} placeholder="Race FM" onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />
        </Field>
        <Field label={t('newStation.logoUrl')}>
          <input type="url" value={form.logoUrl} maxLength={500} disabled={busy} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} className={inputClass} />
        </Field>
        <Field label={t('newStation.start')}>
          <input type="date" value={form.start} disabled={busy} onChange={(e) => setForm({ ...form, start: e.target.value })} className={inputClass} />
        </Field>
      </div>
      <span className="text-[13px] text-[#C4C4C4]">{t('newStation.help')}</span>
      <div className="flex flex-wrap gap-2.5">
        <PillButton type="submit" disabled={!ready || busy}>{t('newStation.submit')}</PillButton>
        <PillButton variant="outline" disabled={busy} onClick={onClose}>{t('cancel')}</PillButton>
      </div>
    </form>
  );
}

export function NewAccountForm({ station, onDone, onClose }: { station: RadioStation; onDone: () => void; onClose: () => void }) {
  const { t } = useTranslation('replay');
  const { run, busy } = useReplayRun();
  const [form, setForm] = useState({ email: '', phone: '' });
  const [created, setCreated] = useState<{ email: string; password: string } | null>(null);
  const ready = /^\S+@\S+\.\S+$/.test(form.email.trim()) && form.phone.replace(/\D/g, '').length >= 8;

  if (created) {
    const copy = async () => {
      try {
        await navigator.clipboard.writeText(t('password.message', { ...created, interpolation: { escapeValue: false } }));
        toast.success(t('password.copied'));
      } catch {
        toast.error(t('password.copyFailed'));
      }
    };
    return (
      <div role="status" className="rounded-2xl border border-[#FF0000]/60 bg-[rgba(255,0,0,0.10)] p-4 flex flex-col gap-2.5 text-sm">
        <b className="text-white">{t('password.title')}</b>
        <span className="break-all">{t('password.email')} <b className="text-white select-all">{created.email}</b></span>
        <span className="break-all">{t('password.temporary')} <b className="text-white font-mono select-all">{created.password}</b></span>
        <span className="text-[13px] text-[#C4C4C4]">{t('password.once')}</span>
        <div className="flex flex-wrap gap-2.5">
          <PillButton size="sm" onClick={copy}>{t('password.copy')}</PillButton>
          <PillButton size="sm" variant="outline" onClick={onClose}>{t('password.close')}</PillButton>
        </div>
      </div>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready || busy) return;
    const email = form.email.trim().toLowerCase();
    const password = generateTemporaryPassword();
    const ok = await run(
      () => replayService.createAccount(station._id, { email, phoneNumber: fullPhone(form.phone), temporaryPassword: password }),
      t('newAccount.done')
    );
    if (ok) {
      setCreated({ email, password });
      onDone();
    }
  };

  return (
    <form onSubmit={submit} aria-label={t('newAccount.title', { name: station.name })} className="flex flex-col gap-3.5 rounded-2xl border border-white/[0.08] bg-black/30 p-4">
      <b className="text-white">{t('newAccount.title', { name: station.name })}</b>
      <div className="grid gap-3 grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
        <Field label={t('newAccount.email')}>
          <input type="email" autoComplete="off" value={form.email} maxLength={160} disabled={busy} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} />
        </Field>
        <Field label={t('newAccount.phone')}>
          <input type="tel" autoComplete="off" value={form.phone} maxLength={30} disabled={busy} placeholder="+235 66 12 34 56" onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputClass} />
        </Field>
      </div>
      <span className="text-[13px] text-[#C4C4C4]">{t('newAccount.help')}</span>
      <div className="flex flex-wrap gap-2.5">
        <PillButton type="submit" disabled={!ready || busy}>{t('newAccount.submit')}</PillButton>
        <PillButton variant="outline" disabled={busy} onClick={onClose}>{t('cancel')}</PillButton>
      </div>
    </form>
  );
}

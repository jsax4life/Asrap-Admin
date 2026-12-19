import { FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PillButton } from '@/components/community/CommunityUI';
import { generateTemporaryPassword } from '@/lib/password';
import { resellerService } from '@/services/resellerService';
import { Field, inputClass, useRun } from './shared';
import TemporaryPassword from './TemporaryPassword';

/** A Chadian number typed without its country code gets +235. */
const fullPhone = (value: string) => {
  const digits = value.replace(/\D/g, '');
  return digits.length === 8 ? `+235${digits}` : `+${digits.replace(/^00/, '')}`;
};

export default function NewResellerForm({ closed, onCreated, onClose }: { closed: boolean; onCreated: () => void; onClose: () => void }) {
  const { t } = useTranslation('resellers');
  const { run, busy } = useRun();
  const [form, setForm] = useState({ firstName: '', lastName: '', phone: '', email: '' });
  const [created, setCreated] = useState<{ email: string; password: string } | null>(null);

  if (created) return <TemporaryPassword {...created} onClose={onClose} />;

  const digits = form.phone.replace(/\D/g, '');
  const ready =
    form.firstName.trim().length >= 2 && form.lastName.trim().length >= 2 && digits.length >= 8 && /^\S+@\S+\.\S+$/.test(form.email.trim());

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready || busy) return;
    const email = form.email.trim().toLowerCase();
    const password = generateTemporaryPassword();
    const ok = await run(
      () => resellerService.create({ firstName: form.firstName.trim(), lastName: form.lastName.trim(), email, phoneNumber: fullPhone(form.phone), temporaryPassword: password }),
      t('create.done')
    );
    if (ok) {
      setCreated({ email, password });
      onCreated();
    }
  };
  const input = (key: keyof typeof form, type = 'text', placeholder?: string) => (
    <Field label={t(`create.${key}`)}>
      <input type={type} autoComplete="off" value={form[key]} disabled={busy} maxLength={key === 'email' ? 160 : 50} placeholder={placeholder}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={inputClass} />
    </Field>
  );

  return (
    <form onSubmit={submit} aria-label={t('create.title')} className="flex flex-col gap-3.5">
      <b className="text-white">{t('create.title')}</b>
      <div className="grid gap-3 grid-cols-[repeat(auto-fit,minmax(160px,1fr))]">
        {input('firstName')}
        {input('lastName')}
        {input('phone', 'tel', '+235 66 12 34 56')}
        {input('email', 'email')}
      </div>
      <span className="text-[13px] text-[#C4C4C4]">{t('create.help')}</span>
      {closed && <span role="note" className="text-[13px] text-[#FF8A80]">{t('create.closed')}</span>}
      <div className="flex flex-wrap gap-2.5">
        <PillButton type="submit" disabled={!ready || busy}>{t('create.submit')}</PillButton>
        <PillButton variant="outline" disabled={busy} onClick={onClose}>{t('cancel')}</PillButton>
      </div>
    </form>
  );
}

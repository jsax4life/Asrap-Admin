import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PillButton, StatusBadge } from '@/components/community/CommunityUI';
import { useAuth } from '@/hooks/useAuth';
import { PendingEpisode } from '@/services/podcastService';
import { Field, inputClass } from '../prepaid/shared';

/** Paiement d'un épisode accepté. La confirmation vient de l'intégrateur ; à défaut, un administrateur recopie sa référence. */
export default function PaymentRow({ episode, busy, onConfirm }: { episode: PendingEpisode; busy: boolean; onConfirm: (reference: string) => void }) {
  const { t } = useTranslation('podcasts');
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [reference, setReference] = useState('');
  const { payment } = episode;

  return (
    <div className="flex flex-col items-start gap-2.5">
      <StatusBadge tone="orange">{t(payment.status === 'due' ? 'payment.due' : 'payment.processing')}</StatusBadge>
      {(user?.role === 'super_admin' || user?.role === 'admin') && (open ? (
        <form
          className="flex flex-col items-start gap-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            onConfirm(reference.trim());
          }}
        >
          <Field label={t('payment.reference')}>
            <input required minLength={5} maxLength={60} value={reference} onChange={(e) => setReference(e.target.value)} className={`${inputClass} w-72 max-w-full`} />
          </Field>
          <span className="text-[13px] text-[#C4C4C4]">{t('payment.help')}</span>
          <div className="flex flex-wrap gap-2.5">
            <PillButton type="submit" size="sm" disabled={busy}>{t('payment.save')}</PillButton>
            <PillButton size="sm" variant="outline" disabled={busy} onClick={() => setOpen(false)}>{t('cancel')}</PillButton>
          </div>
        </form>
      ) : (
        <PillButton size="sm" variant="outline" disabled={busy} onClick={() => setOpen(true)}>{t('payment.confirm')}</PillButton>
      ))}
    </div>
  );
}

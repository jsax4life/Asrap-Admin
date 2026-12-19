import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import { PillButton } from '@/components/community/CommunityUI';

/** Shown once, right after it is set: the server never gives the password back. */
export default function TemporaryPassword({ email, password, onClose }: { email: string; password: string; onClose: () => void }) {
  const { t } = useTranslation('resellers');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(t('password.message', { email, password, interpolation: { escapeValue: false } }));
      toast.success(t('password.copied'));
    } catch {
      toast.error(t('password.copyFailed'));
    }
  };
  return (
    <div role="status" className="rounded-2xl border border-[#FF0000]/60 bg-[rgba(255,0,0,0.10)] p-4 flex flex-col gap-2.5 text-sm">
      <b className="text-white">{t('password.title')}</b>
      <span className="break-all">{t('password.email')} <b className="text-white select-all">{email}</b></span>
      <span className="break-all">{t('password.temporary')} <b className="text-white font-mono select-all">{password}</b></span>
      <span className="text-[13px] text-[#C4C4C4]">{t('password.once')}</span>
      <div className="flex flex-wrap gap-2.5">
        <PillButton size="sm" onClick={copy}>{t('password.copy')}</PillButton>
        <PillButton size="sm" variant="outline" onClick={onClose}>{t('password.close')}</PillButton>
      </div>
    </div>
  );
}

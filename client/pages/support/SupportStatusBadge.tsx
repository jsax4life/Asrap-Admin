import { useTranslation } from 'react-i18next';
import { SupportStatus } from '@/services/supportService';

const COLORS: Record<SupportStatus, string> = {
  open: 'bg-red-500',
  in_progress: 'bg-amber-600',
  resolved: 'bg-green-600',
  closed: 'bg-gray-600',
};

export function SupportStatusBadge({ status }: { status: SupportStatus }) {
  const { t } = useTranslation('support');
  return (
    <span className={`${COLORS[status]} text-white px-3 py-1 rounded-full text-sm font-medium whitespace-nowrap`}>
      {t(`helpSupport.status.${status}`)}
    </span>
  );
}

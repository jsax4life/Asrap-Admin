import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import { PillButton } from '@/components/community/CommunityUI';
import { CommunityApiUnavailableError } from '@/services/communityService';

export { Field, Pill, RowButton, inputClass, toAmount, useFormat, useRun } from '../prepaid/shared';

/** Loading errors: a module that is off is shown in the page, not as a toast. */
export function useLoadError(onUnavailable: () => void) {
  const { t } = useTranslation('resellers');
  return (error: unknown) => {
    if (error instanceof CommunityApiUnavailableError) onUnavailable();
    else toast.error(error instanceof Error ? error.message : t('loadFailed'));
  };
}

export function Pager({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (page: number) => void }) {
  const { t } = useTranslation('resellers');
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center gap-3 text-[13px]">
      <PillButton size="sm" variant="outline" disabled={page <= 1} onClick={() => onChange(page - 1)}>{t('previous')}</PillButton>
      <span className="tabular-nums">{page} / {totalPages}</span>
      <PillButton size="sm" variant="outline" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>{t('next')}</PillButton>
    </div>
  );
}

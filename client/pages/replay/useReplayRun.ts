import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import { CommunityApiUnavailableError } from '@/services/communityService';

/** Runs a Replay action with a toast; returns true when it succeeded (same as prepaid/shared useRun). */
export function useReplayRun() {
  const { t } = useTranslation('replay');
  const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<unknown>, success: string) => {
    setBusy(true);
    try {
      await action();
      if (success) toast.success(success);
      return true;
    } catch (error) {
      toast.error(
        error instanceof CommunityApiUnavailableError ? t('errors.apiUnavailable') : error instanceof Error ? error.message : t('errors.actionFailed')
      );
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { run, busy };
}

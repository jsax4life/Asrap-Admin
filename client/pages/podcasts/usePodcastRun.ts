import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import { CommunityApiUnavailableError } from '@/services/communityService';

/** Lance une action avec un message ; renvoie vrai si elle a réussi (même principe que useReplayRun). */
export function usePodcastRun() {
  const { t } = useTranslation('podcasts');
  const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<unknown>, success: string | (() => string)) => {
    setBusy(true);
    try {
      await action();
      toast.success(typeof success === 'string' ? success : success());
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

import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/hooks/useAuth';
import { LanguageToggle } from '@/components/common/LanguageToggle';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { campaignState, CampaignState, chadDay, giftCost, JanvioseOverview, janvioseService, serverMessage } from '@/services/janvioseService';
import { isNotReady } from '@/services/promotionService';
import { SettingsCard } from './SettingsCard';
import { SponsorsPanel } from './SponsorsPanel';
import { TrialPanel } from './TrialPanel';

const STATE_COLORS: Record<CampaignState, string> = {
  open: 'bg-green-600', scheduled: 'bg-blue-600', ended: 'bg-gray-600', closed: 'bg-gray-600',
};

const Janviose = () => {
  const { t, i18n } = useTranslation('janviose');
  const { user } = useAuth();
  const isSuper = user?.role === 'super_admin';
  const [data, setData] = useState<JanvioseOverview | null>(null);
  const [error, setError] = useState<'loadFailed' | 'notReady' | null>(null);
  const [asking, setAsking] = useState<'open' | 'stop' | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await janvioseService.overview());
      setError(null);
    } catch (e) {
      setError(isNotReady(e) ? 'notReady' : 'loadFailed');
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const run = async (action: () => Promise<JanvioseOverview>, success: string) => {
    setBusy(true);
    try {
      setData(await action());
      toast.success(success);
    } catch (e) {
      toast.error(serverMessage(e) ?? t('saveFailed'));
    } finally {
      setBusy(false);
    }
  };

  const number = (value: number) => value.toLocaleString(i18n.language === 'en' ? 'en-GB' : 'fr-FR');
  const range = ([low, high]: [number, number]) => ({ low: number(low), high: number(high) });
  const campaign = data?.campaign;
  const state = campaign && campaignState(campaign);

  return (
    <div className="min-h-screen bg-asra-dark text-white">
      <div className="border-b border-asra-gray-2 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">{t('title')}</h1>
          <p className="text-sm text-asra-gray-7">{t('intro')}</p>
        </div>
        <LanguageToggle />
      </div>

      <div className="p-6 max-w-5xl">
        {!data || !campaign || !state ? (
          <div className="bg-asra-gray-1 rounded-lg p-12 text-center text-asra-gray-7">
            {t(error ?? 'loading')}
            {error && <button type="button" onClick={load} className="block mx-auto mt-4 text-white underline">{t('retry')}</button>}
          </div>
        ) : (
          <div className="space-y-6">
            {!data.codesReady && <p role="alert" className="bg-amber-600/20 border border-amber-600 rounded-lg px-4 py-3 text-sm">{t('codesOff')}</p>}
            {data.codesReady && !data.integrityReady && <p role="alert" className="bg-amber-600/20 border border-amber-600 rounded-lg px-4 py-3 text-sm">{t('integrityOff')}</p>}

            <section className="bg-asra-gray-1 rounded-lg p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <span className={`${STATE_COLORS[state]} px-3 py-1 rounded-full text-sm font-medium`}>
                  {t(`state.${state}`, { date: campaign.startsAt ? chadDay(campaign.startsAt).split('-').reverse().join('/') : '' })}
                </span>
                {isSuper && (campaign.open ? (
                  <button type="button" disabled={busy} onClick={() => setAsking('stop')} className="border border-asra-gray-5 hover:bg-asra-gray-2 px-5 py-2.5 rounded-lg font-medium transition-colors disabled:opacity-40">{t('stop')}</button>
                ) : (
                  <button type="button" disabled={busy || !data.codesReady || !campaign.startsAt} onClick={() => setAsking('open')} className="bg-asra-red hover:bg-asra-red/90 px-5 py-2.5 rounded-lg font-medium transition-colors disabled:opacity-40">{t('open')}</button>
                ))}
              </div>
              <dl className="grid gap-x-6 gap-y-4 grid-cols-2 md:grid-cols-5">
                {([
                  ['rewards', `${number(campaign.rewardsGiven)} / ${number(campaign.maxRewards)}`],
                  ['weeks', `${number(campaign.weeksGiven)} / ${number(campaign.maxWeeks)}`],
                  ['validated', number(data.totals.validated)],
                  ['pending', number(data.totals.pending)],
                  ['sponsors', number(data.totals.sponsors)],
                ] as const).map(([key, value]) => (
                  <div key={key}>
                    <dt className="text-sm text-asra-gray-7">{t(`stats.${key}`)}</dt>
                    <dd className="text-xl font-bold tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="text-sm text-asra-gray-7">{t('cost.given', range(giftCost(data.cost, campaign.rewardsGiven, campaign.weeksGiven)))}</p>
            </section>

            {isSuper && <TrialPanel />}
            <SponsorsPanel canBlock={isSuper} onChanged={load} />
            {isSuper && (
              <SettingsCard campaign={campaign} cost={data.cost} busy={busy} onSave={(settings) => run(() => janvioseService.save(settings), t('done.saved'))} />
            )}
          </div>
        )}
      </div>

      <AlertDialog open={asking !== null} onOpenChange={(open) => !open && setAsking(null)}>
        {asking && (
          <AlertDialogContent className="bg-asra-gray-1 border-asra-gray-5 text-white">
            <AlertDialogHeader>
              <AlertDialogTitle>{t(`confirm.${asking}Title`)}</AlertDialogTitle>
              <AlertDialogDescription className="text-asra-gray-7">{t(`confirm.${asking}Body`)}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="bg-asra-gray-2 border-0 text-white hover:bg-asra-gray-5 hover:text-white">{t('confirm.cancel')}</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => run(asking === 'open' ? janvioseService.open : janvioseService.stop, t(asking === 'open' ? 'done.opened' : 'done.stopped'))}
                className="bg-asra-red text-white hover:bg-asra-red/90"
              >
                {t(asking)}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </div>
  );
};

export default Janviose;

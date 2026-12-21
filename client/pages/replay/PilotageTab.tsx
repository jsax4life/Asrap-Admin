import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import { cn } from '@/lib/utils';
import { Card, CardTitle, PillButton, StatusBadge } from '@/components/community/CommunityUI';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { replayService, RadioStation, StationCompliance, StorageReport, DeleteReason } from '@/services/replayService';
import { Banner } from '../prepaid/shared';
import { useReplayRun } from './useReplayRun';
import { ComplianceStrip, MonthPicker, chadMonth, megabytes, shortDay, useMonthName } from './shared';
import { NewAccountForm, NewStationForm } from './StationForms';

interface Pending {
  kind: 'end' | 'reactivate';
  station: RadioStation;
}

export default function PilotageTab() {
  const { t } = useTranslation('replay');
  const monthName = useMonthName();
  const { run, busy } = useReplayRun();
  const [month, setMonth] = useState(chadMonth());
  const [stations, setStations] = useState<RadioStation[] | null>(null);
  const [compliance, setCompliance] = useState<StationCompliance[]>([]);
  const [storage, setStorage] = useState<StorageReport | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [adding, setAdding] = useState(false);
  const [accountFor, setAccountFor] = useState<RadioStation | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [refresh, setRefresh] = useState(0);
  const reload = () => setRefresh((n) => n + 1);

  useEffect(() => {
    Promise.all([replayService.listStations(), replayService.compliance(month), replayService.storage(month)])
      .then(([s, c, st]) => {
        setUnavailable(s.unavailable);
        setStations(s.data?.stations ?? []);
        setCompliance(c.data?.stations ?? []);
        setStorage(st.data);
      })
      .catch((e) => {
        setStations([]);
        toast.error(e instanceof Error ? e.message : t('errors.actionFailed'));
      });
  }, [month, refresh]);

  if (unavailable) return <Banner>{t('unavailable')}</Banner>;
  if (!stations) return null;

  const byStation = new Map(compliance.map((c) => [c.stationId, c.compliance]));

  const confirm = async () => {
    if (!pending) return;
    const { kind, station } = pending;
    setPending(null);
    if (kind === 'end') {
      let failures = 0;
      const ok = await run(async () => {
        const r = await replayService.deactivate(station._id);
        failures = r.failures.length;
        toast.success(t('stations.ended', { deleted: r.deleted }));
      }, '');
      if (ok && failures) toast.error(t('stations.endedWithErrors', { failures }));
    } else {
      await run(() => replayService.reactivate(station._id), t('stations.reactivated'));
    }
    reload();
  };

  const accountLabel = (s: RadioStation) => {
    if (!s.account) return t('stations.noAccount');
    if (!s.account.isActive) return t('stations.accountBlocked');
    return s.account.mustChangePassword ? t('stations.accountPending') : t('stations.accountActive');
  };

  const columns = t('stations.columns', { returnObjects: true }) as string[];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-end"><MonthPicker month={month} onChange={setMonth} /></div>

      <Card className="p-5 flex flex-col gap-4" label={t('stations.title')}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>{t('stations.title')}</CardTitle>
          {!adding && <PillButton size="sm" onClick={() => { setAdding(true); setAccountFor(null); }}>{t('stations.add')}</PillButton>}
        </div>
        {adding && <NewStationForm onDone={() => { setAdding(false); reload(); }} onClose={() => setAdding(false)} />}
        {accountFor && <NewAccountForm station={accountFor} onDone={reload} onClose={() => setAccountFor(null)} />}

        <div className="overflow-x-auto">
          <div className="grid gap-x-3.5 gap-y-3 text-[13px] items-center min-w-[760px] grid-cols-[1.1fr_0.6fr_0.9fr_1.2fr_1.4fr_1fr]">
            {columns.map((c, i) => <span key={i} className="text-[#C4C4C4]">{c}</span>)}
            {stations.length === 0 && <span className="text-[#C4C4C4] col-span-6">{t('stations.empty')}</span>}
            {stations.map((s) => {
              const k = byStation.get(s._id);
              const pct = k && k.target ? Math.min(100, Math.round((k.programsPublished / k.target) * 100)) : 0;
              return (
                <div key={s._id} className="contents">
                  <span className="flex items-center gap-2.5 text-white font-bold">
                    {s.logoUrl && <img src={s.logoUrl} alt="" className="h-8 w-8 rounded-full object-cover" />}
                    {s.name}
                  </span>
                  <StatusBadge tone={s.status === 'active' ? 'neutral' : 'red'}>{t(`status.${s.status}`)}</StatusBadge>
                  <span>
                    {s.partnershipEnd
                      ? t('stations.fromTo', { from: shortDay(s.partnershipStart), to: shortDay(s.partnershipEnd) })
                      : t('stations.since', { day: shortDay(s.partnershipStart) })}
                  </span>
                  <span className="flex flex-col gap-0.5">
                    <span>{accountLabel(s)}</span>
                    {s.account && <span className="text-xs text-[#C4C4C4] break-all">{s.account.email}</span>}
                  </span>
                  <span className="flex flex-col gap-1.5">
                    {k && (
                      <>
                        <span>{t('stations.engagement', { published: k.programsPublished, target: k.target, met: k.daysMet, elapsed: k.daysElapsed })}</span>
                        <span className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                          <span className={cn('block h-full', pct >= 100 ? 'bg-[#2E8B57]' : pct >= 60 ? 'bg-[#B08A2E]' : 'bg-[#FF0000]')} style={{ width: `${pct}%` }} />
                        </span>
                      </>
                    )}
                  </span>
                  <span className="flex flex-wrap gap-2 justify-end">
                    {s.status === 'active' && !s.account && (
                      <PillButton size="sm" disabled={busy} onClick={() => { setAccountFor(s); setAdding(false); }}>{t('stations.createAccount')}</PillButton>
                    )}
                    {s.status === 'active' ? (
                      <PillButton size="sm" variant="outline" disabled={busy} onClick={() => setPending({ kind: 'end', station: s })}>{t('stations.end')}</PillButton>
                    ) : (
                      <PillButton size="sm" variant="outline" disabled={busy} onClick={() => setPending({ kind: 'reactivate', station: s })}>{t('stations.reactivate')}</PillButton>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </Card>

      <Card className="p-5 flex flex-col gap-4" label={t('compliance.title', { month: monthName(month) })}>
        <div className="flex flex-col gap-1">
          <CardTitle>{t('compliance.title', { month: monthName(month) })}</CardTitle>
          <span className="text-[13px] text-[#C4C4C4]">{t('compliance.help')}</span>
        </div>
        {compliance.length === 0 && <span className="text-[13px] text-[#C4C4C4]">{t('compliance.empty')}</span>}
        {compliance.map((c, i) => (
          <div key={c.stationId} className="flex flex-col gap-2">
            <div className="flex justify-between text-[13px]">
              <b className="text-white">{c.name}</b>
              <span className="text-[#C4C4C4]">{t('compliance.met', { met: c.compliance.daysMet, elapsed: c.compliance.daysElapsed })}</span>
            </div>
            <ComplianceStrip compliance={c.compliance} month={month} legend={i === compliance.length - 1} />
          </div>
        ))}
      </Card>

      <div className="grid gap-5 grid-cols-[repeat(auto-fit,minmax(300px,1fr))]">
        <Card className="p-5 flex flex-col gap-3" label={t('storage.title', { month: monthName(month) })}>
          <CardTitle>{t('storage.title', { month: monthName(month) })}</CardTitle>
          <b className="text-[32px] leading-none text-white tabular-nums">{megabytes(storage?.bytesFreed ?? 0)}</b>
          {(['expired', 'partnership_ended', 'rejected'] as DeleteReason[]).map((r) => (
            <div key={r} className="flex justify-between gap-3 text-sm px-3 py-2.5 rounded-xl bg-white/[0.04]">
              <span>{t(`storage.${r}`)}</span>
              <b className="text-white">{t('storage.line', { episodes: storage?.byReason[r].episodes ?? 0, size: megabytes(storage?.byReason[r].bytes ?? 0) })}</b>
            </div>
          ))}
        </Card>
        <Card className="p-5 flex flex-col gap-3" label={t('purge.title')}>
          <CardTitle>{t('purge.title')}</CardTitle>
          <p className="m-0 text-[13px] text-[#C4C4C4]">{t('purge.text')}</p>
          <CardTitle>{t('listens.title')}</CardTitle>
          <p className="m-0 text-[13px] text-[#C4C4C4]">{t('listens.text')}</p>
        </Card>
      </div>

      <AlertDialog open={Boolean(pending)} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialogContent className="bg-asra-gray-1 border-asra-gray-5 text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>{pending?.kind === 'end' ? t('stations.end') : t('stations.reactivate')}</AlertDialogTitle>
            <AlertDialogDescription className="text-asra-gray-7">
              {pending && t(pending.kind === 'end' ? 'stations.confirmEnd' : 'stations.confirmReactivate', { name: pending.station.name, interpolation: { escapeValue: false } })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-asra-gray-2 border-0 text-white hover:bg-asra-gray-5 hover:text-white">{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={confirm} className="bg-asra-red text-white hover:bg-asra-red/90">
              {pending?.kind === 'end' ? t('stations.end') : t('stations.reactivate')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

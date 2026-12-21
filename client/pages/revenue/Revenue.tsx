import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import {
  PageShell,
  PageHeader,
  Card,
  CardTitle,
  KpiCard,
  PillButton,
  StatusBadge,
  GridTable,
  DASH,
} from '@/components/community/CommunityUI';
import { useAuth } from '@/hooks/useAuth';
import { CommunityApiUnavailableError } from '@/services/communityService';
import {
  revenueService,
  RulesState,
  RevenueSummary,
  ArtistStatementRow,
  ClosedPeriod,
} from '@/services/revenueService';
import { Banner, Field, inputClass, useFormat } from '../prepaid/shared';
import RulesCard from './RulesCard';

/** Previous month 'AAAA-MM' in Chad time (UTC+1): the last month that can be closed. */
function previousChadMonth(now = new Date()): string {
  const chad = new Date(now.getTime() + 3600000);
  return new Date(Date.UTC(chad.getUTCFullYear(), chad.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
}

interface Shown {
  month: string;
  frozen: boolean;
  isPayoutMonth: boolean | null;
  summary: RevenueSummary;
  statements: ArtistStatementRow[];
  missingDecisions: string[];
  rulesSaved: boolean;
}

function useRun() {
  const { t } = useTranslation('revenue');
  const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<unknown>, success: string) => {
    setBusy(true);
    try {
      await action();
      toast.success(success);
      return true;
    } catch (error) {
      toast.error(error instanceof CommunityApiUnavailableError ? t('errors.apiUnavailable') : error instanceof Error ? error.message : t('errors.actionFailed'));
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { run, busy };
}

export default function Revenue() {
  const { t, i18n } = useTranslation('revenue');
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'super_admin';
  const fmt = useFormat();
  const locale = i18n.language === 'en' ? 'en-US' : 'fr-FR';
  const { run, busy } = useRun();

  const [unavailable, setUnavailable] = useState(false);
  const [rules, setRules] = useState<RulesState | null>(null);
  const [periods, setPeriods] = useState<ClosedPeriod[]>([]);
  const [month, setMonth] = useState(previousChadMonth());
  const [shown, setShown] = useState<Shown | null>(null);
  const [loading, setLoading] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    Promise.all([revenueService.getRules(), revenueService.listPeriods()])
      .then(([r, p]) => {
        setUnavailable(r.unavailable || p.unavailable);
        setRules(r.data);
        setPeriods(p.data ?? []);
      })
      .catch((error) => toast.error(error instanceof Error ? error.message : t('errors.loadFailed')));
  }, [refresh]);

  useEffect(() => {
    // Wait for the rules and closed months, so the month is computed once, with the right source.
    if (unavailable || rules === null || !/^\d{4}-\d{2}$/.test(month)) return;
    let cancelled = false;
    setLoading(true);
    const closed = periods.some((p) => p.month === month);
    const request = closed
      ? revenueService.getPeriod(month).then((r) => r.data && ({
          month, frozen: true, isPayoutMonth: null, summary: r.data.summary, statements: r.data.statements, missingDecisions: [], rulesSaved: true,
        }))
      : revenueService.preview(month).then((r) => r.data && ({
          month, frozen: false, isPayoutMonth: r.data.isPayoutMonth, summary: r.data.summary, statements: r.data.statements,
          missingDecisions: r.data.missingDecisions, rulesSaved: r.data.rulesSaved,
        }));
    request
      .then((data) => { if (!cancelled) setShown(data || null); })
      .catch((error) => { if (!cancelled) { setShown(null); toast.error(error instanceof Error ? error.message : t('errors.loadFailed')); } })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [month, periods, rules, unavailable]);

  const closeMonth = () => {
    if (!window.confirm(t('close.confirm', { month: monthLabel(month) }))) return;
    run(async () => {
      await revenueService.close(month);
      setRefresh((n) => n + 1);
    }, t('close.done'));
  };

  const monthLabel = (m: string) => {
    const [y, mm] = m.split('-').map(Number);
    return new Date(Date.UTC(y, mm - 1, 1)).toLocaleDateString(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' });
  };
  const streamValue = (v: number | null) =>
    v == null ? DASH : `${new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(v)} FCFA`;

  const s = shown?.summary;
  const monthEnded = month < new Date(Date.now() + 3600000).toISOString().slice(0, 7);
  const canClose = isSuperAdmin && shown && !shown.frozen && shown.rulesSaved && shown.missingDecisions.length === 0 && monthEnded;

  return (
    <PageShell>
      <PageHeader eyebrow={t('eyebrow')} title={t('title')} aside={t('aside')} />

      {unavailable ? (
        <Banner>{t('unavailable')}</Banner>
      ) : (
        <>
          <Card className="p-5 flex flex-wrap items-end gap-4" label={t('month.label')}>
            <Field label={t('month.label')}>
              <input type="month" className={inputClass} value={month} onChange={(e) => setMonth(e.target.value)} />
            </Field>
            {shown && (
              <StatusBadge tone={shown.frozen ? 'neutral' : 'orange'}>
                {shown.frozen ? t('month.closed') : t('month.preview')}
              </StatusBadge>
            )}
            {shown?.isPayoutMonth && <StatusBadge tone="red">{t('month.payoutMonth')}</StatusBadge>}
            {loading && <span className="text-xs text-[#C4C4C4]">{t('loading')}</span>}
          </Card>

          {shown && !shown.frozen && (!shown.rulesSaved || shown.missingDecisions.length > 0) && (
            <Banner>
              <b>{t('close.blocked')}</b>
              <ul className="m-0 mt-1.5 pl-5">
                {!shown.rulesSaved && <li>{t('close.saveRulesFirst')}</li>}
                {shown.missingDecisions.map((d) => <li key={d}>{d}</li>)}
              </ul>
            </Banner>
          )}

          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard label={t('kpi.subscribers')} value={fmt.count(s?.payingSubscribers)} caption={t('kpi.subscribersCaption')} />
            <KpiCard label={t('kpi.pool')} value={fmt.count(s?.pool)} unit="FCFA" caption={t('kpi.poolCaption')} highlight />
            <KpiCard label={t('kpi.valid')} value={fmt.count(s?.listens.valid)} caption={t('kpi.validCaption')} />
            <KpiCard label={t('kpi.streamValue')} value={streamValue(s?.streamValue ?? null)} caption={t('kpi.streamValueCaption')} />
          </div>

          <div className="grid gap-3.5 lg:grid-cols-2">
            <Card className="p-5 flex flex-col gap-3" label={t('listens.title')}>
              <CardTitle>{t('listens.title')}</CardTitle>
              <dl className="grid grid-cols-[1fr_auto] gap-x-3.5 gap-y-2 text-sm m-0">
                {([
                  ['total', s?.listens.total],
                  ['valid', s?.listens.valid],
                  ['notVerified', s?.listens.notVerified],
                  ['free', s?.listens.free],
                  ['overCap', s?.listens.overCap],
                ] as const).map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-[#C4C4C4]">{t(`listens.${k}`)}</dt>
                    <dd className="m-0 text-white tabular-nums text-right">{fmt.count(v)}</dd>
                  </div>
                ))}
              </dl>
            </Card>
            <Card className="p-5 flex flex-col gap-3" label={t('money.title')}>
              <CardTitle>{t('money.title')}</CardTitle>
              <dl className="grid grid-cols-[1fr_auto] gap-x-3.5 gap-y-2 text-sm m-0">
                {([
                  ['subscriptionPool', s?.subscriptionPool],
                  ['carriedPoolIn', s?.carriedPoolIn],
                  ['distributed', s?.distributed],
                  ['rounding', s?.roundingToAsrapa],
                  ['sharedCommonPot', s?.sharedCommonPot ?? 0],
                  ['carriedPoolOut', s?.carriedPoolOut],
                  ['retained', s?.retainedByAsrapa],
                  ['packs', s?.packsDistributed],
                  ['toPay', s?.toPayTotal],
                ] as const).map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-[#C4C4C4]">{t(`money.${k}`, { count: s?.packSales ?? 0 })}</dt>
                    <dd className="m-0 text-white tabular-nums text-right">{fmt.fcfa(v)}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          </div>

          <Card className="p-5 flex flex-col gap-3" label={t('artists.title')}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle>{t('artists.title')}</CardTitle>
              {canClose && (
                <PillButton onClick={closeMonth} disabled={busy}>{t('close.button', { month: monthLabel(month) })}</PillButton>
              )}
            </div>
            <GridTable
              columns={[t('artists.artist'), t('artists.streams'), t('artists.earnedStreams'), t('artists.packTracks'), t('artists.earnedPacks'), t('artists.carriedIn'), t('artists.due'), t('artists.toPay'), t('artists.carriedOut')]}
              minWidth={980}
              isEmpty={!shown || shown.statements.length === 0}
              empty={t('artists.empty')}
            >
              {shown?.statements.map((row) => (
                <div key={row.artist} className="contents">
                  <span className="text-white font-bold truncate">{row.artistName || DASH}</span>
                  <span className="tabular-nums">{fmt.count(row.streams)}</span>
                  <span className="tabular-nums">{fmt.fcfa(row.earnedStreams)}</span>
                  <span className="tabular-nums">{fmt.count(row.packTracks)}</span>
                  <span className="tabular-nums">{fmt.fcfa(row.earnedPacks)}</span>
                  <span className="tabular-nums">{fmt.fcfa(row.carriedIn)}</span>
                  <span className="tabular-nums text-white">{fmt.fcfa(row.due)}</span>
                  <span className="tabular-nums text-white font-bold">{fmt.fcfa(row.toPay)}</span>
                  <span className="tabular-nums">{fmt.fcfa(row.carriedOut)}</span>
                </div>
              ))}
            </GridTable>
            <span className="text-xs text-[#C4C4C4]">{t('artists.note')}</span>
          </Card>

          <Card className="p-5 flex flex-col gap-3" label={t('periods.title')}>
            <CardTitle>{t('periods.title')}</CardTitle>
            <GridTable
              columns={[t('periods.month'), t('periods.pool'), t('periods.valid'), t('periods.streamValue'), t('periods.toPay')]}
              minWidth={620}
              isEmpty={periods.length === 0}
              empty={t('periods.empty')}
            >
              {periods.map((p) => (
                <div key={p.month} className="contents">
                  <button type="button" onClick={() => setMonth(p.month)} className="text-left text-white font-bold underline-offset-2 hover:underline capitalize">
                    {monthLabel(p.month)}
                  </button>
                  <span className="tabular-nums">{fmt.fcfa(p.summary.pool)}</span>
                  <span className="tabular-nums">{fmt.count(p.summary.listens.valid)}</span>
                  <span className="tabular-nums">{streamValue(p.summary.streamValue)}</span>
                  <span className="tabular-nums">{fmt.fcfa(p.summary.toPayTotal)}</span>
                </div>
              ))}
            </GridTable>
          </Card>

          {rules && <RulesCard state={rules} canEdit={isSuperAdmin} onSaved={setRules} run={run} busy={busy} />}
        </>
      )}
    </PageShell>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Card, CardTitle, KpiCard } from '@/components/community/CommunityUI';
import { replayService, RadioDashboard, RadioProgram } from '@/services/replayService';
import { Banner, useFormat } from '../prepaid/shared';
import { ComplianceStrip, EpisodeBadge, MonthPicker, chadMonth, shortDay } from '../replay/shared';

export default function RadioDashboardTab() {
  const { t } = useTranslation('replay');
  const fmt = useFormat();
  const [month, setMonth] = useState(chadMonth());
  const [data, setData] = useState<RadioDashboard | null>(null);
  const [programs, setPrograms] = useState<Map<string, string>>(new Map());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([replayService.dashboard(month), replayService.programs()])
      .then(([d, p]) => {
        setError(d.unavailable ? t('unavailable') : null);
        setData(d.data);
        setPrograms(new Map((p.data?.programs ?? []).map((x: RadioProgram) => [x._id, x.name])));
      })
      .catch((e) => setError(e instanceof Error ? e.message : t('radio.inactive')));
  }, [month]);

  if (error) return <Banner>{error}</Banner>;
  if (!data) return null;

  const c = data.compliance;
  const rejected = data.episodes.filter((e) => e.status === 'rejected').length;
  const remark = (e: RadioDashboard['episodes'][number]) => {
    if (e.status === 'rejected') return <span><b className="text-[#FF8A80]">{t('radio.remark.reason')}</b> {e.rejectReason}</span>;
    if (e.status === 'deleted') return <span className="text-[#C4C4C4]">{e.deleteReason ? t(`deleteReason.${e.deleteReason}`) : ''}</span>;
    return <span className="text-[#C4C4C4]">{t(`radio.remark.${e.status}`)}</span>;
  };
  const columns = t('radio.columns', { returnObjects: true }) as string[];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <CardTitle>{t('radio.activity')}</CardTitle>
        <MonthPicker month={month} onChange={setMonth} />
      </div>
      <div className="grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
        <KpiCard label={t('radio.kpi.pending')} value={data.pending} caption={t('radio.kpi.pendingCaption')} />
        <KpiCard label={t('radio.kpi.programs')} value={`${c.programsPublished} / ${c.target}`} caption={t('radio.kpi.programsCaption')} />
        <KpiCard label={t('radio.kpi.days')} value={`${c.daysMet} / ${c.daysElapsed}`} caption={t('radio.kpi.daysCaption')} />
        <KpiCard label={t('radio.kpi.rejected')} value={rejected} caption={t('radio.kpi.rejectedCaption')} highlight={rejected > 0} />
      </div>
      <Card className="p-5 flex flex-col gap-3" label={t('radio.daily')}>
        <CardTitle>{t('radio.daily')}</CardTitle>
        <ComplianceStrip compliance={c} month={month} />
      </Card>
      <Card className="p-5" label={t('radio.activity')}>
        {data.episodes.length === 0 ? (
          <div className="flex flex-col items-start gap-3 text-[13px] text-[#C4C4C4]">
            {t('radio.empty')}
            <Link to="/radio/envoyer" className="h-[38px] px-3.5 rounded-full bg-[#FF0000] text-white font-bold inline-flex items-center">{t('radio.tabs.envoyer')}</Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <div className="grid gap-x-3.5 gap-y-3 text-[13px] items-center min-w-[820px] grid-cols-[1.6fr_0.8fr_0.8fr_0.7fr_0.8fr_1.6fr]">
              {columns.map((col) => <span key={col} className="text-[#C4C4C4]">{col}</span>)}
              {data.episodes.map((e) => (
                <div key={e.id} className="contents">
                  <span className="flex flex-col"><b className="text-white">{e.title}</b><span className="text-xs text-[#C4C4C4]">{programs.get(String(e.programId)) ?? ''}</span></span>
                  <span>{shortDay(e.broadcastDay)}</span>
                  <span>{fmt.date(e.uploadedAt)}</span>
                  <EpisodeBadge status={e.status} />
                  <span>{e.status === 'deleted' || e.status === 'rejected' ? '—' : shortDay(e.expiresOn)}</span>
                  {remark(e)}
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

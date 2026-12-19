import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardTitle, DASH } from '@/components/community/CommunityUI';
import { resellerService, ApplicationStatus, ArtistApplication, Page } from '@/services/resellerService';
import { Pager, inputClass, useFormat, useLoadError, useRun } from './shared';

const STATUSES: ApplicationStatus[] = ['received', 'in_progress', 'accepted', 'declined'];
const COLS = 'grid-cols-[1.1fr_1.1fr_1.4fr_1fr_0.7fr_1fr]';

export default function ApplicationsTab() {
  const { t } = useTranslation('resellers');
  const f = useFormat();
  const { run, busy } = useRun();
  const [page, setPage] = useState(1);
  const [list, setList] = useState<Page<ArtistApplication> | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const onError = useLoadError(() => setUnavailable(true));

  const refresh = () => resellerService.applications(page).then(setList).catch(onError);
  useEffect(() => {
    refresh();
  }, [page]);

  const update = async (id: string, status: ApplicationStatus) => {
    if (await run(() => resellerService.setApplicationStatus(id, status), t('applications.updated'))) refresh();
  };
  const resellerName = (a: ArtistApplication) => [a.agentId?.firstName, a.agentId?.lastName].filter(Boolean).join(' ') || DASH;

  return (
    <Card label={t('applications.title')} className="p-5 flex flex-col gap-3">
      <CardTitle>{t('applications.title')}</CardTitle>
      <div className="overflow-x-auto">
        <div className="min-w-[860px] text-[13px]">
          <div className={`grid ${COLS} gap-x-3 py-2 text-xs text-[#C4C4C4] border-b border-white/[0.07]`}>
            {(['artist', 'contact', 'sample', 'reseller', 'date', 'state'] as const).map((c) => <span key={c}>{t(`applications.columns.${c}`)}</span>)}
          </div>
          {list?.data.map((a) => (
            <div key={a._id} className={`grid ${COLS} gap-x-3 py-2.5 items-center border-b border-white/[0.07]`}>
              <b className="text-white break-words">{a.name}</b>
              <span className="break-words">{a.contact}</span>
              {/* Plain text on purpose: this link was typed by someone outside AsraPa. */}
              <span className="break-all">{a.linkOrSample || DASH}</span>
              <span className="break-words">{resellerName(a)}</span>
              <span className="tabular-nums">{f.date(a.createdAt)}</span>
              <select value={a.status} disabled={busy} aria-label={t('applications.columns.state')} onChange={(e) => update(a._id, e.target.value as ApplicationStatus)} className={inputClass}>
                {STATUSES.map((s) => <option key={s} value={s}>{t(`applications.status.${s}`)}</option>)}
              </select>
            </div>
          ))}
          {!list?.data.length && (
            <div className="py-3 text-sm text-[#C4C4C4]">{unavailable ? t('notConnected') : list ? t('applications.empty') : t('loading')}</div>
          )}
        </div>
      </div>
      {list && <Pager page={page} totalPages={list.totalPages} onChange={setPage} />}
    </Card>
  );
}

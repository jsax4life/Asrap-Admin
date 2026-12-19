import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardTitle, PillButton, StatusBadge } from '@/components/community/CommunityUI';
import { resellerService, Page, Reseller } from '@/services/resellerService';
import { Pager, RowButton, useFormat, useLoadError } from './shared';
import NewResellerForm from './NewResellerForm';
import ResellerPanel from './ResellerPanel';

const COLS = 'grid-cols-[1.4fr_1fr_0.8fr]';

export default function AccountsTab() {
  const { t } = useTranslation('resellers');
  const f = useFormat();
  const [page, setPage] = useState(1);
  const [list, setList] = useState<Page<Reseller> | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [creating, setCreating] = useState(false);
  const onError = useLoadError(() => setUnavailable(true));

  const refresh = () => resellerService.list(page).then(setList).catch(onError);

  useEffect(() => {
    refresh();
  }, [page]);

  const badge = (r: Reseller) => {
    if (!r.isActive) return <StatusBadge tone="red">{t('status.disabled')}</StatusBadge>;
    return <StatusBadge tone={r.status === 'suspended' ? 'red' : 'neutral'}>{t(`status.${r.status}`)}</StatusBadge>;
  };

  return (
    <div className="flex flex-wrap gap-[18px] items-start">
      <Card label={t('accounts.listLabel')} className="flex-[1_1_380px] min-w-0 overflow-hidden">
        <div className="p-5 pb-3 flex flex-wrap gap-3 items-center justify-between">
          <CardTitle>{t('accounts.listLabel')}</CardTitle>
          {!creating && <PillButton size="sm" variant="outline" onClick={() => setCreating(true)}>{t('create.title')}</PillButton>}
        </div>
        {creating && (
          <div className="px-5 pb-5">
            <NewResellerForm closed={unavailable} onCreated={refresh} onClose={() => setCreating(false)} />
          </div>
        )}
        <div className={`grid ${COLS} gap-x-3 px-4 py-2 text-xs text-[#C4C4C4] border-b border-white/[0.07]`}>
          <span>{t('accounts.name')}</span>
          <span>{t('accounts.balance')}</span>
          <span>{t('accounts.state')}</span>
        </div>
        {list?.data.map((r) => (
          <RowButton key={r.id} selected={r.id === selectedId} onClick={() => setSelectedId(r.id)}>
            <span className={`grid ${COLS} gap-x-3 items-center`}>
              <b className="text-white truncate">{r.name}</b>
              <span className="tabular-nums">{f.fcfa(r.balance)}</span>
              {badge(r)}
            </span>
          </RowButton>
        ))}
        {!list?.data.length && (
          <div className="p-4 text-sm text-[#C4C4C4]">
            {unavailable ? t('notConnected') : list ? t('accounts.empty') : t('loading')}
          </div>
        )}
        {list && list.totalPages > 1 && (
          <div className="p-4"><Pager page={page} totalPages={list.totalPages} onChange={setPage} /></div>
        )}
      </Card>

      <div className="flex-[1.6_1_520px] min-w-0">
        {selectedId ? (
          <ResellerPanel key={selectedId} id={selectedId} onChanged={refresh} />
        ) : (
          <Card className="p-5 text-sm text-[#C4C4C4]">{t('accounts.choose')}</Card>
        )}
      </div>
    </div>
  );
}

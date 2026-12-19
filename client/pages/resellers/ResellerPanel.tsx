import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardTitle, KpiCard, PillButton } from '@/components/community/CommunityUI';
import { resellerService, Movement, Page, ResellerDetail } from '@/services/resellerService';
import { Pager, useFormat, useLoadError, useRun } from './shared';
import BalanceForm from './BalanceForm';
import TemporaryPassword from './TemporaryPassword';
import { generateTemporaryPassword } from '@/lib/password';

export default function ResellerPanel({ id, onChanged }: { id: string; onChanged: () => void }) {
  const { t, i18n } = useTranslation('resellers');
  const f = useFormat();
  const { run, busy } = useRun();
  const [reseller, setReseller] = useState<ResellerDetail | null>(null);
  const [ledger, setLedger] = useState<Page<Movement> | null>(null);
  const [page, setPage] = useState(1);
  const [confirmStatus, setConfirmStatus] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState(false);
  const [newPassword, setNewPassword] = useState<string | null>(null);
  const onError = useLoadError(() => undefined);

  const loadReseller = () => resellerService.get(id).then(setReseller).catch(onError);
  const loadLedger = (p: number) => resellerService.ledger(id, p).then(setLedger).catch(onError);

  useEffect(() => {
    loadReseller();
  }, []);
  useEffect(() => {
    loadLedger(page);
  }, [page]);

  const balanceChanged = () => {
    loadReseller();
    onChanged();
    if (page === 1) loadLedger(1);
    else setPage(1);
  };

  if (!reseller) return <Card className="p-5 text-sm text-[#C4C4C4]">{t('loading')}</Card>;

  const suspended = reseller.status === 'suspended';
  const toggleStatus = async () => {
    const ok = await run(
      () => resellerService.setStatus(id, suspended ? 'active' : 'suspended'),
      t(suspended ? 'panel.reactivated' : 'panel.suspended')
    );
    if (ok) {
      setConfirmStatus(false);
      loadReseller();
      onChanged();
    }
  };
  const resetPassword = async () => {
    const password = generateTemporaryPassword();
    if (await run(() => resellerService.resetPassword(id, password), t('password.resetDone'))) {
      setConfirmPassword(false);
      setNewPassword(password);
    }
  };
  const dateTime = (iso: string) =>
    new Date(iso).toLocaleString(i18n.language === 'en' ? 'en-US' : 'fr-FR', { dateStyle: 'short', timeStyle: 'short' });
  const author = (m: Movement) => {
    const name = [m.createdBy?.firstName, m.createdBy?.lastName].filter(Boolean).join(' ');
    return name && t('ledger.by', { name });
  };
  const detail = (m: Movement) =>
    [m.paymentMethod && t(`methods.${m.paymentMethod}`), m.reference, m.note, author(m)].filter(Boolean).join(' · ');

  return (
    <div className="flex flex-col gap-[18px]">
      <Card label={reseller.name} className="p-5 flex flex-col gap-4">
        <div className="flex flex-wrap gap-3 items-start justify-between">
          <div className="flex flex-col gap-1 min-w-0">
            <CardTitle>{reseller.name}</CardTitle>
            <span className="text-[13px] text-[#C4C4C4] break-words">
              {[reseller.email, reseller.phoneNumber].filter(Boolean).join(' · ')}
            </span>
          </div>
          {!confirmStatus && !confirmPassword && (
            <div className="flex flex-wrap gap-2">
              <PillButton size="sm" variant="outline" onClick={() => setConfirmPassword(true)}>{t('password.reset')}</PillButton>
              <PillButton size="sm" variant="outline" onClick={() => setConfirmStatus(true)}>
                {t(suspended ? 'panel.reactivate' : 'panel.suspend')}
              </PillButton>
            </div>
          )}
        </div>
        {confirmPassword && (
          <div className="flex flex-wrap gap-2.5 items-center text-[13px]">
            <span className="flex-1 min-w-[220px]">{t('password.resetNote')}</span>
            <PillButton size="sm" variant="outline" disabled={busy} onClick={() => setConfirmPassword(false)}>{t('cancel')}</PillButton>
            <PillButton size="sm" disabled={busy} onClick={resetPassword}>{t('password.reset')}</PillButton>
          </div>
        )}
        {newPassword && <TemporaryPassword email={reseller.email} password={newPassword} onClose={() => setNewPassword(null)} />}
        {confirmStatus && (
          <div className="flex flex-wrap gap-2.5 items-center text-[13px]">
            <span className="flex-1 min-w-[220px]">{t(suspended ? 'panel.reactivateNote' : 'panel.suspendNote')}</span>
            <PillButton size="sm" variant="outline" disabled={busy} onClick={() => setConfirmStatus(false)}>{t('cancel')}</PillButton>
            <PillButton size="sm" disabled={busy} onClick={toggleStatus}>{t(suspended ? 'panel.reactivate' : 'panel.suspend')}</PillButton>
          </div>
        )}
        <div className="grid gap-3 grid-cols-[repeat(auto-fit,minmax(190px,1fr))]">
          <KpiCard highlight label={t('panel.balance')} value={f.count(reseller.balance)} unit="FCFA" caption={t('panel.balanceCaption')} />
          <KpiCard
            label={t('panel.revenue')}
            value={f.count(reseller.month.revenue)}
            unit="FCFA"
            caption={t('panel.revenueCaption', { subscriptions: reseller.month.subscriptionsSold, packs: reseller.month.packsSold })}
          />
          <KpiCard
            label={t('panel.commission')}
            value={f.count(reseller.month.commission)}
            unit="FCFA"
            caption={t('panel.codesInStock', { count: reseller.month.codesInStock })}
          />
        </div>
      </Card>

      <BalanceForm reseller={reseller} onDone={balanceChanged} />

      <Card label={t('ledger.title')} className="p-5 flex flex-col gap-3">
        <CardTitle>{t('ledger.title')}</CardTitle>
        <div className="overflow-x-auto">
          <div className="min-w-[520px] text-[13px]">
            <div className="grid grid-cols-[0.9fr_1.8fr_0.9fr_0.9fr] gap-x-3 py-2 text-xs text-[#C4C4C4] border-b border-white/[0.07]">
              <span>{t('ledger.date')}</span>
              <span>{t('ledger.operation')}</span>
              <span className="text-right">{t('ledger.amount')}</span>
              <span className="text-right">{t('ledger.balanceAfter')}</span>
            </div>
            {ledger?.data.map((m) => (
              <div key={m._id} className="grid grid-cols-[0.9fr_1.8fr_0.9fr_0.9fr] gap-x-3 py-2.5 items-center border-b border-white/[0.07]">
                <span className="tabular-nums">{dateTime(m.createdAt)}</span>
                <span className="min-w-0 break-words">
                  <b className="text-white">{t(`movements.${m.type}`)}</b>
                  {detail(m) && <span className="text-[#C4C4C4]"> · {detail(m)}</span>}
                </span>
                <b className="text-right tabular-nums text-white">{m.amount > 0 ? '+' : '−'}{f.fcfa(Math.abs(m.amount))}</b>
                <span className="text-right tabular-nums">{f.fcfa(m.balanceAfter)}</span>
              </div>
            ))}
            {ledger && !ledger.data.length && <div className="py-3 text-sm text-[#C4C4C4]">{t('ledger.empty')}</div>}
          </div>
        </div>
        {ledger && <Pager page={page} totalPages={ledger.totalPages} onChange={setPage} />}
      </Card>
    </div>
  );
}

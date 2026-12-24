import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardTitle, PillButton } from '@/components/community/CommunityUI';
import { shopService, PayoutAccount } from '@/services/shopService';
import { useRun } from './shared';

/** Mobile money numbers given by artists: nothing is paid to a number AsraPa has not checked. */
export default function PayoutAccounts() {
  const { t } = useTranslation('shop');
  const { run, busy } = useRun();
  const [accounts, setAccounts] = useState<PayoutAccount[] | null>(null);

  // Admins without the approval right simply do not see this card.
  const load = () => shopService.listPayoutAccounts('pending').then((r) => setAccounts(r.data?.accounts ?? null)).catch(() => setAccounts(null));
  useEffect(() => {
    load();
  }, []);

  if (!accounts || accounts.length === 0) return null;
  return (
    <Card className="p-5 flex flex-col gap-3">
      <CardTitle>{t('payouts.accountsTitle')}</CardTitle>
      <p className="m-0 text-[13px] text-[#C4C4C4]">{t('payouts.accountsText')}</p>
      {accounts.map((a) => (
        <div key={a._id} className="flex flex-wrap items-center gap-3 px-3 py-3 rounded-xl bg-white/[0.04] text-sm">
          <b className="text-white">{a.artistName ?? '—'}</b>
          <span className="text-[#C4C4C4]">{a.operator === 'airtel' ? 'Airtel Money' : 'Moov Money'} · {a.msisdn} · {a.holderName}</span>
          <span className="flex-1" />
          <PillButton size="sm" disabled={busy || !a.artist} onClick={async () => { if (await run(() => shopService.verifyPayoutAccount(a.artist as string), t('payouts.accountVerified'))) load(); }}>
            {t('payouts.verify')}
          </PillButton>
        </div>
      ))}
    </Card>
  );
}

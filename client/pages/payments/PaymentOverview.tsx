import { ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowUp, Banknote, Building, LucideIcon } from 'lucide-react';
import { accountingService, chadDay } from '@/services/accountingService';
import { PaymentHistory } from './PaymentTabs';
import { useLoad } from './PaymentTable';
import { usePaymentText } from './usePaymentText';

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const selectClass = 'bg-white text-gray-900 text-sm rounded-full px-4 py-2 border-0 focus:outline-none focus:ring-2 focus:ring-asra-red';

function Figure({ icon: Icon, value, label, note, children }: { icon: LucideIcon; value: string; label: string; note?: string; children?: ReactNode }) {
  return (
    <div className="bg-asra-gray-1 rounded-lg p-6">
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 bg-asra-red rounded-full flex items-center justify-center flex-shrink-0">
          <Icon className="w-6 h-6 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-3xl font-bold text-white mb-3 tabular-nums break-words">{value}</div>
          {children && <div className="mb-3">{children}</div>}
          <div className="text-asra-gray-400 text-sm">{label}</div>
          {note && <div className="text-asra-gray-400 text-xs mt-1">{note}</div>}
        </div>
      </div>
    </div>
  );
}

/** Aperçu : l'année choisie, d'après les paiements enregistrés par le serveur. */
export default function PaymentOverview({ search, onViewAll }: { search: string; onViewAll: () => void }) {
  const { t } = useTranslation('payments');
  const { money } = usePaymentText();
  const today = chadDay();
  const [month, setMonth] = useState(Number(today.slice(5, 7)) - 1);
  const [year, setYear] = useState(Number(today.slice(0, 4)));
  const totals = useLoad(() => accountingService.year(year), [year]);
  const balance = useLoad(() => accountingService.month(today.slice(0, 7)), []);
  // Pendant un chargement ou après une panne : un tiret, jamais un faux zéro.
  const data = !totals.failed && totals.data?.year === year ? totals.data : null;
  const show = (n?: number) => (n === undefined ? '—' : money(n));
  const inYear = t('overview.inYear', { year });

  return (
    <div>
      {(totals.failed || balance.failed) && (
        <p role="alert" className="mb-6 text-sm text-red-300">
          {t('loadError')}{' '}
          <button type="button" className="underline" onClick={() => { totals.reload(); balance.reload(); }}>{t('retry')}</button>
        </p>
      )}
      <div className="space-y-6 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          <Figure icon={Banknote} value={show(data?.months[month])} label={t('overview.totalMonthlyRevenue')}>
            <select aria-label={t('month')} value={month} onChange={(e) => setMonth(Number(e.target.value))} className={selectClass}>
              {MONTHS.map((m, i) => <option key={m} value={i}>{t(`months.${m}`)}</option>)}
            </select>
          </Figure>
          <Figure icon={Banknote} value={show(data?.months.reduce((a, b) => a + b, 0))} label={t('overview.totalAnnualRevenue')}>
            <select aria-label={t('year')} value={year} onChange={(e) => setYear(Number(e.target.value))} className={selectClass}>
              {(totals.data?.years ?? [year]).map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </Figure>
          <Figure icon={Banknote} value={show(data?.subscriptions)} label={t('overview.earningsFromSubscription')} note={inYear} />
          <Figure icon={Building} value={show(balance.failed ? undefined : balance.data?.balance.remaining)} label={t('overview.outstandingBalances')} note={t('overview.outstandingHelp')} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Figure icon={Banknote} value={show(data?.fromArtists)} label={t('overview.earningsFromArtists')} note={t('overview.fromArtistsHelp', { year })} />
          <Figure icon={ArrowUp} value={show(data?.paidToArtists)} label={t('overview.totalPayoutsToArtists')} note={inYear} />
          <Figure icon={ArrowUp} value={show(data?.fromAgents)} label={t('overview.subscriptionFromAgents')} note={inYear} />
        </div>
      </div>
      <PaymentHistory search={search} onViewAll={onViewAll} />
    </div>
  );
}

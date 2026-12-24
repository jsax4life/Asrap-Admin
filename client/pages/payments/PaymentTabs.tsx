import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import { AgentPayment, EntryType, accountingService, chadDay, toCsv } from '@/services/accountingService';
import IntegratorCard from './IntegratorCard';
import PaymentTable, { Status, StatusTone, useLoad } from './PaymentTable';
import { usePaymentText } from './usePaymentText';

// Les onglets « entrants », « sortants » et « agents » de la page Paiements. `search` : la recherche de l'en-tête.

const TYPES: EntryType[] = ['listener', 'artist', 'podcast'];
const columnsOf = (t: (key: string) => string, table: string, keys: string[]) => keys.map((k) => t(`table.${table}.columns.${k}`));

/** Les derniers paiements reçus, dans l'aperçu. */
export function PaymentHistory({ search, onViewAll }: { search: string; onViewAll: () => void }) {
  const { t } = useTranslation('payments');
  const f = usePaymentText();
  const { data, failed, reload } = useLoad(() => accountingService.entries({ search }), [search]);
  return (
    <PaymentTable
      title={t('paymentHistory.title')}
      action={<button onClick={onViewAll} className="text-asra-red hover:text-red-400 text-sm font-medium">{t('paymentHistory.viewAll')}</button>}
      columns={columnsOf(t, 'overview', ['transactionId', 'transactionDate', 'paymentType', 'amount', 'paymentSource', 'paymentStatus'])}
      rows={data && data.entries.slice(0, 10).map((e) => ({
        id: e.id,
        cells: [
          <span className="text-white font-medium">{e.reference}</span>, f.when(e.at), f.plan(e.plan), <b className="text-white font-medium">{f.money(e.amount)}</b>, f.source(e),
          <Status tone="done">{t(e.byTeam ? 'status.byTeam' : 'status.completed')}</Status>,
        ],
      }))}
      empty={t('emptyState.noTransactions')}
      failed={failed}
      onRetry={reload}
    />
  );
}

export function PaymentsIn({ search }: { search: string }) {
  const { t } = useTranslation('payments');
  const f = usePaymentText();
  const [month, setMonth] = useState(chadDay().slice(0, 7));
  const [type, setType] = useState<EntryType | undefined>();
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const summary = useLoad(() => accountingService.month(month), [month]);
  const list = useLoad(() => accountingService.entries({ month, type, page, search }), [month, type, page, search]);

  const download = async () => {
    setBusy(true);
    try {
      const { entries } = await accountingService.entries({ month, type, search, all: true });
      const head = [...columnsOf(t, 'paymentIn', ['paymentDate', 'paymentId', 'paymentType', 'amount']), t('fee'), ...columnsOf(t, 'paymentIn', ['paymentSource', 'paymentStatus'])];
      const rows = entries.map((e) => [f.when(e.at), e.reference, f.plan(e.plan), e.amount, e.fee, f.source(e), t(e.byTeam ? 'status.byTeam' : 'status.completed')]);
      const url = URL.createObjectURL(new Blob([toCsv([head, ...rows])], { type: 'text/csv;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `asrapa-paiements-${month}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error(t('loadError'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {summary.data && !summary.failed && <IntegratorCard summary={summary.data} onChanged={summary.reload} />}
      <PaymentTable
        title={t('sections.paymentIn.title')}
        action={
          <button disabled={busy || !list.data?.total} onClick={() => void download()} className="text-asra-red hover:text-red-400 text-sm font-medium disabled:opacity-50">
            {t('download')}
          </button>
        }
        columns={[...columnsOf(t, 'paymentIn', ['paymentDate', 'paymentId', 'paymentType', 'amount']), t('fee'), ...columnsOf(t, 'paymentIn', ['paymentSource', 'paymentStatus'])]}
        rows={list.data && list.data.entries.map((e) => ({
          id: e.id,
          cells: [
            f.when(e.at), <span className="text-white font-medium">{e.reference}</span>, f.plan(e.plan), <b className="text-white font-medium">{f.money(e.amount)}</b>,
            e.byTeam ? '—' : f.money(e.fee), f.source(e), <Status tone="done">{t(e.byTeam ? 'status.byTeam' : 'status.completed')}</Status>,
          ],
        }))}
        empty={t('emptyState.noPaymentIn')}
        failed={list.failed}
        onRetry={list.reload}
        paging={{ page, perPage: list.data?.perPage ?? 50, total: list.data?.total ?? 0, onPage: setPage }}
      >
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <input
            type="month"
            aria-label={t('month')}
            value={month}
            max={chadDay().slice(0, 7)}
            onChange={(e) => {
              if (!/^20\d{2}-\d{2}$/.test(e.target.value)) return;
              setMonth(e.target.value);
              setPage(1);
            }}
            className="bg-white text-gray-900 text-sm rounded-full px-4 py-2 border-0 focus:outline-none focus:ring-2 focus:ring-asra-red"
          />
          {[undefined, ...TYPES].map((k) => (
            <button
              key={k ?? 'all'}
              type="button"
              aria-pressed={type === k}
              onClick={() => {
                setType(k);
                setPage(1);
              }}
              className={`rounded-full px-4 py-2 text-sm ${type === k ? 'bg-asra-red text-white' : 'bg-asra-gray-800 text-asra-gray-300 hover:text-white'}`}
            >
              {t(`types.${k ?? 'all'}`)}
            </button>
          ))}
        </div>
      </PaymentTable>
    </div>
  );
}

export function PaymentsOut({ search }: { search: string }) {
  const { t } = useTranslation('payments');
  const f = usePaymentText();
  const [page, setPage] = useState(1);
  const { data, failed, reload } = useLoad(() => accountingService.artistPayouts({ page, search }), [page, search]);
  return (
    <PaymentTable
      title={t('sections.paymentOut.title')}
      columns={columnsOf(t, 'paymentOut', ['payoutDate', 'payoutId', 'artistName', 'amount', 'paymentType', 'paymentStatus'])}
      rows={data && data.payouts.map((p) => ({
        id: p.id,
        cells: [
          f.when(p.at), <span className="text-white font-medium">{p.reference}</span>, <span className="text-white font-medium">{p.artist ?? '—'}</span>,
          <b className="text-white font-medium">{f.money(p.amount)}</b>, p.operator ?? '—', <Status tone="done">{t('status.sent')}</Status>,
        ],
      }))}
      empty={t('emptyState.noPaymentOut')}
      failed={failed}
      onRetry={reload}
      paging={{ page, perPage: data?.perPage ?? 50, total: data?.total ?? 0, onPage: setPage }}
    />
  );
}

const AGENT_TONE: Record<AgentPayment['status'], StatusTone> = { completed: 'done', pending: 'waiting', failed: 'failed' };

export function PaymentsFromAgents({ search }: { search: string }) {
  const { t } = useTranslation('payments');
  const f = usePaymentText();
  const [page, setPage] = useState(1);
  const { data, failed, reload } = useLoad(() => accountingService.agentPayments({ page, search }), [page, search]);
  return (
    <PaymentTable
      title={t('sections.paymentAgents.title')}
      columns={columnsOf(t, 'paymentAgents', ['paymentDate', 'paymentId', 'paymentType', 'amount', 'payerEmail', 'agentName', 'paymentStatus'])}
      rows={data && data.payments.map((p) => ({
        id: p.id,
        cells: [
          f.when(p.at), <span className="text-white font-medium">{p.reference}</span>, `${f.plan(p.plan)} · ${t(`methods.${p.method}`)}`,
          <b className="text-white font-medium">{f.money(p.amount)}</b>, p.payer, <span className="text-white font-medium">{p.agent ?? '—'}</span>,
          <Status tone={AGENT_TONE[p.status]}>{t(`status.${p.status}`)}</Status>,
        ],
      }))}
      empty={t('emptyState.noPaymentAgents')}
      failed={failed}
      onRetry={reload}
      paging={{ page, perPage: data?.perPage ?? 50, total: data?.total ?? 0, onPage: setPage }}
    />
  );
}

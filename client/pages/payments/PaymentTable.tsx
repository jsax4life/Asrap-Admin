import { ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/** Charge des données ; `reload` les relit. Une réponse arrivée trop tard est ignorée. */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    let current = true;
    setFailed(false);
    load().then((d) => current && setData(d), () => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [...deps, turn]);
  return { data, failed, reload: () => setTurn((n) => n + 1) };
}

export type StatusTone = 'done' | 'waiting' | 'failed';
const TONES: Record<StatusTone, string> = {
  done: 'bg-green-100 text-green-800',
  waiting: 'bg-amber-100 text-amber-900',
  failed: 'bg-red-100 text-red-800',
};
export const Status = ({ tone, children }: { tone: StatusTone; children: ReactNode }) => (
  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${TONES[tone]}`}>{children}</span>
);

interface Props {
  title: string;
  /** Titres des colonnes, sans la première (N°). */
  columns: string[];
  rows: { id: string; cells: ReactNode[] }[] | null;
  empty: string;
  failed: boolean;
  onRetry: () => void;
  action?: ReactNode;
  children?: ReactNode;
  /** Sans pagination : aperçu des derniers paiements. */
  paging?: { page: number; perPage: number; total: number; onPage: (page: number) => void };
}

export default function PaymentTable({ title, columns, rows, empty, failed, onRetry, action, children, paging }: Props) {
  const { t } = useTranslation('payments');
  const first = paging ? (paging.page - 1) * paging.perPage : 0;
  const pages = paging ? Math.max(1, Math.ceil(paging.total / paging.perPage)) : 1;
  return (
    <div className="bg-asra-gray-900 rounded-lg p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h3 className="text-xl font-bold text-white">{title}</h3>
        {action}
      </div>
      {children}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-asra-gray-800">
            <tr>
              {[t('table.overview.columns.number'), ...columns].map((c) => (
                <th key={c} className="px-6 py-4 text-left text-xs font-medium text-asra-gray-300 uppercase tracking-wider">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-asra-gray-800">
            {rows?.map((row, i) => (
              <tr key={row.id} className="hover:bg-asra-gray-800 transition-colors">
                {[first + i + 1, ...row.cells].map((cell, n) => (
                  <td key={n} className="px-6 py-4 whitespace-nowrap text-sm text-asra-gray-300">{cell}</td>
                ))}
              </tr>
            ))}
            {(failed || !rows?.length) && (
              <tr>
                <td colSpan={columns.length + 1} className="px-6 py-8 text-center text-sm text-asra-gray-400">
                  {failed ? (
                    <>
                      {t('loadError')}{' '}
                      <button type="button" onClick={onRetry} className="text-asra-red underline">{t('retry')}</button>
                    </>
                  ) : rows ? empty : t('loading')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {paging && (
        <div className="flex items-center justify-between mt-6">
          <div className="flex space-x-2">
            <button
              onClick={() => paging.onPage(paging.page - 1)}
              disabled={paging.page <= 1}
              className="bg-asra-gray-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-asra-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>{t('pagination.previous')}</span>
            </button>
            <button
              onClick={() => paging.onPage(paging.page + 1)}
              disabled={paging.page >= pages}
              className="bg-asra-red text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
            >
              <span>{t('pagination.next')}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="text-asra-gray-400 text-sm">{t('pagination.page', { page: `${paging.page} / ${pages}` })}</div>
        </div>
      )}
    </div>
  );
}

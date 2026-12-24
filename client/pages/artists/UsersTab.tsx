import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { UserSort, userService } from '@/services/userService';
import { useLoad } from '../payments/PaymentTable';

const SORTS: UserSort[] = ['newest', 'oldest', 'name'];
const button = 'bg-asra-red text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2';
const cell = 'px-6 py-4 whitespace-nowrap text-sm text-asra-gray-300';

/** Onglet « Utilisateurs sur Asrapa ». `search` : la recherche de l'en-tête, envoyée après une courte pause. */
export default function UsersTab({ search }: { search: string }) {
  const { t, i18n } = useTranslation('artists');
  const navigate = useNavigate();
  const [query, setQuery] = useState({ search: search.trim(), page: 1, sort: 'newest' as UserSort });
  useEffect(() => {
    const timer = setTimeout(() => setQuery((q) => (q.search === search.trim() ? q : { ...q, search: search.trim(), page: 1 })), 500);
    return () => clearTimeout(timer);
  }, [search]);
  const { data, failed, reload } = useLoad(() => userService.list(query), [query]);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.perPage)) : 1;
  const columns = ['userId', 'userName', 'age', 'playlistsCreated', 'songsLiked', 'actions'].map((k) => t(`management.table.${k}`));
  columns.splice(3, 0, t('users.city'));

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <select
          value={query.sort}
          onChange={(e) => setQuery((q) => ({ ...q, page: 1, sort: e.target.value as UserSort }))}
          className="bg-asra-gray-2 text-white px-3 py-2 rounded-lg border border-asra-gray-5 focus:outline-none"
        >
          {SORTS.map((s) => <option key={s} value={s}>{t(`users.sort.${s}`)}</option>)}
        </select>
        {data && !failed && <span className="text-asra-gray-400 text-sm">{t('users.results', { count: data.total })}</span>}
      </div>
      <div className="bg-asra-gray-900 rounded-lg overflow-x-auto">
        <table className="w-full min-w-[1050px]">
          <thead className="bg-asra-gray-800">
            <tr>{columns.map((c) => <th key={c} className="px-6 py-4 text-left text-xs font-medium text-asra-gray-300 uppercase tracking-wider">{c}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-asra-gray-800">
            {!failed && data?.users.map((u) => (
              <tr key={u.id} className="hover:bg-asra-gray-800 transition-colors">
                <td className={cell}>{u.id}</td>
                <td className={cell}><span className="block font-medium text-white">{u.name}</span><span className="text-xs">{u.email}</span></td>
                <td className={cell}>{u.age ?? t('users.unknown')}</td>
                <td className={cell}>{u.city || t('users.unknown')}</td>
                <td className={cell}>{u.playlists}</td>
                <td className={cell}>{u.likedSongs.toLocaleString(i18n.language)}</td>
                <td className={cell}><button onClick={() => navigate(`/user-management/${u.id}`)} className={button}>{t('shared.view')}</button></td>
              </tr>
            ))}
            {(failed || !data?.users.length) && (
              <tr>
                <td colSpan={columns.length} className="px-6 py-12 text-center text-asra-gray-400 text-sm">
                  {failed
                    ? <>{t('users.loadFailed')} <button onClick={reload} className="text-asra-red underline">{t('users.retry')}</button></>
                    : t(data ? 'management.table.noUsers' : 'users.loading')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between mt-6">
        <div className="flex space-x-2">
          <button disabled={query.page <= 1} onClick={() => setQuery((q) => ({ ...q, page: q.page - 1 }))} className={button}><ChevronLeft className="w-4 h-4" /><span>{t('shared.previous')}</span></button>
          <button disabled={query.page >= pages} onClick={() => setQuery((q) => ({ ...q, page: q.page + 1 }))} className={button}><span>{t('shared.next')}</span><ChevronRight className="w-4 h-4" /></button>
        </div>
        <div className="text-asra-gray-400 text-sm">{t('management.pagination.pageOf', { current: query.page, total: pages })}</div>
      </div>
    </>
  );
}

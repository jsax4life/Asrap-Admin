import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Calendar, User, Eye } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { useAuth } from '@/hooks/useAuth';
import { filterRequests, supportService, SupportRequest, SupportTab } from '@/services/supportService';
import { SupportStatusBadge } from './SupportStatusBadge';
import { LanguageToggle } from '@/components/common/LanguageToggle';

const PAGE_SIZE = 20;
const TABS: SupportTab[] = ['all', 'pending', 'answered'];

const HelpSupport = () => {
  const { t, i18n } = useTranslation('support');
  const { user } = useAuth();
  const navigate = useNavigate();
  const [requests, setRequests] = useState<SupportRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<SupportTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const locale = i18n.language === 'en' ? 'en-GB' : 'fr-FR';

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setRequests(await supportService.list(t('helpSupport.loadFailed')));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = filterRequests(requests, activeTab, searchQuery);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div className="min-h-screen bg-asra-dark text-white">
      {/* Header */}
      <div className="bg-asra-dark border-b border-asra-gray-800 px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Left side - Logo and Date */}
          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-asra-red rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">A</span>
              </div>
              <span className="text-white text-xl font-bold">{t('helpSupport.brand')}</span>
            </div>
            <div className="flex items-center space-x-2 text-asra-gray-400">
              <Calendar className="w-4 h-4" />
              <span className="text-sm">{new Date().toLocaleDateString(locale)}</span>
            </div>
          </div>

          {/* Center - Page Title */}
          <div className="flex-1 flex justify-center px-4 text-center">
            <h1 className="text-2xl font-bold text-white">{t('helpSupport.title')}</h1>
          </div>

          {/* Right side - Search and Profile */}
          <div className="flex items-center space-x-4">
            {/* Search Bar */}
            <div className="relative">
              <input
                type="text"
                placeholder={t('helpSupport.searchPlaceholder')}
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                className="w-64 px-4 py-2 pl-10 bg-asra-gray-800 border border-asra-gray-700 rounded-lg text-white placeholder:text-asra-gray-400 focus:outline-none focus:border-asra-red"
              />
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-asra-gray-400" />
            </div>

            {/* Profile */}
            <LanguageToggle />
            <div
              onClick={() => navigate('/settings')}
              className="flex items-center space-x-2 cursor-pointer hover:opacity-80 transition-opacity"
            >
              <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                <User className="w-4 h-4 text-white" />
              </div>
              <span className="text-white text-sm">{user?.name || t('helpSupport.defaultUserName')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-6">
        {/* Filter Tabs */}
        <div className="flex space-x-8 mb-6">
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => { setActiveTab(tab); setPage(1); }}
              className={`pb-2 text-lg font-medium transition-colors ${
                activeTab === tab
                  ? 'text-white border-b-2 border-asra-red'
                  : 'text-asra-gray-400 hover:text-white'
              }`}
            >
              {t(`helpSupport.tabs.${tab}`)}{!loading && !error && ` (${filterRequests(requests, tab, '').length})`}
            </button>
          ))}
        </div>

        {/* Support Requests Table */}
        <div className="bg-asra-gray-900 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-asra-gray-800">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium text-asra-gray-300">{t('helpSupport.table.name')}</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-asra-gray-300">{t('helpSupport.table.subject')}</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-asra-gray-300">{t('helpSupport.table.dateSent')}</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-asra-gray-300">{t('helpSupport.table.status')}</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-asra-gray-300">{t('helpSupport.table.action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-asra-gray-700">
                {visible.map((request) => (
                  <tr key={request._id} className="hover:bg-asra-gray-800 transition-colors">
                    <td className="px-4 py-3 text-sm text-white font-medium">
                      {request.username || request.userEmail}
                      {request.username && <div className="text-asra-gray-400 font-normal">{request.userEmail}</div>}
                    </td>
                    <td className="px-4 py-3 text-sm text-white break-words max-w-xs">
                      {request.subject}
                      <div className="text-asra-gray-400 text-xs">{request.ticketId}</div>
                    </td>
                    <td className="px-4 py-3 text-sm text-asra-gray-400 whitespace-nowrap">
                      {new Date(request.createdAt).toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' })}
                    </td>
                    <td className="px-4 py-3"><SupportStatusBadge status={request.status} /></td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => navigate(`/help-support/view/${request._id}`)}
                        className="bg-asra-red hover:bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center space-x-2"
                      >
                        <Eye className="w-4 h-4" />
                        <span>{t('helpSupport.viewButton')}</span>
                      </button>
                    </td>
                  </tr>
                ))}
                {visible.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-sm text-asra-gray-400">
                      {loading
                        ? t('helpSupport.loading')
                        : error || t(requests.length === 0 ? 'helpSupport.emptyState' : 'helpSupport.noMatch')}
                      {!loading && error && (
                        <button onClick={load} className="block mx-auto mt-4 text-white underline">
                          {t('helpSupport.retry')}
                        </button>
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between mt-6">
          <div className="flex space-x-2">
            <button onClick={() => setPage(currentPage - 1)} disabled={currentPage <= 1} className="bg-asra-red hover:bg-red-600 disabled:opacity-40 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
              {t('helpSupport.pagination.previous')}
            </button>
            <button onClick={() => setPage(currentPage + 1)} disabled={currentPage >= totalPages} className="bg-asra-red hover:bg-red-600 disabled:opacity-40 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
              {t('helpSupport.pagination.next')}
            </button>
          </div>
          <div className="text-asra-gray-400 text-sm">
            {t('helpSupport.pagination.page', { page: currentPage, total: totalPages })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HelpSupport;

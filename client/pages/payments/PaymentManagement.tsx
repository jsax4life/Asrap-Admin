import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, Calendar, User } from 'lucide-react';

import { useAuth } from '@/hooks/useAuth';
import { LanguageToggle } from '@/components/common/LanguageToggle';
import { chadDay } from '@/services/accountingService';
import PaymentOverview from './PaymentOverview';
import { PaymentsFromAgents, PaymentsIn, PaymentsOut } from './PaymentTabs';

const TABS = [
  { id: 'overview', label: 'overview' },
  { id: 'payment-in', label: 'paymentIn' },
  { id: 'payment-out', label: 'paymentOut' },
  { id: 'payment-agents', label: 'paymentAgents' },
] as const;

const PaymentManagement = () => {
  const { t } = useTranslation('payments');
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]['id']>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [search, setSearch] = useState('');

  // La recherche part une fois la frappe finie, pas à chaque lettre.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchQuery.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  return (
    <div className="min-h-screen bg-asra-dark">
      {/* Header */}
      <div className="bg-asra-dark border-b border-asra-gray-800 px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Left side - Logo and Date */}
          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-asra-red rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">S</span>
              </div>
              <span className="text-white text-xl font-bold">Asrapa</span>
            </div>
            <div className="flex items-center space-x-2 text-asra-gray-400">
              <Calendar className="w-4 h-4" />
              <span className="text-sm">{chadDay().split('-').reverse().join('/')}</span>
            </div>
          </div>

          {/* Center - Title */}
          <div className="flex-1 flex justify-center">
            <h1 className="text-2xl font-bold text-white">{t('header.title')}</h1>
          </div>

          {/* Right side - Search and Profile */}
          <div className="flex items-center space-x-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-asra-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder={t('header.searchPlaceholder')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-asra-gray-800 text-white pl-10 pr-4 py-2 rounded-lg border border-asra-gray-700 focus:outline-none focus:border-asra-red w-64"
              />
            </div>
            <LanguageToggle />
            <div
              onClick={() => navigate('/settings')}
              className="flex items-center space-x-2 cursor-pointer hover:opacity-80 transition-opacity"
            >
              <div className="w-8 h-8 bg-asra-red rounded-full flex items-center justify-center">
                <User className="w-4 h-4 text-white" />
              </div>
              <span className="text-white text-sm">{user?.name || t('header.defaultAdminName')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-6">
        {/* Tabs */}
        <div className="flex flex-wrap gap-x-8 gap-y-3 mb-8">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-2 text-lg font-medium border-b-2 transition-colors ${
                activeTab === tab.id ? 'text-asra-red border-asra-red' : 'text-asra-gray-400 border-transparent hover:text-white'
              }`}
            >
              {t(`tabs.${tab.label}`)}
            </button>
          ))}
        </div>

        {/* `key` : une nouvelle recherche repart de la première page */}
        {activeTab === 'overview' && <PaymentOverview search={search} onViewAll={() => setActiveTab('payment-in')} />}
        {activeTab === 'payment-in' && <PaymentsIn key={search} search={search} />}
        {activeTab === 'payment-out' && <PaymentsOut key={search} search={search} />}
        {activeTab === 'payment-agents' && <PaymentsFromAgents key={search} search={search} />}
      </div>
    </div>
  );
};

export default PaymentManagement;

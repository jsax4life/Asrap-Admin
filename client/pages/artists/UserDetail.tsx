import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { useAuth } from '@/hooks/useAuth';
import { userService } from '@/services/userService';
import { useLoad } from '../payments/PaymentTable';
import { LanguageToggle } from '@/components/common/LanguageToggle';
const UserDetail = () => {
  const { t, i18n } = useTranslation('artists');
  const { user } = useAuth();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'overview' | 'playlists' | 'activity'>('overview');

  const handleGoBack = () => {
    navigate('/artist-management');
  };

  const { data: person, failed, reload } = useLoad(() => userService.details(id || ''), [id]);
  const number = (n: number) => n.toLocaleString(i18n.language);
  const day = (iso: string) => new Date(iso).toLocaleDateString(i18n.language, { timeZone: 'Africa/Ndjamena' });
  const minutes = person ? Math.round(person.listening.seconds / 60) : 0;
  const time = minutes < 60 ? t('userDetail.minutes', { m: minutes }) : t('userDetail.hours', { h: Math.floor(minutes / 60), m: minutes % 60 });

  return (
    <div className="min-h-screen bg-asra-dark">
      {/* Header */}
      <div className="bg-asra-dark border-b border-asra-gray-800 px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Left side - Back button */}
          <div className="flex items-center space-x-6">
            <button
              onClick={handleGoBack}
              className="flex items-center space-x-2 text-asra-gray-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>{t('shared.back')}</span>
            </button>
          </div>

          {/* Right side - Search and Profile */}
          <div className="flex items-center space-x-4">
            <LanguageToggle />
            <div
              onClick={() => navigate('/settings')}
              className="flex items-center space-x-2 cursor-pointer hover:opacity-80 transition-opacity"
            >
              <div className="w-8 h-8 bg-asra-red rounded-full flex items-center justify-center">
                <User className="w-4 h-4 text-white" />
              </div>
              <span className="text-white text-sm">{user?.name || t('shared.defaultAdminName')}</span>
            </div>
          </div>
        </div>
      </div>

      {!person || failed ? (
        <p className="p-12 text-center text-asra-gray-400">
          {failed ? <>{t('userDetail.notFound')} <button onClick={reload} className="text-asra-red underline">{t('users.retry')}</button></> : t('users.loading')}
        </p>
      ) : (
        <div className="p-6">
          <div className="text-center mb-8">
            {person.photoUrl ? (
              <img src={person.photoUrl} alt="" className="mx-auto mb-6 w-32 h-32 rounded-full object-cover border-4 border-asra-gray-700" />
            ) : (
              <div className="mx-auto mb-6 w-32 h-32 rounded-full bg-asra-gray-800 flex items-center justify-center"><User className="w-12 h-12 text-asra-gray-400" /></div>
            )}
            <h1 className="text-4xl font-bold text-white mb-2 break-words">{person.name}</h1>
            <p className="text-asra-gray-300 text-lg">
              {[person.age !== null && t('userDetail.age', { count: person.age }), person.city, t('userDetail.member', { date: day(person.joinedAt) })].filter(Boolean).join(' • ')}
            </p>
          </div>

          <div className="flex flex-wrap gap-x-8 mb-8 border-b border-asra-gray-700">
            {(['overview', 'playlists', 'activity'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`pb-3 text-lg font-medium border-b-2 transition-colors ${activeTab === tab ? 'text-asra-red border-asra-red' : 'text-asra-gray-400 border-transparent hover:text-white'}`}
              >
                {t(`userDetail.tabs.${tab}`)}
              </button>
            ))}
          </div>

          <div className="max-w-4xl mx-auto">
            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <Lines title={t('userDetail.userInfo')} rows={[
                  [t('userDetail.email'), person.email],
                  [t('userDetail.joinDate'), day(person.joinedAt)],
                  [t('userDetail.lastActive'), person.listening.lastAt ? day(person.listening.lastAt) : t('userDetail.never')],
                  [t('userDetail.favoriteGenres'), person.genres.join(', ') || t('users.unknown')],
                ]} />
                <Lines title={t('userDetail.statistics')} note={t('userDetail.hint')} rows={[
                  [t('userDetail.statSongsLiked'), number(person.likedSongs)],
                  [t('userDetail.statPlaylistsCreated'), number(person.playlists)],
                  [t('userDetail.plays'), number(person.listening.count)],
                  [t('userDetail.statTotalPlayTime'), time],
                ]} />
              </div>
            )}
            {activeTab === 'playlists' && (
              <Lines title={t('userDetail.userPlaylists')} note={person.playlistList.length ? undefined : t('userDetail.noPlaylists')}
                rows={person.playlistList.map((p) => [p.name, `${t('userDetail.songs', { count: p.songs })} • ${t('userDetail.createdOn', { date: day(p.createdAt) })}`])} />
            )}
            {activeTab === 'activity' && (
              <Lines title={t('userDetail.tabs.activity')} note={person.recent.length ? undefined : t('userDetail.noActivity')}
                rows={person.recent.map((r) => [[r.title, r.artist].filter(Boolean).join(' · '), day(r.at)])} />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const Lines = ({ title, rows, note }: { title: string; rows: [string, string][]; note?: string }) => (
  <div className="bg-asra-gray-900 rounded-lg p-6">
    <h3 className="text-xl font-bold text-white mb-6">{title}</h3>
    <div className="space-y-4">
      {rows.map(([label, value], i) => (
        <div key={i} className="flex flex-wrap justify-between gap-x-6 gap-y-1">
          <span className="text-asra-gray-300">{label}</span>
          <span className="text-white font-semibold break-all">{value}</span>
        </div>
      ))}
      {note && <p className="text-asra-gray-400 text-sm">{note}</p>}
    </div>
  </div>
);

export default UserDetail;

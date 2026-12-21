import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LogOut } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { PageShell, PageHeader } from '@/components/community/CommunityUI';
import asrapaLogo from '@/assets/images/asrapa-logo-white.png';
import RadioDashboardTab from './RadioDashboardTab';
import SendEpisodeTab from './SendEpisodeTab';

// Replay Radio › espace de la radio partenaire (compte role radio_partner).
// La radio ne voit que ses émissions : le serveur filtre tout par sa radio.

type TabSlug = 'tableau' | 'envoyer';
const TABS: TabSlug[] = ['tableau', 'envoyer'];

export default function RadioSpace() {
  const { t } = useTranslation('replay');
  const { user, logout } = useAuth();
  const { tab } = useParams<{ tab?: string }>();
  const active: TabSlug = TABS.includes(tab as TabSlug) ? (tab as TabSlug) : 'tableau';

  return (
    <div className="min-h-screen bg-black">
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-9 pt-5">
        <img src={asrapaLogo} alt="AsraPa" className="h-8" />
        <button type="button" onClick={logout} className="inline-flex items-center gap-2 text-sm text-[#C4C4C4] hover:text-white">
          <LogOut className="w-4 h-4" />
          {t('radio.logout')}
        </button>
      </div>
      <PageShell>
        <PageHeader eyebrow={t('radio.eyebrow')} title={user?.firstName ?? ''} />
        <div role="tablist" className="flex gap-2 flex-wrap">
          {TABS.map((slug) => (
            <Link
              key={slug}
              to={`/radio/${slug}`}
              role="tab"
              aria-selected={slug === active}
              className={cn(
                'h-[42px] px-[18px] rounded-full inline-flex items-center text-sm font-bold text-white',
                slug === active ? 'border-2 border-[#FF0000] bg-[rgba(255,0,0,0.16)]' : 'border border-white/[0.18] hover:bg-white/[0.05]'
              )}
            >
              {t(`radio.tabs.${slug}`)}
            </Link>
          ))}
        </div>
        {active === 'tableau' && <RadioDashboardTab />}
        {active === 'envoyer' && <SendEpisodeTab />}
      </PageShell>
    </div>
  );
}

import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { PageShell, PageHeader } from '@/components/community/CommunityUI';
import AccountsTab from './AccountsTab';
import CardMusicTab from './CardMusicTab';
import ApplicationsTab from './ApplicationsTab';

// Admin › Revendeurs : comptes prépayés, musique vendue sur carte mémoire, candidatures d'artistes.

type TabSlug = 'comptes' | 'musique' | 'candidatures';
const TABS: TabSlug[] = ['comptes', 'musique', 'candidatures'];

export default function Resellers() {
  const { t } = useTranslation('resellers');
  const { tab } = useParams<{ tab?: string }>();
  const active: TabSlug = TABS.includes(tab as TabSlug) ? (tab as TabSlug) : 'comptes';

  return (
    <PageShell>
      <PageHeader eyebrow={t('eyebrow')} title={t(`titles.${active}`)} aside={t(`asides.${active}`)} />

      <div role="tablist" aria-label={t('tabsLabel')} className="flex gap-2 flex-wrap">
        {TABS.map((slug) => (
          <Link
            key={slug}
            to={`/resellers/${slug}`}
            role="tab"
            aria-selected={slug === active}
            className={cn(
              'h-[42px] px-[18px] rounded-full inline-flex items-center text-sm font-bold text-white',
              slug === active ? 'border-2 border-[#FF0000] bg-[rgba(255,0,0,0.16)]' : 'border border-white/[0.18] hover:bg-white/[0.05]'
            )}
          >
            {t(`tabs.${slug}`)}
          </Link>
        ))}
      </div>

      {active === 'comptes' && <AccountsTab />}
      {active === 'musique' && <CardMusicTab />}
      {active === 'candidatures' && <ApplicationsTab />}
    </PageShell>
  );
}

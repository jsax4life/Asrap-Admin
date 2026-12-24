import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { PageShell, PageHeader } from '@/components/community/CommunityUI';
import ModerationTab from './ModerationTab';
import ReportsTab from './ReportsTab';
import ShowsTab from './ShowsTab';

// Admin › Podcasts et sketchs : écouter avant de publier, traiter les signalements, masquer une émission.

const TABS = { moderation: ModerationTab, signalements: ReportsTab, emissions: ShowsTab };
type TabSlug = keyof typeof TABS;
const SLUGS = Object.keys(TABS) as TabSlug[];

export default function Podcasts() {
  const { t } = useTranslation('podcasts');
  const { tab } = useParams<{ tab?: string }>();
  const active: TabSlug = SLUGS.includes(tab as TabSlug) ? (tab as TabSlug) : 'moderation';
  const Active = TABS[active];

  return (
    <PageShell>
      <PageHeader eyebrow={t('eyebrow')} title={t(`titles.${active}`)} aside={t(`asides.${active}`)} />
      <div role="tablist" aria-label={t('tabsLabel')} className="flex gap-2 flex-wrap">
        {SLUGS.map((slug) => (
          <Link
            key={slug}
            to={`/podcasts/${slug}`}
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
      <Active />
    </PageShell>
  );
}

import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { PageShell, PageHeader } from '@/components/community/CommunityUI';
import ModerationTab from './ModerationTab';
import PilotageTab from './PilotageTab';

// Admin › Replay Radio : émissions des radios partenaires (convention troc).
// Modération : admins et modérateurs. Pilotage (radios, comptes, fin de partenariat) : super admin et admin.

type TabSlug = 'moderation' | 'pilotage';

export default function Replay() {
  const { t } = useTranslation('replay');
  const { user } = useAuth();
  const { tab } = useParams<{ tab?: string }>();
  const canManage = user?.role === 'super_admin' || user?.role === 'admin';
  const tabs: TabSlug[] = canManage ? ['moderation', 'pilotage'] : ['moderation'];
  const active: TabSlug = tabs.includes(tab as TabSlug) ? (tab as TabSlug) : 'moderation';

  return (
    <PageShell>
      <PageHeader eyebrow={t('eyebrow')} title={t(`titles.${active}`)} aside={t(`asides.${active}`)} />

      {tabs.length > 1 && (
        <div role="tablist" aria-label={t('tabsLabel')} className="flex gap-2 flex-wrap">
          {tabs.map((slug) => (
            <Link
              key={slug}
              to={`/replay/${slug}`}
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
      )}

      {active === 'moderation' && <ModerationTab />}
      {active === 'pilotage' && <PilotageTab />}
    </PageShell>
  );
}

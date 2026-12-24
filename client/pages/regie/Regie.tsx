import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { Card, PageHeader, PageShell, PillButton } from '@/components/community/CommunityUI';
import { CommunityApiUnavailableError } from '@/services/communityService';
import { regieService, RegieOverview } from '@/services/regieService';
import { Banner } from '../prepaid/shared';
import CampaignsTab from './CampaignsTab';
import CalendarTab from './CalendarTab';
import SupportsTab from './SupportsTab';
import RatesTab from './RatesTab';

// Admin › Régie : louer les panneaux, les News board et les espaces de l'application, sans double réservation.

const TABS = ['demandes', 'calendrier', 'supports', 'tarifs'] as const;
type TabSlug = (typeof TABS)[number];

export default function Regie() {
  const { t } = useTranslation('regie');
  const { tab } = useParams<{ tab?: string }>();
  const active: TabSlug = TABS.includes(tab as TabSlug) ? (tab as TabSlug) : 'demandes';
  const [data, setData] = useState<RegieOverview | null>(null);
  const [error, setError] = useState<'loadFailed' | 'notReady' | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await regieService.overview());
    } catch (e) {
      setError(e instanceof CommunityApiUnavailableError ? 'notReady' : 'loadFailed');
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  return (
    <PageShell>
      <PageHeader eyebrow={t('eyebrow')} title={t(`titles.${active}`)} />
      <nav aria-label={t('tabsLabel')} className="flex gap-2 flex-wrap">
        {TABS.map((slug) => (
          <Link
            key={slug}
            to={`/regie/${slug}`}
            aria-current={slug === active ? 'page' : undefined}
            className={cn(
              'h-[42px] px-[18px] rounded-full inline-flex items-center text-sm font-bold text-white',
              slug === active ? 'border-2 border-[#FF0000] bg-[rgba(255,0,0,0.16)]' : 'border border-white/[0.18] hover:bg-white/[0.05]'
            )}
          >
            {t(`tabs.${slug}`)}
          </Link>
        ))}
      </nav>
      {data && !data.enabled && <Banner>{t('closed')}</Banner>}
      {!data ? (
        <Card className="p-8 flex flex-col items-start gap-3">
          <p role="status" className="m-0">{t(error ?? 'loading')}</p>
          {error && <PillButton variant="outline" size="sm" onClick={load}>{t('retry')}</PillButton>}
        </Card>
      ) : (
        <>
          {active === 'demandes' && <CampaignsTab data={data} onChange={load} />}
          {active === 'calendrier' && <CalendarTab />}
          {active === 'supports' && <SupportsTab />}
          {active === 'tarifs' && <RatesTab data={data} />}
        </>
      )}
    </PageShell>
  );
}

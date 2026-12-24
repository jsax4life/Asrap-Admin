import { useTranslation } from 'react-i18next';
import { Card, CardTitle } from '@/components/community/CommunityUI';
import { RegieOverview, SUPPORT_TYPES } from '@/services/regieService';
import { useContents, useFormat } from './shared';

const cell = 'py-2.5 pr-4 text-left';
const num = 'py-2.5 pl-4 text-right tabular-nums whitespace-nowrap';

export default function RatesTab({ data }: { data: RegieOverview }) {
  const { t } = useTranslation('regie');
  const f = useFormat();
  const contents = useContents();
  return (
    <>
      <p className="m-0 text-sm text-[#C4C4C4]">{t('rates.intro')}</p>
      {(['advertiser', 'artist'] as const).map((audience) => (
        <section key={audience} className="flex flex-col gap-3">
          <h2 className="m-0 text-base font-bold text-white">{t(`rates.packs.${audience}`)}</h2>
          <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))]">
            {data.packs.filter((p) => p.audience === audience).map((p) => (
              <Card key={p.id} className="p-5 flex flex-col gap-2">
                <CardTitle>{t(`packs.${p.id}`)}</CardTitle>
                <b className="text-2xl text-white tabular-nums">{f.fcfa(p.price)}</b>
                {p.renewal && <span className="text-[13px] text-[#C4C4C4]">{t('rates.renewal', { price: f.fcfa(p.renewal) })}</span>}
                <ul className="m-0 pl-4 list-disc text-sm flex flex-col gap-1">{contents(p).map((line) => <li key={line}>{line}</li>)}</ul>
              </Card>
            ))}
          </div>
        </section>
      ))}
      <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(min(380px,100%),1fr))] items-start">
        <Card className="p-5 overflow-x-auto">
          <CardTitle>{t('rates.supports')}</CardTitle>
          <table className="w-full mt-3 text-sm">
            <thead className="text-[#C4C4C4]"><tr><th className={`${cell} font-normal`}>{t('rates.perMonth')}</th><th className={`${num} font-normal`}>{t('audience.artist')}</th><th className={`${num} font-normal`}>{t('audience.advertiser')}</th></tr></thead>
            <tbody>
              {SUPPORT_TYPES.map((type) => (
                <tr key={type} className="border-t border-white/[0.08]">
                  <td className={cell}>{t(`types.${type}`)}</td>
                  <td className={num}>{f.fcfa(data.rates[type].artist)}</td>
                  <td className={num}>{f.fcfa(data.rates[type].advertiser)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card className="p-5 overflow-x-auto">
          <CardTitle>{t('rates.app')}</CardTitle>
          <table className="w-full mt-3 text-sm">
            <thead className="text-[#C4C4C4]"><tr><th /><th className={`${num} font-normal`}>{t('rates.week')}</th><th className={`${num} font-normal`}>{t('rates.month')}</th><th className={`${num} font-normal`}>{t('rates.quarter')}</th></tr></thead>
            <tbody>
              {(['carousel', 'banner'] as const).map((place) => (
                <tr key={place} className="border-t border-white/[0.08]">
                  <td className={cell}>{t(`placements.${place}`)}</td>
                  {data.appRates[place].map((price) => <td key={price} className={num}>{f.fcfa(price)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </>
  );
}

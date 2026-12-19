import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardTitle, PillButton } from '@/components/community/CommunityUI';
import { resellerService, CardSaleArtist, CardSales, CardSaleSong } from '@/services/resellerService';
import { inputClass, useLoadError, useRun } from './shared';

export default function CardMusicTab() {
  const { t } = useTranslation('resellers');
  const { run, busy } = useRun();
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [sales, setSales] = useState<CardSales | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const onError = useLoadError(() => setUnavailable(true));

  const refresh = () => resellerService.cardSales(search).then(setSales).catch(onError);
  useEffect(() => {
    refresh();
  }, [search]);

  const toggle = async (target: { artistId: string } | { songIds: string[] }, allowed: boolean) => {
    const ok = await run(() => resellerService.setCardSale(target, allowed), t(allowed ? 'music.restored' : 'music.withdrawn'));
    if (ok) refresh();
  };

  const row = (key: string, title: string, subtitle: string, allowed: boolean, onToggle: () => void) => (
    <div key={key} className="flex flex-wrap gap-3 items-center justify-between py-2.5 border-b border-white/[0.07] text-sm">
      <span className="min-w-0 break-words">
        <b className="text-white">{title}</b> <span className="text-[#C4C4C4]">· {subtitle}</span>
      </span>
      <PillButton size="sm" variant="outline" disabled={busy} onClick={onToggle}>{t(allowed ? 'music.withdraw' : 'music.restore')}</PillButton>
    </div>
  );
  const rows = ({ artists, songs }: { artists: CardSaleArtist[]; songs: CardSaleSong[] }) => [
    ...artists.map((a) => row(a.id, a.name, t('music.artist'), a.allowed, () => toggle({ artistId: a.id }, !a.allowed))),
    ...songs.map((s) => row(s.id, s.title, s.artist, s.allowed, () => toggle({ songIds: [s.id] }, !s.allowed))),
  ];
  const found = sales ? rows(sales.found) : [];
  const withdrawn = sales ? rows(sales.withdrawn) : [];
  const waiting = unavailable ? t('notConnected') : t('loading');

  return (
    <div className="flex flex-wrap gap-[18px] items-start">
      <Card label={t('music.searchTitle')} className="flex-[1_1_420px] min-w-0 p-5 flex flex-col gap-3">
        <CardTitle>{t('music.searchTitle')}</CardTitle>
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setSearch(text.trim());
          }}
        >
          <input value={text} onChange={(e) => setText(e.target.value)} aria-label={t('music.placeholder')} placeholder={t('music.placeholder')} className={`${inputClass} flex-1 min-w-[200px]`} />
          <PillButton type="submit" disabled={!text.trim()}>{t('music.search')}</PillButton>
        </form>
        {search && <div>{found.length ? found : <span className="text-sm text-[#C4C4C4]">{sales ? t('music.noResult') : waiting}</span>}</div>}
        <span className="text-[13px] text-[#C4C4C4]">{t('music.note')}</span>
      </Card>

      <Card label={t('music.withdrawnTitle')} className="flex-[1_1_420px] min-w-0 p-5 flex flex-col gap-3">
        <CardTitle>{t('music.withdrawnTitle')}</CardTitle>
        <div>{withdrawn.length ? withdrawn : <span className="text-sm text-[#C4C4C4]">{sales ? t('music.nothingWithdrawn') : waiting}</span>}</div>
      </Card>
    </div>
  );
}

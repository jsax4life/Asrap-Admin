import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AdminLyrics, lyricsLanguage, lyricsService } from '@/services/lyricsService';
import { LyricsReview } from './LyricsReview';

/** Toutes les paroles d'une chanson, dans l'écran d'approbation. */
export function SongLyricsPanel({
  songId,
  editRequest,
  onLoaded,
}: {
  songId: string;
  editRequest?: number;
  onLoaded?: (count: number) => void;
}) {
  const { t, i18n } = useTranslation('lyrics');
  const [lyrics, setLyrics] = useState<AdminLyrics[] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const found = (await lyricsService.list({ status: 'all', songId }, t('loadFailed'))).lyrics;
      setLyrics(found);
      onLoaded?.(found.length);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [songId, t, onLoaded]);

  useEffect(() => {
    load();
  }, [load]);

  if (error || !lyrics?.length) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-asra-gray-6">
        <p>{error || t(lyrics ? 'none' : 'loading')}</p>
        {error && <button onClick={load} className="mt-3 text-white underline">{t('retry')}</button>}
      </div>
    );
  }
  return (
    <div className="space-y-8">
      {lyrics.map((item, i) => (
        <section key={item.id} className="space-y-3">
          <h4 className="text-white font-semibold">
            {lyricsLanguage(item.language, i18n.language)}{' '}
            <span className="text-asra-gray-6 font-normal">{t(`status.${item.status}`)}</span>
          </h4>
          <LyricsReview lyrics={item} onDecided={load} editRequest={i === 0 ? editRequest : 0} />
        </section>
      ))}
    </div>
  );
}

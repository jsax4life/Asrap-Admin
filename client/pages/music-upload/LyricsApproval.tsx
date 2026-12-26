import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown } from 'lucide-react';
import { LyricsReview } from '@/components/music-upload/LyricsReview';
import { AdminLyrics, lyricsLanguage, lyricsService, LyricsStatus, LYRICS_STATUSES } from '@/services/lyricsService';

/** Paroles envoyées par les artistes : à lire, approuver ou refuser. */
export default function LyricsApproval() {
  const { t, i18n } = useTranslation('lyrics');
  const [status, setStatus] = useState<LyricsStatus>('pending');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<AdminLyrics[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState('');
  const locale = i18n.language === 'en' ? 'en-GB' : 'fr-FR';

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await lyricsService.list({ status, page }, t('loadFailed'));
      setItems(result.lyrics);
      setTotalPages(result.totalPages);
      setTotalItems(result.totalItems);
      // La dernière demande de la page vient d'être traitée.
      if (page > result.totalPages) setPage(result.totalPages);
    } catch (e) {
      setItems([]);
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [status, page, t]);

  useEffect(() => {
    load();
  }, [load]);

  const pageButton =
    'bg-asra-red hover:bg-red-600 disabled:opacity-40 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg text-sm font-medium';

  return (
    <div className="p-6 text-white max-w-5xl">
      <h1 className="text-2xl font-bold">{t('title')}</h1>
      <p className="text-asra-gray-6 mt-1 mb-6">{t('intro')}</p>

      <div className="flex flex-wrap gap-8 mb-6">
        {LYRICS_STATUSES.map((tab) => (
          <button
            key={tab}
            onClick={() => {
              setStatus(tab);
              setPage(1);
              setOpenId('');
            }}
            className={`pb-2 text-lg font-medium transition-colors ${
              status === tab ? 'text-white border-b-2 border-asra-red' : 'text-asra-gray-6 hover:text-white'
            }`}
          >
            {t(`status.${tab}`)}
            {status === tab && !loading && !error && ` (${totalItems})`}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="bg-asra-gray-1 rounded-lg p-12 text-center text-asra-gray-6">
          {loading ? t('loading') : error || t('empty')}
          {!loading && error && (
            <button onClick={load} className="block mx-auto mt-4 text-white underline">
              {t('retry')}
            </button>
          )}
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.id} className="bg-asra-gray-1 rounded-lg border border-asra-gray-2">
              <button
                onClick={() => setOpenId(openId === item.id ? '' : item.id)}
                aria-expanded={openId === item.id}
                className="w-full flex items-center gap-4 p-4 text-left"
              >
                {item.song?.coverPhotoUrl && (
                  <img src={item.song.coverPhotoUrl} alt="" className="w-14 h-14 rounded object-cover flex-shrink-0" />
                )}
                <span className="flex-1 min-w-0 sm:flex sm:items-center sm:gap-4">
                  <span className="block flex-1 min-w-0">
                    <span className="block font-semibold truncate">{item.song?.title ?? t('deletedSong')}</span>
                    <span className="block text-sm text-asra-gray-6 truncate">{item.song?.artistName}</span>
                  </span>
                  <span className="block text-sm sm:text-right flex-shrink-0">
                    <span className="block">{lyricsLanguage(item.language, i18n.language)}</span>
                    <span className="block text-asra-gray-6">
                      {t(item.isSynced ? 'synced' : 'notSynced')} · {new Date(item.updatedAt).toLocaleDateString(locale)}
                    </span>
                  </span>
                </span>
                <ChevronDown className={`w-5 h-5 flex-shrink-0 transition-transform ${openId === item.id ? 'rotate-180' : ''}`} />
              </button>
              {openId === item.id && (
                <div className="px-4 pb-4">
                  <LyricsReview lyrics={item} withPlayer onDecided={load} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-6">
          <div className="flex gap-2">
            <button onClick={() => setPage(page - 1)} disabled={page <= 1} className={pageButton}>
              {t('previous')}
            </button>
            <button onClick={() => setPage(page + 1)} disabled={page >= totalPages} className={pageButton}>
              {t('next')}
            </button>
          </div>
          <span className="text-asra-gray-6 text-sm">{t('page', { page, total: totalPages })}</span>
        </div>
      )}
    </div>
  );
}

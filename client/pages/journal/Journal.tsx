import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, GridTable, PageHeader, PageShell, PillButton, StatusBadge } from '@/components/community/CommunityUI';
import { isNotReady } from '@/services/promotionService';
import { deviceKind, JOURNAL_KINDS, JournalEntry, JournalKind, JournalPage, journalTime, loadJournal } from '@/services/journalService';

/** Qui a créé quoi, à quelle heure, et d'où. Lecture seule. */
const Journal = () => {
  const { t, i18n } = useTranslation('journal');
  const [kind, setKind] = useState<JournalKind>('artists');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<JournalPage | null>(null);
  const [error, setError] = useState<'loadFailed' | 'notReady' | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true; // Une réponse en retard ne remplace pas la rubrique choisie ensuite.
    setData(null);
    setError(null);
    loadJournal(kind, page)
      .then((result) => current && setData(result))
      .catch((e) => current && setError(isNotReady(e) ? 'notReady' : 'loadFailed'));
    return () => {
      current = false;
    };
  }, [kind, page, attempt]);

  const choose = useCallback((next: JournalKind) => {
    setKind(next);
    setPage(1);
  }, []);

  const author = ({ author: { type, name }, method }: JournalEntry) =>
    type === 'self' && method
      ? t('author.selfWith', { method: method[0].toUpperCase() + method.slice(1) })
      : t(`author.${type}`, { name: name ?? t('unknownName'), interpolation: { escapeValue: false } });

  return (
    <PageShell>
      <PageHeader eyebrow={t('eyebrow')} title={t('title')} aside={t('hint')} />
      <div className="flex flex-wrap gap-2">
        {JOURNAL_KINDS.map((k) => (
          <PillButton key={k} size="sm" variant={k === kind ? 'primary' : 'outline'} aria-pressed={k === kind} onClick={() => choose(k)}>
            {t(`kinds.${k}`)}
          </PillButton>
        ))}
      </div>
      <Card className="p-5 flex flex-col gap-4" label={t(`kinds.${kind}`)}>
        {!data ? (
          <div className="py-8 text-center text-[#C4C4C4]">
            <p role={error ? 'alert' : undefined}>{t(error ?? 'loading')}</p>
            {error && <PillButton size="sm" variant="outline" className="mt-4" onClick={() => setAttempt((n) => n + 1)}>{t('retry')}</PillButton>}
          </div>
        ) : (
          <>
            <GridTable
              columns={[t('columns.at'), t('columns.what'), t('columns.who'), t('columns.from')]}
              minWidth={760}
              empty={t('empty')}
              isEmpty={data.items.length === 0}
            >
              {data.items.map((entry) => (
                <div key={entry.id} className="contents">
                  <time dateTime={entry.at} className="text-white tabular-nums">{journalTime(entry.at, i18n.language)}</time>
                  <span className="min-w-0 break-words">
                    <b className="text-white">{entry.name ?? t('unknownName')}</b>
                    {entry.deactivated && <> <StatusBadge tone="neutral">{t('deactivated')}</StatusBadge></>}
                    {entry.email && <span className="block text-[#C4C4C4]">{entry.email}</span>}
                  </span>
                  <span className="min-w-0 break-words">{author(entry)}</span>
                  <span className="min-w-0 break-words" title={entry.device ?? undefined}>
                    {entry.device && t(`device.${deviceKind(entry.device)}`)}
                    {entry.ip && <span className="block text-[#C4C4C4] tabular-nums">{entry.ip}</span>}
                    {!entry.device && !entry.ip && <span className="text-[#C4C4C4]">{t('noOrigin')}</span>}
                  </span>
                </div>
              ))}
            </GridTable>
            {data.pages > 1 && (
              <div className="flex items-center justify-between gap-3">
                <PillButton size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('previous')}</PillButton>
                <span className="text-[13px] text-[#C4C4C4]">{t('page', { page: data.page, pages: data.pages })}</span>
                <PillButton size="sm" variant="outline" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>{t('next')}</PillButton>
              </div>
            )}
          </>
        )}
        <p className="m-0 text-xs text-[#C4C4C4]">{t('originHint')}</p>
      </Card>
    </PageShell>
  );
};

export default Journal;

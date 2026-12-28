import { useTranslation } from 'react-i18next';
import { FileClue } from '@/services/musicUploadService';

/** Indices trouvés dans le fichier son, pour savoir quoi demander à l'artiste avant de décider. */
export function FileClues({ clues }: { clues?: FileClue[] }) {
  const { t } = useTranslation('musicUpload');
  if (!clues?.length) return null;

  return (
    <section className="rounded-lg border border-asra-gray-5 bg-asra-gray-1 p-4 space-y-3">
      <h4 className="text-white text-lg font-semibold">{t('detail.clues.title')}</h4>
      <p className="text-asra-gray-6 text-sm">{t('detail.clues.help')}</p>
      <ul className="space-y-3 text-sm">
        {clues.map((clue) => (
          <li key={clue.code}>
            <p className="text-white font-semibold">{t(`detail.clues.${clue.code}`)}</p>
            {clue.code === 'link' ? (
              <a href={clue.detail} target="_blank" rel="noopener noreferrer" className="text-asra-gray-6 underline break-all">
                {clue.detail}
              </a>
            ) : (
              <p className="text-asra-gray-6 break-words">{clue.detail}</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

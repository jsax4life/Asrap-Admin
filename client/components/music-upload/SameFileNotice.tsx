import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { SameFileSong } from '@/services/musicUploadService';

interface Props {
  songs?: SameFileSong[];
  onReject: () => void;
  disabled?: boolean;
}

/** Prévient l'équipe que le même fichier son existe déjà, et permet de refuser le doublon en un clic. */
export function SameFileNotice({ songs, onReject, disabled }: Props) {
  const { t, i18n } = useTranslation('musicUpload');
  if (!songs?.length) return null;

  return (
    <section role="alert" className="rounded-lg border border-orange-500 bg-orange-500/10 p-4 space-y-3">
      <h4 className="text-orange-400 text-lg font-semibold">{t('detail.sameFile.title')}</h4>
      <p className="text-white text-sm">{t('detail.sameFile.help')}</p>
      <ul className="space-y-2 text-sm">
        {songs.map((song) => (
          <li key={song._id}>
            <Link to={`/music-upload/${song._id}`} className="text-white underline">
              {song.title}
            </Link>
            <span className="text-asra-gray-6">
              {` · ${song.artistName} · ${t(`detail.sameFile.${song.status}`)} · ${new Date(song.dateSent).toLocaleDateString(i18n.language)}`}
            </span>
          </li>
        ))}
      </ul>
      <Button
        onClick={onReject}
        disabled={disabled}
        variant="outline"
        className="w-full border-orange-500 text-orange-400 hover:bg-orange-500/20 hover:text-orange-300"
      >
        {t('detail.sameFile.reject')}
      </Button>
    </section>
  );
}

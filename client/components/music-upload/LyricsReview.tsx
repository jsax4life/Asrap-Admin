import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { AudioPlayer } from '@/components/music-upload/AudioPlayer';
import { AdminLyrics, lineTime, lyricsService } from '@/services/lyricsService';

interface LyricsReviewProps {
  lyrics: AdminLyrics;
  /** Écoute de la chanson pendant la lecture (déjà présente dans l'écran d'approbation). */
  withPlayer?: boolean;
  onDecided: () => void;
}

/** Paroles d'une chanson, avec « Approuver » et « Refuser ». */
export function LyricsReview({ lyrics, withPlayer = false, onDecided }: LyricsReviewProps) {
  const { t } = useTranslation('lyrics');
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!withPlayer) return;
    let active = true;
    lyricsService
      .get(lyrics.id, '')
      .then((detail) => active && setAudioUrl(detail.song?.songUrlPresigned ?? null))
      .catch(() => undefined); // sans le son, les paroles restent lisibles
    return () => {
      active = false;
    };
  }, [lyrics.id, withPlayer]);

  const decide = async (status: 'approved' | 'rejected') => {
    if (status === 'rejected' && !comment.trim()) {
      toast.error(t('reasonRequired'));
      return;
    }
    setSaving(true);
    try {
      await lyricsService.decide(lyrics.id, status, comment, t('saveFailed'));
      toast.success(t(status === 'approved' ? 'approvedToast' : 'rejectedToast'));
      setComment('');
      onDecided();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {audioUrl && lyrics.song && <AudioPlayer audioUrl={audioUrl} duration={lineTime(lyrics.song.duration * 1000)} />}

      <div className="bg-asra-gray-2 rounded-lg p-4 max-h-96 overflow-y-auto text-white leading-relaxed">
        {lyrics.isSynced ? (
          lyrics.lines.map((line) => (
            <p key={line.id} className="flex gap-4">
              <span className="text-asra-gray-6 tabular-nums w-12 flex-shrink-0">{lineTime(line.startTimeMs)}</span>
              <span>{line.text}</span>
            </p>
          ))
        ) : (
          <p className="whitespace-pre-line">{lyrics.plainText}</p>
        )}
      </div>
      {!lyrics.isSynced && <p className="text-sm text-asra-gray-6">{t('notSyncedHelp')}</p>}
      {lyrics.comment && (
        <p className="text-sm text-white">
          {t('previousReason')} {lyrics.comment}
        </p>
      )}

      {lyrics.status !== 'rejected' && (
        <Textarea
          value={comment}
          maxLength={2000}
          aria-label={t('reason')}
          onChange={(e) => setComment(e.target.value)}
          placeholder={t('reason')}
          className="bg-asra-gray-2 border-asra-gray-5 text-white placeholder:text-asra-gray-6"
        />
      )}
      <div className="flex flex-wrap gap-3">
        {lyrics.status !== 'approved' && (
          <Button onClick={() => decide('approved')} disabled={saving} className="bg-asra-red hover:bg-asra-red/90 text-white">
            {t('approve')}
          </Button>
        )}
        {lyrics.status !== 'rejected' && (
          <Button
            onClick={() => decide('rejected')}
            disabled={saving}
            variant="outline"
            className="border-asra-gray-5 bg-transparent text-white hover:bg-asra-gray-2 hover:text-white"
          >
            {t('reject')}
          </Button>
        )}
      </div>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Copy, Loader2, Mail, MessageCircle, Table } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { artistService } from '@/services/artistService';
import { emailsOf, fetchArtistContacts, numbersOf, tableOf, type ArtistContact } from '@/lib/artistContacts';

/** Copie en une fois les e-mails ou les numéros WhatsApp de tous les artistes actifs. */
export function CopyContactsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t } = useTranslation('artists');
  const [contacts, setContacts] = useState<ArtistContact[] | null>(null);
  const [progress, setProgress] = useState({ loaded: 0, total: 0 });
  const [failed, setFailed] = useState(false);
  const [manualText, setManualText] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    setContacts(null);
    setFailed(false);
    setManualText(null);
    setProgress({ loaded: 0, total: 0 });
    fetchArtistContacts(
      (filters) => artistService.listArtists(filters),
      (loaded, total) => { if (!cancelled) setProgress({ loaded, total }); },
      () => cancelled,
    )
      .then((list) => { if (!cancelled) setContacts(list); })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [open]);

  const emails = useMemo(() => emailsOf(contacts ?? []), [contacts]);
  const numbers = useMemo(() => numbersOf(contacts ?? []), [contacts]);

  const copy = async (text: string, message: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setManualText(null);
      toast.success(message);
    } catch {
      // Copie refusée par le navigateur : on affiche le texte à copier à la main.
      setManualText(text);
    }
  };

  const buttonClass =
    'flex w-full items-center justify-between gap-3 rounded-lg bg-asra-red px-4 py-3 text-left font-medium text-white transition-colors hover:bg-red-600 disabled:cursor-not-allowed disabled:bg-asra-gray-2 disabled:text-asra-gray-6';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-asra-gray-8 bg-asra-gray-9 text-white">
        <DialogHeader>
          <DialogTitle>{t('management.contacts.title')}</DialogTitle>
          <DialogDescription className="text-asra-gray-7">{t('management.contacts.description')}</DialogDescription>
        </DialogHeader>

        {failed ? (
          <p role="alert" className="text-sm text-red-400">{t('management.contacts.failed')}</p>
        ) : !contacts ? (
          <p role="status" className="flex items-center gap-2 py-4 text-sm text-asra-gray-7">
            <Loader2 className="h-4 w-4 animate-spin" />
            {progress.total ? t('management.contacts.progress', progress) : t('management.filters.loading')}
          </p>
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              disabled={!emails.length}
              onClick={() => copy(emails.join(', '), t('management.contacts.emailsCopied', { total: emails.length }))}
              className={buttonClass}
            >
              <span className="flex items-center gap-2"><Mail className="h-4 w-4" />{t('management.contacts.copyEmails', { total: emails.length })}</span>
              <Copy className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={!numbers.length}
              onClick={() => copy(numbers.join('\n'), t('management.contacts.numbersCopied', { total: numbers.length }))}
              className={buttonClass}
            >
              <span className="flex items-center gap-2"><MessageCircle className="h-4 w-4" />{t('management.contacts.copyNumbers', { total: numbers.length })}</span>
              <Copy className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={!contacts.length}
              onClick={() => copy(
                tableOf(contacts, [
                  t('management.table.artistName'), t('management.contacts.fullName'), t('management.contacts.email'), t('management.table.whatsapp'),
                ]),
                t('management.contacts.listCopied', { total: contacts.length }),
              )}
              className={buttonClass}
            >
              <span className="flex items-center gap-2"><Table className="h-4 w-4" />{t('management.contacts.copyList', { total: contacts.length })}</span>
              <Copy className="h-4 w-4" />
            </button>
            <p className="text-xs text-asra-gray-7">{t('management.contacts.listHint')}</p>
            {manualText !== null && (
              <label className="block space-y-1 text-sm text-asra-gray-7">
                {t('management.contacts.manual')}
                <textarea readOnly value={manualText} onFocus={(event) => event.target.select()} rows={4} className="w-full rounded-lg bg-asra-gray-2 p-2 text-white" />
              </label>
            )}
            {!numbers.length && <p className="text-sm text-asra-gray-7">{t('management.contacts.noNumbers')}</p>}
            <p className="text-xs text-asra-gray-7">{t('management.contacts.privacy')}</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

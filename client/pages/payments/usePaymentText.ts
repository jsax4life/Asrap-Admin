import { useTranslation } from 'react-i18next';
import { AccountingEntry } from '@/services/accountingService';

/** Montants, dates (heure du Tchad) et libellés des paiements. */
export function usePaymentText() {
  const { t, i18n } = useTranslation('payments');
  const locale = i18n.language === 'en' ? 'en-US' : 'fr-FR';
  return {
    money: (n: number) => `${new Intl.NumberFormat(locale).format(n)} FCFA`,
    when: (iso: string) => new Date(iso).toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short', timeZone: 'Africa/Ndjamena' }),
    plan: (slug: string) => t(`plans.${slug}`, { defaultValue: slug }),
    source: (e: AccountingEntry) =>
      [e.artist, e.operator, e.phoneLast4 && `•••• ${e.phoneLast4}`].filter(Boolean).join(' · ') || '—',
  };
}

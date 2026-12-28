import { useTranslation } from 'react-i18next';
import { REJECTION_REASONS, RejectionReason } from '@/services/musicUploadService';

interface Props {
  value: RejectionReason[];
  onChange: (reasons: RejectionReason[]) => void;
  disabled?: boolean;
}

/** Raisons d'un refus : l'artiste les reçoit par e-mail, avec ce qu'il doit corriger. */
export function RejectionReasons({ value, onChange, disabled }: Props) {
  const { t } = useTranslation('musicUpload');
  const toggle = (reason: RejectionReason) =>
    onChange(value.includes(reason) ? value.filter((r) => r !== reason) : [...value, reason]);

  return (
    <fieldset className="space-y-3" disabled={disabled}>
      <legend className="text-white text-lg font-semibold">{t('detail.reasons.title')}</legend>
      <p className="text-asra-gray-6 text-sm">{t('detail.reasons.help')}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {REJECTION_REASONS.map((reason) => (
          <label
            key={reason}
            className={`flex items-center gap-3 rounded-lg border p-3 text-sm text-white cursor-pointer transition-colors ${
              value.includes(reason) ? 'border-asra-red bg-asra-red/20' : 'border-asra-gray-5 hover:bg-asra-gray-2'
            }`}
          >
            <input
              type="checkbox"
              checked={value.includes(reason)}
              onChange={() => toggle(reason)}
              className="accent-red-600 w-4 h-4 flex-shrink-0"
            />
            {t(`detail.reasons.${reason}`)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

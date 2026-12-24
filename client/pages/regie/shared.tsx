import { useTranslation } from 'react-i18next';
import { SUPPORT_TYPES, Needs, RegiePack } from '@/services/regieService';
import { useRun as useBaseRun } from '../shop/shared';

export { useFormat, Field, Pill, inputClass, loadError } from '../prepaid/shared';
export const useRun = useBaseRun;
export const useLocale = () => (useTranslation().i18n.language === 'en' ? 'en-GB' : 'fr-FR');

/** Contenu d'un pack ou d'une campagne, en phrases. */
export function useContents() {
  const { t } = useTranslation('regie');
  return ({ digital, needs }: { digital: RegiePack['digital']; needs: Needs }) => [
    ...(digital.weeks ? [t('contents.weeks', { count: digital.weeks })] : []),
    ...(digital.posts ? [t('contents.posts', { count: digital.posts })] : []),
    ...(digital.videos ? [t('contents.videos', { count: digital.videos })] : []),
    ...SUPPORT_TYPES.filter((type) => needs[type] > 0).map((type) => t(`contents.${type}`, { count: needs[type] })),
  ];
}

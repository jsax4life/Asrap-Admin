import { FormEvent, ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { checkForm, FormError, parseDate, Promotion, PromotionForm, PROMOTION_PLACEMENTS, PROMOTION_TYPES, PromotionPlacement, PromotionType, toDay } from '@/services/promotionService';

const INPUT = 'mt-1 w-full px-3 py-2 bg-asra-gray-2 border border-asra-gray-5 rounded-lg text-white focus:outline-none focus:border-asra-red';

const Field = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => (
  <label className="block text-sm text-asra-gray-7">
    {label}
    {children}
    {hint && <span className="mt-1 block text-xs text-asra-gray-7">{hint}</span>}
  </label>
);

/** Création (sans `promotion`) ou modification. */
export function PromotionFormDialog({ promotion, onClose, onSubmit }: {
  promotion: Promotion | null;
  onClose: () => void;
  onSubmit: (form: PromotionForm) => Promise<void>;
}) {
  const { t } = useTranslation('promotion');
  const [form, setForm] = useState<PromotionForm>(() => ({
    title: promotion?.title ?? '',
    description: promotion?.description ?? '',
    type: promotion?.type ?? PROMOTION_TYPES[0],
    placement: promotion?.placement ?? 'carousel',
    startDay: promotion ? toDay(parseDate(promotion.startDate)) : toDay(new Date()),
    endDay: promotion ? toDay(parseDate(promotion.endDate)) : '',
    goToLink: promotion?.goToLink ?? 'https://',
    image: null,
  }));
  const [error, setError] = useState<FormError | null>(null);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(promotion?.coverPhotoUrl);

  useEffect(() => {
    if (!form.image) return;
    const url = URL.createObjectURL(form.image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [form.image]);

  const set = (change: Partial<PromotionForm>) => {
    setForm((current) => ({ ...current, ...change }));
    setError(null);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const problem = checkForm(form, Boolean(promotion?.coverPhotoUrl));
    setError(problem);
    if (problem) return;
    setSaving(true);
    await onSubmit(form);
    setSaving(false);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto bg-asra-gray-1 border-asra-gray-5 text-white">
        <DialogTitle>{t(promotion ? 'form.editTitle' : 'form.createTitle')}</DialogTitle>
        <DialogDescription className="text-asra-gray-7">{t('intro')}</DialogDescription>
        <form onSubmit={submit} noValidate className="space-y-4">
          <Field label={t('form.title')}>
            <input type="text" className={INPUT} value={form.title} maxLength={100} onChange={(e) => set({ title: e.target.value })} />
          </Field>
          <Field label={t('form.description')}>
            <textarea className={INPUT} rows={3} value={form.description} maxLength={500} onChange={(e) => set({ description: e.target.value })} />
          </Field>
          <Field label={t('form.type')}>
            <select className={INPUT} value={form.type} onChange={(e) => set({ type: e.target.value as PromotionType })}>
              {PROMOTION_TYPES.map((type) => <option key={type} value={type}>{t(`types.${type}`)}</option>)}
            </select>
          </Field>
          <Field label={t('form.placement')}>
            <select className={INPUT} value={form.placement} onChange={(e) => set({ placement: e.target.value as PromotionPlacement })}>
              {PROMOTION_PLACEMENTS.map((placement) => <option key={placement} value={placement}>{t(`placements.${placement}`)}</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label={t('form.startDate')}>
              <input type="date" className={`${INPUT} [color-scheme:dark]`} value={form.startDay} onChange={(e) => set({ startDay: e.target.value })} />
            </Field>
            <Field label={t('form.endDate')}>
              <input type="date" className={`${INPUT} [color-scheme:dark]`} value={form.endDay} min={form.startDay} onChange={(e) => set({ endDay: e.target.value })} />
            </Field>
          </div>
          <Field label={t('form.link')} hint={t('form.linkHint')}>
            <input type="url" className={INPUT} value={form.goToLink} onChange={(e) => set({ goToLink: e.target.value })} />
          </Field>
          <Field label={t('form.image')} hint={t(form.placement === 'banner' ? 'form.imageHintBanner' : 'form.imageHint')}>
            <input type="file" accept="image/*" className={INPUT} onChange={(e) => set({ image: e.target.files?.[0] ?? null })} />
          </Field>
          {preview && form.placement === 'banner' && (
            // Même cadrage que le bandeau de l'application.
            <div className="flex h-14 items-center overflow-hidden bg-black">
              <div className="min-w-0 flex-1 px-3">
                <p className="text-[11px] leading-tight text-asra-gray-7">{t('form.adLabel')}</p>
                <p className="truncate text-[15px] font-bold">{form.title}</p>
              </div>
              <img src={preview} alt="" className="h-full w-[132px] object-cover" />
            </div>
          )}
          {preview && form.placement !== 'banner' && (
            // Même cadrage que la bannière de l'application.
            <div className="relative h-[105px] overflow-hidden rounded">
              <img src={preview} alt="" className="h-full w-full object-cover" />
              <div className="absolute inset-0 flex items-center bg-black/30 px-3">
                <span className="line-clamp-2 text-xl font-bold">{form.title}</span>
              </div>
            </div>
          )}
          {error && <p role="alert" className="text-sm text-red-400">{t(`errors.${error}`)}</p>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose} disabled={saving} className="px-4 py-2 rounded-lg bg-asra-gray-2 hover:bg-asra-gray-5 disabled:opacity-50">
              {t('form.cancel')}
            </button>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-asra-red hover:bg-asra-red/90 disabled:opacity-50">
              {t(saving ? 'form.saving' : promotion ? 'form.save' : 'form.publish')}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

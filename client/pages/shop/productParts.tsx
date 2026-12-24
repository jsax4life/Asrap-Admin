import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BadgeTone, PillButton } from '@/components/community/CommunityUI';
import { shopService, ProductStatus, ShopProduct } from '@/services/shopService';
import { inputClass, loadError, useRun } from './shared';

export const STATUS_TONE: Record<ProductStatus, BadgeTone> = {
  draft: 'neutral', in_review: 'orange', awaiting_stock: 'orange', live: 'neutral', sold_out: 'red', rejected: 'red', archived: 'neutral',
};
const MAX_PHOTOS = 4;
const MAX_BYTES = 5 * 1024 * 1024;

/** Product photos. AsraPa's own products can be changed here; an artist's photos are only looked at. */
export function ProductPhotos({ product, editable = false, onChange }: { product: ShopProduct; editable?: boolean; onChange?: () => void }) {
  const { t } = useTranslation('shop');
  const { run, busy } = useRun();
  const input = useRef<HTMLInputElement>(null);

  const send = async (file?: File) => {
    if (input.current) input.current.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > MAX_BYTES) return loadError(null, t('products.photoInvalid'));
    if (await run(() => shopService.addPhoto(product._id, file), t('products.photoAdded'))) onChange?.();
  };

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex gap-2.5 flex-wrap">
        {product.photos.map((photo, i) => (
          <div key={photo.name} className="relative">
            <a href={photo.url} target="_blank" rel="noreferrer">
              <img src={photo.url} alt={t('products.photoAlt', { n: i + 1, name: product.name })} className="w-24 h-24 rounded-xl object-cover bg-black" />
            </a>
            {editable && (
              <button
                type="button"
                disabled={busy}
                aria-label={t('products.photoRemove')}
                onClick={async () => { if (await run(() => shopService.removePhoto(product._id, photo.name), t('products.photoRemoved'))) onChange?.(); }}
                className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#FF0000] text-white text-xs font-bold"
              >
                ×
              </button>
            )}
          </div>
        ))}
        {product.photos.length === 0 && <span className="text-[13px] text-[#C4C4C4]">{t('products.noPhoto')}</span>}
      </div>
      {editable && product.photos.length < MAX_PHOTOS && (
        <>
          <input ref={input} type="file" aria-label={t('products.photoAdd')} accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => send(e.target.files?.[0])} />
          <PillButton size="sm" variant="outline" className="self-start" disabled={busy} onClick={() => input.current?.click()}>{t('products.photoAdd')}</PillButton>
        </>
      )}
    </div>
  );
}

/** Counted stock is ADDED to what is already on sale. */
export function StockForm({ product, onChange }: { product: ShopProduct; onChange: () => void }) {
  const { t } = useTranslation('shop');
  const { run, busy } = useRun();
  const [counts, setCounts] = useState<Record<string, string>>({});
  const clean = Object.fromEntries(product.variants.map((v) => [v._id, Number(counts[v._id]) || 0]));
  const total = Object.values(clean).reduce((s, n) => s + n, 0);

  const receive = async () => {
    if (await run(() => shopService.receiveStock(product._id, clean), t('artists.received'))) {
      setCounts({});
      onChange();
    }
  };

  return (
    <div className="flex flex-col gap-2.5">
      {product.variants.map((v) => (
        <label key={v._id} className="flex items-center justify-between gap-3 text-sm">
          <span>
            {v.label}{' '}
            <span className="text-[#C4C4C4]">
              ({product.status === 'awaiting_stock' && product.kind === 'artist' ? `${t('artists.declared')} ${v.declared}` : t('products.inStock', { n: v.available })})
            </span>
          </span>
          <input
            className={`${inputClass} w-24 text-center`}
            inputMode="numeric"
            placeholder="+ 0"
            aria-label={t('products.received', { label: v.label })}
            value={counts[v._id] ?? ''}
            onChange={(e) => setCounts({ ...counts, [v._id]: e.target.value.replace(/\D/g, '') })}
          />
        </label>
      ))}
      <PillButton size="sm" className="self-start" disabled={busy || total === 0} onClick={receive}>{t('artists.receive')}</PillButton>
    </div>
  );
}

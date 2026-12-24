import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardTitle, PillButton, StatusBadge } from '@/components/community/CommunityUI';
import { shopService, ShopProduct, ProductInput } from '@/services/shopService';
import { EmptyState, Field, inputClass, textareaClass, loadError, useFormat, useRun } from './shared';
import { ProductPhotos, StockForm, STATUS_TONE } from './productParts';

const CATEGORIES = ['phone', 'accessory', 'tshirt', 'cap', 'sweat', 'poster', 'other'];
const EMPTY = { name: '', category: 'accessory', description: '', price: '', sizes: '' };

/** AsraPa's own products on sale in the app: create, photograph, count the stock, take off sale. */
export default function ServerProducts() {
  const { t } = useTranslation('shop');
  const f = useFormat();
  const { run, busy } = useRun();
  const [products, setProducts] = useState<ShopProduct[] | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<typeof EMPTY | null>(null);
  const selected = products?.find((p) => p._id === selectedId) ?? null;

  const load = () =>
    shopService
      .listProducts({ kind: 'asrapa' })
      .then((r) => {
        setProducts(r.data?.products.filter((p) => p.status !== 'archived') ?? null);
        setUnavailable(r.unavailable);
      })
      .catch((error) => loadError(error, t('errors.loadFailed')));

  useEffect(() => {
    load();
  }, []);

  const save = async () => {
    if (!form) return;
    const priceFcfa = Number(form.price);
    if (form.name.trim().length < 2) return loadError(null, t('products.nameRequired'));
    if (!Number.isInteger(priceFcfa) || priceFcfa < 500) return loadError(null, t('products.priceInvalid'));
    const input: ProductInput = { name: form.name.trim(), category: form.category, description: form.description.trim(), priceFcfa };
    if (selected) {
      if (await run(() => shopService.updateProduct(selected._id, input), t('products.saved'))) {
        setForm(null);
        load();
      }
      return;
    }
    const labels = [...new Set(form.sizes.split(',').map((s) => s.trim()).filter(Boolean))];
    const variants = (labels.length ? labels : [t('products.single')]).map((label) => ({ label, declared: 0 }));
    let created: ShopProduct | null = null;
    if (await run(async () => { created = await shopService.createProduct({ ...input, variants }); }, t('products.created'))) {
      setForm(null);
      await load();
      setSelectedId((created as ShopProduct | null)?._id ?? null);
    }
  };

  const archive = async (p: ShopProduct) => {
    if (!window.confirm(t('products.archiveConfirm', { name: p.name }))) return;
    if (await run(() => shopService.archive(p._id), t('products.archived'))) {
      setSelectedId(null);
      load();
    }
  };

  const edit = (p: ShopProduct) => setForm({ name: p.name, category: p.category, description: p.description ?? '', price: String(p.priceFcfa), sizes: '' });

  if (unavailable) return null;
  return (
    <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(min(380px,100%),1fr))] items-start">
      <Card className="p-5 flex flex-col gap-2">
        <div className="flex justify-between items-center gap-3 flex-wrap mb-1.5">
          <CardTitle>{t('products.title')}</CardTitle>
          <PillButton size="sm" onClick={() => { setSelectedId(null); setForm(EMPTY); }}>{t('products.add')}</PillButton>
        </div>
        {products && products.length > 0 ? (
          products.map((p) => (
            <button
              key={p._id}
              type="button"
              onClick={() => { setSelectedId(p._id); setForm(null); }}
              className={`text-left flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm ${selectedId === p._id ? 'bg-[rgba(255,0,0,0.12)]' : 'bg-white/[0.04] hover:bg-white/[0.07]'}`}
            >
              {p.images[0] ? <img src={p.images[0]} alt="" className="w-11 h-11 rounded-lg object-cover" /> : <span className="w-11 h-11 rounded-lg bg-white/[0.08]" />}
              <span className="flex-1 flex flex-col">
                <b className="text-white">{p.name}</b>
                <span className="text-xs text-[#C4C4C4]">{t('products.inStock', { n: p.variants.reduce((s, v) => s + v.available, 0) })}</span>
              </span>
              <StatusBadge tone={STATUS_TONE[p.status]}>{t(`products.status.${p.status}`)}</StatusBadge>
              <b className="text-white tabular-nums">{f.fcfa(p.priceFcfa)}</b>
            </button>
          ))
        ) : (
          <EmptyState title={t('products.empty')}>{t('products.emptyText')}</EmptyState>
        )}
      </Card>

      {form && (
        <Card className="p-5 flex flex-col gap-3.5">
          <CardTitle>{selected ? t('products.edit') : t('products.add')}</CardTitle>
          <Field label={t('products.name')}>
            <input className={inputClass} maxLength={60} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label={t('products.category')}>
            <select className={inputClass} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{t(`products.categories.${c}`)}</option>)}
            </select>
          </Field>
          <Field label={`${t('products.price')} (FCFA)`}>
            <input className={inputClass} inputMode="numeric" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value.replace(/\D/g, '') })} />
          </Field>
          {!selected && (
            <Field label={t('products.sizes')}>
              <input className={inputClass} placeholder={t('products.sizesHint')} value={form.sizes} onChange={(e) => setForm({ ...form, sizes: e.target.value })} />
            </Field>
          )}
          <Field label={t('products.description')}>
            <textarea className={textareaClass} maxLength={400} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
          <div className="flex gap-2 flex-wrap">
            <PillButton disabled={busy} onClick={save}>{t('products.save')}</PillButton>
            <PillButton variant="outline" disabled={busy} onClick={() => setForm(null)}>{t('products.close')}</PillButton>
          </div>
        </Card>
      )}

      {selected && !form && (
        <Card className="p-5 flex flex-col gap-4">
          <CardTitle>{selected.name}</CardTitle>
          {selected.description && <p className="m-0 text-sm text-[#C4C4C4]">{selected.description}</p>}
          <ProductPhotos product={selected} editable onChange={load} />
          <StockForm product={selected} onChange={load} />
          <div className="flex gap-2 flex-wrap">
            <PillButton size="sm" variant="outline" onClick={() => edit(selected)}>{t('products.edit')}</PillButton>
            <PillButton size="sm" variant="outline" disabled={busy} onClick={() => archive(selected)}>{t('products.archive')}</PillButton>
          </div>
        </Card>
      )}
    </div>
  );
}

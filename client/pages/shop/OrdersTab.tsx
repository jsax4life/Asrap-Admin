import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PillButton, PendingNote } from '@/components/community/CommunityUI';
import { shopService, ShopOrder, OrderStatus } from '@/services/shopService';
import { Banner, loadError, useFormat, useRun } from './shared';
import OrderAction, { OrderActionKind } from './OrderAction';

// « new »: paid already, or to be paid on delivery. Both are ready to prepare.
type Column = 'new' | 'preparing' | 'shipping' | 'delivered' | 'returned';
const COLUMNS: Column[] = ['new', 'preparing', 'shipping', 'delivered', 'returned'];
const NEXT: Partial<Record<Column, OrderStatus>> = { new: 'preparing', preparing: 'shipping', shipping: 'delivered' };

export default function OrdersTab() {
  const { t } = useTranslation('shop');
  const f = useFormat();
  const { run, busy } = useRun();
  const [orders, setOrders] = useState<ShopOrder[] | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  const load = () =>
    shopService
      .listOrders()
      .then((r) => {
        setOrders(r.data?.orders ?? null);
        setUnavailable(r.unavailable);
      })
      .catch((error) => loadError(error, t('errors.loadFailed')));

  useEffect(() => {
    load();
  }, []);

  // Every step where money moves is written down first.
  const [action, setAction] = useState<{ order: ShopOrder; kind: OrderActionKind } | null>(null);
  const move = async (order: ShopOrder, to: OrderStatus) => {
    if (await run(() => shopService.setOrderStatus(order._id, to), t('orders.moved'))) load();
  };
  const next = (order: ShopOrder, col: Column) => {
    const to = NEXT[col];
    if (!to) return;
    if (to === 'delivered' && !order.payment.paidAt) setAction({ order, kind: 'delivered' });
    else move(order, to);
  };

  const all = orders ?? [];
  const toCheck = all.filter((o) => o.payment.method === 'transfer' && o.payment.declaredAt && !o.payment.paidAt && !o.payment.refundedAt);
  const waiting = all.filter((o) => o.status === 'pending_payment' && o.payment.method === 'transfer' && !o.payment.declaredAt).length;

  return (
    <>
      {unavailable && <Banner>{t('notConnectedBanner')}</Banner>}
      {action && (
        <OrderAction
          key={`${action.order._id}:${action.kind}`}
          {...action}
          onClose={() => setAction(null)}
          onDone={() => {
            setAction(null);
            load();
          }}
        />
      )}
      {toCheck.length > 0 && (
        <section aria-label={t('orders.transfers.title')} className="rounded-3xl bg-[rgba(28,24,23,0.9)] border border-[#FFA800]/40 p-4 flex flex-col gap-3">
          <b className="text-sm text-white">{t('orders.transfers.title')} ({f.count(toCheck.length)})</b>
          <span className="text-xs text-[#C4C4C4]">{t('orders.transfers.text')}</span>
          {toCheck.map((o) => (
            <div key={o._id} className="rounded-2xl bg-white/[0.04] p-3 flex gap-3 flex-wrap items-center text-[13px]">
              <div className="flex-1 min-w-[220px] flex flex-col gap-1">
                <b className="text-white font-mono text-xs">{o.reference}</b>
                <b className="text-white tabular-nums">{f.fcfa(o.totalFcfa)}</b>
                <span className="text-[#C4C4C4]">
                  {t('orders.transfers.from', { channel: t(`orders.channels.${o.payment.operator}`), phone: o.payment.senderPhone, name: o.buyerName ?? '' })}
                </span>
                <span className="text-xs text-[#8F8F8F]">{o.payment.transferRef ? t('orders.transfers.reference', { reference: o.payment.transferRef }) : t('orders.transfers.noReference')}</span>
                {o.status === 'cancelled' && <span className="text-xs font-bold text-[#FFA800]">{t('orders.transfers.late')}</span>}
              </div>
              <PillButton size="sm" disabled={busy} onClick={() => setAction({ order: o, kind: o.status === 'cancelled' ? 'refunded' : 'received' })}>
                {t(o.status === 'cancelled' ? 'orders.transfers.giveBack' : 'orders.transfers.received')}
              </PillButton>
              <PillButton size="sm" variant="outline" disabled={busy} onClick={() => setAction({ order: o, kind: 'notFound' })}>{t('orders.transfers.notFound')}</PillButton>
            </div>
          ))}
        </section>
      )}
      {waiting > 0 && <PendingNote>{t('orders.transfers.waiting', { n: waiting })}</PendingNote>}
      <div className="grid gap-3 grid-cols-[repeat(5,minmax(200px,1fr))] overflow-x-auto pb-1.5">
        {COLUMNS.map((col) => {
          const list = all.filter((o) => (col === 'new' ? o.status === 'paid' || o.status === 'placed' : o.status === col));
          return (
            <section key={col} aria-label={t(`orders.columns.${col}`)} className="rounded-3xl bg-[rgba(28,24,23,0.9)] border border-white/[0.08] p-3.5 flex flex-col gap-3 min-h-[240px]">
              <div className="flex justify-between items-center text-[13px] font-bold text-white">
                {t(`orders.columns.${col}`)}
                <span className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-white/[0.08] grid place-items-center text-[11px]">{f.count(orders ? list.length : null)}</span>
              </div>
              {list.length === 0 ? (
                <div className="flex-1 border-[1.5px] border-dashed border-white/[0.08] rounded-2xl grid place-items-center text-xs text-[#8F8F8F] text-center p-3">
                  {t(`orders.hints.${col}`)}
                </div>
              ) : (
                list.map((o) => (
                  <div key={o._id} className="rounded-2xl bg-white/[0.04] p-3 flex flex-col gap-1.5 text-[13px]">
                    <b className="text-white font-mono text-xs">{o.reference}</b>
                    <span className="text-[#C4C4C4]">{o.items.map((i) => `${i.qty} × ${i.name} (${i.variantLabel})`).join(', ')}</span>
                    {o.buyerName && <span className="text-[#E0E0E0]">{o.buyerName}</span>}
                    {o.delivery.address && <span className="text-xs text-[#C4C4C4] break-words">{o.delivery.address}</span>}
                    {o.delivery.phone && <a href={`tel:${o.delivery.phone}`} className="text-xs text-[#FF8A80]">{o.delivery.phone}</a>}
                    <span className="text-xs text-[#8F8F8F]">{f.date(o.createdAt)} · {t(`orders.payment.${o.payment.method}`)}</span>
                    <b className="text-white tabular-nums">{f.fcfa(o.totalFcfa)}</b>
                    {o.payment.method === 'cash_on_delivery' && !o.payment.paidAt && <span className="text-xs font-bold text-[#FFA800]">{t('orders.toCollect')}</span>}
                    {o.payment.channel && <span className="text-xs text-[#00B793]">{t('orders.receivedBy', { channel: t(`orders.channels.${o.payment.channel}`) })}</span>}
                    {NEXT[col] && (
                      <PillButton size="sm" disabled={busy} onClick={() => next(o, col)}>
                        {t(`orders.next.${col}`)}
                      </PillButton>
                    )}
                    {(col === 'new' || col === 'preparing' || col === 'shipping') && (
                      <PillButton size="sm" variant="outline" className="h-auto min-h-[38px] py-1.5 leading-tight" disabled={busy} onClick={() => setAction({ order: o, kind: o.payment.paidAt ? 'refunded' : 'cancelled' })}>{t(o.payment.paidAt ? 'orders.refund' : 'orders.cancel')}</PillButton>
                    )}
                    {col === 'delivered' && o.returnWindowEndsAt && new Date(o.returnWindowEndsAt) > new Date() && (
                      <PillButton size="sm" variant="outline" disabled={busy} onClick={() => setAction({ order: o, kind: 'returned' })}>{t('orders.return')}</PillButton>
                    )}
                  </div>
                ))
              )}
            </section>
          );
        })}
      </div>
      <PendingNote>{t('orders.note')}</PendingNote>
    </>
  );
}

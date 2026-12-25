import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardTitle, PillButton } from '@/components/community/CommunityUI';
import { MoneyChannel, shopService, ShopOrder } from '@/services/shopService';
import { Field, inputClass, loadError, useFormat, useRun } from './shared';

/** delivered: the courier brings the money. received / notFound: a direct transfer was looked up on the AsraPa phone. */
export type OrderActionKind = 'delivered' | 'received' | 'notFound' | 'cancelled' | 'refunded' | 'returned';

/** No integrator behind these: the team writes down every arrival and every refund. */
export const isByHand = (order: ShopOrder) => order.payment.method === 'cash_on_delivery' || order.payment.method === 'transfer';

const CHANNELS: MoneyChannel[] = ['cash', 'airtel', 'moov'];

export default function OrderAction({ order, kind, onDone, onClose }: { order: ShopOrder; kind: OrderActionKind; onDone: () => void; onClose: () => void }) {
  const { t } = useTranslation('shop');
  const f = useFormat();
  const { run, busy } = useRun();
  const card = useRef<HTMLDivElement>(null);
  const late = order.status === 'cancelled';
  const givesBack = kind === 'refunded' || kind === 'returned';
  const asksChannel = kind === 'delivered' || (givesBack && isByHand(order));
  const [channel, setChannel] = useState<MoneyChannel | ''>(kind === 'received' ? order.payment.operator ?? '' : '');
  const [reference, setReference] = useState(kind === 'received' ? order.payment.transferRef ?? '' : '');
  const [amount, setAmount] = useState(String(order.totalFcfa));
  const [note, setNote] = useState('');
  const [restock, setRestock] = useState(order.status !== 'shipping');

  useEffect(() => {
    card.current?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
  }, []);

  const asksReference = kind === 'received' || (asksChannel && channel !== '' && channel !== 'cash');
  const asksNote = kind !== 'delivered' && kind !== 'received';
  const asksRestock = !late && (kind === 'returned' || ((kind === 'refunded' || kind === 'cancelled') && order.status === 'shipping'));

  const confirm = async () => {
    if (asksChannel && !channel) return loadError(null, t('errors.channelRequired'));
    if (asksReference && reference.trim().length < 4) return loadError(null, t('errors.referenceRequired'));
    if ((givesBack || kind === 'cancelled') && note.trim().length < 5) return loadError(null, t('errors.reasonRequired'));
    const money = { channel: channel as MoneyChannel, reference: reference.trim() || undefined };
    const action = () => {
      if (kind === 'received') return shopService.reviewTransfer(order._id, { received: true, amountFcfa: order.totalFcfa, reference: reference.trim() });
      if (kind === 'notFound') return shopService.reviewTransfer(order._id, { received: false, note: note.trim() });
      if (kind === 'delivered') return shopService.setOrderStatus(order._id, kind, { payment: { ...money, amountFcfa: order.totalFcfa } });
      return shopService.setOrderStatus(order._id, kind, {
        note: note.trim(),
        restockItems: restock,
        ...(asksChannel && { refund: { ...money, amountFcfa: Number(amount.replace(/\s/g, '')) } }),
      });
    };
    if (await run(action, t('orders.moved'))) onDone();
  };

  const help = givesBack ? (order.payment.method === 'card' ? 'card' : 'byHand') : kind;

  return (
    <div ref={card}>
      <Card className="p-5 flex flex-col gap-3.5">
        <CardTitle>{t(`orders.closing.${kind}`, { reference: order.reference })}</CardTitle>
        <p className="m-0 text-[13px] text-[#C4C4C4]">{t(`orders.closing.help.${help}`, { amount: f.fcfa(order.totalFcfa) })}</p>
        {asksChannel && (
          <div className="flex gap-2 flex-wrap" role="group" aria-label={t('orders.closing.channel')}>
            {CHANNELS.map((c) => (
              <PillButton key={c} size="sm" variant={channel === c ? undefined : 'outline'} aria-pressed={channel === c} onClick={() => setChannel(c)}>
                {t(`orders.channels.${c}`)}
              </PillButton>
            ))}
          </div>
        )}
        {asksReference && (
          <Field label={t('orders.closing.reference')}>
            <input className={inputClass} maxLength={40} value={reference} onChange={(e) => setReference(e.target.value)} />
          </Field>
        )}
        {givesBack && asksChannel && (
          <Field label={t('orders.closing.amount')}>
            <input className={inputClass} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </Field>
        )}
        {asksNote && (
          <Field label={t(kind === 'notFound' ? 'orders.closing.note' : 'orders.closing.reason')}>
            <input className={inputClass} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        )}
        {/* Not sent yet: the items never left the shelf, the server puts them back by itself. */}
        {asksRestock && (
          <label className="flex gap-2.5 items-center text-sm">
            <input type="checkbox" className="accent-[#FF0000]" checked={restock} onChange={(e) => setRestock(e.target.checked)} />
            {t('orders.closing.restock')}
          </label>
        )}
        <div className="flex gap-2 flex-wrap">
          <PillButton disabled={busy} onClick={confirm}>
            {kind === 'delivered' || kind === 'received' ? t('orders.closing.gotIt', { amount: f.fcfa(order.totalFcfa) }) : t('orders.closing.confirm')}
          </PillButton>
          <PillButton variant="outline" disabled={busy} onClick={onClose}>{t('products.close')}</PillButton>
        </div>
      </Card>
    </div>
  );
}

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { Card, PillButton } from '@/components/community/CommunityUI';
import { monthLabel, nextMonths, RegieCalendar, regieService, shiftMonth, Support } from '@/services/regieService';
import { EmptyState } from '../shop/shared';
import { inputClass, loadError, useLocale, useRun } from './shared';

export default function CalendarTab() {
  const { t } = useTranslation('regie');
  const locale = useLocale();
  const { run, busy } = useRun();
  const thisMonth = nextMonths(1)[0];
  const [from, setFrom] = useState(thisMonth);
  const [data, setData] = useState<RegieCalendar | null>(null);
  const [open, setOpen] = useState<{ support: string; month: string } | null>(null);
  const [label, setLabel] = useState('');

  const load = useCallback(() =>
    regieService.calendar(from).then(setData).catch((e) => loadError(e, t('loadFailed'))), [from, t]);
  useEffect(() => { void load(); }, [load]);

  const support = data?.supports.find((s) => s._id === open?.support);
  const bookings = (s: Support, month: string) => s.bookings.filter((b) => b.month === month);
  const taken = support && open ? bookings(support, open.month) : [];
  const usable = support && open && support.authorized && support.isActive && open.month >= thisMonth && taken.length < support.places;

  const book = async (event: FormEvent) => {
    event.preventDefault();
    if (open && await run(() => regieService.book(open.support, open.month, label), t('calendar.booked'))) { setLabel(''); void load(); }
  };
  const free = async (id: string) => { if (await run(() => regieService.free(id), t('calendar.freed'))) void load(); };

  if (!data) return <p role="status" className="m-0">{t('loading')}</p>;
  if (data.supports.length === 0) return <EmptyState title={t('supports.empty')}>{t('calendar.emptyHint')}</EmptyState>;
  return (
    <Card className="p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 text-sm text-[#C4C4C4]">{t('calendar.intro')}</p>
        <div className="flex gap-2">
          <PillButton size="sm" variant="outline" onClick={() => setFrom(shiftMonth(from, -6))}>{t('calendar.previous')}</PillButton>
          <PillButton size="sm" variant="outline" onClick={() => setFrom(shiftMonth(from, 6))}>{t('calendar.next')}</PillButton>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-[13px] border-separate border-spacing-1">
          <thead>
            <tr>
              <th className="text-left font-normal text-[#C4C4C4]">{t('calendar.support')}</th>
              {data.months.map((m) => <th key={m} className="font-normal text-[#C4C4C4] capitalize">{monthLabel(m, locale)}</th>)}
            </tr>
          </thead>
          <tbody>
            {data.supports.map((s) => (
              <tr key={s._id}>
                <th scope="row" className="text-left pr-3 font-normal"><b className="block text-white">{s.name}</b><span className="text-[#C4C4C4]">{t(`types.${s.type}`)}</span></th>
                {data.months.map((m) => {
                  const list = bookings(s, m);
                  const full = list.length >= s.places;
                  const text = s.places > 1 ? t('calendar.count', { taken: list.length, total: s.places }) : list[0]?.label ?? t(s.authorized && s.isActive ? 'calendar.free' : 'calendar.blocked');
                  return (
                    <td key={m}>
                      <button
                        type="button"
                        onClick={() => { setLabel(''); setOpen({ support: s._id, month: m }); }}
                        aria-label={`${s.name}, ${monthLabel(m, locale)} : ${text}`}
                        className={cn('w-full h-11 px-2 rounded-lg truncate max-w-[150px] text-white',
                          full ? 'bg-[#B80000] font-bold' : list.length ? 'bg-[rgba(255,0,0,0.25)]' : 'bg-white/[0.06] hover:bg-white/[0.12]')}
                      >
                        {text}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={Boolean(support)} onOpenChange={(value) => !value && setOpen(null)}>
        <DialogContent className="bg-[#1C1817] border-white/[0.14] text-white">
          <DialogTitle>{support?.name}</DialogTitle>
          <DialogDescription className="text-[#C4C4C4] capitalize">{open && monthLabel(open.month, locale)}</DialogDescription>
          {taken.length === 0 && <p className="m-0 text-sm">{t('calendar.nothing')}</p>}
          <ul className="m-0 p-0 list-none flex flex-col gap-2 max-h-[40vh] overflow-y-auto">
            {taken.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-white/[0.06] text-sm">
                <span className="min-w-0 break-words">{b.label}</span>
                {b.campaign
                  ? <span className="text-[13px] text-[#C4C4C4]">{t('calendar.campaign')}</span>
                  : <PillButton size="sm" variant="outline" disabled={busy} onClick={() => free(b.id)}>{t('calendar.release')}</PillButton>}
              </li>
            ))}
          </ul>
          {support && !(support.authorized && support.isActive) && <p className="m-0 text-sm text-[#F0995A]">{t('calendar.blockedHint')}</p>}
          {usable && (
            <form onSubmit={book} className="flex flex-wrap gap-2">
              <input className={`${inputClass} flex-1 min-w-[180px]`} required maxLength={80} aria-label={t('calendar.for')} placeholder={t('calendar.for')} value={label} onChange={(e) => setLabel(e.target.value)} />
              <PillButton type="submit" disabled={busy}>{t('calendar.book')}</PillButton>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

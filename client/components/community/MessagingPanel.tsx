import { FormEvent, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardTitle, formatCount, KpiCard, PillButton } from './CommunityUI';
import { MessageLines } from './MessageLines';
import { messagingService, type MessagingOverview, type ReadMessage, type TestConversation } from '@/services/messagingService';

/** Modération › Messagerie. */
export function MessagingPanel({ onChanged }: { onChanged: () => void }) {
  const { t, i18n } = useTranslation('community');
  const { user } = useAuth();
  const isSuper = user?.role === 'super_admin';
  const locale = i18n.language === 'en' ? 'en-US' : 'fr-FR';
  const [data, setData] = useState<MessagingOverview | null | undefined>(undefined);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [closing, setClosing] = useState(false);

  const failed = (error: unknown) => toast.error(error instanceof Error ? error.message : t('errors.actionFailed'));

  useEffect(() => {
    messagingService.overview().then(setData).catch((error) => {
      setData(null);
      failed(error);
    });
  }, []);

  const run = async (action: () => Promise<MessagingOverview>, message: string) => {
    setBusy(true);
    try {
      setData(await action());
      toast.success(message);
      onChanged();
      return true;
    } catch (error) {
      failed(error);
      return false;
    } finally {
      setBusy(false);
      setClosing(false);
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (name.trim() && (await run(() => messagingService.mute(name), t('messaging.muted')))) setName('');
  };

  if (!data) {
    return <Card className="px-5 py-4 text-sm text-[#C4C4C4]">{t(data === null ? 'messaging.unavailable' : 'messaging.loading')}</Card>;
  }
  const { stats } = data;
  return (
    <>
      <div className="grid gap-[18px] grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
        <KpiCard label={t('messaging.stats.today')} value={formatCount(stats.today, locale)} caption={t('messaging.stats.lastWeek', { count: stats.lastWeek })} />
        <KpiCard label={t('messaging.stats.writers')} value={formatCount(stats.writers, locale)} caption={t('messaging.stats.writersCaption')} />
        <KpiCard label={t('messaging.stats.conversations')} value={formatCount(stats.conversations, locale)} caption={t('messaging.stats.pending', { count: stats.pending })} />
        <KpiCard label={t('messaging.stats.reports')} value={formatCount(stats.reports, locale)} caption={t('messaging.stats.reportsCaption')} highlight={stats.reports > 0} />
      </div>

      <Card label={t('messaging.switchTitle')} className="px-5 py-[18px] flex flex-wrap gap-4 items-center justify-between">
        <div className="flex flex-col gap-1 min-w-0 flex-[1_1_320px]">
          <CardTitle>{t(!data.enabled ? 'messaging.off' : data.open ? 'messaging.isOpen' : 'messaging.isClosed')}</CardTitle>
          <span className="text-[13px] text-[#C4C4C4]">{t(isSuper ? 'messaging.switchHelp' : 'messaging.superOnly')}</span>
        </div>
        {isSuper && data.enabled && (data.open ? (
          closing ? (
            <div className="flex gap-2">
              <PillButton disabled={busy} onClick={() => run(() => messagingService.setOpen(false), t('messaging.closedDone'))}>{t('messaging.confirmClose')}</PillButton>
              <PillButton variant="outline" onClick={() => setClosing(false)}>{t('messaging.cancel')}</PillButton>
            </div>
          ) : (
            <PillButton variant="outline" onClick={() => setClosing(true)}>{t('messaging.close')}</PillButton>
          )
        ) : (
          <PillButton disabled={busy} onClick={() => run(() => messagingService.setOpen(true), t('messaging.openDone'))}>{t('messaging.reopen')}</PillButton>
        ))}
      </Card>

      <Card label={t('messaging.mutedTitle')} className="px-5 py-[18px] flex flex-col gap-3">
        <CardTitle>{t('messaging.mutedTitle')}</CardTitle>
        <span className="text-[13px] text-[#C4C4C4]">{t('messaging.mutedHelp')}</span>
        <form onSubmit={submit} className="flex flex-wrap gap-2">
          <input
            aria-label={t('messaging.username')}
            placeholder={t('messaging.username')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-11 flex-[1_1_220px] max-w-[360px] rounded-full bg-black border border-white/[0.22] px-4 text-sm text-white placeholder:text-[#9A9A9A]"
          />
          <PillButton type="submit" disabled={busy || !name.trim()}>{t('messaging.mute')}</PillButton>
        </form>
        {data.muted.length === 0 ? (
          <span className="text-sm text-[#C4C4C4]">{t('messaging.nobodyMuted')}</span>
        ) : (
          data.muted.map((m) => (
            <div key={m.userId} className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-3">
              <span className="text-sm text-white">
                <b>@{m.username}</b>
                <span className="block text-xs text-[#C4C4C4]">
                  {t('messaging.mutedBy', { name: m.by, date: new Date(m.since).toLocaleDateString(locale) })}
                </span>
              </span>
              <PillButton size="sm" variant="outline" disabled={busy} onClick={() => run(() => messagingService.unmute(m.userId), t('messaging.unmuted'))}>
                {t('messaging.unmute')}
              </PillButton>
            </div>
          ))
        )}
      </Card>

      {isSuper && data.testAccounts.length > 0 && <TestConversations accounts={data.testAccounts} onError={failed} onRead={onChanged} />}
    </>
  );
}

/** Conversations entre comptes de test de l'équipe. Le serveur n'en donne pas d'autres. */
function TestConversations({ accounts, onError, onRead }: { accounts: string[]; onError: (e: unknown) => void; onRead: () => void }) {
  const { t } = useTranslation('community');
  const [list, setList] = useState<TestConversation[]>([]);
  const [opened, setOpened] = useState<{ id: string; messages: ReadMessage[]; hasMore: boolean } | null>(null);

  useEffect(() => {
    messagingService.testConversations().then(setList).catch(onError);
  }, []);

  const read = async (id: string, before?: string) => {
    try {
      const page = await messagingService.testConversation(id, before);
      setOpened((current) => ({ id, hasMore: page.hasMore, messages: [...page.messages, ...(before && current?.id === id ? current.messages : [])] }));
      if (!before) onRead();
    } catch (error) {
      onError(error);
    }
  };

  return (
    <Card label={t('messaging.testTitle')} className="px-5 py-[18px] flex flex-col gap-3">
      <CardTitle>{t('messaging.testTitle')}</CardTitle>
      <span className="text-[13px] text-[#C4C4C4]">{t('messaging.testHelp', { accounts: accounts.map((a) => `@${a}`).join(', ') })}</span>
      {list.length === 0 && <span className="text-sm text-[#C4C4C4]">{t('messaging.testEmpty')}</span>}
      {list.map((c) => (
        <div key={c.id} className="flex flex-col gap-3 border-t border-white/[0.07] pt-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <b className="text-sm text-white">{c.people.join(' · ')}</b>
            <PillButton size="sm" variant="outline" onClick={() => (opened?.id === c.id ? setOpened(null) : read(c.id))}>
              {t(opened?.id === c.id ? 'messaging.testClose' : 'messaging.testOpen')}
            </PillButton>
          </div>
          {opened?.id === c.id && (
            <>
              {opened.hasMore && (
                <PillButton size="sm" variant="outline" className="self-start" onClick={() => read(c.id, opened.messages[0].id)}>{t('messaging.older')}</PillButton>
              )}
              <MessageLines messages={opened.messages} />
            </>
          )}
        </div>
      ))}
    </Card>
  );
}

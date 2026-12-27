import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import type { ReadMessage } from '@/services/messagingService';

/** Des messages privés, du plus ancien au plus récent. Le message signalé est encadré en rouge. */
export function MessageLines({ messages }: { messages: ReadMessage[] }) {
  const { t, i18n } = useTranslation('community');
  const when = (iso: string) =>
    new Date(iso).toLocaleString(i18n.language === 'en' ? 'en-US' : 'fr-FR', { dateStyle: 'short', timeStyle: 'short' });
  return (
    <ol className="m-0 p-0 list-none flex flex-col gap-2">
      {messages.map((m) => (
        <li
          key={m.id}
          className={cn('rounded-2xl px-3.5 py-2.5 border', m.reported ? 'border-[#FF0000] bg-[rgba(255,0,0,0.12)]' : 'border-white/[0.08] bg-white/[0.04]')}
        >
          <span className="flex flex-wrap justify-between gap-x-3 text-xs text-[#C4C4C4]">
            <b className="text-white">{m.from}</b>
            <span>{m.reported ? `${t('messaging.reportedTag')} · ${when(m.createdAt)}` : when(m.createdAt)}</span>
          </span>
          {m.text && <span className="block mt-1 text-sm text-white whitespace-pre-wrap break-words">{m.text}</span>}
          {m.link && <span className="block mt-1 text-[13px] text-[#C4C4C4]">{t(`messaging.link.${m.link}`)}</span>}
        </li>
      ))}
    </ol>
  );
}

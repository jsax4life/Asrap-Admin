import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardTitle, PillButton, StatusBadge } from '@/components/community/CommunityUI';
import { LegendProgram, ProgramChanges } from '@/services/awardsService';

const COMMITTEE_SIZE = 3;
const inputClass =
  'h-[42px] w-full px-3.5 rounded-full border border-white/[0.14] bg-black/40 text-white text-sm placeholder:text-[#8A8A8A] focus:outline-none focus:border-[#FF0000] disabled:opacity-60';
const labelClass = 'flex flex-col gap-1.5 text-[13px] text-[#C4C4C4]';

interface Props {
  program: LegendProgram;
  published: boolean;
  submitting: boolean;
  onSave: (changes: ProgramChanges) => void;
}

/** What must be ready before AsraPa Legend opens: date, committee, revenue of the fund. */
export function LegendLaunch({ program, published, submitting, onSave }: Props) {
  const { t, i18n } = useTranslation('awards');
  const [launchDate, setLaunchDate] = useState(program.launchDate ?? '');
  const [revenue, setRevenue] = useState(program.revenueFcfa == null ? '' : String(program.revenueFcfa));
  const [members, setMembers] = useState(() =>
    Array.from({ length: COMMITTEE_SIZE }, (_, i) => program.committee[i] ?? { name: '', diaspora: i === COMMITTEE_SIZE - 1 })
  );

  const locale = i18n.language === 'en' ? 'en-US' : 'fr-FR';
  const date = (iso: string) => new Date(iso).toLocaleDateString(locale, { timeZone: 'Africa/Ndjamena' });
  const committeeReady = program.committee.length === COMMITTEE_SIZE && program.committee.some((m) => m.diaspora);
  const steps: [string, boolean][] = [
    ['thresholds', published],
    ['date', Boolean(program.launchDate)],
    ['committee', committeeReady],
    ['module', program.enabled],
  ];
  const digits = revenue.replace(/\D/g, '');

  return (
    <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(min(360px,100%),1fr))]">
      <Card className="p-5 flex flex-col gap-3">
        <CardTitle>{t('launch.stepsTitle')}</CardTitle>
        {steps.map(([id, done]) => (
          <div key={id} className="flex items-center justify-between gap-3 py-2 border-b border-white/[0.07] text-sm text-white">
            <span>{t(`launch.steps.${id}`)}</span>
            <StatusBadge tone={done ? 'neutral' : 'orange'}>{t(done ? 'launch.ready' : 'launch.missing')}</StatusBadge>
          </div>
        ))}
        <span className="text-xs text-[#C4C4C4]">{t('launch.moduleNote')}</span>
      </Card>

      <Card className="p-5 flex flex-col gap-3">
        <CardTitle>{t('launch.dateTitle')}</CardTitle>
        <label className={labelClass}>
          {t('launch.date')}
          <input type="date" value={launchDate} onChange={(e) => setLaunchDate(e.target.value)} className={inputClass} style={{ colorScheme: 'dark' }} />
        </label>
        <span className="text-xs text-[#C4C4C4]">
          {program.firstPeriodEndsAt ? t('launch.periodEnds', { date: date(program.firstPeriodEndsAt) }) : t('launch.dateNote')}
        </span>
        <label className={labelClass}>
          {t('launch.revenue')}
          <input
            inputMode="numeric"
            value={digits ? Number(digits).toLocaleString(locale) : ''}
            onChange={(e) => setRevenue(e.target.value)}
            placeholder={t('toFill')}
            className={inputClass}
          />
        </label>
        <span className="text-xs text-[#C4C4C4]">{t('launch.revenueNote')}</span>
        <PillButton
          className="h-[42px] self-start"
          disabled={submitting}
          onClick={() => onSave({ launchDate: launchDate || null, revenueFcfa: digits ? Number(digits) : null })}
        >
          {t('thresholds.save')}
        </PillButton>
      </Card>

      <Card className="p-5 flex flex-col gap-3">
        <CardTitle>{t('launch.committeeTitle')}</CardTitle>
        {members.map((member, i) => (
          <div key={i} className="flex flex-col gap-2">
            <label className={labelClass}>
              {t('launch.memberName', { n: i + 1 })}
              <input
                value={member.name}
                maxLength={80}
                onChange={(e) => setMembers((list) => list.map((m, k) => (k === i ? { ...m, name: e.target.value } : m)))}
                className={inputClass}
              />
            </label>
            <label className="flex items-center gap-2 text-[13px] text-[#E0E0E0]">
              <input
                type="checkbox"
                checked={member.diaspora}
                onChange={(e) => setMembers((list) => list.map((m, k) => (k === i ? { ...m, diaspora: e.target.checked } : m)))}
                className="h-4 w-4 accent-[#FF0000]"
              />
              {t('launch.fromDiaspora')}
            </label>
          </div>
        ))}
        <span className="text-xs text-[#C4C4C4]">{t('launch.committeeNote')}</span>
        <PillButton className="h-[42px] self-start" disabled={submitting} onClick={() => onSave({ committee: members.filter((m) => m.name.trim()) })}>
          {t('thresholds.save')}
        </PillButton>
      </Card>
    </div>
  );
}

import { FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Card, PillButton } from '@/components/community/CommunityUI';
import { replayService, RadioProgram, NewEpisode } from '@/services/replayService';
import { Banner, Field, inputClass, textareaClass } from '../prepaid/shared';
import { useReplayRun } from '../replay/useReplayRun';
import { chadDay, duration, megabytes, shiftDay } from '../replay/shared';

const MAX_BYTES = 300 * 1024 * 1024;
const NEW = '__new';

/** Formats the server accepts; some browsers leave file.type empty, so the extension decides then. */
function audioType(file: File): string | null {
  const accepted = ['audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/x-m4a'];
  if (accepted.includes(file.type)) return file.type;
  const ext = file.name.toLowerCase().split('.').pop();
  return ext === 'mp3' ? 'audio/mpeg' : ext === 'm4a' ? 'audio/mp4' : ext === 'aac' ? 'audio/aac' : null;
}

function readDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(audio.duration) && audio.duration > 0 ? Math.round(audio.duration) : null);
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    audio.src = url;
  });
}

export default function SendEpisodeTab() {
  const { t } = useTranslation('replay');
  const navigate = useNavigate();
  const { run, busy } = useReplayRun();
  const today = chadDay();
  const [programs, setPrograms] = useState<RadioProgram[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [form, setForm] = useState({ programId: '', newName: '', newDescription: '', title: '', description: '', day: today });
  const [days, setDays] = useState<number[]>([]);
  const [file, setFile] = useState<{ file: File; type: string; seconds: number } | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [percent, setPercent] = useState<number | null>(null);

  useEffect(() => {
    replayService
      .programs()
      .then((r) => (r.unavailable ? setLoadError(t('unavailable')) : setPrograms(r.data?.programs ?? [])))
      .catch((e) => setLoadError(e instanceof Error ? e.message : t('radio.inactive')));
  }, []);

  if (loadError) return <Banner>{loadError}</Banner>;
  if (!programs) return null;

  const pick = async (chosen?: File) => {
    setFile(null);
    setFileError(null);
    if (!chosen) return;
    const type = audioType(chosen);
    if (!type) return setFileError(t('radio.form.fileType'));
    if (chosen.size > MAX_BYTES) return setFileError(t('radio.form.fileSize'));
    const seconds = await readDuration(chosen);
    if (!seconds) return setFileError(t('radio.form.fileUnreadable'));
    setFile({ file: chosen, type, seconds });
  };

  const isNew = form.programId === NEW;
  // Ce qui manque, dit en clair : un bouton grisé sans explication bloquait les radios.
  // (Safari affiche la date du jour en gris dans un champ de date vide.)
  const missing = [
    !(isNew ? form.newName.trim().length >= 2 : form.programId) && t(isNew ? 'radio.form.newName' : 'radio.form.program'),
    !/^\d{4}-\d{2}-\d{2}$/.test(form.day) && t('radio.form.date'),
    form.title.trim().length < 2 && t('radio.form.titleField'),
    !file && t('radio.form.file'),
  ].filter(Boolean);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (missing.length || busy || !file) return;
    const ok = await run(async () => {
      const { audioKey, uploadUrl } = await replayService.prepareUpload(file.type, file.file.size);
      setPercent(0);
      await replayService.uploadFile(uploadUrl, file.file, file.type, setPercent);
      const body: NewEpisode = {
        title: form.title.trim(),
        description: form.description.trim(),
        broadcastDay: form.day,
        durationSeconds: file.seconds,
        audioKey,
        ...(isNew
          ? { newProgram: { name: form.newName.trim(), description: form.newDescription.trim(), usualDays: days } }
          : { programId: form.programId }),
      };
      await replayService.submitEpisode(body);
    }, t('radio.form.done'));
    setPercent(null);
    if (ok) navigate('/radio/tableau');
  };

  return (
    <Card className="p-5 max-w-[760px]" label={t('radio.form.title')}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <b className="text-white text-base">{t('radio.form.title')}</b>
          <span className="text-[13px] text-[#C4C4C4]">{t('radio.form.intro')}</span>
        </div>

        <Field label={t('radio.form.program')}>
          <select value={form.programId} disabled={busy} onChange={(e) => setForm({ ...form, programId: e.target.value })} className={inputClass}>
            <option value="">{t('radio.form.choose')}</option>
            {programs.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
            <option value={NEW}>{t('radio.form.newProgram')}</option>
          </select>
        </Field>

        {isNew && (
          <div className="flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-black/30 p-4">
            <Field label={t('radio.form.newName')}>
              <input value={form.newName} maxLength={120} disabled={busy} onChange={(e) => setForm({ ...form, newName: e.target.value })} className={inputClass} />
            </Field>
            <Field label={t('radio.form.newDescription')}>
              <input value={form.newDescription} maxLength={1000} disabled={busy} onChange={(e) => setForm({ ...form, newDescription: e.target.value })} className={inputClass} />
            </Field>
            <span className="text-[13px] text-[#C4C4C4]">{t('radio.form.usualDays')}</span>
            <div className="flex flex-wrap gap-2">
              {(t('radio.form.days', { returnObjects: true }) as string[]).map((label, i) => (
                <label key={i} className="inline-flex items-center gap-1.5 text-sm text-white">
                  <input type="checkbox" checked={days.includes(i + 1)} disabled={busy}
                    onChange={(e) => setDays(e.target.checked ? [...days, i + 1] : days.filter((d) => d !== i + 1))} />
                  {label}
                </label>
              ))}
            </div>
            <span className="text-xs text-[#C4C4C4]">{t('radio.form.newHelp')}</span>
          </div>
        )}

        <Field label={t('radio.form.date')}>
          <input type="date" value={form.day} min={shiftDay(today, -30)} max={today} disabled={busy} onChange={(e) => setForm({ ...form, day: e.target.value })} className={inputClass} />
        </Field>
        <span className="-mt-2 text-xs text-[#C4C4C4]">{t('radio.form.dateHelp')}</span>

        <Field label={t('radio.form.titleField')}>
          <input value={form.title} maxLength={200} disabled={busy} placeholder={t('radio.form.titlePlaceholder')} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputClass} />
        </Field>
        <Field label={t('radio.form.description')}>
          <textarea value={form.description} maxLength={2000} disabled={busy} placeholder={t('radio.form.descriptionPlaceholder')} onChange={(e) => setForm({ ...form, description: e.target.value })} className={textareaClass} />
        </Field>

        <Field label={t('radio.form.file')}>
          <input type="file" accept=".mp3,.m4a,.aac,audio/mpeg,audio/mp4,audio/aac" disabled={busy} onChange={(e) => pick(e.target.files?.[0])}
            className="text-sm text-[#C4C4C4] file:mr-3 file:h-[38px] file:px-3.5 file:rounded-full file:border-0 file:bg-white/[0.1] file:text-white file:font-bold" />
        </Field>
        <span className="-mt-2 text-xs text-[#C4C4C4]">
          {file ? `${file.file.name} · ${duration(file.seconds)} · ${megabytes(file.file.size)}` : t('radio.form.fileHelp')}
        </span>
        {fileError && <span role="alert" className="text-[13px] text-[#FF8A80]">{fileError}</span>}
        {percent !== null && <span role="status" className="text-[13px] text-white">{t('radio.form.sending', { percent })}</span>}

        {missing.length > 0 && <span className="text-[13px] text-[#F0995A]">{t('radio.form.missing', { fields: missing.join(', ') })}</span>}
        <div><PillButton type="submit" disabled={missing.length > 0 || busy}>{t('radio.form.submit')}</PillButton></div>
      </form>
    </Card>
  );
}

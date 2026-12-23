import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowRight, CheckCircle2, Moon, X } from 'lucide-react';
import { db } from '../../db/database';
import type { Language, PrayerLog, PrayerName } from '../../types';
import { getTranslations } from '../../i18n/translations';
import { addDaysKey } from '../../utils/date';

interface ShutdownModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  todayKey: string;
  prayerLog: PrayerLog | null;
  onNotify: (msg: string) => void;
}

const PRAYERS: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export const ShutdownModal: React.FC<ShutdownModalProps> = ({
  open,
  onClose,
  lang,
  todayKey,
  prayerLog,
  onNotify,
}) => {
  const t = getTranslations(lang);
  const todayTasks = useLiveQuery(
    () => db.tasks.where('date').equals(todayKey).toArray(),
    [todayKey],
    []
  );
  const habits = useLiveQuery(() => db.habits.filter((h) => !h.archived).toArray(), [], []);
  const habitLogs = useLiveQuery(
    () => db.habitLogs.where('date').equals(todayKey).toArray(),
    [todayKey],
    []
  );

  const [r1, setR1] = useState('');
  const [r2, setR2] = useState('');
  const [r3, setR3] = useState('');

  if (!open) return null;

  const completedTasks = todayTasks.filter((tk) => tk.completed).length;
  const unfinishedTasks = todayTasks.filter((tk) => !tk.completed);
  const prayersDone = prayerLog
    ? PRAYERS.filter((p) => prayerLog[p] === 'ontime' || prayerLog[p] === 'late').length
    : 0;
  const habitsDone = habitLogs.filter((l) => l.status === 'done').length;

  const handleRolloverAll = async () => {
    const tomorrow = addDaysKey(todayKey, 1);
    for (const tk of unfinishedTasks) {
      await db.tasks.update(tk.id, { date: tomorrow, periodId: null, startMinutes: null });
    }
    onNotify(
      lang === 'ar'
        ? `تم ترحيل ${unfinishedTasks.length} مهمة للغد`
        : `Moved ${unfinishedTasks.length} tasks to tomorrow`
    );
  };

  const handleSaveShutdown = async () => {
    const noteId = `note_daily_${todayKey}`;
    const existing = await db.notes.get(noteId);
    const reflectionBlock = `\n\n---\n## ${t.shutdown.title}\n- **${t.shutdown.r1}** ${r1 || '—'}\n- **${t.shutdown.r2}** ${r2 || '—'}\n- **${t.shutdown.r3}** ${r3 || '—'}\n`;

    if (existing) {
      await db.notes.update(noteId, {
        content: existing.content + reflectionBlock,
        updatedAt: Date.now(),
      });
    } else {
      await db.notes.put({
        id: noteId,
        spaceId: 'space_journal',
        title: lang === 'ar' ? `مسودة اليوم — ${todayKey}` : `Daily Scratchpad — ${todayKey}`,
        icon: '🗓️',
        content: `# ${todayKey}${reflectionBlock}`,
        date: todayKey,
        isDailyScratchpad: true,
        updatedAt: Date.now(),
        createdAt: Date.now(),
      });
    }

    onNotify(t.shutdown.savedSuccess);
    setR1('');
    setR2('');
    setR3('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-overlay backdrop-blur-sm animate-fade-in">
      <div className="mizan-card w-full max-w-lg max-h-[90dvh] overflow-y-auto p-5 space-y-5 shadow-[var(--shadow-elevated)]">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-accent-soft text-accent flex items-center justify-center">
              <Moon size={18} />
            </div>
            <div>
              <h2 className="text-[17px] font-semibold text-primary">{t.shutdown.title}</h2>
              <p className="text-[12px] text-muted">{t.shutdown.subtitle}</p>
            </div>
          </div>
          <button onClick={onClose} className="mizan-btn-ghost w-8 h-8 flex items-center justify-center">
            <X size={16} />
          </button>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { label: t.shutdown.completedTasks, value: `${completedTasks}/${todayTasks.length}` },
            { label: t.shutdown.prayersDone, value: `${prayersDone}/5` },
            { label: t.shutdown.habitsDone, value: `${habitsDone}/${habits.length}` },
          ].map((stat) => (
            <div key={stat.label} className="p-3 rounded-xl bg-canvas border border-subtle text-center">
              <div className="text-[20px] font-semibold text-primary tabular-nums">{stat.value}</div>
              <div className="text-[11px] text-muted mt-0.5">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Unfinished Rollover */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[13.5px] font-semibold text-primary">
              {t.shutdown.unfinishedTitle} ({unfinishedTasks.length})
            </h3>
            {unfinishedTasks.length > 0 && (
              <button
                onClick={handleRolloverAll}
                className="h-7 px-2.5 rounded-lg bg-accent-soft text-accent text-[11.5px] font-medium inline-flex items-center gap-1 hover:opacity-90"
              >
                <span>{t.shutdown.rolloverAll}</span>
                <ArrowRight size={12} />
              </button>
            )}
          </div>
          {unfinishedTasks.length === 0 ? (
            <div className="p-3 rounded-xl bg-accent-soft/40 text-accent text-[12.5px] flex items-center gap-2">
              <CheckCircle2 size={15} />
              <span>{t.shutdown.allFinished}</span>
            </div>
          ) : (
            <div className="space-y-1.5 max-h-32 overflow-y-auto">
              {unfinishedTasks.map((tk) => (
                <div key={tk.id} className="px-3 py-2 rounded-lg bg-canvas border border-subtle text-[12.5px] text-secondary truncate">
                  {tk.title}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 3-line Reflection */}
        <div className="space-y-2.5">
          <h3 className="text-[13.5px] font-semibold text-primary">{t.shutdown.reflectionTitle}</h3>
          <div className="space-y-2">
            <input
              type="text"
              value={r1}
              onChange={(e) => setR1(e.target.value)}
              placeholder={t.shutdown.r1}
              className="mizan-input w-full h-9 px-3 text-[13px]"
            />
            <input
              type="text"
              value={r2}
              onChange={(e) => setR2(e.target.value)}
              placeholder={t.shutdown.r2}
              className="mizan-input w-full h-9 px-3 text-[13px]"
            />
            <input
              type="text"
              value={r3}
              onChange={(e) => setR3(e.target.value)}
              placeholder={t.shutdown.r3}
              className="mizan-input w-full h-9 px-3 text-[13px]"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button onClick={onClose} className="mizan-btn-ghost h-9 px-4 text-[13px]">
            {t.common.cancel}
          </button>
          <button onClick={handleSaveShutdown} className="mizan-btn-primary h-9 px-4 text-[13px]">
            {t.shutdown.saveAndClose}
          </button>
        </div>
      </div>
    </div>
  );
};

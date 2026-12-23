import React, { useMemo, useState } from 'react';
import { Check, Flame, Plus, Snowflake, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import type { HabitFrequency, HabitItem, HabitLog, Language } from '../../types';
import { getTranslations } from '../../i18n/translations';
import { addDaysKey, getLastNDates, uid } from '../../utils/date';

interface HabitListProps {
  lang: Language;
  todayKey: string;
  habits: HabitItem[];
  habitLogs: HabitLog[];
  onNotify: (msg: string) => void;
}

const COLORS = ['#10B981', '#38BDF8', '#F59E0B', '#F43F5E', '#14B8A6', '#64748B'];
const ICONS = ['📖', '🚶', '📝', '💧', '🏋️', '🧠', '🌙', '🤲'];

function computeStreak(habitId: string, logs: HabitLog[], todayKey: string): number {
  const map = new Map(
    logs.filter((l) => l.habitId === habitId).map((l) => [l.date, l.status])
  );
  let streak = 0;
  for (let i = 0; i < 120; i++) {
    const key = addDaysKey(todayKey, -i);
    const st = map.get(key);
    if (st === 'done' || st === 'freeze') {
      streak++;
    } else if (i === 0) {
      continue; // Don't break streak before today ends
    } else {
      break;
    }
  }
  return streak;
}

export const HabitList: React.FC<HabitListProps> = ({
  lang,
  todayKey,
  habits,
  habitLogs,
  onNotify,
}) => {
  const t = getTranslations(lang);
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [icon, setIcon] = useState('📖');
  const [color, setColor] = useState('#10B981');
  const [frequency, setFrequency] = useState<HabitFrequency>('daily');
  const [targetPerWeek, setTargetPerWeek] = useState(5);
  const [targetDays, setTargetDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);

  const heatmapDates = useMemo(() => getLastNDates(84), []); // 12 weeks

  const handleToggleToday = async (habit: HabitItem) => {
    const id = `${habit.id}_${todayKey}`;
    const existing = await db.habitLogs.get(id);
    if (existing?.status === 'done') {
      await db.habitLogs.delete(id);
    } else {
      await db.habitLogs.put({ id, habitId: habit.id, date: todayKey, status: 'done' });
    }
  };

  const handleUseFreeze = async (habit: HabitItem) => {
    if (habit.freezesRemaining <= 0) return;
    const yesterday = addDaysKey(todayKey, -1);
    const yId = `${habit.id}_${yesterday}`;
    const existing = await db.habitLogs.get(yId);
    const targetDate = !existing ? yesterday : todayKey;
    const targetId = `${habit.id}_${targetDate}`;
    await db.habitLogs.put({
      id: targetId,
      habitId: habit.id,
      date: targetDate,
      status: 'freeze',
    });
    await db.habits.update(habit.id, {
      freezesRemaining: Math.max(0, habit.freezesRemaining - 1),
    });
    onNotify(
      lang === 'ar'
        ? `تم تفعيل تجميد السلسلة ليوم ${targetDate} ❄️`
        : `Streak freeze applied for ${targetDate} ❄️`
    );
  };

  const handleAddHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) return;
    await db.habits.put({
      id: uid('habit'),
      title: clean,
      icon,
      color,
      frequency,
      targetDays,
      targetPerWeek,
      freezesRemaining: 2,
      order: habits.length,
      archived: false,
      createdAt: Date.now(),
    });
    setTitle('');
    setShowAdd(false);
  };

  const toggleDay = (d: number) => {
    setTargetDays((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()
    );
  };

  // Global activity intensity map for heatmap
  const heatCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const log of habitLogs) {
      if (log.status === 'done') {
        map.set(log.date, (map.get(log.date) || 0) + 1);
      }
    }
    return map;
  }, [habitLogs]);

  const maxHabits = Math.max(1, habits.length);

  const heatColor = (count: number) => {
    if (count === 0) return 'var(--heatmap-0)';
    const ratio = count / maxHabits;
    if (ratio <= 0.34) return 'var(--heatmap-1)';
    if (ratio <= 0.67) return 'var(--heatmap-2)';
    if (ratio < 1) return 'var(--heatmap-3)';
    return 'var(--heatmap-4)';
  };

  return (
    <div className="space-y-4">
      {/* Habits Card */}
      <div className="mizan-card p-4 md:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-semibold text-primary">{t.habits.myHabits}</h2>
          <button
            id="btn-new-habit"
            onClick={() => setShowAdd((s) => !s)}
            className="mizan-btn-primary h-8 px-3 text-[12.5px] inline-flex items-center gap-1.5"
          >
            <Plus size={14} />
            <span>{t.habits.addHabit}</span>
          </button>
        </div>

        {/* Create Habit Form */}
        {showAdd && (
          <form
            onSubmit={handleAddHabit}
            className="p-3.5 rounded-xl bg-canvas border border-subtle space-y-3 animate-fade-in"
          >
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t.habits.habitName}
                className="mizan-input flex-1 h-9 px-3 text-[13px]"
                autoFocus
              />
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as HabitFrequency)}
                className="mizan-input h-9 px-2.5 text-[12.5px]"
              >
                <option value="daily">{t.habits.daily}</option>
                <option value="specific_days">{t.habits.specificDays}</option>
                <option value="times_per_week">{t.habits.timesPerWeek}</option>
              </select>
            </div>

            {frequency === 'specific_days' && (
              <div className="flex items-center gap-1.5 flex-wrap">
                {t.habits.daysShort.map((dLabel, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => toggleDay(idx)}
                    className={`w-8 h-8 rounded-lg text-[11.5px] font-medium border transition-colors ${
                      targetDays.includes(idx)
                        ? 'bg-accent-soft border-accent text-accent'
                        : 'border-subtle text-muted hover:text-primary'
                    }`}
                  >
                    {dLabel}
                  </button>
                ))}
              </div>
            )}

            {frequency === 'times_per_week' && (
              <div className="flex items-center gap-2 text-[12.5px] text-secondary">
                <span>{t.habits.timesPerWeek}:</span>
                <input
                  type="number"
                  min={1}
                  max={7}
                  value={targetPerWeek}
                  onChange={(e) => setTargetPerWeek(Math.max(1, Math.min(7, Number(e.target.value))))}
                  className="mizan-input w-16 h-8 px-2 text-center tabular-nums"
                />
              </div>
            )}

            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-1">
                {ICONS.map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    onClick={() => setIcon(ic)}
                    className={`w-7 h-7 rounded-lg text-[14px] flex items-center justify-center border ${
                      icon === ic ? 'border-accent bg-accent-soft' : 'border-transparent hover:bg-surface-hover'
                    }`}
                  >
                    {ic}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`w-5 h-5 rounded-full transition-transform ${
                      color === c ? 'scale-125 ring-2 ring-offset-2 ring-offset-[var(--bg-canvas)] ring-white/50' : ''
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="mizan-btn-ghost h-8 px-3 text-[12.5px]"
              >
                {t.common.cancel}
              </button>
              <button type="submit" className="mizan-btn-primary h-8 px-4 text-[12.5px]">
                {t.common.save}
              </button>
            </div>
          </form>
        )}

        {/* Habits List */}
        {habits.length === 0 ? (
          <div className="py-8 text-center text-[13px] text-muted border border-dashed border-subtle rounded-xl">
            {t.habits.noHabits}
          </div>
        ) : (
          <div className="space-y-2.5">
            {habits.map((habit) => {
              const todayLog = habitLogs.find(
                (l) => l.habitId === habit.id && l.date === todayKey
              );
              const isDone = todayLog?.status === 'done';
              const isFrozen = todayLog?.status === 'freeze';
              const streak = computeStreak(habit.id, habitLogs, todayKey);
              const last7 = getLastNDates(7);

              return (
                <div
                  key={habit.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-canvas border border-subtle"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      onClick={() => handleToggleToday(habit)}
                      className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border transition-all"
                      style={{
                        borderColor: isDone ? habit.color : 'var(--border-strong)',
                        backgroundColor: isDone ? `${habit.color}22` : 'transparent',
                      }}
                      title={t.habits.markDone}
                    >
                      {isDone ? (
                        <Check size={16} strokeWidth={2.5} style={{ color: habit.color }} />
                      ) : isFrozen ? (
                        <Snowflake size={15} className="text-info" />
                      ) : (
                        <span className="text-[16px]">{habit.icon}</span>
                      )}
                    </button>
                    <div className="min-w-0">
                      <div className="text-[14px] font-medium text-primary truncate">
                        {habit.title}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-muted mt-0.5 flex-wrap">
                        <span className="inline-flex items-center gap-1 text-warn tabular-nums">
                          <Flame size={11} />
                          {streak} {t.habits.streak}
                        </span>
                        <span>•</span>
                        <span>
                          {habit.frequency === 'daily'
                            ? t.habits.daily
                            : habit.frequency === 'times_per_week'
                              ? `${habit.targetPerWeek}× ${t.habits.timesPerWeek}`
                              : t.habits.specificDays}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Mini 7-day dots + Freeze + Delete */}
                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <div className="flex items-center gap-1">
                      {last7.map((d) => {
                        const log = habitLogs.find(
                          (l) => l.habitId === habit.id && l.date === d
                        );
                        return (
                          <span
                            key={d}
                            title={d}
                            className="w-3.5 h-3.5 rounded-[4px] border border-subtle"
                            style={{
                              backgroundColor:
                                log?.status === 'done'
                                  ? habit.color
                                  : log?.status === 'freeze'
                                    ? 'var(--info)'
                                    : 'var(--heatmap-0)',
                            }}
                          />
                        );
                      })}
                    </div>

                    <button
                      onClick={() => handleUseFreeze(habit)}
                      disabled={habit.freezesRemaining <= 0}
                      title={`${t.habits.useFreeze} (${habit.freezesRemaining} ${t.habits.freezesLeft})`}
                      className="h-7 px-2 rounded-lg border border-subtle text-[11px] text-info hover:bg-info-soft disabled:opacity-35 inline-flex items-center gap-1 transition-colors tabular-nums"
                    >
                      <Snowflake size={12} />
                      <span>{habit.freezesRemaining}</span>
                    </button>

                    <button
                      onClick={() => db.habits.delete(habit.id)}
                      className="p-1.5 rounded-lg text-muted hover:text-danger hover:bg-danger-soft transition-colors"
                      title={t.common.delete}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* GitHub-Style 12-Week Activity Heatmap */}
      <div className="mizan-card p-4 md:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[14px] font-semibold text-primary">{t.habits.heatmapTitle}</h3>
          <div className="flex items-center gap-1 text-[10px] text-muted">
            <span>{lang === 'ar' ? 'أقل' : 'Less'}</span>
            {[0, 1, 2, 3, 4].map((lvl) => (
              <span
                key={lvl}
                className="w-2.5 h-2.5 rounded-[3px]"
                style={{ backgroundColor: `var(--heatmap-${lvl})` }}
              />
            ))}
            <span>{lang === 'ar' ? 'أكثر' : 'More'}</span>
          </div>
        </div>
        <div className="overflow-x-auto pb-1">
          <div className="grid grid-flow-col grid-rows-7 gap-1.5 w-max">
            {heatmapDates.map((d) => {
              const count = heatCounts.get(d) || 0;
              return (
                <div
                  key={d}
                  title={`${d}: ${count}/${habits.length}`}
                  className="w-3.5 h-3.5 rounded-[4px] border border-subtle/50 transition-transform hover:scale-125"
                  style={{ backgroundColor: heatColor(count) }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

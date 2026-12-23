import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Inbox,
  Timer,
  Trash2,
} from 'lucide-react';
import type {
  EnergyLevel,
  Language,
  PrayerPeriodId,
  PrayerTimings,
  TaskItem,
} from '../../types';
import { getTranslations } from '../../i18n/translations';
import { checkPrayerOverlap, getPrayerPeriods } from '../../services/prayerApi';
import { formatMinutesToTime } from '../../utils/date';
import { getEnergyMeta } from './TaskInbox';

interface PrayerTimelineProps {
  lang: Language;
  timings: PrayerTimings;
  currentPeriod: PrayerPeriodId;
  tasks: TaskItem[];
  energyFilter: EnergyLevel | 'all';
  onScheduleTask: (taskId: string, periodId: PrayerPeriodId, startMinutes: number) => void;
  onMoveToInbox: (task: TaskItem) => void;
  onToggleComplete: (task: TaskItem) => void;
  onDeleteTask: (taskId: string) => void;
  onStartFocus: (task: TaskItem) => void;
  onAdjustStartTime: (task: TaskItem, deltaMinutes: number) => void;
}

export const PrayerTimeline: React.FC<PrayerTimelineProps> = ({
  lang,
  timings,
  currentPeriod,
  tasks,
  energyFilter,
  onScheduleTask,
  onMoveToInbox,
  onToggleComplete,
  onDeleteTask,
  onStartFocus,
  onAdjustStartTime,
}) => {
  const t = getTranslations(lang);
  const periods = getPrayerPeriods(timings);
  const [hoverPeriod, setHoverPeriod] = useState<PrayerPeriodId | null>(null);

  const filteredTasks =
    energyFilter === 'all' ? tasks : tasks.filter((item) => item.energy === energyFilter);

  return (
    <div className="mizan-card p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[15px] font-semibold text-primary">{t.planner.timelineTitle}</h2>
        <span className="text-[11.5px] text-muted tabular-nums">
          {filteredTasks.length} {t.planner.scheduledCount}
        </span>
      </div>

      <div className="space-y-2.5">
        {periods.map((period) => {
          const isCurrent = period.id === currentPeriod;
          const isHover = hoverPeriod === period.id;
          const periodTasks = filteredTasks
            .filter((item) => item.periodId === period.id)
            .sort((a, b) => (a.startMinutes ?? 0) - (b.startMinutes ?? 0));

          return (
            <div
              key={period.id}
              data-period-dropzone={period.id}
              onDragOver={(e) => {
                e.preventDefault();
                setHoverPeriod(period.id);
              }}
              onDragLeave={() => setHoverPeriod((prev) => (prev === period.id ? null : prev))}
              onDrop={(e) => {
                e.preventDefault();
                setHoverPeriod(null);
                const taskId = e.dataTransfer.getData('text/mizan-task-id');
                if (!taskId) return;
                // Place neatly 15m after prayer start, stacked after existing items
                const baseStart = period.startMin + 15 + periodTasks.length * 35;
                const clamped = Math.min(baseStart, period.endMin - 15);
                onScheduleTask(taskId, period.id, Math.max(period.startMin + 5, clamped));
              }}
              className={`rounded-xl border p-3 transition-all ${
                isHover
                  ? 'border-accent bg-accent-soft/30 border-dashed'
                  : isCurrent
                    ? 'border-accent bg-canvas'
                    : 'border-subtle bg-canvas/50'
              }`}
            >
              {/* Period Header */}
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isCurrent ? 'bg-accent' : 'bg-[var(--border-strong)]'
                    }`}
                  />
                  <span className={`text-[13px] font-semibold ${isCurrent ? 'text-accent' : 'text-primary'}`}>
                    {t.prayers.periods[period.id]}
                  </span>
                  {isCurrent && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-accent-soft text-accent font-medium">
                      {t.prayers.inProgress}
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-muted tabular-nums">
                  {formatMinutesToTime(period.startMin, lang)} –{' '}
                  {period.id === 'after_isha'
                    ? formatMinutesToTime(0, lang)
                    : formatMinutesToTime(period.endMin, lang)}
                </span>
              </div>

              {/* Period Tasks */}
              {periodTasks.length === 0 ? (
                <div
                  className={`py-2.5 px-3 rounded-lg text-[12px] border border-dashed transition-colors ${
                    isHover
                      ? 'border-accent text-accent bg-accent-soft/20'
                      : 'border-subtle text-muted'
                  }`}
                >
                  {t.planner.dropHere}
                </div>
              ) : (
                <div className="space-y-2">
                  {periodTasks.map((task) => {
                    const meta = getEnergyMeta(task.energy, lang);
                    const overlap = checkPrayerOverlap(
                      task.startMinutes,
                      task.durationMinutes,
                      timings
                    );

                    return (
                      <div
                        key={task.id}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData('text/mizan-task-id', task.id);
                          e.dataTransfer.effectAllowed = 'move';
                        }}
                        className={`group flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl bg-surface border transition-colors cursor-grab active:cursor-grabbing ${
                          overlap ? 'border-[var(--warn)]/60' : 'border-subtle hover:border-strong'
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <button
                            onClick={() => onToggleComplete(task)}
                            className={`mt-0.5 w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                              task.completed
                                ? 'bg-accent border-accent text-[#03150E]'
                                : 'border-strong hover:border-accent'
                            }`}
                          >
                            {task.completed && <Check size={11} strokeWidth={3} />}
                          </button>

                          <div className="min-w-0">
                            <div
                              className={`text-[13px] font-medium leading-snug ${
                                task.completed ? 'line-through text-muted' : 'text-primary'
                              }`}
                            >
                              {task.title}
                            </div>
                            <div className="flex items-center gap-2 mt-1 flex-wrap text-[11px]">
                              {task.startMinutes !== null && (
                                <span className="inline-flex items-center gap-1 text-secondary tabular-nums">
                                  <Clock size={11} />
                                  {formatMinutesToTime(task.startMinutes, lang)} ·{' '}
                                  {task.durationMinutes}
                                  {t.common.minutes}
                                </span>
                              )}
                              <span
                                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium ${meta.cls}`}
                              >
                                {meta.icon}
                                {meta.label}
                              </span>
                              {overlap && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-warn-soft text-warn text-[10px] font-medium">
                                  <AlertTriangle size={10} />
                                  {t.prayers.overlapWarning.replace(
                                    '{prayer}',
                                    t.prayers[overlap]
                                  )}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                          <button
                            onClick={() => onAdjustStartTime(task, -15)}
                            className="h-6 px-1.5 rounded bg-surface-hover text-[10.5px] text-muted hover:text-primary tabular-nums"
                            title="-15 min"
                          >
                            -15
                          </button>
                          <button
                            onClick={() => onAdjustStartTime(task, 15)}
                            className="h-6 px-1.5 rounded bg-surface-hover text-[10.5px] text-muted hover:text-primary tabular-nums"
                            title="+15 min"
                          >
                            +15
                          </button>
                          <button
                            onClick={() => onStartFocus(task)}
                            className="p-1.5 rounded-lg text-muted hover:text-accent hover:bg-accent-soft transition-colors"
                            title={t.planner.startFocus}
                          >
                            <Timer size={13} />
                          </button>
                          <button
                            onClick={() => onMoveToInbox(task)}
                            className="p-1.5 rounded-lg text-muted hover:text-primary hover:bg-surface-hover transition-colors"
                            title={t.planner.moveToInbox}
                          >
                            <Inbox size={13} />
                          </button>
                          <button
                            onClick={() => onDeleteTask(task.id)}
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
          );
        })}
      </div>
    </div>
  );
};

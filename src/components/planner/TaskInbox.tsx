import React, { useState } from 'react';
import {
  BatteryMedium,
  Check,
  GripVertical,
  Moon,
  Plus,
  Timer,
  Trash2,
  Zap,
} from 'lucide-react';
import type { EnergyLevel, Language, TaskItem } from '../../types';
import { getTranslations } from '../../i18n/translations';

interface TaskInboxProps {
  lang: Language;
  tasks: TaskItem[];
  energyFilter: EnergyLevel | 'all';
  onChangeEnergyFilter: (f: EnergyLevel | 'all') => void;
  onAddTask: (title: string, energy: EnergyLevel, duration: number) => void;
  onToggleComplete: (task: TaskItem) => void;
  onDeleteTask: (taskId: string) => void;
  onStartFocus: (task: TaskItem) => void;
  onDropToInbox: (taskId: string) => void;
}

export function getEnergyMeta(energy: EnergyLevel, lang: Language) {
  const t = getTranslations(lang);
  if (energy === 'high') {
    return {
      label: t.planner.energy.high,
      icon: <Zap size={11} />,
      cls: 'bg-warn-soft text-warn',
    };
  }
  if (energy === 'low') {
    return {
      label: t.planner.energy.low,
      icon: <Moon size={11} />,
      cls: 'bg-info-soft text-info',
    };
  }
  return {
    label: t.planner.energy.medium,
    icon: <BatteryMedium size={12} />,
    cls: 'bg-accent-soft text-accent',
  };
}

export const TaskInbox: React.FC<TaskInboxProps> = ({
  lang,
  tasks,
  energyFilter,
  onChangeEnergyFilter,
  onAddTask,
  onToggleComplete,
  onDeleteTask,
  onStartFocus,
  onDropToInbox,
}) => {
  const t = getTranslations(lang);
  const [title, setTitle] = useState('');
  const [energy, setEnergy] = useState<EnergyLevel>('medium');
  const [duration, setDuration] = useState(30);
  const [dragOver, setDragOver] = useState(false);

  const filtered =
    energyFilter === 'all' ? tasks : tasks.filter((item) => item.energy === energyFilter);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) return;
    onAddTask(clean, energy, duration);
    setTitle('');
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const taskId = e.dataTransfer.getData('text/mizan-task-id');
        if (taskId) onDropToInbox(taskId);
      }}
      className={`mizan-card p-4 flex flex-col gap-3.5 transition-colors ${
        dragOver ? 'border-accent bg-accent-soft/20' : ''
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold text-primary">{t.planner.inbox}</h2>
          <p className="text-[11.5px] text-muted">{t.planner.dragHint}</p>
        </div>
        <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-surface-hover text-secondary tabular-nums">
          {filtered.length}
        </span>
      </div>

      {/* Quick add form */}
      <form onSubmit={handleSubmit} className="space-y-2">
        <div className="flex gap-2 min-w-0">
          <input
            id="inbox-add-input"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.planner.addTaskPlaceholder}
            className="mizan-input flex-1 min-w-0 h-9 px-3 text-[13px]"
          />
          <button
            id="inbox-add-btn"
            type="submit"
            className="mizan-btn-primary h-9 px-3 inline-flex items-center justify-center shrink-0"
            title={t.common.add}
          >
            <Plus size={16} />
          </button>
        </div>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1">
            {(['high', 'medium', 'low'] as EnergyLevel[]).map((lvl) => {
              const meta = getEnergyMeta(lvl, lang);
              const selected = energy === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setEnergy(lvl)}
                  className={`h-6 px-2 rounded-md text-[11px] font-medium inline-flex items-center gap-1 border transition-colors ${
                    selected
                      ? `${meta.cls} border-current/30`
                      : 'border-subtle text-muted hover:text-primary'
                  }`}
                >
                  {meta.icon}
                  <span>{meta.label}</span>
                </button>
              );
            })}
          </div>
          <select
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            className="mizan-input h-6 px-1.5 text-[11px] tabular-nums"
          >
            {[15, 25, 30, 45, 60, 90, 120].map((m) => (
              <option key={m} value={m}>
                {m} {t.common.minutes}
              </option>
            ))}
          </select>
        </div>
      </form>

      {/* Energy Filters */}
      <div className="flex items-center gap-1 border-b border-subtle pb-2.5 overflow-x-auto">
        {(['all', 'high', 'medium', 'low'] as const).map((lvl) => (
          <button
            key={lvl}
            onClick={() => onChangeEnergyFilter(lvl)}
            className={`px-2.5 py-1 rounded-lg text-[11.5px] font-medium whitespace-nowrap transition-colors ${
              energyFilter === lvl
                ? 'bg-surface-active text-primary'
                : 'text-muted hover:text-secondary hover:bg-surface-hover'
            }`}
          >
            {t.planner.energy[lvl]}
          </button>
        ))}
      </div>

      {/* Task items */}
      <div className="space-y-2 max-h-[420px] overflow-y-auto pe-0.5">
        {filtered.length === 0 ? (
          <div className="py-8 text-center text-[12.5px] text-muted border border-dashed border-subtle rounded-xl">
            {t.planner.inboxEmpty}
          </div>
        ) : (
          filtered.map((task) => {
            const meta = getEnergyMeta(task.energy, lang);
            return (
              <div
                key={task.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/mizan-task-id', task.id);
                  e.dataTransfer.effectAllowed = 'move';
                }}
                className="group flex items-start gap-2 p-2.5 rounded-xl bg-canvas border border-subtle hover:border-strong transition-colors cursor-grab active:cursor-grabbing"
              >
                <GripVertical size={14} className="text-muted mt-0.5 shrink-0 opacity-60 group-hover:opacity-100" />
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
                <div className="flex-1 min-w-0">
                  <div
                    className={`text-[13px] leading-snug ${
                      task.completed ? 'line-through text-muted' : 'text-primary'
                    }`}
                  >
                    {task.title}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                    <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium ${meta.cls}`}>
                      {meta.icon}
                      {meta.label}
                    </span>
                    <span className="text-[10.5px] text-muted tabular-nums">
                      {task.durationMinutes} {t.common.minutes}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0">
                  <button
                    onClick={() => onStartFocus(task)}
                    className="p-1 rounded-md text-muted hover:text-accent hover:bg-accent-soft transition-colors"
                    title={t.planner.startFocus}
                  >
                    <Timer size={13} />
                  </button>
                  <button
                    onClick={() => onDeleteTask(task.id)}
                    className="p-1 rounded-md text-muted hover:text-danger hover:bg-danger-soft transition-colors"
                    title={t.common.delete}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

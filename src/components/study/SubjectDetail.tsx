import React, { useState } from 'react';
import {
  CalendarPlus,
  Edit3,
  Plus,
  Trash2,
} from 'lucide-react';
import { db } from '../../db/database';
import type {
  Language,
  StudyItem,
  StudyItemStatus,
  StudyItemType,
  SubjectItem,
} from '../../types';
import { getTranslations } from '../../i18n/translations';
import type { SubjectStats } from '../../services/studyMath';
import { uid } from '../../utils/date';

interface SubjectDetailProps {
  lang: Language;
  stats: SubjectStats;
  items: StudyItem[];
  onEditSubject: (s: SubjectItem) => void;
  onDeleteSubject: (id: string) => void;
  onScheduleToday: (subject: SubjectItem, item: StudyItem) => void;
}

const ITEM_TYPES: StudyItemType[] = ['lecture', 'chapter', 'sheet', 'revision', 'past_exam'];
const STATUS_LIST: StudyItemStatus[] = ['not_started', 'in_progress', 'completed', 'needs_review'];

export const SubjectDetail: React.FC<SubjectDetailProps> = ({
  lang,
  stats,
  items,
  onEditSubject,
  onDeleteSubject,
  onScheduleToday,
}) => {
  const t = getTranslations(lang);
  const { subject } = stats;

  const [title, setTitle] = useState('');
  const [type, setType] = useState<StudyItemType>('chapter');
  const [est, setEst] = useState(45);

  const sortedItems = [...items].sort((a, b) => a.order - b.order);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) return;
    await db.studyItems.put({
      id: uid('study'),
      subjectId: subject.id,
      title: clean,
      type,
      status: 'not_started',
      estimatedMinutes: est,
      order: items.length,
      createdAt: Date.now(),
    });
    setTitle('');
  };

  const paceMessage = () => {
    if (stats.remaining === 0) return t.study.allCaughtUp;
    if (stats.daysToExam === null) {
      return t.study.paceNoDate.replace('{remaining}', String(stats.remaining));
    }
    if (stats.daysToExam < 0) return t.study.examPassed;
    if (stats.daysToExam === 0) return t.study.examToday;
    if (stats.effectiveBuffer > 0) {
      return t.study.paceSummary
        .replace('{remaining}', String(stats.remaining))
        .replace('{days}', String(stats.daysToExam))
        .replace('{pace}', String(stats.requiredPace))
        .replace('{buffer}', String(stats.effectiveBuffer));
    }
    return t.study.paceSimple
      .replace('{remaining}', String(stats.remaining))
      .replace('{days}', String(stats.daysToExam))
      .replace('{pace}', String(stats.requiredPace));
  };

  const statusColor = (st: StudyItemStatus) => {
    if (st === 'completed') return 'bg-accent-soft text-accent border-accent';
    if (st === 'in_progress') return 'bg-info-soft text-info border-[var(--info)]/35';
    if (st === 'needs_review') return 'bg-warn-soft text-warn border-[var(--warn)]/35';
    return 'bg-canvas text-muted border-subtle';
  };

  return (
    <div className="mizan-card p-4 md:p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="text-[22px]">{subject.icon}</span>
            <h2 className="text-[18px] font-semibold text-primary">{subject.name}</h2>
          </div>
          <p className="text-[12.5px] text-secondary">{paceMessage()}</p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {stats.daysToExam !== null && stats.daysToExam >= 0 && (
            <span
              className="text-[11.5px] font-medium px-2.5 py-1 rounded-full tabular-nums"
              style={{ backgroundColor: `${subject.color}20`, color: subject.color }}
            >
              {stats.daysToExam === 0
                ? t.study.examToday
                : t.study.daysLeft.replace('{n}', String(stats.daysToExam))}
            </span>
          )}
          <button
            onClick={() => onEditSubject(subject)}
            className="mizan-btn-ghost w-8 h-8 flex items-center justify-center"
            title={t.common.edit}
          >
            <Edit3 size={14} />
          </button>
          <button
            onClick={() => onDeleteSubject(subject.id)}
            className="mizan-btn-ghost w-8 h-8 flex items-center justify-center hover:text-danger"
            title={t.common.delete}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1.5">
        <div className="h-2 rounded-full bg-surface-active overflow-hidden">
          <div
            className="h-full rounded-full transition-[width] duration-300"
            style={{ width: `${stats.progressPercent}%`, backgroundColor: subject.color }}
          />
        </div>
        <div className="flex items-center justify-between text-[11.5px] text-muted tabular-nums">
          <span>
            {stats.completed}/{stats.total} {t.study.statuses.completed}
          </span>
          <span>{stats.progressPercent}%</span>
        </div>
      </div>

      {/* Add Syllabus Item Form */}
      <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t.study.itemTitle}
          className="mizan-input flex-1 h-9 px-3 text-[13px]"
        />
        <div className="flex items-center gap-2">
          <select
            value={type}
            onChange={(e) => setType(e.target.value as StudyItemType)}
            className="mizan-input h-9 px-2 text-[12px]"
          >
            {ITEM_TYPES.map((tp) => (
              <option key={tp} value={tp}>
                {t.study.types[tp]}
              </option>
            ))}
          </select>
          <select
            value={est}
            onChange={(e) => setEst(Number(e.target.value))}
            className="mizan-input h-9 px-2 text-[12px] tabular-nums"
          >
            {[20, 30, 45, 60, 90, 120].map((m) => (
              <option key={m} value={m}>
                {m}{t.common.minutes}
              </option>
            ))}
          </select>
          <button type="submit" className="mizan-btn-primary h-9 px-3 inline-flex items-center gap-1 text-[12.5px]">
            <Plus size={14} />
            <span className="hidden sm:inline">{t.common.add}</span>
          </button>
        </div>
      </form>

      {/* Items List */}
      <div className="space-y-2">
        {sortedItems.length === 0 ? (
          <div className="py-6 text-center text-[12.5px] text-muted border border-dashed border-subtle rounded-xl">
            {t.common.empty}
          </div>
        ) : (
          sortedItems.map((item) => (
            <div
              key={item.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl bg-canvas border border-subtle hover:border-strong transition-colors"
            >
              <div className="min-w-0 space-y-1">
                <div
                  className={`text-[13.5px] font-medium ${
                    item.status === 'completed' ? 'line-through text-muted' : 'text-primary'
                  }`}
                >
                  {item.title}
                </div>
                <div className="flex items-center gap-2 text-[11px] text-muted flex-wrap">
                  <span className="px-1.5 py-0.5 rounded bg-surface-hover text-secondary">
                    {t.study.types[item.type]}
                  </span>
                  <span className="tabular-nums">
                    {item.estimatedMinutes} {t.common.minutes}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <select
                  value={item.status}
                  onChange={(e) =>
                    db.studyItems.update(item.id, {
                      status: e.target.value as StudyItemStatus,
                    })
                  }
                  className={`h-7 px-2 rounded-lg text-[11.5px] font-medium border outline-none cursor-pointer ${statusColor(
                    item.status
                  )}`}
                >
                  {STATUS_LIST.map((st) => (
                    <option key={st} value={st}>
                      {t.study.statuses[st]}
                    </option>
                  ))}
                </select>

                {item.status !== 'completed' && (
                  <button
                    onClick={() => onScheduleToday(subject, item)}
                    className="h-7 px-2.5 rounded-lg border border-subtle hover:border-accent hover:bg-accent-soft hover:text-accent text-secondary text-[11.5px] font-medium inline-flex items-center gap-1 transition-colors"
                    title={t.study.scheduleToday}
                  >
                    <CalendarPlus size={12} />
                    <span className="hidden md:inline">{t.study.scheduleToday}</span>
                  </button>
                )}

                <button
                  onClick={() => db.studyItems.delete(item.id)}
                  className="p-1.5 rounded-lg text-muted hover:text-danger hover:bg-danger-soft transition-colors"
                  title={t.common.delete}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

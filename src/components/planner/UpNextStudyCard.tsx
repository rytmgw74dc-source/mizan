import React from 'react';
import { ArrowUpRight, BookOpen, CalendarPlus, CheckCircle2 } from 'lucide-react';
import type { Language, StudyItem, SubjectItem } from '../../types';
import { getTranslations } from '../../i18n/translations';

interface UpNextStudyCardProps {
  lang: Language;
  urgentNext: { subject: SubjectItem; item: StudyItem; daysToExam: number | null } | null;
  onScheduleToday: (subject: SubjectItem, item: StudyItem) => void;
  onGoToStudy: () => void;
}

export const UpNextStudyCard: React.FC<UpNextStudyCardProps> = ({
  lang,
  urgentNext,
  onScheduleToday,
  onGoToStudy,
}) => {
  const t = getTranslations(lang);

  return (
    <div className="mizan-card p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-start gap-3 min-w-0">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-[16px] border border-subtle bg-canvas"
          style={urgentNext ? { borderColor: `${urgentNext.subject.color}44` } : undefined}
        >
          {urgentNext ? urgentNext.subject.icon : <BookOpen size={16} className="text-accent" />}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] font-medium text-muted">
            <span>{t.planner.upNextStudy}</span>
            {urgentNext && (
              <>
                <span>•</span>
                <span className="truncate" style={{ color: urgentNext.subject.color }}>
                  {urgentNext.subject.name}
                </span>
                {urgentNext.daysToExam !== null && urgentNext.daysToExam >= 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-surface-hover text-secondary tabular-nums">
                    {urgentNext.daysToExam === 0
                      ? t.study.examToday
                      : t.study.daysLeft.replace('{n}', String(urgentNext.daysToExam))}
                  </span>
                )}
              </>
            )}
          </div>
          {urgentNext ? (
            <div className="text-[14px] font-medium text-primary truncate mt-0.5">
              {urgentNext.item.title}
            </div>
          ) : (
            <div className="text-[13.5px] text-secondary mt-0.5 flex items-center gap-1.5">
              <CheckCircle2 size={14} className="text-accent" />
              <span>{t.planner.noPendingStudy}</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {urgentNext && (
          <button
            onClick={() => onScheduleToday(urgentNext.subject, urgentNext.item)}
            className="h-8 px-3 rounded-lg bg-accent-soft text-accent border border-accent text-[12px] font-medium inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity"
          >
            <CalendarPlus size={13} />
            <span>{t.planner.scheduleToday}</span>
          </button>
        )}
        <button
          onClick={onGoToStudy}
          className="h-8 px-2.5 rounded-lg border border-subtle text-secondary hover:text-primary hover:bg-surface-hover text-[12px] inline-flex items-center gap-1 transition-colors"
        >
          <span>{t.nav.study}</span>
          <ArrowUpRight size={13} />
        </button>
      </div>
    </div>
  );
};

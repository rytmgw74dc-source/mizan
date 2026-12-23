import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { db } from '../../db/database';
import type { Language, StudyItem, SubjectItem } from '../../types';
import { getTranslations } from '../../i18n/translations';
import { calculateGlobalStudySummary } from '../../services/studyMath';
import { uid } from '../../utils/date';
import { WhatsLeftBanner } from './WhatsLeftBanner';
import { SubjectDetail } from './SubjectDetail';
import { SubjectModal } from './SubjectModal';

interface StudyViewProps {
  lang: Language;
  todayKey: string;
  onAskAiWhatsLeft: () => void;
  onNotify: (msg: string) => void;
}

export const StudyView: React.FC<StudyViewProps> = ({
  lang,
  todayKey,
  onAskAiWhatsLeft,
  onNotify,
}) => {
  const t = getTranslations(lang);
  const subjects = useLiveQuery(() => db.subjects.orderBy('createdAt').toArray(), [], []);
  const studyItems = useLiveQuery(() => db.studyItems.toArray(), [], []);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<SubjectItem | null>(null);

  const summary = useMemo(
    () => calculateGlobalStudySummary(subjects, studyItems),
    [subjects, studyItems]
  );

  const activeStats =
    summary.perSubject.find((s) => s.subject.id === selectedId) ||
    summary.perSubject[0] ||
    null;

  const handleSaveSubject = async (subj: SubjectItem) => {
    await db.subjects.put(subj);
    setSelectedId(subj.id);
  };

  const handleDeleteSubject = async (id: string) => {
    await db.studyItems.where('subjectId').equals(id).delete();
    await db.subjects.delete(id);
    if (selectedId === id) setSelectedId(null);
  };

  const handleScheduleToday = async (subject: SubjectItem, item: StudyItem) => {
    const todayCount = await db.tasks.where('date').equals(todayKey).count();
    await db.tasks.put({
      id: uid('task'),
      title: `${subject.icon} ${item.title}`,
      date: todayKey,
      completed: false,
      energy: 'high',
      durationMinutes: item.estimatedMinutes || 45,
      periodId: null,
      startMinutes: null,
      subjectId: subject.id,
      studyItemId: item.id,
      order: todayCount,
      createdAt: Date.now(),
    });
    onNotify(t.study.scheduledToast);
  };

  return (
    <div className="space-y-4 animate-fade-up">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-[20px] md:text-[22px] font-semibold tracking-tight text-primary">
          {t.study.title}
        </h1>
        <button
          id="btn-add-subject"
          onClick={() => {
            setEditingSubject(null);
            setModalOpen(true);
          }}
          className="mizan-btn-primary h-9 px-3.5 text-[13px] inline-flex items-center gap-1.5"
        >
          <Plus size={15} />
          <span>{t.study.addSubject}</span>
        </button>
      </div>

      <WhatsLeftBanner
        lang={lang}
        totalRemaining={summary.totalRemaining}
        totalItems={summary.totalItems}
        globalProgress={summary.globalProgress}
        totalDailyPace={summary.totalDailyPace}
        subjectCount={subjects.length}
        onAskAiWhatsLeft={onAskAiWhatsLeft}
      />

      {subjects.length === 0 ? (
        <div className="mizan-card py-12 px-4 text-center text-[13.5px] text-muted">
          {t.study.noSubjects}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Subjects list */}
          <div className="lg:col-span-4 space-y-2.5">
            {summary.perSubject.map((s) => {
              const isSelected = activeStats?.subject.id === s.subject.id;
              return (
                <button
                  key={s.subject.id}
                  onClick={() => setSelectedId(s.subject.id)}
                  className={`w-full text-start p-3.5 rounded-2xl border transition-all space-y-2.5 ${
                    isSelected
                      ? 'bg-surface border-accent'
                      : 'bg-surface border-subtle hover:border-strong'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[19px] shrink-0">{s.subject.icon}</span>
                      <div className="min-w-0">
                        <div className="text-[14px] font-semibold text-primary truncate">
                          {s.subject.name}
                        </div>
                        <div className="text-[11px] text-muted tabular-nums">
                          {s.daysToExam !== null
                            ? s.daysToExam === 0
                              ? t.study.examToday
                              : s.daysToExam > 0
                                ? t.study.daysLeft.replace('{n}', String(s.daysToExam))
                                : t.study.examPassed
                            : t.study.noExamDate}
                        </div>
                      </div>
                    </div>
                    <span className="text-[11.5px] font-semibold px-2 py-0.5 rounded-full bg-canvas border border-subtle text-primary tabular-nums shrink-0">
                      {s.remaining}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="h-1.5 rounded-full bg-surface-active overflow-hidden">
                      <div
                        className="h-full rounded-full transition-[width] duration-300"
                        style={{ width: `${s.progressPercent}%`, backgroundColor: s.subject.color }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10.5px] text-muted tabular-nums">
                      <span>{s.progressPercent}%</span>
                      {s.requiredPace !== null && (
                        <span style={{ color: s.subject.color }}>
                          {s.requiredPace} {t.study.itemPerDay}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Subject Detail */}
          <div className="lg:col-span-8">
            {activeStats && (
              <SubjectDetail
                lang={lang}
                stats={activeStats}
                items={studyItems.filter((i) => i.subjectId === activeStats.subject.id)}
                onEditSubject={(subj) => {
                  setEditingSubject(subj);
                  setModalOpen(true);
                }}
                onDeleteSubject={handleDeleteSubject}
                onScheduleToday={handleScheduleToday}
              />
            )}
          </div>
        </div>
      )}

      {modalOpen && (
        <SubjectModal
          lang={lang}
          initial={editingSubject}
          onSave={handleSaveSubject}
          onClose={() => setModalOpen(false)}
        />
      )}
    </div>
  );
};

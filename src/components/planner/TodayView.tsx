import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/database';
import type {
  EnergyLevel,
  Language,
  PrayerLog,
  PrayerName,
  PrayerPeriodId,
  PrayerTimings,
  StudyItem,
  SubjectItem,
  TaskItem,
} from '../../types';
import { calculateGlobalStudySummary } from '../../services/studyMath';
import { uid } from '../../utils/date';
import { HeroPrayerBar } from './HeroPrayerBar';
import { UpNextStudyCard } from './UpNextStudyCard';
import { TaskInbox } from './TaskInbox';
import { PrayerTimeline } from './PrayerTimeline';

interface TodayViewProps {
  lang: Language;
  todayKey: string;
  timings: PrayerTimings;
  prayerLog: PrayerLog | null;
  hijriDateAr: string;
  hijriDateEn: string;
  locationLabel: string;
  source: 'network' | 'cache' | 'fallback';
  loading: boolean;
  nextPrayer: PrayerName;
  secondsRemaining: number;
  minutesToNext: number;
  isPrePrayerAlert: boolean;
  currentPeriod: PrayerPeriodId;
  onRefreshPrayers: () => void;
  onStartFocus: (task: TaskItem) => void;
  onGoToStudy: () => void;
  onNotify: (msg: string) => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  lang,
  todayKey,
  timings,
  prayerLog,
  hijriDateAr,
  hijriDateEn,
  locationLabel,
  source,
  loading,
  nextPrayer,
  secondsRemaining,
  minutesToNext,
  isPrePrayerAlert,
  currentPeriod,
  onRefreshPrayers,
  onStartFocus,
  onGoToStudy,
  onNotify,
}) => {
  const [energyFilter, setEnergyFilter] = useState<EnergyLevel | 'all'>('all');

  const todayTasks = useLiveQuery(
    () => db.tasks.where('date').equals(todayKey).sortBy('order'),
    [todayKey],
    []
  );
  const subjects = useLiveQuery(() => db.subjects.toArray(), [], []);
  const studyItems = useLiveQuery(() => db.studyItems.toArray(), [], []);

  const inboxTasks = useMemo(
    () => todayTasks.filter((t) => t.periodId === null),
    [todayTasks]
  );
  const scheduledTasks = useMemo(
    () => todayTasks.filter((t) => t.periodId !== null),
    [todayTasks]
  );

  const studySummary = useMemo(
    () => calculateGlobalStudySummary(subjects, studyItems),
    [subjects, studyItems]
  );

  const handleAddTask = async (title: string, energy: EnergyLevel, durationMinutes: number) => {
    await db.tasks.put({
      id: uid('task'),
      title,
      date: todayKey,
      completed: false,
      energy,
      durationMinutes,
      periodId: null,
      startMinutes: null,
      order: todayTasks.length,
      createdAt: Date.now(),
    });
  };

  const handleToggleComplete = async (task: TaskItem) => {
    await db.tasks.update(task.id, { completed: !task.completed });
  };

  const handleDeleteTask = async (taskId: string) => {
    await db.tasks.delete(taskId);
  };

  const handleScheduleTask = async (
    taskId: string,
    periodId: PrayerPeriodId,
    startMinutes: number
  ) => {
    await db.tasks.update(taskId, { periodId, startMinutes });
  };

  const handleMoveToInbox = async (task: TaskItem) => {
    await db.tasks.update(task.id, { periodId: null, startMinutes: null });
  };

  const handleDropToInbox = async (taskId: string) => {
    await db.tasks.update(taskId, { periodId: null, startMinutes: null });
  };

  const handleAdjustStartTime = async (task: TaskItem, delta: number) => {
    const base = task.startMinutes ?? 8 * 60;
    const next = Math.max(0, Math.min(23 * 60 + 45, base + delta));
    await db.tasks.update(task.id, { startMinutes: next });
  };

  const handleScheduleStudyItem = async (subject: SubjectItem, item: StudyItem) => {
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
      order: todayTasks.length,
      createdAt: Date.now(),
    });
    onNotify(lang === 'ar' ? 'أُضيف إلى صندوق اليوم' : "Added to Today's Inbox");
  };

  return (
    <div className="space-y-4 animate-fade-up">
      <HeroPrayerBar
        lang={lang}
        todayKey={todayKey}
        timings={timings}
        prayerLog={prayerLog}
        hijriDateAr={hijriDateAr}
        hijriDateEn={hijriDateEn}
        locationLabel={locationLabel}
        source={source}
        loading={loading}
        nextPrayer={nextPrayer}
        secondsRemaining={secondsRemaining}
        minutesToNext={minutesToNext}
        isPrePrayerAlert={isPrePrayerAlert}
        onRefresh={onRefreshPrayers}
      />

      <UpNextStudyCard
        lang={lang}
        urgentNext={studySummary.urgentNext}
        onScheduleToday={handleScheduleStudyItem}
        onGoToStudy={onGoToStudy}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-5 xl:col-span-4 min-w-0">
          <TaskInbox
            lang={lang}
            tasks={inboxTasks}
            energyFilter={energyFilter}
            onChangeEnergyFilter={setEnergyFilter}
            onAddTask={handleAddTask}
            onToggleComplete={handleToggleComplete}
            onDeleteTask={handleDeleteTask}
            onStartFocus={onStartFocus}
            onDropToInbox={handleDropToInbox}
          />
        </div>
        <div className="lg:col-span-7 xl:col-span-8 min-w-0">
          <PrayerTimeline
            lang={lang}
            timings={timings}
            currentPeriod={currentPeriod}
            tasks={scheduledTasks}
            energyFilter={energyFilter}
            onScheduleTask={handleScheduleTask}
            onMoveToInbox={handleMoveToInbox}
            onToggleComplete={handleToggleComplete}
            onDeleteTask={handleDeleteTask}
            onStartFocus={onStartFocus}
            onAdjustStartTime={handleAdjustStartTime}
          />
        </div>
      </div>
    </div>
  );
};

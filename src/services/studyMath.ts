import type { StudyItem, SubjectItem } from '../types';
import { diffDays, getTodayKey } from '../utils/date';

export interface SubjectStats {
  subject: SubjectItem;
  total: number;
  completed: number;
  remaining: number;
  needsReview: number;
  inProgress: number;
  progressPercent: number;
  daysToExam: number | null;
  effectiveDays: number | null;
  requiredPace: number | null;
  effectiveBuffer: number;
  totalRemainingMinutes: number;
  nextItem: StudyItem | null;
}

export function calculateSubjectStats(
  subject: SubjectItem,
  items: StudyItem[],
  todayKey = getTodayKey()
): SubjectStats {
  const sorted = [...items].sort((a, b) => a.order - b.order);
  const total = sorted.length;
  const completed = sorted.filter((i) => i.status === 'completed').length;
  const needsReview = sorted.filter((i) => i.status === 'needs_review').length;
  const inProgress = sorted.filter((i) => i.status === 'in_progress').length;
  const remainingItems = sorted.filter((i) => i.status !== 'completed');
  const remaining = remainingItems.length;
  const progressPercent = total > 0 ? Math.round((completed / total) * 100) : 0;
  const totalRemainingMinutes = remainingItems.reduce(
    (sum, i) => sum + (i.estimatedMinutes || 30),
    0
  );

  // Pick most urgent next item: in_progress first, then needs_review, then not_started
  const nextItem =
    remainingItems.find((i) => i.status === 'in_progress') ||
    remainingItems.find((i) => i.status === 'needs_review') ||
    remainingItems[0] ||
    null;

  let daysToExam: number | null = null;
  let effectiveDays: number | null = null;
  let requiredPace: number | null = null;
  let effectiveBuffer = 0;

  if (subject.examDate) {
    daysToExam = diffDays(todayKey, subject.examDate);
    if (remaining > 0 && daysToExam > 0) {
      const requestedBuffer = Math.max(0, subject.revisionBufferDays || 0);
      if (daysToExam > requestedBuffer) {
        effectiveBuffer = requestedBuffer;
        effectiveDays = daysToExam - requestedBuffer;
      } else {
        effectiveBuffer = 0;
        effectiveDays = daysToExam;
      }
      requiredPace = Math.ceil(remaining / Math.max(1, effectiveDays));
    } else if (remaining > 0 && daysToExam === 0) {
      effectiveDays = 1;
      requiredPace = remaining;
    }
  }

  return {
    subject,
    total,
    completed,
    remaining,
    needsReview,
    inProgress,
    progressPercent,
    daysToExam,
    effectiveDays,
    requiredPace,
    effectiveBuffer,
    totalRemainingMinutes,
    nextItem,
  };
}

export function calculateGlobalStudySummary(
  subjects: SubjectItem[],
  allItems: StudyItem[]
): {
  perSubject: SubjectStats[];
  totalRemaining: number;
  totalItems: number;
  totalCompleted: number;
  globalProgress: number;
  totalDailyPace: number;
  urgentNext: { subject: SubjectItem; item: StudyItem; daysToExam: number | null } | null;
} {
  const perSubject = subjects.map((s) =>
    calculateSubjectStats(
      s,
      allItems.filter((i) => i.subjectId === s.id)
    )
  );

  const totalRemaining = perSubject.reduce((sum, s) => sum + s.remaining, 0);
  const totalItems = perSubject.reduce((sum, s) => sum + s.total, 0);
  const totalCompleted = perSubject.reduce((sum, s) => sum + s.completed, 0);
  const globalProgress = totalItems > 0 ? Math.round((totalCompleted / totalItems) * 100) : 0;
  const totalDailyPace = perSubject.reduce((sum, s) => sum + (s.requiredPace || 0), 0);

  // Sort subjects by closest upcoming exam with remaining items
  const candidates = perSubject
    .filter((s) => s.nextItem !== null)
    .sort((a, b) => {
      const da = a.daysToExam !== null && a.daysToExam >= 0 ? a.daysToExam : 9999;
      const db = b.daysToExam !== null && b.daysToExam >= 0 ? b.daysToExam : 9999;
      return da - db;
    });

  const top = candidates[0];
  const urgentNext =
    top && top.nextItem
      ? { subject: top.subject, item: top.nextItem, daysToExam: top.daysToExam }
      : null;

  return {
    perSubject,
    totalRemaining,
    totalItems,
    totalCompleted,
    globalProgress,
    totalDailyPace,
    urgentNext,
  };
}

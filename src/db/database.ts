import Dexie, { type Table } from 'dexie';
import type {
  ChatMessage,
  HabitItem,
  HabitLog,
  NotePage,
  NoteSpace,
  PrayerCacheEntry,
  PrayerLog,
  QadaState,
  StudyItem,
  SubjectItem,
  TaskItem,
} from '../types';

export class MizanDB extends Dexie {
  tasks!: Table<TaskItem, string>;
  prayerLogs!: Table<PrayerLog, string>;
  qadaState!: Table<QadaState, string>;
  prayerCache!: Table<PrayerCacheEntry, string>;
  habits!: Table<HabitItem, string>;
  habitLogs!: Table<HabitLog, string>;
  subjects!: Table<SubjectItem, string>;
  studyItems!: Table<StudyItem, string>;
  spaces!: Table<NoteSpace, string>;
  notes!: Table<NotePage, string>;
  chatMessages!: Table<ChatMessage, string>;

  constructor() {
    super('MizanDB');
    this.version(1).stores({
      tasks: 'id, date, completed, periodId, startMinutes, energy, subjectId, studyItemId, order, createdAt',
      prayerLogs: 'date',
      qadaState: 'id',
      prayerCache: 'key, date, fetchedAt',
      habits: 'id, order, archived, createdAt',
      habitLogs: 'id, habitId, date, status',
      subjects: 'id, examDate, createdAt',
      studyItems: 'id, subjectId, type, status, order, createdAt',
      spaces: 'id, order',
      notes: 'id, spaceId, date, isDailyScratchpad, updatedAt, createdAt',
      chatMessages: 'id, role, createdAt',
    });
  }
}

export const db = new MizanDB();

export function createEmptyPrayerLog(date: string): PrayerLog {
  return {
    date,
    fajr: 'none',
    dhuhr: 'none',
    asr: 'none',
    maghrib: 'none',
    isha: 'none',
    sunnah: false,
    witr: false,
    azkarMorning: false,
    azkarEvening: false,
    quranPages: 0,
  };
}

export async function ensureQadaState(): Promise<QadaState> {
  const existing = await db.qadaState.get('global');
  if (existing) return existing;
  const fresh: QadaState = {
    id: 'global',
    fajr: 0,
    dhuhr: 0,
    asr: 0,
    maghrib: 0,
    isha: 0,
    clearedTotal: 0,
  };
  await db.qadaState.put(fresh);
  return fresh;
}

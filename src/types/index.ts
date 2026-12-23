export type ThemeMode = 'amoled' | 'soft-dark' | 'paper';
export type Language = 'ar' | 'en';
export type AppView = 'today' | 'habits' | 'study' | 'notes' | 'settings';

export type EnergyLevel = 'high' | 'medium' | 'low';

export type PrayerName = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type PrayerTimeKey = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type PrayerStatus = 'none' | 'ontime' | 'late' | 'missed';
export type PrayerPeriodId = 'fajr_dhuhr' | 'dhuhr_asr' | 'asr_maghrib' | 'maghrib_isha' | 'after_isha';

export interface PrayerTimings {
  fajr: string;    // "HH:MM" 24h
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
}

export interface PrayerCacheEntry {
  key: string;
  date: string;
  timings: PrayerTimings;
  hijriDateAr: string;
  hijriDateEn: string;
  gregorianLabel: string;
  locationLabel: string;
  method: number;
  fetchedAt: number;
}

export interface PrayerLog {
  date: string; // primary key YYYY-MM-DD
  fajr: PrayerStatus;
  dhuhr: PrayerStatus;
  asr: PrayerStatus;
  maghrib: PrayerStatus;
  isha: PrayerStatus;
  sunnah: boolean;
  witr: boolean;
  azkarMorning: boolean;
  azkarEvening: boolean;
  quranPages: number;
}

export interface QadaState {
  id: 'global';
  fajr: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
  clearedTotal: number;
}

export interface TaskItem {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  completed: boolean;
  energy: EnergyLevel;
  durationMinutes: number;
  periodId: PrayerPeriodId | null; // null = Inbox (unscheduled)
  startMinutes: number | null;     // minutes from midnight if time-blocked
  subjectId?: string;
  studyItemId?: string;
  notes?: string;
  order: number;
  createdAt: number;
}

export type HabitFrequency = 'daily' | 'specific_days' | 'times_per_week';
export type HabitLogStatus = 'done' | 'freeze' | 'skipped';

export interface HabitItem {
  id: string;
  title: string;
  icon: string;
  color: string;
  frequency: HabitFrequency;
  targetDays: number[];     // 0=Sun..6=Sat (for specific_days)
  targetPerWeek: number;    // for times_per_week
  freezesRemaining: number;
  order: number;
  archived: boolean;
  createdAt: number;
}

export interface HabitLog {
  id: string; // `${habitId}_${date}`
  habitId: string;
  date: string;
  status: HabitLogStatus;
}

export interface SubjectItem {
  id: string;
  name: string;
  icon: string;
  color: string;
  examDate: string | null; // YYYY-MM-DD
  revisionBufferDays: number;
  createdAt: number;
}

export type StudyItemType = 'lecture' | 'chapter' | 'sheet' | 'revision' | 'past_exam';
export type StudyItemStatus = 'not_started' | 'in_progress' | 'completed' | 'needs_review';

export interface StudyItem {
  id: string;
  subjectId: string;
  title: string;
  type: StudyItemType;
  status: StudyItemStatus;
  estimatedMinutes: number;
  notes?: string;
  order: number;
  createdAt: number;
}

export interface NoteSpace {
  id: string;
  name: string;
  icon: string;
  order: number;
}

export interface NotePage {
  id: string;
  spaceId: string;
  title: string;
  icon: string;
  content: string;
  date?: string; // for daily scratchpad YYYY-MM-DD
  isDailyScratchpad: boolean;
  updatedAt: number;
  createdAt: number;
}

export type GeminiActionType = 'add_task' | 'schedule_task' | 'add_study_item';

export interface GeminiSuggestedAction {
  id: string;
  type: GeminiActionType;
  title: string;
  energy?: EnergyLevel;
  durationMinutes?: number;
  periodId?: PrayerPeriodId;
  startMinutes?: number;
  subjectName?: string;
  studyType?: StudyItemType;
  applied?: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  actions?: GeminiSuggestedAction[];
  createdAt: number;
}

export interface PrayerLocationSettings {
  mode: 'auto' | 'manual';
  city: string;
  country: string;
  lat: number | null;
  lng: number | null;
  method: number; // 5 = Egyptian General Authority of Survey
  label: string;
}

export interface AppSettings {
  theme: ThemeMode;
  language: Language;
  geminiApiKey: string;
  geminiModel: string;
  prePrayerAlertMinutes: number;
  prayerLocation: PrayerLocationSettings;
  sidebarCollapsed: boolean;
  hasSeededDemo: boolean;
  lastShutdownDate?: string;
}

import type {
  GeminiSuggestedAction,
  HabitItem,
  HabitLog,
  Language,
  NotePage,
  PrayerLog,
  PrayerName,
  PrayerTimings,
  QadaState,
  StudyItem,
  SubjectItem,
  TaskItem,
} from '../types';
import { calculateGlobalStudySummary } from './studyMath';
import { formatMinutesToTime, getTodayKey, uid } from '../utils/date';
import { getNextPrayerInfo } from './prayerApi';

export interface MizanContextSnapshot {
  lang: Language;
  timings: PrayerTimings;
  prayerLog: PrayerLog | null;
  qadaState: QadaState | null;
  tasks: TaskItem[];
  habits: HabitItem[];
  habitLogs: HabitLog[];
  subjects: SubjectItem[];
  studyItems: StudyItem[];
  activeNote: NotePage | null;
  includeNote: boolean;
}

export function buildSystemContext(ctx: MizanContextSnapshot): string {
  const now = new Date();
  const today = getTodayKey(now);
  const nextInfo = getNextPrayerInfo(ctx.timings, now);
  const minsLeft = Math.round(nextInfo.secondsRemaining / 60);
  const studySummary = calculateGlobalStudySummary(ctx.subjects, ctx.studyItems);

  const scheduledTasks = ctx.tasks.filter((t) => t.periodId !== null);
  const inboxTasks = ctx.tasks.filter((t) => t.periodId === null);

  const prayerNames: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  const prayerSummary = prayerNames
    .map((p) => `${p}: ${ctx.prayerLog?.[p] || 'none'} (${ctx.timings[p]})`)
    .join(', ');

  const qadaTotal = ctx.qadaState
    ? ctx.qadaState.fajr +
      ctx.qadaState.dhuhr +
      ctx.qadaState.asr +
      ctx.qadaState.maghrib +
      ctx.qadaState.isha
    : 0;

  const doneHabits = ctx.habits.filter((h) =>
    ctx.habitLogs.some((l) => l.habitId === h.id && l.date === today && l.status === 'done')
  ).length;

  const studyLines = studySummary.perSubject.map((s) => {
    const remainingNames = ctx.studyItems
      .filter((i) => i.subjectId === s.subject.id && i.status !== 'completed')
      .map((i) => `${i.title} [${i.type}, ${i.status}, ${i.estimatedMinutes}m]`)
      .join('; ');
    return `- ${s.subject.name}: ${s.remaining}/${s.total} remaining | exam in ${
      s.daysToExam !== null ? `${s.daysToExam} days` : 'no date'
    } | pace ${s.requiredPace ?? 'N/A'}/day | items: ${remainingNames || 'none'}`;
  });

  const noteSection =
    ctx.includeNote && ctx.activeNote
      ? `\nCURRENTLY OPEN NOTE ("${ctx.activeNote.title}"):\n${ctx.activeNote.content.slice(0, 3000)}\n`
      : '';

  return `You are Mizan AI (مساعد ميزان), a warm, grounded, minimalist Islamic personal productivity & study copilot built into the Mizan app.
Respond concisely in ${ctx.lang === 'ar' ? 'Arabic (warm, natural, encouraging Egyptian/MSA blend)' : 'English (warm, clear, concise)'}.
Never guilt-trip the user. Respect prayer times as calm anchors for the day.

LIVE USER SNAPSHOT (${today}, local time ${now.toTimeString().slice(0, 5)}):
- Next prayer: ${nextInfo.nextPrayer} at ${nextInfo.nextTime} (in ${minsLeft} minutes). Current window: ${nextInfo.currentPeriod}.
- Prayers today: ${prayerSummary}
- Qada backlog: ${qadaTotal} | Azkar morning: ${ctx.prayerLog?.azkarMorning ? 'yes' : 'no'}, evening: ${ctx.prayerLog?.azkarEvening ? 'yes' : 'no'} | Quran pages: ${ctx.prayerLog?.quranPages || 0}
- Habits today: ${doneHabits}/${ctx.habits.length} completed
- Scheduled tasks today (${scheduledTasks.length}):
${scheduledTasks.map((t) => `  • [${t.completed ? 'DONE' : 'TODO'}] ${t.title} (${t.energy}, ${t.durationMinutes}m, window=${t.periodId}${t.startMinutes !== null ? ` @ ${formatMinutesToTime(t.startMinutes, 'en')}` : ''})`).join('\n') || '  • none'}
- Inbox tasks (${inboxTasks.length}):
${inboxTasks.map((t) => `  • [${t.completed ? 'DONE' : 'TODO'}] ${t.title} (${t.energy}, ${t.durationMinutes}m)`).join('\n') || '  • none'}
- Study backlog ("What's Left"): ${studySummary.totalRemaining} remaining across ${ctx.subjects.length} subjects
${studyLines.join('\n') || '- no subjects yet'}
${noteSection}
ACTIONABLE CARDS FORMAT:
Whenever you suggest concrete tasks, a time-blocked schedule, or 15-minute breakdown steps that the user can add to Today's Plan, append EXACTLY ONE fenced code block at the very end using language tag \`mizan-actions\` containing a valid JSON array of objects with this schema:
\`\`\`mizan-actions
[
  {
    "type": "schedule_task",
    "title": "Concise task title",
    "energy": "high",
    "durationMinutes": 45,
    "periodId": "dhuhr_asr",
    "startMinutes": 780
  }
]
\`\`\`
Valid \`type\`: "add_task" (inbox) or "schedule_task" (placed on timeline).
Valid \`energy\`: "high" | "medium" | "low".
Valid \`periodId\`: "fajr_dhuhr" | "dhuhr_asr" | "asr_maghrib" | "maghrib_isha" | "after_isha".
Only include the \`mizan-actions\` block when actionable tasks/schedules are actually recommended.`;
}

export function parseGeminiResponse(rawText: string): {
  cleanText: string;
  actions: GeminiSuggestedAction[];
} {
  const regex = /```mizan-actions\s*([\s\S]*?)```/i;
  const match = rawText.match(regex);
  if (!match) {
    return { cleanText: rawText.trim(), actions: [] };
  }

  const cleanText = rawText.replace(regex, '').trim();
  try {
    const parsed = JSON.parse(match[1].trim());
    if (!Array.isArray(parsed)) return { cleanText, actions: [] };
    const actions: GeminiSuggestedAction[] = parsed
      .filter((item) => item && typeof item.title === 'string' && item.title.trim())
      .map((item) => ({
        id: uid('act'),
        type: item.type === 'schedule_task' ? 'schedule_task' : 'add_task',
        title: String(item.title).trim(),
        energy:
          item.energy === 'high' || item.energy === 'medium' || item.energy === 'low'
            ? item.energy
            : 'medium',
        durationMinutes:
          typeof item.durationMinutes === 'number' && item.durationMinutes >= 5
            ? Math.min(240, Math.round(item.durationMinutes))
            : 30,
        periodId: [
          'fajr_dhuhr',
          'dhuhr_asr',
          'asr_maghrib',
          'maghrib_isha',
          'after_isha',
        ].includes(item.periodId)
          ? item.periodId
          : undefined,
        startMinutes:
          typeof item.startMinutes === 'number' && item.startMinutes >= 0 && item.startMinutes < 1440
            ? Math.round(item.startMinutes)
            : undefined,
        applied: false,
      }));
    return { cleanText, actions };
  } catch {
    return { cleanText, actions: [] };
  }
}

export async function sendGeminiMessage(params: {
  apiKey: string;
  model: string;
  userMessage: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  context: MizanContextSnapshot;
}): Promise<{ text: string; actions: GeminiSuggestedAction[] }> {
  const { apiKey, model, userMessage, history, context } = params;
  const cleanKey = apiKey.trim();
  const cleanModel = (model || 'gemini-2.5-flash').trim();

  if (!cleanKey) {
    throw new Error('NO_API_KEY');
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    cleanModel
  )}:generateContent`;

  const systemInstruction = buildSystemContext(context);

  const contents = [
    ...history.slice(-8).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    })),
    {
      role: 'user',
      parts: [{ text: userMessage }],
    },
  ];

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': cleanKey,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemInstruction }],
      },
      contents,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 1400,
      },
    }),
  });

  if (!response.ok) {
    let errMsg = `HTTP ${response.status}`;
    try {
      const errJson = await response.json();
      errMsg = errJson?.error?.message || errMsg;
    } catch {
      // ignore parse failure
    }
    throw new Error(errMsg);
  }

  const json = await response.json();
  const rawText =
    json?.candidates?.[0]?.content?.parts
      ?.map((p: { text?: string }) => p.text || '')
      .join('\n') || '';

  if (!rawText) {
    throw new Error('Empty response from Gemini');
  }

  const parsed = parseGeminiResponse(rawText);
  return { text: parsed.cleanText, actions: parsed.actions };
}

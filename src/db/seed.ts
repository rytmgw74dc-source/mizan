import { db, createEmptyPrayerLog, ensureQadaState } from './database';
import { addDaysKey, getTodayKey } from '../utils/date';
import type { Language } from '../types';

export async function seedDemoData(lang: Language = 'ar'): Promise<void> {
  const today = getTodayKey();
  const isAr = lang === 'ar';

  await db.transaction(
    'rw',
    [
      db.tasks,
      db.prayerLogs,
      db.qadaState,
      db.habits,
      db.habitLogs,
      db.subjects,
      db.studyItems,
      db.spaces,
      db.notes,
    ],
    async () => {
      // 1. Ensure Qada state
      await ensureQadaState();

      // 2. Seed recent 6 days of prayer logs + today
      for (let i = 6; i >= 1; i--) {
        const d = addDaysKey(today, -i);
        await db.prayerLogs.put({
          date: d,
          fajr: i === 4 ? 'late' : 'ontime',
          dhuhr: 'ontime',
          asr: 'ontime',
          maghrib: 'ontime',
          isha: i === 2 ? 'late' : 'ontime',
          sunnah: i % 2 === 0,
          witr: i % 2 === 1,
          azkarMorning: i !== 3,
          azkarEvening: i !== 5,
          quranPages: 2 + (i % 3),
        });
      }
      await db.prayerLogs.put({
        ...createEmptyPrayerLog(today),
        fajr: 'ontime',
        dhuhr: 'ontime',
        azkarMorning: true,
        quranPages: 4,
      });

      // 3. Seed 2 Study Subjects with realistic exam dates & chapters
      const subj1Id = 'subj_algo';
      const subj2Id = 'subj_os';
      await db.subjects.bulkPut([
        {
          id: subj1Id,
          name: isAr ? 'الخوارزميات وهياكل البيانات' : 'Algorithms & Data Structures',
          icon: '🧠',
          color: '#10B981',
          examDate: addDaysKey(today, 12),
          revisionBufferDays: 3,
          createdAt: Date.now() - 86400000 * 5,
        },
        {
          id: subj2Id,
          name: isAr ? 'نظم التشغيل' : 'Operating Systems',
          icon: '⚙️',
          color: '#38BDF8',
          examDate: addDaysKey(today, 18),
          revisionBufferDays: 4,
          createdAt: Date.now() - 86400000 * 4,
        },
      ]);

      await db.studyItems.bulkPut([
        {
          id: 'item_algo_1',
          subjectId: subj1Id,
          title: isAr ? 'الفصل 1: تحليل التعقيد الزمني (Big-O)' : 'Chapter 1: Time Complexity (Big-O)',
          type: 'chapter',
          status: 'completed',
          estimatedMinutes: 45,
          order: 0,
          createdAt: Date.now() - 500000,
        },
        {
          id: 'item_algo_2',
          subjectId: subj1Id,
          title: isAr ? 'الفصل 2: فرق تسد (Divide & Conquer)' : 'Chapter 2: Divide & Conquer',
          type: 'chapter',
          status: 'completed',
          estimatedMinutes: 50,
          order: 1,
          createdAt: Date.now() - 400000,
        },
        {
          id: 'item_algo_3',
          subjectId: subj1Id,
          title: isAr ? 'الفصل 3: البرمجة الديناميكية' : 'Chapter 3: Dynamic Programming',
          type: 'chapter',
          status: 'in_progress',
          estimatedMinutes: 60,
          order: 2,
          createdAt: Date.now() - 300000,
        },
        {
          id: 'item_algo_4',
          subjectId: subj1Id,
          title: isAr ? 'شيت 3: تمارين الأشجار والرسوم البيانية' : 'Sheet 3: Trees & Graphs Practice',
          type: 'sheet',
          status: 'not_started',
          estimatedMinutes: 45,
          order: 3,
          createdAt: Date.now() - 200000,
        },
        {
          id: 'item_algo_5',
          subjectId: subj1Id,
          title: isAr ? 'امتحان العام السابق 2025' : 'Past Exam 2025',
          type: 'past_exam',
          status: 'needs_review',
          estimatedMinutes: 90,
          order: 4,
          createdAt: Date.now() - 100000,
        },
        {
          id: 'item_os_1',
          subjectId: subj2Id,
          title: isAr ? 'محاضرة 1: العمليات والخيوط (Threads)' : 'Lecture 1: Processes & Threads',
          type: 'lecture',
          status: 'completed',
          estimatedMinutes: 40,
          order: 0,
          createdAt: Date.now() - 450000,
        },
        {
          id: 'item_os_2',
          subjectId: subj2Id,
          title: isAr ? 'محاضرة 2: جدولة المعالج (CPU Scheduling)' : 'Lecture 2: CPU Scheduling',
          type: 'lecture',
          status: 'not_started',
          estimatedMinutes: 50,
          order: 1,
          createdAt: Date.now() - 350000,
        },
        {
          id: 'item_os_3',
          subjectId: subj2Id,
          title: isAr ? 'الفصل 3: إدارة الذاكرة والصفحات' : 'Chapter 3: Memory & Paging',
          type: 'chapter',
          status: 'not_started',
          estimatedMinutes: 55,
          order: 2,
          createdAt: Date.now() - 250000,
        },
      ]);

      // 4. Seed 3 Daily Habits + 2 weeks of realistic heatmap logs
      const habits = [
        {
          id: 'habit_quran',
          title: isAr ? 'ورد القرآن اليومي' : 'Daily Quran Reading',
          icon: '📖',
          color: '#10B981',
          frequency: 'daily' as const,
          targetDays: [0, 1, 2, 3, 4, 5, 6],
          targetPerWeek: 7,
          freezesRemaining: 2,
          order: 0,
          archived: false,
          createdAt: Date.now() - 86400000 * 30,
        },
        {
          id: 'habit_walk',
          title: isAr ? 'مشي 25 دقيقة' : '25-min Walk',
          icon: '🚶',
          color: '#38BDF8',
          frequency: 'daily' as const,
          targetDays: [0, 1, 2, 3, 4, 5, 6],
          targetPerWeek: 7,
          freezesRemaining: 2,
          order: 1,
          archived: false,
          createdAt: Date.now() - 86400000 * 25,
        },
        {
          id: 'habit_review',
          title: isAr ? 'مراجعة مسائية سريعة' : 'Evening Quick Review',
          icon: '📝',
          color: '#F59E0B',
          frequency: 'times_per_week' as const,
          targetDays: [0, 1, 2, 3, 4, 5, 6],
          targetPerWeek: 5,
          freezesRemaining: 1,
          order: 2,
          archived: false,
          createdAt: Date.now() - 86400000 * 20,
        },
      ];
      await db.habits.bulkPut(habits);

      const logs = [];
      for (let i = 35; i >= 1; i--) {
        const d = addDaysKey(today, -i);
        if (i % 7 !== 3) {
          logs.push({ id: `habit_quran_${d}`, habitId: 'habit_quran', date: d, status: 'done' as const });
        } else if (i === 3) {
          logs.push({ id: `habit_quran_${d}`, habitId: 'habit_quran', date: d, status: 'freeze' as const });
        }
        if (i % 5 !== 2) {
          logs.push({ id: `habit_walk_${d}`, habitId: 'habit_walk', date: d, status: 'done' as const });
        }
        if (i % 3 !== 0) {
          logs.push({ id: `habit_review_${d}`, habitId: 'habit_review', date: d, status: 'done' as const });
        }
      }
      logs.push({ id: `habit_quran_${today}`, habitId: 'habit_quran', date: today, status: 'done' as const });
      await db.habitLogs.bulkPut(logs);

      // 5. Seed 3 Tasks (2 scheduled between prayers + 1 in inbox)
      await db.tasks.bulkPut([
        {
          id: 'task_demo_1',
          title: isAr ? 'مذاكرة الفصل 3: البرمجة الديناميكية' : 'Study Chapter 3: Dynamic Programming',
          date: today,
          completed: false,
          energy: 'high',
          durationMinutes: 60,
          periodId: 'dhuhr_asr',
          startMinutes: 12 * 60 + 45,
          subjectId: subj1Id,
          studyItemId: 'item_algo_3',
          order: 0,
          createdAt: Date.now() - 30000,
        },
        {
          id: 'task_demo_2',
          title: isAr ? 'قراءة 4 صفحات من القرآن وتدبّر' : 'Read 4 pages of Quran',
          date: today,
          completed: true,
          energy: 'low',
          durationMinutes: 20,
          periodId: 'fajr_dhuhr',
          startMinutes: 6 * 60 + 15,
          order: 1,
          createdAt: Date.now() - 20000,
        },
        {
          id: 'task_demo_3',
          title: isAr ? 'تلخيص ملاحظات جدولة المعالج (CPU Scheduling)' : 'Summarize CPU Scheduling notes',
          date: today,
          completed: false,
          energy: 'medium',
          durationMinutes: 40,
          periodId: null, // Inbox
          startMinutes: null,
          subjectId: subj2Id,
          studyItemId: 'item_os_2',
          order: 2,
          createdAt: Date.now() - 10000,
        },
      ]);

      // 6. Seed Spaces & Notes
      await db.spaces.bulkPut([
        { id: 'space_study', name: isAr ? 'ملاحظات المذاكرة' : 'Study Notes', icon: '📚', order: 0 },
        { id: 'space_projects', name: isAr ? 'المشاريع' : 'Projects', icon: '🚀', order: 1 },
        { id: 'space_personal', name: isAr ? 'شخصي' : 'Personal', icon: '🌿', order: 2 },
        { id: 'space_journal', name: isAr ? 'اليوميات' : 'Journal', icon: '📓', order: 3 },
      ]);

      await db.notes.bulkPut([
        {
          id: 'note_welcome',
          spaceId: 'space_personal',
          title: isAr ? 'أهلاً بك في ميزان' : 'Welcome to Mizan',
          icon: '⚖️',
          content: isAr
            ? `# أهلاً بك في ميزان\n\nمساحة هادئة وموزونة لإدارة يومك حول الصلوات الخمس، متابعة مذاكرتك بوضوح، وبناء عادات ثابتة دون ضغط.\n\n> «أحبّ الأعمال إلى الله أدومها وإن قلّ»\n\n### جرّب الآن\n- [x] استكشف جدول اليوم بين الصلوات\n- [ ] اسحب مهمة من الصندوق إلى فترة بين الصلوات\n- [ ] اكتب \`/\` داخل أي ملاحظة لفتح قائمة الكتل\n- [ ] اربط بين الصفحات باستخدام [[ملخص الخوارزميات]]\n\n::: معلومات: جميع بياناتك محفوظة محلياً داخل متصفحك (IndexedDB) وتعمل بدون إنترنت.`
            : `# Welcome to Mizan\n\nA calm, balanced workspace to anchor your day around the five daily prayers, track exams with clarity, and build consistent habits without guilt.\n\n> "The most beloved deeds to Allah are those that are most consistent, even if small."\n\n### Try right now\n- [x] Explore the prayer-anchored Today timeline\n- [ ] Drag a task from the Inbox into a prayer window\n- [ ] Type \`/\` in any note to insert blocks\n- [ ] Link pages using [[Algorithms Summary]]\n\n::: Tip: All your data lives strictly offline inside your browser (IndexedDB).`,
          isDailyScratchpad: false,
          updatedAt: Date.now() - 60000,
          createdAt: Date.now() - 60000,
        },
        {
          id: 'note_algo_summary',
          spaceId: 'space_study',
          title: isAr ? 'ملخص الخوارزميات' : 'Algorithms Summary',
          icon: '🧠',
          content: isAr
            ? `# ملخص الخوارزميات\n\nمرتبط بصفحة [[أهلاً بك في ميزان]].\n\n## البرمجة الديناميكية (DP)\n- [ ] حدد الحالة الأساسية (Base Case)\n- [ ] اكتب علاقة الانتقال (Transition)\n- [ ] اختر بين Memoization و Tabulation\n\n\`\`\`ts\n// مثال: Fibonacci بـ DP\nconst fib = (n: number): number => {\n  const dp = [0, 1];\n  for (let i = 2; i <= n; i++) dp[i] = dp[i - 1] + dp[i - 2];\n  return dp[n];\n};\n\`\`\``
            : `# Algorithms Summary\n\nLinked from [[Welcome to Mizan]].\n\n## Dynamic Programming\n- [ ] Define the base case clearly\n- [ ] Write the recurrence transition\n- [ ] Pick memoization or tabulation\n\n\`\`\`ts\n// Example: Bottom-up Fibonacci\nconst fib = (n: number): number => {\n  const dp = [0, 1];\n  for (let i = 2; i <= n; i++) dp[i] = dp[i - 1] + dp[i - 2];\n  return dp[n];\n};\n\`\`\``,
          isDailyScratchpad: false,
          updatedAt: Date.now() - 30000,
          createdAt: Date.now() - 30000,
        },
        {
          id: `note_daily_${today}`,
          spaceId: 'space_journal',
          title: isAr ? `مسودة اليوم — ${today}` : `Daily Scratchpad — ${today}`,
          icon: '🗓️',
          content: isAr
            ? `# مسودة ${today}\n\n## أفكار سريعة\n- التركيز على خطوة واحدة واضحة قبل العصر.\n- مراجعة [[ملخص الخوارزميات]] لمدة 15 دقيقة.`
            : `# Scratchpad ${today}\n\n## Quick Thoughts\n- Focus on one calm deep block before Asr.\n- Review [[Algorithms Summary]] for 15 minutes.`,
          date: today,
          isDailyScratchpad: true,
          updatedAt: Date.now(),
          createdAt: Date.now(),
        },
      ]);
    }
  );
}

export async function clearAllData(): Promise<void> {
  await Promise.all([
    db.tasks.clear(),
    db.prayerLogs.clear(),
    db.qadaState.clear(),
    db.habits.clear(),
    db.habitLogs.clear(),
    db.subjects.clear(),
    db.studyItems.clear(),
    db.spaces.clear(),
    db.notes.clear(),
    db.chatMessages.clear(),
  ]);
  await ensureQadaState();
}

export async function exportFullBackup(): Promise<string> {
  const payload = {
    app: 'Mizan',
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      tasks: await db.tasks.toArray(),
      prayerLogs: await db.prayerLogs.toArray(),
      qadaState: await db.qadaState.toArray(),
      prayerCache: await db.prayerCache.toArray(),
      habits: await db.habits.toArray(),
      habitLogs: await db.habitLogs.toArray(),
      subjects: await db.subjects.toArray(),
      studyItems: await db.studyItems.toArray(),
      spaces: await db.spaces.toArray(),
      notes: await db.notes.toArray(),
      chatMessages: await db.chatMessages.toArray(),
    },
  };
  return JSON.stringify(payload, null, 2);
}

export async function importFullBackup(jsonString: string): Promise<void> {
  const parsed = JSON.parse(jsonString);
  if (!parsed || parsed.app !== 'Mizan' || !parsed.data) {
    throw new Error('Invalid Mizan backup file');
  }
  const d = parsed.data;
  await clearAllData();
  await db.transaction(
    'rw',
    [
      db.tasks,
      db.prayerLogs,
      db.qadaState,
      db.prayerCache,
      db.habits,
      db.habitLogs,
      db.subjects,
      db.studyItems,
      db.spaces,
      db.notes,
      db.chatMessages,
    ],
    async () => {
      if (Array.isArray(d.tasks)) await db.tasks.bulkPut(d.tasks);
      if (Array.isArray(d.prayerLogs)) await db.prayerLogs.bulkPut(d.prayerLogs);
      if (Array.isArray(d.qadaState)) await db.qadaState.bulkPut(d.qadaState);
      if (Array.isArray(d.prayerCache)) await db.prayerCache.bulkPut(d.prayerCache);
      if (Array.isArray(d.habits)) await db.habits.bulkPut(d.habits);
      if (Array.isArray(d.habitLogs)) await db.habitLogs.bulkPut(d.habitLogs);
      if (Array.isArray(d.subjects)) await db.subjects.bulkPut(d.subjects);
      if (Array.isArray(d.studyItems)) await db.studyItems.bulkPut(d.studyItems);
      if (Array.isArray(d.spaces)) await db.spaces.bulkPut(d.spaces);
      if (Array.isArray(d.notes)) await db.notes.bulkPut(d.notes);
      if (Array.isArray(d.chatMessages)) await db.chatMessages.bulkPut(d.chatMessages);
    }
  );
}

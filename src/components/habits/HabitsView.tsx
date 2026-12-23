import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/database';
import type { Language, PrayerLog, PrayerName, QadaState } from '../../types';
import { getTranslations } from '../../i18n/translations';
import { EncouragementCard } from './EncouragementCard';
import { PrayerCompanion } from './PrayerCompanion';
import { HabitList } from './HabitList';

interface HabitsViewProps {
  lang: Language;
  todayKey: string;
  prayerLog: PrayerLog | null;
  qadaState: QadaState | null;
  onNotify: (msg: string) => void;
}

const PRAYERS: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export const HabitsView: React.FC<HabitsViewProps> = ({
  lang,
  todayKey,
  prayerLog,
  qadaState,
  onNotify,
}) => {
  const t = getTranslations(lang);
  const allPrayerLogs = useLiveQuery(() => db.prayerLogs.toArray(), [], []);
  const habits = useLiveQuery(
    () => db.habits.orderBy('order').filter((h) => !h.archived).toArray(),
    [],
    []
  );
  const habitLogs = useLiveQuery(() => db.habitLogs.toArray(), [], []);

  const prayersTodayCount = prayerLog
    ? PRAYERS.filter((p) => prayerLog[p] === 'ontime' || prayerLog[p] === 'late').length
    : 0;

  return (
    <div className="space-y-4 animate-fade-up">
      <div className="flex items-center justify-between">
        <h1 className="text-[20px] md:text-[22px] font-semibold tracking-tight text-primary">
          {t.habits.title}
        </h1>
      </div>

      <EncouragementCard lang={lang} prayersTodayCount={prayersTodayCount} />

      <PrayerCompanion
        lang={lang}
        todayKey={todayKey}
        prayerLog={prayerLog}
        allLogs={allPrayerLogs}
        qadaState={qadaState}
        onNotify={onNotify}
      />

      <HabitList
        lang={lang}
        todayKey={todayKey}
        habits={habits}
        habitLogs={habitLogs}
        onNotify={onNotify}
      />
    </div>
  );
};

import React from 'react';
import {
  AlertCircle,
  BookOpenCheck,
  Check,
  Clock,
  Flame,
  Minus,
  Plus,
  RotateCcw,
  Sun,
  Moon,
} from 'lucide-react';
import type {
  Language,
  PrayerLog,
  PrayerName,
  PrayerStatus,
  QadaState,
} from '../../types';
import { getTranslations } from '../../i18n/translations';
import {
  clearOneQada,
  setPrayerStatus,
  updatePrayerExtras,
} from '../../services/prayerLogService';

interface PrayerCompanionProps {
  lang: Language;
  todayKey: string;
  prayerLog: PrayerLog | null;
  allLogs: PrayerLog[];
  qadaState: QadaState | null;
  onNotify: (msg: string) => void;
}

const PRAYERS: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export const PrayerCompanion: React.FC<PrayerCompanionProps> = ({
  lang,
  todayKey,
  prayerLog,
  allLogs,
  qadaState,
  onNotify,
}) => {
  const t = getTranslations(lang);

  // Weekly consistency (last 7 days including today)
  const logMap = new Map(allLogs.map((l) => [l.date, l]));
  let onTimeWeek = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const entry = logMap.get(key);
    if (entry) {
      for (const p of PRAYERS) {
        if (entry[p] === 'ontime') onTimeWeek++;
      }
    }
  }
  const weekPct = Math.round((onTimeWeek / 35) * 100);
  const ringRadius = 42;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - onTimeWeek / 35);

  // Prayer streak (consecutive days with at least 4 prayers logged ontime/late; today counts if >= 1 or skipped)
  let streak = 0;
  for (let i = 0; i < 60; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const entry = logMap.get(key);
    const prayed = entry
      ? PRAYERS.filter((p) => entry[p] === 'ontime' || entry[p] === 'late').length
      : 0;
    if (i === 0 && prayed === 0) continue;
    if (prayed >= 4) streak++;
    else break;
  }

  const totalQada = qadaState
    ? qadaState.fajr + qadaState.dhuhr + qadaState.asr + qadaState.maghrib + qadaState.isha
    : 0;

  const statusBtn = (
    prayer: PrayerName,
    target: PrayerStatus,
    current: PrayerStatus,
    label: string,
    activeClass: string,
    icon: React.ReactNode
  ) => {
    const active = current === target;
    return (
      <button
        onClick={() => setPrayerStatus(todayKey, prayer, active ? 'none' : target)}
        className={`h-8 px-2.5 rounded-lg text-[11.5px] font-medium inline-flex items-center gap-1 border transition-colors ${
          active
            ? activeClass
            : 'border-subtle bg-canvas text-muted hover:text-primary hover:border-strong'
        }`}
      >
        {icon}
        <span className="hidden sm:inline">{label}</span>
      </button>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* Left: Daily 5 Prayers + Sunnah/Azkar/Quran */}
      <div className="lg:col-span-8 mizan-card p-4 md:p-5 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-semibold text-primary">{t.habits.prayerCompanion}</h2>
          <div className="inline-flex items-center gap-1.5 text-[12px] font-medium px-2.5 py-1 rounded-full bg-warn-soft text-warn tabular-nums">
            <Flame size={13} />
            <span>
              {streak} {t.common.day} {t.habits.prayerStreak}
            </span>
          </div>
        </div>

        {/* 5 Prayers Status Matrix */}
        <div className="space-y-2">
          {PRAYERS.map((prayer) => {
            const current: PrayerStatus = prayerLog?.[prayer] || 'none';
            return (
              <div
                key={prayer}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-canvas border border-subtle"
              >
                <span className="text-[14px] font-medium text-primary px-1">{t.prayers[prayer]}</span>
                <div className="flex items-center gap-1.5">
                  {statusBtn(
                    prayer,
                    'ontime',
                    current,
                    t.prayers.ontime,
                    'bg-accent-soft text-accent border-accent',
                    <Check size={12} strokeWidth={2.5} />
                  )}
                  {statusBtn(
                    prayer,
                    'late',
                    current,
                    t.prayers.late,
                    'bg-warn-soft text-warn border-[var(--warn)]/40',
                    <Clock size={12} />
                  )}
                  {statusBtn(
                    prayer,
                    'missed',
                    current,
                    t.prayers.missed,
                    'bg-danger-soft text-danger border-[var(--danger)]/40',
                    <AlertCircle size={12} />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Sunnah, Witr, Azkar & Quran */}
        <div className="pt-2 border-t border-subtle space-y-3">
          <h3 className="text-[13px] font-semibold text-secondary">{t.habits.extrasTitle}</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { key: 'sunnah' as const, label: t.habits.sunnah, icon: <Sun size={14} /> },
              { key: 'witr' as const, label: t.habits.witr, icon: <Moon size={14} /> },
              { key: 'azkarMorning' as const, label: t.habits.azkarMorning, icon: <Sun size={14} /> },
              { key: 'azkarEvening' as const, label: t.habits.azkarEvening, icon: <Moon size={14} /> },
            ].map((item) => {
              const checked = Boolean(prayerLog?.[item.key]);
              return (
                <button
                  key={item.key}
                  onClick={() => updatePrayerExtras(todayKey, { [item.key]: !checked })}
                  className={`flex items-center gap-2 p-2.5 rounded-xl border text-[12px] font-medium transition-colors ${
                    checked
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-subtle bg-canvas text-secondary hover:border-strong'
                  }`}
                >
                  {checked ? <Check size={13} strokeWidth={2.5} /> : item.icon}
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Quran pages counter */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-canvas border border-subtle">
            <div className="flex items-center gap-2.5">
              <BookOpenCheck size={16} className="text-accent" />
              <span className="text-[13px] font-medium text-primary">{t.habits.quranPages}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  updatePrayerExtras(todayKey, {
                    quranPages: Math.max(0, (prayerLog?.quranPages || 0) - 1),
                  })
                }
                className="w-7 h-7 rounded-lg border border-subtle hover:bg-surface-hover flex items-center justify-center text-secondary"
              >
                <Minus size={13} />
              </button>
              <span className="w-8 text-center text-[15px] font-semibold text-primary tabular-nums">
                {prayerLog?.quranPages || 0}
              </span>
              <button
                onClick={() =>
                  updatePrayerExtras(todayKey, {
                    quranPages: (prayerLog?.quranPages || 0) + 1,
                  })
                }
                className="w-7 h-7 rounded-lg border border-subtle hover:bg-surface-hover flex items-center justify-center text-secondary"
              >
                <Plus size={13} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right: Weekly Consistency Ring + Qada Counter */}
      <div className="lg:col-span-4 space-y-4">
        {/* Weekly Ring */}
        <div className="mizan-card p-5 flex flex-col items-center text-center gap-3">
          <div className="text-[13px] font-semibold text-secondary">{t.habits.weeklyRing}</div>
          <div className="relative w-28 h-28 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r={ringRadius}
                fill="none"
                stroke="var(--border-subtle)"
                strokeWidth="8"
              />
              <circle
                cx="50"
                cy="50"
                r={ringRadius}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
                className="transition-[stroke-dashoffset] duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[22px] font-semibold text-primary tabular-nums">{weekPct}%</span>
              <span className="text-[11px] text-muted tabular-nums">{onTimeWeek}/35</span>
            </div>
          </div>
          <div className="text-[12.5px] text-secondary">
            {onTimeWeek}/35 {t.habits.onTimeThisWeek}
          </div>
        </div>

        {/* Private Qada Counter */}
        <div className="mizan-card p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[14px] font-semibold text-primary">{t.habits.qadaTitle}</h3>
            <span className="text-[12px] font-semibold px-2 py-0.5 rounded-full bg-surface-hover text-primary tabular-nums">
              {totalQada}
            </span>
          </div>
          <p className="text-[11.5px] text-muted leading-relaxed">{t.habits.qadaHint}</p>

          {totalQada === 0 ? (
            <div className="py-3 text-center text-[12.5px] text-accent bg-accent-soft/40 rounded-xl">
              {t.habits.qadaEmpty}
            </div>
          ) : (
            <div className="space-y-1.5">
              {PRAYERS.map((p) => {
                const count = qadaState?.[p] || 0;
                if (count === 0) return null;
                return (
                  <div
                    key={p}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-canvas border border-subtle"
                  >
                    <span className="text-[12.5px] font-medium text-primary">
                      {t.prayers[p]} ({count})
                    </span>
                    <button
                      onClick={async () => {
                        await clearOneQada(p);
                        onNotify(
                          lang === 'ar'
                            ? `تقبّل الله قضاء ${t.prayers[p]}`
                            : `${t.prayers[p]} Qada cleared`
                        );
                      }}
                      className="h-7 px-2.5 rounded-lg bg-accent-soft text-accent text-[11px] font-medium inline-flex items-center gap-1 hover:opacity-90"
                    >
                      <RotateCcw size={11} />
                      <span>{t.habits.clearOne}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
          {qadaState && qadaState.clearedTotal > 0 && (
            <div className="text-[11px] text-muted text-center tabular-nums">
              {qadaState.clearedTotal} {t.habits.clearedTotal}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

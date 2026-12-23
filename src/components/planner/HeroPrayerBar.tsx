import React from 'react';
import {
  AlertCircle,
  Bell,
  Check,
  Clock,
  MapPin,
  RefreshCw,
  Sunrise,
  WifiOff,
} from 'lucide-react';
import type {
  Language,
  PrayerLog,
  PrayerName,
  PrayerStatus,
  PrayerTimeKey,
  PrayerTimings,
} from '../../types';
import { getTranslations } from '../../i18n/translations';
import { formatCountdown, formatGregorianDate, formatMinutesToTime, parseTimeToMinutes } from '../../utils/date';
import { cyclePrayerStatus } from '../../services/prayerLogService';

interface HeroPrayerBarProps {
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
  onRefresh: () => void;
}

const PRAYER_LIST: PrayerTimeKey[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

export const HeroPrayerBar: React.FC<HeroPrayerBarProps> = ({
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
  onRefresh,
}) => {
  const t = getTranslations(lang);

  const statusBadge = (status: PrayerStatus) => {
    if (status === 'ontime') {
      return {
        ring: 'border-accent bg-accent-soft',
        dot: 'bg-accent text-[#03150E]',
        icon: <Check size={11} strokeWidth={3} />,
        label: t.prayers.ontime,
      };
    }
    if (status === 'late') {
      return {
        ring: 'border-[var(--warn)] bg-warn-soft',
        dot: 'bg-[var(--warn)] text-[#1a1102]',
        icon: <Clock size={10} strokeWidth={2.5} />,
        label: t.prayers.late,
      };
    }
    if (status === 'missed') {
      return {
        ring: 'border-[var(--danger)] bg-danger-soft',
        dot: 'bg-[var(--danger)] text-white',
        icon: <AlertCircle size={10} strokeWidth={2.5} />,
        label: t.prayers.missed,
      };
    }
    return {
      ring: 'border-subtle bg-canvas',
      dot: 'border border-strong bg-transparent',
      icon: null,
      label: t.prayers.none,
    };
  };

  return (
    <section className="mizan-card p-4 md:p-5 space-y-4">
      {/* Top row: Dates + Countdown */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h1 className="text-[19px] md:text-[21px] font-semibold tracking-tight text-primary">
              {lang === 'ar' ? hijriDateAr : hijriDateEn}
            </h1>
            <span className="text-[13px] text-secondary">
              {formatGregorianDate(new Date(), lang)}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[12px] text-muted">
            <span className="inline-flex items-center gap-1">
              <MapPin size={12} />
              {locationLabel}
            </span>
            {source !== 'network' && (
              <span className="inline-flex items-center gap-1">
                <WifiOff size={11} />
                {t.prayers.cachedOffline}
              </span>
            )}
            <button
              onClick={onRefresh}
              disabled={loading}
              className="inline-flex items-center gap-1 hover:text-primary transition-colors"
              title={t.prayers.refresh}
            >
              <RefreshCw size={11} className={loading ? 'animate-spin' : ''} />
              <span>{t.prayers.refresh}</span>
            </button>
          </div>
        </div>

        {/* Next prayer live countdown */}
        <div className="flex items-center justify-between sm:justify-end gap-3 px-3.5 py-2.5 rounded-xl bg-canvas border border-subtle shrink-0">
          <div className="text-start">
            <div className="text-[11px] text-muted">{t.prayers.nextPrayer}</div>
            <div className="text-[14px] font-semibold text-accent">
              {t.prayers[nextPrayer]}
              <span className="text-muted font-normal text-[12px] ms-1.5 tabular-nums">
                {formatMinutesToTime(parseTimeToMinutes(timings[nextPrayer]), lang)}
              </span>
            </div>
          </div>
          <div className="h-8 w-px bg-[var(--border-subtle)]" />
          <div className="text-[20px] md:text-[22px] font-semibold text-primary tabular-nums tracking-tight" dir="ltr">
            {formatCountdown(secondsRemaining)}
          </div>
        </div>
      </div>

      {/* Pre-prayer gentle reminder */}
      {isPrePrayerAlert && (
        <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-warn-soft border border-[var(--warn)]/30 text-warn text-[13px] animate-fade-in">
          <Bell size={15} className="shrink-0" />
          <span>
            {lang === 'ar'
              ? minutesToNext === 1
                ? `دقيقة واحدة متبقية على صلاة ${t.prayers[nextPrayer]} — استعد للوضوء`
                : minutesToNext === 2
                  ? `دقيقتان متبقيتان على صلاة ${t.prayers[nextPrayer]} — استعد للوضوء`
                  : minutesToNext <= 10
                    ? `${minutesToNext} دقائق متبقية على صلاة ${t.prayers[nextPrayer]} — استعد للوضوء`
                    : `${minutesToNext} دقيقة متبقية على صلاة ${t.prayers[nextPrayer]} — استعد للوضوء`
              : `${minutesToNext} ${minutesToNext === 1 ? 'minute' : 'minutes'} until ${t.prayers[nextPrayer]} — wrap up & prepare for Wudu`}
          </span>
        </div>
      )}

      {/* 6 prayer time chips */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {PRAYER_LIST.map((key) => {
          const isSunrise = key === 'sunrise';
          const isNext = key === nextPrayer;
          const status: PrayerStatus = isSunrise ? 'none' : prayerLog?.[key] || 'none';
          const badge = statusBadge(status);

          return (
            <button
              key={key}
              id={`hero-prayer-${key}`}
              disabled={isSunrise}
              onClick={() => !isSunrise && cyclePrayerStatus(todayKey, key)}
              title={isSunrise ? t.prayers.sunrise : `${t.prayers[key]} — ${badge.label}`}
              className={`group flex flex-col items-start gap-1.5 p-2.5 rounded-xl border text-start transition-all ${
                isSunrise
                  ? 'border-subtle bg-canvas/60 opacity-75 cursor-default'
                  : isNext
                    ? 'border-accent bg-accent-soft/60 hover:bg-accent-soft'
                    : `${badge.ring} hover:border-strong`
              }`}
            >
              <div className="w-full flex items-center justify-between gap-1">
                <span className={`text-[12px] font-medium ${isNext ? 'text-accent' : 'text-secondary'}`}>
                  {t.prayers[key]}
                </span>
                {isSunrise ? (
                  <Sunrise size={13} className="text-warn" />
                ) : (
                  <span
                    className={`w-4 h-4 rounded-full flex items-center justify-center transition-transform group-hover:scale-110 ${badge.dot}`}
                  >
                    {badge.icon}
                  </span>
                )}
              </div>
              <div className="text-[14px] font-semibold text-primary tabular-nums">
                {formatMinutesToTime(parseTimeToMinutes(timings[key]), lang)}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};

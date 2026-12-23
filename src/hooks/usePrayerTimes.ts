import { useCallback, useEffect, useMemo, useState } from 'react';
import type { PrayerCacheEntry, PrayerLocationSettings } from '../types';
import {
  FALLBACK_TIMINGS,
  fetchPrayerTimes,
  getNextPrayerInfo,
} from '../services/prayerApi';
import { formatFallbackHijri, formatGregorianDate, getTodayKey } from '../utils/date';

export function usePrayerTimes(
  location: PrayerLocationSettings,
  preAlertMinutes = 10
) {
  const [cacheEntry, setCacheEntry] = useState<PrayerCacheEntry>(() => ({
    key: 'init',
    date: getTodayKey(),
    timings: FALLBACK_TIMINGS,
    hijriDateAr: formatFallbackHijri(new Date(), 'ar'),
    hijriDateEn: formatFallbackHijri(new Date(), 'en'),
    gregorianLabel: formatGregorianDate(new Date(), 'en'),
    locationLabel: location.label,
    method: location.method,
    fetchedAt: 0,
  }));
  const [source, setSource] = useState<'network' | 'cache' | 'fallback'>('fallback');
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState(() => new Date());

  const sync = useCallback(
    async (force = false) => {
      setLoading(true);
      try {
        const res = await fetchPrayerTimes(location, force);
        setCacheEntry(res.entry);
        setSource(res.source);
      } finally {
        setLoading(false);
      }
    },
    [location]
  );

  useEffect(() => {
    sync(false);
  }, [sync]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const nextInfo = useMemo(
    () => getNextPrayerInfo(cacheEntry.timings, now),
    [cacheEntry.timings, now]
  );

  const minutesToNext = Math.ceil(nextInfo.secondsRemaining / 60);
  const isPrePrayerAlert =
    preAlertMinutes > 0 && minutesToNext > 0 && minutesToNext <= preAlertMinutes;

  return {
    timings: cacheEntry.timings,
    hijriDateAr: cacheEntry.hijriDateAr,
    hijriDateEn: cacheEntry.hijriDateEn,
    locationLabel: cacheEntry.locationLabel || location.label,
    source,
    loading,
    now,
    nextInfo,
    minutesToNext,
    isPrePrayerAlert,
    refresh: () => sync(true),
  };
}

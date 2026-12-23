import { db } from '../db/database';
import type {
  PrayerCacheEntry,
  PrayerLocationSettings,
  PrayerName,
  PrayerPeriodId,
  PrayerTimings,
} from '../types';
import { formatFallbackHijri, formatGregorianDate, getTodayKey, parseTimeToMinutes } from '../utils/date';

export const PRAYER_METHODS = [
  { id: 5, nameAr: 'الهيئة المصرية العامة للمساحة', nameEn: 'Egyptian General Authority of Survey' },
  { id: 4, nameAr: 'جامعة أم القرى (مكة المكرمة)', nameEn: 'Umm Al-Qura University, Makkah' },
  { id: 3, nameAr: 'رابطة العالم الإسلامي', nameEn: 'Muslim World League' },
  { id: 2, nameAr: 'الجمعية الإسلامية لأمريكا الشمالية (ISNA)', nameEn: 'ISNA (North America)' },
  { id: 1, nameAr: 'جامعة العلوم الإسلامية (كراتشي)', nameEn: 'University of Islamic Sciences, Karachi' },
  { id: 8, nameAr: 'دول الخليج', nameEn: 'Gulf Region' },
  { id: 12, nameAr: 'الاتحاد الإسلامي في فرنسا', nameEn: 'Union Organization Islamic de France' },
];

export const POPULAR_CITIES = [
  { city: 'Cairo', country: 'Egypt', labelAr: 'القاهرة، مصر', labelEn: 'Cairo, Egypt', method: 5 },
  { city: 'Alexandria', country: 'Egypt', labelAr: 'الإسكندرية، مصر', labelEn: 'Alexandria, Egypt', method: 5 },
  { city: 'Giza', country: 'Egypt', labelAr: 'الجيزة، مصر', labelEn: 'Giza, Egypt', method: 5 },
  { city: 'Mansoura', country: 'Egypt', labelAr: 'المنصورة، مصر', labelEn: 'Mansoura, Egypt', method: 5 },
  { city: 'Makkah', country: 'Saudi Arabia', labelAr: 'مكة المكرمة، السعودية', labelEn: 'Makkah, Saudi Arabia', method: 4 },
  { city: 'Madinah', country: 'Saudi Arabia', labelAr: 'المدينة المنورة، السعودية', labelEn: 'Madinah, Saudi Arabia', method: 4 },
  { city: 'Riyadh', country: 'Saudi Arabia', labelAr: 'الرياض، السعودية', labelEn: 'Riyadh, Saudi Arabia', method: 4 },
  { city: 'Dubai', country: 'UAE', labelAr: 'دبي، الإمارات', labelEn: 'Dubai, UAE', method: 8 },
  { city: 'Amman', country: 'Jordan', labelAr: 'عمّان، الأردن', labelEn: 'Amman, Jordan', method: 3 },
  { city: 'Istanbul', country: 'Turkey', labelAr: 'إسطنبول، تركيا', labelEn: 'Istanbul, Turkey', method: 13 },
  { city: 'London', country: 'UK', labelAr: 'لندن، بريطانيا', labelEn: 'London, UK', method: 3 },
  { city: 'New York', country: 'USA', labelAr: 'نيويورك، أمريكا', labelEn: 'New York, USA', method: 2 },
];

// Reasonable offline default timings (Cairo approximate winter) so UI never shows empty/broken states
export const FALLBACK_TIMINGS: PrayerTimings = {
  fajr: '05:15',
  sunrise: '06:48',
  dhuhr: '11:58',
  asr: '14:42',
  maghrib: '17:02',
  isha: '18:24',
};

function cleanTime(val: string): string {
  return (val || '00:00').split(' ')[0].trim();
}

export function buildCacheKey(dateKey: string, loc: PrayerLocationSettings): string {
  if (loc.mode === 'auto' && loc.lat !== null && loc.lng !== null) {
    return `${dateKey}_${loc.lat.toFixed(2)}_${loc.lng.toFixed(2)}_${loc.method}`;
  }
  return `${dateKey}_${loc.city.toLowerCase()}_${loc.country.toLowerCase()}_${loc.method}`;
}

export async function getOfflinePrayerFallback(
  dateKey: string,
  loc: PrayerLocationSettings
): Promise<PrayerCacheEntry> {
  const key = buildCacheKey(dateKey, loc);
  const exact = await db.prayerCache.get(key);
  if (exact) return exact;

  // Fallback to most recent cached entry if any
  const latest = await db.prayerCache.orderBy('fetchedAt').last();
  if (latest) {
    return {
      ...latest,
      date: dateKey,
      gregorianLabel: formatGregorianDate(new Date(), 'en'),
    };
  }

  return {
    key,
    date: dateKey,
    timings: FALLBACK_TIMINGS,
    hijriDateAr: formatFallbackHijri(new Date(), 'ar'),
    hijriDateEn: formatFallbackHijri(new Date(), 'en'),
    gregorianLabel: formatGregorianDate(new Date(), 'en'),
    locationLabel: loc.label || `${loc.city}, ${loc.country}`,
    method: loc.method,
    fetchedAt: 0,
  };
}

export async function fetchPrayerTimes(
  loc: PrayerLocationSettings,
  forceRefresh = false
): Promise<{ entry: PrayerCacheEntry; source: 'network' | 'cache' | 'fallback' }> {
  const dateKey = getTodayKey();
  const key = buildCacheKey(dateKey, loc);

  if (!forceRefresh) {
    const cached = await db.prayerCache.get(key);
    if (cached && cached.fetchedAt > 0) {
      return { entry: cached, source: 'cache' };
    }
  }

  try {
    const d = new Date();
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();

    let url = '';
    if (loc.mode === 'auto' && loc.lat !== null && loc.lng !== null) {
      url = `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=${loc.lat}&longitude=${loc.lng}&method=${loc.method}`;
    } else {
      url = `https://api.aladhan.com/v1/timingsByCity/${dd}-${mm}-${yyyy}?city=${encodeURIComponent(loc.city)}&country=${encodeURIComponent(loc.country)}&method=${loc.method}`;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    if (!res.ok) throw new Error(`Aladhan HTTP ${res.status}`);
    const json = await res.json();
    const data = json?.data;
    if (!data?.timings) throw new Error('Invalid Aladhan payload');

    const hijri = data.date?.hijri;
    const hijriDateAr = hijri
      ? `${hijri.day} ${hijri.month?.ar || ''} ${hijri.year}`
      : formatFallbackHijri(new Date(), 'ar');
    const hijriDateEn = hijri
      ? `${hijri.day} ${hijri.month?.en || ''} ${hijri.year} AH`
      : formatFallbackHijri(new Date(), 'en');

    const entry: PrayerCacheEntry = {
      key,
      date: dateKey,
      timings: {
        fajr: cleanTime(data.timings.Fajr),
        sunrise: cleanTime(data.timings.Sunrise),
        dhuhr: cleanTime(data.timings.Dhuhr),
        asr: cleanTime(data.timings.Asr),
        maghrib: cleanTime(data.timings.Maghrib),
        isha: cleanTime(data.timings.Isha),
      },
      hijriDateAr,
      hijriDateEn,
      gregorianLabel: data.date?.readable || formatGregorianDate(new Date(), 'en'),
      locationLabel: loc.label || `${loc.city}, ${loc.country}`,
      method: loc.method,
      fetchedAt: Date.now(),
    };

    await db.prayerCache.put(entry);
    return { entry, source: 'network' };
  } catch {
    const cached = await db.prayerCache.get(key);
    if (cached) return { entry: cached, source: 'cache' };
    const fallback = await getOfflinePrayerFallback(dateKey, loc);
    return { entry: fallback, source: 'fallback' };
  }
}

export function detectGeolocation(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation not supported'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => reject(err),
      { timeout: 8000, maximumAge: 3600000 }
    );
  });
}

export function getPrayerPeriods(timings: PrayerTimings): Array<{
  id: PrayerPeriodId;
  startMin: number;
  endMin: number;
  startLabel: string;
  endLabel: string;
}> {
  const fajr = parseTimeToMinutes(timings.fajr);
  const dhuhr = parseTimeToMinutes(timings.dhuhr);
  const asr = parseTimeToMinutes(timings.asr);
  const maghrib = parseTimeToMinutes(timings.maghrib);
  const isha = parseTimeToMinutes(timings.isha);

  return [
    { id: 'fajr_dhuhr', startMin: fajr, endMin: dhuhr, startLabel: timings.fajr, endLabel: timings.dhuhr },
    { id: 'dhuhr_asr', startMin: dhuhr, endMin: asr, startLabel: timings.dhuhr, endLabel: timings.asr },
    { id: 'asr_maghrib', startMin: asr, endMin: maghrib, startLabel: timings.asr, endLabel: timings.maghrib },
    { id: 'maghrib_isha', startMin: maghrib, endMin: isha, startLabel: timings.maghrib, endLabel: timings.isha },
    { id: 'after_isha', startMin: isha, endMin: 24 * 60, startLabel: timings.isha, endLabel: '23:59' },
  ];
}

export function checkPrayerOverlap(
  startMinutes: number | null,
  durationMinutes: number,
  timings: PrayerTimings
): PrayerName | null {
  if (startMinutes === null) return null;
  const endMinutes = startMinutes + durationMinutes;
  const prayers: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  for (const p of prayers) {
    const pMin = parseTimeToMinutes(timings[p]);
    // Gentle 15-minute prayer window buffer
    if (startMinutes < pMin + 15 && endMinutes > pMin) {
      return p;
    }
  }
  return null;
}

export function getNextPrayerInfo(timings: PrayerTimings, now = new Date()): {
  nextPrayer: PrayerName;
  nextTime: string;
  secondsRemaining: number;
  currentPeriod: PrayerPeriodId;
} {
  const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  const prayers: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  const prayerSecs = prayers.map((p) => ({
    name: p,
    time: timings[p],
    sec: parseTimeToMinutes(timings[p]) * 60,
  }));

  let nextPrayer: PrayerName = 'fajr';
  let nextTime = timings.fajr;
  let secondsRemaining = 0;

  const upcoming = prayerSecs.find((p) => p.sec > nowSec);
  if (upcoming) {
    nextPrayer = upcoming.name;
    nextTime = upcoming.time;
    secondsRemaining = upcoming.sec - nowSec;
  } else {
    nextPrayer = 'fajr';
    nextTime = timings.fajr;
    secondsRemaining = 86400 - nowSec + prayerSecs[0].sec;
  }

  let currentPeriod: PrayerPeriodId = 'after_isha';
  if (nowSec >= prayerSecs[0].sec && nowSec < prayerSecs[1].sec) currentPeriod = 'fajr_dhuhr';
  else if (nowSec >= prayerSecs[1].sec && nowSec < prayerSecs[2].sec) currentPeriod = 'dhuhr_asr';
  else if (nowSec >= prayerSecs[2].sec && nowSec < prayerSecs[3].sec) currentPeriod = 'asr_maghrib';
  else if (nowSec >= prayerSecs[3].sec && nowSec < prayerSecs[4].sec) currentPeriod = 'maghrib_isha';

  return { nextPrayer, nextTime, secondsRemaining, currentPeriod };
}

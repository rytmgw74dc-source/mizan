import { db, createEmptyPrayerLog, ensureQadaState } from '../db/database';
import type { PrayerLog, PrayerName, PrayerStatus } from '../types';

export async function setPrayerStatus(
  date: string,
  prayer: PrayerName,
  nextStatus: PrayerStatus
): Promise<PrayerLog> {
  const existing = (await db.prayerLogs.get(date)) || createEmptyPrayerLog(date);
  const prevStatus = existing[prayer];

  const updated: PrayerLog = { ...existing, [prayer]: nextStatus };
  await db.prayerLogs.put(updated);

  // Sync private Qada counter gently when marking/unmarking missed
  if (prevStatus !== nextStatus && (prevStatus === 'missed' || nextStatus === 'missed')) {
    const qada = await ensureQadaState();
    const delta = nextStatus === 'missed' ? 1 : -1;
    await db.qadaState.put({
      ...qada,
      [prayer]: Math.max(0, qada[prayer] + delta),
    });
  }

  return updated;
}

export async function cyclePrayerStatus(date: string, prayer: PrayerName) {
  const existing = (await db.prayerLogs.get(date)) || createEmptyPrayerLog(date);
  const order: PrayerStatus[] = ['none', 'ontime', 'late', 'missed'];
  const idx = order.indexOf(existing[prayer]);
  const next = order[(idx + 1) % order.length];
  return setPrayerStatus(date, prayer, next);
}

export async function updatePrayerExtras(
  date: string,
  patch: Partial<Pick<PrayerLog, 'sunnah' | 'witr' | 'azkarMorning' | 'azkarEvening' | 'quranPages'>>
) {
  const existing = (await db.prayerLogs.get(date)) || createEmptyPrayerLog(date);
  const updated: PrayerLog = { ...existing, ...patch };
  await db.prayerLogs.put(updated);
  return updated;
}

export async function clearOneQada(prayer: PrayerName) {
  const qada = await ensureQadaState();
  if (qada[prayer] <= 0) return qada;
  const updated = {
    ...qada,
    [prayer]: qada[prayer] - 1,
    clearedTotal: qada.clearedTotal + 1,
  };
  await db.qadaState.put(updated);
  return updated;
}

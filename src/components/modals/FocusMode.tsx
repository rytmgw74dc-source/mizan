import React, { useEffect, useState } from 'react';
import {
  Bell,
  CloudRain,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import type { Language, PrayerName, TaskItem } from '../../types';
import { getTranslations } from '../../i18n/translations';
import { soundEngine, type AmbientSoundType } from '../../services/soundEngine';

interface FocusModeProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  linkedTask: TaskItem | null;
  nextPrayer: PrayerName;
  minutesToNext: number;
  onNotify: (msg: string) => void;
}

type FocusTab = 'work' | 'shortBreak' | 'longBreak';
const DURATIONS: Record<FocusTab, number> = {
  work: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60,
};

export const FocusMode: React.FC<FocusModeProps> = ({
  open,
  onClose,
  lang,
  linkedTask,
  nextPrayer,
  minutesToNext,
  onNotify,
}) => {
  const t = getTranslations(lang);
  const [tab, setTab] = useState<FocusTab>('work');
  const [secondsLeft, setSecondsLeft] = useState(DURATIONS.work);
  const [running, setRunning] = useState(false);
  const [sound, setSound] = useState<AmbientSoundType>('off');
  const [prayerAlertEnabled, setPrayerAlertEnabled] = useState(true);
  const [alertedForPrayer, setAlertedForPrayer] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      soundEngine.stop();
      setRunning(false);
      return;
    }
  }, [open]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          soundEngine.playChime();
          onNotify(t.focus.sessionComplete);
          return DURATIONS[tab];
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, tab, onNotify, t.focus.sessionComplete]);

  // Auto-alert 5 minutes before next prayer
  useEffect(() => {
    if (!open || !prayerAlertEnabled) return;
    if (minutesToNext <= 5 && minutesToNext > 0 && alertedForPrayer !== nextPrayer) {
      setAlertedForPrayer(nextPrayer);
      soundEngine.playChime();
      onNotify(`${minutesToNext} ${t.prayers.preAlert.replace('{prayer}', t.prayers[nextPrayer])}`);
    }
  }, [open, prayerAlertEnabled, minutesToNext, nextPrayer, alertedForPrayer, onNotify, t.prayers]);

  const handleSound = (type: AmbientSoundType) => {
    setSound(type);
    soundEngine.play(type);
  };

  const handleSwitchTab = (next: FocusTab) => {
    setRunning(false);
    setTab(next);
    setSecondsLeft(DURATIONS[next]);
  };

  if (!open) return null;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const pct = 1 - secondsLeft / DURATIONS[tab];
  const r = 112;
  const circ = 2 * Math.PI * r;

  return (
    <div className="fixed inset-0 z-50 bg-canvas flex flex-col items-center justify-between p-6 animate-fade-in">
      {/* Top Bar */}
      <div className="w-full max-w-2xl flex items-center justify-between">
        <div className="text-[14px] font-semibold text-secondary">{t.focus.title}</div>
        <button
          onClick={() => {
            soundEngine.stop();
            onClose();
          }}
          className="mizan-btn-ghost h-9 px-3 inline-flex items-center gap-1.5 text-[13px]"
        >
          <X size={16} />
          <span>{t.common.close}</span>
        </button>
      </div>

      {/* Center Timer */}
      <div className="flex flex-col items-center gap-6 my-auto text-center">
        {/* Tabs */}
        <div className="inline-flex p-1 rounded-xl bg-surface border border-subtle">
          {(['work', 'shortBreak', 'longBreak'] as FocusTab[]).map((tb) => (
            <button
              key={tb}
              onClick={() => handleSwitchTab(tb)}
              className={`h-8 px-4 rounded-lg text-[12.5px] font-medium transition-colors ${
                tab === tb ? 'bg-accent-soft text-accent' : 'text-secondary hover:text-primary'
              }`}
            >
              {t.focus[tb]}
            </button>
          ))}
        </div>

        {/* Linked Task */}
        <div className="max-w-md px-4">
          <div className="text-[11px] text-muted mb-1">{t.focus.linkedTask}</div>
          <div className="text-[16px] font-medium text-primary">
            {linkedTask ? linkedTask.title : t.focus.noTask}
          </div>
        </div>

        {/* Ring */}
        <div className="relative w-64 h-64 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 260 260">
            <circle
              cx="130"
              cy="130"
              r={r}
              fill="none"
              stroke="var(--border-subtle)"
              strokeWidth="6"
            />
            <circle
              cx="130"
              cy="130"
              r={r}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={circ * (1 - pct)}
              className="transition-[stroke-dashoffset] duration-700"
            />
          </svg>
          <div
            className="absolute text-[54px] font-semibold text-primary tabular-nums tracking-tight"
            dir="ltr"
          >
            {mins}:{secs}
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setRunning((rState) => !rState)}
            className="mizan-btn-primary h-12 px-8 rounded-full text-[15px] inline-flex items-center gap-2"
          >
            {running ? <Pause size={18} /> : <Play size={18} />}
            <span>{running ? t.focus.pause : t.focus.start}</span>
          </button>
          <button
            onClick={() => {
              setRunning(false);
              setSecondsLeft(DURATIONS[tab]);
            }}
            className="w-12 h-12 rounded-full border border-subtle bg-surface hover:bg-surface-hover text-secondary hover:text-primary flex items-center justify-center transition-colors"
            title={t.common.reset}
          >
            <RotateCcw size={17} />
          </button>
        </div>
      </div>

      {/* Bottom: Ambient Sound + 5-min Prayer Alert */}
      <div className="w-full max-w-2xl flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-subtle">
        <div className="flex items-center gap-1.5">
          {[
            { id: 'off' as const, label: t.focus.soundOff, icon: <VolumeX size={14} /> },
            { id: 'brown' as const, label: t.focus.brownNoise, icon: <Wind size={14} /> },
            { id: 'rain' as const, label: t.focus.rain, icon: <CloudRain size={14} /> },
          ].map((s) => (
            <button
              key={s.id}
              onClick={() => handleSound(s.id)}
              className={`h-8 px-3 rounded-lg border text-[12px] inline-flex items-center gap-1.5 transition-colors ${
                sound === s.id
                  ? 'border-accent bg-accent-soft text-accent'
                  : 'border-subtle text-secondary hover:text-primary'
              }`}
            >
              {sound === s.id && s.id !== 'off' ? <Volume2 size={13} /> : s.icon}
              <span>{s.label}</span>
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 text-[12px] text-secondary cursor-pointer">
          <input
            type="checkbox"
            checked={prayerAlertEnabled}
            onChange={(e) => setPrayerAlertEnabled(e.target.checked)}
            className="accent-[var(--accent)]"
          />
          <Bell size={13} className="text-warn" />
          <span>
            {t.focus.prayerAlertOption} ({t.prayers[nextPrayer]}: {minutesToNext}
            {t.common.minutes})
          </span>
        </label>
      </div>
    </div>
  );
};

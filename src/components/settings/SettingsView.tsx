import React, { useRef, useState } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  MapPin,
  Moon,
  RefreshCw,
  RotateCcw,
  Sun,
  Sunset,
  Trash2,
  Upload,
} from 'lucide-react';
import type { AppSettings, Language, ThemeMode } from '../../types';
import { getTranslations } from '../../i18n/translations';
import {
  detectGeolocation,
  POPULAR_CITIES,
  PRAYER_METHODS,
} from '../../services/prayerApi';
import {
  clearAllData,
  exportFullBackup,
  importFullBackup,
  seedDemoData,
} from '../../db/seed';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onUpdatePrayerLocation: (patch: Partial<AppSettings['prayerLocation']>) => void;
  onRefreshPrayers: () => void;
  onNotify: (msg: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  onUpdatePrayerLocation,
  onRefreshPrayers,
  onNotify,
}) => {
  const lang: Language = settings.language;
  const t = getTranslations(lang);
  const [showKey, setShowKey] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleAutoGeo = async () => {
    setDetecting(true);
    try {
      const coords = await detectGeolocation();
      onUpdatePrayerLocation({
        mode: 'auto',
        lat: coords.lat,
        lng: coords.lng,
        label: `${coords.lat.toFixed(2)}, ${coords.lng.toFixed(2)}`,
      });
      onNotify(t.settings.syncSuccess);
    } catch {
      onNotify(lang === 'ar' ? 'تعذّر تحديد الموقع تلقائياً' : 'Unable to detect GPS location');
    } finally {
      setDetecting(false);
    }
  };

  const handleExport = async () => {
    const json = await exportFullBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mizan-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await importFullBackup(text);
      onNotify(t.settings.importSuccess);
    } catch {
      onNotify(t.settings.importError);
    } finally {
      e.target.value = '';
    }
  };

  const handleClearDemo = async () => {
    if (!window.confirm(t.settings.clearDemoConfirm)) return;
    await clearAllData();
    onNotify(lang === 'ar' ? 'تم مسح البيانات بنجاح' : 'All local data cleared');
  };

  const handleRestoreDemo = async () => {
    await clearAllData();
    await seedDemoData(lang);
    onNotify(lang === 'ar' ? 'تم تحميل البيانات التجريبية' : 'Starter demo data restored');
  };

  const themeOptions: Array<{ id: ThemeMode; label: string; icon: React.ReactNode }> = [
    { id: 'amoled', label: t.settings.themes.amoled, icon: <Moon size={16} /> },
    { id: 'soft-dark', label: t.settings.themes['soft-dark'], icon: <Sunset size={16} /> },
    { id: 'paper', label: t.settings.themes.paper, icon: <Sun size={16} /> },
  ];

  return (
    <div className="space-y-5 max-w-3xl animate-fade-up">
      <h1 className="text-[20px] md:text-[22px] font-semibold tracking-tight text-primary">
        {t.settings.title}
      </h1>

      {/* Appearance & Language */}
      <section className="mizan-card p-5 space-y-4">
        <div className="flex items-center gap-2 text-[15px] font-semibold text-primary">
          <Globe size={17} className="text-accent" />
          <h2>{t.settings.appearance}</h2>
        </div>

        <div className="space-y-2">
          <label className="text-[12px] text-secondary">{t.settings.theme}</label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {themeOptions.map((opt) => {
              const active = settings.theme === opt.id;
              return (
                <button
                  key={opt.id}
                  id={`theme-opt-${opt.id}`}
                  onClick={() => onUpdateSettings({ theme: opt.id })}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border text-[13px] font-medium transition-colors ${
                    active
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-subtle bg-canvas text-secondary hover:border-strong hover:text-primary'
                  }`}
                >
                  {opt.icon}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[12px] text-secondary">{t.settings.language}</label>
          <div className="grid grid-cols-2 gap-2.5 max-w-sm">
            {[
              { id: 'ar' as const, label: 'العربية (RTL)' },
              { id: 'en' as const, label: 'English (LTR)' },
            ].map((l) => (
              <button
                key={l.id}
                onClick={() => onUpdateSettings({ language: l.id })}
                className={`h-10 rounded-xl border text-[13px] font-medium transition-colors ${
                  settings.language === l.id
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-subtle bg-canvas text-secondary hover:border-strong hover:text-primary'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Prayer Times Settings */}
      <section className="mizan-card p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[15px] font-semibold text-primary">
            <MapPin size={17} className="text-accent" />
            <h2>{t.settings.prayerTitle}</h2>
          </div>
          <button
            onClick={() => {
              onRefreshPrayers();
              onNotify(t.settings.syncSuccess);
            }}
            className="h-8 px-3 rounded-lg border border-subtle text-[12px] text-secondary hover:text-primary hover:bg-surface-hover inline-flex items-center gap-1.5"
          >
            <RefreshCw size={13} />
            <span>{t.settings.syncNow}</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleAutoGeo}
            disabled={detecting}
            className={`h-9 px-3.5 rounded-xl border text-[12.5px] font-medium transition-colors ${
              settings.prayerLocation.mode === 'auto'
                ? 'border-accent bg-accent-soft text-accent'
                : 'border-subtle bg-canvas text-secondary hover:border-strong'
            }`}
          >
            {detecting ? t.common.loading : t.settings.autoGeo}
          </button>
          <button
            onClick={() => onUpdatePrayerLocation({ mode: 'manual' })}
            className={`h-9 px-3.5 rounded-xl border text-[12.5px] font-medium transition-colors ${
              settings.prayerLocation.mode === 'manual'
                ? 'border-accent bg-accent-soft text-accent'
                : 'border-subtle bg-canvas text-secondary hover:border-strong'
            }`}
          >
            {t.settings.manualCity}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-[12px] text-secondary">{t.settings.city}</label>
            <select
              value={`${settings.prayerLocation.city}|${settings.prayerLocation.country}`}
              onChange={(e) => {
                const [city, country] = e.target.value.split('|');
                const found = POPULAR_CITIES.find(
                  (c) => c.city === city && c.country === country
                );
                onUpdatePrayerLocation({
                  mode: 'manual',
                  city,
                  country,
                  lat: null,
                  lng: null,
                  method: found?.method ?? settings.prayerLocation.method,
                  label: found ? (lang === 'ar' ? found.labelAr : found.labelEn) : `${city}, ${country}`,
                });
              }}
              className="mizan-input w-full h-10 px-3 text-[13px]"
            >
              {POPULAR_CITIES.map((c) => (
                <option key={`${c.city}-${c.country}`} value={`${c.city}|${c.country}`}>
                  {lang === 'ar' ? c.labelAr : c.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[12px] text-secondary">{t.settings.method}</label>
            <select
              value={settings.prayerLocation.method}
              onChange={(e) =>
                onUpdatePrayerLocation({ method: Number(e.target.value) })
              }
              className="mizan-input w-full h-10 px-3 text-[13px]"
            >
              {PRAYER_METHODS.map((m) => (
                <option key={m.id} value={m.id}>
                  {lang === 'ar' ? m.nameAr : m.nameEn}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5 max-w-xs">
          <label className="text-[12px] text-secondary">{t.settings.prePrayerAlert}</label>
          <input
            type="number"
            min={0}
            max={45}
            value={settings.prePrayerAlertMinutes}
            onChange={(e) =>
              onUpdateSettings({ prePrayerAlertMinutes: Math.max(0, Number(e.target.value)) })
            }
            className="mizan-input w-full h-10 px-3 text-[13px] tabular-nums"
          />
        </div>
      </section>

      {/* Gemini AI Settings */}
      <section className="mizan-card p-5 space-y-4">
        <div className="flex items-center gap-2 text-[15px] font-semibold text-primary">
          <KeyRound size={17} className="text-accent" />
          <h2>{t.settings.geminiTitle}</h2>
        </div>

        <div className="space-y-1.5">
          <label className="text-[12px] text-secondary">{t.settings.apiKey}</label>
          <div className="flex gap-2">
            <input
              id="settings-gemini-key"
              type={showKey ? 'text' : 'password'}
              value={settings.geminiApiKey}
              onChange={(e) => onUpdateSettings({ geminiApiKey: e.target.value })}
              placeholder="AIza..."
              dir="ltr"
              className="mizan-input flex-1 h-10 px-3 text-[13px] font-mono"
            />
            <button
              type="button"
              onClick={() => setShowKey((s) => !s)}
              className="h-10 px-3 rounded-xl border border-subtle text-secondary hover:text-primary hover:bg-surface-hover"
              title={showKey ? t.settings.hideKey : t.settings.showKey}
            >
              {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
          <p className="text-[11.5px] text-muted">{t.settings.apiKeyHint}</p>
        </div>

        <div className="space-y-1.5 max-w-sm">
          <label className="text-[12px] text-secondary">{t.settings.model}</label>
          <input
            type="text"
            value={settings.geminiModel}
            onChange={(e) => onUpdateSettings({ geminiModel: e.target.value })}
            placeholder="gemini-2.5-flash"
            dir="ltr"
            className="mizan-input w-full h-10 px-3 text-[13px] font-mono"
          />
          <p className="text-[11.5px] text-muted">{t.settings.modelHint}</p>
        </div>
      </section>

      {/* Data Ownership & Backup */}
      <section className="mizan-card p-5 space-y-4">
        <h2 className="text-[15px] font-semibold text-primary">{t.settings.dataTitle}</h2>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={handleExport}
            className="h-9 px-4 rounded-xl border border-subtle bg-canvas hover:border-accent text-[13px] font-medium text-primary inline-flex items-center gap-2 transition-colors"
          >
            <Download size={14} className="text-accent" />
            <span>{t.settings.exportJson}</span>
          </button>

          <button
            onClick={() => fileRef.current?.click()}
            className="h-9 px-4 rounded-xl border border-subtle bg-canvas hover:border-strong text-[13px] font-medium text-primary inline-flex items-center gap-2 transition-colors"
          >
            <Upload size={14} />
            <span>{t.settings.importJson}</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            onChange={handleImport}
            className="hidden"
          />

          <button
            onClick={handleRestoreDemo}
            className="h-9 px-4 rounded-xl border border-subtle bg-canvas hover:border-strong text-[13px] text-secondary hover:text-primary inline-flex items-center gap-2 transition-colors"
          >
            <RotateCcw size={14} />
            <span>{t.settings.restoreDemo}</span>
          </button>

          <button
            onClick={handleClearDemo}
            className="h-9 px-4 rounded-xl border border-[var(--danger)]/35 bg-danger-soft text-[13px] font-medium text-danger inline-flex items-center gap-2 hover:opacity-90 transition-opacity"
          >
            <Trash2 size={14} />
            <span>{t.settings.clearDemo}</span>
          </button>
        </div>

        <p className="text-[12px] text-muted pt-1">{t.settings.pwaHint}</p>
      </section>
    </div>
  );
};

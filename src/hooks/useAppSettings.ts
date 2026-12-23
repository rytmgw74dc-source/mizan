import { useEffect, useState, useCallback } from 'react';
import type { AppSettings } from '../types';

const STORAGE_KEY = 'mizan_settings_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'amoled',
  language: 'ar',
  geminiApiKey: '',
  geminiModel: 'gemini-2.5-flash',
  prePrayerAlertMinutes: 10,
  prayerLocation: {
    mode: 'manual',
    city: 'Cairo',
    country: 'Egypt',
    lat: null,
    lng: null,
    method: 5, // Egyptian General Authority of Survey
    label: 'Cairo, Egypt',
  },
  sidebarCollapsed: false,
  hasSeededDemo: false,
};

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      prayerLocation: {
        ...DEFAULT_SETTINGS.prayerLocation,
        ...(parsed.prayerLocation || {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function useAppSettings() {
  const [settings, setSettings] = useState<AppSettings>(loadSettings);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }, [settings]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', settings.theme);
    root.setAttribute('lang', settings.language);
    root.setAttribute('dir', settings.language === 'ar' ? 'rtl' : 'ltr');

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        settings.theme === 'amoled'
          ? '#000000'
          : settings.theme === 'soft-dark'
            ? '#101418'
            : '#FAF8F4'
      );
    }
  }, [settings.theme, settings.language]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const updatePrayerLocation = useCallback(
    (patch: Partial<AppSettings['prayerLocation']>) => {
      setSettings((prev) => ({
        ...prev,
        prayerLocation: { ...prev.prayerLocation, ...patch },
      }));
    },
    []
  );

  return { settings, updateSettings, updatePrayerLocation };
}

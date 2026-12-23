import { useCallback, useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Globe,
  Moon,
  Plus,
  Sparkles,
  Sun,
  Sunset,
  Timer,
} from 'lucide-react';
import { db, ensureQadaState } from './db/database';
import { seedDemoData } from './db/seed';
import type { AppView, TaskItem, ThemeMode } from './types';
import { getTranslations } from './i18n/translations';
import { getTodayKey } from './utils/date';
import { useAppSettings } from './hooks/useAppSettings';
import { usePrayerTimes } from './hooks/usePrayerTimes';
import { Sidebar } from './components/layout/Sidebar';
import { MobileNav } from './components/layout/MobileNav';
import { TodayView } from './components/planner/TodayView';
import { HabitsView } from './components/habits/HabitsView';
import { StudyView } from './components/study/StudyView';
import { NotesView } from './components/notes/NotesView';
import { SettingsView } from './components/settings/SettingsView';
import { GeminiDrawer } from './components/ai/GeminiDrawer';
import { FocusMode } from './components/modals/FocusMode';
import { ShutdownModal } from './components/modals/ShutdownModal';
import { QuickCaptureModal } from './components/modals/QuickCaptureModal';

const THEME_CYCLE: ThemeMode[] = ['amoled', 'soft-dark', 'paper'];

export function App() {
  const { settings, updateSettings, updatePrayerLocation } = useAppSettings();
  const lang = settings.language;
  const t = getTranslations(lang);
  const todayKey = getTodayKey();

  const [view, setView] = useState<AppView>('today');
  const [aiOpen, setAiOpen] = useState(false);
  const [pendingAiPrompt, setPendingAiPrompt] = useState<string | null>(null);
  const [focusOpen, setFocusOpen] = useState(false);
  const [focusTask, setFocusTask] = useState<TaskItem | null>(null);
  const [shutdownOpen, setShutdownOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Seed realistic starter demo data on first launch only
  useEffect(() => {
    let mounted = true;
    (async () => {
      await ensureQadaState();
      if (!settings.hasSeededDemo) {
        const [subjCount, noteCount, habitCount] = await Promise.all([
          db.subjects.count(),
          db.notes.count(),
          db.habits.count(),
        ]);
        if (mounted && subjCount === 0 && noteCount === 0 && habitCount === 0) {
          await seedDemoData(settings.language);
        }
        if (mounted) {
          updateSettings({ hasSeededDemo: true });
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [settings.hasSeededDemo, settings.language, updateSettings]);

  const prayerLog = useLiveQuery(
    () => db.prayerLogs.get(todayKey),
    [todayKey],
    null
  );
  const qadaState = useLiveQuery(() => db.qadaState.get('global'), [], null);

  const prayer = usePrayerTimes(
    settings.prayerLocation,
    settings.prePrayerAlertMinutes
  );

  const notify = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Global keyboard shortcut: Ctrl+K / Cmd+K Quick Capture
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setQuickOpen(false);
        setAiOpen(false);
        setShutdownOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleCycleTheme = () => {
    const idx = THEME_CYCLE.indexOf(settings.theme);
    updateSettings({ theme: THEME_CYCLE[(idx + 1) % THEME_CYCLE.length] });
  };

  const handleToggleLang = () => {
    updateSettings({ language: lang === 'ar' ? 'en' : 'ar' });
  };

  const handleStartFocus = (task: TaskItem | null) => {
    setFocusTask(task);
    setFocusOpen(true);
  };

  const handleOpenAiWithPrompt = (prompt?: string) => {
    if (prompt) setPendingAiPrompt(prompt);
    setAiOpen(true);
  };

  const themeIcon =
    settings.theme === 'amoled' ? (
      <Moon size={16} />
    ) : settings.theme === 'soft-dark' ? (
      <Sunset size={16} />
    ) : (
      <Sun size={16} />
    );

  return (
    <div className="min-h-dvh flex bg-canvas text-primary">
      {/* Desktop Sidebar */}
      <Sidebar
        view={view}
        onSelectView={setView}
        collapsed={settings.sidebarCollapsed}
        onToggleCollapse={() =>
          updateSettings({ sidebarCollapsed: !settings.sidebarCollapsed })
        }
        lang={lang}
        onToggleLang={handleToggleLang}
        theme={settings.theme}
        onCycleTheme={handleCycleTheme}
        onOpenAi={() => setAiOpen(true)}
        onOpenFocus={() => handleStartFocus(null)}
        onOpenShutdown={() => setShutdownOpen(true)}
        onOpenQuickCapture={() => setQuickOpen(true)}
      />

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Top Bar */}
        <header className="md:hidden sticky top-0 z-20 flex items-center justify-between h-14 px-4 border-b border-subtle bg-canvas/95 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <img src="./icons/icon.svg" alt="Mizan" className="w-7 h-7 rounded-lg" />
            <span className="font-semibold text-[15px] text-primary">{t.appName}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => handleStartFocus(null)}
              className="mizan-btn-ghost w-8 h-8 flex items-center justify-center"
              title={t.nav.focus}
            >
              <Timer size={16} />
            </button>
            <button
              onClick={() => setShutdownOpen(true)}
              className="mizan-btn-ghost w-8 h-8 flex items-center justify-center"
              title={t.nav.shutdown}
            >
              <Moon size={16} />
            </button>
            <button
              onClick={handleCycleTheme}
              className="mizan-btn-ghost w-8 h-8 flex items-center justify-center"
              title={t.settings.themes[settings.theme]}
            >
              {themeIcon}
            </button>
            <button
              onClick={handleToggleLang}
              className="mizan-btn-ghost h-8 px-2 flex items-center gap-1 text-[11.5px] font-medium"
            >
              <Globe size={14} />
              <span>{lang === 'ar' ? 'EN' : 'ع'}</span>
            </button>
          </div>
        </header>

        {/* Main View Content */}
        <main className="flex-1 w-full max-w-[1220px] mx-auto px-4 md:px-7 pt-4 md:pt-6 pb-28 md:pb-12">
          {view === 'today' && (
            <TodayView
              lang={lang}
              todayKey={todayKey}
              timings={prayer.timings}
              prayerLog={prayerLog || null}
              hijriDateAr={prayer.hijriDateAr}
              hijriDateEn={prayer.hijriDateEn}
              locationLabel={prayer.locationLabel}
              source={prayer.source}
              loading={prayer.loading}
              nextPrayer={prayer.nextInfo.nextPrayer}
              secondsRemaining={prayer.nextInfo.secondsRemaining}
              minutesToNext={prayer.minutesToNext}
              isPrePrayerAlert={prayer.isPrePrayerAlert}
              currentPeriod={prayer.nextInfo.currentPeriod}
              onRefreshPrayers={prayer.refresh}
              onStartFocus={handleStartFocus}
              onGoToStudy={() => setView('study')}
              onNotify={notify}
            />
          )}

          {view === 'habits' && (
            <HabitsView
              lang={lang}
              todayKey={todayKey}
              prayerLog={prayerLog || null}
              qadaState={qadaState || null}
              onNotify={notify}
            />
          )}

          {view === 'study' && (
            <StudyView
              lang={lang}
              todayKey={todayKey}
              onAskAiWhatsLeft={() =>
                handleOpenAiWithPrompt(t.ai.chipPrompts.whatsLeft)
              }
              onNotify={notify}
            />
          )}

          {view === 'notes' && (
            <NotesView
              lang={lang}
              todayKey={todayKey}
              activeNoteId={activeNoteId}
              onSelectNote={setActiveNoteId}
              onNotify={notify}
            />
          )}

          {view === 'settings' && (
            <SettingsView
              settings={settings}
              onUpdateSettings={updateSettings}
              onUpdatePrayerLocation={updatePrayerLocation}
              onRefreshPrayers={prayer.refresh}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Floating Action Buttons (Mobile only — desktop sidebar already has quick actions) */}
      <div className="md:hidden fixed bottom-20 end-4 z-20 flex flex-col gap-2.5">
        <button
          id="fab-quick-capture"
          onClick={() => setQuickOpen(true)}
          className="w-12 h-12 rounded-full bg-surface border border-strong text-primary shadow-[var(--shadow-elevated)] flex items-center justify-center"
          title={t.nav.quickCapture}
        >
          <Plus size={20} />
        </button>
        <button
          id="fab-open-ai"
          onClick={() => setAiOpen(true)}
          className="w-12 h-12 rounded-full mizan-btn-primary shadow-[var(--shadow-elevated)] flex items-center justify-center"
          title={t.nav.assistant}
        >
          <Sparkles size={18} />
        </button>
      </div>

      {/* Mobile Bottom Nav */}
      <MobileNav view={view} onSelectView={setView} lang={lang} />

      {/* Overlays & Drawers */}
      <GeminiDrawer
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        lang={lang}
        todayKey={todayKey}
        settings={settings}
        onSaveApiKey={(key) => updateSettings({ geminiApiKey: key })}
        onOpenSettings={() => setView('settings')}
        timings={prayer.timings}
        prayerLog={prayerLog || null}
        qadaState={qadaState || null}
        activeNoteId={activeNoteId}
        pendingPrompt={pendingAiPrompt}
        onConsumePendingPrompt={() => setPendingAiPrompt(null)}
        onNotify={notify}
      />

      <FocusMode
        open={focusOpen}
        onClose={() => setFocusOpen(false)}
        lang={lang}
        linkedTask={focusTask}
        nextPrayer={prayer.nextInfo.nextPrayer}
        minutesToNext={prayer.minutesToNext}
        onNotify={notify}
      />

      <ShutdownModal
        open={shutdownOpen}
        onClose={() => setShutdownOpen(false)}
        lang={lang}
        todayKey={todayKey}
        prayerLog={prayerLog || null}
        onNotify={notify}
      />

      <QuickCaptureModal
        open={quickOpen}
        onClose={() => setQuickOpen(false)}
        lang={lang}
        todayKey={todayKey}
        onOpenAiWithPrompt={handleOpenAiWithPrompt}
        onOpenNote={(id) => {
          setActiveNoteId(id);
          setView('notes');
        }}
        onNotify={notify}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed top-5 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-full bg-surface border border-accent text-primary text-[13px] font-medium shadow-[var(--shadow-elevated)] animate-fade-up whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;

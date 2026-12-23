import React from 'react';
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Globe,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  Sparkles,
  Sun,
  Sunset,
  Timer,
} from 'lucide-react';
import type { AppView, Language, ThemeMode } from '../../types';
import { getTranslations } from '../../i18n/translations';

interface SidebarProps {
  view: AppView;
  onSelectView: (v: AppView) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  lang: Language;
  onToggleLang: () => void;
  theme: ThemeMode;
  onCycleTheme: () => void;
  onOpenAi: () => void;
  onOpenFocus: () => void;
  onOpenShutdown: () => void;
  onOpenQuickCapture: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  view,
  onSelectView,
  collapsed,
  onToggleCollapse,
  lang,
  onToggleLang,
  theme,
  onCycleTheme,
  onOpenAi,
  onOpenFocus,
  onOpenShutdown,
  onOpenQuickCapture,
}) => {
  const t = getTranslations(lang);
  const isRtl = lang === 'ar';

  const navItems: Array<{ id: AppView; label: string; icon: React.ReactNode }> = [
    { id: 'today', label: t.nav.today, icon: <CalendarDays size={18} strokeWidth={1.75} /> },
    { id: 'habits', label: t.nav.habits, icon: <CheckCircle2 size={18} strokeWidth={1.75} /> },
    { id: 'study', label: t.nav.study, icon: <BookOpen size={18} strokeWidth={1.75} /> },
    { id: 'notes', label: t.nav.notes, icon: <FileText size={18} strokeWidth={1.75} /> },
    { id: 'settings', label: t.nav.settings, icon: <Settings size={18} strokeWidth={1.75} /> },
  ];

  const themeIcon =
    theme === 'amoled' ? (
      <Moon size={16} strokeWidth={1.75} />
    ) : theme === 'soft-dark' ? (
      <Sunset size={16} strokeWidth={1.75} />
    ) : (
      <Sun size={16} strokeWidth={1.75} />
    );

  return (
    <aside
      className={`hidden md:flex flex-col shrink-0 h-dvh sticky top-0 border-e border-subtle bg-surface transition-[width] duration-200 select-none ${
        collapsed ? 'w-[70px]' : 'w-[244px]'
      }`}
    >
      {/* Brand header */}
      <div className={`flex items-center ${collapsed ? 'justify-center px-2' : 'justify-between px-4'} h-16 border-b border-subtle`}>
        {!collapsed && (
          <button
            onClick={() => onSelectView('today')}
            className="flex items-center gap-2.5 text-start focus:outline-none"
          >
            <img src="./icons/icon.svg" alt="Mizan" className="w-8 h-8 rounded-lg" />
            <div className="leading-tight">
              <div className="font-semibold text-[15px] text-primary tracking-tight">{t.appName}</div>
              <div className="text-[11px] text-muted">{t.appSubtitle}</div>
            </div>
          </button>
        )}
        {collapsed && (
          <button onClick={() => onSelectView('today')} className="focus:outline-none" title={t.appName}>
            <img src="./icons/icon.svg" alt="Mizan" className="w-8 h-8 rounded-lg" />
          </button>
        )}
      </div>

      {/* Quick Capture CTA */}
      <div className="px-3 pt-3 pb-2">
        <button
          id="sidebar-quick-capture"
          onClick={onOpenQuickCapture}
          className={`w-full flex items-center ${
            collapsed ? 'justify-center px-0' : 'justify-between px-3'
          } h-9 rounded-lg border border-subtle bg-canvas hover:bg-surface-hover text-secondary hover:text-primary transition-colors text-[13px]`}
          title={`${t.nav.quickCapture} (Ctrl+K)`}
        >
          <span className="flex items-center gap-2">
            <Plus size={15} className="text-accent" />
            {!collapsed && <span>{t.nav.quickCapture}</span>}
          </span>
          {!collapsed && (
            <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-surface-active text-muted font-sans tabular-nums">
              ⌘K
            </kbd>
          )}
        </button>
      </div>

      {/* Main Nav */}
      <nav className="flex-1 px-2.5 py-2 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const active = view === item.id;
          return (
            <button
              key={item.id}
              id={`nav-${item.id}`}
              onClick={() => onSelectView(item.id)}
              title={collapsed ? item.label : undefined}
              className={`w-full flex items-center ${
                collapsed ? 'justify-center px-0' : 'gap-3 px-3'
              } h-10 rounded-xl text-[13.5px] font-medium transition-colors ${
                active
                  ? 'bg-accent-soft text-accent'
                  : 'text-secondary hover:bg-surface-hover hover:text-primary'
              }`}
            >
              {item.icon}
              {!collapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}

        <div className="my-3 border-t border-subtle mx-1" />

        {/* Secondary tool triggers */}
        <button
          id="nav-open-ai"
          onClick={onOpenAi}
          title={collapsed ? t.nav.assistant : undefined}
          className={`w-full flex items-center ${
            collapsed ? 'justify-center px-0' : 'gap-3 px-3'
          } h-10 rounded-xl text-[13.5px] font-medium text-primary bg-canvas border border-accent hover:bg-accent-soft transition-colors`}
        >
          <Sparkles size={17} strokeWidth={1.75} className="text-accent shrink-0" />
          {!collapsed && <span className="truncate">{t.nav.assistant}</span>}
        </button>

        <button
          id="nav-open-focus"
          onClick={onOpenFocus}
          title={collapsed ? t.nav.focus : undefined}
          className={`w-full flex items-center ${
            collapsed ? 'justify-center px-0' : 'gap-3 px-3'
          } h-9 rounded-xl text-[13px] text-secondary hover:bg-surface-hover hover:text-primary transition-colors`}
        >
          <Timer size={16} strokeWidth={1.75} />
          {!collapsed && <span className="truncate">{t.nav.focus}</span>}
        </button>

        <button
          id="nav-open-shutdown"
          onClick={onOpenShutdown}
          title={collapsed ? t.nav.shutdown : undefined}
          className={`w-full flex items-center ${
            collapsed ? 'justify-center px-0' : 'gap-3 px-3'
          } h-9 rounded-xl text-[13px] text-secondary hover:bg-surface-hover hover:text-primary transition-colors`}
        >
          <Moon size={16} strokeWidth={1.75} />
          {!collapsed && <span className="truncate">{t.nav.shutdown}</span>}
        </button>
      </nav>

      {/* Footer controls */}
      <div className="p-2.5 border-t border-subtle space-y-1">
        <div className={`flex items-center ${collapsed ? 'flex-col gap-1' : 'justify-between gap-1'}`}>
          <button
            id="btn-toggle-lang"
            onClick={onToggleLang}
            className={`mizan-btn-ghost flex items-center justify-center gap-1.5 ${
              collapsed ? 'w-10 h-9' : 'flex-1 h-9 px-2 text-[12px] font-medium'
            }`}
            title={lang === 'ar' ? 'Switch to English' : 'التبديل للعربية'}
          >
            <Globe size={15} />
            {!collapsed && <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>}
          </button>

          <button
            id="btn-cycle-theme"
            onClick={onCycleTheme}
            className={`mizan-btn-ghost flex items-center justify-center gap-1.5 ${
              collapsed ? 'w-10 h-9' : 'flex-1 h-9 px-2 text-[12px] font-medium'
            }`}
            title={t.settings.themes[theme]}
          >
            {themeIcon}
            {!collapsed && (
              <span className="truncate">
                {theme === 'amoled' ? 'AMOLED' : theme === 'soft-dark' ? 'Dark' : 'Light'}
              </span>
            )}
          </button>

          <button
            id="btn-collapse-sidebar"
            onClick={onToggleCollapse}
            className="mizan-btn-ghost w-9 h-9 flex items-center justify-center shrink-0"
            title={collapsed ? 'Expand' : 'Collapse'}
          >
            {collapsed ? (
              isRtl ? <ChevronLeft size={16} /> : <PanelLeftOpen size={16} />
            ) : isRtl ? (
              <ChevronRight size={16} />
            ) : (
              <PanelLeftClose size={16} />
            )}
          </button>
        </div>
      </div>
    </aside>
  );
};

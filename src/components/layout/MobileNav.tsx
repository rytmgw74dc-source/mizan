import React from 'react';
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  FileText,
  Settings,
} from 'lucide-react';
import type { AppView, Language } from '../../types';
import { getTranslations } from '../../i18n/translations';

interface MobileNavProps {
  view: AppView;
  onSelectView: (v: AppView) => void;
  lang: Language;
}

export const MobileNav: React.FC<MobileNavProps> = ({ view, onSelectView, lang }) => {
  const t = getTranslations(lang);
  const items: Array<{ id: AppView; label: string; icon: React.ReactNode }> = [
    { id: 'today', label: t.nav.today, icon: <CalendarDays size={20} strokeWidth={1.75} /> },
    { id: 'habits', label: t.nav.habits, icon: <CheckCircle2 size={20} strokeWidth={1.75} /> },
    { id: 'study', label: t.nav.study, icon: <BookOpen size={20} strokeWidth={1.75} /> },
    { id: 'notes', label: t.nav.notes, icon: <FileText size={20} strokeWidth={1.75} /> },
    { id: 'settings', label: t.nav.settings, icon: <Settings size={20} strokeWidth={1.75} /> },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-subtle bg-surface/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]">
      <div className="flex items-center justify-around h-16 px-1">
        {items.map((item) => {
          const active = view === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectView(item.id)}
              className={`flex flex-col items-center justify-center gap-1 flex-1 h-full text-[10.5px] font-medium transition-colors ${
                active ? 'text-accent' : 'text-muted'
              }`}
            >
              {item.icon}
              <span className="truncate max-w-[64px]">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

import React from 'react';
import {
  CheckSquare,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  MessageSquareQuote,
  Minus,
  Info,
} from 'lucide-react';
import type { Language } from '../../types';
import { getTranslations } from '../../i18n/translations';

export interface SlashOption {
  id: string;
  label: string;
  snippet: string;
  icon: React.ReactNode;
}

export function getSlashOptions(lang: Language): SlashOption[] {
  const t = getTranslations(lang);
  return [
    { id: 'h1', label: t.notes.slashItems.h1, snippet: '# ', icon: <Heading1 size={15} /> },
    { id: 'h2', label: t.notes.slashItems.h2, snippet: '## ', icon: <Heading2 size={15} /> },
    { id: 'h3', label: t.notes.slashItems.h3, snippet: '### ', icon: <Heading3 size={15} /> },
    { id: 'checkbox', label: t.notes.slashItems.checkbox, snippet: '- [ ] ', icon: <CheckSquare size={15} /> },
    { id: 'bullet', label: t.notes.slashItems.bullet, snippet: '- ', icon: <List size={15} /> },
    { id: 'numbered', label: t.notes.slashItems.numbered, snippet: '1. ', icon: <ListOrdered size={15} /> },
    { id: 'callout', label: t.notes.slashItems.callout, snippet: '::: ', icon: <Info size={15} /> },
    { id: 'code', label: t.notes.slashItems.code, snippet: '```\n\n```', icon: <Code2 size={15} /> },
    { id: 'quote', label: t.notes.slashItems.quote, snippet: '> ', icon: <MessageSquareQuote size={15} /> },
    { id: 'divider', label: t.notes.slashItems.divider, snippet: '\n---\n', icon: <Minus size={15} /> },
  ];
}

interface SlashMenuProps {
  lang: Language;
  filter: string;
  activeIndex: number;
  onSelect: (opt: SlashOption) => void;
}

export const SlashMenu: React.FC<SlashMenuProps> = ({
  lang,
  filter,
  activeIndex,
  onSelect,
}) => {
  const options = getSlashOptions(lang).filter(
    (o) =>
      !filter ||
      o.label.toLowerCase().includes(filter.toLowerCase()) ||
      o.id.toLowerCase().includes(filter.toLowerCase())
  );

  if (options.length === 0) return null;

  return (
    <div className="absolute z-30 top-10 start-0 w-60 rounded-xl bg-surface border border-strong shadow-[var(--shadow-elevated)] p-1.5 max-h-64 overflow-y-auto animate-fade-in">
      {options.map((opt, idx) => (
        <button
          key={opt.id}
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            onSelect(opt);
          }}
          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] text-start transition-colors ${
            idx === activeIndex
              ? 'bg-accent-soft text-accent'
              : 'text-primary hover:bg-surface-hover'
          }`}
        >
          <span className="text-muted shrink-0">{opt.icon}</span>
          <span className="truncate">{opt.label}</span>
        </button>
      ))}
    </div>
  );
};

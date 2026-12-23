import React from 'react';
import { ArrowUpRight, Link2 } from 'lucide-react';
import type { Language, NotePage } from '../../types';
import { getTranslations } from '../../i18n/translations';

interface BacklinksPanelProps {
  lang: Language;
  backlinks: NotePage[];
  onOpenNote: (noteId: string) => void;
}

export const BacklinksPanel: React.FC<BacklinksPanelProps> = ({
  lang,
  backlinks,
  onOpenNote,
}) => {
  const t = getTranslations(lang);

  return (
    <div className="pt-4 mt-6 border-t border-subtle space-y-2.5">
      <div className="flex items-center gap-1.5 text-[12px] font-semibold text-muted">
        <Link2 size={13} />
        <span>
          {t.notes.backlinksTitle} ({backlinks.length})
        </span>
      </div>
      {backlinks.length === 0 ? (
        <p className="text-[12px] text-muted">{t.notes.noBacklinks}</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {backlinks.map((note) => (
            <button
              key={note.id}
              onClick={() => onOpenNote(note.id)}
              className="h-8 px-3 rounded-lg bg-canvas border border-subtle hover:border-accent text-[12.5px] text-primary inline-flex items-center gap-1.5 transition-colors"
            >
              <span>{note.icon}</span>
              <span className="truncate max-w-[200px]">{note.title}</span>
              <ArrowUpRight size={12} className="text-muted" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CalendarDays, FolderPlus, Plus, Search } from 'lucide-react';
import { db } from '../../db/database';
import type { Language, NotePage } from '../../types';
import { getTranslations } from '../../i18n/translations';
import { uid } from '../../utils/date';
import { BlockEditor } from './BlockEditor';

interface NotesViewProps {
  lang: Language;
  todayKey: string;
  activeNoteId: string | null;
  onSelectNote: (id: string | null) => void;
  onNotify: (msg: string) => void;
}

export const NotesView: React.FC<NotesViewProps> = ({
  lang,
  todayKey,
  activeNoteId,
  onSelectNote,
  onNotify,
}) => {
  const t = getTranslations(lang);
  const spaces = useLiveQuery(() => db.spaces.orderBy('order').toArray(), [], []);
  const notes = useLiveQuery(() => db.notes.orderBy('updatedAt').reverse().toArray(), [], []);

  const [selectedSpace, setSelectedSpace] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [addingSpace, setAddingSpace] = useState(false);
  const [newSpaceName, setNewSpaceName] = useState('');

  // Auto-select first note if none selected
  useEffect(() => {
    if (!activeNoteId && notes.length > 0) {
      onSelectNote(notes[0].id);
    }
  }, [activeNoteId, notes, onSelectNote]);

  const filteredNotes = useMemo(() => {
    return notes.filter((n) => {
      if (selectedSpace !== 'all' && n.spaceId !== selectedSpace) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [notes, selectedSpace, search]);

  const activeNote = notes.find((n) => n.id === activeNoteId) || null;

  const ensureDailyScratchpad = async () => {
    const existing = notes.find((n) => n.isDailyScratchpad && n.date === todayKey);
    if (existing) {
      onSelectNote(existing.id);
      return;
    }
    const journalSpace = spaces.find((s) => s.id === 'space_journal') || spaces[0];
    let spaceId = journalSpace?.id;
    if (!spaceId) {
      spaceId = 'space_journal';
      await db.spaces.put({
        id: spaceId,
        name: lang === 'ar' ? 'اليوميات' : 'Journal',
        icon: '📓',
        order: 0,
      });
    }
    const id = `note_daily_${todayKey}`;
    await db.notes.put({
      id,
      spaceId,
      title: lang === 'ar' ? `مسودة اليوم — ${todayKey}` : `Daily Scratchpad — ${todayKey}`,
      icon: '🗓️',
      content: `# ${todayKey}\n\n`,
      date: todayKey,
      isDailyScratchpad: true,
      updatedAt: Date.now(),
      createdAt: Date.now(),
    });
    onSelectNote(id);
  };

  const handleCreateNote = async () => {
    let spaceId = selectedSpace !== 'all' ? selectedSpace : spaces[0]?.id;
    if (!spaceId) {
      spaceId = 'space_personal';
      await db.spaces.put({
        id: spaceId,
        name: lang === 'ar' ? 'شخصي' : 'Personal',
        icon: '🌿',
        order: 0,
      });
    }
    const id = uid('note');
    await db.notes.put({
      id,
      spaceId,
      title: '',
      icon: '📄',
      content: '',
      isDailyScratchpad: false,
      updatedAt: Date.now(),
      createdAt: Date.now(),
    });
    onSelectNote(id);
  };

  const handleAddSpace = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newSpaceName.trim();
    if (!clean) return;
    const id = uid('space');
    await db.spaces.put({ id, name: clean, icon: '📁', order: spaces.length });
    setNewSpaceName('');
    setAddingSpace(false);
    setSelectedSpace(id);
  };

  const handleUpdateNote = async (patch: Partial<NotePage>) => {
    if (!activeNote) return;
    await db.notes.update(activeNote.id, patch);
  };

  const handleDeleteNote = async () => {
    if (!activeNote) return;
    const next = notes.find((n) => n.id !== activeNote.id)?.id || null;
    await db.notes.delete(activeNote.id);
    onSelectNote(next);
  };

  const handleExportMd = () => {
    if (!activeNote) return;
    const blob = new Blob([activeNote.content || `# ${activeNote.title}`], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(activeNote.title || 'mizan-note').replace(/[/\\?%*:|"<>]/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(lang === 'ar' ? 'تم تصدير الملاحظة (.md)' : 'Note exported as Markdown');
  };

  return (
    <div className="space-y-4 animate-fade-up">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h1 className="text-[20px] md:text-[22px] font-semibold tracking-tight text-primary">
          {t.notes.title}
        </h1>
        <div className="flex items-center gap-2">
          <button
            onClick={ensureDailyScratchpad}
            className="h-9 px-3 rounded-xl border border-subtle bg-surface hover:border-accent text-[12.5px] font-medium text-primary inline-flex items-center gap-1.5 transition-colors"
          >
            <CalendarDays size={14} className="text-accent" />
            <span>{t.notes.dailyScratchpad}</span>
          </button>
          <button
            id="btn-new-note"
            onClick={handleCreateNote}
            className="mizan-btn-primary h-9 px-3.5 text-[13px] inline-flex items-center gap-1.5"
          >
            <Plus size={15} />
            <span>{t.notes.newNote}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Spaces & Notes List */}
        <div className="lg:col-span-4 mizan-card p-3.5 space-y-3">
          <div className="relative">
            <Search size={14} className="absolute top-1/2 -translate-y-1/2 start-3 text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.common.search}
              className="mizan-input w-full h-9 ps-8 pe-3 text-[13px]"
            />
          </div>

          {/* Space chips */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={() => setSelectedSpace('all')}
              className={`h-7 px-2.5 rounded-lg text-[11.5px] font-medium transition-colors ${
                selectedSpace === 'all'
                  ? 'bg-accent-soft text-accent'
                  : 'bg-canvas text-muted hover:text-primary border border-subtle'
              }`}
            >
              {t.common.all}
            </button>
            {spaces.map((sp) => (
              <button
                key={sp.id}
                onClick={() => setSelectedSpace(sp.id)}
                className={`h-7 px-2.5 rounded-lg text-[11.5px] font-medium inline-flex items-center gap-1 transition-colors ${
                  selectedSpace === sp.id
                    ? 'bg-accent-soft text-accent'
                    : 'bg-canvas text-secondary hover:text-primary border border-subtle'
                }`}
              >
                <span>{sp.icon}</span>
                <span>{sp.name}</span>
              </button>
            ))}
            <button
              onClick={() => setAddingSpace((s) => !s)}
              className="h-7 px-2 rounded-lg border border-dashed border-subtle text-muted hover:text-primary hover:border-strong"
              title={t.notes.newSpace}
            >
              <FolderPlus size={13} />
            </button>
          </div>

          {addingSpace && (
            <form onSubmit={handleAddSpace} className="flex gap-1.5">
              <input
                type="text"
                value={newSpaceName}
                onChange={(e) => setNewSpaceName(e.target.value)}
                placeholder={t.notes.spaceName}
                className="mizan-input flex-1 h-8 px-2.5 text-[12px]"
                autoFocus
              />
              <button type="submit" className="mizan-btn-primary h-8 px-3 text-[12px]">
                {t.common.add}
              </button>
            </form>
          )}

          {/* Notes list */}
          <div className="space-y-1 max-h-[420px] overflow-y-auto pt-1">
            {filteredNotes.length === 0 ? (
              <div className="py-6 text-center text-[12.5px] text-muted">{t.common.empty}</div>
            ) : (
              filteredNotes.map((n) => {
                const active = n.id === activeNoteId;
                return (
                  <button
                    key={n.id}
                    onClick={() => onSelectNote(n.id)}
                    className={`w-full text-start px-3 py-2.5 rounded-xl transition-colors flex items-center gap-2.5 ${
                      active
                        ? 'bg-surface-active text-primary border border-strong'
                        : 'text-secondary hover:bg-surface-hover border border-transparent'
                    }`}
                  >
                    <span className="text-[16px] shrink-0">{n.icon}</span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-medium truncate text-primary">
                        {n.title || t.notes.untitled}
                      </div>
                      <div className="text-[11px] text-muted truncate">
                        {n.content.replace(/[#>*:`]/g, '').slice(0, 48) || '...'}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Editor */}
        <div className="lg:col-span-8">
          {activeNote ? (
            <BlockEditor
              lang={lang}
              note={activeNote}
              allNotes={notes}
              onUpdate={handleUpdateNote}
              onDelete={handleDeleteNote}
              onOpenNote={onSelectNote}
              onExportMd={handleExportMd}
            />
          ) : (
            <div className="mizan-card py-16 text-center space-y-3">
              <p className="text-[13.5px] text-muted">{t.common.empty}</p>
              <button onClick={handleCreateNote} className="mizan-btn-primary h-9 px-4 text-[13px]">
                {t.notes.newNote}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

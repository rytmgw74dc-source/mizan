import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  Eye,
  Info,
  PenLine,
  Trash2,
} from 'lucide-react';
import type { Language, NotePage } from '../../types';
import { getTranslations } from '../../i18n/translations';
import { getSlashOptions, SlashMenu, type SlashOption } from './SlashMenu';
import { BacklinksPanel } from './BacklinksPanel';

interface BlockEditorProps {
  lang: Language;
  note: NotePage;
  allNotes: NotePage[];
  onUpdate: (patch: Partial<NotePage>) => void;
  onDelete: () => void;
  onOpenNote: (noteId: string) => void;
  onExportMd: () => void;
}

const NOTE_ICONS = ['📄', '⚖️', '🧠', '📚', '🗓️', '💡', '🌿', '🚀', '📓', '✨'];

export const BlockEditor: React.FC<BlockEditorProps> = ({
  lang,
  note,
  allNotes,
  onUpdate,
  onDelete,
  onOpenNote,
  onExportMd,
}) => {
  const t = getTranslations(lang);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [slashOpen, setSlashOpen] = useState(false);
  const [slashFilter, setSlashFilter] = useState('');
  const [slashIndex, setSlashIndex] = useState(0);
  const [slashPos, setSlashPos] = useState(0);
  const [showIcons, setShowIcons] = useState(false);

  const wordCount = useMemo(() => {
    const trimmed = note.content.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  }, [note.content]);

  // Compute backlinks: other notes referencing [[note.title]]
  const backlinks = useMemo(() => {
    const title = note.title.trim().toLowerCase();
    if (!title) return [];
    return allNotes.filter(
      (n) =>
        n.id !== note.id &&
        n.content.toLowerCase().includes(`[[${title}]]`)
    );
  }, [allNotes, note.id, note.title]);

  const handleContentChange = (val: string, cursorPos: number) => {
    onUpdate({ content: val, updatedAt: Date.now() });

    const textBefore = val.slice(0, cursorPos);
    const match = textBefore.match(/(?:^|\s)\/([^\s/]*)$/);
    if (match) {
      setSlashOpen(true);
      setSlashFilter(match[1] || '');
      setSlashIndex(0);
      setSlashPos(cursorPos - (match[1]?.length || 0) - 1);
    } else {
      setSlashOpen(false);
    }
  };

  const insertSlashOption = (opt: SlashOption) => {
    const el = textareaRef.current;
    const content = note.content;
    const cursor = el?.selectionStart ?? content.length;
    const before = content.slice(0, slashPos);
    const after = content.slice(cursor);
    const next = `${before}${opt.snippet}${after}`;
    onUpdate({ content: next, updatedAt: Date.now() });
    setSlashOpen(false);
    requestAnimationFrame(() => {
      if (el) {
        el.focus();
        const nextPos = before.length + (opt.id === 'code' ? 4 : opt.snippet.length);
        el.setSelectionRange(nextPos, nextPos);
      }
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!slashOpen) return;
    const options = getSlashOptions(lang).filter(
      (o) =>
        !slashFilter ||
        o.label.toLowerCase().includes(slashFilter.toLowerCase()) ||
        o.id.toLowerCase().includes(slashFilter.toLowerCase())
    );
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSlashIndex((i) => (i + 1) % Math.max(1, options.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSlashIndex((i) => (i - 1 + options.length) % Math.max(1, options.length));
    } else if (e.key === 'Enter' && options[slashIndex]) {
      e.preventDefault();
      insertSlashOption(options[slashIndex]);
    } else if (e.key === 'Escape') {
      setSlashOpen(false);
    }
  };

  const toggleCheckboxLine = (lineIdx: number) => {
    const lines = note.content.split('\n');
    const line = lines[lineIdx];
    if (/^- \[ \] /.test(line)) {
      lines[lineIdx] = line.replace(/^- \[ \] /, '- [x] ');
    } else if (/^- \[x\] /i.test(line)) {
      lines[lineIdx] = line.replace(/^- \[x\] /i, '- [ ] ');
    }
    onUpdate({ content: lines.join('\n'), updatedAt: Date.now() });
  };

  const renderInlineLinks = (text: string) => {
    const parts = text.split(/(\[\[[^\]]+\]\]|`[^`]+`)/g);
    return parts.map((part, idx) => {
      const m = part.match(/^\[\[([^\]]+)\]\]$/);
      if (m) {
        const targetTitle = m[1].trim();
        const target = allNotes.find(
          (n) => n.title.trim().toLowerCase() === targetTitle.toLowerCase()
        );
        return (
          <button
            key={idx}
            onClick={() => target && onOpenNote(target.id)}
            className="inline-flex items-center px-1.5 py-0.5 mx-0.5 rounded bg-accent-soft text-accent text-[0.92em] hover:underline"
          >
            {target ? `${target.icon} ` : ''}
            {targetTitle}
          </button>
        );
      }
      const c = part.match(/^`([^`]+)`$/);
      if (c) {
        return (
          <code
            key={idx}
            dir="ltr"
            className="px-1.5 py-0.5 mx-0.5 rounded bg-surface-active border border-subtle text-[0.86em] font-mono text-accent"
          >
            {c[1]}
          </code>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  const renderPreview = () => {
    const lines = note.content.split('\n');
    const nodes: React.ReactNode[] = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      if (line.startsWith('```')) {
        const codeLines: string[] = [];
        i++;
        while (i < lines.length && !lines[i].startsWith('```')) {
          codeLines.push(lines[i]);
          i++;
        }
        nodes.push(
          <pre
            key={`code-${i}`}
            dir="ltr"
            className="p-3.5 rounded-xl bg-canvas border border-subtle text-[12.5px] font-mono text-primary overflow-x-auto my-2"
          >
            <code>{codeLines.join('\n')}</code>
          </pre>
        );
      } else if (line.startsWith('# ')) {
        nodes.push(
          <h1 key={i} className="text-[22px] font-bold text-primary mt-4 mb-2">
            {renderInlineLinks(line.slice(2))}
          </h1>
        );
      } else if (line.startsWith('## ')) {
        nodes.push(
          <h2 key={i} className="text-[18px] font-semibold text-primary mt-3 mb-1.5">
            {renderInlineLinks(line.slice(3))}
          </h2>
        );
      } else if (line.startsWith('### ')) {
        nodes.push(
          <h3 key={i} className="text-[15px] font-semibold text-primary mt-2.5 mb-1">
            {renderInlineLinks(line.slice(4))}
          </h3>
        );
      } else if (/^- \[([ xX])\] /.test(line)) {
        const checked = /^- \[x\] /i.test(line);
        const lineIdx = i;
        const text = line.replace(/^- \[[ xX]\] /, '');
        nodes.push(
          <div key={i} className="flex items-start gap-2.5 my-1">
            <button
              onClick={() => toggleCheckboxLine(lineIdx)}
              className={`mt-1 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                checked ? 'bg-accent border-accent text-[#03150E]' : 'border-strong'
              }`}
            >
              {checked && <Check size={11} strokeWidth={3} />}
            </button>
            <span className={`text-[14px] leading-relaxed ${checked ? 'line-through text-muted' : 'text-primary'}`}>
              {renderInlineLinks(text)}
            </span>
          </div>
        );
      } else if (line.startsWith('::: ')) {
        nodes.push(
          <div
            key={i}
            className="flex items-start gap-2.5 p-3 my-2 rounded-xl bg-accent-soft/60 border border-accent text-[13.5px] text-primary"
          >
            <Info size={16} className="text-accent shrink-0 mt-0.5" />
            <span>{renderInlineLinks(line.slice(4))}</span>
          </div>
        );
      } else if (line.startsWith('> ')) {
        nodes.push(
          <blockquote
            key={i}
            className="border-s-2 border-accent ps-3.5 py-1 my-2 text-[14.5px] italic text-secondary"
          >
            {renderInlineLinks(line.slice(2))}
          </blockquote>
        );
      } else if (line.trim() === '---') {
        nodes.push(<hr key={i} className="border-subtle my-4" />);
      } else if (line.startsWith('- ')) {
        nodes.push(
          <div key={i} className="flex items-start gap-2 my-1 text-[14px] text-primary">
            <span className="text-accent mt-0.5">•</span>
            <span>{renderInlineLinks(line.slice(2))}</span>
          </div>
        );
      } else if (/^\d+\.\s/.test(line)) {
        nodes.push(
          <div key={i} className="my-1 text-[14px] text-primary ps-2">
            {renderInlineLinks(line)}
          </div>
        );
      } else if (line.trim() === '') {
        nodes.push(<div key={i} className="h-2.5" />);
      } else {
        nodes.push(
          <p key={i} className="text-[14.5px] leading-relaxed text-primary my-1">
            {renderInlineLinks(line)}
          </p>
        );
      }
      i++;
    }

    return nodes;
  };

  return (
    <div className="mizan-card p-4 md:p-6 flex flex-col min-h-[540px]">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-subtle flex-wrap">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setMode('edit')}
            className={`h-8 px-3 rounded-lg text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors ${
              mode === 'edit' ? 'bg-surface-active text-primary' : 'text-muted hover:text-primary'
            }`}
          >
            <PenLine size={13} />
            <span>{lang === 'ar' ? 'تحرير' : 'Edit'}</span>
          </button>
          <button
            onClick={() => setMode('preview')}
            className={`h-8 px-3 rounded-lg text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors ${
              mode === 'preview' ? 'bg-surface-active text-primary' : 'text-muted hover:text-primary'
            }`}
          >
            <Eye size={13} />
            <span>{lang === 'ar' ? 'عرض' : 'Preview'}</span>
          </button>
          <span className="hidden sm:inline text-[11px] text-muted ms-2">{t.notes.slashHint}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-muted tabular-nums me-1">
            {wordCount} {t.notes.words}
          </span>
          <button
            onClick={onExportMd}
            className="h-8 px-2.5 rounded-lg border border-subtle text-[12px] text-secondary hover:text-primary hover:bg-surface-hover inline-flex items-center gap-1.5 transition-colors"
            title={t.notes.exportMd}
          >
            <Download size={13} />
            <span className="hidden sm:inline">.md</span>
          </button>
          <button
            onClick={onDelete}
            className="mizan-btn-ghost w-8 h-8 flex items-center justify-center hover:text-danger"
            title={t.common.delete}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Icon + Title */}
      <div className="flex items-center gap-2.5 mb-3 relative">
        <button
          onClick={() => setShowIcons((s) => !s)}
          className="w-10 h-10 rounded-xl bg-canvas border border-subtle hover:border-strong text-[22px] flex items-center justify-center shrink-0"
        >
          {note.icon}
        </button>
        {showIcons && (
          <div className="absolute top-12 start-0 z-20 p-2 rounded-xl bg-surface border border-strong shadow-[var(--shadow-elevated)] flex flex-wrap gap-1 w-52">
            {NOTE_ICONS.map((ic) => (
              <button
                key={ic}
                onClick={() => {
                  onUpdate({ icon: ic, updatedAt: Date.now() });
                  setShowIcons(false);
                }}
                className="w-8 h-8 rounded-lg hover:bg-surface-hover text-[18px] flex items-center justify-center"
              >
                {ic}
              </button>
            ))}
          </div>
        )}
        <input
          type="text"
          value={note.title}
          onChange={(e) => onUpdate({ title: e.target.value, updatedAt: Date.now() })}
          placeholder={t.notes.untitled}
          className="flex-1 bg-transparent text-[22px] md:text-[26px] font-bold text-primary placeholder:text-muted outline-none"
        />
      </div>

      {/* Editor / Preview Area */}
      <div className="flex-1 relative">
        {mode === 'edit' ? (
          <>
            <textarea
              ref={textareaRef}
              value={note.content}
              onChange={(e) => handleContentChange(e.target.value, e.target.selectionStart)}
              onKeyDown={handleKeyDown}
              onBlur={() => setTimeout(() => setSlashOpen(false), 120)}
              placeholder={t.notes.placeholder}
              className="w-full min-h-[340px] bg-transparent text-[14.5px] leading-[1.8] text-primary placeholder:text-muted outline-none resize-y"
            />
            {slashOpen && (
              <SlashMenu
                lang={lang}
                filter={slashFilter}
                activeIndex={slashIndex}
                onSelect={insertSlashOption}
              />
            )}
          </>
        ) : (
          <div className="min-h-[340px]">{renderPreview()}</div>
        )}
      </div>

      {/* Backlinks Panel */}
      <BacklinksPanel lang={lang} backlinks={backlinks} onOpenNote={onOpenNote} />
    </div>
  );
};

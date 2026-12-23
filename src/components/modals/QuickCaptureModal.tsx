import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { BookOpen, CheckSquare, FileText, Sparkles, X } from 'lucide-react';
import { db } from '../../db/database';
import type { Language } from '../../types';
import { getTranslations } from '../../i18n/translations';
import { uid } from '../../utils/date';

interface QuickCaptureModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  todayKey: string;
  onOpenAiWithPrompt: (prompt?: string) => void;
  onOpenNote: (id: string) => void;
  onNotify: (msg: string) => void;
}

type CaptureTab = 'task' | 'study' | 'note' | 'ai';

export const QuickCaptureModal: React.FC<QuickCaptureModalProps> = ({
  open,
  onClose,
  lang,
  todayKey,
  onOpenAiWithPrompt,
  onOpenNote,
  onNotify,
}) => {
  const t = getTranslations(lang);
  const subjects = useLiveQuery(() => db.subjects.toArray(), [], []);
  const [tab, setTab] = useState<CaptureTab>('task');
  const [text, setText] = useState('');
  const [subjectId, setSubjectId] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = text.trim();

    if (tab === 'ai') {
      onClose();
      onOpenAiWithPrompt(clean || undefined);
      setText('');
      return;
    }

    if (!clean) return;

    if (tab === 'task') {
      const count = await db.tasks.where('date').equals(todayKey).count();
      await db.tasks.put({
        id: uid('task'),
        title: clean,
        date: todayKey,
        completed: false,
        energy: 'medium',
        durationMinutes: 30,
        periodId: null,
        startMinutes: null,
        order: count,
        createdAt: Date.now(),
      });
      onNotify(lang === 'ar' ? 'أُضيفت المهمة إلى صندوق اليوم' : "Task added to Today's Inbox");
    } else if (tab === 'study') {
      const targetSubj = subjectId || subjects[0]?.id;
      if (!targetSubj) {
        onNotify(lang === 'ar' ? 'أضف مادة أولاً من قسم المذاكرة' : 'Add a subject first in Study');
        return;
      }
      const count = await db.studyItems.where('subjectId').equals(targetSubj).count();
      await db.studyItems.put({
        id: uid('study'),
        subjectId: targetSubj,
        title: clean,
        type: 'chapter',
        status: 'not_started',
        estimatedMinutes: 45,
        order: count,
        createdAt: Date.now(),
      });
      onNotify(lang === 'ar' ? 'أُضيف عنصر المذاكرة' : 'Study item added');
    } else if (tab === 'note') {
      const id = uid('note');
      await db.notes.put({
        id,
        spaceId: 'space_personal',
        title: clean,
        icon: '📝',
        content: `# ${clean}\n\n`,
        isDailyScratchpad: false,
        updatedAt: Date.now(),
        createdAt: Date.now(),
      });
      onOpenNote(id);
    }

    setText('');
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] p-4 bg-overlay backdrop-blur-sm animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="mizan-card w-full max-w-lg p-4 space-y-3 shadow-[var(--shadow-elevated)]"
      >
        {/* Tabs */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            {[
              { id: 'task' as const, label: t.quick.tabTask, icon: <CheckSquare size={13} /> },
              { id: 'study' as const, label: t.quick.tabStudy, icon: <BookOpen size={13} /> },
              { id: 'note' as const, label: t.quick.tabNote, icon: <FileText size={13} /> },
              { id: 'ai' as const, label: t.quick.tabAi, icon: <Sparkles size={13} /> },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`h-8 px-2.5 rounded-lg text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors ${
                  tab === item.id
                    ? 'bg-accent-soft text-accent'
                    : 'text-muted hover:text-primary hover:bg-surface-hover'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
          <button onClick={onClose} className="mizan-btn-ghost w-7 h-7 flex items-center justify-center">
            <X size={15} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-2.5">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t.quick.placeholder}
            className="mizan-input w-full h-11 px-3.5 text-[14px]"
            autoFocus
          />

          {tab === 'study' && subjects.length > 0 && (
            <select
              value={subjectId || subjects[0]?.id || ''}
              onChange={(e) => setSubjectId(e.target.value)}
              className="mizan-input w-full h-9 px-3 text-[12.5px]"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.icon} {s.name}
                </option>
              ))}
            </select>
          )}

          <div className="flex justify-end gap-2">
            <button type="submit" className="mizan-btn-primary h-9 px-4 text-[13px]">
              {tab === 'ai' ? t.quick.openAi : t.common.add}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

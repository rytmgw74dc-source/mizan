import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { Language, SubjectItem } from '../../types';
import { getTranslations } from '../../i18n/translations';
import { uid } from '../../utils/date';

interface SubjectModalProps {
  lang: Language;
  initial?: SubjectItem | null;
  onSave: (subject: SubjectItem) => void;
  onClose: () => void;
}

const COLORS = ['#10B981', '#38BDF8', '#F59E0B', '#F43F5E', '#14B8A6', '#94A3B8'];
const ICONS = ['🧠', '⚙️', '📐', '💻', '📚', '🧪', '⚖️', '🩺'];

export const SubjectModal: React.FC<SubjectModalProps> = ({
  lang,
  initial,
  onSave,
  onClose,
}) => {
  const t = getTranslations(lang);
  const [name, setName] = useState(initial?.name || '');
  const [icon, setIcon] = useState(initial?.icon || '📚');
  const [color, setColor] = useState(initial?.color || '#10B981');
  const [examDate, setExamDate] = useState(initial?.examDate || '');
  const [revisionBufferDays, setRevisionBufferDays] = useState(
    initial?.revisionBufferDays ?? 3
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return;
    onSave({
      id: initial?.id || uid('subj'),
      name: clean,
      icon,
      color,
      examDate: examDate || null,
      revisionBufferDays: Math.max(0, revisionBufferDays),
      createdAt: initial?.createdAt || Date.now(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-overlay backdrop-blur-sm animate-fade-in">
      <div className="mizan-card w-full max-w-md p-5 space-y-4 shadow-[var(--shadow-elevated)]">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-semibold text-primary">
            {initial ? t.common.edit : t.study.addSubject}
          </h2>
          <button onClick={onClose} className="mizan-btn-ghost w-8 h-8 flex items-center justify-center">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-secondary">{t.study.subjectName}</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mizan-input w-full h-10 px-3 text-[13.5px]"
              autoFocus
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[12px] font-medium text-secondary">
                {t.study.examDate} ({t.common.optional})
              </label>
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="mizan-input w-full h-10 px-2.5 text-[12.5px]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[12px] font-medium text-secondary">
                {t.study.revisionBuffer}
              </label>
              <input
                type="number"
                min={0}
                max={30}
                value={revisionBufferDays}
                onChange={(e) => setRevisionBufferDays(Number(e.target.value))}
                className="mizan-input w-full h-10 px-3 text-[13px] tabular-nums"
              />
            </div>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-2 pt-1">
            <div className="flex items-center gap-1">
              {ICONS.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  onClick={() => setIcon(ic)}
                  className={`w-8 h-8 rounded-lg text-[15px] border ${
                    icon === ic ? 'border-accent bg-accent-soft' : 'border-transparent hover:bg-surface-hover'
                  }`}
                >
                  {ic}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-5 h-5 rounded-full transition-transform ${
                    color === c ? 'scale-125 ring-2 ring-offset-2 ring-offset-[var(--bg-surface)] ring-white/50' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="mizan-btn-ghost h-9 px-4 text-[13px]">
              {t.common.cancel}
            </button>
            <button type="submit" className="mizan-btn-primary h-9 px-5 text-[13px]">
              {t.common.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

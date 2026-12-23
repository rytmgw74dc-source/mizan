import React, { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  FileText,
  KeyRound,
  Loader2,
  Send,
  Settings,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { db } from '../../db/database';
import type {
  AppSettings,
  ChatMessage,
  GeminiSuggestedAction,
  Language,
  PrayerLog,
  PrayerTimings,
  QadaState,
} from '../../types';
import { getTranslations } from '../../i18n/translations';
import { sendGeminiMessage } from '../../services/geminiService';
import { parseTimeToMinutes, uid } from '../../utils/date';
import { ActionCard } from './ActionCard';

interface GeminiDrawerProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  todayKey: string;
  settings: AppSettings;
  onSaveApiKey: (key: string) => void;
  onOpenSettings: () => void;
  timings: PrayerTimings;
  prayerLog: PrayerLog | null;
  qadaState: QadaState | null;
  activeNoteId: string | null;
  pendingPrompt: string | null;
  onConsumePendingPrompt: () => void;
  onNotify: (msg: string) => void;
}

export const GeminiDrawer: React.FC<GeminiDrawerProps> = ({
  open,
  onClose,
  lang,
  todayKey,
  settings,
  onSaveApiKey,
  onOpenSettings,
  timings,
  prayerLog,
  qadaState,
  activeNoteId,
  pendingPrompt,
  onConsumePendingPrompt,
  onNotify,
}) => {
  const t = getTranslations(lang);
  const isRtl = lang === 'ar';

  const messages = useLiveQuery(() => db.chatMessages.orderBy('createdAt').toArray(), [], []);
  const todayTasks = useLiveQuery(
    () => db.tasks.where('date').equals(todayKey).toArray(),
    [todayKey],
    []
  );
  const habits = useLiveQuery(() => db.habits.filter((h) => !h.archived).toArray(), [], []);
  const habitLogs = useLiveQuery(() => db.habitLogs.toArray(), [], []);
  const subjects = useLiveQuery(() => db.subjects.toArray(), [], []);
  const studyItems = useLiveQuery(() => db.studyItems.toArray(), [], []);
  const activeNote = useLiveQuery(
    () => (activeNoteId ? db.notes.get(activeNoteId) : undefined),
    [activeNoteId]
  );

  const [input, setInput] = useState('');
  const [inlineKey, setInlineKey] = useState('');
  const [includeNote, setIncludeNote] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const hasKey = Boolean(settings.geminiApiKey.trim());

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  const handleSend = async (textOverride?: string) => {
    const prompt = (textOverride ?? input).trim();
    if (!prompt || loading) return;
    setError(null);

    if (!hasKey) {
      setError(t.ai.noKeyTitle);
      return;
    }

    const userMsg: ChatMessage = {
      id: uid('msg'),
      role: 'user',
      content: prompt,
      createdAt: Date.now(),
    };
    await db.chatMessages.put(userMsg);
    if (!textOverride) setInput('');
    setLoading(true);

    try {
      const history = messages.map((m) => ({ role: m.role, content: m.content }));
      const result = await sendGeminiMessage({
        apiKey: settings.geminiApiKey,
        model: settings.geminiModel || 'gemini-2.5-flash',
        userMessage: prompt,
        history,
        context: {
          lang,
          timings,
          prayerLog,
          qadaState,
          tasks: todayTasks,
          habits,
          habitLogs,
          subjects,
          studyItems,
          activeNote: activeNote || null,
          includeNote,
        },
      });

      const assistantMsg: ChatMessage = {
        id: uid('msg'),
        role: 'assistant',
        content: result.text,
        actions: result.actions,
        createdAt: Date.now(),
      };
      await db.chatMessages.put(assistantMsg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(`${t.ai.errorPrefix} ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  // Trigger external one-tap prompts (e.g. from Study Hub "What's Left?")
  useEffect(() => {
    if (open && pendingPrompt && hasKey && !loading) {
      onConsumePendingPrompt();
      handleSend(pendingPrompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pendingPrompt, hasKey]);

  const handleApplyAction = async (msgId: string, action: GeminiSuggestedAction) => {
    const periodDefaultStart: Record<string, number> = {
      fajr_dhuhr: parseTimeToMinutes(timings.fajr) + 30,
      dhuhr_asr: parseTimeToMinutes(timings.dhuhr) + 20,
      asr_maghrib: parseTimeToMinutes(timings.asr) + 20,
      maghrib_isha: parseTimeToMinutes(timings.maghrib) + 20,
      after_isha: parseTimeToMinutes(timings.isha) + 20,
    };

    const startMin =
      action.type === 'schedule_task' && action.periodId
        ? action.startMinutes ?? periodDefaultStart[action.periodId] ?? 600
        : null;

    await db.tasks.put({
      id: uid('task'),
      title: action.title,
      date: todayKey,
      completed: false,
      energy: action.energy || 'medium',
      durationMinutes: action.durationMinutes || 30,
      periodId: action.type === 'schedule_task' ? action.periodId || null : null,
      startMinutes: startMin,
      order: todayTasks.length,
      createdAt: Date.now(),
    });

    const msg = await db.chatMessages.get(msgId);
    if (msg?.actions) {
      await db.chatMessages.update(msgId, {
        actions: msg.actions.map((a) =>
          a.id === action.id ? { ...a, applied: true } : a
        ),
      });
    }
    onNotify(t.ai.addedToPlan);
  };

  const handleSaveInlineKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inlineKey.trim()) return;
    onSaveApiKey(inlineKey.trim());
    setInlineKey('');
    setError(null);
  };

  if (!open) return null;

  const chips: Array<{ key: keyof typeof t.ai.chips; label: string; prompt: string }> = [
    { key: 'plan', label: t.ai.chips.plan, prompt: t.ai.chipPrompts.plan },
    { key: 'whatsLeft', label: t.ai.chips.whatsLeft, prompt: t.ai.chipPrompts.whatsLeft },
    { key: 'breakdown', label: t.ai.chips.breakdown, prompt: t.ai.chipPrompts.breakdown },
    { key: 'motivate', label: t.ai.chips.motivate, prompt: t.ai.chipPrompts.motivate },
    { key: 'summarize', label: t.ai.chips.summarize, prompt: t.ai.chipPrompts.summarize },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-overlay backdrop-blur-[2px] animate-fade-in"
      />

      {/* Drawer (Desktop slide-over / Mobile bottom sheet) */}
      <aside
        id="gemini-drawer"
        className={`relative z-10 w-full md:w-[440px] h-[92dvh] md:h-dvh self-end md:self-stretch bg-surface border-t md:border-t-0 md:border-s border-strong flex flex-col rounded-t-2xl md:rounded-none shadow-[var(--shadow-elevated)] ${
          isRtl ? 'md:animate-drawer-rtl' : 'md:animate-drawer-ltr'
        } animate-sheet-up md:ms-auto`}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 h-16 border-b border-subtle shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0">
              <Sparkles size={17} />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="text-[15px] font-semibold text-primary truncate">{t.ai.title}</div>
              <div className="text-[11px] text-muted truncate">
                {settings.geminiModel || 'gemini-2.5-flash'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {messages.length > 0 && (
              <button
                onClick={() => db.chatMessages.clear()}
                className="mizan-btn-ghost w-8 h-8 flex items-center justify-center hover:text-danger"
                title={t.ai.clearChat}
              >
                <Trash2 size={15} />
              </button>
            )}
            <button
              onClick={() => {
                onClose();
                onOpenSettings();
              }}
              className="mizan-btn-ghost w-8 h-8 flex items-center justify-center"
              title={t.ai.openSettings}
            >
              <Settings size={15} />
            </button>
            <button
              onClick={onClose}
              className="mizan-btn-ghost w-8 h-8 flex items-center justify-center"
              title={t.common.close}
            >
              <X size={17} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
          {!hasKey ? (
            <div className="mizan-card p-4 space-y-3 bg-canvas">
              <div className="flex items-center gap-2 text-primary font-semibold text-[14.5px]">
                <KeyRound size={17} className="text-accent" />
                <span>{t.ai.noKeyTitle}</span>
              </div>
              <p className="text-[12.5px] text-secondary leading-relaxed">
                {t.ai.noKeyDesc}
              </p>
              <form onSubmit={handleSaveInlineKey} className="space-y-2">
                <input
                  id="ai-inline-key-input"
                  type="password"
                  value={inlineKey}
                  onChange={(e) => setInlineKey(e.target.value)}
                  placeholder={t.ai.enterKeyInline}
                  dir="ltr"
                  className="mizan-input w-full h-9 px-3 text-[12.5px]"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="mizan-btn-primary h-9 px-4 text-[12.5px] flex-1"
                  >
                    {t.ai.saveKeyAndStart}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSettings();
                    }}
                    className="h-9 px-3 rounded-lg border border-subtle text-[12px] text-secondary hover:text-primary hover:bg-surface-hover"
                  >
                    {t.ai.openSettings}
                  </button>
                </div>
              </form>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="block text-[11.5px] text-accent hover:underline"
              >
                {t.ai.getKeyHint} ↗
              </a>
            </div>
          ) : messages.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <div className="w-11 h-11 rounded-2xl bg-accent-soft text-accent flex items-center justify-center mx-auto">
                <Sparkles size={22} />
              </div>
              <div className="text-[15px] font-semibold text-primary">{t.ai.title}</div>
              <p className="text-[12.5px] text-muted max-w-xs mx-auto">{t.ai.subtitle}</p>
            </div>
          ) : null}

          {/* Smart Action Chips */}
          <div className="space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {chips.map((chip) => (
                <button
                  key={chip.key}
                  disabled={!hasKey || loading}
                  onClick={() => handleSend(chip.prompt)}
                  className="h-8 px-3 rounded-full bg-canvas border border-subtle hover:border-accent hover:text-accent disabled:opacity-45 text-[12px] text-secondary transition-colors"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          {/* Messages */}
          <div className="space-y-3">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col gap-2 ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[92%] px-3.5 py-2.5 rounded-2xl text-[13.5px] leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-accent-soft text-primary border border-accent'
                      : 'bg-canvas text-primary border border-subtle'
                  }`}
                >
                  {msg.content}
                </div>

                {msg.actions && msg.actions.length > 0 && (
                  <div className="w-full space-y-2">
                    {msg.actions.map((action) => (
                      <ActionCard
                        key={action.id}
                        lang={lang}
                        action={action}
                        onApply={(a) => handleApplyAction(msg.id, a)}
                      />
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-canvas border border-subtle text-[13px] text-muted">
                <Loader2 size={14} className="animate-spin text-accent" />
                <span>{t.ai.thinking}</span>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-danger-soft border border-[var(--danger)]/35 text-danger text-[12.5px]">
                {error}
              </div>
            )}
          </div>
        </div>

        {/* Footer Composer */}
        <div className="p-3.5 border-t border-subtle space-y-2.5 shrink-0 pb-[calc(0.875rem+env(safe-area-inset-bottom))]">
          {activeNote && (
            <label className="inline-flex items-center gap-2 text-[11.5px] text-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={includeNote}
                onChange={(e) => setIncludeNote(e.target.checked)}
                className="accent-[var(--accent)]"
              />
              <FileText size={12} className="text-accent" />
              <span className="truncate max-w-[260px]">
                {t.ai.includeNote}: {activeNote.title || t.notes.untitled}
              </span>
            </label>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={!hasKey || loading}
              placeholder={t.ai.askPlaceholder}
              className="mizan-input flex-1 h-10 px-3 text-[13px] disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!hasKey || loading || !input.trim()}
              className="mizan-btn-primary w-10 h-10 flex items-center justify-center shrink-0 disabled:opacity-40"
            >
              <Send size={16} className={isRtl ? 'rotate-180' : ''} />
            </button>
          </form>
        </div>
      </aside>
    </div>
  );
};

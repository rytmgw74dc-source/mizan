import React from 'react';
import { CalendarClock, CheckCircle2, Sparkles } from 'lucide-react';
import type { Language } from '../../types';
import { getTranslations } from '../../i18n/translations';

interface WhatsLeftBannerProps {
  lang: Language;
  totalRemaining: number;
  totalItems: number;
  globalProgress: number;
  totalDailyPace: number;
  subjectCount: number;
  onAskAiWhatsLeft: () => void;
}

export const WhatsLeftBanner: React.FC<WhatsLeftBannerProps> = ({
  lang,
  totalRemaining,
  totalItems,
  globalProgress,
  totalDailyPace,
  subjectCount,
  onAskAiWhatsLeft,
}) => {
  const t = getTranslations(lang);

  return (
    <div className="mizan-card p-4 md:p-5 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="text-[12px] font-medium text-accent inline-flex items-center gap-1.5">
            <CalendarClock size={14} />
            <span>{t.study.whatsLeftTitle}</span>
          </div>
          {totalRemaining === 0 && totalItems > 0 ? (
            <div className="text-[18px] font-semibold text-primary flex items-center gap-2">
              <CheckCircle2 size={18} className="text-accent" />
              <span>{t.study.allCaughtUp}</span>
            </div>
          ) : (
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span className="text-[28px] font-semibold text-primary tabular-nums leading-none">
                {totalRemaining}
              </span>
              <span className="text-[13.5px] text-secondary">
                {t.study.totalRemaining} ({t.study.remainingAcross.replace('{n}', String(subjectCount))})
              </span>
              {totalDailyPace > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-accent-soft text-accent text-[11.5px] font-medium tabular-nums">
                  {totalDailyPace} {t.study.itemPerDay}
                </span>
              )}
            </div>
          )}
        </div>

        <button
          onClick={onAskAiWhatsLeft}
          className="h-9 px-3.5 rounded-xl bg-canvas border border-accent text-accent hover:bg-accent-soft text-[12.5px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors shrink-0"
        >
          <Sparkles size={14} />
          <span>{t.ai.chips.whatsLeft}</span>
        </button>
      </div>

      {/* Global progress bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11.5px] text-muted tabular-nums">
          <span>{t.study.overallProgress}</span>
          <span>
            {totalItems - totalRemaining}/{totalItems} · {globalProgress}%
          </span>
        </div>
        <div className="h-2 rounded-full bg-surface-active overflow-hidden">
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-300"
            style={{ width: `${globalProgress}%` }}
          />
        </div>
      </div>
    </div>
  );
};

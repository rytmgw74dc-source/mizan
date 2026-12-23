import React from 'react';
import { CalendarPlus, Check, Clock } from 'lucide-react';
import type { GeminiSuggestedAction, Language } from '../../types';
import { getTranslations } from '../../i18n/translations';
import { getEnergyMeta } from '../planner/TaskInbox';

interface ActionCardProps {
  lang: Language;
  action: GeminiSuggestedAction;
  onApply: (action: GeminiSuggestedAction) => void;
}

export const ActionCard: React.FC<ActionCardProps> = ({ lang, action, onApply }) => {
  const t = getTranslations(lang);
  const energyMeta = getEnergyMeta(action.energy || 'medium', lang);

  return (
    <div className="p-3 rounded-xl bg-canvas border border-subtle flex items-start justify-between gap-2.5">
      <div className="min-w-0 space-y-1">
        <div className="text-[13px] font-medium text-primary leading-snug">
          {action.title}
        </div>
        <div className="flex items-center gap-1.5 flex-wrap text-[10.5px]">
          <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded font-medium ${energyMeta.cls}`}>
            {energyMeta.icon}
            {energyMeta.label}
          </span>
          {action.durationMinutes && (
            <span className="inline-flex items-center gap-1 text-muted tabular-nums">
              <Clock size={10} />
              {action.durationMinutes}
              {t.common.minutes}
            </span>
          )}
          {action.periodId && (
            <span className="px-1.5 py-0.5 rounded bg-surface-hover text-secondary">
              {t.prayers.periods[action.periodId]}
            </span>
          )}
        </div>
      </div>

      <button
        onClick={() => !action.applied && onApply(action)}
        disabled={action.applied}
        className={`h-8 px-2.5 rounded-lg text-[11.5px] font-medium inline-flex items-center gap-1 shrink-0 transition-colors ${
          action.applied
            ? 'bg-accent-soft text-accent border border-accent cursor-default'
            : 'mizan-btn-primary'
        }`}
      >
        {action.applied ? (
          <>
            <Check size={12} strokeWidth={2.5} />
            <span>{t.ai.addedToPlan}</span>
          </>
        ) : (
          <>
            <CalendarPlus size={12} />
            <span>{t.ai.addToPlan}</span>
          </>
        )}
      </button>
    </div>
  );
};

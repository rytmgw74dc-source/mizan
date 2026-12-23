import React, { useState } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import type { Language } from '../../types';
import { INSPIRATION_QUOTES } from '../../data/quotes';

interface EncouragementCardProps {
  lang: Language;
  prayersTodayCount: number;
}

export const EncouragementCard: React.FC<EncouragementCardProps> = ({
  lang,
  prayersTodayCount,
}) => {
  const [index, setIndex] = useState(() => new Date().getDate() % INSPIRATION_QUOTES.length);
  const quote = INSPIRATION_QUOTES[index];

  const handleNext = () => {
    setIndex((prev) => (prev + 1) % INSPIRATION_QUOTES.length);
  };

  const progressNote =
    lang === 'ar'
      ? prayersTodayCount >= 5
        ? 'أتممت صلوات اليوم الخمس — تقبّل الله منك وأدام عليك السكينة.'
        : prayersTodayCount > 0
          ? `أدّيت ${prayersTodayCount} من 5 صلوات اليوم — خطوات طيبة، استمر بهدوء.`
          : 'بداية يوم جديدة وهادئة — اجعل الصلاة القادمة مرساك الأول.'
      : prayersTodayCount >= 5
        ? 'All 5 prayers logged today — may Allah accept them and bring peace to your heart.'
        : prayersTodayCount > 0
          ? `${prayersTodayCount}/5 prayers logged today — steady, calm progress.`
          : 'A fresh, calm day ahead — let the next prayer be your gentle anchor.';

  return (
    <div className="mizan-card p-4 md:p-5 relative overflow-hidden">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-accent">
            <Sparkles size={13} />
            <span>{lang === 'ar' ? quote.sourceAr : quote.sourceEn}</span>
          </div>
          <p className="text-[16px] md:text-[18px] leading-relaxed font-medium text-primary">
            {lang === 'ar' ? quote.ar : quote.en}
          </p>
          <p className="text-[12.5px] text-secondary">{progressNote}</p>
        </div>

        <button
          onClick={handleNext}
          className="mizan-btn-ghost w-8 h-8 flex items-center justify-center shrink-0"
          title={lang === 'ar' ? 'رسالة أخرى' : 'Another reflection'}
        >
          <RefreshCw size={14} />
        </button>
      </div>
    </div>
  );
};

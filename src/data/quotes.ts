export interface InspirationQuote {
  id: string;
  ar: string;
  en: string;
  sourceAr: string;
  sourceEn: string;
  category: 'quran' | 'hadith' | 'encouragement';
}

export const INSPIRATION_QUOTES: InspirationQuote[] = [
  {
    id: 'q1',
    ar: '﴿فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا﴾',
    en: '"For indeed, with hardship will be ease. Indeed, with hardship will be ease."',
    sourceAr: 'سورة الشرح: ٥–٦',
    sourceEn: 'Surah Ash-Sharh 94:5–6',
    category: 'quran',
  },
  {
    id: 'q2',
    ar: '«أَحَبُّ الأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ»',
    en: '"The most beloved deeds to Allah are those that are most consistent, even if they are small."',
    sourceAr: 'متفق عليه',
    sourceEn: 'Sahih al-Bukhari & Muslim',
    category: 'hadith',
  },
  {
    id: 'q3',
    ar: '﴿أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ﴾',
    en: '"Verily, in the remembrance of Allah do hearts find rest."',
    sourceAr: 'سورة الرعد: ٢٨',
    sourceEn: 'Surah Ar-Ra’d 13:28',
    category: 'quran',
  },
  {
    id: 'q4',
    ar: '«سَدِّدُوا وَقَارِبُوا، وَأَبْشِرُوا»',
    en: '"Aim rightly, come close to perfection, and take glad tidings."',
    sourceAr: 'صحيح البخاري',
    sourceEn: 'Sahih al-Bukhari',
    category: 'hadith',
  },
  {
    id: 'q5',
    ar: '﴿وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰ﴾',
    en: '"And your Lord is going to give you, and you will be satisfied."',
    sourceAr: 'سورة الضحى: ٥',
    sourceEn: 'Surah Ad-Duhaa 93:5',
    category: 'quran',
  },
  {
    id: 'q6',
    ar: '«احْرِصْ عَلَى مَا يَنْفَعُكَ، وَاسْتَعِنْ بِاللَّهِ وَلَا تَعْجَزْ»',
    en: '"Strive for that which benefits you, seek help from Allah, and do not feel helpless."',
    sourceAr: 'صحيح مسلم',
    sourceEn: 'Sahih Muslim',
    category: 'hadith',
  },
  {
    id: 'q7',
    ar: 'لا يُشترط أن يكون يومك مثالياً؛ يكفي أن تعود بهدوء عند الصلاة التالية.',
    en: 'Your day does not have to be perfect. Gently returning at the next prayer is enough.',
    sourceAr: 'تذكير لطيف',
    sourceEn: 'Gentle reminder',
    category: 'encouragement',
  },
  {
    id: 'q8',
    ar: 'خطوة واحدة صغيرة اليوم أحبّ وأبقى من خطة كبيرة مؤجلة.',
    en: 'One small calm step today goes further than a huge plan postponed until tomorrow.',
    sourceAr: 'تذكير لطيف',
    sourceEn: 'Gentle reminder',
    category: 'encouragement',
  },
];

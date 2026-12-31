export type Country = { code: string; fr: string; en: string; ar: string };

export const countries: Country[] = [
  { code: 'MA', fr: 'Maroc', en: 'Morocco', ar: 'المغرب' },
  { code: 'FR', fr: 'France', en: 'France', ar: 'فرنسا' },
  { code: 'BE', fr: 'Belgique', en: 'Belgium', ar: 'بلجيكا' },
  { code: 'CH', fr: 'Suisse', en: 'Switzerland', ar: 'سويسرا' },
  { code: 'NL', fr: 'Pays-Bas', en: 'Netherlands', ar: 'هولندا' },
  { code: 'LU', fr: 'Luxembourg', en: 'Luxembourg', ar: 'لوكسمبورغ' },
  { code: 'DE', fr: 'Allemagne', en: 'Germany', ar: 'ألمانيا' },
  { code: 'AT', fr: 'Autriche', en: 'Austria', ar: 'النمسا' },
  { code: 'ES', fr: 'Espagne', en: 'Spain', ar: 'إسبانيا' },
  { code: 'PT', fr: 'Portugal', en: 'Portugal', ar: 'البرتغال' },
  { code: 'IT', fr: 'Italie', en: 'Italy', ar: 'إيطاليا' },
  { code: 'IE', fr: 'Irlande', en: 'Ireland', ar: 'أيرلندا' },
  { code: 'GB', fr: 'Royaume-Uni', en: 'United Kingdom', ar: 'المملكة المتحدة' },
  { code: 'SE', fr: 'Suède', en: 'Sweden', ar: 'السويد' },
  { code: 'NO', fr: 'Norvège', en: 'Norway', ar: 'النرويج' },
  { code: 'DK', fr: 'Danemark', en: 'Denmark', ar: 'الدنمارك' },
  { code: 'FI', fr: 'Finlande', en: 'Finland', ar: 'فنلندا' },
  { code: 'PL', fr: 'Pologne', en: 'Poland', ar: 'بولندا' },
  { code: 'GR', fr: 'Grèce', en: 'Greece', ar: 'اليونان' },
  { code: 'US', fr: 'États-Unis', en: 'United States', ar: 'الولايات المتحدة' },
  { code: 'CA', fr: 'Canada', en: 'Canada', ar: 'كندا' },
  { code: 'MX', fr: 'Mexique', en: 'Mexico', ar: 'المكسيك' },
  { code: 'BR', fr: 'Brésil', en: 'Brazil', ar: 'البرازيل' },
  { code: 'AE', fr: 'Émirats arabes unis', en: 'United Arab Emirates', ar: 'الإمارات العربية المتحدة' },
  { code: 'SA', fr: 'Arabie saoudite', en: 'Saudi Arabia', ar: 'المملكة العربية السعودية' },
  { code: 'QA', fr: 'Qatar', en: 'Qatar', ar: 'قطر' },
  { code: 'KW', fr: 'Koweït', en: 'Kuwait', ar: 'الكويت' },
  { code: 'BH', fr: 'Bahreïn', en: 'Bahrain', ar: 'البحرين' },
  { code: 'OM', fr: 'Oman', en: 'Oman', ar: 'عمان' },
  { code: 'JO', fr: 'Jordanie', en: 'Jordan', ar: 'الأردن' },
  { code: 'LB', fr: 'Liban', en: 'Lebanon', ar: 'لبنان' },
  { code: 'EG', fr: 'Égypte', en: 'Egypt', ar: 'مصر' },
  { code: 'TR', fr: 'Turquie', en: 'Turkey', ar: 'تركيا' },
  { code: 'SG', fr: 'Singapour', en: 'Singapore', ar: 'سنغافورة' },
  { code: 'JP', fr: 'Japon', en: 'Japan', ar: 'اليابان' },
  { code: 'KR', fr: 'Corée du Sud', en: 'South Korea', ar: 'كوريا الجنوبية' },
  { code: 'CN', fr: 'Chine', en: 'China', ar: 'الصين' },
  { code: 'IN', fr: 'Inde', en: 'India', ar: 'الهند' },
  { code: 'AU', fr: 'Australie', en: 'Australia', ar: 'أستراليا' },
  { code: 'NZ', fr: 'Nouvelle-Zélande', en: 'New Zealand', ar: 'نيوزيلندا' },
  { code: 'ZA', fr: 'Afrique du Sud', en: 'South Africa', ar: 'جنوب أفريقيا' },
  { code: 'SN', fr: 'Sénégal', en: 'Senegal', ar: 'السنغال' },
  { code: 'CI', fr: "Côte d'Ivoire", en: "Côte d'Ivoire", ar: 'ساحل العاج' },
  { code: 'TN', fr: 'Tunisie', en: 'Tunisia', ar: 'تونس' },
  { code: 'DZ', fr: 'Algérie', en: 'Algeria', ar: 'الجزائر' }
];

export function countryName(code: string, locale: string): string {
  const country = countries.find((c) => c.code === code);
  if (!country) return code;
  if (locale === 'en') return country.en;
  if (locale === 'ar') return country.ar;
  return country.fr;
}

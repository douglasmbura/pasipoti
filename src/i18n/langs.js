// Supported languages. `flag` is a flag-icons code (an associated country; languages
// have no flags of their own). `suggest` is shown in that language to visitors whose
// browser prefers it.
export const LANGS = [
  { code: 'en', name: 'English', flag: 'gb', dir: 'ltr', hreflang: 'en', og: 'en_US', suggest: 'View this page in English' },
  { code: 'zh', name: '中文', flag: 'cn', dir: 'ltr', hreflang: 'zh-Hans', og: 'zh_CN', suggest: '查看中文版' },
  { code: 'hi', name: 'हिन्दी', flag: 'in', dir: 'ltr', hreflang: 'hi', og: 'hi_IN', suggest: 'यह पेज हिन्दी में देखें' },
  { code: 'es', name: 'Español', flag: 'es', dir: 'ltr', hreflang: 'es', og: 'es_ES', suggest: 'Ver esta página en español' },
  { code: 'fr', name: 'Français', flag: 'fr', dir: 'ltr', hreflang: 'fr', og: 'fr_FR', suggest: 'Voir cette page en français' },
  { code: 'ar', name: 'العربية', flag: 'sa', dir: 'rtl', hreflang: 'ar', og: 'ar_AR', suggest: 'عرض هذه الصفحة بالعربية' },
  { code: 'bn', name: 'বাংলা', flag: 'bd', dir: 'ltr', hreflang: 'bn', og: 'bn_BD', suggest: 'এই পাতাটি বাংলায় দেখুন' },
  { code: 'pt', name: 'Português', flag: 'br', dir: 'ltr', hreflang: 'pt', og: 'pt_BR', suggest: 'Ver esta página em português' },
  { code: 'ru', name: 'Русский', flag: 'ru', dir: 'ltr', hreflang: 'ru', og: 'ru_RU', suggest: 'Открыть страницу на русском' },
  { code: 'ur', name: 'اردو', flag: 'pk', dir: 'rtl', hreflang: 'ur', og: 'ur_PK', suggest: 'یہ صفحہ اردو میں دیکھیں' },
  { code: 'sw', name: 'Kiswahili', flag: 'ke', dir: 'ltr', hreflang: 'sw', og: 'sw_KE', suggest: 'Tazama ukurasa huu kwa Kiswahili' },
];
export const LANG = Object.fromEntries(LANGS.map((l) => [l.code, l]));
export const DEFAULT_LANG = 'en';
/** Path prefix for a language ('' for English, 'fr/' for French). */
export const langPrefix = (code) => (code === DEFAULT_LANG ? '' : `${code}/`);

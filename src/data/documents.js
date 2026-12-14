// Photo specifications per country & document. All text is in translation keys (src/i18n).
// Units: millimetres. head = [min, max] chin-to-crown height. eyes = [min, max] eye-line height
// from the BOTTOM of the photo (optional). bg = allowed backgrounds, first is the default.
// digital = online-upload requirements. glasses = rule key: banned | bannedUS | discouraged | allowed | noDark.
// notes = translation keys (n.*). Always link the official source: requirements change.
import { t, countryName, getLang } from '../i18n/t.js';

export const BACKGROUNDS = {
  white: { hex: '#ffffff' },
  offwhite: { hex: '#f6f6f3' },
  lightgrey: { hex: '#e8e9ea' },
  cream: { hex: '#f1ece0' },
  lightblue: { hex: '#dde7f0' },
};

const SCHENGEN = { w: 35, h: 45, head: [32, 36], bg: ['lightgrey', 'white', 'offwhite'], glasses: 'allowed' };
const US = { w: 50.8, h: 50.8, head: [25.4, 34.9], eyes: [28.6, 34.9], bg: ['white', 'offwhite'], glasses: 'bannedUS' };
const ICAO = { name: 'ICAO Doc 9303', url: 'https://www.icao.int/publications/pages/publication.aspx?docnum=9303' };

const RAW = [
  // ——— Africa ———
  { slug: 'kenya-passport-photo', iso: 'KE', region: 'Africa', type: 'passport', w: 50, h: 50, bg: ['white'], printQty: 2, glasses: 'banned',
    digital: { w: 600, h: 600, maxKB: 1024, portal: 'eCitizen' },
    notes: ['n.white', 'n.neutral', 'n.kenya2x2'],
    source: { name: 'Embassy of Kenya (MFA) passport requirements', url: 'https://kenyaembassybangkok.mfa.go.ke/node/20' } },
  { slug: 'kenya-eta-photo', iso: 'KE', region: 'Africa', type: 'eta', w: 50, h: 50, bg: ['white'], printQty: 0, glasses: 'discouraged',
    digital: { w: 500, h: 500, maxKB: 1024, portal: 'Kenya ETA' },
    notes: ['n.white', 'n.fullFace'],
    source: { name: 'Kenya eTA official portal', url: 'https://www.etakenya.go.ke/' } },
  { slug: 'nigeria-passport-photo', iso: 'NG', region: 'Africa', type: 'passport', w: 35, h: 45, head: [32, 36], bg: ['white', 'offwhite'], printQty: 2, glasses: 'discouraged',
    digital: { w: 600, h: 771, maxKB: 2048, portal: 'NIS' },
    notes: ['n.fullFace', 'n.hairEyes'],
    source: { name: 'Nigeria Immigration Service', url: 'https://immigration.gov.ng/' } },
  { slug: 'nigeria-visa-photo', iso: 'NG', region: 'Africa', type: 'visa', w: 35, h: 45, head: [32, 36], bg: ['white'], printQty: 2, glasses: 'banned',
    digital: { w: 350, h: 450, maxKB: 1024, kind: 'online' },
    notes: ['n.neutral', 'n.fullFace'],
    source: { name: 'Nigeria Immigration Service', url: 'https://immigration.gov.ng/' } },
  { slug: 'south-africa-passport-photo', iso: 'ZA', region: 'Africa', type: 'passportId', w: 35, h: 45, head: [29, 34], bg: ['white', 'lightgrey'], printQty: 2, glasses: 'discouraged',
    notes: ['n.liveCapture', 'n.neutral'],
    source: { name: 'Department of Home Affairs photo specification (PDF)', url: 'https://dirco.gov.za/uk/wp-content/uploads/sites/5/2024/04/Passport_Photo_Requirements.pdf' } },
  { slug: 'south-africa-visa-photo', iso: 'ZA', region: 'Africa', type: 'visa', w: 35, h: 45, head: [29, 34], bg: ['white', 'lightgrey'], printQty: 2, glasses: 'discouraged',
    notes: ['n.sameAsPassport'],
    source: { name: 'Department of Home Affairs', url: 'http://www.dha.gov.za/' } },
  { slug: 'ghana-passport-photo', iso: 'GH', region: 'Africa', type: 'passport', w: 35, h: 45, head: [32, 36], bg: ['white'], printQty: 2, glasses: 'banned',
    notes: ['n.white', 'n.recent'],
    source: { name: 'Ghana Passport Office', url: 'https://passport.mfa.gov.gh/' } },

  // ——— Americas ———
  { slug: 'us-passport-photo', iso: 'US', region: 'Americas', type: 'passport', ...US, printQty: 1,
    digital: { w: 600, h: 600, maxKB: 10240, minKB: 54, kind: 'renewal' },
    notes: ['n.usHead', 'n.recent'],
    source: { name: 'U.S. Department of State — passport photos', url: 'https://travel.state.gov/content/travel/en/passports/how-apply/photos.html' } },
  { slug: 'us-visa-photo', iso: 'US', region: 'Americas', type: 'visaDs160', ...US, printQty: 1,
    digital: { w: 600, h: 600, maxKB: 240, portal: 'DS-160' },
    notes: ['n.ds160', 'n.usHead'],
    source: { name: 'U.S. Department of State — visa photo requirements', url: 'https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/photos.html' } },
  { slug: 'us-green-card-photo', iso: 'US', region: 'Americas', type: 'greenCard', ...US, printQty: 2,
    notes: ['n.sameAsPassport', 'n.uscis'],
    source: { name: 'USCIS', url: 'https://www.uscis.gov/' } },
  { slug: 'us-citizenship-photo', iso: 'US', region: 'Americas', type: 'citizenship', ...US, printQty: 2,
    notes: ['n.sameAsPassport', 'n.uscis'],
    source: { name: 'USCIS — Form N-400', url: 'https://www.uscis.gov/n-400' } },
  { slug: 'dv-lottery-photo', iso: 'US', region: 'Americas', type: 'dv', ...US, printQty: 0,
    digital: { w: 600, h: 600, maxKB: 240, portal: 'E-DV' },
    notes: ['n.dv', 'n.ds160', 'n.recent'],
    source: { name: 'U.S. Department of State — DV program', url: 'https://travel.state.gov/content/travel/en/us-visas/immigrate/diversity-visa-program-entry.html' } },
  { slug: 'canada-passport-photo', iso: 'CA', region: 'Americas', type: 'passport', w: 50, h: 70, head: [31, 36], bg: ['white', 'offwhite'], printQty: 2, glasses: 'allowed',
    notes: ['n.canadaStamp'],
    source: { name: 'Government of Canada — passport photos', url: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-passports/photos.html' } },
  { slug: 'canada-visa-photo', iso: 'CA', region: 'Americas', type: 'visaIrcc', w: 35, h: 45, head: [31, 36], bg: ['white', 'offwhite'], printQty: 2, glasses: 'allowed',
    digital: { w: 420, h: 540, maxKB: 240, portal: 'IRCC' },
    notes: ['n.neutral', 'n.recent'],
    source: { name: 'IRCC — visa photo specifications', url: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/temporary-resident-visa-application-photograph-specifications.html' } },


  { slug: 'canada-pr-card-photo', iso: 'CA', region: 'Americas', type: 'prCard', w: 50, h: 70, head: [31, 36], bg: ['white', 'offwhite'], printQty: 2, glasses: 'allowed',
    notes: ['n.canadaPR', 'n.neutral'],
    source: { name: 'IRCC — PR card and citizenship photo specifications', url: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/new-immigrants/pr-card/apply-renew-replace/photo-specifications.html' } },
  { slug: 'mexico-visa-photo', iso: 'MX', region: 'Americas', type: 'visa', w: 35, h: 45, headRec: [32, 36], bg: ['white'], printQty: 2, glasses: 'discouraged',
    notes: ['n.white', 'n.mexicoVaries'],
    source: { name: 'Mexican Ministry of Foreign Affairs (SRE) — consulates', url: 'https://consulmex.sre.gob.mx/' } },

  // ——— Europe ———
  { slug: 'uk-passport-photo', iso: 'GB', region: 'Europe', type: 'passport', w: 35, h: 45, head: [29, 34], bg: ['lightgrey', 'cream'], printQty: 2, glasses: 'banned',
    digital: { w: 600, h: 750, maxKB: 10240, minKB: 50, portal: 'GOV.UK' },
    notes: ['n.ukGrey', 'n.neutral'],
    source: { name: 'GOV.UK — photos for passports', url: 'https://www.gov.uk/photos-for-passports' } },
  { slug: 'uk-visa-photo', iso: 'GB', region: 'Europe', type: 'visaBrp', w: 35, h: 45, head: [29, 34], bg: ['lightgrey', 'cream'], printQty: 2, glasses: 'discouraged',
    notes: ['n.sameAsPassport', 'n.ukGrey'],
    source: { name: 'GOV.UK — photo requirements', url: 'https://www.gov.uk/photos-for-passports' } },
  { slug: 'schengen-visa-photo', iso: 'EU', region: 'Europe', type: 'schengenVisa', ...SCHENGEN, printQty: 2,
    notes: ['n.schengen', 'n.recent'], source: ICAO },
  { slug: 'germany-visa-photo', iso: 'DE', region: 'Europe', type: 'visa', ...SCHENGEN, printQty: 2,
    notes: ['n.schengen', 'n.lightBg'], source: { name: 'German Federal Foreign Office', url: 'https://www.auswaertiges-amt.de/en' } },
  { slug: 'germany-passport-photo', iso: 'DE', region: 'Europe', type: 'passportIdCard', ...SCHENGEN, printQty: 1,
    notes: ['n.germany2025'], source: { name: 'Bundesdruckerei', url: 'https://www.bundesdruckerei.de/' } },
  { slug: 'france-visa-photo', iso: 'FR', region: 'Europe', type: 'visa', ...SCHENGEN, bg: ['lightgrey', 'lightblue'], printQty: 2,
    notes: ['n.franceBg', 'n.schengen'], source: { name: 'France-Visas', url: 'https://france-visas.gouv.fr/' } },
  { slug: 'italy-visa-photo', iso: 'IT', region: 'Europe', type: 'visa', ...SCHENGEN, printQty: 2,
    notes: ['n.schengen'], source: { name: 'Italian Ministry of Foreign Affairs', url: 'https://vistoperitalia.esteri.it/' } },
  { slug: 'spain-visa-photo', iso: 'ES', region: 'Europe', type: 'visa', ...SCHENGEN, bg: ['white', 'lightgrey'], printQty: 2,
    notes: ['n.schengen'], source: { name: 'Spanish Ministry of Foreign Affairs', url: 'https://www.exteriores.gob.es/' } },
  { slug: 'netherlands-visa-photo', iso: 'NL', region: 'Europe', type: 'visa', ...SCHENGEN, printQty: 2,
    notes: ['n.schengen'], source: { name: 'Netherlands Worldwide', url: 'https://www.netherlandsworldwide.nl/' } },


  { slug: 'ireland-passport-photo', iso: 'IE', region: 'Europe', type: 'passport', w: 35, h: 45, head: [32, 36], bg: ['lightgrey', 'white', 'cream'], printQty: 4, glasses: 'discouraged',
    digital: { w: 715, h: 951, maxKB: 9000, portal: 'Passport Online' },
    notes: ['n.ireland', 'n.neutral'],
    source: { name: 'Department of Foreign Affairs — photo guidelines', url: 'https://www.ireland.ie/en/dfa/passports/photo-guidelines/' } },
  { slug: 'france-passport-photo', iso: 'FR', region: 'Europe', type: 'passportIdCard', w: 35, h: 45, head: [32, 36], bg: ['lightgrey', 'lightblue'], printQty: 1, glasses: 'discouraged',
    notes: ['n.franceBg', 'n.neutral'],
    source: { name: 'ANTS — photo d’identité', url: 'https://ants.gouv.fr/' } },
  { slug: 'italy-passport-photo', iso: 'IT', region: 'Europe', type: 'passport', ...SCHENGEN, glasses: 'discouraged', printQty: 2,
    notes: ['n.lightBg', 'n.recent'],
    source: { name: 'Polizia di Stato — passaporto', url: 'https://www.poliziadistato.it/articolo/passaporto' } },
  { slug: 'spain-passport-photo', iso: 'ES', region: 'Europe', type: 'passportDni', w: 26, h: 32, headRec: [20, 24], bg: ['white'], printQty: 1, glasses: 'discouraged',
    notes: ['n.spainSize', 'n.white'],
    source: { name: 'Policía Nacional — DNI y pasaporte', url: 'https://www.dnielectronico.es/' } },
  { slug: 'russia-visa-photo', iso: 'RU', region: 'Europe', type: 'visa', w: 35, h: 45, headRec: [32, 36], bg: ['white', 'lightgrey'], printQty: 1, glasses: 'discouraged',
    notes: ['n.lightBg', 'n.neutral'],
    source: { name: 'Ministry of Foreign Affairs of Russia — consular service', url: 'https://visa.kdmid.ru/' } },

  // ——— Asia & Middle East ———
  { slug: 'india-passport-photo', iso: 'IN', region: 'Asia', type: 'passport', w: 35, h: 45, head: [25, 35], bg: ['white'], printQty: 2, glasses: 'noDark',
    notes: ['n.white', 'n.indiaSeva'],
    source: { name: 'Passport Seva', url: 'https://www.passportindia.gov.in/' } },
  { slug: 'india-evisa-photo', iso: 'IN', region: 'Asia', type: 'evisa', w: 51, h: 51, bg: ['white'], printQty: 0, glasses: 'banned',
    digital: { w: 600, h: 600, maxKB: 1024, minKB: 10, portal: 'e-Visa' },
    notes: ['n.white', 'n.fullFace'],
    source: { name: 'Indian e-Visa portal', url: 'https://indianvisaonline.gov.in/evisa/' } },
  { slug: 'china-visa-photo', iso: 'CN', region: 'Asia', type: 'visa', w: 33, h: 48, head: [28, 33], bg: ['white'], printQty: 2, glasses: 'banned',
    digital: { w: 354, h: 472, maxKB: 120, minKB: 40, portal: 'COVA' },
    notes: ['n.chinaHead', 'n.white'],
    source: { name: 'Chinese Visa Application Service Center', url: 'https://www.visaforchina.cn/' } },
  { slug: 'japan-visa-photo', iso: 'JP', region: 'Asia', type: 'visa', w: 45, h: 45, head: [25, 34], bg: ['white', 'lightgrey'], printQty: 1, glasses: 'discouraged',
    notes: ['n.lightBg', 'n.recent'],
    source: { name: 'Ministry of Foreign Affairs of Japan', url: 'https://www.mofa.go.jp/j_info/visit/visa/index.html' } },
  { slug: 'philippines-passport-photo', iso: 'PH', region: 'Asia', type: 'passportVisa', w: 35, h: 45, head: [32, 36], bg: ['white'], printQty: 2, glasses: 'banned',
    notes: ['n.white', 'n.collar'],
    source: { name: 'Department of Foreign Affairs', url: 'https://consular.dfa.gov.ph/' } },

  { slug: 'japan-passport-photo', iso: 'JP', region: 'Asia', type: 'passport', w: 35, h: 45, head: [32, 36], bg: ['white', 'lightgrey'], printQty: 1, glasses: 'discouraged',
    notes: ['n.neutral', 'n.recent'],
    source: { name: 'Ministry of Foreign Affairs of Japan — passport', url: 'https://www.mofa.go.jp/mofaj/toko/passport/' } },
  { slug: 'south-korea-passport-photo', iso: 'KR', region: 'Asia', type: 'passport', w: 35, h: 45, head: [32, 36], bg: ['white'], printQty: 1, glasses: 'discouraged',
    notes: ['n.white', 'n.fullFace'],
    source: { name: 'Ministry of Foreign Affairs of Korea — passport portal', url: 'https://www.passport.go.kr/' } },
  { slug: 'taiwan-passport-photo', iso: 'TW', region: 'Asia', type: 'passport', w: 35, h: 45, head: [32, 36], bg: ['white'], printQty: 2, glasses: 'discouraged',
    notes: ['n.white', 'n.recent'],
    source: { name: 'Bureau of Consular Affairs — passport photo', url: 'https://www.boca.gov.tw/' } },
  { slug: 'singapore-passport-photo', iso: 'SG', region: 'Asia', type: 'passport', w: 35, h: 45, headRec: [25, 35], bg: ['white'], printQty: 1, glasses: 'discouraged',
    digital: { w: 400, h: 514, maxKB: 1024, portal: 'ICA' },
    notes: ['n.singaporeDigital', 'n.white'],
    source: { name: 'Immigration & Checkpoints Authority — photo guidelines', url: 'https://www.ica.gov.sg/photo-guidelines' } },
  { slug: 'malaysia-passport-photo', iso: 'MY', region: 'Asia', type: 'passportVisa', w: 35, h: 50, bg: ['white'], printQty: 3, glasses: 'discouraged',
    notes: ['n.white', 'n.neutral'],
    source: { name: 'Malaysian Ministry of Foreign Affairs — passport photo specification (PDF)', url: 'https://www.kln.gov.my/' } },
  { slug: 'vietnam-visa-photo', iso: 'VN', region: 'Asia', type: 'visa', w: 40, h: 60, headRec: [30, 40], bg: ['white'], printQty: 1, glasses: 'discouraged',
    notes: ['n.white', 'n.fullFace'],
    source: { name: 'Vietnam Immigration Department — e-visa', url: 'https://evisa.gov.vn/' } },
  { slug: 'uae-visa-photo', iso: 'AE', region: 'Middle East', type: 'visaEid', w: 43, h: 55, head: [32, 40], bg: ['white'], printQty: 2, glasses: 'banned',
    notes: ['n.white', 'n.uaeEmirate'],
    source: { name: 'ICP — Federal Authority for Identity & Citizenship', url: 'https://icp.gov.ae/' } },
  { slug: 'saudi-visa-photo', iso: 'SA', region: 'Middle East', type: 'visa', w: 40, h: 60, head: [30, 40], bg: ['white'], printQty: 2, glasses: 'banned',
    digital: { w: 200, h: 300, maxKB: 1024, kind: 'online' },
    notes: ['n.white', 'n.neutral'],
    source: { name: 'Saudi Visa platform', url: 'https://visa.mofa.gov.sa/' } },


  { slug: 'turkey-passport-photo', iso: 'TR', region: 'Middle East', type: 'passportVisa', w: 50, h: 60, headRec: [30, 36], bg: ['white', 'offwhite'], printQty: 2, glasses: 'discouraged',
    notes: ['n.turkeyUS', 'n.white'],
    source: { name: 'Republic of Türkiye MFA — biometric photo guidelines', url: 'https://losangeles-cg.mfa.gov.tr/Mission/ShowInfoNote/411309' } },

  // ——— Oceania ———
  { slug: 'australia-passport-photo', iso: 'AU', region: 'Oceania', type: 'passport', w: 35, h: 45, head: [32, 36], bg: ['white', 'lightgrey'], printQty: 2, glasses: 'banned',
    notes: ['n.lightBg', 'n.neutral'],
    source: { name: 'Australian Passport Office', url: 'https://www.passports.gov.au/getting-passport-how-it-works/photo-guidelines' } },
  { slug: 'australia-visa-photo', iso: 'AU', region: 'Oceania', type: 'visa', w: 35, h: 45, head: [32, 36], bg: ['white', 'lightgrey'], printQty: 2, glasses: 'discouraged',
    notes: ['n.sameAsPassport'],
    source: { name: 'Department of Home Affairs', url: 'https://immi.homeaffairs.gov.au/' } },


  { slug: 'new-zealand-passport-photo', iso: 'NZ', region: 'Oceania', type: 'passport', w: 35, h: 45, head: [32, 36], bg: ['lightgrey', 'offwhite'], printQty: 2, glasses: 'allowed',
    digital: { w: 900, h: 1200, maxKB: 5000, minKB: 250, kind: 'online' },
    notes: ['n.nzDigital', 'n.lightBg'],
    source: { name: 'New Zealand Passports — passport photos', url: 'https://www.passports.govt.nz/passport-photos' } },

  // ——— Standard sizes ———
  { slug: '35x45-mm-photo', iso: 'UN', region: 'Standard sizes', type: 'size', generic: true, w: 35, h: 45, head: [32, 36],
    bg: ['white', 'lightgrey', 'offwhite', 'lightblue', 'cream'], printQty: 2, glasses: 'discouraged',
    digital: { w: 413, h: 531, maxKB: 1024, kind: 'file' }, notes: ['n.icao'], source: ICAO },
  { slug: '2x2-inch-photo', iso: 'UN', region: 'Standard sizes', type: 'size', generic: true, ...US, bg: ['white', 'offwhite', 'lightgrey'], printQty: 2, glasses: 'discouraged',
    digital: { w: 600, h: 600, maxKB: 1024, kind: 'file' }, notes: ['n.usedUS'],
    source: { name: 'U.S. Department of State', url: 'https://travel.state.gov/content/travel/en/passports/how-apply/photos.html' } },
  { slug: '5x5-cm-photo', iso: 'UN', region: 'Standard sizes', type: 'size', generic: true, w: 50, h: 50, bg: ['white', 'offwhite', 'lightgrey'], printQty: 2, glasses: 'discouraged',
    digital: { w: 600, h: 600, maxKB: 1024, kind: 'file' }, notes: ['n.usedSquare'], source: ICAO },
  { slug: '4x6-cm-photo', iso: 'UN', region: 'Standard sizes', type: 'size', generic: true, w: 40, h: 60, head: [30, 40], bg: ['white', 'lightgrey', 'lightblue'], printQty: 2, glasses: 'discouraged',
    notes: ['n.usedGulf'], source: ICAO },
  { slug: '3x4-cm-photo', iso: 'UN', region: 'Standard sizes', type: 'size', generic: true, w: 30, h: 40, head: [22, 28], bg: ['white', 'lightgrey', 'lightblue'], printQty: 4, glasses: 'discouraged',
    notes: ['n.usedId'], source: ICAO },
];

export function flagCode(iso) { return iso === 'UN' ? 'globe' : iso.toLowerCase(); }

export function fmtMM(v) { return Number.isInteger(v) ? String(v) : v.toFixed(1); }

export function sizeLabel(d) {
  if (Math.abs(d.w - 50.8) < 0.1 && Math.abs(d.h - 50.8) < 0.1) return '2 × 2 in (51 × 51 mm)';
  return `${fmtMM(d.w)} × ${fmtMM(d.h)} mm`;
}

// ——— Language-dependent helpers (read the current language at call time) ———
/** Title as used inside a sentence (e.g. French "photo de passeport Kenya"). */
export const docTitleLc = (d) => t(`title.${d.type}`, { country: countryName(d.iso), size: sizeLabel(d) });
/** Title for headings and lists: first letter capitalised. */
export const docTitle = (d) => { const s = docTitleLc(d); return s.charAt(0).toLocaleUpperCase(getLang()) + s.slice(1); };
export const bgName = (key) => t(`bg.${key}`);
export const bgList = (d) => d.bg.map(bgName).join(t('sp.or'));
export const glassesText = (d) => t(`gl.${d.glasses}`);
export function digitalLabel(dg) {
  if (!dg) return '';
  if (dg.portal) return t('digital.portal', { portal: dg.portal });
  return t(`digital.${dg.kind || 'online'}`);
}

const RULE = { banned: 'banned', bannedUS: 'banned', discouraged: 'discouraged', allowed: 'allowed', noDark: 'discouraged' };

export const DOCUMENTS = RAW.map((d) => ({
  ...d,
  head: d.head || d.headRec || [d.h * 0.6, d.h * 0.72],
  headGiven: !!d.head, // false → shown as "recommended", never as an official requirement
  glassesRule: RULE[d.glasses] || 'discouraged',
  bgOptions: d.bg.map((k) => ({ key: k, ...BACKGROUNDS[k] })),
}));

export const BY_SLUG = Object.fromEntries(DOCUMENTS.map((d) => [d.slug, d]));
export const DEFAULT_SLUG = '35x45-mm-photo';
export const REGIONS = ['Americas', 'Europe', 'Asia', 'Middle East', 'Oceania', 'Africa', 'Standard sizes'];

/** Flag image (SVG, renders the same on every OS — emoji flags do not work on Windows). */
export function flagImg(code, base, cls = 'flag') {
  return `<img class="${cls}" src="${base}flags/${code}.svg" alt="" width="20" height="15" loading="lazy" decoding="async" />`;
}

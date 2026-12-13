// Photo specifications per country & document.
// Units: physical sizes in millimetres. head = [min, max] chin-to-crown height in mm.
// eyes = [min, max] eye-line height measured from the BOTTOM of the photo, in mm (optional).
// bg = allowed background colours, first is the default.
// digital = online-upload requirements (pixels / kilobytes) when the document has an online portal.
// Always link the official source so users can double-check. Requirements change.

export const BACKGROUNDS = {
  white: { hex: '#ffffff', name: 'White' },
  offwhite: { hex: '#f6f6f3', name: 'Off-white' },
  lightgrey: { hex: '#e8e9ea', name: 'Light grey' },
  cream: { hex: '#f1ece0', name: 'Cream' },
  lightblue: { hex: '#dde7f0', name: 'Light blue' },
};

const SCHENGEN = {
  w: 35, h: 45, head: [32, 36],
  bg: ['lightgrey', 'white', 'offwhite'],
  glasses: 'Glasses are allowed only with clear lenses, no glare and thin frames that do not cover the eyes. Removing them is safest.',
};

const US = {
  w: 50.8, h: 50.8, head: [25.4, 34.9], eyes: [28.6, 34.9],
  bg: ['white', 'offwhite'],
  glasses: 'Glasses are not allowed (since November 2016) unless you have a signed medical statement.',
};

const RAW = [
  // ——— Africa ———
  {
    slug: 'kenya-passport-photo', country: 'Kenya', iso: 'KE', region: 'Africa', doc: 'Passport',
    w: 50, h: 50, bg: ['white'], printQty: 2,
    digital: { w: 600, h: 600, maxKB: 1024, label: 'eCitizen upload (square JPEG)' },
    glasses: 'Take spectacles off for the photo.',
    notes: ['Plain white background with no shadows.', 'Neutral expression — no smiling or laughing.', 'Some offices and agents still ask for 2×2 in (51×51 mm); the difference is 1 mm, so the same photo is usually accepted.'],
    source: { name: 'Embassy of Kenya (MFA) passport requirements', url: 'https://kenyaembassybangkok.mfa.go.ke/node/20' },
  },
  {
    slug: 'kenya-eta-photo', country: 'Kenya', iso: 'KE', region: 'Africa', doc: 'ETA (visitor) photo',
    w: 50, h: 50, bg: ['white'], printQty: 0,
    digital: { w: 500, h: 500, maxKB: 1024, label: 'Kenya ETA upload' },
    glasses: 'Remove glasses if you can.',
    notes: ['Square, passport-style photo on a plain white background.', 'Face the camera directly with your whole face visible.'],
    source: { name: 'Kenya eTA official portal', url: 'https://www.etakenya.go.ke/' },
  },
  {
    slug: 'nigeria-passport-photo', country: 'Nigeria', iso: 'NG', region: 'Africa', doc: 'Passport',
    w: 35, h: 45, head: [32, 36], bg: ['white', 'offwhite'], printQty: 2,
    digital: { w: 600, h: 771, maxKB: 2048, label: 'NIS portal upload' },
    glasses: 'Remove glasses; reflections are a common reason for rejection.',
    notes: ['Face must be visible from ear to ear and forehead to chin.', 'No hair across the eyes.'],
    source: { name: 'Nigeria Immigration Service', url: 'https://immigration.gov.ng/' },
  },
  {
    slug: 'nigeria-visa-photo', country: 'Nigeria', iso: 'NG', region: 'Africa', doc: 'Visa',
    w: 35, h: 45, head: [32, 36], bg: ['white'], printQty: 2,
    digital: { w: 350, h: 450, maxKB: 1024, label: 'Online visa application' },
    glasses: 'Remove glasses.',
    notes: ['Colour photo, neutral expression, full face in view.'],
    source: { name: 'Nigeria Immigration Service', url: 'https://immigration.gov.ng/' },
  },
  {
    slug: 'south-africa-passport-photo', country: 'South Africa', iso: 'ZA', region: 'Africa', doc: 'Passport & Smart ID',
    w: 35, h: 45, head: [29, 34], bg: ['white', 'lightgrey'], printQty: 2,
    glasses: 'Remove glasses if possible; tinted lenses are never accepted.',
    notes: ['Many Home Affairs offices capture your photo live — printed photos are mainly needed for applications abroad.', 'Head (chin to crown) between 29 mm and 34 mm.'],
    source: { name: 'Department of Home Affairs photo specification (PDF)', url: 'https://dirco.gov.za/uk/wp-content/uploads/sites/5/2024/04/Passport_Photo_Requirements.pdf' },
  },
  {
    slug: 'south-africa-visa-photo', country: 'South Africa', iso: 'ZA', region: 'Africa', doc: 'Visa',
    w: 35, h: 45, head: [29, 34], bg: ['white', 'lightgrey'], printQty: 2,
    glasses: 'Remove glasses if possible.',
    notes: ['Same specification as the South African passport photo.'],
    source: { name: 'Department of Home Affairs', url: 'http://www.dha.gov.za/' },
  },
  {
    slug: 'ghana-passport-photo', country: 'Ghana', iso: 'GH', region: 'Africa', doc: 'Passport',
    w: 35, h: 45, head: [32, 36], bg: ['white'], printQty: 2,
    glasses: 'Remove glasses.',
    notes: ['Recent colour photo on a plain white background.'],
    source: { name: 'Ghana Passport Office', url: 'https://passport.mfa.gov.gh/' },
  },

  // ——— North America ———
  {
    slug: 'us-passport-photo', country: 'United States', iso: 'US', region: 'Americas', doc: 'Passport', ...US, printQty: 1,
    digital: { w: 600, h: 600, maxKB: 10240, minKB: 54, label: 'Online passport renewal' },
    notes: ['2 × 2 inches. Head 1 to 1⅜ inches from chin to top of hair.', 'Eyes between 1⅛ and 1⅜ inches from the bottom of the photo.', 'Taken within the last 6 months, no filters.'],
    source: { name: 'U.S. Department of State — passport photos', url: 'https://travel.state.gov/content/travel/en/passports/how-apply/photos.html' },
  },
  {
    slug: 'us-visa-photo', country: 'United States', iso: 'US', region: 'Americas', doc: 'Visa (DS-160)', ...US, printQty: 1,
    digital: { w: 600, h: 600, maxKB: 240, label: 'DS-160 upload (600–1200 px, ≤ 240 KB)' },
    notes: ['Square JPEG between 600×600 and 1200×1200 pixels, 240 KB or less.', 'Head 50–69% of the image height.'],
    source: { name: 'U.S. Department of State — visa photo requirements', url: 'https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/photos.html' },
  },
  {
    slug: 'us-green-card-photo', country: 'United States', iso: 'US', region: 'Americas', doc: 'Green card & USCIS forms', ...US, printQty: 2,
    notes: ['USCIS uses the same 2 × 2 inch passport-style specification.', 'Write your name and A-number lightly in pencil on the back.'],
    source: { name: 'USCIS', url: 'https://www.uscis.gov/' },
  },
  {
    slug: 'dv-lottery-photo', country: 'United States', iso: 'US', region: 'Americas', doc: 'DV Lottery (Green card lottery)', ...US, printQty: 0,
    digital: { w: 600, h: 600, maxKB: 240, label: 'E-DV entry (600×600 px, ≤ 240 KB)' },
    notes: ['A wrong photo disqualifies your entry — there is no second chance.', 'Square JPEG, 600×600 px, 240 KB or less, taken in the last 6 months.'],
    source: { name: 'U.S. Department of State — DV program', url: 'https://travel.state.gov/content/travel/en/us-visas/immigrate/diversity-visa-program-entry.html' },
  },
  {
    slug: 'canada-passport-photo', country: 'Canada', iso: 'CA', region: 'Americas', doc: 'Passport',
    w: 50, h: 70, head: [31, 36], bg: ['white', 'offwhite'], printQty: 2,
    glasses: 'Glasses are allowed if the eyes are clearly visible with no glare; tinted lenses are not.',
    notes: ['Canadian passport photos must be taken by a commercial photographer who stamps the back — use this for checking and digital needs.', '50 × 70 mm with a 31–36 mm head.'],
    source: { name: 'Government of Canada — passport photos', url: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-passports/photos.html' },
  },
  {
    slug: 'canada-visa-photo', country: 'Canada', iso: 'CA', region: 'Americas', doc: 'Visa & IRCC applications',
    w: 35, h: 45, head: [31, 36], bg: ['white', 'offwhite'], printQty: 2,
    digital: { w: 420, h: 540, maxKB: 240, label: 'IRCC online (min 420×540 px, ≤ 240 KB)' },
    glasses: 'Glasses allowed only with no glare and eyes clearly visible.',
    notes: ['Head 31–36 mm from chin to crown.'],
    source: { name: 'IRCC — visa photo specifications', url: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/temporary-resident-visa-application-photograph-specifications.html' },
  },

  // ——— Europe ———
  {
    slug: 'uk-passport-photo', country: 'United Kingdom', iso: 'GB', region: 'Europe', doc: 'Passport',
    w: 35, h: 45, head: [29, 34], bg: ['lightgrey', 'cream'], printQty: 2,
    digital: { w: 600, h: 750, maxKB: 10240, minKB: 50, label: 'Online application (min 600×750 px)' },
    glasses: 'Do not wear glasses in your photo.',
    notes: ['Plain cream or light grey background — not white.', 'Head 29–34 mm from chin to crown.'],
    source: { name: 'GOV.UK — photos for passports', url: 'https://www.gov.uk/photos-for-passports' },
  },
  {
    slug: 'uk-visa-photo', country: 'United Kingdom', iso: 'GB', region: 'Europe', doc: 'Visa & BRP',
    w: 35, h: 45, head: [29, 34], bg: ['lightgrey', 'cream'], printQty: 2,
    glasses: 'Avoid glasses.',
    notes: ['Same 35 × 45 mm specification as the UK passport.'],
    source: { name: 'GOV.UK — photo requirements', url: 'https://www.gov.uk/photos-for-passports' },
  },
  { slug: 'schengen-visa-photo', country: 'Schengen Area', iso: 'EU', region: 'Europe', doc: 'Schengen visa', ...SCHENGEN, printQty: 2,
    notes: ['Used by all 29 Schengen countries. Head 32–36 mm (70–80% of the photo).', 'Taken within the last 6 months.'],
    source: { name: 'ICAO Doc 9303 photo standard', url: 'https://www.icao.int/publications/pages/publication.aspx?docnum=9303' } },
  { slug: 'germany-visa-photo', country: 'Germany', iso: 'DE', region: 'Europe', doc: 'Visa', ...SCHENGEN, printQty: 2,
    notes: ['Germany follows the Schengen biometric standard.', 'Light grey background is preferred.'],
    source: { name: 'German Federal Foreign Office', url: 'https://www.auswaertiges-amt.de/en' } },
  { slug: 'germany-passport-photo', country: 'Germany', iso: 'DE', region: 'Europe', doc: 'Passport & ID card', ...SCHENGEN, printQty: 1,
    notes: ['Since May 2025 photos for German passports and ID cards are taken digitally at the office or by a certified photographer — use this for checks and visa needs.'],
    source: { name: 'Bundesdruckerei photo sample board', url: 'https://www.bundesdruckerei.de/' } },
  { slug: 'france-visa-photo', country: 'France', iso: 'FR', region: 'Europe', doc: 'Visa', ...SCHENGEN, bg: ['lightgrey', 'lightblue'], printQty: 2,
    notes: ['France asks for a light background — light grey or light blue, not white.'],
    source: { name: 'France-Visas', url: 'https://france-visas.gouv.fr/' } },
  { slug: 'italy-visa-photo', country: 'Italy', iso: 'IT', region: 'Europe', doc: 'Visa', ...SCHENGEN, printQty: 2,
    notes: ['Schengen biometric standard.'], source: { name: 'Italian Ministry of Foreign Affairs', url: 'https://vistoperitalia.esteri.it/' } },
  { slug: 'spain-visa-photo', country: 'Spain', iso: 'ES', region: 'Europe', doc: 'Visa', ...SCHENGEN, bg: ['white', 'lightgrey'], printQty: 2,
    notes: ['Schengen biometric standard; white background is common.'], source: { name: 'Spanish Ministry of Foreign Affairs', url: 'https://www.exteriores.gob.es/' } },
  { slug: 'netherlands-visa-photo', country: 'Netherlands', iso: 'NL', region: 'Europe', doc: 'Visa', ...SCHENGEN, printQty: 2,
    notes: ['Schengen biometric standard.'], source: { name: 'Netherlands Worldwide', url: 'https://www.netherlandsworldwide.nl/' } },

  // ——— Asia & Middle East ———
  {
    slug: 'india-passport-photo', country: 'India', iso: 'IN', region: 'Asia', doc: 'Passport',
    w: 35, h: 45, head: [25, 35], bg: ['white'], printQty: 2,
    glasses: 'Avoid glasses with glare; dark glasses are not allowed.', glassesRule: 'discouraged',
    notes: ['4.5 × 3.5 cm colour photo on a white background.', 'Photo is usually captured at the Passport Seva Kendra; printed photos are needed for some applications and renewals abroad.'],
    source: { name: 'Passport Seva', url: 'https://www.passportindia.gov.in/' },
  },
  {
    slug: 'india-evisa-photo', country: 'India', iso: 'IN', region: 'Asia', doc: 'e-Visa',
    w: 51, h: 51, bg: ['white'], printQty: 0,
    digital: { w: 600, h: 600, maxKB: 1024, minKB: 10, label: 'e-Visa upload (square, 10 KB–1 MB)' },
    glasses: 'Remove glasses.',
    notes: ['Square JPEG, minimum 350×350 px, 10 KB to 1 MB.', 'Full face, front view, eyes open, plain white background.'],
    source: { name: 'Indian e-Visa portal', url: 'https://indianvisaonline.gov.in/evisa/' },
  },
  {
    slug: 'china-visa-photo', country: 'China', iso: 'CN', region: 'Asia', doc: 'Visa',
    w: 33, h: 48, head: [28, 33], bg: ['white'], printQty: 2,
    digital: { w: 354, h: 472, maxKB: 120, minKB: 40, label: 'Online visa form (354×472 px, 40–120 KB)' },
    glasses: 'No glasses.',
    notes: ['33 × 48 mm, head 28–33 mm tall and 15–22 mm wide.', 'White background, ears visible where possible.'],
    source: { name: 'Chinese Visa Application Service Center', url: 'https://www.visaforchina.cn/' },
  },
  {
    slug: 'japan-visa-photo', country: 'Japan', iso: 'JP', region: 'Asia', doc: 'Visa',
    w: 45, h: 45, head: [25, 34], bg: ['white', 'lightgrey'], printQty: 1,
    glasses: 'Avoid glasses.',
    notes: ['45 × 45 mm, plain background, taken in the last 6 months.'],
    source: { name: 'Ministry of Foreign Affairs of Japan', url: 'https://www.mofa.go.jp/j_info/visit/visa/index.html' },
  },
  {
    slug: 'philippines-passport-photo', country: 'Philippines', iso: 'PH', region: 'Asia', doc: 'Passport & visa',
    w: 35, h: 45, head: [32, 36], bg: ['white'], printQty: 2,
    glasses: 'Remove glasses.',
    notes: ['Colour photo on a white background, collared clothing is customary.'],
    source: { name: 'Department of Foreign Affairs', url: 'https://consular.dfa.gov.ph/' },
  },
  {
    slug: 'uae-visa-photo', country: 'United Arab Emirates', iso: 'AE', region: 'Middle East', doc: 'Visa & Emirates ID',
    w: 43, h: 55, head: [32, 40], bg: ['white'], printQty: 2,
    glasses: 'No glasses.',
    notes: ['43 × 55 mm on a white background.', 'Requirements can differ by emirate and application channel — check the portal you are using.'],
    source: { name: 'ICP — Federal Authority for Identity & Citizenship', url: 'https://icp.gov.ae/' },
  },
  {
    slug: 'saudi-visa-photo', country: 'Saudi Arabia', iso: 'SA', region: 'Middle East', doc: 'Visa',
    w: 40, h: 60, head: [30, 40], bg: ['white'], printQty: 2,
    digital: { w: 200, h: 300, maxKB: 1024, label: 'Online visa portal' },
    glasses: 'No glasses.',
    notes: ['4 × 6 cm colour photo with a white background.'],
    source: { name: 'Saudi Visa platform', url: 'https://visa.mofa.gov.sa/' },
  },

  // ——— Oceania ———
  {
    slug: 'australia-passport-photo', country: 'Australia', iso: 'AU', region: 'Oceania', doc: 'Passport',
    w: 35, h: 45, head: [32, 36], bg: ['white', 'lightgrey'], printQty: 2,
    glasses: 'Glasses are not allowed in Australian passport photos.',
    notes: ['Head 32–36 mm from chin to crown, plain light background.'],
    source: { name: 'Australian Passport Office', url: 'https://www.passports.gov.au/getting-passport-how-it-works/photo-guidelines' },
  },
  {
    slug: 'australia-visa-photo', country: 'Australia', iso: 'AU', region: 'Oceania', doc: 'Visa',
    w: 35, h: 45, head: [32, 36], bg: ['white', 'lightgrey'], printQty: 2,
    glasses: 'Avoid glasses.',
    notes: ['Same specification as the passport photo.'],
    source: { name: 'Department of Home Affairs', url: 'https://immi.homeaffairs.gov.au/' },
  },

  // ——— Generic sizes (great for "passport size photo" searches) ———
  {
    slug: '35x45-mm-photo', country: 'Any country', iso: 'UN', region: 'Standard sizes', doc: '35 × 45 mm photo',
    w: 35, h: 45, head: [32, 36], bg: ['white', 'lightgrey', 'offwhite', 'lightblue', 'cream'], printQty: 2, generic: true,
    digital: { w: 413, h: 531, maxKB: 1024, label: '300 DPI digital file' },
    notes: ['The ICAO standard used by most of Europe, Africa and Asia.', 'Head 32–36 mm (70–80% of the photo height).'],
    source: { name: 'ICAO Doc 9303', url: 'https://www.icao.int/publications/pages/publication.aspx?docnum=9303' },
  },
  {
    slug: '2x2-inch-photo', country: 'Any country', iso: 'UN', region: 'Standard sizes', doc: '2 × 2 inch photo', ...US, bg: ['white', 'offwhite', 'lightgrey'], printQty: 2, generic: true,
    digital: { w: 600, h: 600, maxKB: 1024, label: 'Square digital file' },
    notes: ['Used for US documents, India and several other countries.'],
    source: { name: 'U.S. Department of State', url: 'https://travel.state.gov/content/travel/en/passports/how-apply/photos.html' },
  },
  {
    slug: '5x5-cm-photo', country: 'Any country', iso: 'UN', region: 'Standard sizes', doc: '5 × 5 cm photo',
    w: 50, h: 50, bg: ['white', 'offwhite', 'lightgrey'], printQty: 2, generic: true,
    digital: { w: 600, h: 600, maxKB: 1024, label: 'Square digital file' },
    notes: ['Square format used by Kenya and many embassies.'],
    source: { name: 'ICAO Doc 9303', url: 'https://www.icao.int/publications/pages/publication.aspx?docnum=9303' },
  },
  {
    slug: '4x6-cm-photo', country: 'Any country', iso: 'UN', region: 'Standard sizes', doc: '4 × 6 cm photo',
    w: 40, h: 60, head: [30, 40], bg: ['white', 'lightgrey', 'lightblue'], printQty: 2, generic: true,
    notes: ['Common for Saudi Arabia, some Gulf and Asian documents.'],
    source: { name: 'ICAO Doc 9303', url: 'https://www.icao.int/publications/pages/publication.aspx?docnum=9303' },
  },
  {
    slug: '3x4-cm-photo', country: 'Any country', iso: 'UN', region: 'Standard sizes', doc: '3 × 4 cm photo',
    w: 30, h: 40, head: [22, 28], bg: ['white', 'lightgrey', 'lightblue'], printQty: 4, generic: true,
    notes: ['Popular for school, work and national ID cards.'],
    source: { name: 'ICAO Doc 9303', url: 'https://www.icao.int/publications/pages/publication.aspx?docnum=9303' },
  },
];

export function flag(iso) {
  if (iso === 'EU') return '🇪🇺';
  if (iso === 'UN') return '🌐';
  return iso.replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0)));
}

export function fmtMM(v) {
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

export function sizeLabel(d) {
  if (Math.abs(d.w - 50.8) < 0.1 && Math.abs(d.h - 50.8) < 0.1) return '2 × 2 in (51 × 51 mm)';
  return `${fmtMM(d.w)} × ${fmtMM(d.h)} mm`;
}

const SHORT = { 'United States': 'US', 'United Kingdom': 'UK', 'United Arab Emirates': 'UAE' };

function makeTitle(d) {
  if (d.generic) return `${d.doc} maker`;
  let doc = d.doc.replace(/ photo$/i, '');
  if (/^(Passport|Visa)/.test(doc)) doc = doc[0].toLowerCase() + doc.slice(1);
  return `${SHORT[d.country] || d.country} ${doc} photo`;
}

// banned: the document refuses glasses; discouraged: allowed but removing them is advised;
// allowed: accepted when the eyes are clear and there is no glare.
function glassesRule(text = '') {
  if (/not allowed|do not wear|^no glasses|take spectacles off|^remove glasses\.?$/i.test(text.trim())) return 'banned';
  if (/allowed (only )?(if|with)|allowed only/i.test(text)) return 'allowed';
  return 'discouraged';
}

export const DOCUMENTS = RAW.map((d) => {
  const head = d.head || [d.h * 0.6, d.h * 0.72];
  return {
    ...d,
    head,
    headGiven: !!d.head,
    glassesRule: d.glassesRule || (d.generic ? 'discouraged' : glassesRule(d.glasses)),
    shortCountry: SHORT[d.country] || d.country,
    title: makeTitle(d),
    bgOptions: d.bg.map((k) => ({ key: k, ...BACKGROUNDS[k] })),
  };
});

export const BY_SLUG = Object.fromEntries(DOCUMENTS.map((d) => [d.slug, d]));
export const DEFAULT_SLUG = '35x45-mm-photo';
export const REGIONS = ['Africa', 'Americas', 'Europe', 'Asia', 'Middle East', 'Oceania', 'Standard sizes'];

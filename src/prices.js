// Prices shown on the site. Keep in step with PRODUCTS in worker/src/index.js,
// which is what is actually charged (the server sets the amount, not the browser).
export const CURRENCY = 'KES';
export const PRICES = { photo: 650, sheet: 1300 };
export const formatPrice = (amount, lang) =>
  new Intl.NumberFormat(lang, { style: 'currency', currency: CURRENCY, maximumFractionDigits: 0 }).format(amount);

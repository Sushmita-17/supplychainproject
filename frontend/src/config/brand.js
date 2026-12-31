// Centralized, environment-driven brand and regional configuration.
// Override any value via frontend/.env without modifying source code.

export const BRAND = {
  shortName: process.env.REACT_APP_BRAND_SHORT || 'SCM',
  name: process.env.REACT_APP_BRAND_NAME || 'SCM Nepal',
  tagline: process.env.REACT_APP_BRAND_TAGLINE || 'Trade & Supply Chain Network',
  region: process.env.REACT_APP_REGION || 'Nepal',
  currencyCode: process.env.REACT_APP_CURRENCY || 'NPR',
  timezone: process.env.REACT_APP_TIMEZONE || 'Asia/Kathmandu',
  apiBaseUrl: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
};

export const DEMO_CONFIG = {
  enabled: process.env.REACT_APP_SHOW_DEMO_ACCOUNTS === 'true',
  adminUser: process.env.REACT_APP_DEMO_ADMIN_USER || '',
  adminPassword: process.env.REACT_APP_DEMO_ADMIN_PASSWORD || '',
  staffUser: process.env.REACT_APP_DEMO_STAFF_USER || '',
  staffPassword: process.env.REACT_APP_DEMO_STAFF_PASSWORD || '',
};

export const NEPAL_TRADE_HUBS = [
  'Kathmandu',
  'Lalitpur',
  'Bhaktapur',
  'Birgunj',
  'Biratnagar',
  'Bhairahawa',
  'Pokhara',
  'Butwal',
  'Bharatpur',
  'Dharan',
  'Hetauda',
  'Nepalgunj',
  'Janakpur',
  'Dhangadhi',
  'Itahari',
];

export const DEFAULT_CATEGORIES = [
  'General',
  'Electronics',
  'FMCG',
  'Hardware',
  'Apparel',
  'Home & Living',
  'Medical & Pharma',
  'Auto Parts',
  'Cosmetics',
  'Construction Materials',
];

export function formatMoney(value, { compact = false, decimals = 0 } = {}) {
  const n = Number(value) || 0;
  const code = BRAND.currencyCode;
  if (compact) {
    if (Math.abs(n) >= 10_000_000) return `${code} ${(n / 10_000_000).toFixed(2)} Cr`;
    if (Math.abs(n) >= 100_000) return `${code} ${(n / 100_000).toFixed(2)} L`;
    if (Math.abs(n) >= 1_000) return `${code} ${(n / 1_000).toFixed(1)}K`;
  }
  return `${code} ${n.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });
}

export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

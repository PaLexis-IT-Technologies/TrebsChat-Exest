const SUPABASE_URL = 'https://tbkqkozxghopwsajtbeg.supabase.co';
const SUPABASE_KEY = 'sb_publishable_azLi6g1BLT7qtHbo00-5NA_h0GxBFjK';
const APP_VERSION = '0.1.0';
const CALL_MILE_PER_MINUTE = 0.12;
const MILE_TO_TREB_RATE = 2.5;
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
const PREMIUM_MAX_UPLOAD_BYTES = 100 * 1024 * 1024;
const ONLINE_WINDOW_MS = 65000;
const OFFICIAL_CHANNEL_NAME = 'Trebs Chat';
const SYSTEM_CHANNEL_USERNAME = 'TrebsChat';
const SYSTEM_CHANNEL_OWNER_USERNAME = 'Zadi';
const CHANNEL_REACTIONS = ['👍', '❤️', '🔥', '🎉', '👏', '😂', '😮'];
const PREMIUM_REACTIONS = ['💎', '⚡', '🚀', '👑', '🌟'];
const PREMIUM_PLANS = [
  { months: 1, days: 30, price: 499, label: '1 месяц', discount: 0, badge: '' },
  { months: 3, days: 90, price: 1299, label: '3 месяца', discount: 13.2, badge: '−13%' },
  { months: 6, days: 180, price: 2399, label: '6 месяцев', discount: 19.9, badge: '−20%' },
  { months: 12, days: 360, price: 4599, label: '12 месяцев', discount: 23.2, badge: '−23%' }
];
const DEFAULT_CUSTOM_THEME = {
  bg: '#09090b',
  surface: '#111114',
  surface2: '#1a1a1f',
  border: '#27272e',
  text: '#f1efea',
  muted: '#8f8d88',
  accent: '#ff4d1c',
  bubbleOut: '#ff4d1c',
  bubbleIn: '#18181d'
};

const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' }
];

function getActiveSupabaseUrl() {
  const custom = (localStorage.getItem('trebs_proxy_url') || '').trim().replace(/\/+$/, '');
  if (/^https?:\/\//i.test(custom)) return custom;
  return SUPABASE_URL;
}

const sb = window.supabase.createClient(getActiveSupabaseUrl(), SUPABASE_KEY);
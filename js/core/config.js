const SUPABASE_URL = 'https://tbkqkozxghopwsajtbeg.supabase.co';
const SUPABASE_KEY = 'sb_publishable_azLi6g1BLT7qtHbo00-5NA_h0GxBFjK';
const APP_VERSION = '0.1.0';
const CALL_MILE_PER_MINUTE = 0.12;
const TREB_TO_MILE_RATE = 2.5;
const MILE_TO_TREB_RATE = 0.4;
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
  bg: '#06070a',
  surface: '#0d0f14',
  surface2: '#151821',
  border: '#232836',
  text: '#f2f1ed',
  muted: '#8c909c',
  accent: '#ff4d1c',
  bubbleOut: '#ff4d1c',
  bubbleIn: '#141720'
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

async function checkEndpointPing(url) {
  const target = (url || getActiveSupabaseUrl()).trim().replace(/\/+$/, '');
  const start = performance.now();
  try {
    const res = await fetch(`${target}/auth/v1/health`, {
      method: 'GET',
      headers: { apikey: SUPABASE_KEY }
    });
    const ms = Math.round(performance.now() - start);
    if (!res.ok) return { ok: false, ms, error: `HTTP ${res.status}` };
    return { ok: true, ms };
  } catch (err) {
    return { ok: false, ms: 0, error: err?.message || 'Нет соединения' };
  }
}
const el = (id) => document.getElementById(id);

function showToast(title, text, onClick) {
  const container = el('toast-container');
  if (!container) return;
  const item = document.createElement('div');
  item.className = 'toast';
  const t = document.createElement('strong');
  t.textContent = title;
  const s = document.createElement('span');
  s.textContent = text;
  item.appendChild(t);
  item.appendChild(s);
  if (onClick) item.onclick = () => { onClick(); item.remove(); };
  container.appendChild(item);
  setTimeout(() => item.remove(), 4800);
}

function setAuthMessages(errText, infoText) {
  const e = el('auth-error');
  const i = el('auth-info');
  if (e) e.textContent = errText || '';
  if (i) i.textContent = infoText || '';
}

function showAuthPane(pane) {
  const map = {
    form: ['auth-tabs', 'auth-form'],
    mfa: ['mfa-verify-box'],
    verify: ['email-verify-box'],
    'reset-request': ['reset-request-box'],
    'reset-confirm': ['reset-confirm-box']
  };
  ['auth-tabs', 'auth-form', 'mfa-verify-box', 'email-verify-box', 'reset-request-box', 'reset-confirm-box'].forEach((id) => {
    const node = el(id);
    if (node) node.classList.add('hidden');
  });
  (map[pane] || []).forEach((id) => {
    const node = el(id);
    if (node) node.classList.remove('hidden');
  });
}

function openModal(id) {
  const node = el(id);
  if (node) node.classList.remove('hidden');
}

function closeModal(id) {
  const node = el(id);
  if (!node) return;
  node.classList.add('hidden');
  if (id === 'lightbox-modal') {
    const vid = el('lightbox-video');
    if (vid) {
      vid.pause();
      vid.src = '';
    }
  }
}

function closeAllModals() {
  document.querySelectorAll('.modal').forEach((m) => {
    if (!m.classList.contains('hidden')) closeModal(m.id);
  });
}

function isMobileView() {
  return window.innerWidth <= 820;
}

function openMobileChat() {
  const app = el('app-screen');
  if (app && isMobileView()) {
    app.classList.add('mobile-chat-open');
    document.body.classList.add('chat-open');
  }
}

function closeMobileChat() {
  const app = el('app-screen');
  if (app) app.classList.remove('mobile-chat-open');
  document.body.classList.remove('chat-open');
}

function setMobileNavActive(key) {
  document.querySelectorAll('.mobile-nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mnav === key);
  });
}

function applyDockState() {
  const app = el('app-screen');
  if (!app) return;
  app.classList.toggle('dock-collapsed', !!state.dockCollapsed && !isMobileView());
  const btn = el('dock-collapse-btn');
  if (btn) btn.title = state.dockCollapsed ? 'Развернуть список чатов' : 'Свернуть в ленту аватаров';
}

function toggleDockCollapsed() {
  state.dockCollapsed = !state.dockCollapsed;
  localStorage.setItem('trebs_dock_collapsed', state.dockCollapsed ? '1' : '0');
  applyDockState();
}

function appendPremiumBadge(container, profile) {
  if (!container) return;
  const old = container.querySelector('.premium-badge');
  if (old) old.remove();
  if (!isUserPremium(profile)) return;
  const badge = document.createElement('span');
  badge.className = 'premium-badge';
  badge.title = 'Trebs Premium';
  badge.textContent = getPremiumBadgeEmoji(profile);
  container.appendChild(badge);
}

function clearCustomThemeVars() {
  ['--bg', '--surface', '--surface-2', '--border', '--text', '--muted', '--accent', '--accent-hover', '--bubble-out', '--bubble-in'].forEach((k) => {
    document.body.style.removeProperty(k);
  });
}

function applyCustomThemeVars(ct) {
  const c = { ...DEFAULT_CUSTOM_THEME, ...(ct || {}) };
  document.body.style.setProperty('--bg', c.bg);
  document.body.style.setProperty('--surface', c.surface);
  document.body.style.setProperty('--surface-2', c.surface2);
  document.body.style.setProperty('--border', c.border);
  document.body.style.setProperty('--text', c.text);
  document.body.style.setProperty('--muted', c.muted);
  document.body.style.setProperty('--accent', c.accent);
  document.body.style.setProperty('--accent-hover', c.accent);
  document.body.style.setProperty('--bubble-out', c.bubbleOut);
  document.body.style.setProperty('--bubble-in', c.bubbleIn);
}

function applyTheme(theme) {
  const t = theme || localStorage.getItem('trebs_theme') || 'monolith';
  if (t === 'custom') {
    let ct = state.profile?.custom_theme || null;
    if (!ct) {
      try { ct = JSON.parse(localStorage.getItem('trebs_custom_theme') || 'null'); } catch (e) { ct = null; }
    }
    if (ct && (!state.profile || isUserPremium(state.profile))) {
      document.body.setAttribute('data-theme', 'custom');
      localStorage.setItem('trebs_theme', 'custom');
      localStorage.setItem('trebs_custom_theme', JSON.stringify(ct));
      applyCustomThemeVars(ct);
    } else if (state.profile) {
      clearCustomThemeVars();
      document.body.setAttribute('data-theme', 'monolith');
      localStorage.setItem('trebs_theme', 'monolith');
    }
  } else {
    clearCustomThemeVars();
    document.body.setAttribute('data-theme', t);
    localStorage.setItem('trebs_theme', t);
  }
  const active = document.body.getAttribute('data-theme') || 'monolith';
  document.querySelectorAll('.theme-chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.theme === active);
  });
}

function parseBannerColors(val) {
  if (!val) return ['#ff4d1c', '#151821'];
  const parts = String(val).split(',').map((s) => s.trim()).filter(Boolean);
  if (parts.length >= 2) return [parts[0], parts[1]];
  return [parts[0], parts[0]];
}

function applyBannerStyle(node, bannerUrl, bannerColor) {
  if (!node) return;
  if (bannerUrl) {
    node.style.backgroundColor = '';
    node.style.backgroundImage = `url("${bannerUrl}")`;
    return;
  }
  const [c1, c2] = parseBannerColors(bannerColor);
  if (c1 === c2) {
    node.style.backgroundImage = '';
    node.style.backgroundColor = c1;
  } else {
    node.style.backgroundColor = c1;
    node.style.backgroundImage = `linear-gradient(90deg, ${c1}, ${c2})`;
  }
}

function applyProfileBg(node, bgValue) {
  if (!node) return;
  if (!bgValue) {
    node.style.backgroundImage = '';
    node.style.backgroundColor = '';
    node.classList.remove('has-custom-bg');
    return;
  }
  node.classList.add('has-custom-bg');
  const val = String(bgValue).trim();
  if (/^https?:\/\//i.test(val)) {
    node.style.backgroundColor = '';
    node.style.backgroundImage = `linear-gradient(180deg, rgba(6, 7, 10, 0.62), rgba(6, 7, 10, 0.86)), url("${val}")`;
    return;
  }
  const [c1, c2] = parseBannerColors(val);
  if (c1 === c2) {
    node.style.backgroundImage = '';
    node.style.backgroundColor = c1;
  } else {
    node.style.backgroundColor = c1;
    node.style.backgroundImage = `linear-gradient(160deg, ${c1}, ${c2})`;
  }
}

function applyChatRoomAtmosphere(sourceData) {
  const stage = el('chat-stage');
  if (!stage) return;
  const raw = sourceData?.banner_color || sourceData?.avatar_color || '';
  if (!raw) {
    stage.style.removeProperty('--room-glow');
    return;
  }
  const [c1] = parseBannerColors(raw);
  if (/^#[0-9a-f]{3,6}$/i.test(c1)) {
    const rgb = hexToRgb(c1);
    stage.style.setProperty('--room-glow', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.14)`);
  } else {
    stage.style.removeProperty('--room-glow');
  }
}

async function isAnimatedMedia(file) {
  if (!file) return false;
  const type = (file.type || '').toLowerCase();
  const name = (file.name || '').toLowerCase();
  if (type === 'image/gif' || name.endsWith('.gif')) return true;
  if (type.startsWith('video/') || name.endsWith('.mp4') || name.endsWith('.webm')) return true;
  if (type === 'image/webp' || name.endsWith('.webp')) {
    try {
      const buf = new Uint8Array(await file.slice(0, 256).arrayBuffer());
      const str = String.fromCharCode(...buf);
      if (str.includes('ANIM')) return true;
    } catch (e) {}
  }
  return false;
}

function autoResizeMsgInput() {
  const input = el('msg-input');
  if (!input) return;
  input.style.height = 'auto';
  const maxH = 120;
  if (input.scrollHeight <= maxH) {
    input.style.height = Math.max(40, input.scrollHeight) + 'px';
    input.style.overflowY = 'hidden';
  } else {
    input.style.height = maxH + 'px';
    input.style.overflowY = 'auto';
  }
}

function renderAvatar(node, data, fallbackName) {
  if (!node) return;
  const label = (fallbackName || data?.display_name || data?.username || 'U').trim();
  node.style.backgroundImage = '';
  node.textContent = '';
  node.style.backgroundColor = data?.avatar_color || '#ff4d1c';
  node.className = node.className.replace(/\bpstyle-[a-z0-9_-]+/g, '').trim();
  if (data?.active_profile_style) {
    node.classList.add('pstyle-' + data.active_profile_style);
  }
  const avatarUrl = safeImageUrl(data?.avatar_url);
  if (avatarUrl) {
    node.style.backgroundImage = `url("${avatarUrl}")`;
  } else {
    node.textContent = data?.avatar_emoji || label.charAt(0).toUpperCase();
  }
}

function safeUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return '';
}

function safeImageUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^data:image\/(png|jpe?g|gif|webp);base64,/i.test(trimmed)) return trimmed;
  return '';
}

function validateUploadFile(file) {
  if (!file) return false;
  const blockedExt = /\.(html?|js|mjs|cjs|exe|bat|cmd|sh|ps1|svg|php|py)$/i;
  if (blockedExt.test(file.name || '')) {
    showToast('Безопасность', 'Этот тип файла запрещён для загрузки');
    return false;
  }
  return true;
}

function hexToRgb(hex) {
  const clean = (hex || '#ff4d1c').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function mixHex(hex1, hex2, ratio) {
  const a = hexToRgb(hex1);
  const b = hexToRgb(hex2);
  const mix = (x, y) => Math.round(x + (y - x) * ratio);
  const toHex = (n) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
  return '#' + toHex(mix(a.r, b.r)) + toHex(mix(a.g, b.g)) + toHex(mix(a.b, b.b));
}

function generateThemeFromAccent(accentHex, isLight) {
  const accent = /^#[0-9a-f]{6}$/i.test(accentHex || '') ? accentHex : '#ff4d1c';
  if (isLight) {
    return {
      bg: mixHex('#f2f1ed', accent, 0.04),
      surface: mixHex('#faf9f6', accent, 0.02),
      surface2: mixHex('#e6e4dc', accent, 0.06),
      border: mixHex('#cfcbc0', accent, 0.14),
      text: '#0c0d11',
      muted: '#5e616b',
      accent,
      bubbleOut: accent,
      bubbleIn: mixHex('#e6e4dc', accent, 0.05)
    };
  }
  return {
    bg: mixHex('#06070a', accent, 0.05),
    surface: mixHex('#0d0f14', accent, 0.07),
    surface2: mixHex('#151821', accent, 0.09),
    border: mixHex('#232836', accent, 0.15),
    text: '#f2f1ed',
    muted: '#8c909c',
    accent,
    bubbleOut: accent,
    bubbleIn: mixHex('#141720', accent, 0.08)
  };
}

function updateDynamicIsland(mode, text) {
  const island = el('dynamic-island');
  if (!island) return;
  if (!mode || !text) {
    island.classList.add('hidden');
    island.textContent = '';
    island.dataset.mode = '';
    return;
  }
  island.dataset.mode = mode;
  island.textContent = text;
  island.classList.remove('hidden');
}
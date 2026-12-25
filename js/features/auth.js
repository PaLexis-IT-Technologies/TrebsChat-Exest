async function initSession() {
  try {
    const { data } = await sb.auth.getSession();
    if (data?.session?.user) {
      const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal?.nextLevel === 'aal2' && aal.currentLevel !== 'aal2') {
        const { data: factors } = await sb.auth.mfa.listFactors();
        const verified = (factors?.totp || []).find((f) => f.status === 'verified');
        if (verified) {
          state.mfaFactorId = verified.id;
          const { data: ch } = await sb.auth.mfa.challenge({ factorId: verified.id });
          state.mfaChallengeId = ch?.id;
          showAuthPane('mfa');
          return;
        }
      }
      state.user = data.session.user;
      await enterApp();
    } else {
      el('auth-screen').classList.remove('hidden');
      el('app-screen').classList.add('hidden');
      if (el('banned-screen')) el('banned-screen').classList.add('hidden');
      showAuthPane('form');
    }
  } catch (err) {
    setAuthMessages(err.message || 'Ошибка проверки сессии', '');
  }
}

function showBannedScreen(profile) {
  el('auth-screen').classList.add('hidden');
  el('app-screen').classList.add('hidden');
  const screen = el('banned-screen');
  if (!screen) return;
  screen.classList.remove('hidden');
  const frozen = isUserFrozen(profile);
  if (el('banned-title')) {
    el('banned-title').textContent = profile.is_banned
      ? 'Аккаунт заблокирован'
      : 'Аккаунт временно заморожен';
  }
  if (el('banned-subtitle')) {
    if (profile.is_banned) {
      el('banned-subtitle').textContent = 'Доступ к Trebs Chat ограничен администратором.';
    } else if (frozen) {
      el('banned-subtitle').textContent = `Заморозка действует до ${formatDateTimeRu(profile.frozen_until)}.`;
    } else {
      el('banned-subtitle').textContent = 'Доступ к Trebs Chat временно ограничен.';
    }
  }
  if (el('banned-reason-text')) {
    el('banned-reason-text').textContent = profile.ban_reason
      ? `Причина: ${profile.ban_reason}`
      : 'Причина не указана.';
  }
}

async function enterApp() {
  try {
    if (el('banned-screen')) el('banned-screen').classList.add('hidden');
    el('auth-screen').classList.add('hidden');
    el('app-screen').classList.remove('hidden');
    if (el('app-version')) el('app-version').textContent = APP_VERSION;
    applyDockState();
    await loadMyProfile();
    if (isUserBannedOrFrozen(state.profile)) {
      showBannedScreen(state.profile);
      return;
    }
    if (typeof loadContacts === 'function') await loadContacts();
    if (typeof loadAllProfiles === 'function') await loadAllProfiles();
    if (typeof loadRooms === 'function') await loadRooms();
    if (typeof subscribeRealtime === 'function') subscribeRealtime();
    if (typeof startIdleCallPoller === 'function') startIdleCallPoller();
    pingPresence();
    if (state.presenceInterval) clearInterval(state.presenceInterval);
    state.presenceInterval = setInterval(pingPresence, 30000);
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
  } catch (err) {
    el('app-screen').classList.add('hidden');
    el('auth-screen').classList.remove('hidden');
    showAuthPane('form');
    setAuthMessages(err.message || 'Ошибка входа в аккаунт', '');
  }
}

function applyActiveAppSkin(skinKey) {
  document.body.className = document.body.className.replace(/\bskin-[a-z0-9_-]+/g, '').trim();
  if (skinKey) document.body.classList.add('skin-' + skinKey);
}

async function loadMyProfile() {
  const { data } = await sb.from('profiles').select('*').eq('id', state.user.id).maybeSingle();
  if (data) {
    state.profile = data;
    state.profilesMap.set(data.id, data);
    if (el('my-name')) {
      el('my-name').textContent = data.display_name || data.username || 'Пользователь';
      appendPremiumBadge(el('my-name'), data);
    }
    if (el('my-username')) el('my-username').textContent = '@' + (data.username || 'User').replace(/^@/, '');
    if (typeof updateBalanceUI === 'function') {
      updateBalanceUI();
    } else {
      if (el('treb-balance')) el('treb-balance').textContent = formatCoin(data.coins);
      if (el('mile-balance')) el('mile-balance').textContent = formatCoin(data.mile_coins);
    }
    renderAvatar(el('my-avatar'), data, data.display_name || data.username);
    const admin = isOwnerAdmin();
    if (el('open-admin-btn')) el('open-admin-btn').classList.toggle('hidden', !admin);
    if (el('settings-admin-btn')) el('settings-admin-btn').classList.toggle('hidden', !admin);
    applyActiveAppSkin(data.active_app_skin || '');
    const savedTheme = localStorage.getItem('trebs_theme');
    if (savedTheme === 'custom' && isUserPremium(data) && data.custom_theme) {
      applyTheme('custom');
    } else if (savedTheme === 'custom' && !isUserPremium(data)) {
      applyTheme('monolith');
    } else {
      applyTheme(savedTheme || 'monolith');
    }
  }
}

function openMyProfileModal() {
  const p = state.profile || {};
  const hasAvatar = !!p.avatar_url;
  const hasBanner = !!p.banner_url;
  const [b1, b2] = parseBannerColors(p.banner_color);
  const isPrem = isUserPremium(p);
  const bgVal = p.profile_bg || '';
  const isBgImg = /^https?:\/\//i.test(bgVal);
  const [bg1, bg2] = isBgImg ? ['#151821', '#0d0f14'] : parseBannerColors(bgVal || '#151821,#0d0f14');

  applyBannerStyle(el('mp-banner'), p.banner_url, p.banner_color);
  applyProfileBg(el('mp-body'), isPrem ? bgVal : '');
  renderAvatar(el('mp-avatar'), p, p.display_name || p.username);
  if (el('mp-name')) {
    el('mp-name').textContent = p.display_name || p.username || 'Пользователь';
    appendPremiumBadge(el('mp-name'), p);
  }
  if (el('mp-username')) el('mp-username').textContent = '@' + (p.username || 'User').replace(/^@/, '');
  if (el('set-display-name')) el('set-display-name').value = p.display_name || '';
  if (el('set-bio')) el('set-bio').value = p.bio || '';
  if (el('set-avatar-color')) el('set-avatar-color').value = p.avatar_color || '#ff4d1c';
  if (el('set-banner-color')) el('set-banner-color').value = b1;
  if (el('set-banner-color-2')) el('set-banner-color-2').value = b2;
  if (el('set-profile-bg-1')) el('set-profile-bg-1').value = bg1;
  if (el('set-profile-bg-2')) el('set-profile-bg-2').value = bg2;
  if (el('set-badge-emoji')) el('set-badge-emoji').value = p.premium_badge_emoji || '⭐';
  if (el('mp-premium-controls')) el('mp-premium-controls').classList.toggle('is-locked', !isPrem);
  if (el('mp-premium-lock-note')) el('mp-premium-lock-note').classList.toggle('hidden', isPrem);
  if (el('remove-profile-bg-btn')) el('remove-profile-bg-btn').classList.toggle('hidden', !bgVal);

  if (el('remove-avatar-btn')) el('remove-avatar-btn').classList.toggle('hidden', !hasAvatar);
  if (el('remove-banner-btn')) el('remove-banner-btn').classList.toggle('hidden', !hasBanner);
  if (el('remove-media-row')) el('remove-media-row').classList.toggle('hidden', !hasAvatar && !hasBanner);
  if (el('avatar-color-wrap')) el('avatar-color-wrap').classList.toggle('hidden', hasAvatar);
  if (el('banner-color-wrap')) el('banner-color-wrap').classList.toggle('hidden', hasBanner);
  if (el('color-picks-row')) el('color-picks-row').classList.toggle('hidden', hasAvatar && hasBanner);

  openModal('my-profile-modal');
}

async function refreshMfaStatus() {
  const { data } = await sb.auth.mfa.listFactors();
  const verified = (data?.totp || []).find((f) => f.status === 'verified');
  if (el('mfa-qr-wrap')) el('mfa-qr-wrap').classList.add('hidden');
  if (verified) {
    state.mfaFactorId = verified.id;
    if (el('mfa-status-text')) el('mfa-status-text').textContent = '2FA включена';
    if (el('mfa-enable-btn')) el('mfa-enable-btn').classList.add('hidden');
    if (el('mfa-disable-btn')) el('mfa-disable-btn').classList.remove('hidden');
  } else {
    state.mfaFactorId = null;
    if (el('mfa-status-text')) el('mfa-status-text').textContent = '2FA не подключена';
    if (el('mfa-enable-btn')) el('mfa-enable-btn').classList.remove('hidden');
    if (el('mfa-disable-btn')) el('mfa-disable-btn').classList.add('hidden');
  }
}

async function verifyMfaLogin() {
  try {
    setAuthMessages('', '');
    const code = (el('mfa-login-code')?.value || '').trim();
    if (!code) { setAuthMessages('Введите код из приложения', ''); return; }
    const { data, error } = await sb.auth.mfa.verify({
      factorId: state.mfaFactorId,
      challengeId: state.mfaChallengeId,
      code
    });
    if (error) { setAuthMessages(error.message, ''); return; }
    const userRes = data?.user ? { data: { user: data.user } } : await sb.auth.getUser();
    state.user = userRes?.data?.user || null;
    if (!state.user) { setAuthMessages('Не удалось получить пользователя', ''); return; }
    await enterApp();
  } catch (err) {
    setAuthMessages(err.message || 'Ошибка подтверждения 2FA', '');
  }
}

function previewBannerGradient() {
  const c1 = el('set-banner-color')?.value || '#ff4d1c';
  const c2 = el('set-banner-color-2')?.value || '#151821';
  applyBannerStyle(el('mp-banner'), null, c1 === c2 ? c1 : `${c1},${c2}`);
}

function openPremiumModal() {
  const p = state.profile || {};
  const isPrem = isUserPremium(p);
  const statusEl = el('premium-status-text');
  if (statusEl) {
    statusEl.textContent = isPrem
      ? `Premium активен до ${formatPremiumUntil(p.premium_until)}`
      : 'Подписка не активна';
    statusEl.classList.toggle('active', isPrem);
  }
  const balEl = el('premium-balance-val');
  if (balEl) balEl.textContent = `${formatCoin(p.coins)} TREB Coin`;
  const grid = el('premium-plans-grid');
  if (grid) {
    grid.innerHTML = '';
    PREMIUM_PLANS.forEach((plan) => {
      const card = document.createElement('div');
      card.className = 'plan-card' + (plan.months === 12 ? ' best' : '');
      const fullPrice = 499 * plan.months;
      const save = fullPrice - plan.price;
      const perMonth = (plan.price / plan.months).toFixed(2);
      const top = document.createElement('div');
      top.className = 'plan-card-head';
      const title = document.createElement('strong');
      title.textContent = plan.label;
      top.appendChild(title);
      if (plan.badge) {
        const tag = document.createElement('span');
        tag.className = 'plan-badge';
        tag.textContent = plan.badge;
        top.appendChild(tag);
      }
      const priceRow = document.createElement('div');
      priceRow.style.fontFamily = 'var(--font-display)';
      priceRow.style.fontSize = '18px';
      priceRow.style.fontWeight = '700';
      priceRow.textContent = `${plan.price} TREB Coin`;
      const meta = document.createElement('small');
      meta.style.color = 'var(--muted)';
      meta.textContent = save > 0
        ? `${perMonth}/мес • экономия ${save} TREB (${plan.discount}%) • ${plan.days} дн.`
        : `Базовая цена • ${plan.days} дн.`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'primary-btn full';
      btn.textContent = isPrem ? 'Продлить' : 'Подключить';
      btn.onclick = () => buyPremiumPlan(plan.months, plan.price, plan.label);
      card.appendChild(top);
      card.appendChild(priceRow);
      card.appendChild(meta);
      card.appendChild(btn);
      grid.appendChild(card);
    });
  }
  if (el('premium-msg')) el('premium-msg').textContent = '';
  openModal('premium-modal');
}

async function buyPremiumPlan(months, price, label) {
  const bal = Number(state.profile?.coins || 0);
  if (bal < price) {
    if (el('premium-msg')) el('premium-msg').textContent = `Недостаточно TREB Coin. Нужно ${formatCoin(price)}, у вас ${formatCoin(bal)}.`;
    return;
  }
  const { data, error } = await sb.rpc('buy_premium', { plan_months: months });
  if (error) {
    if (el('premium-msg')) el('premium-msg').textContent = error.message;
    showToast('Trebs Premium', error.message);
    return;
  }
  await loadMyProfile();
  openPremiumModal();
  showToast('Trebs Premium', `Активировано: ${label}`);
  if (data?.premium_until && el('premium-msg')) {
    el('premium-msg').textContent = `Успешно! Активно до ${formatPremiumUntil(data.premium_until)}`;
  }
}

function loadCustomThemeInputs() {
  const base = {
    ...DEFAULT_CUSTOM_THEME,
    ...(state.profile?.custom_theme || JSON.parse(localStorage.getItem('trebs_custom_theme') || 'null') || {})
  };
  const map = {
    'ct-bg': base.bg,
    'ct-surface': base.surface,
    'ct-surface2': base.surface2,
    'ct-border': base.border,
    'ct-text': base.text,
    'ct-accent': base.accent,
    'ct-bubble-out': base.bubbleOut,
    'ct-bubble-in': base.bubbleIn
  };
  Object.entries(map).forEach(([id, val]) => {
    const node = el(id);
    if (node) node.value = val;
  });
}

function readCustomThemeInputs() {
  return {
    bg: el('ct-bg')?.value || DEFAULT_CUSTOM_THEME.bg,
    surface: el('ct-surface')?.value || DEFAULT_CUSTOM_THEME.surface,
    surface2: el('ct-surface2')?.value || DEFAULT_CUSTOM_THEME.surface2,
    border: el('ct-border')?.value || DEFAULT_CUSTOM_THEME.border,
    text: el('ct-text')?.value || DEFAULT_CUSTOM_THEME.text,
    muted: DEFAULT_CUSTOM_THEME.muted,
    accent: el('ct-accent')?.value || DEFAULT_CUSTOM_THEME.accent,
    bubbleOut: el('ct-bubble-out')?.value || DEFAULT_CUSTOM_THEME.bubbleOut,
    bubbleIn: el('ct-bubble-in')?.value || DEFAULT_CUSTOM_THEME.bubbleIn
  };
}

function previewProfileBgGradient() {
  const c1 = el('set-profile-bg-1')?.value || '#151821';
  const c2 = el('set-profile-bg-2')?.value || '#0d0f14';
  applyProfileBg(el('mp-body'), c1 === c2 ? c1 : `${c1},${c2}`);
}
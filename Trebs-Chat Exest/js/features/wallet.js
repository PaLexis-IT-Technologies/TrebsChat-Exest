function updateBalanceUI() {
  const treb = formatCoin(state.profile?.coins);
  const mile = formatCoin(state.profile?.mile_coins);
  const trebEl = el('treb-balance');
  const mileEl = el('mile-balance');
  if (trebEl) trebEl.textContent = treb;
  if (mileEl) mileEl.textContent = mile;
  const wTreb = el('wallet-treb');
  const wMile = el('wallet-mile');
  if (wTreb) wTreb.textContent = treb;
  if (wMile) wMile.textContent = mile;
  const wAddr = el('wallet-address');
  if (wAddr) wAddr.value = state.profile?.wallet_address || '';
  const premBal = el('premium-balance');
  if (premBal) premBal.textContent = `${treb} TREB Coin`;
}

async function refreshBalances() {
  if (!state.user) return;
  const { data } = await sb
    .from('profiles')
    .select('coins, mile_coins, wallet_address, premium_until, premium_badge_emoji')
    .eq('id', state.user.id)
    .single();
  if (data) {
    state.profile = { ...(state.profile || {}), ...data };
    state.profilesMap.set(state.user.id, state.profile);
    updateBalanceUI();
  }
}

function updateExchangePreview() {
  const input = el('exchange-amount');
  const preview = el('exchange-preview');
  const rateLabel = el('exchange-rate-label');
  if (rateLabel) {
    rateLabel.textContent = `1 TREB Coin = ${TREB_TO_MILE_RATE} MILE Coin  •  1 MILE Coin = ${MILE_TO_TREB_RATE} TREB Coin`;
  }
  if (!input || !preview) return;
  const mileAmount = Number(input.value || 0);
  if (!mileAmount || mileAmount <= 0) {
    preview.textContent = 'Получите: 0.00 TREB Coin';
    return;
  }
  const trebOut = mileAmount * MILE_TO_TREB_RATE;
  preview.textContent = `Получите: ${formatCoin(trebOut)} TREB Coin`;
}

function openWalletModal() {
  updateBalanceUI();
  const msg = el('transfer-msg');
  if (msg) msg.textContent = '';
  openModal('wallet-modal');
}

function openExchangeModal() {
  const msg = el('exchange-msg');
  if (msg) msg.textContent = '';
  updateExchangePreview();
  openModal('exchange-modal');
}

function renderPremiumModal() {
  updateBalanceUI();
  const statusEl = el('premium-status-text');
  if (statusEl) {
    if (isUserPremium(state.profile)) {
      statusEl.textContent = `Premium активен до ${formatPremiumUntil(state.profile.premium_until)}`;
    } else {
      statusEl.textContent = 'Trebs Premium не подключён';
    }
  }
  const grid = el('premium-plans-grid');
  if (!grid) return;
  grid.innerHTML = '';
  PREMIUM_PLANS.forEach((plan) => {
    const card = document.createElement('div');
    card.className = 'plan-card' + (plan.months === 12 ? ' best' : '');
    const head = document.createElement('div');
    head.className = 'plan-card-head';
    const title = document.createElement('strong');
    title.textContent = plan.label;
    head.appendChild(title);
    if (plan.badge) {
      const b = document.createElement('span');
      b.className = 'plan-badge';
      b.textContent = plan.badge;
      head.appendChild(b);
    }
    const price = document.createElement('div');
    price.style.fontFamily = 'var(--font-display)';
    price.style.fontSize = '18px';
    price.style.fontWeight = '700';
    price.textContent = `${plan.price} TREB Coin`;
    const meta = document.createElement('small');
    meta.style.color = 'var(--muted)';
    const perMonth = (plan.price / plan.months).toFixed(2);
    meta.textContent = `${perMonth}/мес • ${plan.days} дн.`;
    const btn = document.createElement('button');
    btn.className = 'primary-btn full';
    btn.type = 'button';
    btn.textContent = isUserPremium(state.profile) ? 'Продлить' : 'Оформить';
    btn.onclick = () => purchasePremiumPlan(plan);
    card.appendChild(head);
    card.appendChild(price);
    card.appendChild(meta);
    card.appendChild(btn);
    grid.appendChild(card);
  });
}

async function purchasePremiumPlan(plan) {
  if (!state.user || !plan) return;
  const current = Number(state.profile?.coins || 0);
  if (current < plan.price) {
    showToast('Trebs Premium', 'Недостаточно TREB Coin');
    return;
  }
  const baseMs = isUserPremium(state.profile)
    ? new Date(state.profile.premium_until).getTime()
    : Date.now();
  const nextUntil = new Date(baseMs + plan.days * 86400000).toISOString();
  const nextCoins = Number((current - plan.price).toFixed(2));
  const { error } = await sb
    .from('profiles')
    .update({ coins: nextCoins, premium_until: nextUntil })
    .eq('id', state.user.id);
  if (error) {
    showToast('Ошибка', error.message);
    return;
  }
  state.profile.coins = nextCoins;
  state.profile.premium_until = nextUntil;
  state.profilesMap.set(state.user.id, state.profile);
  renderPremiumModal();
  if (typeof renderSelfProfileCard === 'function') renderSelfProfileCard();
  showToast('Trebs Premium', `Подписка продлена на ${plan.label}`);
}

function bindWalletEvents() {
  const wBtn = el('wallet-btn');
  if (wBtn) wBtn.onclick = openWalletModal;

  const exBtn = el('exchange-btn');
  if (exBtn) exBtn.onclick = openExchangeModal;

  const premBtn = el('open-premium-btn');
  if (premBtn) {
    premBtn.onclick = () => {
      renderPremiumModal();
      openModal('premium-modal');
    };
  }

  const exInput = el('exchange-amount');
  if (exInput) exInput.addEventListener('input', updateExchangePreview);

  const tSend = el('transfer-send-btn');
  if (tSend) {
    tSend.onclick = async () => {
      const to = (el('transfer-to')?.value || '').trim().replace(/^@/, '');
      const amount = Number(el('transfer-amount')?.value || 0);
      const msg = el('transfer-msg');
      if (!to || amount <= 0) {
        if (msg) msg.textContent = 'Укажите @User и сумму TREB Coin';
        return;
      }
      const { error } = await sb.rpc('transfer_coins', { recipient_username: to, amount });
      if (error) {
        if (msg) msg.textContent = error.message;
        return;
      }
      if (msg) msg.textContent = `Переведено ${formatCoin(amount)} TREB Coin пользователю @${to}`;
      if (el('transfer-amount')) el('transfer-amount').value = '';
      await refreshBalances();
    };
  }

  const exConfirm = el('exchange-confirm-btn');
  if (exConfirm) {
    exConfirm.onclick = async () => {
      const mileAmount = Number(el('exchange-amount')?.value || 0);
      const msg = el('exchange-msg');
      if (!mileAmount || mileAmount <= 0) {
        if (msg) msg.textContent = 'Укажите количество MILE Coin';
        return;
      }
      const { error } = await sb.rpc('exchange_mile_to_treb', { mile_amount: mileAmount });
      if (error) {
        if (msg) msg.textContent = error.message;
        return;
      }
      if (msg) msg.textContent = `Обмен выполнен: ${formatCoin(mileAmount)} MILE Coin → ${formatCoin(mileAmount * MILE_TO_TREB_RATE)} TREB Coin`;
      await refreshBalances();
    };
  }
}
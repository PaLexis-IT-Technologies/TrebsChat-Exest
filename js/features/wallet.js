function openWalletModal() {
  if (el('wallet-treb')) el('wallet-treb').textContent = formatCoin(state.profile?.coins);
  if (el('wallet-mile')) el('wallet-mile').textContent = formatCoin(state.profile?.mile_coins);
  if (el('wallet-address')) el('wallet-address').textContent = state.profile?.wallet_address || state.user?.id || '';
  if (el('wallet-msg')) el('wallet-msg').textContent = '';
  openModal('wallet-modal');
}

async function sendTransfer() {
  const to = (el('transfer-to')?.value || '').trim().replace(/^@/, '');
  const amount = Number(el('transfer-amount')?.value || 0);
  const msgEl = el('wallet-msg');
  if (!to || !amount || amount <= 0) {
    if (msgEl) msgEl.textContent = 'Укажите получателя и сумму';
    return;
  }
  const { error } = await sb.rpc('transfer_coins', { recipient_username: to, amount });
  if (error) {
    if (msgEl) msgEl.textContent = error.message;
    return;
  }
  if (msgEl) msgEl.textContent = 'Перевод выполнен';
  await loadMyProfile();
  if (el('wallet-treb')) el('wallet-treb').textContent = formatCoin(state.profile?.coins);
  if (el('transfer-amount')) el('transfer-amount').value = '';

  await loadAllProfiles();
  const recipient = Array.from(state.profilesMap.values()).find(
    (p) => (p.username || '').toLowerCase() === to.toLowerCase()
  );
  if (recipient && recipient.id !== state.user.id && typeof ensureDirectRoomId === 'function') {
    const dmRoomId = await ensureDirectRoomId(recipient.id);
    if (dmRoomId) {
      const fromTag = '@' + (state.profile?.username || 'User').replace(/^@/, '');
      const toTag = '@' + (recipient.username || to).replace(/^@/, '');
      await sb.from('messages').insert({
        room_id: dmRoomId,
        user_id: state.user.id,
        username: state.profile?.username || 'User',
        content: `Перевод: ${fromTag} → ${toTag} • ${formatCoin(amount)} TREB Coin`,
        msg_type: 'system',
        is_silent: false
      });
      if (state.activeRoomId === dmRoomId && typeof loadMessages === 'function') {
        await loadMessages(dmRoomId);
      }
    }
  }
}

function openExchangeModal() {
  if (el('exchange-msg')) el('exchange-msg').textContent = '';
  openModal('exchange-modal');
}

async function confirmExchange() {
  const mileAmount = Number(el('exchange-amount')?.value || 0);
  const msgEl = el('exchange-msg');
  if (!mileAmount || mileAmount <= 0) {
    if (msgEl) msgEl.textContent = 'Укажите количество MILE Coin';
    return;
  }
  const { data, error } = await sb.rpc('exchange_mile_to_treb', { mile_amount: mileAmount });
  if (error) {
    if (msgEl) msgEl.textContent = error.message;
    return;
  }
  const received = data?.treb_received != null
    ? Number(data.treb_received)
    : Math.round((mileAmount / MILE_TO_TREB_RATE) * 100) / 100;
  if (msgEl) msgEl.textContent = `Обмен выполнен: +${formatCoin(received)} TREB Coin`;
  if (el('exchange-amount')) el('exchange-amount').value = '';
  await loadMyProfile();
  if (el('cases-treb-val')) el('cases-treb-val').textContent = formatCoin(state.profile?.coins);
  if (el('cases-mile-val')) el('cases-mile-val').textContent = formatCoin(state.profile?.mile_coins);
}

function bindWalletEvents() {
  if (el('wallet-btn')) el('wallet-btn').onclick = openWalletModal;
  if (el('transfer-send-btn')) el('transfer-send-btn').onclick = sendTransfer;
  if (el('exchange-btn')) el('exchange-btn').onclick = openExchangeModal;
  if (el('exchange-confirm-btn')) el('exchange-confirm-btn').onclick = confirmExchange;
}
async function loadAdminStats() {
  const { data, error } = await sb.rpc('admin_get_stats');
  if (error || !data) return;
  const setTxt = (id, val) => {
    const node = el(id);
    if (node) node.textContent = String(val ?? 0);
  };
  setTxt('adm-stat-users', data.users_count);
  setTxt('adm-stat-rooms', data.rooms_count);
  setTxt('adm-stat-messages', data.messages_count);
  setTxt('adm-stat-premium', data.premium_count);
}

function renderAdminUsers() {
  const box = el('admin-users-list');
  if (!box) return;
  const q = (el('admin-search')?.value || '').trim().toLowerCase().replace(/^@/, '');
  const list = Array.from(state.profilesMap.values()).filter((p) => {
    if (!q) return true;
    return (p.username || '').toLowerCase().includes(q) || (p.display_name || '').toLowerCase().includes(q);
  });
  box.innerHTML = '';
  if (list.length === 0) {
    const empty = document.createElement('div');
    empty.style.color = 'var(--muted)';
    empty.style.fontSize = '13px';
    empty.textContent = 'Пользователи не найдены';
    box.appendChild(empty);
    return;
  }

  list.forEach((p) => {
    const row = document.createElement('div');
    row.className = 'admin-row';
    const uname = '@' + (p.username || 'user').replace(/^@/, '');
    const meta = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = p.display_name || uname;
    const sub = document.createElement('div');
    sub.style.fontSize = '11.5px';
    sub.style.color = 'var(--muted)';
    sub.style.fontFamily = 'var(--font-mono)';
    const flags = [];
    if (p.is_banned) flags.push('БАН');
    if (isUserFrozen(p)) flags.push('ФРИЗ');
    if (isUserPremium(p)) flags.push('PREMIUM');
    sub.textContent = `${uname} • ${formatCoin(p.coins)} TREB • ${formatCoin(p.mile_coins)} MILE${flags.length ? ' • ' + flags.join(' ') : ''}`;
    meta.appendChild(title);
    meta.appendChild(sub);

    const actions = document.createElement('div');
    actions.className = 'admin-row-actions';

    const grantTreb = document.createElement('button');
    grantTreb.type = 'button';
    grantTreb.className = 'ghost-btn compact';
    grantTreb.textContent = '+/- TREB';
    grantTreb.onclick = async () => {
      const raw = prompt(`Сумма TREB Coin для ${uname} (можно с минусом):`, '100');
      if (raw === null) return;
      const amount = Number(raw.replace(',', '.'));
      if (!Number.isFinite(amount) || amount === 0) return;
      const { error } = await sb.rpc('admin_grant_coins', {
        target_user_id: p.id,
        coin_type: 'treb',
        amount
      });
      if (error) { showToast('Ошибка', error.message); return; }
      showToast('Баланс обновлён', `${uname}: ${amount > 0 ? '+' : ''}${formatCoin(amount)} TREB Coin`);
      if (typeof loadAllProfiles === 'function') await loadAllProfiles();
      await refreshBalances();
      await loadAdminStats();
      renderAdminUsers();
    };

    const grantMile = document.createElement('button');
    grantMile.type = 'button';
    grantMile.className = 'ghost-btn compact';
    grantMile.textContent = '+/- MILE';
    grantMile.onclick = async () => {
      const raw = prompt(`Сумма MILE Coin для ${uname} (можно с минусом):`, '100');
      if (raw === null) return;
      const amount = Number(raw.replace(',', '.'));
      if (!Number.isFinite(amount) || amount === 0) return;
      const { error } = await sb.rpc('admin_grant_coins', {
        target_user_id: p.id,
        coin_type: 'mile',
        amount
      });
      if (error) { showToast('Ошибка', error.message); return; }
      showToast('Баланс обновлён', `${uname}: ${amount > 0 ? '+' : ''}${formatCoin(amount)} MILE Coin`);
      if (typeof loadAllProfiles === 'function') await loadAllProfiles();
      await refreshBalances();
      await loadAdminStats();
      renderAdminUsers();
    };

    const premBtn = document.createElement('button');
    premBtn.type = 'button';
    premBtn.className = 'ghost-btn compact';
    premBtn.textContent = isUserPremium(p) ? 'Premium ±' : '+Premium';
    premBtn.onclick = async () => {
      const raw = prompt(`На сколько дней изменить Trebs Premium для ${uname}? (0 — снять)`, '30');
      if (raw === null) return;
      const days = parseInt(raw, 10);
      if (!Number.isFinite(days)) return;
      const { error } = await sb.rpc('admin_grant_premium', {
        target_user_id: p.id,
        add_days: days
      });
      if (error) { showToast('Ошибка', error.message); return; }
      showToast('Trebs Premium', days > 0 ? `Выдано +${days} дн. для ${uname}` : `Снято у ${uname}`);
      if (typeof loadAllProfiles === 'function') await loadAllProfiles();
      await refreshBalances();
      await loadAdminStats();
      renderAdminUsers();
    };

    actions.appendChild(grantTreb);
    actions.appendChild(grantMile);
    actions.appendChild(premBtn);

    if (!isOwnerAdminProfile(p)) {
      const freezeBtn = document.createElement('button');
      freezeBtn.type = 'button';
      freezeBtn.className = 'ghost-btn compact';
      freezeBtn.textContent = isUserFrozen(p) ? 'Разморозить' : 'Фриз';
      freezeBtn.onclick = async () => {
        if (isUserFrozen(p)) {
          const { error } = await sb.rpc('admin_set_ban', {
            target_user_id: p.id,
            banned: false,
            reason: '',
            freeze_days: 0
          });
          if (error) { showToast('Ошибка', error.message); return; }
          showToast('Аккаунт', `${uname} разморожен`);
        } else {
          const raw = prompt(`На сколько дней заморозить ${uname}?`, '7');
          if (raw === null) return;
          const days = parseInt(raw, 10);
          if (!Number.isFinite(days) || days <= 0) return;
          const reason = prompt('Причина заморозки:', 'Временное ограничение') || '';
          const { error } = await sb.rpc('admin_set_ban', {
            target_user_id: p.id,
            banned: false,
            reason,
            freeze_days: days
          });
          if (error) { showToast('Ошибка', error.message); return; }
          showToast('Аккаунт', `${uname} заморожен на ${days} дн.`);
        }
        if (typeof loadAllProfiles === 'function') await loadAllProfiles();
        await loadAdminStats();
        renderAdminUsers();
      };

      const banBtn = document.createElement('button');
      banBtn.type = 'button';
      banBtn.className = p.is_banned ? 'ghost-btn compact' : 'danger-btn compact';
      banBtn.textContent = p.is_banned ? 'Разбан' : 'Бан';
      banBtn.onclick = async () => {
        if (p.is_banned) {
          const { error } = await sb.rpc('admin_set_ban', {
            target_user_id: p.id,
            banned: false,
            reason: '',
            freeze_days: 0
          });
          if (error) { showToast('Ошибка', error.message); return; }
          showToast('Аккаунт', `${uname} разблокирован`);
        } else {
          const reason = prompt(`Причина блокировки ${uname}:`, 'Нарушение правил');
          if (reason === null) return;
          const { error } = await sb.rpc('admin_set_ban', {
            target_user_id: p.id,
            banned: true,
            reason,
            freeze_days: 0
          });
          if (error) { showToast('Ошибка', error.message); return; }
          showToast('Аккаунт', `${uname} заблокирован`);
        }
        if (typeof loadAllProfiles === 'function') await loadAllProfiles();
        await loadAdminStats();
        renderAdminUsers();
      };

      actions.appendChild(freezeBtn);
      actions.appendChild(banBtn);
    }

    row.appendChild(meta);
    row.appendChild(actions);
    box.appendChild(row);
  });
}

function renderAdminRooms() {
  const box = el('admin-rooms-list');
  if (!box) return;
  box.innerHTML = '';
  (state.allRooms || []).forEach((r) => {
    const row = document.createElement('div');
    row.className = 'admin-row';
    const meta = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = r.name || (r.is_channel ? 'Канал' : (r.is_group ? 'Группа' : 'Личный чат'));
    const sub = document.createElement('div');
    sub.style.fontSize = '11.5px';
    sub.style.color = 'var(--muted)';
    sub.textContent = r.is_channel ? 'Канал' : (r.is_group ? 'Группа' : 'Диалог');
    meta.appendChild(title);
    meta.appendChild(sub);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'danger-btn compact';
    delBtn.textContent = 'Удалить';
    delBtn.onclick = async () => {
      if (!confirm(`Удалить «${title.textContent}»?`)) return;
      const { error } = await sb.rpc('admin_delete_room', { target_room_id: r.id });
      if (error) { showToast('Ошибка', error.message); return; }
      showToast('Удалено', 'Чат удалён');
      if (typeof loadRooms === 'function') await loadRooms();
      await loadAdminStats();
      renderAdminRooms();
    };

    row.appendChild(meta);
    row.appendChild(delBtn);
    box.appendChild(row);
  });
}

function openAdminPanel() {
  if (!isOwnerAdmin()) return;
  openModal('admin-modal');
  loadAdminStats();
  renderAdminUsers();
  renderAdminRooms();
}

function bindAdminEvents() {
  const btn = el('open-admin-btn');
  if (btn) btn.onclick = openAdminPanel;
  const search = el('admin-search');
  if (search) search.addEventListener('input', renderAdminUsers);
}
async function loadAdminStats() {
  if (!isOwnerAdmin()) return;
  const { data, error } = await sb.rpc('admin_get_stats');
  if (error || !data) {
    showToast('Админ-панель', error?.message || 'Не удалось загрузить статистику');
    return;
  }
  if (el('adm-st-users')) el('adm-st-users').textContent = data.users ?? 0;
  if (el('adm-st-channels')) el('adm-st-channels').textContent = data.channels ?? 0;
  if (el('adm-st-groups')) el('adm-st-groups').textContent = data.groups ?? 0;
  if (el('adm-st-msgs')) el('adm-st-msgs').textContent = data.messages ?? 0;
  if (el('adm-st-prem')) el('adm-st-prem').textContent = data.premium ?? 0;
  if (el('adm-st-ban')) el('adm-st-ban').textContent = data.banned ?? 0;
  if (el('adm-total-treb')) el('adm-total-treb').textContent = formatCoin(data.total_treb);
  if (el('adm-total-mile')) el('adm-total-mile').textContent = formatCoin(data.total_mile);
}

function renderAdminUsers() {
  const container = el('adm-users-list');
  if (!container) return;
  const q = (el('adm-user-search')?.value || '').trim().toLowerCase().replace(/^@/, '');
  const list = Array.from(state.profilesMap.values())
    .filter((p) => {
      if (!q) return true;
      return (p.username || '').toLowerCase().includes(q) || (p.display_name || '').toLowerCase().includes(q);
    })
    .sort((a, b) => (a.username || '').localeCompare(b.username || ''));

  container.innerHTML = '';
  if (!list.length) {
    const empty = document.createElement('div');
    empty.className = 'muted small-text';
    empty.textContent = 'Пользователи не найдены';
    container.appendChild(empty);
    return;
  }

  list.forEach((p) => {
    const card = document.createElement('div');
    card.className = 'admin-item';

    const top = document.createElement('div');
    top.className = 'admin-item-top';
    const av = document.createElement('div');
    av.className = 'avatar tiny';
    renderAvatar(av, p, p.display_name || p.username);

    const meta = document.createElement('div');
    meta.className = 'admin-item-meta';
    const nameRow = document.createElement('div');
    nameRow.className = 'member-row-name';
    nameRow.textContent = p.display_name || p.username || 'Пользователь';
    appendPremiumBadge(nameRow, p);
    const subRow = document.createElement('div');
    subRow.className = 'muted small-text';
    const uname = '@' + (p.username || 'User').replace(/^@/, '');
    subRow.textContent = `${uname} • ${formatCoin(p.coins)} TREB • ${formatCoin(p.mile_coins)} MILE`;
    meta.appendChild(nameRow);
    meta.appendChild(subRow);
    top.appendChild(av);
    top.appendChild(meta);

    if (p.is_banned) {
      const b = document.createElement('span');
      b.className = 'admin-status-pill banned';
      b.textContent = 'БАН';
      top.appendChild(b);
    } else if (isUserFrozen(p)) {
      const f = document.createElement('span');
      f.className = 'admin-status-pill frozen';
      f.textContent = `Фриз до ${formatDateTimeRu(p.frozen_until)}`;
      top.appendChild(f);
    }

    card.appendChild(top);

    const actions = document.createElement('div');
    actions.className = 'admin-item-actions';

    const grantTreb = document.createElement('button');
    grantTreb.type = 'button';
    grantTreb.className = 'secondary-btn small';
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
      await loadAllProfiles();
      await loadMyProfile();
      await loadAdminStats();
      renderAdminUsers();
    };

    const grantMile = document.createElement('button');
    grantMile.type = 'button';
    grantMile.className = 'secondary-btn small';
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
      await loadAllProfiles();
      await loadMyProfile();
      await loadAdminStats();
      renderAdminUsers();
    };

    const premBtn = document.createElement('button');
    premBtn.type = 'button';
    premBtn.className = 'secondary-btn small';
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
      await loadAllProfiles();
      await loadMyProfile();
      await loadAdminStats();
      renderAdminUsers();
    };

    actions.appendChild(grantTreb);
    actions.appendChild(grantMile);
    actions.appendChild(premBtn);

    if (!isOwnerAdminProfile(p)) {
      const freezeBtn = document.createElement('button');
      freezeBtn.type = 'button';
      freezeBtn.className = 'secondary-btn small';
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
        await loadAllProfiles();
        await loadAdminStats();
        renderAdminUsers();
      };

      const banBtn = document.createElement('button');
      banBtn.type = 'button';
      banBtn.className = p.is_banned ? 'secondary-btn small' : 'danger-btn soft small';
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
        await loadAllProfiles();
        await loadAdminStats();
        renderAdminUsers();
      };

      actions.appendChild(freezeBtn);
      actions.appendChild(banBtn);
    }

    card.appendChild(actions);
    container.appendChild(card);
  });
}

function renderAdminRooms() {
  const container = el('adm-rooms-list');
  if (!container) return;
  const q = (el('adm-room-search')?.value || '').trim().toLowerCase();
  const pool = state.allRooms.length ? state.allRooms : state.rooms;
  const list = pool
    .filter((r) => r.is_channel || r.is_group)
    .filter((r) => {
      if (!q) return true;
      return (r.name || '').toLowerCase().includes(q) || (r.channel_username || '').toLowerCase().includes(q);
    });

  container.innerHTML = '';
  if (!list.length) {
    const empty = document.createElement('div');
    empty.className = 'muted small-text';
    empty.textContent = 'Каналы и группы не найдены';
    container.appendChild(empty);
    return;
  }

  list.forEach((r) => {
    const sys = isSystemChannel(r);
    const card = document.createElement('div');
    card.className = 'admin-item';

    const top = document.createElement('div');
    top.className = 'admin-item-top';
    const av = document.createElement('div');
    av.className = 'avatar tiny';
    renderAvatar(av, sys ? { ...r, avatar_color: r.avatar_color || '#7c3aed', avatar_emoji: r.avatar_emoji || 'T' } : r, r.name);

    const meta = document.createElement('div');
    meta.className = 'admin-item-meta';
    const title = document.createElement('div');
    title.className = 'member-row-name';
    title.textContent = sys ? 'Trebs Chat' : (r.name || 'Без названия');
    const sub = document.createElement('div');
    sub.className = 'muted small-text';
    const kind = sys ? 'Системный канал' : (r.is_channel ? (r.is_public ? 'Публичный канал' : 'Приватный канал') : 'Группа');
    const link = r.channel_username ? ` • @${r.channel_username.replace(/^@/, '')}` : '';
    sub.textContent = `${kind}${link} • ${(r.members || []).length} участн.`;
    meta.appendChild(title);
    meta.appendChild(sub);
    top.appendChild(av);
    top.appendChild(meta);
    card.appendChild(top);

    const actions = document.createElement('div');
    actions.className = 'admin-item-actions';

    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.className = 'secondary-btn small';
    openBtn.textContent = 'Открыть';
    openBtn.onclick = async () => {
      closeModal('admin-modal');
      await selectRoom(r.id);
    };
    actions.appendChild(openBtn);

    const setBtn = document.createElement('button');
    setBtn.type = 'button';
    setBtn.className = 'secondary-btn small';
    setBtn.textContent = 'Настроить';
    setBtn.onclick = () => {
      closeModal('admin-modal');
      if (r.is_channel) openChannelSettings(r.id);
      else openGroupSettings(r.id);
    };
    actions.appendChild(setBtn);

    if (!sys) {
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'danger-btn soft small';
      delBtn.textContent = 'Удалить';
      delBtn.onclick = async () => {
        if (!confirm(`Удалить "${r.name || 'комнату'}"?`)) return;
        const { error } = await sb.rpc('admin_delete_room', { target_room_id: r.id });
        if (error) { showToast('Ошибка', error.message); return; }
        if (state.activeRoomId === r.id) {
          state.activeRoomId = null;
          el('active-chat').classList.add('hidden');
          el('empty-state').classList.remove('hidden');
        }
        await loadRooms();
        await loadAdminStats();
        renderAdminRooms();
        showToast('Админ-панель', 'Комната удалена');
      };
      actions.appendChild(delBtn);
    }

    card.appendChild(actions);
    container.appendChild(card);
  });
}

async function openAdminModal() {
  if (!isOwnerAdmin()) {
    showToast('Доступ запрещён', 'Админ-панель доступна только владельцу');
    return;
  }
  await loadAllProfiles();
  await loadRooms();
  await loadAdminStats();
  renderAdminUsers();
  renderAdminRooms();
  openModal('admin-modal');
}
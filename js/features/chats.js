const CHAT_DEFAULT_REACTS = ['🔥', '❤️', '👍', '😂', '😮', '😢', '🎉', '🙏'];

function getMsgPreview(m) {
  if (!m) return 'Нет сообщений';
  if (m.deleted_at) return 'Сообщение удалено';
  const type = String(m.msg_type || 'text').toLowerCase();
  if (type === 'gift') {
    const parsed = parseGiftPayload(m.content);
    return `Подарок: ${parsed.item_name || 'Сюрприз'}`;
  }
  if (type === 'transfer') {
    const parsed = parseTransferPayload(m.content);
    return `Перевод: ${formatCoin(parsed.amount || 0)} ${parsed.currency || 'TREB Coin'}`;
  }
  if (type === 'image') return 'Фото';
  if (type === 'video') return 'Видео';
  if (type === 'audio' || type === 'voice') return 'Аудиосообщение';
  if (type === 'file') return m.file_name || 'Файл';
  return String(m.content || '').trim() || 'Сообщение';
}

function parseGiftPayload(raw) {
  if (raw && typeof raw === 'object') return raw;
  try {
    const obj = JSON.parse(String(raw || '{}'));
    if (obj && typeof obj === 'object') return obj;
  } catch (e) {}
  return { item_key: '', item_name: String(raw || 'Подарок'), rarity: 'rare', note: '' };
}

function parseTransferPayload(raw) {
  if (raw && typeof raw === 'object') return raw;
  try {
    const obj = JSON.parse(String(raw || '{}'));
    if (obj && typeof obj === 'object') return obj;
  } catch (e) {}
  return { amount: 0, currency: 'TREB Coin', note: '' };
}

function safeGiftSvg(itemKey) {
  if (typeof getItemEmblem === 'function') return getItemEmblem(itemKey, 'gift');
  return '<svg viewBox="0 0 64 64" fill="none" aria-hidden="true"><rect x="12" y="24" width="40" height="28" rx="8" fill="#fb7185" fill-opacity="0.24" stroke="#fb7185" stroke-width="2.6"/><rect x="9" y="17" width="46" height="9" rx="4.5" fill="#fbbf24" fill-opacity="0.45" stroke="#fde68a" stroke-width="2.4"/><path d="M32 17V52" stroke="#fde68a" stroke-width="3"/></svg>';
}

function safeRarityLabel(rarity) {
  if (typeof getRarityLabel === 'function') return getRarityLabel(rarity);
  const map = { common: 'Обычный', rare: 'Редкий', epic: 'Эпический', legendary: 'Легендарный' };
  return map[String(rarity || 'common').toLowerCase()] || 'Обычный';
}

function safeRarityClass(rarity) {
  if (typeof getRarityClass === 'function') return getRarityClass(rarity);
  const r = String(rarity || 'common').toLowerCase();
  return ['rare', 'epic', 'legendary'].includes(r) ? `rarity-${r}` : 'rarity-common';
}

let roomMsgChannel = null;
let longPressTimer = null;
let activeCtxMenu = null;

function closeMsgContextMenu() {
  if (activeCtxMenu) {
    activeCtxMenu.remove();
    activeCtxMenu = null;
  }
}

document.addEventListener('click', e => {
  if (activeCtxMenu && !activeCtxMenu.contains(e.target)) closeMsgContextMenu();
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeMsgContextMenu();
});

async function loadRooms() {
  if (!state.user) return;
  try {
    const { data: memRows, error: memErr } = await sb
      .from('room_members')
      .select('room_id, role, rooms(*)')
      .eq('user_id', state.user.id);
    if (memErr) throw memErr;

    const roomIds = (memRows || []).map(r => r.room_id).filter(Boolean);
    let membersByRoom = {};
    let profilesById = {};

    if (roomIds.length) {
      const { data: allMem } = await sb
        .from('room_members')
        .select('room_id, user_id, role')
        .in('room_id', roomIds);
      const userIds = Array.from(new Set((allMem || []).map(m => m.user_id).filter(Boolean)));
      (allMem || []).forEach(m => {
        if (!membersByRoom[m.room_id]) membersByRoom[m.room_id] = [];
        membersByRoom[m.room_id].push(m);
      });
      if (userIds.length) {
        const { data: profs } = await sb
          .from('profiles')
          .select('id, username, display_name, avatar_url, bio, banner_color_1, banner_color_2, is_premium, premium_until, badge_emoji, last_seen, is_banned, frozen_until, active_skin, active_frame, active_style')
          .in('id', userIds);
        (profs || []).forEach(p => {
          profilesById[p.id] = p;
        });
      }
    }

    state.profiles = { ...(state.profiles || {}), ...profilesById };
    state.rooms = (memRows || [])
      .map(row => {
        const room = row.rooms;
        if (!room) return null;
        return {
          ...room,
          my_role: row.role,
          members: membersByRoom[room.id] || []
        };
      })
      .filter(Boolean);

    if (roomIds.length) {
      const { data: lastMsgs } = await sb
        .from('messages')
        .select('room_id, content, msg_type, created_at, deleted_at, file_name')
        .in('room_id', roomIds)
        .order('created_at', { ascending: false })
        .limit(Math.max(60, roomIds.length * 4));
      const latestMap = {};
      (lastMsgs || []).forEach(m => {
        if (!latestMap[m.room_id]) latestMap[m.room_id] = m;
      });
      state.rooms.forEach(r => {
        r.last_message = latestMap[r.id] || null;
      });
    }

    state.rooms.sort((a, b) => {
      const ta = new Date(a.last_message?.created_at || a.created_at || 0).getTime();
      const tb = new Date(b.last_message?.created_at || b.created_at || 0).getTime();
      return tb - ta;
    });

    renderRoomList();
  } catch (e) {
    console.warn(e);
  }
}

function renderRoomList() {
  const listEl = el('room-list');
  if (!listEl) return;

  const filter = state.roomFilter || 'all';
  const search = String(el('deck-search')?.value || '').trim().toLowerCase();

  const filtered = (state.rooms || []).filter(room => {
    if (filter === 'dm' && room.type !== 'dm') return false;
    if (filter === 'group' && room.type !== 'group') return false;
    if (filter === 'channel' && room.type !== 'channel') return false;
    if (search) {
      const disp = getRoomDisplay(room);
      const hay = `${disp.title || ''} ${disp.subtitle || ''} ${getMsgPreview(room.last_message)}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  listEl.innerHTML = '';

  if (!filtered.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = search ? 'Ничего не найдено' : 'Чатов пока нет';
    listEl.appendChild(empty);
    return;
  }

  filtered.forEach(room => {
    const disp = getRoomDisplay(room);
    const item = document.createElement('button');
    item.type = 'button';
    item.className = `room-item ${state.currentRoomId === room.id ? 'active' : ''}`;

    const avWrap = document.createElement('div');
    avWrap.className = 'room-item-avatar';
    avWrap.innerHTML = renderAvatar(disp.avatarUrl, disp.title, 'md', disp.online);

    const body = document.createElement('div');
    body.className = 'room-item-body';

    const top = document.createElement('div');
    top.className = 'room-item-top';

    const name = document.createElement('span');
    name.className = 'room-item-name';
    name.textContent = disp.title || 'Чат';
    if (disp.premiumProfile && typeof appendPremiumBadge === 'function') {
      appendPremiumBadge(name, disp.premiumProfile);
    }

    const time = document.createElement('span');
    time.className = 'room-item-time';
    time.textContent = room.last_message?.created_at ? formatTime(room.last_message.created_at) : '';

    top.append(name, time);

    const prev = document.createElement('div');
    prev.className = 'room-item-preview';
    prev.textContent = getMsgPreview(room.last_message);

    body.append(top, prev);
    item.append(avWrap, body);
    item.addEventListener('click', () => openRoom(room.id));
    listEl.appendChild(item);
  });
}

async function openRoom(roomId) {
  if (!roomId) return;
  state.currentRoomId = roomId;
  state.replyTo = null;
  state.editingMsg = null;
  updateComposerContextBar();

  const room = (state.rooms || []).find(r => r.id === roomId);
  if (typeof applyChatRoomAtmosphere === 'function') applyChatRoomAtmosphere(room);

  const emptyStage = el('chat-empty');
  const activeStage = el('chat-active');
  if (emptyStage) emptyStage.classList.add('hidden');
  if (activeStage) activeStage.classList.remove('hidden');

  if (room) {
    const disp = getRoomDisplay(room);
    const titleEl = el('chat-title');
    const subEl = el('chat-subtitle');
    const avEl = el('chat-header-avatar');
    if (titleEl) {
      titleEl.textContent = disp.title || 'Чат';
      if (disp.premiumProfile && typeof appendPremiumBadge === 'function') {
        appendPremiumBadge(titleEl, disp.premiumProfile);
      }
    }
    if (subEl) subEl.textContent = disp.subtitle || '';
    if (avEl) avEl.innerHTML = renderAvatar(disp.avatarUrl, disp.title, 'sm', disp.online);

    const callAudioBtn = el('call-audio-btn');
    const callVideoBtn = el('call-video-btn');
    const isDm = room.type === 'dm';
    if (callAudioBtn) callAudioBtn.classList.toggle('hidden', !isDm);
    if (callVideoBtn) callVideoBtn.classList.toggle('hidden', !isDm);

    const composer = el('composer');
    const readOnlyNote = el('channel-readonly-note');
    const canPost = room.type !== 'channel' || isChannelAdmin(room) || canPostInSystemChannel(room);
    if (composer) composer.classList.toggle('hidden', !canPost);
    if (readOnlyNote) readOnlyNote.classList.toggle('hidden', canPost);
  }

  renderRoomList();
  if (typeof openMobileChat === 'function') openMobileChat();
  await loadMessages(roomId);
  subscribeRoomMessages(roomId);
}

function subscribeRoomMessages(roomId) {
  if (roomMsgChannel) {
    sb.removeChannel(roomMsgChannel);
    roomMsgChannel = null;
  }
  roomMsgChannel = sb
    .channel(`room-msgs-${roomId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'messages', filter: `room_id=eq.${roomId}` },
      async () => {
        if (state.currentRoomId === roomId) {
          await loadMessages(roomId);
        }
      }
    )
    .subscribe();
}

async function loadMessages(roomId) {
  if (!roomId) return;
  try {
    const { data, error } = await sb
      .from('messages')
      .select('*')
      .eq('room_id', roomId)
      .order('created_at', { ascending: true })
      .limit(200);
    if (error) throw error;
    state.messages = data || [];

    const msgIds = state.messages.map(m => m.id).filter(Boolean);
    let reactMap = {};
    if (msgIds.length) {
      const { data: reacts } = await sb
        .from('message_reactions')
        .select('message_id, user_id, emoji')
        .in('message_id', msgIds);
      (reacts || []).forEach(r => {
        if (!reactMap[r.message_id]) reactMap[r.message_id] = [];
        reactMap[r.message_id].push(r);
      });
    }
    state.reactions = reactMap;

    const missingIds = Array.from(
      new Set(state.messages.map(m => m.sender_id).filter(id => id && !state.profiles?.[id]))
    );
    if (missingIds.length) {
      const { data: profs } = await sb
        .from('profiles')
        .select('id, username, display_name, avatar_url, is_premium, premium_until, badge_emoji, last_seen, active_frame, active_style')
        .in('id', missingIds);
      (profs || []).forEach(p => {
        state.profiles[p.id] = p;
      });
    }

    renderMessages();
    renderPinnedBar();
  } catch (e) {
    console.warn(e);
  }
}

function renderPinnedBar() {
  const bar = el('pinned-bar');
  if (!bar) return;
  const pinned = (state.messages || []).filter(m => m.is_pinned && !m.deleted_at).pop();
  if (!pinned) {
    bar.classList.add('hidden');
    bar.innerHTML = '';
    return;
  }
  bar.classList.remove('hidden');
  bar.innerHTML = '';
  const text = document.createElement('span');
  text.className = 'pinned-bar-text';
  text.textContent = `Закреплено: ${getMsgPreview(pinned)}`;
  bar.appendChild(text);
  bar.onclick = () => {
    const node = document.querySelector(`[data-msg-id="${pinned.id}"]`);
    if (node) node.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
}

function buildGiftCardElement(m) {
  const data = parseGiftPayload(m.content);
  const rarityClass = safeRarityClass(data.rarity);

  const card = document.createElement('div');
  card.className = `gift-msg-card ${rarityClass}`;

  const iconBox = document.createElement('div');
  iconBox.className = 'gift-msg-icon';
  iconBox.innerHTML = safeGiftSvg(data.item_key || data.gift_key);

  const info = document.createElement('div');
  info.className = 'gift-msg-info';

  const badge = document.createElement('div');
  badge.className = 'gift-msg-badge';
  badge.textContent = `Подарок · ${safeRarityLabel(data.rarity)}`;

  const title = document.createElement('div');
  title.className = 'gift-msg-title';
  title.textContent = data.item_name || data.gift_name || 'Коллекционный подарок';

  info.append(badge, title);

  if (data.note) {
    const note = document.createElement('div');
    note.className = 'gift-msg-note';
    note.textContent = `«${data.note}»`;
    info.appendChild(note);
  }

  card.append(iconBox, info);
  return card;
}

function buildTransferCardElement(m) {
  const data = parseTransferPayload(m.content);
  const card = document.createElement('div');
  card.className = 'transfer-msg-card';

  const badge = document.createElement('div');
  badge.className = 'transfer-msg-badge';
  badge.textContent = 'Перевод';

  const amount = document.createElement('div');
  amount.className = 'transfer-msg-amount';
  amount.textContent = `${formatCoin(data.amount || 0)} ${data.currency || 'TREB Coin'}`;

  card.append(badge, amount);

  if (data.note) {
    const note = document.createElement('div');
    note.className = 'transfer-msg-note';
    note.textContent = data.note;
    card.appendChild(note);
  }
  return card;
}

function renderMessages() {
  const wrap = el('messages');
  if (!wrap) return;

  const query = String(el('chat-search-input')?.value || '').trim().toLowerCase();
  const room = (state.rooms || []).find(r => r.id === state.currentRoomId);
  const isChannel = room?.type === 'channel';

  const nearBottom = wrap.scrollHeight - wrap.scrollTop - wrap.clientHeight < 120;
  wrap.innerHTML = '';

  const list = (state.messages || []).filter(m => {
    if (!query) return true;
    return getMsgPreview(m).toLowerCase().includes(query);
  });

  if (!list.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = query ? 'По запросу ничего не найдено' : 'Напишите первое сообщение';
    wrap.appendChild(empty);
    return;
  }

  let lastDateKey = '';

  list.forEach(m => {
    const dKey = m.created_at ? new Date(m.created_at).toDateString() : '';
    if (dKey && dKey !== lastDateKey) {
      lastDateKey = dKey;
      const div = document.createElement('div');
      div.className = 'date-divider';
      div.textContent = formatDateDivider(m.created_at);
      wrap.appendChild(div);
    }

    const isMine = m.sender_id === state.user?.id && !isChannel;
    const sender = state.profiles?.[m.sender_id] || null;

    const row = document.createElement('div');
    row.className = `msg-row ${isMine ? 'mine' : 'theirs'} ${isChannel ? 'channel-post' : ''}`;
    row.dataset.msgId = m.id;

    const bubble = document.createElement('div');
    bubble.className = `msg-bubble ${m.deleted_at ? 'deleted' : ''} ${m.msg_type === 'gift' ? 'has-gift-card' : ''}`;

    if (!isMine && sender && room?.type !== 'dm') {
      const author = document.createElement('div');
      author.className = 'msg-author';
      author.textContent = sender.display_name || `@${sender.username || 'user'}`;
      if (typeof appendPremiumBadge === 'function') appendPremiumBadge(author, sender);
      bubble.appendChild(author);
    }

    if (m.reply_to_id) {
      const orig = (state.messages || []).find(x => x.id === m.reply_to_id);
      if (orig) {
        const rep = document.createElement('div');
        rep.className = 'msg-reply-preview';
        rep.textContent = getMsgPreview(orig);
        bubble.appendChild(rep);
      }
    }

    if (m.deleted_at) {
      const txt = document.createElement('div');
      txt.className = 'msg-text';
      txt.textContent = 'Сообщение удалено';
      bubble.appendChild(txt);
    } else if (m.msg_type === 'gift') {
      bubble.appendChild(buildGiftCardElement(m));
    } else if (m.msg_type === 'transfer') {
      bubble.appendChild(buildTransferCardElement(m));
    } else if (m.msg_type === 'image' && m.file_url) {
      const img = document.createElement('img');
      img.className = 'msg-media-img';
      img.src = safeImageUrl(m.file_url);
      img.alt = m.file_name || 'Фото';
      img.loading = 'lazy';
      img.addEventListener('click', () => {
        if (typeof openLightbox === 'function') openLightbox(safeImageUrl(m.file_url));
      });
      bubble.appendChild(img);
      if (m.content) {
        const cap = document.createElement('div');
        cap.className = 'msg-text';
        cap.textContent = m.content;
        bubble.appendChild(cap);
      }
    } else if (m.msg_type === 'video' && m.file_url) {
      const vid = document.createElement('video');
      vid.className = 'msg-media-video';
      vid.src = safeUrl(m.file_url);
      vid.controls = true;
      bubble.appendChild(vid);
      if (m.content) {
        const cap = document.createElement('div');
        cap.className = 'msg-text';
        cap.textContent = m.content;
        bubble.appendChild(cap);
      }
    } else if ((m.msg_type === 'audio' || m.msg_type === 'voice') && m.file_url) {
      const aud = document.createElement('audio');
      aud.src = safeUrl(m.file_url);
      aud.controls = true;
      bubble.appendChild(aud);
    } else if (m.msg_type === 'file' && m.file_url) {
      const link = document.createElement('a');
      link.className = 'msg-file-link';
      link.href = safeUrl(m.file_url);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = m.file_name || 'Скачать файл';
      bubble.appendChild(link);
    } else {
      const txt = document.createElement('div');
      txt.className = 'msg-text';
      txt.textContent = m.content || '';
      bubble.appendChild(txt);
    }

    const meta = document.createElement('div');
    meta.className = 'msg-meta';
    const timeText = m.created_at ? formatTime(m.created_at) : '';
    meta.textContent = `${m.edited_at ? 'ред. · ' : ''}${timeText}`;
    bubble.appendChild(meta);

    const msgReacts = state.reactions?.[m.id] || [];
    if (msgReacts.length) {
      const grouped = {};
      msgReacts.forEach(r => {
        if (!grouped[r.emoji]) grouped[r.emoji] = { count: 0, mine: false };
        grouped[r.emoji].count += 1;
        if (r.user_id === state.user?.id) grouped[r.emoji].mine = true;
      });
      const rWrap = document.createElement('div');
      rWrap.className = 'msg-reactions';
      Object.entries(grouped).forEach(([emoji, info]) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = `reaction-chip ${info.mine ? 'mine' : ''}`;
        chip.textContent = `${emoji} ${info.count}`;
        chip.addEventListener('click', e => {
          e.stopPropagation();
          toggleReaction(m.id, emoji);
        });
        rWrap.appendChild(chip);
      });
      bubble.appendChild(rWrap);
    }

    bubble.addEventListener('contextmenu', e => {
      e.preventDefault();
      openMsgContextMenu(e, m);
    });

    bubble.addEventListener('touchstart', e => {
      if (e.touches.length !== 1) return;
      const touch = e.touches[0];
      longPressTimer = setTimeout(() => {
        openMsgContextMenu({ clientX: touch.clientX, clientY: touch.clientY }, m);
      }, 420);
    }, { passive: true });

    bubble.addEventListener('touchend', () => {
      if (longPressTimer) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
      }
    });

    bubble.addEventListener('touchmove', () => {
      if (longPressTimer) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
      }
    });

    row.appendChild(bubble);
    wrap.appendChild(row);
  });

  if (nearBottom || list.length <= 20) {
    wrap.scrollTop = wrap.scrollHeight;
  }
}

function openMsgContextMenu(e, m) {
  closeMsgContextMenu();
  if (!m || m.deleted_at) return;

  const availableReacts = CHAT_DEFAULT_REACTS;
  const room = (state.rooms || []).find(r => r.id === state.currentRoomId);
  const canModerate = m.sender_id === state.user?.id || isGroupAdmin(room) || isChannelAdmin(room) || isOwnerAdmin();

  const menu = document.createElement('div');
  menu.className = 'msg-ctx-menu';

  const reactRow = document.createElement('div');
  reactRow.className = 'ctx-reactions';
  availableReacts.forEach(emoji => {
    const rb = document.createElement('button');
    rb.type = 'button';
    rb.className = 'ctx-react-btn';
    rb.textContent = emoji;
    rb.addEventListener('click', () => {
      toggleReaction(m.id, emoji);
      closeMsgContextMenu();
    });
    reactRow.appendChild(rb);
  });
  menu.appendChild(reactRow);

  const addItem = (label, fn, isDanger = false) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `ctx-item ${isDanger ? 'danger' : ''}`;
    btn.textContent = label;
    btn.addEventListener('click', () => {
      closeMsgContextMenu();
      fn();
    });
    menu.appendChild(btn);
  };

  addItem('Ответить', () => {
    state.replyTo = m;
    state.editingMsg = null;
    updateComposerContextBar();
    el('msg-input')?.focus();
  });

  if (m.msg_type === 'text' && m.content) {
    addItem('Копировать текст', async () => {
      try {
        await navigator.clipboard.writeText(m.content);
        showToast('Текст скопирован', 'success');
      } catch (err) {}
    });
  }

  if (m.sender_id === state.user?.id && m.msg_type === 'text') {
    addItem('Редактировать', () => {
      state.editingMsg = m;
      state.replyTo = null;
      const inp = el('msg-input');
      if (inp) {
        inp.value = m.content || '';
        autoResizeMsgInput();
        inp.focus();
      }
      updateComposerContextBar();
    });
  }

  if (canModerate) {
    addItem(m.is_pinned ? 'Открепить' : 'Закрепить', () => togglePinMessage(m));
    addItem('Удалить', () => deleteMessage(m), true);
  }

  document.body.appendChild(menu);
  activeCtxMenu = menu;

  const x = Math.min(window.innerWidth - menu.offsetWidth - 12, Math.max(12, e.clientX || 24));
  const y = Math.min(window.innerHeight - menu.offsetHeight - 12, Math.max(12, e.clientY || 24));
  menu.style.left = `${x}px`;
  menu.style.top = `${y}px`;
}

function updateComposerContextBar() {
  const bar = el('composer-context-bar');
  if (!bar) return;
  if (!state.replyTo && !state.editingMsg) {
    bar.classList.add('hidden');
    bar.innerHTML = '';
    return;
  }
  bar.classList.remove('hidden');
  bar.innerHTML = '';

  const label = document.createElement('span');
  label.className = 'composer-context-text';
  label.textContent = state.editingMsg
    ? `Редактирование: ${getMsgPreview(state.editingMsg)}`
    : `Ответ на: ${getMsgPreview(state.replyTo)}`;

  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'icon-btn';
  cancel.textContent = '✕';
  cancel.addEventListener('click', () => {
    state.replyTo = null;
    state.editingMsg = null;
    updateComposerContextBar();
  });

  bar.append(label, cancel);
}

async function toggleReaction(msgId, emoji) {
  if (!state.user) return;
  const list = state.reactions?.[msgId] || [];
  const existing = list.find(r => r.user_id === state.user.id && r.emoji === emoji);
  try {
    if (existing) {
      await sb
        .from('message_reactions')
        .delete()
        .eq('message_id', msgId)
        .eq('user_id', state.user.id)
        .eq('emoji', emoji);
    } else {
      await sb
        .from('message_reactions')
        .insert({ message_id: msgId, user_id: state.user.id, emoji });
    }
    await loadMessages(state.currentRoomId);
  } catch (e) {
    showToast('Не удалось обновить реакцию', 'error');
  }
}

async function togglePinMessage(m) {
  try {
    await sb.from('messages').update({ is_pinned: !m.is_pinned }).eq('id', m.id);
    await loadMessages(state.currentRoomId);
  } catch (e) {
    showToast('Не удалось изменить закреп', 'error');
  }
}

async function deleteMessage(m) {
  try {
    const { error } = await sb.rpc('hard_delete_message', { target_msg_id: m.id });
    if (error) {
      await sb.from('messages').update({ deleted_at: new Date().toISOString(), content: '' }).eq('id', m.id);
    }
    await loadMessages(state.currentRoomId);
    showToast('Сообщение удалено', 'success');
  } catch (e) {
    showToast('Не удалось удалить сообщение', 'error');
  }
}

async function sendMessage() {
  if (!state.user || !state.currentRoomId) return;
  const inp = el('msg-input');
  const text = String(inp?.value || '').trim();
  if (!text) return;

  try {
    if (state.editingMsg) {
      const { error } = await sb
        .from('messages')
        .update({ content: text, edited_at: new Date().toISOString() })
        .eq('id', state.editingMsg.id);
      if (error) throw error;
      state.editingMsg = null;
    } else {
      const payload = {
        room_id: state.currentRoomId,
        sender_id: state.user.id,
        msg_type: 'text',
        content: text
      };
      if (state.replyTo?.id) payload.reply_to_id = state.replyTo.id;
      const { error } = await sb.from('messages').insert(payload);
      if (error) throw error;
      state.replyTo = null;
    }

    if (inp) {
      inp.value = '';
      autoResizeMsgInput();
    }
    updateComposerContextBar();
    await loadMessages(state.currentRoomId);
    await loadRooms();
  } catch (e) {
    showToast(e?.message || 'Не удалось отправить сообщение', 'error');
  }
}
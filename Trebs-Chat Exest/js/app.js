let cropperState = {
  img: null,
  canvas: null,
  ctx: null,
  scale: 1,
  offsetX: 0,
  offsetY: 0,
  dragging: false,
  lastX: 0,
  lastY: 0,
  aspect: 1,
  outW: 512,
  outH: 512,
  onConfirm: null
};

function openImageCropper(file, aspect, outW, outH, onConfirm) {
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      cropperState.img = img;
      cropperState.aspect = aspect || 1;
      cropperState.outW = outW || 512;
      cropperState.outH = outH || 512;
      cropperState.onConfirm = onConfirm;
      cropperState.canvas = el('cropper-canvas');
      cropperState.ctx = cropperState.canvas?.getContext('2d');
      if (!cropperState.canvas || !cropperState.ctx) return;
      const maxW = Math.min(400, window.innerWidth - 80);
      cropperState.canvas.width = maxW;
      cropperState.canvas.height = Math.round(maxW / cropperState.aspect);
      const fit = Math.max(cropperState.canvas.width / img.width, cropperState.canvas.height / img.height);
      cropperState.scale = fit;
      cropperState.offsetX = 0;
      cropperState.offsetY = 0;
      const zoom = el('cropper-zoom');
      if (zoom) {
        zoom.min = String(fit);
        zoom.max = String(fit * 3);
        zoom.step = '0.01';
        zoom.value = String(fit);
      }
      drawCropper();
      openModal('cropper-modal');
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function drawCropper() {
  const { img, canvas, ctx, scale, offsetX, offsetY } = cropperState;
  if (!img || !canvas || !ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const w = img.width * scale;
  const h = img.height * scale;
  const x = (canvas.width - w) / 2 + offsetX;
  const y = (canvas.height - h) / 2 + offsetY;
  ctx.drawImage(img, x, y, w, h);
}

function exportCropperBlob() {
  return new Promise((resolve) => {
    const { img, canvas, scale, offsetX, offsetY, outW, outH } = cropperState;
    if (!img || !canvas) { resolve(null); return; }
    const out = document.createElement('canvas');
    out.width = outW;
    out.height = outH;
    const octx = out.getContext('2d');
    const ratio = outW / canvas.width;
    const w = img.width * scale * ratio;
    const h = img.height * scale * ratio;
    const x = ((canvas.width - img.width * scale) / 2 + offsetX) * ratio;
    const y = ((canvas.height - img.height * scale) / 2 + offsetY) * ratio;
    octx.drawImage(img, x, y, w, h);
    out.toBlob((blob) => resolve(blob), 'image/jpeg', 0.9);
  });
}

async function handleImagePick(file, folder, aspect, outW, outH, onUrl) {
  if (!file || !validateUploadFile(file)) return;
  const animated = await isAnimatedMedia(file);
  if (animated) {
    if (!isUserPremium(state.profile)) {
      showToast('Trebs Premium', 'Анимированные фото доступны только с Premium', openPremiumModal);
      return;
    }
    const url = await uploadToBucket(file, folder);
    if (url) onUrl(url);
    return;
  }
  openImageCropper(file, aspect, outW, outH, async (blob) => {
    const cropped = new File([blob], `${folder}_${Date.now()}.jpg`, { type: 'image/jpeg' });
    const url = await uploadToBucket(cropped, folder);
    if (url) onUrl(url);
  });
}

function openUserProfileModal(userId) {
  const p = state.profilesMap.get(userId);
  if (!p) return;
  applyBannerStyle(el('up-banner'), safeImageUrl(p.banner_url), p.banner_color);
  applyProfileBg(el('up-body'), isUserPremium(p) ? (p.profile_bg || '') : '');
  renderAvatar(el('up-avatar'), p, p.display_name || p.username);
  if (el('up-name')) {
    el('up-name').textContent = p.display_name || p.username || 'Пользователь';
    appendPremiumBadge(el('up-name'), p);
  }
  if (el('up-username')) el('up-username').textContent = '@' + (p.username || 'User').replace(/^@/, '');
  if (el('up-bio')) el('up-bio').textContent = p.bio || 'Описание не указано';
  if (el('up-status')) el('up-status').textContent = isOnline(p.last_seen) ? 'В сети' : 'Не в сети';
  if (typeof renderProfileGiftsShowcase === 'function' && el('up-body')) {
    renderProfileGiftsShowcase(el('up-body'), p.id);
  }
  if (el('up-msg-btn')) {
    el('up-msg-btn').onclick = () => {
      closeModal('user-profile-modal');
      openDirectChatWithUser(p.id);
    };
  }
  if (el('up-gift-btn')) {
    el('up-gift-btn').onclick = () => {
      closeModal('user-profile-modal');
      openCasesModal('gifts');
      setTimeout(() => {
        if (el('gift-recipient-select')) el('gift-recipient-select').value = p.id;
      }, 250);
    };
  }
  openModal('user-profile-modal');
}

function bindAuthEvents() {
  document.querySelectorAll('.auth-tab').forEach((tab) => {
    tab.onclick = () => {
      state.isRegister = tab.dataset.auth === 'register';
      document.querySelectorAll('.auth-tab').forEach((t) => t.classList.toggle('active', t === tab));
      el('auth-register-fields')?.classList.toggle('hidden', !state.isRegister);
      if (el('auth-submit-btn')) el('auth-submit-btn').textContent = state.isRegister ? 'Создать аккаунт' : 'Войти';
      setAuthMessages('', '');
    };
  });

  el('auth-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    setAuthMessages('', '');
    const email = (el('auth-email')?.value || '').trim();
    const password = (el('auth-password')?.value || '').trim();
    if (!email || !password) { setAuthMessages('Введите email и пароль', ''); return; }
    if (state.isRegister) {
      const username = (el('auth-username')?.value || '').trim().replace(/^@/, '');
      const displayName = (el('auth-display-name')?.value || '').trim() || username;
      if (!username) { setAuthMessages('Укажите @username', ''); return; }
      const { data, error } = await sb.auth.signUp({
        email,
        password,
        options: { data: { username, display_name: displayName } }
      });
      if (error) { setAuthMessages(error.message, ''); return; }
      if (data?.session?.user) {
        state.user = data.session.user;
        await enterApp();
      } else {
        state.pendingVerifyEmail = email;
        state.pendingVerifyUsername = username;
        state.pendingVerifyDisplayName = displayName;
        showAuthPane('verify');
        setAuthMessages('', 'Мы отправили код подтверждения на вашу почту.');
      }
    } else {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) { setAuthMessages(error.message, ''); return; }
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
      state.user = data.user;
      await enterApp();
    }
  });

  if (el('mfa-login-btn')) el('mfa-login-btn').onclick = verifyMfaLogin;
  if (el('forgot-pass-btn')) el('forgot-pass-btn').onclick = () => { setAuthMessages('', ''); showAuthPane('reset-request'); };
  if (el('reset-back-btn')) el('reset-back-btn').onclick = () => showAuthPane('form');
  if (el('verify-back-btn')) el('verify-back-btn').onclick = () => showAuthPane('form');

  if (el('verify-confirm-btn')) {
    el('verify-confirm-btn').onclick = async () => {
      const token = (el('verify-code-input')?.value || '').trim();
      const { data, error } = await sb.auth.verifyOtp({ email: state.pendingVerifyEmail, token, type: 'signup' });
      if (error) { setAuthMessages(error.message, ''); return; }
      state.user = data.user;
      await enterApp();
    };
  }

  if (el('reset-send-btn')) {
    el('reset-send-btn').onclick = async () => {
      const email = (el('reset-email-input')?.value || '').trim();
      const { error } = await sb.auth.resetPasswordForEmail(email);
      if (error) { setAuthMessages(error.message, ''); return; }
      state.pendingResetEmail = email;
      showAuthPane('reset-confirm');
      setAuthMessages('', 'Код отправлен на почту.');
    };
  }

  if (el('reset-confirm-btn')) {
    el('reset-confirm-btn').onclick = async () => {
      const token = (el('reset-code-input')?.value || '').trim();
      const newPassword = (el('reset-new-password')?.value || '').trim();
      const { error: vErr } = await sb.auth.verifyOtp({ email: state.pendingResetEmail, token, type: 'recovery' });
      if (vErr) { setAuthMessages(vErr.message, ''); return; }
      const { error: uErr } = await sb.auth.updateUser({ password: newPassword });
      if (uErr) { setAuthMessages(uErr.message, ''); return; }
      showAuthPane('form');
      setAuthMessages('', 'Пароль успешно обновлён. Войдите в аккаунт.');
    };
  }
}

function bindAppEvents() {
  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.onclick = () => closeModal(btn.dataset.close);
  });

  document.querySelectorAll('.modal').forEach((m) => {
    m.addEventListener('click', (e) => {
      if (e.target === m && m.id !== 'call-overlay') closeModal(m.id);
    });
  });

  if (el('dock-collapse-btn')) el('dock-collapse-btn').onclick = toggleDockCollapsed;
  if (el('mobile-back-btn')) el('mobile-back-btn').onclick = closeMobileChat;

  document.querySelectorAll('.filter-pill').forEach((pill) => {
    pill.onclick = () => {
      state.activeFilter = pill.dataset.filter || 'all';
      document.querySelectorAll('.filter-pill').forEach((p) => p.classList.toggle('active', p === pill));
      renderChatList();
    };
  });

  el('search-input')?.addEventListener('input', (e) => {
    state.searchQuery = e.target.value || '';
    renderChatList();
  });

  el('chat-search-btn')?.addEventListener('click', () => {
    el('chat-search-bar')?.classList.toggle('hidden');
    el('chat-search-input')?.focus();
  });
  el('chat-search-input')?.addEventListener('input', (e) => {
    state.chatSearchQuery = e.target.value || '';
    renderMessages();
  });
  el('chat-search-close')?.addEventListener('click', () => {
    state.chatSearchQuery = '';
    if (el('chat-search-input')) el('chat-search-input').value = '';
    el('chat-search-bar')?.classList.add('hidden');
    renderMessages();
  });

  el('compose-context-close')?.addEventListener('click', clearComposeContext);

  const msgInput = el('msg-input');
  msgInput?.addEventListener('input', () => {
    autoResizeMsgInput();
    emitTyping();
    if (state.activeRoomId && !state.editingMessage) saveDraft(state.activeRoomId, msgInput.value);
  });
  msgInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });
  if (el('send-btn')) el('send-btn').onclick = sendMessage;

  el('attach-btn')?.addEventListener('click', () => el('file-input')?.click());
  el('file-input')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !state.activeRoomId) return;
    const url = await uploadToBucket(file, 'messages');
    if (!url) return;
    let type = 'file';
    if (file.type.startsWith('image/')) type = 'image';
    else if (file.type.startsWith('video/')) type = 'video';
    else if (file.type.startsWith('audio/')) type = 'audio';
    await sb.from('messages').insert({
      room_id: state.activeRoomId,
      user_id: state.user.id,
      username: state.profile?.username || 'User',
      content: '',
      msg_type: type,
      media_url: url,
      file_name: file.name
    });
  });

  const stage = el('chat-stage');
  stage?.addEventListener('dragover', (e) => {
    if (!state.activeRoomId) return;
    e.preventDefault();
    el('drop-overlay')?.classList.remove('hidden');
  });
  stage?.addEventListener('dragleave', (e) => {
    if (e.target === stage) el('drop-overlay')?.classList.add('hidden');
  });
  stage?.addEventListener('drop', async (e) => {
    e.preventDefault();
    el('drop-overlay')?.classList.add('hidden');
    const file = e.dataTransfer?.files?.[0];
    if (!file || !state.activeRoomId) return;
    const url = await uploadToBucket(file, 'messages');
    if (!url) return;
    const type = file.type.startsWith('image/') ? 'image' : (file.type.startsWith('video/') ? 'video' : 'file');
    await sb.from('messages').insert({
      room_id: state.activeRoomId,
      user_id: state.user.id,
      username: state.profile?.username || 'User',
      content: '',
      msg_type: type,
      media_url: url,
      file_name: file.name
    });
  });

  if (el('voice-btn')) el('voice-btn').onclick = () => toggleRecording('audio');
  if (el('video-note-btn')) el('video-note-btn').onclick = () => toggleRecording('video_note');
  el('silent-post-btn')?.addEventListener('click', () => {
    state.silentPostMode = !state.silentPostMode;
    el('silent-post-btn')?.classList.toggle('active', state.silentPostMode);
    showToast('Канал', state.silentPostMode ? 'Тихие посты включены' : 'Обычная публикация');
  });

  el('chat-header-info')?.addEventListener('click', () => {
    const room = state.rooms.find((r) => r.id === state.activeRoomId);
    if (!room) return;
    if (room.is_channel) openChannelProfile();
    else if (room.is_group) openGroupSettings(room.id);
    else {
      const otherId = getOtherMemberId(room);
      if (otherId) openUserProfileModal(otherId);
    }
  });

  if (el('channel-profile-btn')) el('channel-profile-btn').onclick = openChannelProfile;
  if (el('channel-settings-btn')) el('channel-settings-btn').onclick = () => openChannelSettings();
  if (el('group-settings-btn')) el('group-settings-btn').onclick = () => openGroupSettings();
  if (el('channel-sub-toggle-bar')) el('channel-sub-toggle-bar').onclick = () => toggleChannelSubscribe();
  if (el('cp-sub-btn')) el('cp-sub-btn').onclick = () => toggleChannelSubscribe();
  if (el('cp-settings-btn')) el('cp-settings-btn').onclick = () => { closeModal('channel-profile-modal'); openChannelSettings(); };
  if (el('gs-add-member-btn')) el('gs-add-member-btn').onclick = addGroupMemberByUsername;

  el('add-contact-btn')?.addEventListener('click', async () => {
    const room = state.rooms.find((r) => r.id === state.activeRoomId);
    const otherId = getOtherMemberId(room);
    if (!otherId) return;
    if (state.contactsSet.has(otherId)) {
      await sb.from('contacts').delete().eq('user_id', state.user.id).eq('contact_id', otherId);
      state.contactsSet.delete(otherId);
      showToast('Контакты', 'Удалено из контактов');
    } else {
      await sb.from('contacts').insert({ user_id: state.user.id, contact_id: otherId });
      state.contactsSet.add(otherId);
      showToast('Контакты', 'Добавлено в контакты');
    }
    if (room) updateActiveHeader(room);
  });

  el('mute-chat-btn')?.addEventListener('click', () => {
    if (!state.activeRoomId) return;
    if (state.mutedRooms.has(state.activeRoomId)) state.mutedRooms.delete(state.activeRoomId);
    else state.mutedRooms.add(state.activeRoomId);
    localStorage.setItem('trebs_muted_rooms', JSON.stringify(Array.from(state.mutedRooms)));
    const room = state.rooms.find((r) => r.id === state.activeRoomId);
    if (room) updateActiveHeader(room);
  });

  el('delete-chat-btn')?.addEventListener('click', async () => {
    const room = state.rooms.find((r) => r.id === state.activeRoomId);
    if (!room || isSystemChannel(room)) return;
    if (!confirm('Удалить этот чат?')) return;
    if (isOwnerAdmin()) {
      await sb.rpc('admin_delete_room', { target_room_id: room.id });
    } else {
      await sb.from('room_members').delete().eq('room_id', room.id).eq('user_id', state.user.id);
    }
    state.activeRoomId = null;
    el('active-chat')?.classList.add('hidden');
    el('empty-state')?.classList.remove('hidden');
    closeMobileChat();
    await loadRooms();
  });

  el('pinned-bar')?.addEventListener('click', () => {
    const room = state.rooms.find((r) => r.id === state.activeRoomId);
    if (!room?.pinned_message_id) return;
    const target = el('msg-' + room.pinned_message_id);
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  el('unpin-btn')?.addEventListener('click', async (e) => {
    e.stopPropagation();
    if (!state.activeRoomId) return;
    await sb.from('rooms').update({ pinned_message_id: null }).eq('id', state.activeRoomId);
    const room = state.rooms.find((r) => r.id === state.activeRoomId);
    if (room) room.pinned_message_id = null;
    renderPinnedBar();
  });

  if (el('call-btn')) el('call-btn').onclick = () => startCall(false);
  if (el('video-call-btn')) el('video-call-btn').onclick = () => startCall(true);
  if (el('call-accept-btn')) el('call-accept-btn').onclick = acceptIncomingCall;
  if (el('call-end-btn')) el('call-end-btn').onclick = () => endCall(true, 'ended');
  if (el('call-flip-btn')) el('call-flip-btn').onclick = switchCallCamera;
  el('call-mute-btn')?.addEventListener('click', () => {
    state.isMuted = !state.isMuted;
    state.localStream?.getAudioTracks().forEach((t) => { t.enabled = !state.isMuted; });
    el('call-mute-btn')?.classList.toggle('active', state.isMuted);
  });
  el('call-cam-btn')?.addEventListener('click', async () => {
    if (!state.localStream) return;
    const existing = state.localStream.getVideoTracks()[0];
    if (existing) {
      state.isCamOff = !state.isCamOff;
      existing.enabled = !state.isCamOff;
      el('call-cam-btn')?.classList.toggle('active', state.isCamOff);
      if (state.callRoomId && state.callPeerId) {
        await sendCallSignal(state.callRoomId, state.callPeerId, 'video-state', { hasVideo: !state.isCamOff });
      }
      updateCallPlaceholders();
    } else {
      try {
        const vStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: state.callFacingMode || 'user' }, audio: false });
        const vTrack = vStream.getVideoTracks()[0];
        if (!vTrack) return;
        state.localStream.addTrack(vTrack);
        state.isCamOff = false;
        el('call-cam-btn')?.classList.remove('active');
        await attachVideoTrack(vTrack, state.localStream);
      } catch {
        showToast('Камера', 'Нет доступа к камере');
      }
    }
  });
  el('call-screen-btn')?.addEventListener('click', async () => {
    if (state.isScreenSharing) {
      state.screenStream?.getTracks().forEach((t) => t.stop());
      state.screenStream = null;
      state.isScreenSharing = false;
      el('call-screen-btn')?.classList.remove('active');
      const camTrack = state.localStream?.getVideoTracks()[0];
      if (camTrack && !state.isCamOff) await attachVideoTrack(camTrack, state.localStream);
      else updateCallPlaceholders();
      return;
    }
    try {
      const sStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const sTrack = sStream.getVideoTracks()[0];
      if (!sTrack) return;
      state.screenStream = sStream;
      state.isScreenSharing = true;
      el('call-screen-btn')?.classList.add('active');
      sTrack.onended = () => { if (state.isScreenSharing) el('call-screen-btn')?.click(); };
      await attachVideoTrack(sTrack, sStream);
    } catch {}
  });

  if (el('open-cases-btn')) el('open-cases-btn').onclick = () => openCasesModal('cases');
  document.querySelectorAll('.cases-tab').forEach((b) => {
    b.onclick = () => switchCasesTab(b.dataset.casestab || 'cases');
  });

  if (el('open-settings-btn')) {
    el('open-settings-btn').onclick = () => {
      refreshMfaStatus();
      loadCustomThemeInputs();
      if (el('proxy-url-input')) el('proxy-url-input').value = localStorage.getItem('trebs_proxy_url') || '';
      openModal('settings-modal');
    };
  }
  if (el('my-profile-btn')) el('my-profile-btn').onclick = openMyProfileModal;
  if (el('new-chat-btn')) el('new-chat-btn').onclick = () => openModal('new-chat-modal');

  document.querySelectorAll('.modal-tab[data-newtab]').forEach((btn) => {
    btn.onclick = () => {
      const tab = btn.dataset.newtab;
      document.querySelectorAll('.modal-tab[data-newtab]').forEach((b) => b.classList.toggle('active', b === btn));
      el('new-pane-dm')?.classList.toggle('hidden', tab !== 'dm');
      el('new-pane-group')?.classList.toggle('hidden', tab !== 'group');
      el('new-pane-channel')?.classList.toggle('hidden', tab !== 'channel');
    };
  });

  el('create-dm-btn')?.addEventListener('click', async () => {
    const uname = (el('dm-username')?.value || '').trim().replace(/^@/, '').toLowerCase();
    if (!uname) return;
    await loadAllProfiles();
    const target = Array.from(state.profilesMap.values()).find((p) => (p.username || '').toLowerCase() === uname);
    if (!target) { showToast('Поиск', 'Пользователь не найден'); return; }
    closeModal('new-chat-modal');
    if (el('dm-username')) el('dm-username').value = '';
    await openDirectChatWithUser(target.id);
  });

  el('create-group-btn')?.addEventListener('click', async () => {
    const name = (el('group-name')?.value || '').trim();
    const rawList = (el('group-members')?.value || '').split(',').map((s) => s.trim().replace(/^@/, '').toLowerCase()).filter(Boolean);
    if (!name) return;
    await loadAllProfiles();
    const { data: room, error } = await sb.from('rooms').insert({ name, is_group: true, is_channel: false, created_by: state.user.id }).select().single();
    if (error || !room) { showToast('Ошибка', error?.message || 'Не удалось создать'); return; }
    const rows = [{ room_id: room.id, user_id: state.user.id, role: 'owner' }];
    rawList.forEach((u) => {
      const p = Array.from(state.profilesMap.values()).find((x) => (x.username || '').toLowerCase() === u);
      if (p && p.id !== state.user.id) rows.push({ room_id: room.id, user_id: p.id, role: 'member' });
    });
    await sb.from('room_members').insert(rows);
    closeModal('new-chat-modal');
    await loadRooms();
    await selectRoom(room.id);
  });

  el('create-channel-btn')?.addEventListener('click', async () => {
    const name = (el('ch-name')?.value || '').trim();
    const username = (el('ch-username')?.value || '').trim().replace(/^@/, '');
    const isPublic = !!el('ch-public')?.checked;
    if (!name) return;
    const { data: room, error } = await sb.from('rooms').insert({
      name,
      channel_username: username || null,
      is_public: isPublic,
      is_channel: true,
      is_group: false,
      created_by: state.user.id
    }).select().single();
    if (error || !room) { showToast('Ошибка', error?.message || 'Не удалось создать канал'); return; }
    await sb.from('room_members').insert({ room_id: room.id, user_id: state.user.id, role: 'owner' });
    closeModal('new-chat-modal');
    await loadRooms();
    await selectRoom(room.id);
  });

  document.querySelectorAll('.theme-chip').forEach((btn) => {
    btn.onclick = () => {
      const t = btn.dataset.theme;
      if (t === 'custom' && !isUserPremium(state.profile)) {
        showToast('Trebs Premium', 'Своя тема доступна только с Premium', openPremiumModal);
        return;
      }
      applyTheme(t);
    };
  });

  el('save-custom-theme-btn')?.addEventListener('click', async () => {
    if (!isUserPremium(state.profile)) { openPremiumModal(); return; }
    const ct = readCustomThemeInputs();
    const { error } = await sb.from('profiles').update({ custom_theme: ct }).eq('id', state.user.id);
    if (error) { showToast('Ошибка', error.message); return; }
    state.profile.custom_theme = ct;
    localStorage.setItem('trebs_custom_theme', JSON.stringify(ct));
    applyTheme('custom');
    showToast('Тема сохранена', 'Ваша тема применена');
  });

  el('save-profile-btn')?.addEventListener('click', async () => {
    const updates = {
      display_name: (el('set-display-name')?.value || '').trim(),
      bio: (el('set-bio')?.value || '').trim(),
      avatar_color: el('set-avatar-color')?.value || '#ff4d1c',
      banner_color: `${el('set-banner-color')?.value || '#ff4d1c'},${el('set-banner-color-2')?.value || '#151821'}`
    };
    if (isUserPremium(state.profile)) {
      updates.premium_badge_emoji = el('set-badge-emoji')?.value || '⭐';
    }
    const { error } = await sb.from('profiles').update(updates).eq('id', state.user.id);
    if (error) { showToast('Ошибка', error.message); return; }
    await loadMyProfile();
    closeModal('my-profile-modal');
    showToast('Профиль', 'Изменения сохранены');
  });

  el('set-avatar-btn')?.addEventListener('click', () => el('set-avatar-file')?.click());
  el('set-banner-btn')?.addEventListener('click', () => el('set-banner-file')?.click());
  el('set-avatar-file')?.addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    handleImagePick(f, 'avatars', 1, 400, 400, async (url) => {
      await sb.from('profiles').update({ avatar_url: url }).eq('id', state.user.id);
      await loadMyProfile();
      openMyProfileModal();
    });
  });
  el('set-banner-file')?.addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    handleImagePick(f, 'banners', 16 / 6, 960, 360, async (url) => {
      await sb.from('profiles').update({ banner_url: url }).eq('id', state.user.id);
      await loadMyProfile();
      openMyProfileModal();
    });
  });
  el('remove-avatar-btn')?.addEventListener('click', async () => {
    await sb.from('profiles').update({ avatar_url: null }).eq('id', state.user.id);
    await loadMyProfile();
    openMyProfileModal();
  });
  el('remove-banner-btn')?.addEventListener('click', async () => {
    await sb.from('profiles').update({ banner_url: null }).eq('id', state.user.id);
    await loadMyProfile();
    openMyProfileModal();
  });

  el('cs-save-btn')?.addEventListener('click', async () => {
    if (!state.activeRoomId) return;
    const updates = {
      name: (el('cs-name')?.value || '').trim(),
      description: (el('cs-desc')?.value || '').trim(),
      sign_messages: !!el('cs-sign')?.checked,
      show_views: !!el('cs-views')?.checked,
      avatar_color: el('cs-avatar-color')?.value || '#ff4d1c',
      banner_color: `${el('cs-banner-color')?.value || '#ff4d1c'},${el('cs-banner-color-2')?.value || '#151821'}`
    };
    const room = state.rooms.find((r) => r.id === state.activeRoomId);
    if (!isSystemChannel(room)) {
      updates.channel_username = (el('cs-username')?.value || '').trim().replace(/^@/, '') || null;
      updates.is_public = !!el('cs-public')?.checked;
    }
    const { error } = await sb.from('rooms').update(updates).eq('id', state.activeRoomId);
    if (error) { showToast('Ошибка', error.message); return; }
    await loadRooms();
    closeModal('channel-settings-modal');
    showToast('Канал', 'Настройки сохранены');
  });

  el('gs-save-btn')?.addEventListener('click', async () => {
    if (!state.activeRoomId) return;
    const updates = {
      name: (el('gs-name')?.value || '').trim(),
      description: (el('gs-desc')?.value || '').trim(),
      avatar_color: el('gs-avatar-color')?.value || '#ff4d1c',
      banner_color: `${el('gs-banner-color')?.value || '#ff4d1c'},${el('gs-banner-color-2')?.value || '#151821'}`
    };
    const { error } = await sb.from('rooms').update(updates).eq('id', state.activeRoomId);
    if (error) { showToast('Ошибка', error.message); return; }
    await loadRooms();
    closeModal('group-settings-modal');
    showToast('Группа', 'Настройки сохранены');
  });

  const cCanvas = el('cropper-canvas');
  cCanvas?.addEventListener('pointerdown', (e) => {
    cropperState.dragging = true;
    cropperState.lastX = e.clientX;
    cropperState.lastY = e.clientY;
  });
  window.addEventListener('pointermove', (e) => {
    if (!cropperState.dragging) return;
    cropperState.offsetX += e.clientX - cropperState.lastX;
    cropperState.offsetY += e.clientY - cropperState.lastY;
    cropperState.lastX = e.clientX;
    cropperState.lastY = e.clientY;
    drawCropper();
  });
  window.addEventListener('pointerup', () => { cropperState.dragging = false; });
  el('cropper-zoom')?.addEventListener('input', (e) => {
    cropperState.scale = Number(e.target.value || 1);
    drawCropper();
  });
  el('cropper-save-btn')?.addEventListener('click', async () => {
    const blob = await exportCropperBlob();
    closeModal('cropper-modal');
    if (blob && cropperState.onConfirm) cropperState.onConfirm(blob);
  });

  el('mfa-enable-btn')?.addEventListener('click', async () => {
    const { data, error } = await sb.auth.mfa.enroll({ factorType: 'totp' });
    if (error) { showToast('2FA', error.message); return; }
    state.mfaEnrollId = data.id;
    if (el('mfa-qr-img')) el('mfa-qr-img').src = data.totp.qr_code;
    el('mfa-qr-wrap')?.classList.remove('hidden');
  });
  el('mfa-confirm-btn')?.addEventListener('click', async () => {
    const code = (el('mfa-code-input')?.value || '').trim();
    const { data: ch } = await sb.auth.mfa.challenge({ factorId: state.mfaEnrollId });
    const { error } = await sb.auth.mfa.verify({ factorId: state.mfaEnrollId, challengeId: ch.id, code });
    if (error) { showToast('2FA', error.message); return; }
    await sb.rpc('claim_mfa_reward');
    await refreshBalances();
    await refreshMfaStatus();
    showToast('2FA', 'Двухфакторная защита включена');
  });
  el('mfa-disable-btn')?.addEventListener('click', async () => {
    if (!state.mfaFactorId) return;
    await sb.auth.mfa.unenroll({ factorId: state.mfaFactorId });
    await refreshMfaStatus();
    showToast('2FA', 'Отключено');
  });

  el('proxy-save-btn')?.addEventListener('click', () => {
    const val = (el('proxy-url-input')?.value || '').trim();
    if (val) localStorage.setItem('trebs_proxy_url', val);
    else localStorage.removeItem('trebs_proxy_url');
    showToast('Сеть', 'Сохранено. Перезагрузите страницу.');
  });
  el('proxy-ping-btn')?.addEventListener('click', async () => {
    const res = await checkEndpointPing(el('proxy-url-input')?.value);
    if (el('proxy-ping-res')) {
      el('proxy-ping-res').textContent = res.ok ? `OK • ${res.ms} мс` : `Ошибка: ${res.error}`;
    }
  });

  el('logout-btn')?.addEventListener('click', async () => {
    await sb.auth.signOut();
    location.reload();
  });
  el('banned-logout-btn')?.addEventListener('click', async () => {
    await sb.auth.signOut();
    location.reload();
  });
  el('settings-admin-btn')?.addEventListener('click', () => {
    closeModal('settings-modal');
    openAdminPanel();
  });

  document.querySelectorAll('.mobile-nav-btn').forEach((btn) => {
    btn.onclick = () => {
      const k = btn.dataset.mnav;
      setMobileNavActive(k);
      if (k === 'chats') closeMobileChat();
      else if (k === 'cases') openCasesModal('cases');
      else if (k === 'wallet') openWalletModal();
      else if (k === 'settings') el('open-settings-btn')?.click();
      else if (k === 'profile') openMyProfileModal();
    };
  });
}

document.addEventListener('DOMContentLoaded', () => {
  applyTheme(localStorage.getItem('trebs_theme') || 'monolith');
  bindAuthEvents();
  bindAppEvents();
  bindWalletEvents();
  bindAdminEvents();
  initSession();
});
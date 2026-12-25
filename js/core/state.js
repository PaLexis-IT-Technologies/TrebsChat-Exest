const state = {
  user: null,
  profile: null,
  isRegister: false,
  mfaFactorId: null,
  mfaChallengeId: null,
  mfaEnrollId: null,
  pendingVerifyEmail: '',
  pendingVerifyUsername: '',
  pendingVerifyDisplayName: '',
  pendingResetEmail: '',
  rooms: [],
  allRooms: [],
  lastSentAt: 0,
  profilesMap: new Map(),
  contactsSet: new Set(),
  mutedRooms: new Set(JSON.parse(localStorage.getItem('trebs_muted_rooms') || '[]')),
  activeRoomId: null,
  activeFilter: 'all',
  searchQuery: '',
  chatSearchQuery: '',
  messages: [],
  viewsMap: new Map(),
  reactionsMap: new Map(),
  replyToMessage: null,
  editingMessage: null,
  forwardingMessage: null,
  typingUsers: new Map(),
  typingTimers: new Map(),
  lastTypingSentAt: 0,
  typingChannel: null,
  silentPostMode: false,
  mediaRecorder: null,
  recordChunks: [],
  recordMode: null,
  pc: null,
  localStream: null,
  screenStream: null,
  callRoomId: null,
  callPeerId: null,
  callStartTime: null,
  callTimerInterval: null,
  callRewardInterval: null,
  callPollInterval: null,
  idleCallPollInterval: null,
  callRingTimeout: null,
  callConnectTimeout: null,
  callIceRestartTimer: null,
  callAudioCtx: null,
  callAnalyser: null,
  callMeterRaf: null,
  callRingInterval: null,
  callFacingMode: 'user',
  callSinceIso: null,
  callWasConnected: false,
  callIsIncoming: false,
  callIsVideo: false,
  remoteHasVideo: false,
  seenSignalIds: new Set(),
  presenceInterval: null,
  realtimeChannel: null,
  isMuted: false,
  isCamOff: true,
  isScreenSharing: false,
  pendingOffer: null,
  pendingIceCandidates: [],
  shopItems: [],
  userInventory: [],
  userGifts: [],
  isSpinningCase: false,
  dockCollapsed: localStorage.getItem('trebs_dock_collapsed') === '1'
};

function isUserFrozen(profile) {
  if (!profile?.frozen_until) return false;
  return new Date(profile.frozen_until).getTime() > Date.now();
}

function isOwnerAdminProfile(profile) {
  const uname = (profile?.username || '').replace(/^@/, '').toLowerCase();
  return uname === SYSTEM_CHANNEL_OWNER_USERNAME.toLowerCase();
}

function isOwnerAdmin() {
  return isOwnerAdminProfile(state.profile);
}

function isUserBannedOrFrozen(profile) {
  if (!profile) return false;
  if (isOwnerAdminProfile(profile)) return false;
  return !!profile.is_banned || isUserFrozen(profile);
}

function isUserPremium(profile) {
  if (!profile?.premium_until) return false;
  return new Date(profile.premium_until).getTime() > Date.now();
}

function isOnline(lastSeen) {
  if (!lastSeen) return false;
  return Date.now() - new Date(lastSeen).getTime() < ONLINE_WINDOW_MS;
}

function formatCoin(value) {
  const num = Number(value || 0);
  return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatPremiumUntil(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
}

function formatDateTimeRu(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatDateDivider(iso) {
  const d = new Date(iso);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diff = (today - target) / 86400000;
  if (diff === 0) return 'Сегодня';
  if (diff === 1) return 'Вчера';
  return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
}

function formatTime(iso) {
  return new Date(iso).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

function getPremiumBadgeEmoji(profile) {
  if (!isUserPremium(profile)) return '';
  return profile.premium_badge_emoji || '⭐';
}

function getOtherMemberId(room) {
  if (!room || room.is_group || room.is_channel) return null;
  const other = (room.members || []).find((m) => m.user_id !== state.user.id);
  return other ? other.user_id : null;
}

function isSystemChannel(room) {
  if (!room) return false;
  if (room.is_system) return true;
  const uname = (room.channel_username || '').replace(/^@/, '').toLowerCase();
  return !!room.is_channel && uname === SYSTEM_CHANNEL_USERNAME.toLowerCase();
}

function canPostInSystemChannel() {
  const uname = (state.profile?.username || '').replace(/^@/, '').toLowerCase();
  return uname === SYSTEM_CHANNEL_OWNER_USERNAME.toLowerCase();
}

function getMyRoleInRoom(room) {
  if (!room) return 'member';
  if (room.created_by === state.user.id) return 'owner';
  const mem = (room.members || []).find((m) => m.user_id === state.user.id);
  return mem?.role || 'member';
}

function isChannelAdmin(room) {
  if (!room || !room.is_channel) return false;
  if (isOwnerAdmin()) return true;
  if (isSystemChannel(room)) return canPostInSystemChannel();
  const role = getMyRoleInRoom(room);
  return role === 'owner' || role === 'admin';
}

function isGroupAdmin(room) {
  if (!room || !room.is_group) return false;
  if (isOwnerAdmin()) return true;
  const role = getMyRoleInRoom(room);
  return role === 'owner' || role === 'admin';
}

function getRoomDisplay(room) {
  if (room.is_channel || room.is_group) {
    const sys = isSystemChannel(room);
    return {
      title: sys ? OFFICIAL_CHANNEL_NAME : (room.name || 'Чат'),
      avatarData: sys ? { ...room, avatar_color: room.avatar_color || '#ff4d1c', avatar_emoji: room.avatar_emoji || 'T' } : room,
      online: false,
      isSystem: sys,
      subtitle: room.last_message_preview
        ? room.last_message_preview
        : (sys
          ? 'Системные сообщения • @TrebsChat'
          : (room.is_channel
            ? `${room.is_public ? 'Публичный канал' : 'Приватный канал'} • ${(room.members || []).length} подп.`
            : `${(room.members || []).length} участн.`))
    };
  }
  const otherId = getOtherMemberId(room);
  const p = state.profilesMap.get(otherId);
  const online = isOnline(p?.last_seen);
  return {
    title: p?.display_name || p?.username || room.name || 'Личный чат',
    avatarData: p || {},
    online,
    subtitle: room.last_message_preview
      ? room.last_message_preview
      : `${p?.username ? '@' + p.username.replace(/^@/, '') + ' • ' : ''}${online ? 'в сети' : 'не в сети'}`
  };
}

async function pingPresence() {
  if (!state.user) return;
  await sb.from('profiles').update({ last_seen: new Date().toISOString() }).eq('id', state.user.id);
}
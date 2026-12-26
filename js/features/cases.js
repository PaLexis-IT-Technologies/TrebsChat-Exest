const SVG_NS = 'http://www.w3.org/2000/svg';

function svgIcon(inner, viewBox = '0 0 64 64') {
  return `<svg xmlns="${SVG_NS}" viewBox="${viewBox}" fill="none" aria-hidden="true">${inner}</svg>`;
}

const CASE_EMBLEMS = {
  style_case: svgIcon(
    '<defs><linearGradient id="sc1" x1="0" y1="0" x2="64" y2="64"><stop offset="0%" stop-color="#ff6b35"/><stop offset="100%" stop-color="#ff2e63"/></linearGradient></defs>' +
    '<rect x="10" y="18" width="44" height="34" rx="10" fill="url(#sc1)" fill-opacity="0.22" stroke="#ff6b35" stroke-width="2.5"/>' +
    '<path d="M18 18V15C18 11.686 20.686 9 24 9H40C43.314 9 46 11.686 46 15V18" stroke="#ffb38a" stroke-width="2.5" stroke-linecap="round"/>' +
    '<path d="M10 31H54" stroke="#ff8d5c" stroke-width="2.5"/>' +
    '<rect x="27" y="26" width="10" height="10" rx="3" fill="#fff3ec" stroke="#ff4d1c" stroke-width="2"/>' +
    '<circle cx="48" cy="14" r="3" fill="#ffd166"/>'
  ),
  theme_case: svgIcon(
    '<defs><linearGradient id="tc1" x1="0" y1="0" x2="64" y2="64"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#8b5cf6"/></linearGradient></defs>' +
    '<rect x="10" y="16" width="44" height="36" rx="10" fill="url(#tc1)" fill-opacity="0.22" stroke="#60a5fa" stroke-width="2.5"/>' +
    '<circle cx="24" cy="34" r="7" fill="#38bdf8" fill-opacity="0.85"/>' +
    '<circle cx="33" cy="29" r="7" fill="#8b5cf6" fill-opacity="0.85"/>' +
    '<circle cx="38" cy="38" r="6" fill="#f472b6" fill-opacity="0.85"/>' +
    '<path d="M22 16V13C22 10.79 23.79 9 26 9H38C40.21 9 42 10.79 42 13V16" stroke="#c4b5fd" stroke-width="2.5" stroke-linecap="round"/>'
  ),
  gift_case: svgIcon(
    '<defs><linearGradient id="gc1" x1="0" y1="0" x2="64" y2="64"><stop offset="0%" stop-color="#fb7185"/><stop offset="100%" stop-color="#fbbf24"/></linearGradient></defs>' +
    '<rect x="12" y="25" width="40" height="27" rx="8" fill="url(#gc1)" fill-opacity="0.22" stroke="#fb7185" stroke-width="2.5"/>' +
    '<rect x="9" y="18" width="46" height="10" rx="5" fill="#fb7185" fill-opacity="0.3" stroke="#fda4af" stroke-width="2.5"/>' +
    '<path d="M32 18V52" stroke="#fde68a" stroke-width="3"/>' +
    '<path d="M32 18C27 9 18 10 20 17C21 18 28 18 32 18Z" fill="#fbbf24" fill-opacity="0.85"/>' +
    '<path d="M32 18C37 9 46 10 44 17C43 18 36 18 32 18Z" fill="#fb7185" fill-opacity="0.85"/>'
  ),
  vip_case: svgIcon(
    '<defs><linearGradient id="vc1" x1="0" y1="0" x2="64" y2="64"><stop offset="0%" stop-color="#facc15"/><stop offset="50%" stop-color="#f97316"/><stop offset="100%" stop-color="#ec4899"/></linearGradient></defs>' +
    '<rect x="8" y="18" width="48" height="35" rx="11" fill="url(#vc1)" fill-opacity="0.24" stroke="#facc15" stroke-width="2.6"/>' +
    '<path d="M18 39L22 25L32 32L42 25L46 39H18Z" fill="url(#vc1)" stroke="#fef08a" stroke-width="2" stroke-linejoin="round"/>' +
    '<circle cx="22" cy="24" r="2.2" fill="#fef08a"/>' +
    '<circle cx="32" cy="29" r="2.5" fill="#ffffff"/>' +
    '<circle cx="42" cy="24" r="2.2" fill="#fef08a"/>' +
    '<path d="M19 45H45" stroke="#fde047" stroke-width="2.4" stroke-linecap="round"/>'
  )
};

const ITEM_EMBLEMS = {
  neon_frame: svgIcon('<rect x="10" y="10" width="44" height="44" rx="14" stroke="#22d3ee" stroke-width="4"/><rect x="18" y="18" width="28" height="28" rx="9" stroke="#a855f7" stroke-width="2.5"/>'),
  gold_frame: svgIcon('<rect x="10" y="10" width="44" height="44" rx="14" stroke="#facc15" stroke-width="4"/><path d="M32 18L36 27L46 28L38.5 34.5L40.5 44L32 39L23.5 44L25.5 34.5L18 28L28 27L32 18Z" fill="#fde047"/>'),
  ember_skin: svgIcon('<path d="M34 10C34 22 48 25 48 38C48 47.5 41 54 32 54C23 54 16 47.5 16 38C16 30 21 24 25 20C25 26 29 29 31 29C30 22 30 15 34 10Z" fill="#ff5722" stroke="#ffd166" stroke-width="2.4"/>'),
  cyber_skin: svgIcon('<polygon points="32,8 52,20 52,44 32,56 12,44 12,20" fill="#0ea5e9" fill-opacity="0.28" stroke="#38bdf8" stroke-width="2.6"/><circle cx="32" cy="32" r="9" stroke="#e0f2fe" stroke-width="2.4"/>'),
  aurora_theme: svgIcon('<rect x="10" y="14" width="44" height="36" rx="10" fill="#0f172a" stroke="#2dd4bf" stroke-width="2.4"/><path d="M12 38C20 26 28 42 36 28C42 18 48 28 52 24" stroke="#5eead4" stroke-width="3.2" stroke-linecap="round"/>'),
  sunset_theme: svgIcon('<rect x="10" y="14" width="44" height="36" rx="10" fill="#2e1065" stroke="#fb7185" stroke-width="2.4"/><circle cx="32" cy="34" r="10" fill="#fb923c"/><path d="M12 38H52" stroke="#fde68a" stroke-width="2.5"/>'),
  midnight_theme: svgIcon('<rect x="10" y="14" width="44" height="36" rx="10" fill="#090d16" stroke="#818cf8" stroke-width="2.4"/><path d="M36 22A11 11 0 1 0 43 39A9 9 0 1 1 36 22Z" fill="#c7d2fe"/>'),
  crimson_theme: svgIcon('<rect x="10" y="14" width="44" height="36" rx="10" fill="#1f0810" stroke="#f43f5e" stroke-width="2.4"/><path d="M20 40L32 22L44 40H20Z" fill="#fb7185" fill-opacity="0.8"/>'),
  crown_gift: svgIcon('<path d="M12 44L16 21L26 30L32 16L38 30L48 21L52 44H12Z" fill="#facc15" stroke="#fef08a" stroke-width="2.2" stroke-linejoin="round"/><rect x="14" y="46" width="36" height="6" rx="3" fill="#f59e0b"/>'),
  diamond_gift: svgIcon('<polygon points="18,18 46,18 54,28 32,52 10,28" fill="#38bdf8" fill-opacity="0.85" stroke="#e0f2fe" stroke-width="2.2" stroke-linejoin="round"/><path d="M18 18L24 28L32 52L40 28L46 18M10 28H54" stroke="#bae6fd" stroke-width="1.8"/>'),
  rocket_gift: svgIcon('<path d="M32 10C41 16 44 27 44 37L38 43H26L20 37C20 27 23 16 32 10Z" fill="#f97316" stroke="#ffedd5" stroke-width="2.2"/><circle cx="32" cy="27" r="4.5" fill="#e0f2fe"/><path d="M26 43L22 52L32 48L42 52L38 43" fill="#facc15"/>'),
  heart_gift: svgIcon('<path d="M32 52C32 52 12 39 12 24.5C12 17.5 17.5 12 24 12C27.8 12 30.8 14 32 16.8C33.2 14 36.2 12 40 12C46.5 12 52 17.5 52 24.5C52 39 32 52 32 52Z" fill="#fb7185" stroke="#ffe4e6" stroke-width="2.2"/>'),
  star_gift: svgIcon('<path d="M32 10L38.2 22.8L52 24.8L42 34.5L44.4 48.3L32 41.8L19.6 48.3L22 34.5L12 24.8L25.8 22.8L32 10Z" fill="#fde047" stroke="#fef9c3" stroke-width="2.2" stroke-linejoin="round"/>'),
  coffee_gift: svgIcon('<rect x="16" y="22" width="26" height="24" rx="7" fill="#d97706" stroke="#fef3c7" stroke-width="2.2"/><path d="M42 27H46C49.3 27 52 29.7 52 33C52 36.3 49.3 39 46 39H42" stroke="#fef3c7" stroke-width="2.4"/><path d="M24 16C24 13 26 12 26 9M32 16C32 13 34 12 34 9" stroke="#fde68a" stroke-width="2.2" stroke-linecap="round"/>'),
  rose_gift: svgIcon('<path d="M32 30C24 30 20 24 22 17C26 13 38 13 42 17C44 24 40 30 32 30Z" fill="#e11d48" stroke="#fecdd3" stroke-width="2"/><path d="M32 30V54" stroke="#22c55e" stroke-width="3" stroke-linecap="round"/><path d="M32 42C26 42 22 39 20 35C25 35 29 37 32 42Z" fill="#22c55e"/>'),
  trophy_gift: svgIcon('<path d="M20 14H44V28C44 35 38.6 40 32 40C25.4 40 20 35 20 28V14Z" fill="#facc15" stroke="#fef08a" stroke-width="2.2"/><path d="M20 19H13C13 26 16 30 21 30M44 19H51C51 26 48 30 43 30" stroke="#fde047" stroke-width="2.4"/><path d="M32 40V48M23 50H41" stroke="#f59e0b" stroke-width="3.2" stroke-linecap="round"/>'),
  comet_gift: svgIcon('<circle cx="42" cy="22" r="9" fill="#38bdf8" stroke="#e0f2fe" stroke-width="2.2"/><path d="M35 27L12 50M30 21L14 37M38 33L22 49" stroke="#7dd3fc" stroke-width="2.6" stroke-linecap="round"/>'),
  crystal_gift: svgIcon('<polygon points="32,9 46,24 40,53 24,53 18,24" fill="#a855f7" fill-opacity="0.82" stroke="#f3e8ff" stroke-width="2.2"/><path d="M32 9V53M18 24H46" stroke="#d8b4fe" stroke-width="1.8"/>'),
  nova_gift: svgIcon('<circle cx="32" cy="32" r="9" fill="#f472b6" stroke="#fce7f3" stroke-width="2"/><path d="M32 9V17M32 47V55M9 32H17M47 32H55M16 16L22 22M42 42L48 48M48 16L42 22M22 42L16 48" stroke="#fbbf24" stroke-width="2.6" stroke-linecap="round"/>'),
  phoenix_badge: svgIcon('<path d="M32 12C39 20 50 22 50 36C44 33 41 34 38 40C35 45 33 49 32 53C31 49 29 45 26 40C23 34 20 33 14 36C14 22 25 20 32 12Z" fill="#fb923c" stroke="#fef08a" stroke-width="2.2"/>'),
  vip_orb: svgIcon('<circle cx="32" cy="32" r="19" fill="#7c3aed" fill-opacity="0.35" stroke="#facc15" stroke-width="2.6"/><circle cx="32" cy="32" r="10" fill="#facc15" fill-opacity="0.85"/><path d="M12 32C18 22 46 22 52 32C46 42 18 42 12 32Z" stroke="#fef08a" stroke-width="1.8"/>')
};

const CASE_DEFS = [
  {
    id: 'style_case',
    name: 'Кейс «Стиль»',
    desc: 'Рамки, скины и оформление профиля',
    priceTreb: 350,
    rarityHint: 'Обычный — Эпический',
    pool: ['neon_frame', 'gold_frame', 'ember_skin', 'cyber_skin', 'phoenix_badge']
  },
  {
    id: 'theme_case',
    name: 'Кейс «Темы»',
    desc: 'Редкие визуальные темы для Trebs Chat',
    priceTreb: 500,
    rarityHint: 'Редкий — Легендарный',
    pool: ['aurora_theme', 'sunset_theme', 'midnight_theme', 'crimson_theme']
  },
  {
    id: 'gift_case',
    name: 'Кейс «Подарки»',
    desc: 'Коллекционные подарки для отправки в чат',
    priceTreb: 250,
    rarityHint: 'Обычный — Эпический',
    pool: ['heart_gift', 'star_gift', 'coffee_gift', 'rose_gift', 'rocket_gift', 'diamond_gift']
  },
  {
    id: 'vip_case',
    name: 'Кейс «Коллекционный»',
    desc: 'Только эпические и легендарные предметы',
    priceTreb: 950,
    rarityHint: 'Эпический — Легендарный',
    pool: ['crown_gift', 'trophy_gift', 'comet_gift', 'crystal_gift', 'nova_gift', 'vip_orb', 'gold_frame']
  }
];

const RARITY_LABELS = {
  common: 'Обычный',
  rare: 'Редкий',
  epic: 'Эпический',
  legendary: 'Легендарный'
};

let shopItemsMap = {};
let myInventory = [];
let myGifts = [];
let activeCasesTab = 'cases';
let isOpeningCase = false;

function getItemEmblem(key, fallbackType) {
  if (key && ITEM_EMBLEMS[key]) return ITEM_EMBLEMS[key];
  if (fallbackType === 'theme') return ITEM_EMBLEMS.aurora_theme;
  if (fallbackType === 'gift') return ITEM_EMBLEMS.diamond_gift;
  if (fallbackType === 'skin') return ITEM_EMBLEMS.ember_skin;
  return CASE_EMBLEMS.vip_case;
}

function getRarityClass(rarity) {
  const r = String(rarity || 'common').toLowerCase();
  if (r === 'legendary' || r === 'epic' || r === 'rare') return `rarity-${r}`;
  return 'rarity-common';
}

function getRarityLabel(rarity) {
  return RARITY_LABELS[String(rarity || 'common').toLowerCase()] || 'Обычный';
}

function resolveShopItem(key) {
  return shopItemsMap[key] || { key, name: key || 'Предмет', item_type: 'gift', rarity: 'common', theme_key: null };
}

async function ensureShopCatalog() {
  if (Object.keys(shopItemsMap).length) return;
  const { data, error } = await sb.from('shop_items').select('key, name, item_type, rarity, theme_key, case_id, weight');
  if (!error && Array.isArray(data)) {
    const map = {};
    data.forEach(item => {
      if (item.key) map[item.key] = item;
    });
    shopItemsMap = map;
  }
}

async function loadCasesData() {
  try {
    if (!state.user) return;
    await ensureShopCatalog();
    const [invRes, giftsRes] = await Promise.all([
      sb.from('user_inventory').select('*').eq('user_id', state.user.id),
      sb.from('user_gifts').select('*').eq('owner_id', state.user.id)
    ]);
    if (!invRes.error && Array.isArray(invRes.data)) myInventory = invRes.data;
    if (!giftsRes.error && Array.isArray(giftsRes.data)) myGifts = giftsRes.data;
  } catch (e) {
    console.warn(e);
  }
}

async function openCasesModal(tab = 'cases') {
  activeCasesTab = tab;
  if (typeof openModal === 'function') openModal('cases-modal');
  await loadCasesData();
  switchCasesTab(tab);
}

function switchCasesTab(tab) {
  activeCasesTab = tab;
  document.querySelectorAll('[data-cases-tab]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.casesTab === tab);
  });
  const casesWrap = el('cases-tab-cases');
  const invWrap = el('cases-tab-inventory');
  if (casesWrap) casesWrap.classList.toggle('hidden', tab !== 'cases');
  if (invWrap) invWrap.classList.toggle('hidden', tab !== 'inventory');
  if (tab === 'cases') renderCasesList();
  else renderInventoryList();
}

function renderCasesList() {
  const container = el('cases-list');
  if (!container) return;
  container.innerHTML = '';
  container.className = 'cases-grid';

  CASE_DEFS.forEach(def => {
    const card = document.createElement('div');
    card.className = `case-card ${def.id === 'vip_case' ? 'rarity-legendary' : ''}`;

    const emblem = document.createElement('div');
    emblem.className = 'emblem-box';
    emblem.innerHTML = CASE_EMBLEMS[def.id] || CASE_EMBLEMS.style_case;

    const title = document.createElement('div');
    title.className = 'case-title';
    title.textContent = def.name;

    const desc = document.createElement('div');
    desc.className = 'case-desc';
    desc.textContent = def.desc;

    const hint = document.createElement('div');
    hint.className = 'case-rarity-hint';
    hint.textContent = def.rarityHint;

    const priceRow = document.createElement('div');
    priceRow.className = 'case-price-row';

    const buyBtn = document.createElement('button');
    buyBtn.type = 'button';
    buyBtn.className = 'case-buy-btn';
    buyBtn.textContent = `Открыть за ${formatCoin(def.priceTreb)} TREB Coin`;
    buyBtn.disabled = isOpeningCase;
    buyBtn.addEventListener('click', () => triggerOpenCase(def.id));

    priceRow.appendChild(buyBtn);
    card.append(emblem, title, desc, hint, priceRow);
    container.appendChild(card);
  });
}

async function triggerOpenCase(caseId) {
  if (isOpeningCase) return;
  const def = CASE_DEFS.find(c => c.id === caseId);
  if (!def) return;

  const balance = Number(state.profile?.coins || 0);
  if (balance < def.priceTreb) {
    showToast(`Недостаточно TREB Coin. Нужно ${formatCoin(def.priceTreb)}.`, 'error');
    return;
  }

  isOpeningCase = true;
  renderCasesList();

  const rouletteWrap = el('case-roulette-wrap');
  const rouletteTrack = el('case-roulette-track');
  const resultBox = el('case-result-box');

  if (resultBox) resultBox.classList.add('hidden');
  if (rouletteWrap && rouletteTrack) {
    rouletteTrack.innerHTML = '';
    const catalogPool = Object.values(shopItemsMap)
      .filter(it => caseId === 'vip_case' ? ['epic', 'legendary'].includes(it.rarity) : it.case_id === caseId)
      .map(it => it.key);
    const sourcePool = catalogPool.length ? catalogPool : def.pool;

    for (let i = 0; i < 24; i++) {
      const k = sourcePool[i % sourcePool.length];
      const node = document.createElement('div');
      node.className = 'roulette-item';
      const em = document.createElement('div');
      em.className = 'roulette-emblem';
      em.innerHTML = getItemEmblem(k);
      node.appendChild(em);
      rouletteTrack.appendChild(node);
    }
    rouletteTrack.style.transition = 'none';
    rouletteTrack.style.transform = 'translateX(0px)';
    rouletteWrap.classList.remove('hidden');
  }

  try {
    const { data, error } = await sb.rpc('open_case', {
      p_case_id: caseId,
      p_currency: 'treb'
    });
    if (error) throw error;

    const itemKey = data?.item_key || data?.key || def.pool[0];
    const meta = resolveShopItem(itemKey);
    const itemName = data?.name || meta.name || itemKey;
    const itemType = data?.item_type || meta.item_type || 'gift';
    const rarity = data?.rarity || meta.rarity || 'rare';
    const isDuplicate = Boolean(data?.duplicate);
    const refund = Number(data?.refund || 0);

    if (rouletteTrack) {
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      rouletteTrack.style.transition = 'transform 2.4s cubic-bezier(0.14, 0.85, 0.22, 1)';
      rouletteTrack.style.transform = 'translateX(-1120px)';
      await new Promise(r => setTimeout(r, 2450));
    }

    if (resultBox) {
      resultBox.className = `case-result-box ${getRarityClass(rarity)}`;
      resultBox.innerHTML = '';

      const resEm = document.createElement('div');
      resEm.className = 'case-result-emblem';
      resEm.innerHTML = getItemEmblem(itemKey, itemType);

      const resRarity = document.createElement('div');
      resRarity.className = 'case-result-rarity';
      resRarity.textContent = getRarityLabel(rarity);

      const resTitle = document.createElement('div');
      resTitle.className = 'case-result-title';
      resTitle.textContent = itemName;

      const resSub = document.createElement('div');
      resSub.className = 'case-result-sub';
      resSub.textContent = isDuplicate
        ? `Дубликат: возврат ${formatCoin(refund)} TREB Coin`
        : 'Предмет добавлен в инвентарь';

      resultBox.append(resEm, resRarity, resTitle, resSub);
      resultBox.classList.remove('hidden');
    }

    if (typeof refreshBalances === 'function') await refreshBalances();
    await loadCasesData();
    showToast(
      isDuplicate
        ? `Дубликат! Возвращено ${formatCoin(refund)} TREB Coin`
        : `Выпал предмет: ${itemName}`,
      'success'
    );
  } catch (e) {
    if (rouletteWrap) rouletteWrap.classList.add('hidden');
    showToast(e?.message || 'Не удалось открыть кейс', 'error');
  } finally {
    isOpeningCase = false;
    renderCasesList();
  }
}

async function equipCosmeticItem(itemType, itemKey) {
  try {
    const { error } = await sb.rpc('equip_cosmetic', {
      p_item_type: itemType,
      p_item_key: itemKey
    });
    if (error) throw error;
    if (typeof loadMyProfile === 'function') await loadMyProfile();
    if (typeof applyActiveAppSkin === 'function') applyActiveAppSkin();
    await loadCasesData();
    renderInventoryList();
    showToast('Оформление применено', 'success');
  } catch (e) {
    showToast(e?.message || 'Не удалось применить предмет', 'error');
  }
}

function renderInventoryList() {
  const container = el('inventory-list');
  if (!container) return;
  container.innerHTML = '';
  container.className = 'inv-grid';

  const unsentGifts = myGifts.filter(g => !g.is_sent);

  if (!myInventory.length && !unsentGifts.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = 'Инвентарь пока пуст. Откройте любой кейс за TREB Coin.';
    container.appendChild(empty);
    return;
  }

  myInventory.forEach(row => {
    const key = row.item_key;
    const meta = resolveShopItem(key);
    const type = meta.item_type || 'style';
    const name = meta.name || key;
    const rarity = meta.rarity || 'common';

    const card = document.createElement('div');
    card.className = `inv-card ${getRarityClass(rarity)}`;

    const em = document.createElement('div');
    em.className = 'inv-emblem';
    em.innerHTML = getItemEmblem(key, type);

    const title = document.createElement('div');
    title.className = 'inv-title';
    title.textContent = name;

    const metaEl = document.createElement('div');
    metaEl.className = 'inv-meta';
    metaEl.textContent = getRarityLabel(rarity);

    card.append(em, title, metaEl);

    if (type === 'theme' || type === 'skin' || type === 'frame' || type === 'style') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ghost-btn inv-action-btn';
      btn.textContent = 'Надеть';
      btn.addEventListener('click', () => equipCosmeticItem(type, meta.theme_key || key));
      card.appendChild(btn);
    }

    container.appendChild(card);
  });

  unsentGifts.forEach(g => {
    const key = g.item_key;
    const meta = resolveShopItem(key);
    const name = meta.name || key;
    const rarity = meta.rarity || 'common';

    const card = document.createElement('div');
    card.className = `inv-card ${getRarityClass(rarity)}`;

    const em = document.createElement('div');
    em.className = 'inv-emblem';
    em.innerHTML = getItemEmblem(key, 'gift');

    const title = document.createElement('div');
    title.className = 'inv-title';
    title.textContent = name;

    const metaEl = document.createElement('div');
    metaEl.className = 'inv-meta';
    metaEl.textContent = `Подарок · ${getRarityLabel(rarity)}`;

    card.append(em, title, metaEl);
    container.appendChild(card);
  });
}

async function ensureDmRoomForGift(receiverId) {
  if (state.currentRoomId) {
    const room = (state.rooms || []).find(r => r.id === state.currentRoomId);
    if (room && room.type === 'dm' && getOtherMemberId(room) === receiverId) {
      return room.id;
    }
  }
  const existing = (state.rooms || []).find(r => r.type === 'dm' && getOtherMemberId(r) === receiverId);
  if (existing) return existing.id;

  const { data: createdRoom, error } = await sb
    .from('rooms')
    .insert({ type: 'dm', created_by: state.user.id })
    .select('id')
    .single();
  if (error || !createdRoom) return null;

  await sb.from('room_members').insert([
    { room_id: createdRoom.id, user_id: state.user.id, role: 'member' },
    { room_id: createdRoom.id, user_id: receiverId, role: 'member' }
  ]);
  return createdRoom.id;
}

async function renderGiftsPanel(targetUserId, targetDisplayName = 'пользователю') {
  const container = el('gift-panel-list') || el('gifts-list');
  if (!container) return;
  await loadCasesData();

  container.innerHTML = '';
  const giftItems = myGifts.filter(g => !g.is_sent);

  if (!giftItems.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = 'Нет подарков в инвентаре. Откройте «Кейс «Подарки»» за TREB Coin.';
    container.appendChild(empty);
    return;
  }

  giftItems.forEach(item => {
    const key = item.item_key;
    const meta = resolveShopItem(key);
    const name = meta.name || key;
    const rarity = meta.rarity || 'common';

    const card = document.createElement('div');
    card.className = `inv-card ${getRarityClass(rarity)}`;

    const em = document.createElement('div');
    em.className = 'inv-emblem';
    em.innerHTML = getItemEmblem(key, 'gift');

    const title = document.createElement('div');
    title.className = 'inv-title';
    title.textContent = name;

    const metaEl = document.createElement('div');
    metaEl.className = 'inv-meta';
    metaEl.textContent = getRarityLabel(rarity);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'primary-btn inv-action-btn';
    btn.textContent = 'Подарить';

    btn.addEventListener('click', async () => {
      const noteInput = el('gift-note-input');
      const noteText = noteInput ? noteInput.value.trim() : '';
      btn.disabled = true;
      try {
        const { error } = await sb.rpc('send_gift', {
          p_gift_id: item.id,
          p_receiver_id: targetUserId,
          p_note: noteText
        });
        if (error) throw error;

        const roomId = await ensureDmRoomForGift(targetUserId);
        if (roomId) {
          const payload = JSON.stringify({
            item_key: key,
            item_name: name,
            rarity,
            note: noteText
          });
          await sb.from('messages').insert({
            room_id: roomId,
            sender_id: state.user.id,
            msg_type: 'gift',
            content: payload
          });
          if (state.currentRoomId === roomId && typeof loadMessages === 'function') {
            await loadMessages(roomId);
          }
        }

        if (noteInput) noteInput.value = '';
        await loadCasesData();
        renderGiftsPanel(targetUserId, targetDisplayName);
        if (typeof closeModal === 'function') closeModal('gift-modal');
        showToast(`Подарок «${name}» отправлен ${targetDisplayName}`, 'success');
      } catch (e) {
        btn.disabled = false;
        showToast(e?.message || 'Не удалось отправить подарок', 'error');
      }
    });

    card.append(em, title, metaEl, btn);
    container.appendChild(card);
  });
}

async function renderProfileGiftsShowcase(targetUserId, containerEl) {
  if (!containerEl || !targetUserId) return;
  containerEl.innerHTML = '';

  try {
    await ensureShopCatalog();
    const { data, error } = await sb
      .from('user_gifts')
      .select('*')
      .eq('owner_id', targetUserId)
      .limit(12);

    if (error || !Array.isArray(data) || !data.length) return;

    const section = document.createElement('div');
    section.className = 'profile-gifts-section';

    const header = document.createElement('div');
    header.className = 'profile-gifts-header';
    header.textContent = `Подарки · ${data.length}`;

    const grid = document.createElement('div');
    grid.className = 'profile-gifts-row';

    data.forEach(g => {
      const key = g.item_key || '';
      const meta = resolveShopItem(key);
      const name = meta.name || key || 'Подарок';
      const rarity = meta.rarity || 'common';
      const note = g.note || '';

      const chip = document.createElement('div');
      chip.className = `profile-gift-chip ${getRarityClass(rarity)}`;
      chip.title = note ? `${name}: ${note}` : name;

      const em = document.createElement('div');
      em.className = 'chip-emblem';
      em.innerHTML = getItemEmblem(key, 'gift');

      const label = document.createElement('span');
      label.className = 'chip-label';
      label.textContent = name;

      chip.append(em, label);
      grid.appendChild(chip);
    });

    section.append(header, grid);
    containerEl.appendChild(section);
  } catch (e) {
    console.warn(e);
  }
}

document.addEventListener('click', e => {
  const tabBtn = e.target.closest('[data-cases-tab]');
  if (tabBtn) switchCasesTab(tabBtn.dataset.casesTab);
});
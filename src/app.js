// ============================================================
// SOUND SYSTEM (Web Audio API — no external files)
// ============================================================
let _audioCtx = null;
function _getAudioCtx() {
  if (!_audioCtx) {
    try { _audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) {}
  }
  return _audioCtx;
}
function _tone(freq, type, dur, vol = 0.25, delay = 0) {
  try {
    const ctx = _getAudioCtx(); if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.05);
  } catch(e) {}
}
function _whoosh(dur = 0.35) {
  try {
    const ctx = _getAudioCtx(); if (!ctx) return;
    const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = 900; flt.Q.value = 0.5;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.28, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(flt); flt.connect(gain); gain.connect(ctx.destination); src.start();
  } catch(e) {}
}
function soundPackOpen()    { _whoosh(0.4); _tone(300,'sine',0.2,0.18,0.2); _tone(500,'sine',0.2,0.18,0.37); }
function soundCardFlip()    { _tone(680,'square',0.04,0.07); }
function soundLegendary()   { [523,659,784,1047].forEach((f,i) => _tone(f,'sine',0.38,0.28,i*0.13)); _tone(1047,'triangle',0.75,0.22,0.55); }
function soundEpic()        { [440,554,659].forEach((f,i) => _tone(f,'sine',0.28,0.24,i*0.1)); }
function soundCoin()        { _tone(880,'sine',0.12,0.22); _tone(1100,'sine',0.1,0.16,0.1); }
function soundBuy()         { _tone(440,'sine',0.1,0.2); _tone(550,'sine',0.1,0.2,0.1); }
function soundError()       { _tone(160,'sawtooth',0.15,0.2); }
function soundTradeAccept() { [330,415,523,659].forEach((f,i) => _tone(f,'sine',0.25,0.25,i*0.1)); }

// ============================================================
// CONFETTI
// ============================================================
function launchConfetti(dur = 2600) {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:9998;';
  canvas.width = window.innerWidth; canvas.height = window.innerHeight;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) { canvas.remove(); return; }
  const colors = ['#FFD700','#FF6B35','#9B59B6','#3498DB','#00D4AA','#FF2D78','#2ecc71','#fff'];
  const pieces = Array.from({length: 110}, () => ({
    x: Math.random() * canvas.width, y: -20 - Math.random() * 80,
    vx: (Math.random() - 0.5) * 6, vy: Math.random() * 3 + 2,
    rot: Math.random() * 360, rotV: (Math.random() - 0.5) * 9,
    w: Math.random() * 11 + 6, h: Math.random() * 5 + 3,
    color: colors[Math.floor(Math.random() * colors.length)], alpha: 1
  }));
  const start = performance.now();
  function frame(now) {
    const el = now - start;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const fadeAt = dur * 0.55;
    pieces.forEach(p => {
      p.x += p.vx; p.vy += 0.07; p.y += p.vy; p.rot += p.rotV;
      if (el > fadeAt) p.alpha = Math.max(0, 1 - (el - fadeAt) / (dur - fadeAt));
      ctx.save(); ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y); ctx.rotate(p.rot * Math.PI / 180);
      ctx.fillStyle = p.color; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    if (el < dur) requestAnimationFrame(frame); else canvas.remove();
  }
  requestAnimationFrame(frame);
}

// ============================================================
// LEGENDARY CELEBRATION
// ============================================================
function showLegendaryCelebration(name) {
  soundLegendary();
  launchConfetti(3000);
  const el = document.createElement('div');
  el.id = 'legendary-flash';
  el.innerHTML = `<div class="legendary-flash-content">
    <div class="legendary-flash-title">🔥 LEGENDARY! 🔥</div>
    <div class="legendary-flash-name">${name}</div>
  </div>`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2400);
}

// Player roster and reference data live in src/data/roster.js and
// src/data/reference.js (classic scripts, loaded before app.js).

// ============================================================
// NATION FLAGS (render-time derivation)
// ============================================================
// Flag glyphs are never stored in source or save data; they are built from
// ASCII codes at render time. Unknown or legacy stored nations render as-is.
function nationFlag(nation) {
  const code = NATION_FLAG_CODES[nation];
  if (!code) return '';
  const chars = [...code];
  if (code.length === 2) {
    return String.fromCodePoint(...chars.map((c) => 0x1F1E6 + c.charCodeAt(0) - 65));
  }
  return String.fromCodePoint(0x1F3F4, ...chars.map((c) => 0xE0000 + c.charCodeAt(0)), 0xE007F);
}

function nationDisplay(nation) {
  if (typeof nation !== 'string' || nation === '') return nation;
  const flag = nationFlag(nation);
  return flag ? `${flag} ${nation}` : nation;
}

// Legacy random identity fallback (normalization of corrupt v1 saves only).
function randName() {
  return FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)] + ' ' +
         LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)];
}

function deriveOverall(stats, position) {
  const weights = OVR_WEIGHTS[position];
  let sum = 0;
  for (const [stat, weight] of Object.entries(weights)) sum += weight * stats[stat];
  return Math.round(sum);
}

function rarityForOverall(overall) {
  if (overall >= 85) return 'legendary';
  if (overall >= 75) return 'epic';
  if (overall >= 65) return 'rare';
  return 'common';
}

// Piecewise-linear monotonic price through the legacy rarity price bands:
// common 50-64 -> 1,000-15,000 | rare 65-74 -> 15,000-80,000 | epic 75-84 -> 80,000-500,000 | legendary 85-99 -> 500,000-2,000,000.
function basePriceFor(overall) {
  const band = (lo, hi, priceLo, priceHi) =>
    Math.round(priceLo + (priceHi - priceLo) * (overall - lo) / (hi - lo));
  if (overall >= 85) return band(85, 99, 500000, 2000000);
  if (overall >= 75) return band(75, 84, 80000, 500000);
  if (overall >= 65) return band(65, 74, 15000, 80000);
  return band(50, 64, 1000, 15000);
}

function templateEmoji(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash + name.charCodeAt(i) * 31) | 0;
  return PLAYER_EMOJIS[Math.abs(hash) % PLAYER_EMOJIS.length];
}

const TEMPLATES = PLAYER_TEMPLATES.map((t) => {
  const overall = deriveOverall(t, t.position);
  return {
    ...t,
    overall,
    rarity: rarityForOverall(overall),
    basePrice: basePriceFor(overall),
    emoji: templateEmoji(t.name)
  };
});

// Shuffled deal decks per rarity tier: consecutive draws cover the whole tier
// before repeating, so generated batches stay varied.
const templateDecks = {};
function shuffleTemplates(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
function pickTemplate(rarity) {
  let deck = templateDecks[rarity];
  if (!deck || deck.index >= deck.list.length) {
    deck = templateDecks[rarity] = { list: shuffleTemplates(TEMPLATES.filter((t) => t.rarity === rarity)), index: 0 };
  }
  const template = deck.list[deck.index++];
  if (template) return template;
  return TEMPLATES[Math.floor(Math.random() * TEMPLATES.length)];
}

function generatePlayer(id, rarityOverride) {
  const rarityRoll = Math.random();
  let rarity = rarityOverride;
  if (!rarity) {
    if (rarityRoll < 0.05) rarity = 'legendary';
    else if (rarityRoll < 0.18) rarity = 'epic';
    else if (rarityRoll < 0.42) rarity = 'rare';
    else rarity = 'common';
  }

  const t = pickTemplate(rarity);

  return {
    id,
    name: t.name,
    club: t.club,
    nation: t.nation,
    position: t.position,
    emoji: t.emoji,
    rarity: t.rarity,
    overall: t.overall,
    pace: t.pace, shooting: t.shooting, passing: t.passing, dribbling: t.dribbling, defense: t.defense,
    basePrice: t.basePrice,
    currentPrice: t.basePrice,
    priceHistory: [t.basePrice],
    listed: false,
    listPrice: 0
  };
}

// ============================================================
// GAME STATE
// ============================================================
function createInitialState() {
  return {
    coins: 1000000,
    collection: [],
    teams: [],
    nextTeamId: 1,
    market: [],
    nextId: 1,
    bots: [],
    selectedBot: 0,
    yourTradeCards: [],
    botTradeCards: [],
    sellCardId: null,
    collectionFilter: 'all',
    collectionSort: 'overall',
    packsOpened: 0,
    marketBuys: 0,
    tradesAccepted: 0
  };
}

let state = createInitialState();

const SAVE_KEY = 'futcard-save-v1';
const VALID_COLLECTION_FILTERS = new Set(['all', 'legendary', 'epic', 'rare', 'common']);
const VALID_COLLECTION_SORTS = new Set(['overall', 'rarity', 'price']);

let pendingPackCards = [];
let recoveredPackCards = 0;
let storageAvailable;
let storageErrorShown = false;
let resettingGame = false;

function hasStorageAccess() {
  if (typeof storageAvailable === 'boolean') return storageAvailable;

  try {
    const testKey = '__futcard_storage_test__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    storageAvailable = true;
  } catch {
    storageAvailable = false;
  }

  return storageAvailable;
}

const CUSTOM_CARD_FEE = 250000;
const CUSTOM_STATS = ['pace', 'shooting', 'passing', 'dribbling', 'defense'];
const CUSTOM_IMAGE_LIMIT = 300000;
const CUSTOM_ART_TOTAL_LIMIT = 1500000;

function validCustomArtwork(value) {
  return typeof value === 'string' && value.length <= CUSTOM_IMAGE_LIMIT &&
    /^data:image\/(?:png|jpeg|webp);base64,(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value) &&
    value.length > value.indexOf(',') + 1;
}

function validateCustomCard(input) {
  if (!input || typeof input !== 'object') return { ok: false, error: 'Invalid card' };
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (!name || name.length > 40 || /[<>\x00-\x1f\x7f]/.test(name)) return { ok: false, error: 'Invalid name' };
  if (!Object.prototype.hasOwnProperty.call(OVR_WEIGHTS, input.position)) return { ok: false, error: 'Invalid position' };
  if (CUSTOM_STATS.some((key) => !Number.isInteger(input[key]) || input[key] < 50 || input[key] > 85) ||
      CUSTOM_STATS.reduce((sum, key) => sum + input[key], 0) > 400) return { ok: false, error: 'Invalid stats' };
  if (input.artwork != null && !validCustomArtwork(input.artwork)) return { ok: false, error: 'Invalid artwork' };
  return { ok: true, name };
}

// Persist the candidate before publishing it to in-memory state.
function createCustomCard(input) {
  const validation = validateCustomCard(input);
  if (!validation.ok) return validation;
  if (state.coins < CUSTOM_CARD_FEE) return { ok: false, error: 'Insufficient coins' };
  const cards = [...state.collection, ...state.market, ...state.bots.flatMap((bot) => bot.cards), ...pendingPackCards];
  const artTotal = cards.reduce((sum, card) => sum + (validCustomArtwork(card.artwork) ? card.artwork.length : 0), 0);
  if (artTotal + (input.artwork?.length || 0) > CUSTOM_ART_TOTAL_LIMIT) return { ok: false, error: 'Artwork limit exceeded' };
  const id = Math.max(1, state.nextId, ...cards.map((card) => (Number.isSafeInteger(card.id) ? card.id + 1 : 1)));
  if (!Number.isSafeInteger(id) || !Number.isSafeInteger(id + 1)) return { ok: false, error: 'No card IDs available' };
  const stats = Object.fromEntries(CUSTOM_STATS.map((key) => [key, input[key]]));
  const overall = deriveOverall(stats, input.position);
  const basePrice = basePriceFor(overall);
  const card = { id, name: validation.name, club: 'Custom', nation: '', position: input.position,
    emoji: templateEmoji(validation.name), rarity: rarityForOverall(overall), overall, ...stats,
    basePrice, currentPrice: basePrice, priceHistory: [basePrice], listed: false, listPrice: 0,
    custom: true, ...(input.artwork ? { artwork: input.artwork } : {}) };
  const candidate = { ...buildSaveData(), coins: state.coins - CUSTOM_CARD_FEE,
    collection: [...state.collection, card], nextId: id + 1 };
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(candidate));
  } catch {
    return { ok: false, error: 'Could not save card' };
  }
  state.coins = candidate.coins;
  state.collection = candidate.collection;
  state.nextId = candidate.nextId;
  return { ok: true, card };
}

function normalizeCard(card) {
  if (!card || typeof card !== 'object') return null;

  const priceHistory = Array.isArray(card.priceHistory)
    ? card.priceHistory.filter((price) => Number.isFinite(price)).slice(-20)
    : [];
  const basePrice = Number.isFinite(card.basePrice) ? Math.round(card.basePrice) : 1000;
  const currentPrice = Number.isFinite(card.currentPrice) ? Math.round(card.currentPrice) : basePrice;

  return {
    id: Number.isInteger(card.id) ? card.id : 0,
    name: typeof card.name === 'string' ? card.name : randName(),
    club: typeof card.club === 'string' ? card.club : CLUBS[0],
    nation: typeof card.nation === 'string' ? card.nation : NATIONS[0],
    position: typeof card.position === 'string' ? card.position : 'CM',
    emoji: typeof card.emoji === 'string' ? card.emoji : PLAYER_EMOJIS[0],
    rarity: ['legendary', 'epic', 'rare', 'common'].includes(card.rarity) ? card.rarity : 'common',
    overall: Number.isFinite(card.overall) ? Math.round(card.overall) : 50,
    pace: Number.isFinite(card.pace) ? Math.round(card.pace) : 50,
    shooting: Number.isFinite(card.shooting) ? Math.round(card.shooting) : 50,
    passing: Number.isFinite(card.passing) ? Math.round(card.passing) : 50,
    dribbling: Number.isFinite(card.dribbling) ? Math.round(card.dribbling) : 50,
    defense: Number.isFinite(card.defense) ? Math.round(card.defense) : 50,
    basePrice,
    currentPrice,
    priceHistory: priceHistory.length > 0 ? priceHistory : [currentPrice],
    listed: Boolean(card.listed),
    listPrice: Number.isFinite(card.listPrice) ? Math.max(0, Math.round(card.listPrice)) : 0,
    ...(card.custom === true ? { custom: true, ...(validCustomArtwork(card.artwork) ? { artwork: card.artwork } : {}) } : {})
  };
}

function normalizeBot(bot, index) {
  if (!bot || typeof bot !== 'object') return null;

  return {
    id: Number.isInteger(bot.id) ? bot.id : index,
    name: typeof bot.name === 'string' ? bot.name : `Bot ${index + 1}`,
    emoji: typeof bot.emoji === 'string' ? bot.emoji : '🤖',
    style: ['fair', 'greedy', 'generous', 'elite'].includes(bot.style) ? bot.style : 'fair',
    cards: Array.isArray(bot.cards) ? bot.cards.map(normalizeCard).filter(Boolean) : []
  };
}

function buildSaveData() {
  return {
    version: 2,
    teams: state.teams,
    nextTeamId: state.nextTeamId,
    coins: state.coins,
    collection: state.collection,
    market: state.market,
    nextId: state.nextId,
    bots: state.bots,
    selectedBot: state.selectedBot,
    collectionFilter: state.collectionFilter,
    collectionSort: state.collectionSort,
    packsOpened: state.packsOpened || 0,
    marketBuys: state.marketBuys || 0,
    tradesAccepted: state.tradesAccepted || 0,
    pendingPackCards
  };
}

function saveState() {
  if (resettingGame || !hasStorageAccess()) return false;

  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(buildSaveData()));
    storageErrorShown = false;
    return true;
  } catch (error) {
    console.error('Failed to save FutCard state.', error);
    if (!storageErrorShown && document.getElementById('toast-container')) {
      showToast('⚠ Could not save progress in this browser session.', 'warning');
      storageErrorShown = true;
    }
    return false;
  }
}

function loadState() {
  if (!hasStorageAccess()) return false;

  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return false;

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return false;

    const nextState = createInitialState();
    nextState.coins = Number.isFinite(parsed.coins) ? Math.max(0, Math.round(parsed.coins)) : nextState.coins;
    nextState.collection = Array.isArray(parsed.collection) ? parsed.collection.map(normalizeCard).filter(Boolean) : [];
    nextState.market = Array.isArray(parsed.market) ? parsed.market.map(normalizeCard).filter(Boolean) : [];
    nextState.bots = Array.isArray(parsed.bots) ? parsed.bots.map(normalizeBot).filter(Boolean) : [];
    nextState.nextId = Number.isInteger(parsed.nextId) ? parsed.nextId : nextState.nextId;
    nextState.selectedBot = Number.isInteger(parsed.selectedBot) ? parsed.selectedBot : nextState.selectedBot;
    nextState.collectionFilter = VALID_COLLECTION_FILTERS.has(parsed.collectionFilter)
      ? parsed.collectionFilter
      : nextState.collectionFilter;
    nextState.collectionSort = VALID_COLLECTION_SORTS.has(parsed.collectionSort)
      ? parsed.collectionSort
      : nextState.collectionSort;
    nextState.packsOpened = Number.isFinite(parsed.packsOpened) ? Math.max(0, Math.round(parsed.packsOpened)) : 0;
    nextState.marketBuys = Number.isFinite(parsed.marketBuys) ? Math.max(0, Math.round(parsed.marketBuys)) : 0;
    nextState.tradesAccepted = Number.isFinite(parsed.tradesAccepted) ? Math.max(0, Math.round(parsed.tradesAccepted)) : 0;

    const recovered = Array.isArray(parsed.pendingPackCards)
      ? parsed.pendingPackCards.map(normalizeCard).filter(Boolean)
      : [];

    recoveredPackCards = recovered.length;
    if (recovered.length > 0) {
      nextState.collection.push(...recovered);
    }

    const allCards = [
      ...nextState.collection,
      ...nextState.market,
      ...nextState.bots.flatMap((bot) => bot.cards)
    ];
    let artworkBudget = CUSTOM_ART_TOTAL_LIMIT;
    for (const card of allCards) {
      if (card.artwork) {
        if (card.artwork.length > artworkBudget) delete card.artwork;
        else artworkBudget -= card.artwork.length;
      }
    }
    const maxCardId = allCards.reduce((maxId, card) => Math.max(maxId, card.id || 0), 0);
    nextState.nextId = Math.max(nextState.nextId, maxCardId + 1);
    nextState.selectedBot = Math.min(nextState.selectedBot, Math.max(0, nextState.bots.length - 1));

    nextState.teams = Array.isArray(parsed.teams) && typeof TeamsModel !== 'undefined'
      ? parsed.teams.map((team) => TeamsModel.normalize(team, nextState.collection)).filter(Boolean)
      : [];
    const seenTeamIds = new Set();
    nextState.teams = nextState.teams.filter((team) => {
      if (seenTeamIds.has(team.id)) return false;
      seenTeamIds.add(team.id);
      return true;
    });
    nextState.nextTeamId = Math.max(Number.isInteger(parsed.nextTeamId) ? parsed.nextTeamId : 1,
      ...nextState.teams.map((team) => team.id + 1), 1);
    state = nextState;

    if (!Array.isArray(parsed.market)) {
      generateMarket();
    }

    if (!Array.isArray(parsed.bots)) {
      generateBots();
    }

    pendingPackCards = [];
    return true;
  } catch (error) {
    console.error('Failed to load FutCard save.', error);
    return false;
  }
}

function resetGame() {
  document.getElementById('new-game-modal').classList.add('show');
}

function confirmNewGame() {
  if (hasStorageAccess()) {
    window.localStorage.removeItem(SAVE_KEY);
  }
  // Do not let the unload autosave restore the just-deleted save.
  resettingGame = true;
  window.location.reload();
}

function closeNewGameModal() {
  document.getElementById('new-game-modal').classList.remove('show');
}

function generateMarket() {
  const count = 120;
  state.market = [];
  for (let i = 0; i < count; i++) {
    const p = generatePlayer(state.nextId++, null);
    p.listed = true;
    p.listPrice = p.currentPrice;
    state.market.push(p);
  }
}

function generateBots() {
  const botNames = [
    { name: 'TraderBot Alpha', emoji: '🤖', style: 'fair' },
    { name: 'GreedyBot', emoji: '💰', style: 'greedy' },
    { name: 'DealBot', emoji: '🤝', style: 'generous' },
    { name: 'EliteBot', emoji: '👑', style: 'elite' }
  ];
  state.bots = botNames.map((b, i) => {
    const cards = [];
    const rarityPool = b.style === 'elite'
      ? ['legendary','legendary','epic','epic','rare']
      : ['epic','rare','rare','common','common'];
    for (let j = 0; j < 20; j++) {
      const rarity = rarityPool[Math.floor(Math.random() * rarityPool.length)];
      cards.push(generatePlayer(state.nextId++, rarity));
    }
    return { ...b, id: i, cards };
  });
}

function giveStarterCards() {
  for (let i = 0; i < 10; i++) {
    const rarity = i < 2 ? 'rare' : 'common';
    state.collection.push(generatePlayer(state.nextId++, rarity));
  }
}

// ============================================================
// PRICE FLUCTUATION
// ============================================================
function fluctuatePrices() {
  const fluctuate = (card) => {
    const change = (Math.random() - 0.48) * 0.08;
    card.currentPrice = Math.max(100, Math.round(card.currentPrice * (1 + change)));
    card.priceHistory.push(card.currentPrice);
    if (card.priceHistory.length > 20) card.priceHistory.shift();
    if (card.listed) card.listPrice = card.currentPrice;
  };
  state.market.forEach(fluctuate);
  state.bots.forEach((b) => b.cards.forEach(fluctuate));
  state.collection.forEach(fluctuate);
  renderPriceTicker();
  if (document.getElementById('page-market').classList.contains('active')) renderMarket();
  if (document.getElementById('page-dashboard').classList.contains('active')) renderDashboard();
  saveState();
}

// ============================================================
// RENDER HELPERS
// ============================================================
function formatCoins(n) {
  if (n >= 1000000) return (n / 1000000).toFixed(2) + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
  return n.toLocaleString();
}

function updateCoinsDisplay() {
  const numEl = document.getElementById('coins-display');
  numEl.textContent = formatCoins(state.coins);
  const parent = numEl.parentElement;
  parent.classList.remove('coins-flash');
  void parent.offsetWidth;
  parent.classList.add('coins-flash');
}

function rarityColor(r) {
  return { legendary: '#FF6B35', epic: '#9B59B6', rare: '#3498DB', common: '#95A5A6' }[r];
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function buildCardHTML(card, options = {}) {
  const { showBuy, showSell, onClick, collectionAccess } = options;
  const priceChange = card.priceHistory.length > 1
    ? card.currentPrice - card.priceHistory[card.priceHistory.length - 2]
    : 0;
  const changeIcon = priceChange > 0 ? '▲' : priceChange < 0 ? '▼' : '—';
  const changeColor = priceChange > 0 ? '#2ecc71' : priceChange < 0 ? '#e74c3c' : '#888';
  const hasCustomArt = Boolean(card.custom && validCustomArtwork(card.artwork));

  return `
    <div class="card ${card.rarity}" onclick="${onClick || `showCardDetail(${card.id})`}" ${collectionAccess && card.custom ? 'tabindex="0" role="button" onkeydown="if(event.key === \'Enter\' || event.key === \' \') { event.preventDefault(); this.click(); }"' : ''} style="position:relative;">
      ${hasCustomArt ? `<img class="custom-card-art" src="${card.artwork}" alt="Artwork for ${escapeHTML(card.name)}" onerror="this.remove()">` : ''}
      <span class="card-rarity-badge">${card.rarity}</span>
      <div class="card-overall">${card.overall}${hasCustomArt ? '<span class="card-ovr-label">Game OVR</span>' : ''}</div>
      <div class="card-position">${card.position}</div>
      <div class="card-avatar" style="background:rgba(255,255,255,0.05);">${card.emoji}</div>
      <div class="card-name">${escapeHTML(card.name)}</div>
      <div class="card-club">${nationDisplay(card.nation)} ${card.club}</div>
      <div class="card-stats">
        <div class="stat-item"><span class="stat-label">PAC</span><span class="stat-val">${card.pace}</span></div>
        <div class="stat-item"><span class="stat-label">SHO</span><span class="stat-val">${card.shooting}</span></div>
        <div class="stat-item"><span class="stat-label">PAS</span><span class="stat-val">${card.passing}</span></div>
        <div class="stat-item"><span class="stat-label">DRI</span><span class="stat-val">${card.dribbling}</span></div>
        <div class="stat-item"><span class="stat-label">DEF</span><span class="stat-val">${card.defense}</span></div>
      </div>
      <div class="card-price">
        🪙 ${formatCoins(card.currentPrice)}
        <span style="color:${changeColor};font-size:0.6rem;"> ${changeIcon}</span>
      </div>
      ${showBuy ? `<button class="btn btn-gold btn-sm market-buy-btn" onclick="event.stopPropagation();buyCard(${card.id})">Buy 🪙${formatCoins(card.listPrice)}</button>` : ''}
      ${showSell && !card.custom ? `<button class="btn btn-primary btn-sm" style="margin-top:8px;width:100%;" onclick="event.stopPropagation();openSellModal(${card.id})">Sell</button>` : ''}
    </div>`;
}

function buildMiniCard(card, removeCallback) {
  return `
    <div class="mini-card ${card.rarity}" style="position:relative;">
      <button class="mini-card-remove" onclick="${removeCallback}">✕</button>
      <div class="mini-card-overall" style="color:${rarityColor(card.rarity)}">${card.overall}</div>
      <div class="mini-card-name">${escapeHTML(card.name.split(' ')[0])}</div>
      <div style="font-size:0.5rem;color:var(--muted)">${card.position}</div>
    </div>`;
}

// ============================================================
// PAGES
// ============================================================
function showPage(name) {
  if (name !== 'teams' && document.getElementById('page-teams')?.classList.contains('active')
      && typeof TeamsUI !== 'undefined' && !TeamsUI.canLeave()) return;
  document.querySelectorAll('.page').forEach((p) => p.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach((t) => t.classList.remove('active'));
  document.getElementById('page-' + name).classList.add('active');
  document.querySelectorAll('.nav-tab').forEach((tab) => {
    if (tab.dataset.page === name) tab.classList.add('active');
  });
  if (name === 'teams') TeamsUI.render();

  if (name === 'dashboard') renderDashboard();
  if (name === 'collection') renderCollection();
  if (name === 'market') renderMarket();
  if (name === 'trade') renderTrade();
}

// ============================================================
// DASHBOARD
// ============================================================
function renderDashboard() {
  const totalValue = state.collection.reduce((s, c) => s + c.currentPrice, 0);
  const byRarity = { legendary: 0, epic: 0, rare: 0, common: 0 };
  state.collection.forEach((c) => byRarity[c.rarity]++);

  document.getElementById('dashboard-stats').innerHTML = `
    <div class="stat-box">
      <div class="stat-box-val">${state.collection.length}</div>
      <div class="stat-box-label">Total Cards</div>
    </div>
    <div class="stat-box">
      <div class="stat-box-val" style="color:var(--gold);">${formatCoins(totalValue)}</div>
      <div class="stat-box-label">Collection Value</div>
    </div>
    <div class="stat-box">
      <div class="stat-box-val" style="color:var(--legendary);">${byRarity.legendary}</div>
      <div class="stat-box-label">🟠 Legendary</div>
    </div>
    <div class="stat-box">
      <div class="stat-box-val" style="color:var(--epic);">${byRarity.epic}</div>
      <div class="stat-box-label">🟣 Epic</div>
    </div>
    <div class="stat-box">
      <div class="stat-box-val" style="color:var(--rare);">${byRarity.rare}</div>
      <div class="stat-box-label">🔵 Rare</div>
    </div>
    <div class="stat-box">
      <div class="stat-box-val">${byRarity.common}</div>
      <div class="stat-box-label">⚪ Common</div>
    </div>
  `;

  const best = [...state.collection].sort((a, b) => b.overall - a.overall).slice(0, 5);
  const bestGrid = document.getElementById('best-cards-grid');
  if (best.length === 0) {
    bestGrid.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📦</div><div class="empty-state-text">Open some packs to get started!</div></div>';
  } else {
    bestGrid.innerHTML = best.map((c) => buildCardHTML(c, { showSell: true })).join('');
  }

  const hot = [...state.market].sort((a, b) => b.rarity.localeCompare(a.rarity)).slice(0, 5);
  document.getElementById('hot-listings-grid').innerHTML = hot.map((c) =>
    `<div class="market-card-wrap">${buildCardHTML(c, { showBuy: true })}</div>`
  ).join('');

  // Goals
  const goalsData = [
    { emoji: '🌟', title: 'Legendary Collector', desc: 'legendary cards', current: state.collection.filter(c => c.rarity === 'legendary').length, target: 5 },
    { emoji: '📦', title: 'Pack Addict', desc: 'packs opened', current: state.packsOpened || 0, target: 20 },
    { emoji: '🛒', title: 'Market Hunter', desc: 'market buys', current: state.marketBuys || 0, target: 10 },
    { emoji: '🤝', title: 'Deal Maker', desc: 'trades completed', current: state.tradesAccepted || 0, target: 5 },
  ];
  document.getElementById('dashboard-goals').innerHTML = goalsData.map(g => {
    const pct = Math.min(100, Math.round((g.current / g.target) * 100));
    const done = g.current >= g.target;
    return `<div class="goal-card">
      <div class="goal-card-title">${g.emoji} ${g.title}</div>
      <div class="goal-progress-bar"><div class="goal-progress-fill${done ? ' complete' : ''}" style="width:${pct}%"></div></div>
      <div class="goal-label">${Math.min(g.current, g.target)} / ${g.target} ${g.desc}${done ? ' \u2014 Done!' : ''}</div>
      ${done ? '<div class="goal-complete-badge">\u2705</div>' : ''}
    </div>`;
  }).join('');
}

// ============================================================
// PRICE TICKER
// ============================================================
function renderPriceTicker() {
  const featured = state.market
    .filter((c) => c.rarity === 'legendary' || c.rarity === 'epic')
    .slice(0, 10);
  document.getElementById('price-ticker').innerHTML = featured.map((c) => {
    const prev = c.priceHistory.length > 1 ? c.priceHistory[c.priceHistory.length - 2] : c.currentPrice;
    const change = ((c.currentPrice - prev) / prev * 100).toFixed(1);
    const cls = change > 0 ? 'up' : change < 0 ? 'down' : '';
    return `
      <div class="ticker-item">
        <span class="ticker-name">${escapeHTML(c.name.split(' ')[1] || c.name)}</span>
        <span class="ticker-price">🪙${formatCoins(c.currentPrice)}</span>
        <span class="ticker-change ${cls}">${change > 0 ? '+' : ''}${change}%</span>
      </div>`;
  }).join('');
}

// ============================================================
// COLLECTION
// ============================================================
function renderCollection() {
  let cards = [...state.collection];

  document.querySelectorAll('.rarity-filter-btn').forEach((button) => {
    button.className = 'rarity-filter-btn';
    if (button.dataset.rarity === state.collectionFilter) {
      button.classList.add('active-' + state.collectionFilter);
    }
  });

  if (state.collectionFilter !== 'all') {
    cards = cards.filter((c) => c.rarity === state.collectionFilter);
  }

  if (state.collectionSort === 'overall') cards.sort((a, b) => b.overall - a.overall);
  else if (state.collectionSort === 'rarity') {
    const order = { legendary: 0, epic: 1, rare: 2, common: 3 };
    cards.sort((a, b) => order[a.rarity] - order[b.rarity]);
  } else if (state.collectionSort === 'price') {
    cards.sort((a, b) => b.currentPrice - a.currentPrice);
  }

  document.getElementById('collection-count-label').textContent =
    `${cards.length} cards shown · Total: ${state.collection.length}`;

  const grid = document.getElementById('collection-grid');
  if (cards.length === 0) {
    grid.innerHTML = '<div class="empty-state"><div class="empty-state-icon">🃏</div><div class="empty-state-text">No cards here yet!</div></div>';
  } else {
    grid.innerHTML = cards.map((c) => buildCardHTML(c, { showSell: true, collectionAccess: true })).join('');
  }
}

function sortCollection(by) {
  state.collectionSort = by;
  renderCollection();
  saveState();
}

function filterCollection(rarity, btn) {
  state.collectionFilter = rarity;
  document.querySelectorAll('.rarity-filter-btn').forEach((b) => {
    b.className = 'rarity-filter-btn';
  });
  btn.classList.add('active-' + rarity);
  renderCollection();
  saveState();
}

// ============================================================
// PACKS
// ============================================================
const PACK_CONFIG = {
  bronze: {
    cost: 5000, count: 5, name: 'Bronze Pack',
    weights: { common: 75, rare: 20, epic: 5, legendary: 0 }
  },
  silver: {
    cost: 15000, count: 7, name: 'Silver Pack',
    weights: { common: 35, rare: 50, epic: 15, legendary: 0 }
  },
  gold: {
    cost: 35000, count: 8, name: 'Gold Pack',
    weights: { common: 10, rare: 50, epic: 30, legendary: 10 }
  },
  elite: {
    cost: 100000, count: 10, name: 'Elite Pack',
    weights: { common: 0, rare: 15, epic: 50, legendary: 35 }
  },
  ultimate: {
    cost: 250000, count: 12, name: 'Ultimate Pack',
    weights: { common: 0, rare: 10, epic: 45, legendary: 45 }
  }
};

function weightedRarity(weights) {
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  let roll = Math.random() * total;
  for (const [rarity, w] of Object.entries(weights)) {
    roll -= w;
    if (roll <= 0) return rarity;
  }
  return 'common';
}

function openPack(type) {
  const config = PACK_CONFIG[type];
  if (state.coins < config.cost) {
    showToast(`❌ Not enough coins! Need 🪙${formatCoins(config.cost)}`, 'error');
    return;
  }
  state.coins -= config.cost;
  state.packsOpened = (state.packsOpened || 0) + 1;
  updateCoinsDisplay();
  soundPackOpen();

  pendingPackCards = [];
  for (let i = 0; i < config.count; i++) {
    const rarity = weightedRarity(config.weights);
    pendingPackCards.push(generatePlayer(state.nextId++, rarity));
  }

  const overlay = document.getElementById('pack-overlay');
  const area = document.getElementById('pack-reveal-area');
  document.getElementById('pack-opening-title').textContent = `✨ ${config.name} Opened!`;
  area.innerHTML = pendingPackCards.map((c) => `
    <div class="pack-reveal-card" id="reveal-${c.id}">
      ${buildCardHTML(c, {})}
    </div>`).join('');

  overlay.classList.add('show');
  saveState();

  pendingPackCards.forEach((c, i) => {
    setTimeout(() => {
      document.getElementById('reveal-' + c.id)?.classList.add('revealed');
      soundCardFlip();
    }, i * 200 + 100);
  });

  const _legCards = pendingPackCards.filter(c => c.rarity === 'legendary');
  const _hasEpic = pendingPackCards.some(c => c.rarity === 'epic');
  const _revealEnd = pendingPackCards.length * 200 + 450;
  if (_legCards.length > 0) {
    setTimeout(() => showLegendaryCelebration(_legCards[0].name), _revealEnd);
  } else if (_hasEpic) {
    setTimeout(() => soundEpic(), _revealEnd);
  }
}

function closePack() {
  pendingPackCards.forEach((c) => state.collection.push(c));
  pendingPackCards = [];
  saveState();
  document.getElementById('pack-overlay').classList.remove('show');
  document.getElementById('pack-reveal-area').scrollTop = 0;
  showToast('✅ Cards added to your collection!', 'success');
  updateCoinsDisplay();
}

// ============================================================
// MARKET
// ============================================================
function renderMarket() {
  const search = document.getElementById('market-search').value.toLowerCase();
  const rarityFilter = document.getElementById('market-rarity-filter').value;
  const sort = document.getElementById('market-sort').value;
  const posFilter = document.getElementById('market-position-filter').value;

  let cards = state.market.filter((c) => c.listed);

  if (search) cards = cards.filter((c) => c.name.toLowerCase().includes(search) || c.club.toLowerCase().includes(search));
  if (rarityFilter !== 'all') cards = cards.filter((c) => c.rarity === rarityFilter);
  if (posFilter !== 'all') cards = cards.filter((c) => c.position === posFilter);

  if (sort === 'price-asc') cards.sort((a, b) => a.listPrice - b.listPrice);
  else if (sort === 'price-desc') cards.sort((a, b) => b.listPrice - a.listPrice);
  else if (sort === 'overall-desc') cards.sort((a, b) => b.overall - a.overall);

  const grid = document.getElementById('market-grid');
  if (cards.length === 0) {
    grid.innerHTML = '<div class="empty-state"><div class="empty-state-icon">🔍</div><div class="empty-state-text">No cards match your filters</div></div>';
  } else {
    grid.innerHTML = cards.map((c) => `
      <div class="market-card-wrap">
        ${buildCardHTML(c, { showBuy: true })}
      </div>`).join('');
  }
}

function buyCard(id) {
  const card = state.market.find((c) => c.id === id);
  if (!card) return;
  if (state.coins < card.listPrice) {
    showToast(`❌ Not enough coins! Need 🪙${formatCoins(card.listPrice)}`, 'error');
    return;
  }
  state.coins -= card.listPrice;
  state.market = state.market.filter((c) => c.id !== id);
  card.listed = false;
  state.collection.push(card);
  state.marketBuys = (state.marketBuys || 0) + 1;
  updateCoinsDisplay();
  soundBuy();
  showToast(`✅ Bought ${card.name} for 🪙${formatCoins(card.listPrice)}!`, 'success');
  renderMarket();
  const newCard = generatePlayer(state.nextId++, null);
  newCard.listed = true;
  newCard.listPrice = newCard.currentPrice;
  state.market.push(newCard);
  saveState();
}

// ============================================================
// SELL
// ============================================================
function openSellModal(id) {
  const card = state.collection.find((c) => c.id === id);
  if (!card || card.custom) return;
  state.sellCardId = id;
  document.getElementById('sell-modal-card-info').innerHTML = `
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:16px;padding:12px;background:var(--bg);border-radius:10px;">
      <div style="font-size:2rem;">${card.emoji}</div>
      <div>
        <div style="font-weight:800;">${escapeHTML(card.name)}</div>
        <div style="font-size:0.8rem;color:var(--muted);">${card.position} · ${card.club}</div>
        <div style="font-size:0.8rem;color:${rarityColor(card.rarity)};text-transform:uppercase;font-weight:700;">${card.rarity}</div>
      </div>
      <div style="margin-left:auto;font-size:1.5rem;font-weight:900;color:${rarityColor(card.rarity)}">${card.overall}</div>
    </div>`;
  document.getElementById('sell-suggested-price').textContent =
    `💡 Suggested price: 🪙${formatCoins(card.currentPrice)} (market value)`;
  document.getElementById('sell-price-input').value = card.currentPrice;
  document.getElementById('sell-modal').classList.add('show');
}

function closeSellModal() {
  document.getElementById('sell-modal').classList.remove('show');
  state.sellCardId = null;
}

// Keep ownership changes and team references in sync across sell/trade flows.
function removeCollectionCards(ids) {
  const removed = new Set(ids);
  state.collection = state.collection.filter((card) => !removed.has(card.id));
  state.teams.forEach((team) => {
    Object.keys(team.slots).forEach((slot) => {
      if (removed.has(team.slots[slot])) team.slots[slot] = null;
    });
  });
  if (typeof TeamsUI !== 'undefined') TeamsUI.reconcileDraft();
}

function confirmTeamCardRemoval(ids) {
  const used = state.teams.some((team) => Object.values(team.slots).some((id) => ids.includes(id)));
  return !used || window.confirm('These cards are used in saved teams. Continuing will clear their team positions.');
}

function confirmSell() {
  const price = parseInt(document.getElementById('sell-price-input').value);
  if (!price || price < 1) {
    showToast('❌ Enter a valid price', 'error');
    return;
  }
  const card = state.collection.find((c) => c.id === state.sellCardId);
  if (!card || card.custom) return;

  if (!confirmTeamCardRemoval([card.id])) return;
  removeCollectionCards([card.id]);
  card.listed = true;
  card.listPrice = price;
  state.market.push(card);
  saveState();

  if (Math.random() < 0.5) {
    setTimeout(() => {
      state.market = state.market.filter((c) => c.id !== card.id);
      state.coins += price;
      saveState();
      updateCoinsDisplay();
      soundCoin();
      showToast(`💰 ${card.name} sold for 🪙${formatCoins(price)}!`, 'success');
      if (document.getElementById('page-market').classList.contains('active')) renderMarket();
    }, 2000 + Math.random() * 3000);
    showToast('📋 Listed! A buyer is interested...', 'warning');
  } else {
    showToast(`📋 ${card.name} listed on market for 🪙${formatCoins(price)}`, 'success');
  }

  closeSellModal();
  if (document.getElementById('page-collection').classList.contains('active')) renderCollection();
  if (document.getElementById('page-market').classList.contains('active')) renderMarket();
}

// ============================================================
// TRADE
// ============================================================
function renderTrade() {
  document.getElementById('bot-select').innerHTML = state.bots.map((b, i) => `
    <div class="bot-chip ${state.selectedBot === i ? 'selected' : ''}" onclick="selectBot(${i})">
      ${b.emoji} ${b.name}
    </div>`).join('');

  renderBotCollection();
  updateTradeSlots();
}

function selectBot(i) {
  state.selectedBot = i;
  state.botTradeCards = [];
  renderTrade();
  saveState();
}

function renderBotCollection() {
  const bot = state.bots[state.selectedBot];
  document.getElementById('bot-collection-title').textContent = `${bot.emoji} ${bot.name}'s Collection`;
  document.getElementById('bot-trade-title').textContent = `${bot.emoji} ${bot.name}'s Offer`;
  document.getElementById('bot-collection-grid').innerHTML = bot.cards.map((c) =>
    buildCardHTML(c, { onClick: `addBotCardToTrade(${c.id})` })
  ).join('');
}

function addBotCardToTrade(id) {
  const bot = state.bots[state.selectedBot];
  const card = bot.cards.find((c) => c.id === id);
  if (!card) return;
  if (state.botTradeCards.find((c) => c.id === id)) {
    showToast('Already in trade!', 'warning');
    return;
  }
  if (state.botTradeCards.length >= 5) {
    showToast('Max 5 cards per trade', 'warning');
    return;
  }
  state.botTradeCards.push(card);
  updateTradeSlots();
  showToast(`Added ${card.name} to trade request`, 'success');
}

function openTradeSelector(side) {
  const modal = document.getElementById('trade-selector-modal');
  const grid = document.getElementById('trade-selector-grid');
  document.getElementById('trade-selector-title').textContent =
    side === 'yours' ? '📤 Select Your Cards to Offer' : '📥 Select Bot Cards to Request';

  if (side === 'yours') {
    const available = state.collection.filter((c) => !c.custom && !state.yourTradeCards.find((t) => t.id === c.id));
    grid.innerHTML = available.map((c) =>
      `<div onclick="addToTrade('yours',${c.id})">${buildCardHTML(c, {})}</div>`
    ).join('');
  } else {
    const bot = state.bots[state.selectedBot];
    const available = bot.cards.filter((c) => !state.botTradeCards.find((t) => t.id === c.id));
    grid.innerHTML = available.map((c) =>
      `<div onclick="addToTrade('bot',${c.id})">${buildCardHTML(c, {})}</div>`
    ).join('');
  }
  modal.classList.add('show');
}

function addToTrade(side, id) {
  if (side === 'yours') {
    if (state.yourTradeCards.length >= 5) {
      showToast('Max 5 cards', 'warning');
      return;
    }
    const card = state.collection.find((c) => c.id === id);
    if (card && !card.custom) state.yourTradeCards.push(card);
  } else {
    if (state.botTradeCards.length >= 5) {
      showToast('Max 5 cards', 'warning');
      return;
    }
    const card = state.bots[state.selectedBot].cards.find((c) => c.id === id);
    if (card) state.botTradeCards.push(card);
  }
  closeTradeSelector();
  updateTradeSlots();
}

function closeTradeSelector() {
  document.getElementById('trade-selector-modal').classList.remove('show');
}

function removeFromTrade(side, id) {
  if (side === 'yours') state.yourTradeCards = state.yourTradeCards.filter((c) => c.id !== id);
  else state.botTradeCards = state.botTradeCards.filter((c) => c.id !== id);
  updateTradeSlots();
}

function updateTradeSlots() {
  const yourSlot = document.getElementById('your-trade-slot');
  const botSlot = document.getElementById('bot-trade-slot');

  if (state.yourTradeCards.length === 0) {
    yourSlot.innerHTML = '<span>+ Add your cards</span>';
  } else {
    yourSlot.innerHTML = state.yourTradeCards.map((c) =>
      buildMiniCard(c, `removeFromTrade('yours',${c.id})`)
    ).join('') + '<span style="font-size:0.7rem;color:var(--muted)">+ Add more</span>';
  }

  if (state.botTradeCards.length === 0) {
    botSlot.innerHTML = '<span>+ Select bot\'s cards</span>';
  } else {
    botSlot.innerHTML = state.botTradeCards.map((c) =>
      buildMiniCard(c, `removeFromTrade('bot',${c.id})`)
    ).join('') + '<span style="font-size:0.7rem;color:var(--muted)">+ Add more</span>';
  }

  updateTradeValues();
}

function updateTradeValues() {
  const yourVal = state.yourTradeCards.reduce((s, c) => s + c.currentPrice, 0)
    + (parseInt(document.getElementById('your-coin-offer').value) || 0);
  const botVal = state.botTradeCards.reduce((s, c) => s + c.currentPrice, 0);

  document.getElementById('your-trade-value').textContent = `🪙 ${formatCoins(yourVal)}`;
  document.getElementById('bot-trade-value').textContent = `🪙 ${formatCoins(botVal)}`;

  const fairnessBar = document.getElementById('trade-fairness-bar');
  const fairnessText = document.getElementById('fairness-text');

  if (state.yourTradeCards.length > 0 || state.botTradeCards.length > 0) {
    fairnessBar.style.display = 'block';
    const ratio = botVal > 0 ? yourVal / botVal : yourVal > 0 ? 99 : 1;
    if (ratio >= 0.85 && ratio <= 1.15) {
      fairnessText.textContent = '✅ Fair Trade — Bot likely to accept!';
      fairnessText.style.color = '#2ecc71';
    } else if (ratio < 0.85) {
      fairnessText.textContent = `⚠ Your offer is low (${Math.round(ratio * 100)}% of bot's value) — Bot may reject`;
      fairnessText.style.color = '#e74c3c';
    } else {
      fairnessText.textContent = `🎉 Great deal for you! (${Math.round(ratio * 100)}%) — Bot will likely accept`;
      fairnessText.style.color = '#2ecc71';
    }
  } else {
    fairnessBar.style.display = 'none';
  }
}

function proposeTrade() {
  if (state.yourTradeCards.some((card) => card.custom || state.collection.find((owned) => owned.id === card.id)?.custom)) return;
  if (state.yourTradeCards.length === 0 && state.botTradeCards.length === 0) {
    showToast('❌ Add cards to trade first!', 'error');
    return;
  }

  const bot = state.bots[state.selectedBot];
  const yourVal = state.yourTradeCards.reduce((s, c) => s + c.currentPrice, 0)
    + (parseInt(document.getElementById('your-coin-offer').value) || 0);
  const botVal = state.botTradeCards.reduce((s, c) => s + c.currentPrice, 0);
  const coinOffer = parseInt(document.getElementById('your-coin-offer').value) || 0;

  if (coinOffer > state.coins) {
    showToast('❌ Not enough coins!', 'error');
    return;
  }

  if (!confirmTeamCardRemoval(state.yourTradeCards.map((card) => card.id))) return;

  const ratio = botVal > 0 ? yourVal / botVal : 1;
  const acceptThreshold = { fair: 0.85, greedy: 1.05, generous: 0.7, elite: 0.9 }[bot.style];
  const accepted = ratio >= acceptThreshold;

  setTimeout(() => {
    if (accepted) {
      if (state.yourTradeCards.some((card) => card.custom || state.collection.find((owned) => owned.id === card.id)?.custom)) return;
      state.yourTradeCards.forEach((c) => {
        removeCollectionCards([c.id]);
        bot.cards.push(c);
      });
      state.botTradeCards.forEach((c) => {
        bot.cards = bot.cards.filter((x) => x.id !== c.id);
        state.collection.push(c);
      });
      state.coins -= coinOffer;
      state.tradesAccepted = (state.tradesAccepted || 0) + 1;
      saveState();
      updateCoinsDisplay();
      soundTradeAccept();
      launchConfetti(2000);
      showToast(`✅ ${bot.emoji} ${bot.name} accepted the trade!`, 'success');
      clearTrade();
      renderTrade();
    } else {
      showToast(`❌ ${bot.emoji} ${bot.name} rejected! Try offering ${Math.round((1 / ratio) * 100 - 100)}% more value.`, 'error');
    }
  }, 1200);

  showToast(`⏳ ${bot.emoji} ${bot.name} is considering your offer...`, 'warning');
}

function clearTrade() {
  state.yourTradeCards = [];
  state.botTradeCards = [];
  document.getElementById('your-coin-offer').value = '';
  updateTradeSlots();
}

// The builder keeps an isolated draft until the core commits it.
let customArtwork = null, customSelection = 0, customSubmitting = false;
function openCustomCard() {
  const dialog = document.getElementById('custom-card-dialog');
  document.getElementById('custom-card-form').reset();
  document.getElementById('custom-card-form').hidden = false;
  document.getElementById('custom-success').hidden = true;
  document.getElementById('custom-error').textContent = '';
  document.getElementById('custom-art-status').textContent = '';
  document.getElementById('custom-preview').hidden = true;
  customArtwork = null; customSubmitting = false; customSelection++;
  document.getElementById('custom-position').innerHTML = Object.keys(OVR_WEIGHTS).map(p => `<option value="${p}"${p === 'ST' ? ' selected' : ''}>${p}</option>`).join('');
  document.getElementById('custom-stats').innerHTML = CUSTOM_STATS.map(key => `<div class="custom-stat"><label for="custom-${key}">${key[0].toUpperCase() + key.slice(1)}</label><button type="button" aria-label="Decrease ${key}" onclick="adjustCustomStat('${key}',-1)">−</button><input id="custom-${key}" type="number" min="50" max="85" step="1" value="50" oninput="updateCustomCard()"><button type="button" aria-label="Increase ${key}" onclick="adjustCustomStat('${key}',1)">+</button></div>`).join('');
  updateCustomCard(); dialog.showModal();
}
function closeCustomCard() { customSelection++; document.getElementById('custom-card-dialog').close(); }
function adjustCustomStat(key, change) {
  const input = document.getElementById('custom-' + key);
  input.value = Math.max(50, Math.min(85, (Number(input.value) || 50) + change)); updateCustomCard();
}
function customDraft() {
  return { name: document.getElementById('custom-name').value, position: document.getElementById('custom-position').value,
    artwork: customArtwork, ...Object.fromEntries(CUSTOM_STATS.map(key => [key, document.getElementById('custom-' + key).value === '' ? NaN : Number(document.getElementById('custom-' + key).value)])) };
}
function updateCustomCard() {
  const draft = customDraft(), total = CUSTOM_STATS.reduce((sum, key) => sum + draft[key], 0);
  const validStats = CUSTOM_STATS.every(key => Number.isInteger(draft[key]) && draft[key] >= 50 && draft[key] <= 85);
  document.getElementById('custom-points').textContent = Number.isFinite(total) ? `Points left: ${400 - total}${total > 400 ? ' — lower a stat to stay within budget.' : ''}` : 'Enter a number for each stat.';
  const ovr = validStats ? deriveOverall(draft, draft.position) : null;
  document.getElementById('custom-ovr').textContent = `In-game OVR: ${ovr ?? '—'}`;
  document.getElementById('custom-preview-values').textContent = `Game player: ${draft.name || 'Your player'} · OVR ${ovr ?? '—'}`;
  const shortfall = CUSTOM_CARD_FEE - state.coins;
  document.getElementById('custom-balance').textContent = shortfall > 0
    ? `Cost: 250,000 coins. You have ${formatCoins(state.coins)} coins — ${formatCoins(shortfall)} more needed.`
    : `Cost: 250,000 coins. Balance after: ${formatCoins(state.coins - CUSTOM_CARD_FEE)} coins.`;
  document.getElementById('custom-submit').disabled = shortfall > 0;
}
async function selectCustomArtwork(input) {
  const file = input.files[0]; if (!file) return;
  const token = ++customSelection, error = document.getElementById('custom-art-status');
  customArtwork = null; document.getElementById('custom-preview').hidden = true;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) { error.textContent = 'Choose a JPEG, PNG or WebP smaller than 10 MB.'; return; }
  error.textContent = 'Loading picture...';
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; image.src = url; });
    if (token !== customSelection || !document.getElementById('custom-card-dialog').open) return;
    if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth > 12000 || image.naturalHeight > 12000 || image.naturalWidth * image.naturalHeight > 40000000) throw new Error('dimensions');
    const canvas = document.createElement('canvas');
    let scale = Math.min(1, 1000 / Math.max(image.naturalWidth, image.naturalHeight));
    let data;
    for (let i = 0; i < 8; i++) {
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      data = canvas.toDataURL('image/webp', 0.8);
      if (validCustomArtwork(data)) break;
      scale *= 0.75;
    }
    if (!validCustomArtwork(data)) throw new Error('size');
    customArtwork = data;
    const preview = document.getElementById('custom-preview'); preview.src = data; preview.hidden = false; error.textContent = '';
  } catch (e) { if (token === customSelection) error.textContent = 'Could not read that picture. Choose another JPEG, PNG or WebP.'; }
  finally { URL.revokeObjectURL(url); }
}
function submitCustomCard(event) {
  event.preventDefault(); if (customSubmitting) return;
  const error = document.getElementById('custom-error'), draft = customDraft();
  if (!customArtwork) { error.textContent = 'Choose a valid picture first.'; return; }
  const validation = validateCustomCard(draft);
  if (!validation.ok) { error.textContent = validation.error === 'Invalid stats' ? 'Use whole stats from 50 to 85 and no more than 400 total.' : validation.error === 'Invalid name' ? 'Enter a name of 1 to 40 characters. Leave out <, > and control characters.' : 'Choose a valid position.'; return; }
  customSubmitting = true;
  try { const ctx = _getAudioCtx(); if (ctx?.state === 'suspended') ctx.resume().catch(() => {}); } catch (e) {}
  const result = createCustomCard(draft);
  if (!result.ok) {
    customSubmitting = false;
    const failures = {
      'Insufficient coins': `You need ${formatCoins(CUSTOM_CARD_FEE)} coins. Sell cards or play matches to earn enough, then try again.`,
      'Artwork limit exceeded': 'This device is holding too much custom artwork. Try a smaller picture, then try again.',
      'Could not save card': 'Browser storage is full or blocked. Free some space or allow storage for this site, then try again.'
    };
    error.textContent = failures[result.error] || `${result.error}. Check the card details and try again.`;
    return;
  }
  updateCoinsDisplay(); renderCollection();
  document.getElementById('custom-card-form').hidden = true;
  document.getElementById('custom-success').hidden = false;
  document.getElementById('custom-reveal').innerHTML = buildCardHTML(result.card, { onClick: 'event.stopPropagation()' });
  const view = document.getElementById('custom-view'); view.onclick = () => { closeCustomCard(); showCardDetail(result.card.id); }; view.focus();
  soundCoin();
}

// ============================================================
// CARD DETAIL MODAL
// ============================================================
let cardModalReturnFocus = null;
function showCardDetail(id) {
  const card =
    state.collection.find((c) => c.id === id) ||
    state.market.find((c) => c.id === id) ||
    state.bots.flatMap((b) => b.cards).find((c) => c.id === id);
  if (!card) return;

  const inCollection = state.collection.find((c) => c.id === id);
  const inMarket = state.market.find((c) => c.id === id);

  cardModalReturnFocus = document.activeElement;
  document.getElementById('card-modal-content').innerHTML = `
    <div style="display:flex;gap:20px;flex-wrap:wrap;">
      <div>${buildCardHTML(card, {})}</div>
      <div style="flex:1;min-width:200px;">
        <div class="card-detail-name" style="font-size:1.3rem;font-weight:900;margin-bottom:4px;">${escapeHTML(card.name)}</div>
        <div style="color:${rarityColor(card.rarity)};font-weight:700;text-transform:uppercase;margin-bottom:8px;">${card.rarity}</div>
        <div style="color:var(--muted);font-size:0.85rem;margin-bottom:16px;">${nationDisplay(card.nation)} ${card.club} · ${card.position}</div>

        <div style="display:grid;gap:8px;margin-bottom:20px;">
          ${[['⚡ Pace', card.pace],['🎯 Shooting', card.shooting],['🎪 Passing', card.passing],['🌀 Dribbling', card.dribbling],['🛡 Defense', card.defense]].map(([label, val]) => `
            <div style="display:flex;align-items:center;gap:10px;">
              <span style="font-size:0.8rem;width:100px;">${label}</span>
              <div style="flex:1;background:rgba(255,255,255,0.05);border-radius:4px;height:8px;">
                <div style="width:${val}%;background:${rarityColor(card.rarity)};height:100%;border-radius:4px;"></div>
              </div>
              <span style="font-weight:700;font-size:0.9rem;width:30px;text-align:right;">${val}</span>
            </div>`).join('')}
        </div>

        <div style="font-size:1rem;font-weight:700;color:var(--gold);margin-bottom:16px;">
          Market Value: 🪙${formatCoins(card.currentPrice)}
        </div>

        ${inCollection && !card.custom ? `<button class="btn btn-gold" onclick="closeCardModal();openSellModal(${card.id})">💰 Sell This Card</button>` : ''}
        ${inMarket ? `<button class="btn btn-primary" onclick="closeCardModal();buyCard(${card.id})">🛒 Buy for 🪙${formatCoins(card.listPrice)}</button>` : ''}
      </div>
    </div>`;

  document.getElementById('card-modal').classList.add('show');
  document.querySelector('#card-modal .modal-close')?.focus();
}

function closeCardModal() {
  document.getElementById('card-modal').classList.remove('show');
  cardModalReturnFocus?.focus?.();
  cardModalReturnFocus = null;
}

// ============================================================
// TOAST
// ============================================================
function showToast(msg, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = msg;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4500);
}

// ============================================================
// PWA UPDATE FLOW
// ============================================================
let serviceWorkerRegistration = null;
let updatePromptVisible = false;
let waitingForUpdateReload = false;

function hideUpdatePrompt() {
  const prompt = document.getElementById('pwa-update-prompt');
  if (prompt) prompt.remove();
  updatePromptVisible = false;
}

function showUpdatePrompt() {
  if (updatePromptVisible || document.getElementById('pwa-update-prompt')) return;

  const prompt = document.createElement('div');
  prompt.id = 'pwa-update-prompt';
  prompt.style.cssText = [
    'position:fixed',
    'left:16px',
    'right:16px',
    'bottom:16px',
    'z-index:2000',
    'display:flex',
    'justify-content:center',
    'pointer-events:none'
  ].join(';');

  prompt.innerHTML = `
    <div style="pointer-events:auto;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;width:min(760px,100%);padding:16px 18px;border:1px solid rgba(0,255,135,0.35);border-radius:18px;background:rgba(8,12,20,0.96);box-shadow:0 24px 60px rgba(0,0,0,0.45);backdrop-filter:blur(16px);">
      <div style="min-width:220px;flex:1;">
        <div style="font-weight:900;font-size:1rem;margin-bottom:4px;">New FutCard version ready</div>
        <div style="font-size:0.85rem;color:var(--muted);">Reload to get the latest game code, fixes, and card data.</div>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        <button class="btn btn-primary btn-sm" id="pwa-update-reload">Reload now</button>
        <button class="btn btn-outline btn-sm" id="pwa-update-later">Later</button>
      </div>
    </div>
  `;

  document.body.appendChild(prompt);
  updatePromptVisible = true;

  prompt.querySelector('#pwa-update-reload').addEventListener('click', async () => {
    waitingForUpdateReload = true;
    hideUpdatePrompt();

    if (serviceWorkerRegistration?.waiting) {
      serviceWorkerRegistration.waiting.postMessage({ type: 'SKIP_WAITING' });
      return;
    }

    window.location.reload();
  });

  prompt.querySelector('#pwa-update-later').addEventListener('click', hideUpdatePrompt);
}

async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;

  try {
    serviceWorkerRegistration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });

    if (serviceWorkerRegistration.waiting && navigator.serviceWorker.controller) {
      showUpdatePrompt();
    }

    serviceWorkerRegistration.addEventListener('updatefound', () => {
      const installingWorker = serviceWorkerRegistration?.installing;
      if (!installingWorker) return;

      installingWorker.addEventListener('statechange', () => {
        if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
          showUpdatePrompt();
        }
      });
    });

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (waitingForUpdateReload) {
        window.location.reload();
      }
    });
  } catch (error) {
    console.warn('FutCard service worker registration failed.', error);
  }
}

// ============================================================
// INIT
// ============================================================
function init() {
  const loaded = loadState();
  if (!loaded) {
    generateMarket();
    generateBots();
    giveStarterCards();
    saveState();
  }

  if (typeof TeamsUI !== 'undefined') TeamsUI.init({
    getCollection: () => state.collection,
    getTeams: () => state.teams,
    nextId: () => state.nextTeamId++,
    save: saveState,
    buildCardHTML,
    toast: showToast
  });
  updateCoinsDisplay();
  renderDashboard();
  renderPriceTicker();
  renderCollection();
  registerServiceWorker();

  setInterval(fluctuatePrices, 8000);
  window.addEventListener('beforeunload', saveState);

  document.getElementById('card-modal').addEventListener('click', function(e) {
    if (e.target === this) closeCardModal();
  });
  document.getElementById('sell-modal').addEventListener('click', function(e) {
    if (e.target === this) closeSellModal();
  });
  document.getElementById('trade-selector-modal').addEventListener('click', function(e) {
    if (e.target === this) closeTradeSelector();
  });

  if (loaded) {
    showToast('💾 Saved progress loaded.', 'success');
    if (recoveredPackCards > 0) {
      showToast(`📦 Recovered ${recoveredPackCards} unopened pack card${recoveredPackCards === 1 ? '' : 's'}.`, 'warning');
    }
  } else {
    showToast('🎉 Welcome to FutCard! You start with 🪙1,000,000 coins!', 'success');
  }
}

// Test seam: game.test.js loads this file with stubbed browser globals and
// captures internals through this hook. Inert in the browser (hook unset).
if (typeof globalThis.__FUTCARD_TEST_HOOK__ === 'function') {
  globalThis.__FUTCARD_TEST_HOOK__({
    get state() { return state; },
    generatePlayer,
    generateMarket,
    generateBots,
    giveStarterCards,
    openPack,
    closePack,
    buyCard,
    removeCollectionCards,
    loadState,
    saveState,
    buildSaveData,
    normalizeCard,
    validateCustomCard,
    createCustomCard,
    buildCardHTML,
    showCardDetail,
    confirmSell,
    confirmNewGame,
    proposeTrade,
    weightedRarity,
    PACK_CONFIG,
    PLAYER_TEMPLATES,
    TEMPLATES,
    OVR_WEIGHTS,
    deriveOverall,
    rarityForOverall,
    basePriceFor,
    templateEmoji,
    pickTemplate,
    randName,
    PLAYER_EMOJIS,
    ROSTER_SEASON,
    ROSTER_AS_OF
  });
}

init();

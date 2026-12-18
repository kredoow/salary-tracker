(() => {
  'use strict';

  // ===== constants =====
  const STORAGE_KEY = 'fintracker.data.v1';
  const CORRUPT_KEY = 'fintracker.data.v1.corrupt';
  const SCHEMA_VERSION = 1;
  const PAGE_SIZE = 200;
  const UNDO_DURATION = 6000;
  const TOAST_DURATION = 4000;
  const MAX_AMOUNT = 999999999;
  const MAX_COMMENT = 200;

  const CATEGORIES = [
    // expenses
    { id: 'groceries',     type: 'expense', name: 'Продукты',           emoji: '🛒', color: '#34D399' },
    { id: 'utilities',     type: 'expense', name: 'Коммуналка',         emoji: '💡', color: '#FBBF24' },
    { id: 'rent',          type: 'expense', name: 'Аренда',             emoji: '🏠', color: '#38BDF8' },
    { id: 'subscriptions', type: 'expense', name: 'Подписки',           emoji: '🔁', color: '#E879F9' },
    { id: 'transport',     type: 'expense', name: 'Транспорт',          emoji: '🚇', color: '#A78BFA' },
    { id: 'cafes',         type: 'expense', name: 'Кафе и рестораны',   emoji: '☕', color: '#FB923C' },
    { id: 'health',        type: 'expense', name: 'Здоровье',           emoji: '💊', color: '#F43F5E' },
    { id: 'entertainment', type: 'expense', name: 'Развлечения',        emoji: '🎬', color: '#22D3EE' },
    { id: 'clothing',      type: 'expense', name: 'Одежда',             emoji: '👕', color: '#A3E635' },
    { id: 'telecom',       type: 'expense', name: 'Связь и интернет',   emoji: '📶', color: '#818CF8' },
    { id: 'other_expense', type: 'expense', name: 'Прочее',             emoji: '📦', color: '#94A3B8' },
    // income
    { id: 'salary',        type: 'income',  name: 'Зарплата',               emoji: '💼', color: '#34D399' },
    { id: 'freelance',     type: 'income',  name: 'Подработка',             emoji: '🧑‍💻', color: '#38BDF8' },
    { id: 'bonus',         type: 'income',  name: 'Премия',                 emoji: '🎁', color: '#FBBF24' },
    { id: 'gifts',         type: 'income',  name: 'Подарки',                emoji: '🎀', color: '#E879F9' },
    { id: 'investments',   type: 'income',  name: 'Инвестиции и проценты',  emoji: '📈', color: '#A3E635' },
    { id: 'other_income',  type: 'income',  name: 'Прочее',                 emoji: '🪙', color: '#94A3B8' }
  ];

  const CATEGORY_BY_ID = Object.create(null);
  for (const c of CATEGORIES) CATEGORY_BY_ID[c.id] = c;

  const DEMO_SEED = [
    { n: 1,  monthsAgo: 1, day: 5,  type: 'income',  category: 'salary',        amount: 85000, comment: 'Зарплата' },
    { n: 2,  monthsAgo: 1, day: 20, type: 'income',  category: 'bonus',         amount: 15000, comment: 'Квартальная премия' },
    { n: 3,  monthsAgo: 1, day: 14, type: 'income',  category: 'freelance',     amount: 12000, comment: 'Лендинг для клиента' },
    { n: 4,  monthsAgo: 1, day: 1,  type: 'expense', category: 'rent',          amount: 35000, comment: 'Аренда квартиры' },
    { n: 5,  monthsAgo: 1, day: 10, type: 'expense', category: 'utilities',     amount: 6840,  comment: 'Квитанция ЖКХ' },
    { n: 6,  monthsAgo: 1, day: 3,  type: 'expense', category: 'telecom',       amount: 750,   comment: 'Интернет + мобильный' },
    { n: 7,  monthsAgo: 1, day: 7,  type: 'expense', category: 'subscriptions', amount: 649,   comment: 'Яндекс Плюс' },
    { n: 8,  monthsAgo: 1, day: 12, type: 'expense', category: 'subscriptions', amount: 299,   comment: 'Облачное хранилище' },
    { n: 9,  monthsAgo: 1, day: 2,  type: 'expense', category: 'groceries',     amount: 2340,  comment: 'Продукты на неделю' },
    { n: 10, monthsAgo: 1, day: 9,  type: 'expense', category: 'groceries',     amount: 1875,  comment: 'Супермаркет' },
    { n: 11, monthsAgo: 1, day: 16, type: 'expense', category: 'groceries',     amount: 2610,  comment: 'Продукты' },
    { n: 12, monthsAgo: 1, day: 23, type: 'expense', category: 'groceries',     amount: 1420,  comment: 'Овощи и фрукты' },
    { n: 13, monthsAgo: 1, day: 8,  type: 'expense', category: 'cafes',         amount: 1450,  comment: 'Ужин с друзьями' },
    { n: 14, monthsAgo: 1, day: 27, type: 'expense', category: 'cafes',         amount: 860,   comment: 'Кофе и десерты' },
    { n: 15, monthsAgo: 1, day: 6,  type: 'expense', category: 'transport',     amount: 1150,  comment: 'Такси' },
    { n: 16, monthsAgo: 1, day: 18, type: 'expense', category: 'transport',     amount: 520,   comment: 'Метро, пополнение' },
    { n: 17, monthsAgo: 1, day: 19, type: 'expense', category: 'health',        amount: 2300,  comment: 'Аптека' },
    { n: 18, monthsAgo: 1, day: 21, type: 'expense', category: 'entertainment', amount: 1900,  comment: 'Кино и попкорн' },
    { n: 19, monthsAgo: 1, day: 25, type: 'expense', category: 'clothing',      amount: 4590,  comment: 'Кроссовки' },
    { n: 20, monthsAgo: 0, day: 5,  type: 'income',  category: 'salary',        amount: 85000, comment: 'Зарплата' },
    { n: 21, monthsAgo: 0, day: 12, type: 'income',  category: 'freelance',     amount: 8000,  comment: 'Подработка: дизайн-макет' },
    { n: 22, monthsAgo: 0, day: 1,  type: 'expense', category: 'rent',          amount: 35000, comment: 'Аренда квартиры' },
    { n: 23, monthsAgo: 0, day: 10, type: 'expense', category: 'utilities',     amount: 6840,  comment: 'Квитанция ЖКХ' },
    { n: 24, monthsAgo: 0, day: 3,  type: 'expense', category: 'telecom',       amount: 750,   comment: 'Интернет + мобильный' },
    { n: 25, monthsAgo: 0, day: 7,  type: 'expense', category: 'subscriptions', amount: 649,   comment: 'Яндекс Плюс' },
    { n: 26, monthsAgo: 0, day: 11, type: 'expense', category: 'subscriptions', amount: 199,   comment: 'Музыкальная подписка' },
    { n: 27, monthsAgo: 0, day: 2,  type: 'expense', category: 'groceries',     amount: 2380,  comment: 'Продукты на неделю' },
    { n: 28, monthsAgo: 0, day: 9,  type: 'expense', category: 'groceries',     amount: 1265,  comment: 'Супермаркет у дома' },
    { n: 29, monthsAgo: 0, day: 13, type: 'expense', category: 'groceries',     amount: 990,   comment: 'Фермерский рынок' },
    { n: 30, monthsAgo: 0, day: 8,  type: 'expense', category: 'cafes',         amount: 1120,  comment: 'Бизнес-ланч' },
    { n: 31, monthsAgo: 0, day: 6,  type: 'expense', category: 'transport',     amount: 520,   comment: 'Метро' },
    { n: 32, monthsAgo: 0, day: 13, type: 'expense', category: 'entertainment', amount: 2400,  comment: 'Концерт' },
    { n: 33, monthsAgo: 0, day: 10, type: 'expense', category: 'health',        amount: 1560,  comment: 'Витамины' }
  ];

  // ===== utils =====
  const $ = (id) => document.getElementById(id);
  const qs = (sel, root = document) => root.querySelector(sel);
  const qsa = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const moneyFmt = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', minimumFractionDigits: 2, maximumFractionDigits: 2 });


  const weekdayFmt = new Intl.DateTimeFormat('ru-RU', { weekday: 'long' });

  /** Escape HTML special chars. */
  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /** Format a number as RUB currency. */
  function formatMoney(value) {
    const n = Number(value) || 0;
    return moneyFmt.format(n);
  }

  /** Month names in Russian. */
  const MONTH_NAMES_NOM = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
  const MONTH_NAMES_GEN = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];

  /** Format month label without the "г." suffix: "Декабрь 2026". */
  function monthLabel(year, monthIndex) {
    return MONTH_NAMES_NOM[monthIndex] + ' ' + year;
  }

  /** Format amount with explicit sign for transaction display. */
  function formatSignedMoney(amount, type) {
    const abs = moneyFmt.format(Math.abs(amount));
    return (type === 'income' ? '+' : '−') + abs;
  }

  /** Capitalize first letter. */
  function capitalize(str) {
    if (!str) return str;
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  /** Pluralize Russian "операция". */
  function pluralOps(n) {
    const abs = Math.abs(Number(n)) % 100;
    const last = abs % 10;
    if (abs > 10 && abs < 20) return n + ' операций';
    if (last === 1) return n + ' операция';
    if (last >= 2 && last <= 4) return n + ' операции';
    return n + ' операций';
  }

  /** Pad number to 2 digits. */
  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  /** Local YYYY-MM-DD (never UTC-based). */
  function localISODate(d) {
    const dt = d instanceof Date ? d : new Date(d);
    return dt.getFullYear() + '-' + pad2(dt.getMonth() + 1) + '-' + pad2(dt.getDate());
  }

  /** Today as local YYYY-MM-DD. */
  function todayISO() {
    return localISODate(new Date());
  }

  /** Parse YYYY-MM-DD as a local date (midday to avoid DST edge cases for formatting). */
  function parseLocalDate(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!m) return null;
    const y = +m[1], mo = +m[2], d = +m[3];
    const dt = new Date(y, mo - 1, d, 12, 0, 0, 0);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
    return dt;
  }

  /** Validate a YYYY-MM-DD string is a real calendar date. */
  function isValidDateISO(iso) {
    return parseLocalDate(iso) !== null;
  }

  /** Get month key YYYY-MM from ISO date. */
  function monthKeyFromISO(iso) {
    return String(iso || '').slice(0, 7);
  }

  /** Compare ISO dates (string compare is safe for YYYY-MM-DD). */
  function cmpISO(a, b) {
    if (a === b) return 0;
    return a < b ? -1 : 1;
  }

  /** Human day label for grouping: "Сегодня · 14 декабря" / "Вчера · 13 декабря" / "12 декабря, суббота". */
  function formatDayHeader(iso) {
    const dt = parseLocalDate(iso);
    if (!dt) return iso;
    const today = parseLocalDate(todayISO());
    const diffDays = Math.round((today - dt) / 86400000);
    const dayMonth = dt.getDate() + ' ' + MONTH_NAMES_GEN[dt.getMonth()];
    if (diffDays === 0) return 'Сегодня · ' + dayMonth;
    if (diffDays === 1) return 'Вчера · ' + dayMonth;
    if (diffDays === -1) return 'Завтра · ' + dayMonth;
    const weekday = weekdayFmt.format(dt);
    return dayMonth + ', ' + weekday;
  }

  /** Full date for display: "14 декабря 2026". */
  function formatDateLong(iso) {
    const dt = parseLocalDate(iso);
    return dt ? (dt.getDate() + ' ' + MONTH_NAMES_GEN[dt.getMonth()] + ' ' + dt.getFullYear()) : String(iso || '');
  }

  /** Full date with weekday: "14 декабря 2026, понедельник". */
  function formatDateLongWeekday(iso) {
    const dt = parseLocalDate(iso);
    return dt ? (dt.getDate() + ' ' + MONTH_NAMES_GEN[dt.getMonth()] + ' ' + dt.getFullYear() + ', ' + capitalize(weekdayFmt.format(dt))) : String(iso || '');
  }

  /** Format createdAt as "14.12.2026, 10:30". */
  function formatDateTime(isoString) {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return String(isoString || '');
    return pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1) + '.' + d.getFullYear() + ', ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  /** Time HH:MM from ISO string. */
  function formatTime(isoString) {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return '';
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  /** Month label like "Декабрь 2026". */
  function formatMonthLabel(year, monthIndex) {
    return monthLabel(year, monthIndex);
  }

  /** Parse amount string. Returns {ok, value, error}. */
  function parseAmount(raw) {
    const s = String(raw == null ? '' : raw).trim().replace(/\s+/g, '').replace(',', '.');
    if (!s) return { ok: false, error: 'Введите сумму' };
    if (!/^\d+(\.\d{1,2})?$/.test(s)) return { ok: false, error: 'Только положительное число, до 2 знаков после запятой' };
    const n = Number(s);
    if (!Number.isFinite(n) || n <= 0) return { ok: false, error: 'Только положительное число, до 2 знаков после запятой' };
    if (n > MAX_AMOUNT) return { ok: false, error: 'Сумма не может превышать 999 999 999 ₽' };
    // normalize to at most 2 decimals number (e.g. 1.20 -> 1.2 is fine as number)
    return { ok: true, value: Math.round(n * 100) / 100 };
  }

  /** Generate unique transaction id. */
  function makeId() {
    return 't_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  /** Debounce helper. */
  function debounce(fn, delay) {
    let t = null;
    return function debounced(...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  /** CSS color-mix fallback helper: hex to rgba string. */
  function hexToRGBA(hex, alpha) {
    const h = String(hex || '').replace('#', '');
    const full = h.length === 3 ? h.split('').map(ch => ch + ch).join('') : h;
    const num = parseInt(full, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }

  /** Get category by id (or null). */
  function getCategory(id) {
    return CATEGORY_BY_ID[id] || null;
  }

  /** Categories for type. */
  function categoriesForType(type) {
    return CATEGORIES.filter(c => c.type === type);
  }

  /** Whether reduced motion is preferred. */
  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /** Plural "операция" word only for "Показано/Выбрано/Удалено" forms. */
  function opsWord(n) {
    const abs = Math.abs(Number(n)) % 100;
    const last = abs % 10;
    if (abs > 10 && abs < 20) return 'операций';
    if (last === 1) return 'операция';
    if (last >= 2 && last <= 4) return 'операции';
    return 'операций';
  }

  /** Clamp. */
  function clamp(v, min, max) {
    return Math.min(max, Math.max(min, v));
  }

  // ===== storage =====
  let storageAvailable = true;
  let quotaErrorShown = false;

  /** Detect localStorage availability. */
  function detectStorage() {
    try {
      const k = '__ft_test__';
      localStorage.setItem(k, '1');
      localStorage.removeItem(k);
      return true;
    } catch (e) {
      return false;
    }
  }

  /** Read raw storage value. */
  function storageGetRaw() {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      storageAvailable = false;
      return null;
    }
  }

  /** Write storage value. */
  function storageSetRaw(value) {
    try {
      localStorage.setItem(STORAGE_KEY, value);
      return true;
    } catch (e) {
      if (e && (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014)) {
        if (!quotaErrorShown) {
          quotaErrorShown = true;
          toast('Не удалось сохранить: хранилище переполнено', { type: 'error' });
        }
      } else {
        // possible blocked storage after initial detect
        storageAvailable = false;
        showStorageBanner();
      }
      return false;
    }
  }

  /** Remove storage key. */
  function storageRemove(key) {
    try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
  }

  /** Validate a single transaction object. Returns normalized tx or null. */
  function validateTransaction(raw, seenIds) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : null;
    if (!id) return null;
    if (seenIds && seenIds.has(id)) return null;

    const type = raw.type === 'income' || raw.type === 'expense' ? raw.type : null;
    if (!type) return null;

    const amount = Number(raw.amount);
    if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_AMOUNT) return null;
    // keep at most 2 decimals meaningful; imported values with >2 decimals are invalid per strictness
    if (Math.round(amount * 100) !== amount * 100) return null;

    const category = typeof raw.category === 'string' ? raw.category : null;
    const cat = category ? getCategory(category) : null;
    if (!cat || cat.type !== type) return null;

    const date = typeof raw.date === 'string' ? raw.date : null;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !isValidDateISO(date)) return null;

    let comment = '';
    if (raw.comment === undefined || raw.comment === null) {
      comment = '';
    } else if (typeof raw.comment === 'string') {
      if (raw.comment.length > MAX_COMMENT) return null;
      comment = raw.comment.trim();
    } else {
      return null;
    }

    let createdAt = raw.createdAt;
    if (createdAt === undefined || createdAt === null) {
      createdAt = date + 'T12:00:00.000Z';
    } else if (typeof createdAt === 'string') {
      const t = new Date(createdAt);
      if (Number.isNaN(t.getTime())) return null;
      createdAt = t.toISOString();
    } else {
      return null;
    }

    let demo = false;
    if (raw.demo === undefined || raw.demo === null) {
      demo = false;
    } else if (typeof raw.demo === 'boolean') {
      demo = raw.demo;
    } else {
      return null;
    }

    if (seenIds) seenIds.add(id);
    return { id, type, amount, category, date, comment, createdAt, demo };
  }

  /** Load persisted data. Returns {transactions, corrupted}. */
  function loadData() {
    const raw = storageGetRaw();
    if (raw === null) return { transactions: null, corrupted: false }; // absent key
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('bad root');
      if (parsed.version !== SCHEMA_VERSION) throw new Error('bad version');
      if (!Array.isArray(parsed.transactions)) throw new Error('bad transactions');
      const seenIds = new Set();
      const txs = [];
      for (const item of parsed.transactions) {
        const v = validateTransaction(item, seenIds);
        if (!v) throw new Error('bad tx');
        txs.push(v);
      }
      return { transactions: txs, corrupted: false };
    } catch (e) {
      // preserve corrupt raw
      try { localStorage.setItem(CORRUPT_KEY, raw); } catch (err) { /* ignore */ }
      try { localStorage.removeItem(STORAGE_KEY); } catch (err) { /* ignore */ }
      return { transactions: [], corrupted: true };
    }
  }

  /** Persist current state to storage. */
  function saveData() {
    if (!storageAvailable) return false;
    const payload = JSON.stringify({ version: SCHEMA_VERSION, transactions: state.transactions });
    return storageSetRaw(payload);
  }

  // ===== state =====
  const state = {
    transactions: [],
    period: { mode: 'month', year: 0, month: 0 }, // month is 0-based
    filters: {
      type: 'all',      // all | income | expense
      category: 'all',
      search: '',
      sort: 'date_desc' // date_desc | date_asc | amount_desc | amount_asc
    },
    editingId: null,
    drawerId: null,
    selectedIds: new Set(),
    visibleLimit: PAGE_SIZE,
    lastAddedId: null,
    page: 'home',
    undo: null, // { txs: [], timer: null, toastEl: null, message: '' }
    storageAvailable: true
  };

  // ===== DOM refs =====
  const els = {};

  function cacheEls() {
    const ids = [
      'siteHeader','periodLabel','prevMonth','nextMonth','allTimeBtn','todayBtn',
      'sumIncome','sumExpense','sumBalance','incomeSub','expenseSub','balanceSub','balanceCard',
      'incomeDelta','expenseDelta',
      'txForm','formTitle','formCard','formModeBadge','typeExpenseBtn','typeIncomeBtn','amount','amountError',
      'category','categoryError','date','dateError','comment','commentCount','submitBtn','cancelEditBtn',
      'filterType','filterCategory','searchInput','searchClear','sortSelect','shownCount',
      'txList','emptyState','emptyTitle','emptyText','emptyAddBtn','emptyResetFiltersBtn','loadMoreBtn','listMeta',
      'bulkBar','bulkCount','bulkDeleteBtn','bulkClearBtn','selectAllVisible',
      'breakdownTitle','breakdownToggle','donut','donutTotal','breakdownList','breakdownEmpty',      'exportBtn','importBtn','importFile','demoBanner','clearDemoBtn','storageBanner','resetAllBtn',
      'toastRegion','modalRoot','drawerRoot',
      'pageNav','homeOverview','homeChart','chartAxis','avgIncome','avgExpense',
      'pageKicker','pageTitle','pageSubtitle',
      'analyticsIncome','analyticsExpense','analyticsBalance','analyticsIncomeCount','analyticsExpenseCount','analyticsBalanceNote'
    ];
    for (const id of ids) els[id] = $(id);
  }

  // ===== seed =====
  /** Build demo transactions relative to real today. */
  function buildDemoTransactions() {
    const now = new Date();
    const today = now.getDate();
    const base = new Date(now.getFullYear(), now.getMonth(), 1, 12, 0, 0, 0);
    const txs = [];
    for (const item of DEMO_SEED) {
      const d = new Date(base.getFullYear(), base.getMonth() - item.monthsAgo, 1, 12, 0, 0, 0);
      const y = d.getFullYear();
      const m = d.getMonth();
      const lastDay = new Date(y, m + 1, 0).getDate();
      let day = item.day;
      if (item.monthsAgo === 0) day = Math.min(day, today);
      day = Math.min(day, lastDay);
      const isoDate = y + '-' + pad2(m + 1) + '-' + pad2(day);
      const minutes = 9 * 60 + item.n * 7;
      const hh = pad2(Math.floor(minutes / 60) % 24);
      const mm = pad2(minutes % 60);
      const createdAt = isoDate + 'T' + hh + ':' + mm + ':00.000Z';
      txs.push({
        id: makeId() + '_' + item.n,
        type: item.type,
        amount: item.amount,
        category: item.category,
        date: isoDate,
        comment: item.comment,
        createdAt: createdAt,
        demo: true
      });
    }
    // newest created first for stable ordering
    txs.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (a.createdAt < b.createdAt ? 1 : -1)));
    return txs;
  }

  // ===== mutations =====
  /** Find transaction by id. */
  function findTx(id) {
    if (!id) return null;
    return state.transactions.find(t => t.id === id) || null;
  }

  /** Add a new transaction from form state. Returns created tx or null. */
  function addTransaction(data) {
    const tx = {
      id: makeId(),
      type: data.type,
      amount: data.amount,
      category: data.category,
      date: data.date,
      comment: String(data.comment || '').trim().slice(0, MAX_COMMENT),
      createdAt: new Date().toISOString(),
      demo: false
    };
    state.transactions.push(tx);
    saveData();
    state.lastAddedId = tx.id;
    state.visibleLimit = PAGE_SIZE;
    return tx;
  }

  /** Update existing transaction in place (id/createdAt preserved). */
  function updateTransaction(id, data) {
    const tx = findTx(id);
    if (!tx) return null;
    tx.type = data.type;
    tx.amount = data.amount;
    tx.category = data.category;
    tx.date = data.date;
    tx.comment = String(data.comment || '').trim().slice(0, MAX_COMMENT);
    return tx;
  }

  /** Schedule undo snapshot. */
  function scheduleUndo(txs, message) {
    clearUndo();
    if (!txs || !txs.length) return;
    state.undo = { txs: txs.slice(), message: message, timer: null };
    state.undo.timer = setTimeout(() => {
      if (!state.undo) return;
      const el = state.undo.toastEl;
      if (el) {
        const btn = qs('.toast-action-btn', el);
        if (btn) btn.remove();
        const prog = qs('.toast-progress-bar', el);
        if (prog) prog.style.animation = 'none';
      }
      state.undo = null;
    }, UNDO_DURATION);
  }

  /** Clear undo timer/snapshot. */
  function clearUndo() {
    if (state.undo && state.undo.timer) {
      clearTimeout(state.undo.timer);
      state.undo.timer = null;
    }
    state.undo = null;
  }

  /** Perform undo from snapshot. */
  function performUndo() {
    if (!state.undo) return;
    const txs = state.undo.txs.slice();
    const ids = new Set(txs.map(t => t.id));
    state.transactions = state.transactions.filter(t => !ids.has(t.id));
    state.transactions.push(...txs);
    state.visibleLimit = PAGE_SIZE;
    saveData();
    clearUndo();
    toast('Восстановлено: ' + txs.length, { type: 'success' });
    renderAll();
  }

  /** Delete one or many transactions by id, with undo snapshot. */
  function deleteTransactions(ids) {
    const idSet = new Set(ids);
    const removed = state.transactions.filter(t => idSet.has(t.id));
    if (!removed.length) return 0;
    state.transactions = state.transactions.filter(t => !idSet.has(t.id));
    for (const id of idSet) state.selectedIds.delete(id);
    if (state.editingId && idSet.has(state.editingId)) resetForm();
    if (state.drawerId && idSet.has(state.drawerId)) closeDrawer();
    saveData();
    state.visibleLimit = PAGE_SIZE;
    if (removed.length === 1) {
      scheduleUndo(removed, 'Операция удалена');
      toast('Операция удалена', {
        type: 'success',
        actionText: 'Отменить',
        onAction: performUndo,
        duration: UNDO_DURATION,
        undo: true
      });
    } else {
      scheduleUndo(removed, 'Удалено операций: ' + removed.length);
      toast('Удалено операций: ' + removed.length, {
        type: 'success',
        actionText: 'Отменить',
        onAction: performUndo,
        duration: UNDO_DURATION,
        undo: true
      });
    }
    renderAll();
    return removed.length;
  }

  /** Remove all demo records with undo toast. */
  function clearDemoData() {
    const removed = state.transactions.filter(t => t.demo === true);
    if (!removed.length) return;
    const ids = new Set(removed.map(t => t.id));
    state.transactions = state.transactions.filter(t => !ids.has(t.id));
    for (const id of ids) {
      state.selectedIds.delete(id);
      if (state.editingId === id) resetForm();
      if (state.drawerId === id) closeDrawer();
    }
    saveData();
    state.visibleLimit = PAGE_SIZE;
    scheduleUndo(removed, 'Демо-данные очищены');
    toast('Демо-данные очищены', { type: 'success', actionText: 'Отменить', onAction: performUndo, duration: UNDO_DURATION, undo: true });
    renderAll();
  }

  /** Remove all data with undo toast. */
  function clearAllData() {
    const removed = state.transactions.slice();
    if (!removed.length) {
      toast('Все данные удалены', { type: 'info' });
      return;
    }
    state.transactions = [];
    state.selectedIds.clear();
    state.drawerId = null;
    resetForm();
    closeDrawer();
    saveData();
    state.visibleLimit = PAGE_SIZE;
    scheduleUndo(removed, 'Все данные удалены');
    toast('Все данные удалены', { type: 'success', actionText: 'Отменить', onAction: performUndo, duration: UNDO_DURATION, undo: true });
    renderAll();
  }

  /** Replace all transactions (import). */
  function replaceAllTransactions(txs) {
    state.transactions = txs.slice();
    state.selectedIds.clear();
    state.drawerId = null;
    state.editingId = null;
    closeDrawer();
    resetForm();
    saveData();
    state.visibleLimit = PAGE_SIZE;
    renderAll();
  }

  // ===== render: derived data =====
  /** Select transactions for the active period. */
  function getPeriodTransactions() {
    const p = state.period;
    if (p.mode === 'all') return state.transactions.slice();
    const key = p.year + '-' + pad2(p.month + 1);
    return state.transactions.filter(t => monthKeyFromISO(t.date) === key);
  }

  /** Compute previous calendar month key. */
  function previousMonthKey() {
    const p = state.period;
    const d = new Date(p.year, p.month - 1, 1, 12, 0, 0, 0);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1);
  }

  /** Compute totals for a given array of transactions. */
  function computeTotals(txs) {
    let income = 0, expense = 0, incomeCount = 0, expenseCount = 0;
    for (const t of txs) {
      if (t.type === 'income') { income += t.amount; incomeCount++; }
      else { expense += t.amount; expenseCount++; }
    }
    income = Math.round(income * 100) / 100;
    expense = Math.round(expense * 100) / 100;
    return { income, expense, incomeCount, expenseCount, balance: Math.round((income - expense) * 100) / 100 };
  }

  /** Apply filters + sort to period transactions. */
  function getFilteredTransactions() {
    const f = state.filters;
    let list = getPeriodTransactions();
    if (f.type !== 'all') list = list.filter(t => t.type === f.type);
    if (f.category !== 'all') list = list.filter(t => t.category === f.category);
    if (f.search) {
      const q = f.search.toLocaleLowerCase('ru-RU');
      list = list.filter(t => {
        const cat = getCategory(t.category);
        const catName = cat ? cat.name : '';
        return String(t.comment || '').toLocaleLowerCase('ru-RU').includes(q) || catName.toLocaleLowerCase('ru-RU').includes(q);
      });
    }
    const sort = f.sort;
    list.sort((a, b) => {
      if (sort === 'amount_desc') return b.amount - a.amount || cmpISO(b.date, a.date) || (b.createdAt < a.createdAt ? -1 : 1);
      if (sort === 'amount_asc') return a.amount - b.amount || cmpISO(b.date, a.date) || (a.createdAt < b.createdAt ? -1 : 1);
      if (sort === 'date_asc') return cmpISO(a.date, b.date) || (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0);
      // date_desc default
      return cmpISO(b.date, a.date) || (a.createdAt > b.createdAt ? -1 : a.createdAt < b.createdAt ? 1 : 0);
    });
    return list;
  }

  /** Whether dates should be grouped by day. */
  function isDateSort() {
    return state.filters.sort === 'date_desc' || state.filters.sort === 'date_asc';
  }

  // ===== render: count-up =====
  const countUpState = { income: null, expense: null, balance: null };

  /** Animate number from old value to new using single rAF. */
  function animateValue(el, key, from, to, formatter) {
    if (!el) return;
    if (el._raf) cancelAnimationFrame(el._raf);
    if (prefersReducedMotion() || from === to) {
      el.textContent = formatter(to);
      el._raf = null;
      return;
    }
    const start = performance.now();
    const duration = 450;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = from + (to - from) * eased;
      el.textContent = formatter(current);
      if (t < 1) {
        el._raf = requestAnimationFrame(tick);
      } else {
        el._raf = null;
        el.textContent = formatter(to);
      }
    };
    el._raf = requestAnimationFrame(tick);
  }

  /** Format count-up value for balance with sign. */
  function formatBalanceAnimated(v) {
    const rounded = Math.round(v * 100) / 100;
    if (rounded < 0) return '−' + formatMoney(Math.abs(rounded));
    return formatMoney(rounded);
  }

  // ===== render: summary =====
  /** Render period summary cards. */
  function renderSummary() {
    const txs = getPeriodTransactions();
    const totals = computeTotals(txs);
    const prevKey = previousMonthKey();

    animateValue(els.sumIncome, 'income', countUpState.income == null ? 0 : countUpState.income, totals.income, formatMoney);
    animateValue(els.sumExpense, 'expense', countUpState.expense == null ? 0 : countUpState.expense, totals.expense, formatMoney);
    animateValue(els.sumBalance, 'balance', countUpState.balance == null ? 0 : countUpState.balance, totals.balance, formatBalanceAnimated);
    countUpState.income = totals.income;
    countUpState.expense = totals.expense;
    countUpState.balance = totals.balance;

    if (totals.balance < 0) els.sumBalance.classList.add('negative');
    else els.sumBalance.classList.remove('negative');
    els.balanceCard.classList.toggle('negative', totals.balance < 0);

    const incomeSubOps = qs('.sub-ops', els.incomeSub);
    const expenseSubOps = qs('.sub-ops', els.expenseSub);
    if (incomeSubOps) incomeSubOps.textContent = pluralOps(totals.incomeCount);
    if (expenseSubOps) expenseSubOps.textContent = pluralOps(totals.expenseCount);

    const isMonth = state.period.mode === 'month';
    if (isMonth) {
      const prevTxs = state.transactions.filter(t => monthKeyFromISO(t.date) === prevKey);
      const prevTotals = computeTotals(prevTxs);
      renderDelta(els.incomeDelta, totals.income, prevTotals.income, 'income');
      renderDelta(els.expenseDelta, totals.expense, prevTotals.expense, 'expense');
    } else {
      els.incomeDelta.className = 'delta-chip';
      els.expenseDelta.className = 'delta-chip';
      els.incomeDelta.textContent = '';
      els.expenseDelta.textContent = '';
    }

    const rate = totals.income > 0 ? Math.round((totals.balance / totals.income) * 100) : null;
    els.balanceSub.textContent = rate === null ? 'Норма сбережений: —' : 'Норма сбережений: ' + rate + '%';
  }

  /** Render the home page monthly income/expense chart. */
  function renderHomeChart() {
    if (!els.homeChart) return;
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1, 12, 0, 0, 0);
      const key = d.getFullYear() + '-' + pad2(d.getMonth() + 1);
      months.push({
        key,
        label: new Intl.DateTimeFormat('ru-RU', { month: 'short' }).format(d).replace('.', ''),
        income: 0,
        expense: 0
      });
    }
    for (const t of state.transactions) {
      const key = monthKeyFromISO(t.date);
      const m = months.find(x => x.key === key);
      if (m) {
        if (t.type === 'income') m.income += t.amount;
        else m.expense += t.amount;
      }
    }
    const max = Math.max(1, ...months.flatMap(m => [m.income, m.expense]));
    const W = 720, H = 240, padX = 18, top = 14, bottom = 20;
    const plotH = H - top - bottom;
    const stepX = (W - padX * 2) / (months.length - 1);
    const y = v => top + plotH - (v / max) * plotH;
    const points = (kind) => months.map((m, i) => {
      const x = padX + i * stepX;
      return x.toFixed(1) + ',' + y(m[kind]).toFixed(1);
    }).join(' ');
    let svg = '';
    for (let i = 0; i <= 4; i++) {
      const gy = top + (plotH / 4) * i;
      svg += '<line x1="' + padX + '" y1="' + gy.toFixed(1) + '" x2="' + (W - padX) + '" y2="' + gy.toFixed(1) + '" stroke="rgba(148,163,184,0.14)" stroke-width="1"/>';
    }
    svg += '<polyline points="' + points('income') + '" fill="none" stroke="#34D399" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
    svg += '<polyline points="' + points('expense') + '" fill="none" stroke="#FB7185" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
    months.forEach((m, i) => {
      const x = padX + i * stepX;
      svg += '<circle cx="' + x.toFixed(1) + '" cy="' + y(m.income).toFixed(1) + '" r="4.5" fill="#34D399" stroke="#10182B" stroke-width="2"/>';
      svg += '<circle cx="' + x.toFixed(1) + '" cy="' + y(m.expense).toFixed(1) + '" r="4.5" fill="#FB7185" stroke="#10182B" stroke-width="2"/>';
    });
    els.homeChart.innerHTML = svg;
    if (els.chartAxis) els.chartAxis.innerHTML = months.map(m => '<span>' + escapeHTML(m.label) + '</span>').join('');

    const periodTxs = getPeriodTransactions();
    const totals = computeTotals(periodTxs);
    const incAvg = totals.incomeCount ? Math.round((totals.income / totals.incomeCount) * 100) / 100 : 0;
    const expAvg = totals.expenseCount ? Math.round((totals.expense / totals.expenseCount) * 100) / 100 : 0;
    if (els.avgIncome) els.avgIncome.textContent = formatMoney(incAvg);
    if (els.avgExpense) els.avgExpense.textContent = formatMoney(expAvg);
  }

  /** Render analytics KPI cards above the donut. */
  function renderAnalyticsStats() {
    const totals = computeTotals(getPeriodTransactions());
    if (els.analyticsIncome) els.analyticsIncome.textContent = formatMoney(totals.income);
    if (els.analyticsExpense) els.analyticsExpense.textContent = formatMoney(totals.expense);
    if (els.analyticsBalance) els.analyticsBalance.textContent = formatBalanceAnimated(totals.balance);
    if (els.analyticsIncomeCount) els.analyticsIncomeCount.textContent = pluralOps(totals.incomeCount);
    if (els.analyticsExpenseCount) els.analyticsExpenseCount.textContent = pluralOps(totals.expenseCount);
    if (els.analyticsBalanceNote) els.analyticsBalanceNote.textContent = state.period.mode === 'all' ? 'за всё время' : 'за период';
  }

  const PAGE_COPY = {
    home: ['Обзор', 'Главная', 'Краткая картина ваших финансов за выбранный период'],
    transactions: ['Управление', 'Транзакции', 'Добавляйте, фильтруйте и редактируйте операции'],
    analytics: ['Отчёты', 'Аналитика', 'Структура доходов и расходов по категориям']
  };

  /** Render SPA page visibility. */
  function renderPage() {
    const copy = PAGE_COPY[state.page] || PAGE_COPY.home;
    if (els.pageKicker) els.pageKicker.textContent = copy[0];
    if (els.pageTitle) els.pageTitle.textContent = copy[1];
    if (els.pageSubtitle) els.pageSubtitle.textContent = copy[2];
    qsa('[data-page-panel]').forEach(panel => {
      panel.hidden = panel.dataset.pagePanel !== state.page;
    });
    qsa('.page-tab', els.pageNav).forEach(tab => {
      const active = tab.dataset.page === state.page;
      tab.classList.toggle('active', active);
      if (active) tab.setAttribute('aria-current', 'page');
      else tab.removeAttribute('aria-current');
    });
  }

  /** Switch active SPA page. */
  function goToPage(page) {
    if (!['home', 'transactions', 'analytics'].includes(page)) return;
    state.page = page;
    renderPage();
    if (page === 'transactions' && state.editingId) {
      els.formCard.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
    }
  }

  /** Render delta chip. */
  function renderDelta(el, cur, prev, type) {
    el.className = 'delta-chip';
    el.textContent = '';
    if (!(prev > 0)) return;
    const delta = ((cur - prev) / prev) * 100;
    const rounded = Math.round(delta);
    const sign = rounded > 0 ? '+' : rounded < 0 ? '−' : '';
    const abs = Math.abs(rounded);
    const good = type === 'income' ? delta >= 0 : delta <= 0;
    const neutral = rounded === 0;
    el.textContent = sign + abs + '% к прошлому месяцу';
    el.classList.add('show');
    if (neutral) el.classList.add('neutral');
    else if (good) el.classList.add(delta > 0 ? 'up-good' : 'down-good');
    else el.classList.add(delta > 0 ? 'up-bad' : 'down-bad');
  }

  // ===== render: period =====
  /** Render period label and toggle states. */
  function renderPeriod() {
    const p = state.period;
    if (p.mode === 'all') {
      els.periodLabel.textContent = 'Весь период';
    } else {
      els.periodLabel.textContent = formatMonthLabel(p.year, p.month);
    }
    els.prevMonth.disabled = p.mode === 'all';
    els.nextMonth.disabled = p.mode === 'all';
    els.allTimeBtn.setAttribute('aria-pressed', p.mode === 'all' ? 'true' : 'false');
    const now = new Date();
    const isCurrent = p.mode === 'month' && p.year === now.getFullYear() && p.month === now.getMonth();
    els.todayBtn.hidden = isCurrent;
  }

  // ===== render: form =====
  /** Populate category select options for a type. */
  function fillCategories(type, selectedId) {
    const frag = document.createDocumentFragment();
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.disabled = true;
    placeholder.textContent = 'Выберите категорию';
    frag.appendChild(placeholder);
    for (const c of categoriesForType(type)) {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = c.emoji + ' ' + c.name;
      if (c.id === selectedId) opt.selected = true;
      frag.appendChild(opt);
    }
    els.category.replaceChildren(frag);
    if (!selectedId) els.category.value = '';
  }

  /** Populate filter category select with all categories. */
  function fillFilterCategories() {
    const frag = document.createDocumentFragment();
    const all = document.createElement('option');
    all.value = 'all';
    all.textContent = 'Все категории';
    frag.appendChild(all);
    for (const c of CATEGORIES) {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = c.emoji + ' ' + c.name + (c.type === 'income' ? ' · доход' : '');
      frag.appendChild(opt);
    }
    els.filterCategory.replaceChildren(frag);
    els.filterCategory.value = state.filters.category;
  }

  /** Set form type and rebuild categories. */
  function setFormType(type, keepCategory) {
    els.typeExpenseBtn.classList.toggle('active', type === 'expense');
    els.typeIncomeBtn.classList.toggle('active', type === 'income');
    els.typeExpenseBtn.setAttribute('aria-pressed', type === 'expense' ? 'true' : 'false');
    els.typeIncomeBtn.setAttribute('aria-pressed', type === 'income' ? 'true' : 'false');
    let selected = keepCategory ? els.category.value : '';
    if (selected && getCategory(selected) && getCategory(selected).type !== type) selected = '';
    fillCategories(type, selected);
  }

  /** Current form type. */
  function getFormType() {
    return els.typeIncomeBtn.classList.contains('active') ? 'income' : 'expense';
  }

  /** Clear a field error. */
  function clearFieldError(input, errorEl) {
    errorEl.textContent = '';
    errorEl.classList.remove('show');
    input.classList.remove('has-error');
    input.setAttribute('aria-invalid', 'false');
  }

  /** Show a field error. */
  function showFieldError(input, errorEl, message) {
    errorEl.textContent = message;
    errorEl.classList.add('show');
    input.classList.add('has-error');
    input.setAttribute('aria-invalid', 'true');
  }

  /** Validate form. Returns payload or null. */
  function validateForm() {
    clearFieldError(els.amount, els.amountError);
    clearFieldError(els.category, els.categoryError);
    clearFieldError(els.date, els.dateError);
    let firstError = null;

    const parsed = parseAmount(els.amount.value);
    if (!parsed.ok) {
      showFieldError(els.amount, els.amountError, parsed.error);
      firstError = els.amount;
    }
    if (!els.category.value) {
      showFieldError(els.category, els.categoryError, 'Выберите категорию');
      if (!firstError) firstError = els.category;
    }
    if (!els.date.value || !isValidDateISO(els.date.value)) {
      showFieldError(els.date, els.dateError, 'Укажите дату');
      if (!firstError) firstError = els.date;
    }
    if (firstError) {
      firstError.focus();
      return null;
    }
    const cat = getCategory(els.category.value);
    if (!cat || cat.type !== getFormType()) {
      showFieldError(els.category, els.categoryError, 'Выберите категорию');
      els.category.focus();
      return null;
    }
    return {
      type: getFormType(),
      amount: parsed.value,
      category: els.category.value,
      date: els.date.value,
      comment: els.comment.value.trim().slice(0, MAX_COMMENT)
    };
  }

  /** Reset form to defaults. */
  function resetForm() {
    state.editingId = null;
    els.txForm.reset();
    setFormType('expense', false);
    els.amount.value = '';
    els.date.value = todayISO();
    els.comment.value = '';
    els.commentCount.textContent = '0/200';
    els.commentCount.classList.remove('near');
    clearFieldError(els.amount, els.amountError);
    clearFieldError(els.category, els.categoryError);
    clearFieldError(els.date, els.dateError);
    els.formTitle.textContent = 'Новая операция';
    els.formModeBadge.textContent = 'добавление';
    els.submitBtn.querySelector('.btn-text').textContent = 'Добавить';
    els.cancelEditBtn.hidden = true;
    els.formCard.classList.remove('editing');
  }

  /** Enter edit mode for a transaction. */
  function startEdit(id) {
    const tx = findTx(id);
    if (!tx) return;
    state.editingId = id;
    setFormType(tx.type, false);
    els.amount.value = String(tx.amount);
    fillCategories(tx.type, tx.category);
    els.date.value = tx.date;
    els.comment.value = tx.comment || '';
    els.commentCount.textContent = (tx.comment || '').length + '/200';
    els.commentCount.classList.toggle('near', (tx.comment || '').length > 180);
    clearFieldError(els.amount, els.amountError);
    clearFieldError(els.category, els.categoryError);
    clearFieldError(els.date, els.dateError);
    els.formTitle.textContent = 'Редактирование операции';
    els.formModeBadge.textContent = 'изменение';
    els.submitBtn.querySelector('.btn-text').textContent = 'Сохранить';
    els.cancelEditBtn.hidden = false;
    els.formCard.classList.add('editing');
    closeDrawer();
    goToPage('transactions');
    els.formCard.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
    els.amount.focus();
  }

  // ===== render: list =====
  /** Build highlighted HTML for user text. */
  function highlightHTML(text, query) {
    const escaped = escapeHTML(text == null ? '' : String(text));
    const q = String(query || '').trim();
    if (!q) return escaped;
    const escapedQuery = escapeHTML(q);
    if (!escapedQuery) return escaped;
    const lowerText = escaped.toLocaleLowerCase('ru-RU');
    const lowerQuery = escapedQuery.toLocaleLowerCase('ru-RU');
    let out = '';
    let pos = 0;
    let idx = lowerText.indexOf(lowerQuery, pos);
    let guard = 0;
    while (idx !== -1 && guard++ < 1000) {
      out += escaped.slice(pos, idx) + '<mark class="hl">' + escaped.slice(idx, idx + escapedQuery.length) + '</mark>';
      pos = idx + escapedQuery.length;
      idx = lowerText.indexOf(lowerQuery, pos);
    }
    out += escaped.slice(pos);
    return out;
  }

  /** Compute net for a day group. */
  function dayNet(txs) {
    let sum = 0;
    for (const t of txs) sum += t.type === 'income' ? t.amount : -t.amount;
    return Math.round(sum * 100) / 100;
  }

  /** Build a single transaction row HTML. */
  function buildRowHTML(tx, showDate, query, flashNewId) {
    const cat = getCategory(tx.category) || { name: tx.category || 'Прочее', emoji: '📦', color: '#94A3B8' };
    const selected = state.selectedIds.has(tx.id);
    const comment = tx.comment || '';
    const commentHTML = comment
      ? highlightHTML(comment, query)
      : '<span class="tx-comment-empty">Без комментария</span>';
    const catNameHTML = highlightHTML(cat.name, query);
    const badgeStyle = 'background:' + hexToRGBA(cat.color, .18) + ';border-color:' + hexToRGBA(cat.color, .35) + ';color:' + cat.color;
    const signClass = tx.type === 'income' ? 'income' : 'expense';
    const when = showDate ? formatDateLong(tx.date) : '';
    const isNew = flashNewId === tx.id && !prefersReducedMotion();
    return '<div class="tx-row' + (isNew ? ' is-new' : '') + (selected ? ' is-selected' : '') + '"' +
      ' tabindex="0" role="button" data-id="' + escapeHTML(tx.id) + '"' +
      ' aria-label="' + escapeHTML(cat.name + ' · ' + formatSignedMoney(tx.amount, tx.type) + ' · ' + formatDateLong(tx.date)) + '">' +
      '<label class="tx-check" aria-label="Выбрать операцию">' +
        '<input type="checkbox" class="chk tx-checkbox" data-id="' + escapeHTML(tx.id) + '"' + (selected ? ' checked' : '') + '>' +
        '<span class="chk-box" aria-hidden="true"></span>' +
      '</label>' +
      '<span class="tx-badge" style="' + badgeStyle + '" aria-hidden="true">' + escapeHTML(cat.emoji) + '</span>' +
      '<span class="tx-main">' +
        '<span class="tx-cat">' + catNameHTML + '</span>' +
        '<span class="tx-comment' + (comment ? '' : ' empty') + '">' + commentHTML + '</span>' +
        (showDate ? '<span class="tx-date-inline">' + escapeHTML(when) + '</span>' : '') +
      '</span>' +
      '<span class="tx-amount-wrap">' +
        '<span class="tx-amount ' + signClass + '">' + formatSignedMoney(tx.amount, tx.type) + '</span>' +
        '<span class="tx-time">' + escapeHTML(formatTime(tx.createdAt)) + '</span>' +
      '</span>' +
      '<span class="tx-actions">' +
        '<button type="button" class="action-btn action-edit" data-id="' + escapeHTML(tx.id) + '" aria-label="Редактировать операцию" title="Редактировать">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>' +
        '</button>' +
        '<button type="button" class="action-btn action-btn-danger action-delete" data-id="' + escapeHTML(tx.id) + '" aria-label="Удалить операцию" title="Удалить">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>' +
        '</button>' +
      '</span>' +
    '</div>';
  }

  /** Render filtered list with grouping and pagination. */
  function renderList() {
    const flashNewId = state.lastAddedId;
    const all = getFilteredTransactions();
    const slice = all.slice(0, state.visibleLimit);
    const q = state.filters.search;
    const grouped = isDateSort();
    const parts = [];

    if (grouped) {
      let currentDate = null;
      let bucket = [];
      const flush = () => {
        if (!currentDate) return;
        const net = dayNet(bucket);
        const netClass = net > 0 ? 'positive' : net < 0 ? 'negative' : '';
        parts.push('<div class="day-group"><div class="day-header"><span class="day-label">' + escapeHTML(formatDayHeader(currentDate)) + '</span>' +
          '<span class="day-net ' + netClass + '">' + formatSignedMoney(net, net < 0 ? 'expense' : 'income') + '</span></div>');
        for (const tx of bucket) parts.push(buildRowHTML(tx, false, q, flashNewId));
        parts.push('</div>');
      };
      for (const tx of slice) {
        if (tx.date !== currentDate) {
          flush();
          currentDate = tx.date;
          bucket = [];
        }
        bucket.push(tx);
      }
      flush();
    } else {
      for (const tx of slice) parts.push(buildRowHTML(tx, true, q, flashNewId));
    }

    els.txList.innerHTML = parts.join('');
    els.shownCount.textContent = String(all.length); // "Показано: N" reflects filtered total
    els.listMeta.textContent = slice.length < all.length ? 'загружено ' + slice.length + ' из ' + all.length : '';
    const remaining = all.length - slice.length;
    els.loadMoreBtn.hidden = remaining <= 0;
    if (remaining > 0) els.loadMoreBtn.textContent = 'Показать ещё 200 (осталось ' + remaining + ')';
    else els.loadMoreBtn.textContent = 'Показать ещё 200';

    // empty state logic
    const periodTxs = getPeriodTransactions();
    let mode = '';
    let title = '', text = '', showAdd = false, showReset = false;
    if (state.transactions.length === 0) {
      mode = 'none';
      title = 'Пока нет операций';
      text = 'Добавьте первый доход или расход — форма слева.';
      showAdd = true;
    } else if (periodTxs.length === 0) {
      mode = 'period';
      title = 'За этот период ничего нет';
      text = 'Выберите другой месяц или добавьте операцию за этот период.';
      showAdd = false;
    } else if (all.length === 0) {
      mode = 'filters';
      title = 'Ничего не найдено';
      text = 'Попробуйте изменить фильтры или поисковый запрос.';
      showReset = true;
    }
    els.emptyState.hidden = !mode;
    els.txList.hidden = !!mode;
    if (mode) {
      els.emptyTitle.textContent = title;
      els.emptyText.textContent = text;
      els.emptyAddBtn.hidden = !showAdd;
      els.emptyResetFiltersBtn.hidden = !showReset;
    }
    state.lastAddedId = null;
    updateSelectAllState(slice);
  }

  /** Update select-all checkbox state. */
  function updateSelectAllState(visibleSlice) {
    const list = visibleSlice || getFilteredTransactions().slice(0, state.visibleLimit);
    if (!list.length) {
      els.selectAllVisible.checked = false;
      els.selectAllVisible.indeterminate = false;
      els.selectAllVisible.disabled = true;
      return;
    }
    els.selectAllVisible.disabled = false;
    let selected = 0;
    for (const tx of list) if (state.selectedIds.has(tx.id)) selected++;
    els.selectAllVisible.checked = selected === list.length;
    els.selectAllVisible.indeterminate = selected > 0 && selected < list.length;
  }

  /** Render bulk bar. */
  function renderBulkBar() {
    const n = state.selectedIds.size;
    els.bulkBar.classList.toggle('show', n > 0);
    els.bulkBar.setAttribute('aria-hidden', n > 0 ? 'false' : 'true');
    els.bulkCount.textContent = String(n);
  }

  // ===== render: analytics =====
  /** Aggregate by category for a type over the whole period. */
  function aggregateByCategory(type) {
    const map = new Map();
    for (const t of getPeriodTransactions()) {
      if (t.type !== type) continue;
      const prev = map.get(t.category) || { total: 0, count: 0 };
      prev.total += t.amount;
      prev.count += 1;
      map.set(t.category, prev);
    }
    const rows = [];
    for (const [id, info] of map.entries()) {
      const cat = getCategory(id) || { name: id, emoji: '📦', color: '#94A3B8' };
      rows.push({
        id,
        name: cat.name,
        emoji: cat.emoji,
        color: cat.color,
        total: Math.round(info.total * 100) / 100,
        count: info.count
      });
    }
    rows.sort((a, b) => b.total - a.total);
    return rows;
  }

  /** Render donut + legend bars. */
  function renderAnalytics() {
    const type = els.breakdownToggle.querySelector('.seg-btn.active')?.dataset.breakdown || 'expense';
    els.breakdownTitle.textContent = type === 'expense' ? 'Структура расходов' : 'Структура доходов';
    const rows = aggregateByCategory(type);
    const total = rows.reduce((s, r) => s + r.total, 0);
    const roundedTotal = Math.round(total * 100) / 100;
    els.donutTotal.textContent = formatMoney(roundedTotal);

    const body = els.donut.parentElement.parentElement;
    if (!rows.length || roundedTotal <= 0) {
      els.donut.classList.add('is-empty');
      els.donut.style.background = '';
      els.breakdownList.innerHTML = '';
      els.breakdownEmpty.hidden = false;
      body.classList.add('is-empty');
      return;
    }
    body.classList.remove('is-empty');
    els.breakdownEmpty.hidden = true;
    els.donut.classList.remove('is-empty');

    let acc = 0;
    const stops = [];
    for (const r of rows) {
      const pct = r.total / roundedTotal * 100;
      const start = acc;
      acc += pct;
      const light = hexToRGBA(r.color, 1);
      stops.push(r.color + ' ' + start.toFixed(3) + '%', light + ' ' + acc.toFixed(3) + '%');
    }
    els.donut.style.background = 'conic-gradient(' + stops.join(',') + ')';

    const max = rows[0].total || 1;
    const html = rows.map(r => {
      const pct = Math.round((r.total / roundedTotal) * 100);
      const width = Math.max(2, (r.total / max) * 100);
      return '<div class="breakdown-row">' +
        '<div class="breakdown-label" title="' + escapeHTML(r.name) + '">' +
          '<span class="breakdown-dot" style="background:' + r.color + '"></span>' +
          '<span class="breakdown-emoji" aria-hidden="true">' + escapeHTML(r.emoji) + '</span>' +
          '<span class="breakdown-name">' + escapeHTML(r.name) + '</span>' +
        '</div>' +
        '<div class="breakdown-track"><div class="breakdown-bar" style="background:linear-gradient(90deg,' + r.color + ',' + hexToRGBA(r.color, .55) + ')" data-width="' + width.toFixed(2) + '"></div></div>' +
        '<div class="breakdown-meta">' +
          '<span class="breakdown-amount">' + formatMoney(r.total) + '</span>' +
          '<span class="breakdown-pct">' + pct + '%</span>' +
          '<span class="breakdown-count">' + pluralOps(r.count) + '</span>' +
        '</div>' +
      '</div>';
    }).join('');
    els.breakdownList.innerHTML = html;
    // animate widths next frame
    const setWidths = () => qsa('.breakdown-bar', els.breakdownList).forEach(bar => {
      bar.style.width = bar.dataset.width + '%';
    });
    if (prefersReducedMotion()) setWidths();
    else requestAnimationFrame(() => requestAnimationFrame(setWidths));
  }

  // ===== render: banners =====
  /** Show/hide demo banner. */
  function renderDemoBanner() {
    const hasDemo = state.transactions.some(t => t.demo === true);
    els.demoBanner.classList.toggle('show', hasDemo);
  }

  /** Show storage banner. */
  function showStorageBanner() {
    els.storageBanner.classList.add('show');
  }

  /** Master render. */
  function renderAll() {
    renderPage();
    renderPeriod();
    renderSummary();
    renderHomeChart();
    renderAnalyticsStats();
    renderList();
    renderAnalytics();
    renderDemoBanner();
    renderBulkBar();
  }

  // ===== components: toast =====
  const TOAST_ICONS = {
    success: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/></svg>',
    error: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/></svg>',
    warn: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2 20h20L12 3Z"/><path d="M12 9v5M12 17h.01"/></svg>',
    info: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/></svg>'
  };

  /** Show a toast notification. */
  function toast(message, options) {
    const o = Object.assign({ type: 'info', actionText: '', onAction: null, duration: TOAST_DURATION, undo: false }, options || {});
    const el = document.createElement('div');
    el.className = 'toast toast-' + (['success','error','warn','info'].includes(o.type) ? o.type : 'info');
    el.setAttribute('role', o.type === 'error' ? 'alert' : 'status');

    const row = document.createElement('div');
    row.className = 'toast-row';
    const icon = document.createElement('span');
    icon.className = 'toast-icon';
    icon.innerHTML = TOAST_ICONS[o.type] || TOAST_ICONS.info;
    const msg = document.createElement('div');
    msg.className = 'toast-msg';
    msg.textContent = message; // safe: user text is never raw HTML here
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'toast-close';
    close.setAttribute('aria-label', 'Закрыть уведомление');
    close.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    row.append(icon, msg, close);

    const progress = document.createElement('div');
    progress.className = 'toast-progress';
    const bar = document.createElement('div');
    bar.className = 'toast-progress-bar';
    bar.style.animationDuration = o.duration + 'ms';
    if (prefersReducedMotion()) bar.style.animation = 'none';
    progress.appendChild(bar);

    el.append(row, progress);
    if (o.actionText && typeof o.onAction === 'function') {
      const actions = document.createElement('div');
      actions.className = 'toast-actions';
      const action = document.createElement('button');
      action.type = 'button';
      action.className = 'toast-action-btn';
      action.textContent = o.actionText;
      action.addEventListener('click', () => {
        if (o.undo && !state.undo) return;
        try { o.onAction(); } finally { removeToast(el); }
      });
      actions.appendChild(action);
      el.appendChild(actions);
      if (o.undo && state.undo) state.undo.toastEl = el;
    }

    els.toastRegion.appendChild(el);
    while (els.toastRegion.children.length > 4) els.toastRegion.firstElementChild.remove();

    let timer = null;
    const removeToast = (node) => {
      if (!node || !node.isConnected) return;
      node.classList.add('leaving');
      setTimeout(() => node.remove(), prefersReducedMotion() ? 0 : 190);
    };
    close.addEventListener('click', () => {
      if (o.undo && state.undo && state.undo.toastEl === el) {
        clearUndo();
      }
      removeToast(el);
    });
    timer = setTimeout(() => removeToast(el), o.duration);
    el._closeTimer = timer;
    return el;
  }

  // ===== components: modal =====
  let modalFocusPrev = null;
  let modalOnConfirm = null;

  /** Close the confirm modal. */
  function closeModal() {
    if (!els.modalRoot.classList.contains('show')) return;
    els.modalRoot.classList.remove('show');
    els.modalRoot.setAttribute('aria-hidden', 'true');
    els.modalRoot.innerHTML = '';
    modalOnConfirm = null;
    if (modalFocusPrev && typeof modalFocusPrev.focus === 'function') {
      try { modalFocusPrev.focus(); } catch (e) { /* ignore */ }
    }
    modalFocusPrev = null;
  }

  /** Open a confirm dialog. */
  function openConfirm(opts) {
    const o = Object.assign({ title: 'Подтвердить', body: '', confirmText: 'Подтвердить', danger: false, onConfirm: null }, opts || {});
    closeModal();
    modalFocusPrev = document.activeElement;
    modalOnConfirm = o.onConfirm;

    const scrim = document.createElement('div');
    scrim.className = 'modal-scrim';
    const card = document.createElement('div');
    card.className = 'modal';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-labelledby', 'modalTitle');
    card.setAttribute('aria-describedby', 'modalBody');

    const title = document.createElement('h2');
    title.className = 'modal-title';
    title.id = 'modalTitle';
    title.textContent = o.title;
    const body = document.createElement('p');
    body.className = 'modal-body';
    body.id = 'modalBody';
    body.textContent = o.body;
    const actions = document.createElement('div');
    actions.className = 'modal-actions';

    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'btn btn-ghost';
    cancel.textContent = 'Отмена';
    const confirm = document.createElement('button');
    confirm.type = 'button';
    confirm.className = 'btn ' + (o.danger ? 'btn-danger' : 'btn-primary');
    confirm.textContent = o.confirmText;

    cancel.addEventListener('click', closeModal);
    confirm.addEventListener('click', () => {
      const cb = modalOnConfirm;
      closeModal();
      if (typeof cb === 'function') cb();
    });

    actions.append(cancel, confirm);
    card.append(title, body, actions);
    scrim.appendChild(card);
    scrim.addEventListener('mousedown', (e) => {
      if (e.target === scrim) closeModal();
    });

    els.modalRoot.replaceChildren(scrim);
    els.modalRoot.classList.add('show');
    els.modalRoot.setAttribute('aria-hidden', 'false');

    // trap tab
    card.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const focusables = [cancel, confirm];
      const first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    (o.danger ? cancel : confirm).focus();
  }

  // ===== components: drawer =====
  let drawerFocusPrev = null;

  /** Close the details drawer. */
  function closeDrawer() {
    if (!els.drawerRoot.classList.contains('show')) return;
    els.drawerRoot.classList.remove('show');
    els.drawerRoot.setAttribute('aria-hidden', 'true');
    els.drawerRoot.innerHTML = '';
    state.drawerId = null;
    if (drawerFocusPrev && drawerFocusPrev.isConnected && typeof drawerFocusPrev.focus === 'function') {
      try { drawerFocusPrev.focus(); } catch (e) { /* ignore */ }
    }
    drawerFocusPrev = null;
  }

  /** Open details drawer for a transaction. */
  function openDrawer(id) {
    const tx = findTx(id);
    if (!tx) return;
    closeDrawer();
    state.drawerId = id;
    drawerFocusPrev = document.activeElement;
    const cat = getCategory(tx.category) || { name: tx.category || 'Прочее', emoji: '📦', color: '#94A3B8' };
    const badgeStyle = 'background:' + hexToRGBA(cat.color, .18) + ';border-color:' + hexToRGBA(cat.color, .4) + ';color:' + cat.color;

    const scrim = document.createElement('div');
    scrim.className = 'drawer-scrim';
    const drawer = document.createElement('div');
    drawer.className = 'drawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.setAttribute('aria-label', 'Детали операции');

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'drawer-close';
    closeBtn.setAttribute('aria-label', 'Закрыть');
    closeBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';

    const head = document.createElement('div');
    head.className = 'drawer-head';
    const eyebrow = document.createElement('p');
    eyebrow.className = 'drawer-eyebrow';
    eyebrow.textContent = 'Детали операции';
    const badge = document.createElement('div');
    badge.className = 'drawer-badge';
    badge.setAttribute('style', badgeStyle);
    badge.setAttribute('aria-hidden', 'true');
    badge.textContent = cat.emoji;
    const amount = document.createElement('p');
    amount.className = 'drawer-amount ' + tx.type;
    amount.textContent = formatSignedMoney(tx.amount, tx.type);
    const chip = document.createElement('span');
    chip.className = 'drawer-cat-chip';
    chip.textContent = cat.emoji + ' ' + cat.name;
    head.append(eyebrow, badge, amount, chip);

    const details = document.createElement('div');
    details.className = 'drawer-details';
    const addRow = (label, value, muted) => {
      const row = document.createElement('div');
      row.className = 'drawer-row';
      const l = document.createElement('span');
      l.className = 'drawer-label';
      l.textContent = label;
      const v = document.createElement('span');
      v.className = 'drawer-value' + (muted ? ' muted' : '');
      v.textContent = value;
      row.append(l, v);
      details.appendChild(row);
    };
    addRow('Дата', formatDateLongWeekday(tx.date));
    addRow('Комментарий', tx.comment || 'Без комментария', !tx.comment);
    addRow('Тип', tx.type === 'income' ? 'Доход' : 'Расход');
    if (tx.demo) addRow('Источник', 'Демо-данные', true);

    const meta = document.createElement('p');
    meta.className = 'drawer-meta';
    meta.textContent = 'Создано: ' + formatDateTime(tx.createdAt);

    const actions = document.createElement('div');
    actions.className = 'drawer-actions';
    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn-primary';
    editBtn.textContent = 'Редактировать';
    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-danger';
    delBtn.textContent = 'Удалить';
    editBtn.addEventListener('click', () => startEdit(tx.id));
    delBtn.addEventListener('click', () => {
      openConfirm({
        title: 'Удалить операцию?',
        body: cat.name + ' · ' + formatSignedMoney(tx.amount, tx.type) + ' · ' + formatDateLong(tx.date),
        confirmText: 'Удалить',
        danger: true,
        onConfirm: () => deleteTransactions([tx.id])
      });
    });
    actions.append(editBtn, delBtn);

    drawer.append(closeBtn, head, details, meta, actions);
    scrim.appendChild(drawer);
    scrim.addEventListener('mousedown', (e) => {
      if (e.target === scrim) closeDrawer();
    });
    closeBtn.addEventListener('click', closeDrawer);
    drawer.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); closeDrawer(); }
    });

    els.drawerRoot.replaceChildren(scrim);
    els.drawerRoot.classList.add('show');
    els.drawerRoot.setAttribute('aria-hidden', 'false');
    closeBtn.focus();
  }

  // ===== events =====
  /** Handle form submit. */
  function onFormSubmit(e) {
    e.preventDefault();
    if (els.submitBtn.disabled) return;
    const payload = validateForm();
    if (!payload) return;
    els.submitBtn.disabled = true;

    if (state.editingId) {
      const id = state.editingId;
      updateTransaction(id, payload);
      saveData();
      resetForm();
      toast('Операция обновлена', { type: 'success' });
      els.amount.focus();
    } else {
      const tx = addTransaction(payload);
      if (tx) {
        const label = tx.type === 'income' ? 'Доход добавлен' : 'Расход добавлен';
        toast(label + ': ' + formatSignedMoney(tx.amount, tx.type), { type: 'success' });
        els.amount.value = '';
        els.category.value = '';
        els.comment.value = '';
        els.commentCount.textContent = '0/200';
        els.commentCount.classList.remove('near');
        clearFieldError(els.amount, els.amountError);
        clearFieldError(els.category, els.categoryError);
        els.amount.focus();
      }
    }
    renderAll();
    els.submitBtn.disabled = false;
  }

  /** Reset filters to defaults. */
  function resetFilters() {
    state.filters.type = 'all';
    state.filters.category = 'all';
    state.filters.search = '';
    state.filters.sort = 'date_desc';
    state.visibleLimit = PAGE_SIZE;
    qsa('.seg-btn', els.filterType).forEach(btn => {
      const active = btn.dataset.filterType === 'all';
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    els.filterCategory.value = 'all';
    els.searchInput.value = '';
    els.searchClear.classList.remove('show');
    els.sortSelect.value = 'date_desc';
    renderList();
  }

  /** Wire all event listeners once. */
  function initEvents() {
    // SPA page navigation
    if (els.pageNav) {
      els.pageNav.addEventListener('click', (e) => {
        const tab = e.target.closest('[data-page]');
        if (tab) goToPage(tab.dataset.page);
      });
    }
    qsa('[data-go-page]').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.goPage;
        goToPage(target);
        if (target === 'transactions' && btn.hasAttribute('data-focus-amount')) {
          requestAnimationFrame(() => {
            els.formCard.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
            els.amount.focus();
          });
        }
      });
    });

    // header scroll state
    window.addEventListener('scroll', () => {
      els.siteHeader.classList.toggle('scrolled', window.scrollY > 6);
    }, { passive: true });

    // period navigation
    els.prevMonth.addEventListener('click', () => {
      if (state.period.mode === 'all') return;
      const d = new Date(state.period.year, state.period.month - 1, 1, 12, 0, 0, 0);
      state.period.year = d.getFullYear();
      state.period.month = d.getMonth();
      state.visibleLimit = PAGE_SIZE;
      renderAll();
    });
    els.nextMonth.addEventListener('click', () => {
      if (state.period.mode === 'all') return;
      const d = new Date(state.period.year, state.period.month + 1, 1, 12, 0, 0, 0);
      state.period.year = d.getFullYear();
      state.period.month = d.getMonth();
      state.visibleLimit = PAGE_SIZE;
      renderAll();
    });
    els.allTimeBtn.addEventListener('click', () => {
      state.period.mode = state.period.mode === 'all' ? 'month' : 'all';
      if (state.period.mode === 'month') {
        const now = new Date();
        state.period.year = now.getFullYear();
        state.period.month = now.getMonth();
      }
      state.visibleLimit = PAGE_SIZE;
      renderAll();
    });
    els.todayBtn.addEventListener('click', () => {
      const now = new Date();
      state.period.mode = 'month';
      state.period.year = now.getFullYear();
      state.period.month = now.getMonth();
      state.visibleLimit = PAGE_SIZE;
      renderAll();
    });

    // form type
    els.typeExpenseBtn.addEventListener('click', () => setFormType('expense', true));
    els.typeIncomeBtn.addEventListener('click', () => setFormType('income', true));

    // validation clearing on input
    els.amount.addEventListener('input', () => clearFieldError(els.amount, els.amountError));
    els.category.addEventListener('change', () => clearFieldError(els.category, els.categoryError));
    els.date.addEventListener('input', () => clearFieldError(els.date, els.dateError));
    els.comment.addEventListener('input', () => {
      const len = els.comment.value.length;
      els.commentCount.textContent = len + '/200';
      els.commentCount.classList.toggle('near', len > 180);
    });

    // form submit
    els.txForm.addEventListener('submit', onFormSubmit);
    els.cancelEditBtn.addEventListener('click', () => {
      resetForm();
      renderAll();
      els.amount.focus();
    });

    // filter type
    els.filterType.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-filter-type]');
      if (!btn) return;
      state.filters.type = btn.dataset.filterType;
      qsa('.seg-btn', els.filterType).forEach(b => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      state.visibleLimit = PAGE_SIZE;
      renderList();
    });

    // filter category
    els.filterCategory.addEventListener('change', () => {
      state.filters.category = els.filterCategory.value;
      state.visibleLimit = PAGE_SIZE;
      renderList();
    });

    // search with debounce
    const applySearch = debounce(() => {
      state.filters.search = els.searchInput.value;
      state.visibleLimit = PAGE_SIZE;
      renderList();
    }, 150);
    els.searchInput.addEventListener('input', () => {
      els.searchClear.classList.toggle('show', els.searchInput.value.length > 0);
      applySearch();
    });
    els.searchClear.addEventListener('click', () => {
      els.searchInput.value = '';
      els.searchClear.classList.remove('show');
      state.filters.search = '';
      state.visibleLimit = PAGE_SIZE;
      renderList();
      els.searchInput.focus();
    });

    // sort
    els.sortSelect.addEventListener('change', () => {
      state.filters.sort = els.sortSelect.value;
      state.visibleLimit = PAGE_SIZE;
      renderList();
    });

    // list interactions (delegation)
    els.txList.addEventListener('change', (e) => {
      const cb = e.target.closest('.tx-checkbox');
      if (!cb) return;
      const id = cb.dataset.id;
      if (cb.checked) state.selectedIds.add(id);
      else state.selectedIds.delete(id);
      renderBulkBar();
      updateSelectAllState();
      const row = cb.closest('.tx-row');
      if (row) row.classList.toggle('is-selected', cb.checked);
    });
    els.txList.addEventListener('click', (e) => {
      const editBtn = e.target.closest('.action-edit');
      if (editBtn) { e.stopPropagation(); startEdit(editBtn.dataset.id); return; }
      const delBtn = e.target.closest('.action-delete');
      if (delBtn) {
        e.stopPropagation();
        const tx = findTx(delBtn.dataset.id);
        if (!tx) return;
        const cat = getCategory(tx.category) || { name: 'Прочее' };
        openConfirm({
          title: 'Удалить операцию?',
          body: cat.name + ' · ' + formatSignedMoney(tx.amount, tx.type) + ' · ' + formatDateLong(tx.date),
          confirmText: 'Удалить',
          danger: true,
          onConfirm: () => deleteTransactions([tx.id])
        });
        return;
      }
      if (e.target.closest('.tx-check')) return;
      const row = e.target.closest('.tx-row');
      if (row) openDrawer(row.dataset.id);
    });
    els.txList.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('tx-row')) {
        e.preventDefault();
        openDrawer(e.target.dataset.id);
      }
    });

    // select all
    els.selectAllVisible.addEventListener('change', () => {
      const visible = getFilteredTransactions().slice(0, state.visibleLimit);
      if (els.selectAllVisible.checked) visible.forEach(t => state.selectedIds.add(t.id));
      else visible.forEach(t => state.selectedIds.delete(t.id));
      renderList();
      renderBulkBar();
    });

    // load more
    els.loadMoreBtn.addEventListener('click', () => {
      state.visibleLimit += PAGE_SIZE;
      renderList();
    });

    // empty state actions
    els.emptyAddBtn.addEventListener('click', () => {
      goToPage('transactions');
      els.formCard.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
      els.amount.focus();
    });
    els.emptyResetFiltersBtn.addEventListener('click', resetFilters);

    // bulk actions
    els.bulkClearBtn.addEventListener('click', () => {
      state.selectedIds.clear();
      renderList();
      renderBulkBar();
    });
    els.bulkDeleteBtn.addEventListener('click', () => {
      const n = state.selectedIds.size;
      if (!n) return;
      openConfirm({
        title: 'Удалить ' + n + ' ' + opsWord(n) + '?',
        body: 'Выбранные операции будут удалены. Действие можно отменить в течение 6 секунд.',
        confirmText: 'Удалить',
        danger: true,
        onConfirm: () => deleteTransactions(Array.from(state.selectedIds))
      });
    });

    // analytics toggle
    els.breakdownToggle.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-breakdown]');
      if (!btn) return;
      qsa('.seg-btn', els.breakdownToggle).forEach(b => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      renderAnalytics();
    });

    // demo banner
    els.clearDemoBtn.addEventListener('click', clearDemoData);

    // reset all
    els.resetAllBtn.addEventListener('click', () => {
      openConfirm({
        title: 'Очистить все данные без возможности восстановления?',
        body: 'Отменить действие можно будет только в течение 6 секунд.',
        confirmText: 'Удалить',
        danger: true,
        onConfirm: clearAllData
      });
    });

    // export
    els.exportBtn.addEventListener('click', exportData);
    // import
    els.importBtn.addEventListener('click', () => els.importFile.click());
    els.importFile.addEventListener('change', handleImportFile);

    // global ESC closes topmost layers
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (els.modalRoot.classList.contains('show')) {
        e.preventDefault();
        closeModal();
      } else if (els.drawerRoot.classList.contains('show')) {
        e.preventDefault();
        closeDrawer();
      }
    });
  }

  // ===== import / export =====
  /** Export data as JSON file. */
  function exportData() {
    const payload = {
      version: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      transactions: state.transactions.slice()
    };
    let blob;
    try {
      blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    } catch (e) {
      toast('Не удалось подготовить файл экспорта', { type: 'error' });
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fintracker-backup-' + todayISO() + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Экспортировано операций: ' + state.transactions.length, { type: 'success' });
  }

  /** Handle selected import file. */
  function handleImportFile(e) {
    const file = e.target.files && e.target.files[0];
    const input = e.target;
    input.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      let parsed;
      try {
        parsed = JSON.parse(String(reader.result));
      } catch (err) {
        toast('Файл повреждён или несовместим. Импорт отменён.', { type: 'error' });
        return;
      }
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || parsed.version !== SCHEMA_VERSION || !Array.isArray(parsed.transactions)) {
        toast('Файл повреждён или несовместим. Импорт отменён.', { type: 'error' });
        return;
      }
      const seen = new Set();
      const valid = [];
      for (const raw of parsed.transactions) {
        const v = validateTransaction(raw, seen);
        if (!v) {
          toast('Файл повреждён или несовместим. Импорт отменён.', { type: 'error' });
          return;
        }
        valid.push(v);
      }
      const currentCount = state.transactions.length;
      openConfirm({
        title: 'Импортировать ' + valid.length + ' ' + opsWord(valid.length) + '?',
        body: 'Текущие данные (' + currentCount + ') будут заменены.',
        confirmText: 'Импорт',
        danger: false,
        onConfirm: () => {
          replaceAllTransactions(valid);
          toast('Импортировано операций: ' + valid.length, { type: 'success' });
        }
      });
    };
    reader.onerror = () => toast('Файл повреждён или несовместим. Импорт отменён.', { type: 'error' });
    reader.readAsText(file);
  }

  // ===== init =====
  /** Bootstrap the application. */
  function init() {
    cacheEls();

    // Entrance animation metadata
    const animTargets = [els.siteHeader, qs('.page-nav'), qs('.banners'), qs('.period-panel'), qs('.summary'), qs('#homeOverview'),
      qs('.form-card'), qs('.filters-card'), qs('.list-card'), qs('.analytics-card'), qs('.site-footer')].filter(Boolean);
    animTargets.forEach((el, i) => {
      el.setAttribute('data-anim', '');
      el.style.setProperty('--delay', (i * 60) + 'ms');
    });
    document.documentElement.classList.add('anim-ready');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      document.documentElement.classList.add('play');
      setTimeout(() => {
        document.documentElement.classList.remove('anim-ready', 'play');
        animTargets.forEach(el => { el.removeAttribute('data-anim'); el.style.removeProperty('--delay'); });
      }, 1200);
    }));

    storageAvailable = detectStorage();
    state.storageAvailable = storageAvailable;
    if (!storageAvailable) showStorageBanner();

    const loaded = storageAvailable ? loadData() : { transactions: [], corrupted: false };
    if (loaded.corrupted) {
      state.transactions = [];
      saveData();
      toast('Сохранённые данные были повреждены и сброшены. Резервная копия сохранена в браузере.', { type: 'warn', duration: 6000 });
    } else if (loaded.transactions === null) {
      // key absent -> seed demo
      state.transactions = buildDemoTransactions();
      saveData();
    } else {
      state.transactions = loaded.transactions;
    }

    const now = new Date();
    state.period.mode = 'month';
    state.period.year = now.getFullYear();
    state.period.month = now.getMonth();

    fillFilterCategories();
    resetForm();
    initEvents();
    goToPage('home');
    renderAll();
    els.siteHeader.classList.toggle('scrolled', window.scrollY > 6);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();

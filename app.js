/* ==========================================================================
   HALCYON · 2026 YEARBOOK
   All photos stay in this browser. No tracking. Default BGM streams from this site.
   ========================================================================== */
(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     Tiny helpers
     ------------------------------------------------------------------------ */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const pad2 = (n) => String(n).padStart(2, '0');
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const YEAR = 2026;
  const MONTHS = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
  const MONTH_EN = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  const MOOD_ORDER = ['happy', 'heal', 'chill', 'adventure', 'romance', 'surprise'];
  const MOODS = {
    happy: {
      label: '开心', color: '#FFD15C', soft: '#FFF0BE', icon: 'm-happy',
      blurb: '你的快乐很有感染力，连风都跟着笑。把这份好心情，继续带进新的一年吧。'
    },
    heal: {
      label: '治愈', color: '#7AD7BC', soft: '#DDF6EE', icon: 'm-heal',
      blurb: '你把平凡的日子，慢慢熬成了甜甜的糖。被你认真生活的样子，暖到了。'
    },
    chill: {
      label: '松弛', color: '#8AD2EA', soft: '#E2F4FB', icon: 'm-chill',
      blurb: '你没有追赶时间，而是和它并肩散步。慢下来的日子，也在悄悄发光。'
    },
    adventure: {
      label: '冒险', color: '#FF8B66', soft: '#FFE5DA', icon: 'm-adventure',
      blurb: '你总在路上，把未知走成了风景。勇敢出发的人，总会遇见新的故事。'
    },
    romance: {
      label: '浪漫', color: '#FFA6B8', soft: '#FFE5EB', icon: 'm-romance',
      blurb: '你认真收藏着那些让心跳漏拍的小事。原来浪漫，就藏在日常里。'
    },
    surprise: {
      label: '惊喜', color: '#C7B5F2', soft: '#EFEAFF', icon: 'm-surprise',
      blurb: '你总能在寻常里，捡到亮晶晶的意外。生活给你的彩蛋，都被你好好接住了。'
    }
  };
  const FRAMES = ['polaroid', 'postcard', 'classic'];
  const TAPES = ['coral', 'mint', 'yellow', 'lilac'];
  const TAPE_STYLES = {
    coral: ['#FFB5A6', '#FFE0D8'],
    mint: ['#A6E5D2', '#E5FAF3'],
    yellow: ['#FFE08B', '#FFF3C9'],
    lilac: ['#D7C8F6', '#F2ECFF']
  };

  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < String(str).length; i++) {
      h ^= String(str).charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function random() {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shorten(text, max) {
    const chars = Array.from(String(text || '').trim());
    if (chars.length <= max) return chars.join('');
    return chars.slice(0, max).join('').replace(/[，。；、！？\s]+$/g, '') + '…';
  }

  function parseDateParts(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
    if (!match) return null;
    const y = Number(match[1]);
    const mo = Number(match[2]);
    const d = Number(match[3]);
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    const date = new Date(y, mo - 1, d);
    if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
    return { y, mo, d, ms: date.getTime(), weekday: date.getDay() };
  }

  function localISO(date = new Date()) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
  }

  function todayISO() {
    return localISO(new Date());
  }

  function dateForMonth(month) {
    const now = new Date();
    if (now.getFullYear() === YEAR && now.getMonth() + 1 === Number(month)) return localISO(now);
    return `${YEAR}-${pad2(Number(month) || 12)}-15`;
  }

  function cardDateInfo(value) {
    const p = parseDateParts(value);
    if (!p) return { tag: 'A DAY', full: '某一天', md: '00.00', month: 0, day: 0, year: YEAR, weekday: '' };
    return {
      tag: `${MONTH_EN[p.mo - 1]} ${pad2(p.d)}`,
      full: `${p.y}.${pad2(p.mo)}.${pad2(p.d)}`,
      md: `${pad2(p.mo)}.${pad2(p.d)}`,
      month: p.mo,
      day: p.d,
      year: p.y,
      weekday: WEEKDAYS[p.weekday]
    };
  }

  function getMood(key) {
    return MOODS[key] || MOODS.happy;
  }

  function imageFor(card) {
    if (!card) return '';
    return typeof card.image === 'string' && card.image.startsWith('data:image/') ? card.image : '';
  }

  function cardRatio(card) {
    if (card && card.w && card.h) {
      return clamp(card.w / card.h, 0.82, 1.58);
    }
    return 4 / 3;
  }

  function cardTilt(card) {
    if (card && Number.isFinite(card.tilt)) return clamp(card.tilt, -2.2, 2.2);
    const tilts = [-1.1, 0.8, 1.2, -0.75, 0.95, -1.3, 0.65, 1.05];
    return tilts[hashString(card && card.id || 'memory') % tilts.length];
  }

  function makeId(prefix = 'm') {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  /* ------------------------------------------------------------------------
     State & storage
     ------------------------------------------------------------------------ */
  const DB_NAME = 'pixel-days-yearbook';
  const DB_STORE = 'kv';
  const LS_KEY = 'pixel-days-2026-state-v1';
  const MAX_CARDS = 120;
  const MAX_IMAGE_CHARS = 8_500_000;

  let state = { cards: [], sound: false };
  let filters = { month: 'all', favOnly: false };
  let dbPromise = null;
  let persistRequested = false;

  const BGM_MAX_TRACKS = 6;
  const BGM_MAX_TRACK_BYTES = 30 * 1024 * 1024;
  const BGM_MAX_TOTAL_BYTES = 100 * 1024 * 1024;
  const BGM_AUDIO_EXT = { mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', ogg: 'audio/ogg', oga: 'audio/ogg', flac: 'audio/flac', opus: 'audio/ogg', webm: 'audio/webm' };
  // Built-in playlist supplied by the site owner (all tracks original).
  // The single-file mobile build rewrites DEFAULT_BGM_BASE to the hosted URL.
  const DEFAULT_BGM_BASE = 'assets/bgm/';
  const DEFAULT_BGM_TRACKS = [
    { id: 'def-01', name: 'Differences', file: '01-differences.m4a', duration: 147 },
    { id: 'def-02', name: 'Ghiblian Magic', file: '02-ghiblian-magic.m4a', duration: 156 },
    { id: 'def-03', name: 'medicine', file: '03-medicine.m4a', duration: 217 },
    { id: 'def-04', name: 'My Love Mine All Mine', file: '04-my-love-mine-all-mine.m4a', duration: 138 },
    { id: 'def-05', name: 'Sample this', file: '05-sample-this.m4a', duration: 102 },
    { id: 'def-06', name: 'TimeToLove', file: '06-timetolove.m4a', duration: 240 },
    { id: 'def-07', name: '小步舞曲', file: '07-xiaobu-wuqu.m4a', duration: 260 },
    { id: 'def-08', name: '情歌', file: '08-qingge.m4a', duration: 260 },
    { id: 'def-09', name: '才二十三', file: '09-cai-ershisan.m4a', duration: 224 },
    { id: 'def-10', name: '特别的人', file: '10-tebie-de-ren.m4a', duration: 259 },
    { id: 'def-11', name: '绽放', file: '11-zhanfang.m4a', duration: 240 },
    { id: 'def-12', name: '记忆停留的地方', file: '12-jiyi-tingliu-de-difang.m4a', duration: 203 },
    { id: 'def-13', name: '讴歌', file: '13-ouge.m4a', duration: 136 }
  ];
  let bgm = { tracks: [], source: 'default', activeId: null, defaultId: 'def-01', volume: 0.55 };

  // The formal yearbook only accepts real, user-added photos. Old demo records
  // (which had no image data) are intentionally ignored, so upgrading an early
  // debug browser to the formal version keeps user photos and drops the samples.
  function normalizeCard(raw, options = {}) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const strict = Boolean(options.strict);
    if (typeof raw.image !== 'string' || !/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=\s]+$/.test(raw.image)) return null;
    if (raw.image.length > MAX_IMAGE_CHARS) return null;
    const safeId = typeof raw.id === 'string' && /^[a-zA-Z0-9_-]{1,72}$/.test(raw.id) ? raw.id : '';
    const card = {
      id: safeId || makeId('m'),
      image: raw.image.replace(/\s+/g, '')
    };
    const p = parseDateParts(raw.date);
    if (raw.date && !p && strict) return null;
    card.date = p ? `${p.y}-${pad2(p.mo)}-${pad2(p.d)}` : todayISO();
    card.title = String(raw.title ?? '').trim().slice(0, 28) || '未命名的美好';
    card.location = String(raw.location ?? '').trim().slice(0, 16);
    card.note = String(raw.note ?? '').trim().slice(0, 120);
    card.mood = MOODS[raw.mood] ? raw.mood : 'happy';
    const idHash = hashString(card.id);
    card.frame = FRAMES.includes(raw.frame) ? raw.frame : FRAMES[idHash % FRAMES.length];
    card.tape = TAPES.includes(raw.tape) ? raw.tape : TAPES[idHash % TAPES.length];
    card.fav = raw.fav === true;
    if (Number.isFinite(raw.tilt)) card.tilt = clamp(raw.tilt, -2.2, 2.2);
    const w = Number(raw.w);
    const h = Number(raw.h);
    if (Number.isFinite(w) && w > 0) card.w = Math.round(w);
    if (Number.isFinite(h) && h > 0) card.h = Math.round(h);
    if (Number.isFinite(raw.createdAt)) card.createdAt = raw.createdAt;
    return card;
  }

  function normalizeCards(list) {
    if (!Array.isArray(list)) return null;
    const out = [];
    const ids = new Set();
    for (const raw of list) {
      if (out.length >= MAX_CARDS) break;
      const card = normalizeCard(raw, { strict: false });
      if (!card) continue;
      if (ids.has(card.id)) {
        let suffix = 2;
        let nextId = `${card.id.slice(0, 60)}-${suffix}`;
        while (ids.has(nextId)) { suffix++; nextId = `${card.id.slice(0, 60)}-${suffix}`; }
        card.id = nextId;
      }
      ids.add(card.id);
      out.push(card);
    }
    return out;
  }

  function openDB() {
    if (!('indexedDB' in window)) return Promise.reject(new Error('no-indexeddb'));
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      let request;
      try { request = indexedDB.open(DB_NAME, 1); } catch (err) { reject(err); return; }
      request.onupgradeneeded = () => {
        try {
          if (!request.result.objectStoreNames.contains(DB_STORE)) request.result.createObjectStore(DB_STORE);
        } catch (err) { /* ignore */ }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('idb-open-failed'));
      request.onblocked = () => reject(new Error('idb-blocked'));
    }).catch((err) => { dbPromise = null; throw err; });
    return dbPromise;
  }

  function idbGet(key) {
    return openDB().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readonly');
      const req = tx.objectStore(DB_STORE).get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    }));
  }

  function idbSet(key, value) {
    return openDB().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).put(value, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error || new Error('idb-write-failed'));
      tx.onabort = () => reject(tx.error || new Error('idb-write-aborted'));
    }));
  }

  async function readSaved() {
    try {
      const val = await idbGet('state');
      if (val && typeof val === 'object') return val;
    } catch (err) { /* fall through to localStorage */ }
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (err) { /* ignore */ }
    return null;
  }

  async function writeSaved() {
    const payload = {
      version: 1,
      app: 'pixel-days',
      year: YEAR,
      savedAt: new Date().toISOString(),
      cards: state.cards,
      sound: !!state.sound
    };
    let idbOk = false;
    let lastErr = null;
    try {
      await idbSet('state', payload);
      idbOk = true;
    } catch (err) { lastErr = err; }
    if (!idbOk) {
      try {
        localStorage.setItem(LS_KEY, JSON.stringify(payload));
        idbOk = true;
      } catch (err) { lastErr = err; }
    }
    if (!idbOk) throw lastErr || new Error('storage-failed');
  }

  async function persist() {
    try {
      await writeSaved();
      return true;
    } catch (err) {
      console.warn('[halcyon] persist failed', err);
      showToast('保存失败：浏览器本地空间可能不足，请先导出备份并清理一些旧照片', '!', 5400);
      return false;
    }
  }

  // Best-effort: ask the browser to mark this origin's storage as persistent so
  // mobile browsers are less likely to evict it under storage pressure.
  async function requestPersistentStorage() {
    if (persistRequested) return;
    persistRequested = true;
    try {
      if (navigator.storage && typeof navigator.storage.persist === 'function') {
        const already = typeof navigator.storage.persisted === 'function' ? await navigator.storage.persisted() : false;
        const granted = already || await navigator.storage.persist();
        if (!granted) persistRequested = false;
      }
    } catch (err) { persistRequested = false; /* best-effort only; IndexedDB still works when unsupported */ }
  }

  /* ------------------------------------------------------------------------
     Stars (deterministic pixel star fields)
     ------------------------------------------------------------------------ */
  const STAR_COLORS = ['#FFF4D8', '#FFF4D8', '#FFE29A', '#FFD15C', '#A8E4D2', '#FFB4C2', '#C7B5F2'];
  const STAR_SIZES = [2, 2, 3, 3, 4];

  function buildStarField(el, options) {
    if (!el) return;
    const opts = Object.assign({ seed: 8, dots: 42, sparks: 8, dotClass: 'hero-star-dot', sparkClass: 'hero-star-spark', maxTop: 68, avoidCenter: false }, options);
    const rand = mulberry32(opts.seed);
    let html = '';
    for (let i = 0; i < opts.dots; i++) {
      const x = (rand() * 100).toFixed(2);
      let y = (3 + rand() * (opts.maxTop - 3)).toFixed(2);
      if (opts.avoidCenter && x > 24 && x < 76 && y > 15 && y < 82) y = (3 + rand() * 16).toFixed(2);
      const size = STAR_SIZES[Math.floor(rand() * STAR_SIZES.length)];
      const color = STAR_COLORS[Math.floor(rand() * STAR_COLORS.length)];
      const opacity = (0.32 + rand() * 0.55).toFixed(2);
      const dur = (2.8 + rand() * 3.4).toFixed(2);
      const delay = (-rand() * 6).toFixed(2);
      html += `<span class="${opts.dotClass}" style="left:${x}%;top:${y}%;--s:${size}px;--c:${color};--o:${opacity};--d:${dur}s;--delay:${delay}s"></span>`;
    }
    for (let i = 0; i < opts.sparks; i++) {
      const x = (4 + rand() * 92).toFixed(2);
      let y = (5 + rand() * (opts.maxTop - 8)).toFixed(2);
      if (opts.avoidCenter && x > 28 && x < 74 && y > 18 && y < 78) y = (4 + rand() * 12).toFixed(2);
      const size = 8 + Math.floor(rand() * 9);
      const color = ['#FFE29A', '#FFF4D8', '#FFD15C', '#FFB4C2', '#A8E4D2'][Math.floor(rand() * 5)];
      const opacity = (0.55 + rand() * 0.4).toFixed(2);
      const dur = (3.6 + rand() * 3.2).toFixed(2);
      const delay = (-rand() * 6).toFixed(2);
      html += `<span class="${opts.sparkClass}" style="left:${x}%;top:${y}%;--s:${size}px;--c:${color};--o:${opacity};--d:${dur}s;--delay:${delay}s"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-sparkle"></use></svg></span>`;
    }
    el.innerHTML = html;
  }

  /* ------------------------------------------------------------------------
     Sound (optional, tiny WebAudio chimes; off by default)
     ------------------------------------------------------------------------ */
  const Sound = {
    enabled: false,
    ctx: null,
    musicTimer: null,
    musicIndex: 0,
    ensure() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try { this.ctx = new AC(); } catch (err) { return null; }
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    },
    tone(freq, dur = 0.08, type = 'triangle', vol = 0.04, delay = 0) {
      if (!this.enabled) return;
      const ctx = this.ensure();
      if (!ctx) return;
      try {
        const t = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(vol, t + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + dur + 0.04);
      } catch (err) { /* ignore audio errors */ }
    },
    click() { this.tone(520, 0.055, 'triangle', 0.032); },
    pop() { this.tone(760, 0.07, 'triangle', 0.03); },
    heart() { this.tone(783.99, 0.1, 'triangle', 0.038); this.tone(1046.5, 0.16, 'triangle', 0.032, 0.085); },
    chime() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.04, i * 0.075)); },
    startMusic() {
      if (!this.enabled) return;
      // The default playlist or a user-picked local soundtrack replaces the music box.
      if (bgm.source === 'default' || (bgm.source === 'local' && bgm.tracks.length)) {
        if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
        Bgm.play('cinema');
        return;
      }
      Bgm.pause();
      if (this.musicTimer) return;
      const notes = [261.63, 329.63, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63, 349.23, 392.0, 523.25, 659.25, 587.33, 523.25, 440.0, 392.0];
      const step = () => {
        const dialogEl = document.getElementById('cinemaDialog');
        if (!this.enabled || !dialogEl || !dialogEl.open || !cinema.playing) return;
        const f = notes[this.musicIndex % notes.length];
        this.tone(f, 0.52, 'triangle', 0.022);
        if (this.musicIndex % 4 === 0) this.tone(f / 2, 0.95, 'sine', 0.03);
        this.musicIndex++;
      };
      step();
      this.musicTimer = setInterval(step, 480);
    },
    stopMusic() {
      if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
      Bgm.pause();
    }
  };

  /* ------------------------------------------------------------------------
     Local BGM playlist — user-picked audio files kept in this browser only.
     The audio files live under a separate IndexedDB key and never leave the
     device; the built-in WebAudio music box stays available as a fallback.
     ------------------------------------------------------------------------ */
  const Bgm = {
    audio: null,
    url: '',
    loadedId: null,
    loadedKind: null,
    loading: false,
    context: null, // 'cinema' | 'preview' | null

    ensureAudio() {
      if (this.audio) return this.audio;
      const a = $('#bgmAudio');
      if (!a) return null;
      a.volume = clamp(Number(bgm.volume) || 0.55, 0, 1);
      a.addEventListener('ended', () => this.onEnded());
      a.addEventListener('error', () => {
        if (!a.getAttribute('src')) return;
        if (!this.loadedId) return;
        const hadContext = !!this.context;
        const wasDefault = this.loadedKind === 'default';
        this.loadedId = null;
        this.loadedKind = null;
        this.loading = false;
        this.pause();
        renderBgmUI();
        if (hadContext) {
          showToast(
            wasDefault
              ? '默认 BGM 加载失败：请检查网络，或换用内置音乐盒 / 我的本地歌单'
              : '这首音乐浏览器播放不了，换一首 MP3 / M4A / WAV 试试',
            '!', 5200
          );
        }
      });
      this.audio = a;
      return a;
    },

    currentTrack() {
      if (bgm.source === 'default') return defaultBgmTrack();
      if (bgm.source === 'local') return bgm.tracks.find((t) => t.id === bgm.activeId) || bgm.tracks[0] || null;
      return null;
    },

    revokeUrl() {
      if (this.url) {
        try { URL.revokeObjectURL(this.url); } catch (err) { /* ignore */ }
        this.url = '';
      }
    },

    // Warm up the selected default track so pressing play starts almost instantly.
    // Never starts playback by itself and stays silent if the network is unavailable.
    prepare() {
      if (bgm.source !== 'default' || this.context) return;
      const track = defaultBgmTrack();
      if (!track) return;
      const a = this.ensureAudio();
      if (!a) return;
      const key = 'default:' + track.id;
      if (this.loadedId === key && a.getAttribute('src')) return;
      this.revokeUrl();
      try {
        a.preload = 'auto';
        a.src = track.src || (DEFAULT_BGM_BASE + track.file);
        a.loop = true;
        a.volume = clamp(Number(bgm.volume) || 0.55, 0, 1);
        a.load();
        this.loadedId = key;
        this.loadedKind = 'default';
        this.loading = false;
      } catch (err) {
        this.loadedId = null;
        this.loadedKind = null;
      }
    },

    async play(context = 'cinema') {
      if (context === 'cinema') {
        const dlg = $('#cinemaDialog');
        if (!state.sound || !dlg || !dlg.open || !cinema.playing) return false;
      }
      const track = this.currentTrack();
      if (!track) return false;
      const isDefault = bgm.source === 'default';
      if (isDefault) bgm.defaultId = track.id;
      else if (bgm.source === 'local' && track.id !== bgm.activeId) bgm.activeId = track.id;
      const a = this.ensureAudio();
      if (!a) return false;
      const key = (isDefault ? 'default:' : 'local:') + track.id;
      if (this.loadedId !== key || !a.getAttribute('src')) {
        this.revokeUrl();
        try {
          a.preload = 'auto';
          if (isDefault) {
            a.src = typeof track.src === 'string' ? track.src : (DEFAULT_BGM_BASE + track.file);
            a.load();
          } else {
            this.url = URL.createObjectURL(new Blob([track.data], { type: track.type || 'audio/mpeg' }));
            a.src = this.url;
            a.load();
          }
          this.loadedId = key;
          this.loadedKind = isDefault ? 'default' : 'local';
        } catch (err) {
          this.loadedId = null;
          this.loadedKind = null;
          showToast('这段音乐没能载入，换一首试试', '!', 4200);
          return false;
        }
      }
      a.loop = bgm.source === 'local' ? bgm.tracks.length <= 1 : true;
      a.volume = clamp(Number(bgm.volume) || 0.55, 0, 1);
      this.context = context;
      this.loading = true;
      renderBgmUI();
      try {
        await a.play();
      } catch (err) {
        this.context = null;
        if (context === 'cinema') showToast('浏览器没有自动开始播放，再点一次「配乐」或「歌单」就可以啦', '♪', 4600);
      } finally {
        this.loading = false;
      }
      renderBgmUI();
      syncSoundUI();
      return !a.paused;
    },

    pause() {
      this.loading = false;
      if (this.audio && !this.audio.paused) {
        try { this.audio.pause(); } catch (err) { /* ignore */ }
      }
      if (this.context) {
        this.context = null;
        renderBgmUI();
        syncSoundUI();
      }
    },

    stop() {
      this.pause();
      if (this.audio) {
        try { this.audio.currentTime = 0; } catch (err) { /* ignore */ }
      }
    },

    unload() {
      const hadContext = !!this.context;
      this.pause();
      this.revokeUrl();
      if (this.audio) {
        try {
          this.audio.pause();
          this.audio.removeAttribute('src');
          this.audio.load();
        } catch (err) { /* ignore */ }
      }
      this.loadedId = null;
      this.loadedKind = null;
      this.loading = false;
      this.context = null;
      if (hadContext) renderBgmUI();
    },

    onEnded() {
      if (this.context !== 'cinema' && this.context !== 'preview') return;
      if (bgm.source !== 'local' || bgm.tracks.length <= 1) return;
      const current = this.currentTrack();
      const index = bgm.tracks.indexOf(current);
      if (index < 0) return;
      const next = bgm.tracks[(index + 1) % bgm.tracks.length];
      const ctx = this.context;
      this.unload();
      bgm.activeId = next.id;
      saveBgmState();
      this.play(ctx);
    },

    async togglePreview() {
      if (this.context === 'preview') {
        this.pause();
        renderBgmUI();
        return;
      }
      if (!this.currentTrack()) {
        showToast(bgm.source === 'musicbox' ? '内置音乐盒不需要选歌，打开配乐即可播放' : '先选择一首本地音乐，再试听', '♪', 3200);
        return;
      }
      if ($('#cinemaDialog')?.open) return;
      await this.play('preview');
      renderBgmUI();
    }
  };

  function bgmTrackById(id) {
    return bgm.tracks.find((t) => t.id === id) || null;
  }

  function defaultBgmTrackById(id) {
    const base = DEFAULT_BGM_TRACKS.find((t) => t.id === id) || DEFAULT_BGM_TRACKS[0];
    if (!base) return null;
    return { ...base, kind: 'default', src: DEFAULT_BGM_BASE + base.file };
  }

  function defaultBgmTrack() {
    return defaultBgmTrackById(bgm.defaultId);
  }

  function formatBgmDuration(seconds) {
    const s = Math.max(0, Math.round(Number(seconds) || 0));
    return `${Math.floor(s / 60)}:${pad2(s % 60)}`;
  }

  function formatBgmSize(bytes) {
    const n = Number(bytes) || 0;
    if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(n >= 10 * 1024 * 1024 ? 0 : 1) + ' MB';
    return Math.max(1, Math.round(n / 1024)) + ' KB';
  }

  function validateBgmTracks(list) {
    const out = [];
    if (!Array.isArray(list)) return out;
    for (const raw of list) {
      if (out.length >= BGM_MAX_TRACKS) break;
      if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || typeof raw.name !== 'string') continue;
      let data = raw.data;
      if (data && ArrayBuffer.isView(data)) data = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
      if (!(data instanceof ArrayBuffer) || data.byteLength === 0) continue;
      out.push({
        id: raw.id.slice(0, 80),
        name: String(raw.name || '未命名音乐').slice(0, 90),
        type: typeof raw.type === 'string' && raw.type.startsWith('audio/') ? raw.type : 'audio/mpeg',
        size: Number(raw.size) > 0 ? Number(raw.size) : data.byteLength,
        data
      });
    }
    return out;
  }

  async function loadBgmState() {
    let raw = null;
    try { raw = await idbGet('bgm'); } catch (err) { raw = null; }
    bgm.tracks = [];
    bgm.source = 'default';
    bgm.defaultId = DEFAULT_BGM_TRACKS[0]?.id || 'def-01';
    bgm.activeId = null;
    bgm.volume = 0.55;
    if (raw && typeof raw === 'object') {
      bgm.tracks = validateBgmTracks(raw.tracks);
      if (DEFAULT_BGM_TRACKS.some((t) => t.id === raw.defaultId)) bgm.defaultId = raw.defaultId;
      if (raw.source === 'default') bgm.source = 'default';
      else if (raw.source === 'local' && bgm.tracks.length) bgm.source = 'local';
      else if (raw.source === 'musicbox') bgm.source = 'musicbox';
      else bgm.source = 'default';
      bgm.activeId = bgm.tracks.some((t) => t.id === raw.activeId) ? raw.activeId : (bgm.tracks[0]?.id || null);
      const v = Number(raw.volume);
      bgm.volume = Number.isFinite(v) ? clamp(v, 0, 1) : 0.55;
    }
  }

  async function saveBgmState() {
    try {
      await idbSet('bgm', {
        version: 2,
        tracks: bgm.tracks,
        source: bgm.source,
        activeId: bgm.activeId,
        defaultId: bgm.defaultId,
        volume: bgm.volume
      });
      return true;
    } catch (err) {
      console.warn('[halcyon] bgm save failed', err);
      showToast('配乐没能保存：浏览器本地空间可能不足，可以少选几首或降低文件大小', '!', 5200);
      return false;
    }
  }

  function renderBgmUI() {
    const list = $('#bgmList');
    if (!list) return;
    $$('.bgm-source-btn').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.bgmSource === bgm.source));
    });
    const isDefault = bgm.source === 'default';
    const isLocal = bgm.source === 'local';
    const isMusicbox = bgm.source === 'musicbox';

    const defaultList = $('#bgmDefaultList');
    if (defaultList) {
      defaultList.innerHTML = DEFAULT_BGM_TRACKS.map((t, i) => {
        const active = t.id === bgm.defaultId;
        return `<li class="bgm-track${active ? ' is-active' : ''}" data-bgm-default-id="${esc(t.id)}">`
          + `<button type="button" class="bgm-track-pick" data-bgm-default-pick="${esc(t.id)}" aria-pressed="${active}"><span class="bgm-track-num">${pad2(i + 1)}</span><span class="bgm-track-info"><b class="bgm-track-name">${esc(t.name)}</b><small>${formatBgmDuration(t.duration)}</small></span><span class="bgm-track-flag" aria-hidden="true">${active ? '✦ 当前' : '选这首'}</span></button></li>`;
      }).join('');
    }
    const defaultCount = $('#bgmDefaultCount');
    if (defaultCount) {
      const totalSec = DEFAULT_BGM_TRACKS.reduce((sum, t) => sum + (t.duration || 0), 0);
      defaultCount.textContent = `${DEFAULT_BGM_TRACKS.length} 首 · 约 ${Math.round(totalSec / 60)} 分钟`;
    }
    const defaultPanel = $('#bgmDefaultPanel');
    if (defaultPanel) defaultPanel.hidden = !isDefault;
    const customPanel = $('#bgmPlaylist');
    if (customPanel) customPanel.hidden = !isLocal;
    const musicboxNote = $('#bgmMusicboxNote');
    if (musicboxNote) musicboxNote.hidden = !isMusicbox;

    const has = bgm.tracks.length > 0;
    list.innerHTML = bgm.tracks.map((t, i) => {
      const active = t.id === bgm.activeId;
      const kind = (t.type || 'audio/mpeg').replace('audio/', '').replace('x-', '').toUpperCase();
      return `<li class="bgm-track${active ? ' is-active' : ''}" data-bgm-id="${esc(t.id)}">`
        + `<button type="button" class="bgm-track-pick" data-bgm-pick="${esc(t.id)}" aria-pressed="${active}"><span class="bgm-track-num">${pad2(i + 1)}</span><span class="bgm-track-info"><b class="bgm-track-name">${esc(t.name)}</b><small>${formatBgmSize(t.size)} · ${esc(kind || 'AUDIO')}</small></span><span class="bgm-track-flag" aria-hidden="true">${active ? '✦ 当前' : '设为当前'}</span></button>`
        + `<button type="button" class="bgm-track-del" data-bgm-del="${esc(t.id)}" aria-label="移除 ${esc(t.name)}"><svg class="icon"><use href="#i-trash"></use></svg></button></li>`;
    }).join('');
    const empty = $('#bgmEmpty');
    if (empty) empty.hidden = has;
    const count = $('#bgmCount');
    if (count) count.textContent = `${bgm.tracks.length} / ${BGM_MAX_TRACKS}`;
    const addBtn = $('#bgmAddBtn');
    if (addBtn) addBtn.disabled = bgm.tracks.length >= BGM_MAX_TRACKS;
    const preview = $('#bgmPreviewBtn');
    if (preview) {
      const cinemaOpen = !!$('#cinemaDialog')?.open;
      const isPreview = Bgm.context === 'preview';
      const hasCurrent = isDefault ? !!defaultBgmTrack() : (isLocal && has);
      preview.disabled = !hasCurrent || cinemaOpen || isMusicbox;
      preview.setAttribute('aria-pressed', String(isPreview));
      preview.setAttribute('aria-busy', String(!!Bgm.loading));
      const use = preview.querySelector('use');
      if (use) use.setAttribute('href', isPreview ? '#i-pause' : '#i-play');
      const label = preview.querySelector('span');
      if (label) label.textContent = cinemaOpen ? '放映中' : (isMusicbox ? '音乐盒模式' : (Bgm.loading ? '加载中…' : (isPreview ? '暂停试听' : '试听当前')));
    }
    const vol = $('#bgmVolume');
    if (vol) {
      if (document.activeElement !== vol) vol.value = String(Math.round(bgm.volume * 100));
      vol.setAttribute('aria-valuetext', Math.round(bgm.volume * 100) + '%');
    }
    const volLabel = $('#bgmVolumeLabel');
    if (volLabel) volLabel.textContent = Math.round(bgm.volume * 100) + '%';
    syncSoundUI();
  }

  function openBgmDialog() {
    Bgm.prepare();
    renderBgmUI();
    openModal($('#bgmDialog'));
  }

  function restartCinemaMusic() {
    const dlg = $('#cinemaDialog');
    if (dlg && dlg.open && cinema.playing && state.sound) {
      Sound.stopMusic();
      Sound.startMusic();
    }
  }

  function applyBgmVolume(value) {
    const n = Number(value);
    bgm.volume = clamp((Number.isFinite(n) ? n : 55) / 100, 0, 1);
    if (Bgm.audio) Bgm.audio.volume = bgm.volume;
    const label = $('#bgmVolumeLabel');
    if (label) label.textContent = Math.round(bgm.volume * 100) + '%';
  }

  async function setBgmSource(source) {
    if (source !== 'musicbox' && source !== 'local' && source !== 'default') return;
    if (source === 'local' && !bgm.tracks.length) {
      showToast('先从本地选几首歌，再切到「我的本地歌单」吧', '♪', 3600);
      return;
    }
    if (bgm.source === source) {
      if (source !== 'musicbox' && !state.sound) setSoundEnabled(true, { silent: true });
      renderBgmUI();
      return;
    }
    const prevSource = bgm.source;
    const wasPreview = Bgm.context === 'preview' && !$('#cinemaDialog')?.open;
    bgm.source = source;
    if (source === 'default' && !defaultBgmTrack()) bgm.defaultId = DEFAULT_BGM_TRACKS[0]?.id || null;
    if (bgm.tracks.length && !bgm.tracks.some((t) => t.id === bgm.activeId)) bgm.activeId = bgm.tracks[0].id;
    Bgm.unload();
    const saved = await saveBgmState();
    if (!saved) { bgm.source = prevSource; renderBgmUI(); return; }
    if (source !== 'musicbox' && !state.sound) setSoundEnabled(true, { silent: true });
    if (source === 'default') Bgm.prepare();
    restartCinemaMusic();
    if (wasPreview && source !== 'musicbox') Bgm.play('preview');
    renderBgmUI();
    showToast(source === 'local' ? '放映配乐已切换到你的本地歌单' : (source === 'default' ? '放映配乐已切换到默认 BGM' : '放映配乐已切换回内置音乐盒'), '♪', 2600);
  }

  async function handleBgmFiles(fileList) {
    const files = Array.from(fileList || []);
    const input = $('#bgmInput');
    if (input) input.value = '';
    if (!files.length) return;
    const before = { tracks: bgm.tracks.slice(), source: bgm.source, activeId: bgm.activeId };
    let totalBytes = bgm.tracks.reduce((sum, t) => sum + (t.size || 0), 0);
    let added = 0;
    const skipped = [];
    for (const file of files) {
      if (bgm.tracks.length >= BGM_MAX_TRACKS) { skipped.push('最多保存 6 首音乐'); break; }
      const ext = (file.name.split('.').pop() || '').toLowerCase();
      const declared = (file.type || '').toLowerCase();
      const mime = declared.startsWith('audio/') ? declared : (BGM_AUDIO_EXT[ext] || '');
      if (!mime) { skipped.push(`「${file.name}」不是支持的音频文件`); continue; }
      if (!file.size) { skipped.push(`「${file.name}」是空文件`); continue; }
      if (file.size > BGM_MAX_TRACK_BYTES) { skipped.push(`「${file.name}」超过 30MB`); continue; }
      if (totalBytes + file.size > BGM_MAX_TOTAL_BYTES) { skipped.push('歌单总大小会超过 100MB'); continue; }
      if (bgm.tracks.some((t) => t.name === file.name.replace(/\.[^.]+$/, '').slice(0, 80) && t.size === file.size)) {
        skipped.push(`「${file.name}」已经在歌单里`); continue;
      }
      try {
        const data = await file.arrayBuffer();
        const name = (file.name || '未命名音乐').replace(/\.[^.]+$/, '').trim().slice(0, 90) || '未命名音乐';
        bgm.tracks.push({ id: makeId('bgm'), name, type: mime, size: file.size, data });
        totalBytes += file.size;
        added++;
        if (!bgm.activeId) bgm.activeId = bgm.tracks[bgm.tracks.length - 1].id;
      } catch (err) {
        skipped.push(`「${file.name}」读取失败`);
      }
    }
    if (!added) {
      if (skipped.length) showToast('没有添加音乐：' + skipped[0], '!', 5000);
      renderBgmUI();
      return;
    }
    const prevSource = bgm.source;
    const wasPreview = Bgm.context === 'preview';
    if (!bgm.activeId) bgm.activeId = bgm.tracks[0].id;
    bgm.source = 'local';
    Bgm.unload();
    const saved = await saveBgmState();
    if (!saved) {
      bgm.tracks = before.tracks; bgm.source = before.source; bgm.activeId = before.activeId;
      renderBgmUI();
      return;
    }
    Bgm.unload();
    if (!state.sound) setSoundEnabled(true, { silent: true });
    if (wasPreview || !$('#cinemaDialog')?.open) Bgm.play('preview');
    else restartCinemaMusic();
    renderBgmUI();
    if (skipped.length) {
      showToast(`已加入 ${added} 首音乐，另跳过：${skipped.slice(0, 2).join('；')}`, '♪', 5200);
    } else {
      showToast(`已把 ${added} 首音乐加入本地歌单，放映时会播放它们`, '♪', 3800);
    }
    if (prevSource !== 'local' && !added) renderBgmUI();
  }

  async function pickBgmTrack(id) {
    if (!bgmTrackById(id) || (bgm.source === 'local' && bgm.activeId === id)) { renderBgmUI(); return; }
    const before = { source: bgm.source, activeId: bgm.activeId };
    const wasPreview = Bgm.context === 'preview';
    const prevSource = bgm.source;
    Bgm.unload();
    bgm.activeId = id;
    bgm.source = 'local';
    const saved = await saveBgmState();
    if (!saved) { bgm.source = before.source; bgm.activeId = before.activeId; renderBgmUI(); return; }
    if (!state.sound) setSoundEnabled(true, { silent: true });
    if (wasPreview || !$('#cinemaDialog')?.open) Bgm.play('preview');
    else restartCinemaMusic();
    renderBgmUI();
    if (prevSource !== 'local') showToast('已切到「我的本地歌单」：' + bgmTrackById(id).name, '♪', 3000);
  }

  async function pickDefaultBgmTrack(id) {
    const target = DEFAULT_BGM_TRACKS.find((t) => t.id === id);
    if (!target) return;
    if (bgm.source === 'default' && bgm.defaultId === id) {
      if (!state.sound) setSoundEnabled(true, { silent: true });
      if (Bgm.context !== 'preview' && Bgm.context !== 'cinema') Bgm.play('preview');
      renderBgmUI();
      return;
    }
    const before = { source: bgm.source, defaultId: bgm.defaultId };
    const wasPreview = Bgm.context === 'preview';
    const cinemaOpen = !!$('#cinemaDialog')?.open;
    Bgm.unload();
    bgm.source = 'default';
    bgm.defaultId = id;
    const saved = await saveBgmState();
    if (!saved) { bgm.source = before.source; bgm.defaultId = before.defaultId; renderBgmUI(); return; }
    if (!state.sound) setSoundEnabled(true, { silent: true });
    if (wasPreview || !cinemaOpen) Bgm.play('preview');
    else { restartCinemaMusic(); if (!cinema.playing) Bgm.prepare(); }
    renderBgmUI();
    if (before.source !== 'default') showToast('已切到默认 BGM：' + target.name, '♪', 2800);
  }

  async function removeBgmTrack(id) {
    const track = bgmTrackById(id);
    if (!track) return;
    const before = { tracks: bgm.tracks.slice(), source: bgm.source, activeId: bgm.activeId };
    const wasLocalActive = bgm.source === 'local' && bgm.activeId === id;
    const wasPlaying = !!Bgm.context;
    if (wasLocalActive) Bgm.unload();
    bgm.tracks = bgm.tracks.filter((t) => t.id !== id);
    if (bgm.activeId === id) bgm.activeId = bgm.tracks[0]?.id || null;
    if (!bgm.tracks.length && bgm.source === 'local') bgm.source = 'musicbox';
    const saved = await saveBgmState();
    if (!saved) {
      bgm.tracks = before.tracks; bgm.source = before.source; bgm.activeId = before.activeId;
      renderBgmUI();
      return;
    }
    if (wasLocalActive && wasPlaying) restartCinemaMusic();
    else if (!bgm.tracks.length && bgm.source === 'musicbox' && wasLocalActive) restartCinemaMusic();
    renderBgmUI();
    showToast(`已从歌单移除「${track.name}」`, '♪', 2800);
  }

  async function loadInitialBgmTracks() {
    // Warm the selected default track in the background so playback feels instant.
    Bgm.ensureAudio();
    if (bgm.source === 'default') Bgm.prepare();
    renderBgmUI();
  }

  function syncSoundUI() {
    const soundToggle = $('#soundToggle');
    if (soundToggle) {
      soundToggle.setAttribute('aria-pressed', String(!!state.sound));
      soundToggle.setAttribute('aria-label', state.sound ? '关闭声音' : '开启声音');
    }
    const cBtn = $('#cinemaSoundBtn');
    if (cBtn) {
      cBtn.setAttribute('aria-pressed', String(!!state.sound));
      const use = cBtn.querySelector('use');
      if (use) use.setAttribute('href', state.sound ? '#i-volume' : '#i-volume-off');
      const label = cBtn.querySelector('span');
      if (label) label.textContent = state.sound ? '配乐 开' : '配乐';
    }
  }

  function setSoundEnabled(next, options = {}) {
    state.sound = !!next;
    Sound.enabled = state.sound;
    syncSoundUI();
    if (state.sound) {
      Sound.ensure();
      if (!options.silent) Sound.chime();
      const cinemaEl = document.getElementById('cinemaDialog');
      if (cinemaEl && cinemaEl.open && cinema.playing) Sound.startMusic();
    } else {
      Sound.stopMusic();
    }
    persist();
  }

  /* ------------------------------------------------------------------------
     Toast, confetti, confirm & dialog helpers
     ------------------------------------------------------------------------ */
  let toastTimer = null;
  let toastHideTimer = null;

  function showToast(message, icon = '✦', ms = 3200) {
    const toast = $('#toast');
    const text = $('#toastText');
    const ic = $('#toastIcon');
    if (!toast || !text) return;
    text.textContent = message;
    if (ic) ic.textContent = icon;
    clearTimeout(toastTimer);
    clearTimeout(toastHideTimer);
    try {
      if (typeof toast.showPopover === 'function') toast.showPopover();
    } catch (err) { /* already open or unsupported */ }
    requestAnimationFrame(() => toast.classList.add('is-visible'));
    toastTimer = setTimeout(() => {
      toast.classList.remove('is-visible');
      toastHideTimer = setTimeout(() => {
        try {
          if (typeof toast.hidePopover === 'function' && toast.matches(':popover-open')) toast.hidePopover();
        } catch (err) { /* ignore */ }
      }, 280);
    }, ms);
  }

  function fireConfetti(count = 34) {
    if (reduceMotion) return;
    const layer = $('#confettiLayer');
    if (!layer) return;
    const colors = ['#FFD15C', '#FF7563', '#7AD7BC', '#8AD2EA', '#C7B5F2', '#FFA6B8', '#FFF8E9'];
    for (let i = 0; i < count; i++) {
      const bit = document.createElement('span');
      bit.className = 'confetti-bit';
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.65;
      const dist = 120 + Math.random() * 330;
      const tx = Math.cos(angle) * dist;
      const ty = Math.sin(angle) * dist + 110 + Math.random() * 160;
      bit.style.setProperty('--tx', `${tx.toFixed(1)}px`);
      bit.style.setProperty('--ty', `${ty.toFixed(1)}px`);
      bit.style.setProperty('--rot', `${Math.round((Math.random() - 0.5) * 780)}deg`);
      bit.style.setProperty('--c', colors[i % colors.length]);
      bit.style.setProperty('--w', `${5 + Math.round(Math.random() * 7)}px`);
      bit.style.setProperty('--h', `${5 + Math.round(Math.random() * 9)}px`);
      bit.style.left = `${(50 + (Math.random() - 0.5) * 10).toFixed(1)}%`;
      bit.style.top = `${(44 + (Math.random() - 0.5) * 10).toFixed(1)}%`;
      bit.style.animationDelay = `${Math.round(Math.random() * 90)}ms`;
      layer.appendChild(bit);
      setTimeout(() => bit.remove(), 1300);
    }
  }

  let confirmResolve = null;
  function askConfirm(options = {}) {
    const dialog = $('#confirmDialog');
    const title = $('#confirmTitle');
    const message = $('#confirmMessage');
    const ok = $('#confirmOk');
    const cancel = $('#confirmCancel');
    return new Promise((resolve) => {
      if (confirmResolve) {
        const prev = confirmResolve;
        confirmResolve = null;
        prev(false);
      }
      confirmResolve = resolve;
      title.textContent = options.title || '确认一下';
      message.textContent = options.message || '';
      ok.textContent = options.okLabel || '确认';
      cancel.textContent = options.cancelLabel || '先不要';
      ok.className = `btn ${options.danger === false ? 'btn-primary' : 'btn-danger'}`;
      if (!dialog.open) {
        try { dialog.showModal(); } catch (err) { confirmResolve = null; resolve(false); return; }
      }
      try { ok.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
    });
  }

  function syncModalLock() {
    const anyOpen = !!document.querySelector('dialog[open]');
    document.documentElement.classList.toggle('modal-open', anyOpen);
    document.body.classList.toggle('modal-open', anyOpen);
  }

  function openModal(dialog) {
    if (!dialog || dialog.open) return;
    try {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    } catch (err) { console.warn('openModal', err); }
    syncModalLock();
  }

  function closeModal(dialog) {
    if (!dialog || !dialog.open) return;
    try { dialog.close(); } catch (err) { dialog.removeAttribute('open'); }
    syncModalLock();
  }

  function isTopDialog(dialog) {
    const open = $$('dialog[open]');
    return open.length > 0 && open[open.length - 1] === dialog;
  }

  /* ------------------------------------------------------------------------
     Derived card collections & filter meta
     ------------------------------------------------------------------------ */
  function sortedCards(cards = state.cards) {
    return [...cards].sort((a, b) => {
      const da = parseDateParts(a.date)?.ms || 0;
      const db = parseDateParts(b.date)?.ms || 0;
      if (da !== db) return da - db;
      const ca = Number(a.createdAt) || 0;
      const cb = Number(b.createdAt) || 0;
      if (ca !== cb) return ca - cb;
      return String(a.id).localeCompare(String(b.id));
    });
  }

  function normalizeFilters() {
    if (!state.cards.length) { filters.month = 'all'; filters.favOnly = false; return; }
    if (!['all', 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].includes(filters.month)) filters.month = 'all';
    if (filters.month !== 'all' && !Number.isFinite(Number(filters.month))) filters.month = 'all';
  }

  function getBaseCards() {
    let list = state.cards;
    if (filters.favOnly) list = list.filter((c) => c.fav);
    return sortedCards(list);
  }

  function getVisibleCards() {
    let list = getBaseCards();
    if (filters.month !== 'all') {
      const m = Number(filters.month);
      list = list.filter((c) => parseDateParts(c.date)?.mo === m);
    }
    return list;
  }

  function computeStats(cards = state.cards) {
    const total = cards.length;
    const favs = cards.filter((c) => c.fav).length;
    const places = new Set(cards.map((c) => String(c.location || '').trim()).filter(Boolean)).size;
    const monthSet = new Set();
    const moodCounts = Object.fromEntries(MOOD_ORDER.map((k) => [k, 0]));
    cards.forEach((c) => {
      const p = parseDateParts(c.date);
      if (p) monthSet.add(p.mo);
      if (moodCounts[c.mood] !== undefined) moodCounts[c.mood]++;
    });
    const sortedMoods = MOOD_ORDER.map((key, order) => ({ key, ...MOODS[key], count: moodCounts[key], order }))
      .sort((a, b) => b.count - a.count || a.order - b.order);
    const top = sortedMoods[0] && sortedMoods[0].count > 0 ? sortedMoods[0] : null;
    return { total, favs, places, months: monthSet.size, moodCounts, sortedMoods, top };
  }

  function setFilters(patch) {
    filters = Object.assign({}, filters, patch);
    normalizeFilters();
    renderFilters();
    renderGallery();
  }

  function clearAllFilters() {
    filters = { month: 'all', favOnly: false };
    renderFilters();
    renderGallery();
  }

  /* ------------------------------------------------------------------------
     Hero, ticker, TV, meta
     ------------------------------------------------------------------------ */
  const HERO_PLACEHOLDERS = [
    { tint: 'yellow', icon: 'i-plus', lines: ['第一张回忆', '等你来放'], tag: 'START HERE', note: '把今天，放进来。', date: '2026' },
    { tint: 'mint', icon: 'i-camera', lines: ['把日常', '存成纪念'], tag: 'YOUR STORY', note: '每一页，都由你写。', date: 'YOURS' },
    { tint: 'pink', icon: 'i-heart', lines: ['下一页', '还是空白'], tag: 'TO BE CONTINUED', note: '未来的，还在路上。', date: '待续' }
  ];

  function renderHeroArt() {
    const latest = state.cards.slice().sort((a, b) => {
      const ca = Number(a.createdAt) || 0;
      const cb = Number(b.createdAt) || 0;
      if (cb !== ca) return cb - ca;
      return (parseDateParts(b.date)?.ms || 0) - (parseDateParts(a.date)?.ms || 0);
    });
    $$('.hero-photo').forEach((fig, i) => {
      const holder = fig.querySelector('.hp-img');
      if (!holder) return;
      const note = fig.querySelector('.hp-note');
      const dateEl = fig.querySelector('.hp-date');
      const card = latest[i];
      if (card) {
        holder.innerHTML = `<img src="${esc(imageFor(card))}" alt="">`;
        if (note) note.textContent = shorten(card.title || '未命名的美好', i === 0 ? 11 : 10);
        if (dateEl) dateEl.textContent = cardDateInfo(card.date).tag;
      } else {
        const ph = HERO_PLACEHOLDERS[i] || HERO_PLACEHOLDERS[0];
        holder.innerHTML = `<span class="hp-placeholder ph-${ph.tint}"><span class="hp-ph-icon"><svg class="icon" aria-hidden="true"><use href="#${ph.icon}"></use></svg></span><strong>${ph.lines[0]}<br>${ph.lines[1]}</strong><span class="hp-ph-tag">${ph.tag}</span></span>`;
        if (note) note.textContent = ph.note;
        if (dateEl) dateEl.textContent = ph.date;
      }
    });
  }

  function updateSampleChip() {
    const chip = $('#sampleChip');
    if (!chip) return;
    const total = state.cards.length;
    const s = computeStats();
    let text;
    if (!total) text = '一本只属于你的回忆册 · 从第一张开始';
    else if (s.months === 12) text = `${total} 段回忆 · 十二个月，都被你点亮了`;
    else if (s.favs > 0) text = `${total} 段回忆 · ${s.favs} 个心动瞬间`;
    else text = `${total} 段回忆 · 慢慢收，慢慢记`;
    chip.innerHTML = `<span class="chip-dot"></span> ${esc(text)}`;
  }

  function renderTV() {
    const all = sortedCards();
    const tvCard = all.slice().reverse().find((c) => c.fav) || all[all.length - 1] || null;
    const tv = $('.tv');
    const tvImage = $('#tvImage');
    const tvEmpty = $('#tvEmpty');
    const tvPlay = $('#tvPlay');
    if (tvImage) {
      if (tvCard) {
        tvImage.src = imageFor(tvCard);
        tvImage.alt = `电视里正在放映：${tvCard.title || '一段回忆'}`;
        tvImage.hidden = false;
      } else {
        tvImage.hidden = true;
        tvImage.removeAttribute('src');
        tvImage.alt = '';
      }
    }
    if (tvEmpty) tvEmpty.hidden = !!tvCard;
    if (tv) tv.classList.toggle('is-empty', !tvCard);
    if (tvPlay) tvPlay.hidden = !tvCard;
    const total = state.cards.length;
    const shot = $('#cinemaShotCount');
    if (shot) shot.textContent = String(total);
    const runtime = $('#cinemaRuntime');
    if (runtime) runtime.textContent = total ? String(Math.max(1, Math.round((total * 5) / 60))) : '0';
  }

  function renderMeta() {
    const total = state.cards.length;
    const heroNote = $('#heroMemoryNote');
    if (heroNote) heroNote.innerHTML = total ? `已经有 <b>${total}</b> 段回忆在这里` : '从第一张照片开始吧';
    updateSampleChip();
    renderHeroArt();
    renderTV();
  }

  /* ------------------------------------------------------------------------
     Filters + gallery rendering
     ------------------------------------------------------------------------ */
  function renderFilters() {
    normalizeFilters();
    const monthFilters = $('#monthFilters');
    if (!monthFilters) return;
    const hasCards = state.cards.length > 0;
    const bar = $('.filter-bar');
    const statusBar = $('.gallery-status');
    if (bar) bar.hidden = !hasCards;
    if (statusBar) statusBar.hidden = !hasCards;
    const base = getBaseCards();
    const counts = Array(12).fill(0);
    base.forEach((c) => {
      const p = parseDateParts(c.date);
      if (p) counts[p.mo - 1]++;
    });
    let html = `<button type="button" class="month-pill${filters.month === 'all' ? ' is-active' : ''}" data-month="all" aria-pressed="${filters.month === 'all'}">全部<span class="pill-count">${base.length}</span></button>`;
    for (let i = 0; i < 12; i++) {
      const m = i + 1;
      const n = counts[i];
      const active = filters.month === m;
      html += `<button type="button" class="month-pill${active ? ' is-active' : ''}${n === 0 ? ' is-empty' : ''}" data-month="${m}" aria-pressed="${active}" aria-label="${MONTHS[i]}${n ? `，${n} 段回忆` : '，还没有回忆'}"><span class="pill-num">${pad2(m)}</span><span>${MONTHS[i]}</span>${n > 1 ? `<span class="pill-count">${n}</span>` : ''}</button>`;
    }
    monthFilters.innerHTML = html;

    const favTotal = state.cards.filter((c) => c.fav).length;
    const favFilter = $('#favFilter');
    if (favFilter) favFilter.setAttribute('aria-pressed', String(!!filters.favOnly));
    const favBadge = $('#favCountBadge');
    if (favBadge) favBadge.textContent = String(favTotal);
    const clear = $('#clearFilters');
    if (clear) clear.hidden = !(filters.month !== 'all' || filters.favOnly);
  }

  function updateGalleryStatus(visibleCount) {
    const status = $('#galleryStatus');
    if (!status) return;
    let text = `共 <b>${visibleCount}</b> 段回忆`;
    if (filters.month !== 'all') text += ` · ${MONTHS[Number(filters.month) - 1]}`;
    if (filters.favOnly) text += ' · 只看心动';
    if (filters.month === 'all' && !filters.favOnly) text += ' · 按时间正序';
    status.innerHTML = text;
  }

  function moodChipHTML(moodKey) {
    const mood = getMood(moodKey);
    return `<span class="mood-chip" style="background:${mood.soft}"><svg viewBox="0 0 32 32" aria-hidden="true"><use href="#${mood.icon}"></use></svg>${esc(mood.label)}</span>`;
  }

  function buildCardHTML(card, index) {
    const mood = getMood(card.mood);
    const date = cardDateInfo(card.date);
    const frame = FRAMES.includes(card.frame) ? card.frame : 'polaroid';
    const tape = TAPES.includes(card.tape) ? card.tape : 'coral';
    const tilt = cardTilt(card);
    const ratio = cardRatio(card);
    const delay = Math.min(index, 9) * 45;
    const src = imageFor(card);
    const title = card.title || '未命名的美好';
    const showTape = frame !== 'classic';
    const tapeStyle = frame === 'postcard'
      ? 'right:24px;transform:rotate(4deg);'
      : 'left:50%;transform:translateX(-50%) rotate(-3deg);';
    const quote = frame !== 'classic' && card.note ? `<p class="card-quote">“${esc(shorten(card.note, 32))}”</p>` : '';
    const location = card.location
      ? `<span class="card-location"><svg class="icon" aria-hidden="true"><use href="#i-pin"></use></svg>${esc(card.location)}</span>`
      : `<span class="card-location"></span>`;
    return `
      <article class="memory-card memory-card--${frame}" data-card-id="${esc(card.id)}" style="--tilt:${tilt}deg;--delay:${delay}ms;--ratio:${ratio.toFixed(3)};--card-tint:${mood.soft};--mood-soft:${mood.soft}">
        ${showTape ? `<span class="tape tape-${tape} card-tape" aria-hidden="true" style="${tapeStyle}"></span>` : ''}
        <button type="button" class="card-fav${card.fav ? ' is-fav' : ''}" data-fav-id="${esc(card.id)}" aria-pressed="${card.fav}" aria-label="${card.fav ? '取消收藏' : '收藏'}：${esc(title)}">
          <svg class="icon" aria-hidden="true"><use href="#i-heart"></use></svg>
        </button>
        <div class="card-paper" role="button" tabindex="0" data-open-id="${esc(card.id)}" aria-label="查看回忆：${esc(title)}，${esc(date.tag)}${card.location ? '，' + esc(card.location) : ''}">
          <div class="card-media">
            <img src="${esc(src)}" alt="${esc(title)}" loading="${index < 4 ? 'eager' : 'lazy'}" decoding="async">
            <span class="card-date-tag">${esc(date.tag)}</span>
          </div>
          <div class="card-copy">
            <div class="card-meta">
              ${moodChipHTML(card.mood)}
              <span class="card-origin">我的</span>
            </div>
            <h3 class="card-title">${esc(title)}</h3>
            ${quote}
            <div class="card-foot">
              ${location}
              <span class="card-foot-date" aria-hidden="true">${esc(date.md)}</span>
            </div>
          </div>
        </div>
      </article>`;
  }

  const WALL_NOTE_TEMPLATE = `
    <aside class="wall-note" style="--tilt:1.4deg;--delay:150ms" aria-label="编辑部便签">
      <span class="card-tape" aria-hidden="true"></span>
      <span class="note-mark" aria-hidden="true">“</span>
      <p>所谓回忆，<br>就是把普通的日子，<br>反复想念。</p>
      <div class="note-foot"><span>— HALCYON EDITORIAL</span><span class="note-doodle" aria-hidden="true">✿</span></div>
    </aside>`;

  const ADD_TILE_TEMPLATE = `
    <div class="add-tile" style="--delay:280ms">
      <button type="button" class="add-tile-btn" data-add>
        <span class="add-tile-icon" aria-hidden="true"><svg class="icon"><use href="#i-plus"></use></svg></span>
        <strong>下一段回忆，<br>等你来写。</strong>
        <small>ADD A NEW MEMORY</small>
      </button>
    </div>`;

  function renderGallery() {
    const grid = $('#memoryGrid');
    const empty = $('#emptyWall');
    if (!grid || !empty) return;
    normalizeFilters();
    const list = getVisibleCards();
    updateGalleryStatus(list.length);
    if (!list.length) {
      grid.hidden = true;
      grid.innerHTML = '';
      empty.hidden = false;
      renderEmptyState();
      return;
    }
    empty.hidden = true;
    grid.hidden = false;
    let html = '';
    list.forEach((card, index) => {
      if (index === 5 && list.length >= 7 && filters.month === 'all' && !filters.favOnly) {
        html += WALL_NOTE_TEMPLATE;
      }
      html += buildCardHTML(card, index);
    });
    html += ADD_TILE_TEMPLATE;
    grid.innerHTML = html;
  }

  function renderEmptyState() {
    const titleEl = $('#emptyTitle');
    const textEl = $('#emptyText');
    const primary = $('#emptyPrimary');
    const secondary = $('#emptySecondary');
    const tips = $('#emptyTips');
    if (!titleEl || !textEl || !primary || !secondary) return;
    const noCards = state.cards.length === 0;
    let title = '这个角落还空着';
    let text = '换个筛选条件看看，或者，把一段新的回忆放进来。';
    let primaryLabel = '添加一段回忆';
    let primaryAction = 'add';
    let primaryIcon = 'plus';
    let secondaryLabel = '查看全部回忆';
    let secondaryAction = 'clear';
    if (noCards) {
      title = '故事还没开始，等你放第一张照片。';
      text = '不用等什么特别的日子。今天的一餐饭、一场晚霞，都值得被收进来。照片只保存在你的浏览器里。';
      primaryLabel = '封存第一张照片';
      primaryAction = 'add';
      secondaryLabel = '了解备份与隐私';
      secondaryAction = 'manage';
    } else if (filters.favOnly && !state.cards.some((c) => c.fav)) {
      title = '还没有标上心动的回忆';
      text = '点一下卡片右上角的小爱心，把最喜欢的瞬间留在这里。';
      primaryLabel = '添加一段新回忆';
      primaryAction = 'add';
      secondaryLabel = '去逛逛回忆墙';
      secondaryAction = 'clear';
    } else if (filters.month !== 'all') {
      title = `${MONTHS[Number(filters.month) - 1]}，等你来填满`;
      text = `这个月还没有留下照片。要不要补上一段，让 ${Number(filters.month)} 月也有故事？`;
      primaryLabel = '添加一段回忆';
      primaryAction = 'add-month';
      secondaryLabel = '查看全部回忆';
      secondaryAction = 'clear';
    }
    titleEl.textContent = title;
    textEl.textContent = text;
    primary.dataset.action = primaryAction;
    secondary.dataset.action = secondaryAction;
    secondary.textContent = secondaryLabel;
    secondary.hidden = !secondaryLabel;
    if (tips) tips.hidden = !noCards;
    primary.innerHTML = `<svg class="icon" aria-hidden="true"><use href="#i-${primaryIcon}"></use></svg><span>${esc(primaryLabel)}</span>`;
  }

  function handleEmptyAction(action) {
    if (action === 'manage') {
      openManage();
    } else if (action === 'add-month') {
      openEditorForAdd({ presetMonth: Number(filters.month) || undefined });
    } else if (action === 'add') {
      openEditorForAdd();
    } else {
      clearAllFilters();
    }
  }

  /* ------------------------------------------------------------------------
     Stats ("Year in pixels") rendering
     ------------------------------------------------------------------------ */
  function renderStats() {
    const s = computeStats();
    const setText = (sel, value) => { const el = $(sel); if (el) el.textContent = String(value); };
    setText('#statTotal', s.total);
    setText('#statFavs', s.favs);
    setText('#statPlaces', s.places);
    setText('#statMonths', s.months);
    setText('#chartTotal', s.total);

    const face = $('#keywordFace');
    const word = $('#keywordText');
    const desc = $('#keywordDesc');
    if (s.total && s.top) {
      if (face) {
        face.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true"><use href="#${s.top.icon}"></use></svg>`;
        face.style.opacity = '1';
      }
      if (word) word.textContent = s.top.label;
      if (desc) desc.textContent = s.top.blurb;
    } else {
      if (face) {
        face.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><use href="#m-happy"></use></svg>';
        face.style.opacity = '.45';
      }
      if (word) word.textContent = '待续';
      if (desc) desc.textContent = '回忆册还空着，等你写下第一页。把今天放进来，就是很好的开始。';
    }

    const chart = $('#moodChart');
    if (chart) {
      if (!s.total) {
        chart.innerHTML = '<div class="mood-empty">心情调色盘还空着。<br>添加第一段回忆后，这里就会亮起来。</div>';
      } else {
        const max = Math.max(1, ...s.sortedMoods.map((m) => m.count));
        chart.innerHTML = s.sortedMoods.map((m, index) => {
          const width = m.count ? Math.max(9, Math.round((m.count / max) * 100)) : 0;
          return `<div class="mood-row">
            <span class="mood-row-face" aria-hidden="true"><svg viewBox="0 0 32 32"><use href="#${m.icon}"></use></svg></span>
            <span class="mood-row-name">${esc(m.label)}${index === 0 ? '<small>TOP</small>' : ''}</span>
            <div class="mood-bar" role="img" aria-label="${esc(m.label)}：${m.count} 段回忆"><span class="mood-bar-fill${m.count ? '' : ' is-zero'}" style="width:${width}%;--mood:${m.color}"></span></div>
            <span class="mood-row-count">${m.count}</span>
          </div>`;
        }).join('');
      }
    }

    const chartNote = $('#chartNote');
    if (chartNote && chartNote.lastElementChild) {
      let note = '每一种心情，都是这一年真实存在过的证据。';
      if (s.total && s.top) {
        if (s.top.count > 1) note = `「${s.top.label}」出现了 ${s.top.count} 次，是这一年的主色调。`;
        else if (s.total > 1) note = '每一种心情都只出现了一次，均匀地铺满了这一年。';
      }
      chartNote.lastElementChild.textContent = note;
    }

    let foot = '回忆册还空着，等你写下第一页。';
    if (s.total) {
      if (s.months === 12) foot = '十二个月，每个月都有好事发生。你真的很会生活。';
      else if (s.months > 0) foot = `你点亮了 ${s.months} 个月份，把寻常日子过成了限量版。`;
    }
    setText('#reportFootnote', foot);
  }

  /* ------------------------------------------------------------------------
     Modal-wide events (declared early; populated below)
     ------------------------------------------------------------------------ */
  let editor = { mode: 'add', editingId: null, drafts: [], active: 0, processing: false, saving: false };
  let editorToken = 0;
  let detailList = [];
  let detailIdx = 0;
  let pendingGalleryRefresh = false;
  let cinema = { list: [], index: 0, playing: false, elapsed: 0, duration: 5000, raf: 0, startedAt: 0 };
  let posterState = { variant: 0, runId: 0, dataUrl: '', busy: false };
  let manageReturnFocus = null;

  /* ------------------------------------------------------------------------
     Memory editor (add + edit)
     ------------------------------------------------------------------------ */
  function updateNoteCount() {
    const note = $('#fieldNote');
    const count = $('#noteCount');
    if (note && count) count.textContent = `${note.value.length}/120`;
  }

  function readEditorFields() {
    const checked = $('#moodOptions input[name="mood"]:checked');
    return {
      title: $('#fieldTitle') ? $('#fieldTitle').value : '',
      date: $('#fieldDate') ? $('#fieldDate').value : '',
      location: $('#fieldLocation') ? $('#fieldLocation').value : '',
      note: $('#fieldNote') ? $('#fieldNote').value : '',
      mood: checked && MOODS[checked.value] ? checked.value : 'happy'
    };
  }

  function writeFieldsToForm(values) {
    const v = values || {};
    if ($('#fieldTitle')) $('#fieldTitle').value = v.title || '';
    if ($('#fieldDate')) $('#fieldDate').value = v.date || todayISO();
    if ($('#fieldLocation')) $('#fieldLocation').value = v.location || '';
    if ($('#fieldNote')) $('#fieldNote').value = v.note || '';
    const mood = MOODS[v.mood] ? v.mood : 'happy';
    const radio = $(`#moodOptions input[name="mood"][value="${mood}"]`);
    if (radio) radio.checked = true;
    updateNoteCount();
  }

  function resetEditorFields(dateValue) {
    writeFieldsToForm({ title: '', date: dateValue || todayISO(), location: '', note: '', mood: 'happy' });
    const sync = $('#syncAll');
    if (sync) sync.checked = false;
    const input = $('#photoInput');
    if (input) input.value = '';
  }

  function showEditorError(message) {
    const box = $('#editorError');
    if (!box) return;
    if (!message) { box.hidden = true; box.textContent = ''; return; }
    box.textContent = message;
    box.hidden = false;
  }

  function resetEditorError() { showEditorError(''); }

  function editorCardImage(card) {
    return imageFor(card);
  }

  function renderEditorThumbs() {
    const holder = $('#editorThumbs');
    const hint = $('#thumbHint');
    if (!holder) return;
    holder.innerHTML = editor.drafts.map((d, i) => `
      <div class="thumb${i === editor.active ? ' is-active' : ''}">
        <button type="button" class="thumb-pick" data-thumb="${i}" aria-label="编辑第 ${i + 1} 张照片" aria-pressed="${i === editor.active}"><img src="${esc(d.dataUrl)}" alt=""></button>
        <button type="button" class="thumb-remove" data-thumb-remove="${i}" aria-label="移除第 ${i + 1} 张照片">×</button>
      </div>`).join('') + (editor.drafts.length < 12
      ? '<button type="button" class="thumb-add" data-thumb-add aria-label="继续添加照片"><svg class="icon" aria-hidden="true"><use href="#i-plus"></use></svg></button>'
      : '');
    if (hint) hint.textContent = editor.drafts.length > 1 ? `已选 ${editor.drafts.length} 张 · 点缩略图逐张编辑` : '已选 1 张 · 可继续添加';
  }

  function syncEditorButtons() {
    const btn = $('#saveMemoryBtn');
    const label = $('#saveBtnLabel');
    if (!btn || !label) return;
    btn.disabled = !!(editor.saving || editor.processing);
    if (editor.saving) label.textContent = editor.mode === 'edit' ? '正在保存…' : '正在封存…';
    else if (editor.mode === 'edit') label.textContent = '保存修改';
    else label.textContent = editor.drafts.length > 1 ? `封存这 ${editor.drafts.length} 段回忆` : '封存这段回忆';
  }

  function syncEditorUI() {
    const isEdit = editor.mode === 'edit';
    const dz = $('#dropzone');
    const dzEmpty = $('#dzEmpty');
    const dzPreview = $('#dzPreview');
    const dzLoading = $('#dzLoading');
    const preview = $('#editorPreview');
    const badge = $('#dzBadge');
    const thumbRow = $('#thumbRow');
    const syncRow = $('#syncRow');
    const photoLabel = $('#photoCountLabel');
    const footnote = $('#editorFootnote');
    if (!dz) return;
    dz.classList.toggle('is-edit', isEdit);
    dz.classList.toggle('has-photo', !isEdit && editor.drafts.length > 0 && !editor.processing);
    dz.setAttribute('aria-label', isEdit ? '当前回忆的照片预览' : '选择或拖入照片');
    if (dzLoading) dzLoading.hidden = !editor.processing;
    if (dzEmpty) dzEmpty.hidden = editor.processing || isEdit || editor.drafts.length > 0;
    if (dzPreview) dzPreview.hidden = editor.processing || (!isEdit && editor.drafts.length === 0);
    if (badge) {
      badge.hidden = isEdit || editor.processing || editor.drafts.length === 0;
      if (!badge.hidden) badge.textContent = `${editor.active + 1} / ${editor.drafts.length}`;
    }
    if (isEdit) {
      const card = state.cards.find((c) => c.id === editor.editingId);
      if (card && preview) {
        preview.src = editorCardImage(card);
        preview.alt = `回忆照片：${card.title || '未命名的美好'}`;
      }
      if (thumbRow) thumbRow.hidden = true;
      if (syncRow) syncRow.hidden = true;
      if (photoLabel) photoLabel.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-lock"></use></svg> 照片不会改变，只更新这段回忆的文字与心情';
      if (footnote) footnote.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-sparkle"></use></svg> 修改只保存在这台设备里，记得点「保存修改」';
    } else {
      const active = editor.drafts[editor.active];
      if (active && preview) {
        preview.src = active.dataUrl;
        preview.alt = '待封存的照片预览';
      }
      if (thumbRow) thumbRow.hidden = editor.processing || editor.drafts.length === 0;
      if (editor.drafts.length && !editor.processing) renderEditorThumbs();
      if (syncRow) syncRow.hidden = editor.processing || editor.drafts.length <= 1;
      if (editor.drafts.length <= 1 && $('#syncAll')) $('#syncAll').checked = false;
      if (photoLabel) photoLabel.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-lock"></use></svg> 照片只会保存在这台设备里，不会上传到任何地方';
      if (footnote) footnote.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-sparkle"></use></svg> 一次可以封存多张照片，逐张填写它们的故事';
    }
    syncEditorButtons();
  }

  function openEditorForAdd(options = {}) {
    if (editor.saving || editor.processing) return;
    editorToken++;
    editor = { mode: 'add', editingId: null, drafts: [], active: 0, processing: false, saving: false };
    resetEditorFields(options.presetMonth ? dateForMonth(options.presetMonth) : todayISO());
    resetEditorError();
    $('#editorEyebrow').textContent = 'NEW MEMORY';
    $('#editorHeading').textContent = '封存一段新回忆';
    $('#photoInput').disabled = false;
    syncEditorUI();
    openModal($('#editorDialog'));
    setTimeout(() => { try { $('#dropzone').focus({ preventScroll: true }); } catch (err) { /* ignore */ } }, 70);
  }

  function openEditorForEdit(id) {
    const card = state.cards.find((c) => c.id === id);
    if (!card) return;
    if ($('#detailDialog').open) closeModal($('#detailDialog'));
    editorToken++;
    editor = { mode: 'edit', editingId: id, drafts: [], active: 0, processing: false, saving: false };
    resetEditorError();
    $('#editorEyebrow').textContent = 'EDIT MEMORY';
    $('#editorHeading').textContent = '编辑这段回忆';
    $('#photoInput').disabled = true;
    $('#photoInput').value = '';
    writeFieldsToForm({ title: card.title || '', date: card.date || todayISO(), location: card.location || '', note: card.note || '', mood: card.mood || 'happy' });
    const sync = $('#syncAll');
    if (sync) sync.checked = false;
    syncEditorUI();
    openModal($('#editorDialog'));
    setTimeout(() => {
      try {
        $('#fieldTitle').focus({ preventScroll: true });
        $('#fieldTitle').select();
      } catch (err) { /* ignore */ }
    }, 70);
  }

  async function requestCloseEditor() {
    if (editor.saving) return;
    if (editor.mode === 'add' && editor.drafts.length > 0) {
      const ok = await askConfirm({
        title: '先不封存了吗？',
        message: '已经选好或正在编辑的照片还没有封存，离开后需要重新来过。',
        okLabel: '放弃并关闭',
        cancelLabel: '继续编辑',
        danger: true
      });
      if (!ok) return;
    }
    closeEditor();
  }

  function closeEditor(options = {}) {
    const shouldReopen = options.reopenDetail === true || (options.reopenDetail === undefined && editor.mode === 'edit' && editor.editingId);
    const editId = editor.editingId;
    editorToken++;
    if ($('#editorDialog').open) closeModal($('#editorDialog'));
    editor = { mode: 'add', editingId: null, drafts: [], active: 0, processing: false, saving: false };
    resetEditorError();
    if (shouldReopen && editId) setTimeout(() => openDetail(editId), 70);
  }

  function openPhotoPicker() {
    if (editor.mode !== 'add' || editor.processing || editor.saving) return;
    if (editor.drafts.length >= 12) {
      showEditorError('一次最多封存 12 张照片，可以分几次来，让回忆慢慢长大。');
      return;
    }
    const input = $('#photoInput');
    if (input) {
      input.value = '';
      input.click();
    }
  }

  function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(reader.error || new Error('read-failed'));
      reader.readAsDataURL(file);
    });
  }

  function loadImageElement(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('decode-failed'));
      img.src = src;
    });
  }

  async function processPhotoFile(file) {
    const MAX_SIDE = 1600;
    if (file.size > 24 * 1024 * 1024) throw new Error('too-large');
    const objectUrl = URL.createObjectURL(file);
    let img;
    try {
      img = await loadImageElement(objectUrl);
    } finally {
      try { URL.revokeObjectURL(objectUrl); } catch (err) { /* ignore */ }
    }
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) throw new Error('bad-image');
    const fileKey = `${file.name}:${file.size}:${file.lastModified}`;
    if (file.type === 'image/gif' && file.size <= 2.5 * 1024 * 1024) {
      const dataUrl = await readFileAsDataURL(file);
      if (dataUrl.length > MAX_IMAGE_CHARS) throw new Error('too-large');
      return { dataUrl, w: iw, h: ih, fileKey };
    }
    const scale = Math.min(1, MAX_SIDE / Math.max(iw, ih));
    const w = Math.max(1, Math.round(iw * scale));
    const h = Math.max(1, Math.round(ih * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);
    let dataUrl = canvas.toDataURL('image/webp', 0.86);
    if (!dataUrl.startsWith('data:image/webp')) {
      const flat = document.createElement('canvas');
      flat.width = w;
      flat.height = h;
      const fctx = flat.getContext('2d');
      fctx.fillStyle = '#F8F0DF';
      fctx.fillRect(0, 0, w, h);
      fctx.drawImage(canvas, 0, 0);
      dataUrl = flat.toDataURL('image/jpeg', 0.86);
    }
    if (dataUrl.length > MAX_IMAGE_CHARS) throw new Error('too-large');
    return { dataUrl, w, h, fileKey };
  }

  async function addFiles(fileList) {
    if (editor.mode !== 'add' || editor.processing || editor.saving) return;
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const wasEmpty = editor.drafts.length === 0;
    const currentFields = readEditorFields();
    const existingKeys = new Set(editor.drafts.map((d) => d.fileKey));
    const allowedExt = /\.(jpe?g|png|webp|gif|avif|bmp)$/i;
    const accepted = [];
    let skipped = 0;
    let tooLarge = 0;
    let duplicates = 0;
    for (const file of files) {
      const isImage = (file.type && file.type.startsWith('image/') && !file.type.includes('svg')) || (!file.type && allowedExt.test(file.name));
      if (!isImage) { skipped++; continue; }
      if (file.size > 24 * 1024 * 1024) { tooLarge++; continue; }
      const key = `${file.name}:${file.size}:${file.lastModified}`;
      if (existingKeys.has(key)) { duplicates++; continue; }
      existingKeys.add(key);
      accepted.push(file);
    }
    const slots = 12 - editor.drafts.length;
    let overflow = 0;
    if (accepted.length > slots) {
      overflow = accepted.length - slots;
      accepted.length = slots;
    }
    const skippedNote = () => {
      const parts = [];
      if (skipped) parts.push(`${skipped} 个文件不是图片`);
      if (tooLarge) parts.push(`${tooLarge} 张超过 24MB`);
      if (duplicates) parts.push(`${duplicates} 张已经在待封存列表里`);
      if (overflow) parts.push(`${overflow} 张超出单次 12 张上限`);
      return parts.join('、');
    };
    if (!accepted.length) {
      const note = skippedNote();
      showEditorError(note ? `已跳过：${note}。` : '没有可以添加的照片。');
      return;
    }
    resetEditorError();
    editor.processing = true;
    const token = ++editorToken;
    syncEditorUI();
    const results = [];
    const failed = [];
    for (const file of accepted) {
      try {
        const result = await processPhotoFile(file);
        results.push({ ...result, title: '', date: '', location: '', note: '', mood: 'happy' });
      } catch (err) {
        failed.push(file.name);
      }
    }
    if (token !== editorToken || editor.mode !== 'add') {
      editor.processing = false;
      return;
    }
    editor.processing = false;
    const base = {
      date: currentFields.date || todayISO(),
      location: currentFields.location || '',
      mood: MOODS[currentFields.mood] ? currentFields.mood : 'happy'
    };
    if (results.length) {
      results.forEach((draft, i) => {
        draft.date = base.date;
        draft.location = base.location;
        draft.mood = base.mood;
        if (wasEmpty && i === 0) {
          draft.title = String(currentFields.title || '');
          draft.note = String(currentFields.note || '');
        }
      });
      if (wasEmpty) {
        editor.drafts = results;
        editor.active = 0;
        writeFieldsToForm(editor.drafts[0]);
      } else {
        editor.drafts.push(...results);
        const sync = $('#syncAll');
        if (sync && sync.checked) {
          editor.drafts.forEach((draft) => {
            draft.date = base.date;
            draft.location = base.location;
            draft.mood = base.mood;
          });
        }
      }
    }
    const notes = [];
    if (skipped) notes.push(`${skipped} 个文件不是图片`);
    if (tooLarge) notes.push(`${tooLarge} 张超过 24MB`);
    if (duplicates) notes.push(`${duplicates} 张已经在待封存列表里`);
    if (overflow) notes.push(`${overflow} 张超出单次 12 张上限`);
    if (failed.length) notes.push(`${failed.length} 张没能读出来`);
    if (notes.length) showEditorError(`已跳过：${notes.join('、')}。${results.length ? '其余照片已经收好啦。' : '可以换几张再试试。'}`);
    $('#photoInput').value = '';
    syncEditorUI();
  }

  function setActiveDraft(index) {
    if (editor.mode !== 'add' || editor.processing || editor.saving) return;
    const i = Number(index);
    if (!Number.isInteger(i) || i < 0 || i >= editor.drafts.length) return;
    editor.active = i;
    writeFieldsToForm(editor.drafts[i]);
    resetEditorError();
    syncEditorUI();
  }

  function removeDraft(index) {
    if (editor.mode !== 'add' || editor.processing || editor.saving) return;
    const i = Number(index);
    if (!Number.isInteger(i) || i < 0 || i >= editor.drafts.length) return;
    const oldActive = editor.active;
    editor.drafts.splice(i, 1);
    if (!editor.drafts.length) {
      editor.active = 0;
      resetEditorFields(todayISO());
    } else {
      let next = oldActive;
      if (i < oldActive) next = oldActive - 1;
      editor.active = clamp(next, 0, editor.drafts.length - 1);
      writeFieldsToForm(editor.drafts[editor.active]);
    }
    resetEditorError();
    syncEditorUI();
  }

  function onEditorInput(event) {
    const target = event.target;
    if (!target || !target.closest) return;
    if (target.id === 'fieldNote') updateNoteCount();
    if (editor.mode !== 'add' || !editor.drafts.length || editor.processing) return;
    const fields = readEditorFields();
    const active = editor.drafts[editor.active];
    if (!active) return;
    Object.assign(active, fields);
    const sync = $('#syncAll');
    if (sync && sync.checked) {
      if (target.id === 'fieldDate' && fields.date) editor.drafts.forEach((d) => { d.date = fields.date; });
      if (target.id === 'fieldLocation') editor.drafts.forEach((d) => { d.location = fields.location; });
      if (target.name === 'mood') editor.drafts.forEach((d) => { d.mood = fields.mood; });
    }
  }

  function onSyncAllChange() {
    const sync = $('#syncAll');
    if (!sync || !sync.checked || editor.mode !== 'add' || editor.drafts.length <= 1) return;
    const fields = readEditorFields();
    editor.drafts.forEach((d) => {
      if (fields.date) d.date = fields.date;
      d.location = fields.location;
      d.mood = fields.mood;
    });
  }

  async function submitEditor(event) {
    if (event) event.preventDefault();
    if (editor.saving) return;
    if (editor.processing) {
      showEditorError('照片还在整理中，稍等一小下再封存吧。');
      return;
    }
    if (editor.mode === 'edit') {
      await saveEditedMemory();
    } else {
      await saveNewMemories();
    }
  }

  async function saveNewMemories() {
    if (!editor.drafts.length) {
      showEditorError('先选一张照片，再把这段回忆封存起来吧。');
      const dz = $('#dropzone');
      if (dz) {
        dz.classList.remove('is-shake');
        void dz.offsetWidth;
        dz.classList.add('is-shake');
        try { dz.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
      }
      return;
    }
    const current = readEditorFields();
    if (editor.drafts[editor.active]) Object.assign(editor.drafts[editor.active], current);
    let badDate = false;
    editor.drafts.forEach((d) => {
      if (!d.date) d.date = todayISO();
      if (!parseDateParts(d.date)) badDate = true;
    });
    if (badDate) {
      showEditorError('日期好像不太对，请重新选一下日期。');
      try { $('#fieldDate').focus(); } catch (err) { /* ignore */ }
      return;
    }
    resetEditorError();
    const startCount = state.cards.length;
    const now = Date.now();
    const newCards = editor.drafts.map((draft, i) => normalizeCard({
      id: makeId('m'),
      image: draft.dataUrl,
      w: draft.w,
      h: draft.h,
      date: draft.date,
      title: String(draft.title || '').trim().slice(0, 28) || '未命名的美好',
      location: String(draft.location || '').trim().slice(0, 16),
      note: String(draft.note || '').trim().slice(0, 120),
      mood: MOODS[draft.mood] ? draft.mood : 'happy',
      fav: false,
      frame: FRAMES[(startCount + i) % FRAMES.length],
      tape: TAPES[(startCount + i) % TAPES.length],
      tilt: [-1.1, 0.85, 1.2, -0.7, 0.95, -1.3, 0.65, 1.05][(startCount + i) % 8],
      createdAt: now + i
    })).filter(Boolean);
    if (!newCards.length) {
      showEditorError('照片好像没有准备好，请重新选择一下。');
      return;
    }
    const previousCards = state.cards;
    editor.saving = true;
    syncEditorUI();
    state.cards = [...previousCards, ...newCards];
    filters = { month: 'all', favOnly: false };
    const ok = await persist();
    if (!ok) {
      state.cards = previousCards;
      editor.saving = false;
      syncEditorUI();
      return;
    }
    requestPersistentStorage();
    editor.saving = false;
    editorToken++;
    editor.drafts = [];
    editor.active = 0;
    closeModal($('#editorDialog'));
    editor.mode = 'add';
    editor.editingId = null;
    editorToken++;
    renderAll();
    Sound.chime();
    fireConfetti(40);
    showToast(`已封存 ${newCards.length} 段回忆，收进回忆墙啦`, '✦', 3500);
    const firstId = newCards[0].id;
    setTimeout(() => {
      const el = document.querySelector(`#memoryGrid [data-card-id="${firstId}"]`);
      if (el) {
        try { el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' }); } catch (err) { /* ignore */ }
        el.classList.add('is-new');
        setTimeout(() => el.classList.remove('is-new'), 2800);
      }
    }, 160);
  }

  async function saveEditedMemory() {
    const card = state.cards.find((c) => c.id === editor.editingId);
    if (!card) {
      closeEditor({ reopenDetail: false });
      return;
    }
    const fields = readEditorFields();
    if (!fields.date) fields.date = todayISO();
    if (!parseDateParts(fields.date)) {
      showEditorError('日期好像不太对，请重新选一下日期。');
      try { $('#fieldDate').focus(); } catch (err) { /* ignore */ }
      return;
    }
    resetEditorError();
    const before = { ...card };
    card.title = fields.title.trim().slice(0, 28) || '未命名的美好';
    card.date = fields.date;
    card.location = fields.location.trim().slice(0, 16);
    card.note = fields.note.trim().slice(0, 120);
    card.mood = MOODS[fields.mood] ? fields.mood : 'happy';
    editor.saving = true;
    syncEditorUI();
    const ok = await persist();
    if (!ok) {
      Object.assign(card, before);
      editor.saving = false;
      syncEditorUI();
      return;
    }
    editor.saving = false;
    editorToken++;
    closeEditor({ reopenDetail: true });
    renderAll();
    Sound.chime();
    showToast('这段回忆已经重新整理好啦', '✦');
  }

  /* ------------------------------------------------------------------------
     Detail (memory viewer / lightbox)
     ------------------------------------------------------------------------ */
  function openDetail(id) {
    let list = getVisibleCards();
    let idx = list.findIndex((c) => c.id === id);
    if (idx < 0) {
      list = sortedCards();
      idx = list.findIndex((c) => c.id === id);
      if (idx < 0) return;
    }
    detailList = list;
    detailIdx = idx;
    renderDetail();
    openModal($('#detailDialog'));
  }

  function updateDetailFavUI() {
    const card = detailList[detailIdx];
    if (!card) return;
    const btn = $('#detailFavBtn');
    const label = $('#detailFavLabel');
    if (btn) {
      btn.classList.toggle('is-fav', !!card.fav);
      btn.setAttribute('aria-pressed', String(!!card.fav));
    }
    if (label) label.textContent = card.fav ? '已收藏' : '收藏这一刻';
  }

  function renderDetail() {
    const card = detailList[detailIdx];
    if (!card) return;
    const date = cardDateInfo(card.date);
    const mood = getMood(card.mood);
    const img = $('#detailImage');
    if (img) {
      img.src = imageFor(card);
      img.alt = `${card.title || '一段回忆'}的照片`;
      img.className = '';
    }
    const setText = (sel, v) => { const el = $(sel); if (el) el.textContent = v; };
    setText('#detailNo', `NO. ${pad2(detailIdx + 1)}`);
    setText('#detailOrigin', '我的照片 · MINE');
    setText('#detailDate', `${date.full}${date.weekday ? ' · ' + date.weekday : ''}`);
    setText('#detailTitle', card.title || '未命名的美好');
    setText('#detailNote', card.note || '这一刻没有写下小记，但照片已经替我们记住了。');
    setText('#detailLocation', card.location || '某个值得记住的角落');
    setText('#detailIndex', `${pad2(detailIdx + 1)} / ${pad2(detailList.length)}`);
    const moodEl = $('#detailMood');
    if (moodEl) {
      moodEl.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true"><use href="#${mood.icon}"></use></svg>${esc(mood.label)}`;
      moodEl.style.background = mood.soft;
    }
    const tape = $('#detailDialog .detail-tape');
    if (tape) tape.className = `tape tape-${TAPES.includes(card.tape) ? card.tape : 'coral'} detail-tape`;
    const prev = $('#detailPrev');
    const next = $('#detailNext');
    if (prev) prev.disabled = detailList.length <= 1;
    if (next) next.disabled = detailList.length <= 1;
    updateDetailFavUI();
    const shell = $('#detailShell');
    if (shell) shell.scrollTop = 0;
    const info = $('#detailDialog .detail-info');
    if (info) info.scrollTop = 0;
    $('#detailDialog').setAttribute('aria-label', `回忆详情：${card.title || '未命名的美好'}`);
  }

  function detailGo(delta) {
    if (detailList.length <= 1) return;
    detailIdx = (detailIdx + delta + detailList.length) % detailList.length;
    renderDetail();
    Sound.pop();
  }

  async function deleteCurrentMemory() {
    const card = detailList[detailIdx];
    if (!card) return;
    const ok = await askConfirm({
      title: '要删除这段回忆吗？',
      message: `「${card.title || '未命名的美好'}」会从回忆册里移除，这个动作无法撤销。`,
      okLabel: '删除这段回忆',
      cancelLabel: '再想想',
      danger: true
    });
    if (!ok) return;
    await removeMemoryById(card.id);
  }

  async function removeMemoryById(id) {
    const card = state.cards.find((c) => c.id === id);
    if (!card) return;
    const before = state.cards;
    state.cards = state.cards.filter((c) => c.id !== id);
    normalizeFilters();
    const ok = await persist();
    if (!ok) { state.cards = before; return; }
    if ($('#detailDialog').open) closeModal($('#detailDialog'));
    pendingGalleryRefresh = false;
    renderAll();
    Sound.pop();
    showToast('这段回忆已经删除', '✦');
  }

  async function toggleFavorite(id) {
    const card = state.cards.find((c) => c.id === id);
    if (!card) return;
    const before = card.fav;
    card.fav = !before;
    if (card.fav) Sound.heart();
    updateFavUI();
    renderStats();
    renderMeta();
    renderFilters();
    if (filters.favOnly && !card.fav) {
      if ($('#detailDialog').open) pendingGalleryRefresh = true;
      else renderGallery();
    }
    const ok = await persist();
    if (!ok) {
      card.fav = before;
      updateFavUI();
      renderStats();
      renderMeta();
      renderFilters();
      if (filters.favOnly && !card.fav) {
        if ($('#detailDialog').open) pendingGalleryRefresh = true;
        else renderGallery();
      }
    }
  }

  function updateFavUI() {
    $$('.card-fav').forEach((btn) => {
      const card = state.cards.find((c) => c.id === btn.dataset.favId);
      if (!card) return;
      btn.classList.toggle('is-fav', !!card.fav);
      btn.setAttribute('aria-pressed', String(!!card.fav));
      btn.setAttribute('aria-label', `${card.fav ? '取消收藏' : '收藏'}：${card.title || '未命名的美好'}`);
    });
    if ($('#detailDialog').open) updateDetailFavUI();
  }

  /* ------------------------------------------------------------------------
     Cinema mode (full-screen slideshow)
     ------------------------------------------------------------------------ */
  const SLIDE_MS = 5000;

  function openCinema() {
    const list = sortedCards();
    if (!list.length) {
      showToast('回忆册还空着，先添加一段回忆再开始放映吧', '✦');
      return;
    }
    const bgmDlg = $('#bgmDialog');
    if (bgmDlg && bgmDlg.open) {
      if (Bgm.context === 'preview') Bgm.pause();
      closeModal(bgmDlg);
    }
    cinema.list = list;
    cinema.index = 0;
    cinema.elapsed = 0;
    cinema.playing = !reduceMotion;
    buildStarField($('#cinemaSky'), { seed: 31, dots: 66, sparks: 12, dotClass: 'sky-dot', sparkClass: 'sky-spark', maxTop: 92, avoidCenter: true });
    renderCinemaSlide(false);
    openModal($('#cinemaDialog'));
    resetCinemaTimer();
    updateCinemaPlayUI();
    syncSoundUI();
    if (state.sound && cinema.playing) Sound.startMusic();
  }

  function renderCinemaSlide(animate = true) {
    const card = cinema.list[cinema.index];
    if (!card) return;
    const date = cardDateInfo(card.date);
    const mood = getMood(card.mood);
    const img = $('#cinemaImage');
    if (img) {
      img.src = imageFor(card);
      img.className = '';
      img.alt = `${card.title || '一段回忆'}的照片`;
    }
    const setText = (sel, v) => { const el = $(sel); if (el) el.textContent = v; };
    setText('#cinemaDate', `${date.full}${date.weekday ? ' · ' + date.weekday : ''}`);
    setText('#cinemaMoodLabel', mood.label);
    setText('#cinemaLocation', card.location || '某个值得记住的角落');
    setText('#cinemaSlideTitle', card.title || '未命名的美好');
    setText('#cinemaNote', card.note || '这一刻没有写下小记，但照片已经替我们记住了。');
    setText('#cinemaIndexBig', pad2(cinema.index + 1));
    setText('#cinemaIndex', `${pad2(cinema.index + 1)} / ${pad2(cinema.list.length)}`);
    const totalLabel = $('#cinemaIndex');
    if (totalLabel) totalLabel.setAttribute('aria-label', `第 ${cinema.index + 1} 段，共 ${cinema.list.length} 段回忆`);
    const prev = $('#cinemaPrev');
    const next = $('#cinemaNext');
    const prevBtn = $('#cinemaPrevBtn');
    const nextBtn = $('#cinemaNextBtn');
    [prev, next, prevBtn, nextBtn].forEach((el) => { if (el) el.disabled = cinema.list.length <= 1; });
    const slide = $('#cinemaSlide');
    if (slide && animate) {
      slide.classList.remove('is-switching');
      void slide.offsetWidth;
      slide.classList.add('is-switching');
    }
  }

  function updateCinemaProgress() {
    const pct = clamp(cinema.elapsed / SLIDE_MS, 0, 1);
    const fill = $('#cinemaProgressFill');
    if (fill) fill.style.width = `${(pct * 100).toFixed(2)}%`;
    const progress = $('#cinemaProgress');
    if (progress) progress.setAttribute('aria-valuenow', String(Math.round(pct * 100)));
    const clock = $('#cinemaClock');
    if (clock) {
      const remain = Math.max(0, Math.ceil((SLIDE_MS - cinema.elapsed) / 1000));
      clock.textContent = `00:${pad2(remain)}`;
    }
  }

  function resetCinemaTimer() {
    if (cinema.raf) { cancelAnimationFrame(cinema.raf); cinema.raf = 0; }
    cinema.elapsed = 0;
    cinema.startedAt = performance.now();
    updateCinemaProgress();
    if (cinema.playing && $('#cinemaDialog').open) {
      cinema.raf = requestAnimationFrame(cinemaTick);
    }
  }

  function cinemaTick(now) {
    if (!cinema.playing || !$('#cinemaDialog').open) return;
    cinema.elapsed = now - cinema.startedAt;
    if (cinema.elapsed >= SLIDE_MS) {
      cinema.index = (cinema.index + 1) % cinema.list.length;
      renderCinemaSlide(true);
      resetCinemaTimer();
      updateCinemaPlayUI();
      return;
    }
    updateCinemaProgress();
    cinema.raf = requestAnimationFrame(cinemaTick);
  }

  function updateCinemaPlayUI() {
    const btn = $('#cinemaPlay');
    if (!btn) return;
    btn.classList.toggle('is-paused', !cinema.playing);
    btn.setAttribute('aria-pressed', String(!cinema.playing));
    btn.setAttribute('aria-label', cinema.playing ? '暂停放映' : '继续放映');
  }

  function setCinemaPlaying(shouldPlay) {
    if (!cinema.list.length) return;
    if (shouldPlay) {
      if (cinema.playing) return;
      cinema.playing = true;
      cinema.startedAt = performance.now() - cinema.elapsed;
      if (cinema.raf) cancelAnimationFrame(cinema.raf);
      cinema.raf = requestAnimationFrame(cinemaTick);
      if (state.sound) Sound.startMusic();
    } else {
      if (!cinema.playing) return;
      cinema.elapsed = performance.now() - cinema.startedAt;
      cinema.playing = false;
      if (cinema.raf) { cancelAnimationFrame(cinema.raf); cinema.raf = 0; }
      Sound.stopMusic();
      updateCinemaProgress();
    }
    updateCinemaPlayUI();
  }

  function cinemaGo(delta) {
    if (!cinema.list.length || cinema.list.length <= 1) return;
    cinema.index = (cinema.index + delta + cinema.list.length) % cinema.list.length;
    renderCinemaSlide(true);
    resetCinemaTimer();
    updateCinemaPlayUI();
    Sound.pop();
  }

  function closeCinema() {
    if ($('#cinemaDialog').open) closeModal($('#cinemaDialog'));
  }

  function onCinemaClosed() {
    if (cinema.raf) { cancelAnimationFrame(cinema.raf); cinema.raf = 0; }
    cinema.playing = false;
    Sound.stopMusic();
    Bgm.stop();
    updateCinemaPlayUI();
  }

  /* ------------------------------------------------------------------------
     Poster studio — a 2160 × 2700 (4:5) keepsake drawn on canvas
     ------------------------------------------------------------------------ */
  const posterImageCache = new Map();

  function loadPosterImage(src) {
    if (!posterImageCache.has(src)) {
      const promise = loadImageElement(src).catch((err) => { posterImageCache.delete(src); throw err; });
      posterImageCache.set(src, promise);
    }
    return posterImageCache.get(src);
  }

  function evenlyPickItems(arr, k, offset = 0) {
    if (k <= 0 || !arr.length) return [];
    if (k >= arr.length) return arr.slice();
    const res = [];
    const used = new Set();
    const n = arr.length;
    for (let i = 0; i < k; i++) {
      let idx = Math.floor(((i + 0.5) / k) * n + offset) % n;
      idx = (idx + n) % n;
      let tries = 0;
      while (used.has(idx) && tries < n) { idx = (idx + 1) % n; tries++; }
      used.add(idx);
      res.push(arr[idx]);
    }
    return res;
  }

  function pickPosterCards(cards, variant = 0) {
    const sorted = sortedCards(cards);
    if (sorted.length <= 5) return sorted;
    const picked = new Map();
    const target = 5;
    const offset = variant % 3;
    // Favourites get first pick (spread out if there are many), then evenly
    // sample the rest of the year so the poster still feels like a full story.
    const favs = sorted.filter((c) => c.fav);
    const favPool = favs.length > 3 ? evenlyPickItems(favs, 3, offset) : favs;
    favPool.forEach((c) => picked.set(c.id, c));
    if (picked.size < target) {
      const remain = sorted.filter((c) => !picked.has(c.id));
      evenlyPickItems(remain, target - picked.size, offset + 1).forEach((c) => picked.set(c.id, c));
    }
    for (const c of sorted) { if (picked.size >= target) break; picked.set(c.id, c); }
    return [...picked.values()].sort((a, b) => {
      const da = parseDateParts(a.date)?.ms || 0;
      const db = parseDateParts(b.date)?.ms || 0;
      return da - db || String(a.id).localeCompare(String(b.id));
    });
  }

  function posterRoundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function posterStar(ctx, cx, cy, r, color, rot = 0) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rad = i % 2 === 0 ? r : r * 0.32;
      const a = -Math.PI / 2 + (i * Math.PI) / 4;
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function posterTape(ctx, cx, cy, w, h, colorKey, rot = 0) {
    const pair = TAPE_STYLES[colorKey] || TAPE_STYLES.coral;
    const [dark, light] = pair;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = 'rgba(34, 27, 50, .2)';
    ctx.fillRect(-w / 2 + 2, -h / 2 + 3, w, h);
    ctx.fillStyle = light;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.rect(-w / 2, -h / 2, w, h);
    ctx.clip();
    ctx.fillStyle = dark;
    for (let x = -w / 2 - 12; x < w / 2 + 12; x += 15) {
      ctx.beginPath();
      ctx.moveTo(x, -h / 2);
      ctx.lineTo(x + 7, -h / 2);
      ctx.lineTo(x + 1, h / 2);
      ctx.lineTo(x - 6, h / 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,.34)';
    ctx.fillRect(-w / 2, -h / 2, w, 2);
    ctx.fillStyle = 'rgba(42,36,59,.16)';
    ctx.fillRect(-w / 2, h / 2 - 2, w, 2);
    ctx.restore();
  }

  function posterFitText(ctx, text, maxWidth) {
    const str = String(text || '');
    if (ctx.measureText(str).width <= maxWidth) return str;
    const chars = Array.from(str);
    while (chars.length > 1 && ctx.measureText(chars.join('') + '…').width > maxWidth) chars.pop();
    return chars.join('') + '…';
  }

  function posterDashedLine(ctx, x1, y, x2, color = 'rgba(42,36,59,.32)', dash = [9, 9], lw = 2) {
    ctx.save();
    ctx.beginPath();
    ctx.setLineDash(dash);
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
    ctx.restore();
  }

  function posterCoverImage(ctx, img, x, y, w, h, radius = 4, focusX = 0.5, focusY = 0.5) {
    ctx.save();
    posterRoundRect(ctx, x, y, w, h, radius);
    ctx.clip();
    const ir = img.width / img.height;
    const destR = w / h;
    let sw;
    let sh;
    let sx;
    let sy;
    if (ir > destR) { sh = img.height; sw = sh * destR; sx = (img.width - sw) * focusX; sy = 0; }
    else { sw = img.width; sh = sw / destR; sx = 0; sy = (img.height - sh) * focusY; }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    ctx.restore();
    posterRoundRect(ctx, x, y, w, h, radius);
    ctx.strokeStyle = '#2A243B';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  function posterMoodFace(ctx, moodKey, cx, cy, size) {
    const mood = getMood(moodKey);
    const half = size / 2;
    posterRoundRect(ctx, cx - half, cy - half, size, size, size * 0.27);
    ctx.fillStyle = mood.color;
    ctx.fill();
    ctx.strokeStyle = '#2A243B';
    ctx.lineWidth = Math.max(3, size * 0.075);
    ctx.stroke();
    const ink = '#2A243B';
    const eyeW = size * 0.115;
    const eyeH = size * 0.15;
    ctx.fillStyle = ink;
    ctx.fillRect(cx - size * 0.22, cy - size * 0.13, eyeW, eyeH);
    ctx.fillRect(cx + size * 0.105, cy - size * 0.13, eyeW, eyeH);
    ctx.fillStyle = 'rgba(255,117,99,.62)';
    ctx.fillRect(cx - size * 0.35, cy + size * 0.04, size * 0.12, size * 0.07);
    ctx.fillRect(cx + size * 0.23, cy + size * 0.04, size * 0.12, size * 0.07);
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(2.5, size * 0.062);
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (moodKey === 'romance' || moodKey === 'heal') {
      ctx.moveTo(cx - size * 0.15, cy + size * 0.13);
      ctx.quadraticCurveTo(cx, cy + size * 0.27, cx + size * 0.15, cy + size * 0.13);
    } else if (moodKey === 'surprise') {
      ctx.arc(cx, cy + size * 0.19, size * 0.085, 0, Math.PI * 2);
    } else if (moodKey === 'chill') {
      ctx.moveTo(cx - size * 0.13, cy + size * 0.18);
      ctx.quadraticCurveTo(cx - size * 0.05, cy + size * 0.22, cx, cy + size * 0.17);
      ctx.quadraticCurveTo(cx + size * 0.07, cy + size * 0.13, cx + size * 0.14, cy + size * 0.18);
    } else {
      ctx.moveTo(cx - size * 0.17, cy + size * 0.12);
      ctx.quadraticCurveTo(cx, cy + size * 0.32, cx + size * 0.17, cy + size * 0.12);
    }
    ctx.stroke();
  }

  const POSTER = {
    W: 1080,
    H: 1350,
    paper: '#F7EFDD',
    cream: '#FFF8E9',
    ink: '#2A243B',
    inkSoft: '#5D5569',
    muted: '#817785',
    coral: '#FF7563',
    coralDeep: '#E9503F',
    yellow: '#FFD15C',
    yellowSoft: '#FFE08B',
    mint: '#7AD7BC',
    sky: '#8AD2EA',
    lav: '#C7B5F2',
    pink: '#FFA6B8',
    night: '#232B4E',
    display: '"Nunito", "Microsoft YaHei", "PingFang SC", sans-serif',
    ui: '"Nunito", "Microsoft YaHei", "PingFang SC", sans-serif',
    pixel: '"VT323", "Consolas", monospace',
    hand: '"Shadows Into Light", "KaiTi", serif',
    mono: '"B612 Mono", "Consolas", monospace'
  };

  const POSTER_SLOTS = [
    { x: 64, y: 412, w: 528, h: 380, rot: -0.028, row: 1 },
    { x: 610, y: 412, w: 406, h: 380, rot: 0.032, row: 1 },
    { x: 64, y: 806, w: 300, h: 254, rot: 0.042, row: 2 },
    { x: 382, y: 806, w: 316, h: 254, rot: -0.028, row: 2 },
    { x: 716, y: 806, w: 300, h: 254, rot: 0.034, row: 2 }
  ];

  function posterFillerType(count, slotIndex, variant) {
    if (slotIndex < count) return null;
    if (count === 1) return ['year', 'thanks', 'keyword', 'quote'][slotIndex - 1];
    if (count === 2) return ['year', 'keyword', 'quote'][slotIndex - 2];
    if (count === 3) return ['keyword', 'quote'][slotIndex - 3];
    if (count === 4) return 'quote';
    return null;
  }

  function posterPhotoCard(ctx, slot, card, img, index, variant) {
    const C = POSTER;
    const rot = variant % 2 === 0 ? slot.rot : slot.rot * -0.65;
    const capH = slot.row === 1 ? 48 : 42;
    const imageH = slot.h - 24 - capH;
    const innerW = slot.w - 24;
    ctx.save();
    ctx.translate(slot.x + slot.w / 2, slot.y + slot.h / 2);
    ctx.rotate(rot);
    ctx.translate(-slot.w / 2, -slot.h / 2);

    ctx.fillStyle = 'rgba(34, 27, 50, .3)';
    posterRoundRect(ctx, 8, 10, slot.w, slot.h, 10);
    ctx.fill();

    posterRoundRect(ctx, 0, 0, slot.w, slot.h, 10);
    ctx.fillStyle = '#FFFBF0';
    ctx.fill();
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 4;
    ctx.stroke();

    posterCoverImage(ctx, img, 12, 12, innerW, imageH, 4, 0.5, 0.46);

    const tapeW = index === 0 ? 86 : 72;
    posterTape(ctx, slot.w * 0.5, -9, tapeW, 24, TAPES.includes(card.tape) ? card.tape : 'coral', index % 2 ? 0.045 : -0.055);

    const padX = 16;
    const baseline = 12 + imageH + (slot.row === 1 ? 28 : 25);
    const info = cardDateInfo(card.date);
    const dateFont = `400 ${slot.row === 1 ? 19 : 16}px ${C.pixel}`;
    const titleFont = `800 ${slot.row === 1 ? 20 : 16}px ${C.display}`;
    ctx.textBaseline = 'alphabetic';
    ctx.font = dateFont;
    const dateW = ctx.measureText(info.tag).width;
    ctx.font = titleFont;
    const title = posterFitText(ctx, card.title || '未命名的美好', slot.w - padX * 2 - dateW - 12);
    ctx.fillStyle = C.ink;
    ctx.textAlign = 'left';
    ctx.fillText(title, padX, baseline);
    ctx.font = dateFont;
    ctx.fillStyle = C.inkSoft;
    ctx.textAlign = 'right';
    ctx.fillText(info.tag, slot.w - padX, baseline - 1);
    ctx.restore();
  }

  function posterFillerCard(ctx, slot, type, stats, variant) {
    const C = POSTER;
    const keyword = stats.top || { label: '待续', icon: 'm-happy', color: C.yellow, soft: '#FFF0BE', count: 0 };
    const rot = (variant % 2 === 0 ? slot.rot : slot.rot * -0.65) * 1.15;
    ctx.save();
    ctx.translate(slot.x + slot.w / 2, slot.y + slot.h / 2);
    ctx.rotate(rot + (type === 'thanks' ? 0.015 : 0));
    ctx.translate(-slot.w / 2, -slot.h / 2);

    ctx.fillStyle = 'rgba(34, 27, 50, .3)';
    posterRoundRect(ctx, 8, 10, slot.w, slot.h, 10);
    ctx.fill();

    if (type === 'year') {
      posterRoundRect(ctx, 0, 0, slot.w, slot.h, 10);
      ctx.fillStyle = C.night;
      ctx.fill();
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.save();
      posterRoundRect(ctx, 0, 0, slot.w, slot.h, 10);
      ctx.clip();
      ctx.fillStyle = 'rgba(255,244,216,.45)';
      for (let yy = 22; yy < slot.h; yy += 30) for (let xx = 22; xx < slot.w; xx += 30) ctx.fillRect(xx + ((Math.floor(yy / 30) % 2) ? 15 : 0), yy, 2, 2);
      ctx.restore();
      posterTape(ctx, slot.w / 2, -9, 82, 24, 'yellow', -0.04);
      const small = slot.w > 360;
      ctx.textAlign = 'center';
      ctx.fillStyle = C.yellow;
      posterStar(ctx, slot.w / 2, small ? 78 : 56, small ? 22 : 15, C.yellow, 0.1);
      ctx.font = `400 ${small ? 100 : 68}px ${C.pixel}`;
      ctx.fillText('2026', slot.w / 2, small ? 212 : 156);
      ctx.fillStyle = C.cream;
      ctx.font = `800 ${small ? 23 : 17}px ${C.ui}`;
      ctx.letterSpacing = small ? '4px' : '2px';
      ctx.fillText('年度回忆特辑', slot.w / 2, small ? 254 : 190);
      ctx.letterSpacing = '0px';
      ctx.fillStyle = 'rgba(255,244,216,.55)';
      ctx.font = `400 ${small ? 21 : 15}px ${C.pixel}`;
      ctx.fillText('VOL. 01 · HALCYON', slot.w / 2, small ? 290 : 216);
      ctx.fillStyle = C.coral;
      ctx.font = `400 ${small ? 18 : 13}px ${C.hand}`;
      ctx.fillText('把普通日子，过成限量版。', slot.w / 2, small ? 334 : 246);
      posterStar(ctx, 40, slot.h - 38, 10, C.mint, 0.2);
      posterStar(ctx, slot.w - 38, slot.h - 42, 8, C.coral, 0);
    } else if (type === 'thanks') {
      posterRoundRect(ctx, 0, 0, slot.w, slot.h, 10);
      ctx.fillStyle = C.cream;
      ctx.fill();
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 4;
      ctx.stroke();
      posterRoundRect(ctx, 10, 10, slot.w - 20, slot.h - 20, 6);
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(42,36,59,.28)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
      posterTape(ctx, slot.w * 0.52, -8, 72, 23, 'mint', 0.04);
      ctx.fillStyle = C.coral;
      ctx.font = `400 26px ${C.hand}`;
      ctx.textAlign = 'left';
      ctx.fillText('谢谢这一年，', 28, 76);
      ctx.fillStyle = C.ink;
      ctx.font = `400 28px ${C.hand}`;
      ctx.fillText('认真生活的自己。', 28, 114);
      ctx.fillStyle = C.coralDeep;
      ctx.beginPath();
      const hx = 48, hy = 160;
      ctx.moveTo(hx, hy + 12);
      ctx.bezierCurveTo(hx - 22, hy - 6, hx - 10, hy - 22, hx + 2, hy - 8);
      ctx.bezierCurveTo(hx + 14, hy - 22, hx + 26, hy - 6, hx, hy + 12);
      ctx.fill();
      ctx.fillStyle = C.muted;
      ctx.font = `400 13px ${C.pixel}`;
      ctx.letterSpacing = '2px';
      ctx.fillText('TO BE CONTINUED · 2027', 78, 172);
      ctx.letterSpacing = '0px';
      posterStar(ctx, slot.w - 46, 62, 14, C.yellow, 0.2);
      posterStar(ctx, slot.w - 68, 88, 7, C.coral, 0);
      ctx.fillStyle = 'rgba(42,36,59,.2)';
      ctx.font = `400 15px ${C.pixel}`;
      ctx.textAlign = 'right';
      ctx.fillText('MADE OF LITTLE MOMENTS', slot.w - 28, slot.h - 24);
    } else if (type === 'keyword') {
      posterRoundRect(ctx, 0, 0, slot.w, slot.h, 10);
      ctx.fillStyle = keyword.soft || '#FFF0BE';
      ctx.fill();
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 4;
      ctx.stroke();
      posterTape(ctx, slot.w * 0.5, -9, 76, 23, 'coral', -0.035);
      posterMoodFace(ctx, stats.top ? stats.top.key : 'happy', 47, 58, 42);
      ctx.textAlign = 'left';
      ctx.fillStyle = C.inkSoft;
      ctx.font = `700 13px ${C.ui}`;
      ctx.letterSpacing = '2px';
      ctx.fillText('年度关键词', 78, 54);
      ctx.letterSpacing = '0px';
      ctx.fillStyle = C.ink;
      ctx.font = `900 ${slot.w > 330 ? 54 : 46}px ${C.display}`;
      ctx.fillText(keyword.label, 30, 134);
      ctx.fillStyle = C.inkSoft;
      ctx.font = `700 14px ${C.ui}`;
      const line = keyword.count > 1 ? `出现了 ${keyword.count} 次，是这一年的主色调。` : '这一年，属于你的小小注脚。';
      ctx.fillText(posterFitText(ctx, line, slot.w - 56), 30, 166);
      posterStar(ctx, slot.w - 42, 48, 16, C.yellow, 0.15);
      posterStar(ctx, 30, slot.h - 32, 9, C.coral, 0.1);
      ctx.fillStyle = 'rgba(42,36,59,.45)';
      ctx.font = `400 15px ${C.pixel}`;
      ctx.textAlign = 'right';
      ctx.fillText('YOUR 2026 KEYWORD', slot.w - 28, slot.h - 22);
    } else {
      // quote
      posterRoundRect(ctx, 0, 0, slot.w, slot.h, 10);
      ctx.fillStyle = C.yellow;
      ctx.fill();
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.save();
      posterRoundRect(ctx, 0, 0, slot.w, slot.h, 10);
      ctx.clip();
      ctx.strokeStyle = 'rgba(42,36,59,.12)';
      ctx.lineWidth = 1.5;
      for (let yy = 62; yy < slot.h; yy += 30) { ctx.beginPath(); ctx.moveTo(18, yy); ctx.lineTo(slot.w - 18, yy); ctx.stroke(); }
      ctx.restore();
      posterTape(ctx, slot.w * 0.5, -9, 74, 23, 'coral', 0.035);
      ctx.fillStyle = C.coralDeep;
      ctx.font = `700 60px Georgia, serif`;
      ctx.textAlign = 'left';
      ctx.fillText('“', 24, 66);
      ctx.fillStyle = C.ink;
      ctx.font = `400 26px ${C.hand}`;
      ctx.fillText('所谓回忆，', 32, 100);
      ctx.fillText('就是把普通的日子，', 32, 136);
      ctx.fillText('反复想念。', 32, 172);
      ctx.fillStyle = C.inkSoft;
      ctx.font = `700 11px ${C.ui}`;
      ctx.fillText('— HALCYON EDITORIAL', 32, slot.h - 28);
      posterStar(ctx, slot.w - 44, slot.h - 48, 17, C.coral, 0.35);
      posterStar(ctx, slot.w - 67, slot.h - 26, 8, C.ink, 0);
    }
    ctx.restore();
  }

  function posterBarcode(ctx, x, y, w, h, seed = 7) {
    let s = seed >>> 0;
    const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    let cx = x;
    const C = POSTER;
    while (cx < x + w) {
      const bw = 1 + Math.floor(rnd() * 4);
      if (cx + bw > x + w) break;
      ctx.fillStyle = C.ink;
      ctx.fillRect(cx, y, bw, h);
      cx += bw + 2 + Math.floor(rnd() * 4);
    }
  }

  const POSTER_PHOTO_SLOTS = POSTER_SLOTS;

  async function buildPosterDataUrl(picks, stats, variant) {
    const C = POSTER;
    const W = C.W;
    const H = C.H;
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = W * scale;
    canvas.height = H * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);

    const images = await Promise.all(picks.map((c) => loadPosterImage(imageFor(c))));

    // paper
    ctx.fillStyle = C.paper;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();
    const glow = ctx.createRadialGradient(990, 30, 10, 990, 30, 360);
    glow.addColorStop(0, 'rgba(255, 209, 92, .23)');
    glow.addColorStop(1, 'rgba(255, 209, 92, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, 500);
    const glow2 = ctx.createRadialGradient(30, 1290, 10, 30, 1290, 300);
    glow2.addColorStop(0, 'rgba(255, 117, 99, .14)');
    glow2.addColorStop(1, 'rgba(255, 117, 99, 0)');
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 900, 500, 450);
    for (let y = 46; y < H - 40; y += 28) {
      for (let x = 48; x < W - 40; x += 28) {
        ctx.fillStyle = 'rgba(42, 36, 59, .095)';
        ctx.fillRect(x + ((Math.floor(y / 28) % 2) ? 14 : 0), y, 2, 2);
      }
    }
    ctx.restore();

    // borders
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 8;
    posterRoundRect(ctx, 22, 22, W - 44, H - 44, 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(42, 36, 59, .24)';
    ctx.lineWidth = 2;
    posterRoundRect(ctx, 36, 36, W - 72, H - 72, 2);
    ctx.stroke();
    // corner pixel accents
    [[22, 22, C.coral], [W - 38, 22, C.yellow], [22, H - 38, C.mint], [W - 38, H - 38, C.pink]].forEach(([x, y, col]) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 16, 16);
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, 16, 16);
    });

    // header
    posterRoundRect(ctx, 64, 56, 46, 46, 11);
    ctx.fillStyle = C.coral;
    ctx.fill();
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 5;
    ctx.stroke();
    posterStar(ctx, 87, 79, 13, C.cream, 0.05);
    ctx.fillStyle = C.yellow;
    ctx.fillRect(69, 61, 6, 6);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = C.ink;
    ctx.font = `800 40px "Barlow Condensed", ${C.display}`;
    ctx.letterSpacing = '2px';
    ctx.fillText('HALCYON', 123, 89);
    ctx.letterSpacing = '0px';
    ctx.fillStyle = C.inkSoft;
    ctx.font = `400 22px ${C.pixel}`;
    ctx.letterSpacing = '2px';
    ctx.fillText('YEARBOOK 2026', 124, 112);
    ctx.letterSpacing = '0px';
    ctx.textAlign = 'right';
    ctx.fillStyle = C.ink;
    ctx.font = `400 27px ${C.pixel}`;
    ctx.letterSpacing = '1.5px';
    ctx.fillText('VOL. 01 / 2026', 1016, 85);
    ctx.letterSpacing = '0px';
    ctx.fillStyle = C.inkSoft;
    ctx.font = `700 16px ${C.ui}`;
    ctx.fillText('年度回忆特辑', 1016, 111);
    posterDashedLine(ctx, 64, 132, 1016);
    posterStar(ctx, 74, 153, 7.5, C.coralDeep, 0.15);
    ctx.textAlign = 'left';
    ctx.fillStyle = C.coralDeep;
    ctx.font = `700 16px ${C.ui}`;
    ctx.letterSpacing = '1.5px';
    ctx.fillText('一年一度 · 把生活装订成册', 91, 159);
    ctx.letterSpacing = '0px';

    // title
    ctx.fillStyle = C.ink;
    ctx.font = `900 92px ${C.display}`;
    ctx.letterSpacing = '-2px';
    ctx.fillText('把这一年，', 64, 241);
    ctx.font = `900 92px ${C.display}`;
    const title2 = '好好收藏';
    const w2 = ctx.measureText(title2).width;
    ctx.save();
    ctx.translate(64 + w2 / 2 - 3, 306);
    ctx.rotate(-0.022);
    ctx.fillStyle = C.yellow;
    ctx.fillRect(-w2 / 2 - 10, -32, w2 + 20, 65);
    ctx.restore();
    ctx.fillStyle = C.ink;
    ctx.font = `900 92px ${C.display}`;
    ctx.fillText(title2, 64, 332);
    ctx.fillText('。', 64 + w2, 332);
    ctx.letterSpacing = '0px';
    posterStar(ctx, 64 + w2 + 43, 284, 21, C.coral, -0.2);
    posterStar(ctx, 64 + w2 + 67, 318, 11, C.mint, 0.1);

    // round year badge
    ctx.save();
    ctx.translate(922, 214);
    ctx.rotate(-0.12);
    ctx.fillStyle = 'rgba(42, 36, 59, .32)';
    ctx.beginPath();
    ctx.arc(7, 9, 76, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.coral;
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 76, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = 'rgba(42, 36, 59, .45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 64, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = C.cream;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `400 54px ${C.pixel}`;
    ctx.fillText('2026', 0, -5);
    ctx.fillStyle = C.ink;
    ctx.font = `800 15px ${C.ui}`;
    ctx.letterSpacing = '3px';
    ctx.fillText('年度限定', 1, 28);
    ctx.letterSpacing = '0px';
    posterStar(ctx, -57, -47, 10, C.yellow, 0.2);
    posterStar(ctx, 56, 45, 8, C.mint, 0.1);
    ctx.restore();
    ctx.textBaseline = 'alphabetic';

    // hand note
    ctx.textAlign = 'left';
    ctx.fillStyle = C.inkSoft;
    ctx.font = `400 27px ${C.hand}`;
    ctx.fillText('“把普通日子，过成限量版。”', 68, 386);
    posterStar(ctx, 401, 376, 7, C.coral, 0.2);

    // collage
    const count = picks.length;
    const sortedPicks = picks;
    for (let i = 0; i < POSTER_SLOTS.length; i++) {
      const slot = POSTER_SLOTS[i];
      if (i < count) {
        posterPhotoCard(ctx, slot, sortedPicks[i], images[i], i, variant);
      } else {
        const type = posterFillerType(count, i, variant);
        if (type) posterFillerCard(ctx, slot, type, stats, variant);
      }
    }

    // little floating stars around collage
    posterStar(ctx, 33, 468, 10, C.yellow, 0.2);
    posterStar(ctx, 1042, 566, 12, C.coral, 0.1);
    posterStar(ctx, 1038, 786, 9, C.mint, 0.2);
    posterStar(ctx, 34, 1014, 9, C.coral, 0);

    // stats band
    const bx = 64;
    const by = 1078;
    const bw = 952;
    const bh = 106;
    ctx.fillStyle = 'rgba(34, 27, 50, .26)';
    posterRoundRect(ctx, bx + 6, by + 7, bw, bh, 12);
    ctx.fill();
    posterRoundRect(ctx, bx, by, bw, bh, 12);
    ctx.fillStyle = C.night;
    ctx.fill();
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.save();
    posterRoundRect(ctx, bx, by, bw, bh, 12);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,244,216,.3)';
    for (let yy = by + 16; yy < by + bh; yy += 24) for (let xx = bx + 18; xx < bx + bw; xx += 32) ctx.fillRect(xx + ((Math.floor(yy / 24) % 2) ? 12 : 0), yy, 2, 2);
    ctx.restore();
    const statItems = [
      { value: String(stats.total), label: '封存回忆', en: 'MEMORIES', color: C.yellow },
      { value: String(stats.favs), label: '心动瞬间', en: 'FAVORITES', color: C.pink },
      { value: String(stats.places), label: '走过地点', en: 'PLACES', color: C.mint },
      { value: `${stats.months}/12`, label: '点亮月份', en: 'MONTHS', color: C.lav }
    ];
    const colW = bw / 4;
    statItems.forEach((item, i) => {
      const cx = bx + colW * i + colW / 2;
      if (i > 0) {
        ctx.save();
        ctx.setLineDash([4, 5]);
        ctx.strokeStyle = 'rgba(255,244,216,.17)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx + colW * i, by + 22);
        ctx.lineTo(bx + colW * i, by + bh - 20);
        ctx.stroke();
        ctx.restore();
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = item.color;
      ctx.font = `400 45px ${C.pixel}`;
      ctx.fillText(item.value, cx, by + 50);
      ctx.fillStyle = 'rgba(255, 248, 233, .88)';
      ctx.font = `700 13px ${C.ui}`;
      ctx.fillText(item.label, cx, by + 75);
      ctx.fillStyle = 'rgba(255, 248, 233, .4)';
      ctx.font = `400 11px ${C.pixel}`;
      ctx.letterSpacing = '1.5px';
      ctx.fillText(item.en, cx, by + 93);
      ctx.letterSpacing = '0px';
    });
    posterStar(ctx, bx + bw - 22, by + 13, 8, C.yellow, 0.25);

    // footer
    posterDashedLine(ctx, 64, 1204, 1016);
    ctx.textAlign = 'left';
    ctx.fillStyle = C.ink;
    ctx.font = `700 18px ${C.ui}`;
    const prefix = '今年，你的年度关键词是';
    ctx.fillText(prefix, 64, 1236);
    const pw = ctx.measureText(prefix).width;
    ctx.fillStyle = C.coralDeep;
    ctx.font = `900 30px ${C.display}`;
    ctx.fillText(`「${stats.top ? stats.top.label : '待续'}」`, 64 + pw + 4, 1238);
    ctx.textAlign = 'right';
    ctx.fillStyle = C.ink;
    ctx.font = `400 27px ${C.hand}`;
    ctx.fillText('把普通日子，过成限量版。', 1016, 1238);

    ctx.textAlign = 'left';
    ctx.fillStyle = C.inkSoft;
    ctx.font = `400 19px ${C.pixel}`;
    ctx.letterSpacing = '1.3px';
    ctx.fillText('HALCYON © 2026 · MADE OF LITTLE MOMENTS', 64, 1288);
    ctx.letterSpacing = '0px';
    posterBarcode(ctx, 878, 1268, 138, 23, 2026 + variant * 7);
    ctx.textAlign = 'right';
    ctx.fillStyle = C.muted;
    ctx.font = `700 10px ${C.mono}`;
    ctx.fillText('NO. 2026-001', 1016, 1305);
    ctx.textAlign = 'left';

    return canvas.toDataURL('image/png');
  }

  function openPoster() {
    const cards = sortedCards();
    if (!cards.length) {
      showToast('先封存一段回忆，再来做年度海报吧', '✦');
      return;
    }
    if (!$('#posterDialog').open) {
      posterState.variant = 0;
      openModal($('#posterDialog'));
    }
    generatePoster();
  }

  async function generatePoster() {
    const dialog = $('#posterDialog');
    const loading = $('#posterLoading');
    const preview = $('#posterPreview');
    const download = $('#posterDownload');
    const refresh = $('#posterRefresh');
    const run = ++posterState.runId;
    posterState.busy = true;
    posterState.dataUrl = '';
    if (loading) { loading.hidden = false; loading.innerHTML = '<span class="spinner"></span><span>正在把这一年排版成海报…</span>'; }
    if (preview) preview.hidden = true;
    if (download) download.disabled = true;
    if (refresh) refresh.disabled = true;
    try {
      try { await document.fonts.ready; } catch (err) { /* ignore */ }
      const cards = sortedCards();
      if (!cards.length) throw new Error('no-cards');
      const stats = computeStats(cards);
      const picks = pickPosterCards(cards, posterState.variant);
      const dataUrl = await buildPosterDataUrl(picks, stats, posterState.variant);
      if (run !== posterState.runId || !dialog.open) return;
      posterState.dataUrl = dataUrl;
      posterState.busy = false;
      if (preview) {
        preview.src = dataUrl;
        preview.hidden = false;
        preview.alt = `${YEAR} 年度回忆海报：${picks.map((c) => c.title).join('、')}`;
      }
      if (loading) loading.hidden = true;
      if (download) download.disabled = false;
      if (refresh) refresh.disabled = false;
    } catch (err) {
      console.warn('[halcyon] poster failed', err);
      if (run !== posterState.runId) return;
      posterState.busy = false;
      if (loading) loading.innerHTML = '<span>海报生成出了点小状况，请点「换一个排版」或者关闭后再试一次。</span>';
      if (refresh) refresh.disabled = false;
      showToast('海报生成出了点小状况，请再试一次', '!');
    }
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => { try { URL.revokeObjectURL(url); } catch (err) { /* ignore */ } }, 5000);
  }

  function downloadDataUrl(dataUrl, filename) {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  /* ------------------------------------------------------------------------
     Memory keeper — backup & restore
     ------------------------------------------------------------------------ */
  function updateManageUI() {
    const summary = $('#manageSummary');
    const count = state.cards.length;
    if (summary) summary.textContent = count
      ? `当前共有 ${count} 段回忆，它们都保存在这个浏览器里。建议定期导出备份。`
      : '当前还没有回忆。添加第一张照片后，就可以在这里备份啦。';
    const exportBtn = $('#manageExport');
    const clearBtn = $('#manageClear');
    if (exportBtn) exportBtn.disabled = count === 0;
    if (clearBtn) clearBtn.disabled = count === 0;
  }

  function openManage() {
    updateManageUI();
    openModal($('#manageDialog'));
  }

  function buildBackupObject() {
    const cards = state.cards.map((c) => ({
      id: c.id, image: c.image, w: c.w, h: c.h, title: c.title, date: c.date,
      location: c.location, mood: c.mood, note: c.note, fav: !!c.fav, frame: c.frame,
      tape: c.tape, tilt: c.tilt, createdAt: c.createdAt
    }));
    return {
      app: 'pixel-days',
      version: 2,
      year: YEAR,
      exportedAt: new Date().toISOString(),
      cards
    };
  }

  function exportBackup() {
    try {
      const data = buildBackupObject();
      if (!data.cards.length) {
        showToast('回忆册还是空白的，暂时没有可备份的内容', '✦');
        return;
      }
      const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
      downloadBlob(blob, `HALCYON-${YEAR}-回忆备份.json`);
      showToast('备份文件已导出，记得收好这份小小心意', '✦');
    } catch (err) {
      console.warn(err);
      showToast('导出备份时出了点小状况，请再试一次', '!');
    }
  }

  async function handleBackupFile(file) {
    if (!file) return;
    if (file.size > 80 * 1024 * 1024) {
      showToast('备份文件有点大，无法读取', '!');
      return;
    }
    let parsed;
    try {
      const text = await file.text();
      parsed = JSON.parse(text);
    } catch (err) {
      showToast('这份备份文件好像不太对，读不出来', '!');
      $('#backupInput').value = '';
      return;
    }
    const rawCards = parsed && Array.isArray(parsed.cards) ? parsed.cards : (Array.isArray(parsed) ? parsed : null);
    if (!rawCards) {
      showToast('这不是 HALCYON 的回忆备份文件', '!');
      $('#backupInput').value = '';
      return;
    }
    if (rawCards.length > MAX_CARDS) {
      showToast('备份里的回忆太多了，超出了这本册子的容量', '!');
      $('#backupInput').value = '';
      return;
    }
    const cards = [];
    const ids = new Set();
    let invalid = 0;
    for (const raw of rawCards) {
      const card = normalizeCard(raw, { strict: true });
      if (!card) { invalid++; continue; }
      if (ids.has(card.id)) card.id = makeId('m');
      ids.add(card.id);
      cards.push(card);
    }
    $('#backupInput').value = '';
    if (invalid || cards.length !== rawCards.length) {
      showToast('备份里有无法识别的内容，为了安全已经取消导入', '!');
      return;
    }
    const ok = await askConfirm({
      title: '用这份备份替换当前回忆册？',
      message: cards.length
        ? `备份里有 ${cards.length} 段回忆。导入后，当前回忆册的内容会被替换。`
        : '备份里没有回忆。导入后会得到一本空白回忆册。',
      okLabel: '导入并替换',
      cancelLabel: '先不要',
      danger: true
    });
    if (!ok) return;
    const before = state.cards;
    state.cards = cards;
    filters = { month: 'all', favOnly: false };
    const saved = await persist();
    if (!saved) { state.cards = before; return; }
    normalizeFilters();
    renderAll();
    if ($('#manageDialog').open) closeModal($('#manageDialog'));
    Sound.chime();
    fireConfetti(26);
    showToast(`已导入 ${cards.length} 段回忆，欢迎回来`, '✦', 3600);
  }

  async function clearAllMemories() {
    if (!state.cards.length) {
      showToast('回忆册已经是空白的啦', '✦');
      return;
    }
    const ok = await askConfirm({
      title: '清空整本回忆册？',
      message: '所有照片与文字都会从这个浏览器里移除，无法撤销。如果还想留一份，记得先导出备份。',
      okLabel: '清空全部',
      cancelLabel: '再想想',
      danger: true
    });
    if (!ok) return;
    const before = state.cards;
    state.cards = [];
    filters = { month: 'all', favOnly: false };
    const saved = await persist();
    if (!saved) { state.cards = before; return; }
    if ($('#manageDialog').open) closeModal($('#manageDialog'));
    renderAll();
    showToast('回忆册已经清空，随时可以重新开始', '✦');
  }

  /* ------------------------------------------------------------------------
     Render everything & bind interface events
     ------------------------------------------------------------------------ */
  function renderAll() {
    normalizeFilters();
    renderFilters();
    renderGallery();
    renderStats();
    renderMeta();
    if ($('#manageDialog').open) updateManageUI();
  }

  function setupNavigationSpy() {
    const links = $$('.main-nav a');
    if (!links.length || !('IntersectionObserver' in window)) return;
    const map = new Map();
    links.forEach((a) => {
      const id = a.getAttribute('href');
      if (id && id.startsWith('#')) map.set(id.slice(1), a);
    });
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((a) => a.classList.remove('is-active'));
        const link = map.get(entry.target.id);
        if (link) link.classList.add('is-active');
      });
    }, { rootMargin: '-32% 0px -56% 0px', threshold: 0.01 });
    ['memories', 'stats', 'cinema'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
  }

  function bindEvents() {
    // global add buttons
    document.addEventListener('click', (event) => {
      const addBtn = event.target.closest && event.target.closest('[data-add]');
      if (addBtn) {
        event.preventDefault();
        openEditorForAdd();
        return;
      }
      if (!state.sound) return;
      if (event.target.closest && event.target.closest('button')) {
        const btn = event.target.closest('button');
        if (btn.id !== 'soundToggle' && !btn.closest('.card-fav')) Sound.click();
      }
    });

    // sound
    const soundToggle = $('#soundToggle');
    if (soundToggle) soundToggle.addEventListener('click', () => setSoundEnabled(!state.sound));
    document.addEventListener('pointerdown', () => { if (state.sound) Sound.ensure(); }, { once: true, capture: true });

    // hero & CTA
    $('#heroWatch')?.addEventListener('click', openCinema);
    $('#startCinema')?.addEventListener('click', openCinema);
    $('#tvPlay')?.addEventListener('click', openCinema);
    $('#openPoster')?.addEventListener('click', openPoster);
    $('#reportPosterBtn')?.addEventListener('click', openPoster);
    $('#footerPosterBtn')?.addEventListener('click', openPoster);
    $('#reportBackBtn')?.addEventListener('click', () => openEditorForAdd());
    $('#manageBtn')?.addEventListener('click', openManage);
    $('#toTopBtn')?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));

    // filters & gallery
    const monthFilters = $('#monthFilters');
    monthFilters?.addEventListener('click', (event) => {
      const btn = event.target.closest('.month-pill');
      if (!btn) return;
      const m = btn.dataset.month;
      setFilters({ month: m === 'all' ? 'all' : Number(m) });
    });
    $('#favFilter')?.addEventListener('click', () => setFilters({ favOnly: !filters.favOnly }));
    $('#clearFilters')?.addEventListener('click', clearAllFilters);
    const grid = $('#memoryGrid');
    grid?.addEventListener('click', (event) => {
      const fav = event.target.closest('.card-fav');
      if (fav) {
        event.preventDefault();
        event.stopPropagation();
        toggleFavorite(fav.dataset.favId);
        return;
      }
      const opener = event.target.closest('.card-paper');
      if (opener) openDetail(opener.dataset.openId);
    });
    grid?.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const opener = event.target.closest('.card-paper');
      if (opener && event.target === opener) {
        event.preventDefault();
        openDetail(opener.dataset.openId);
      }
    });
    const emptyPrimary = $('#emptyPrimary');
    const emptySecondary = $('#emptySecondary');
    emptyPrimary?.addEventListener('click', () => handleEmptyAction(emptyPrimary.dataset.action || 'add'));
    emptySecondary?.addEventListener('click', () => handleEmptyAction(emptySecondary.dataset.action || 'clear'));

    // editor
    const editorDialog = $('#editorDialog');
    editorDialog?.addEventListener('cancel', (event) => {
      event.preventDefault();
      requestCloseEditor();
    });
    editorDialog?.addEventListener('close', syncModalLock);
    $$('[data-close-editor]').forEach((btn) => btn.addEventListener('click', requestCloseEditor));
    $('#dropzone')?.addEventListener('click', () => {
      if (editor.mode === 'add') openPhotoPicker();
    });
    $('#photoInput')?.addEventListener('change', (event) => {
      const files = event.target.files;
      if (files && files.length) addFiles(files);
    });
    const editorShell = editorDialog?.querySelector('.editor-shell');
    if (editorShell) {
      const addDragClass = () => { if (editor.mode === 'add') $('#dropzone')?.classList.add('is-dragover'); };
      editorShell.addEventListener('dragenter', (event) => { if (editor.mode !== 'add') return; event.preventDefault(); addDragClass(); });
      editorShell.addEventListener('dragover', (event) => { if (editor.mode !== 'add') return; event.preventDefault(); addDragClass(); });
      editorShell.addEventListener('dragleave', (event) => {
        if (!editorShell.contains(event.relatedTarget)) $('#dropzone')?.classList.remove('is-dragover');
      });
      editorShell.addEventListener('drop', (event) => {
        if (editor.mode !== 'add') return;
        event.preventDefault();
        $('#dropzone')?.classList.remove('is-dragover');
        if (event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files.length) addFiles(event.dataTransfer.files);
      });
    }
    $('#editorThumbs')?.addEventListener('click', (event) => {
      const remove = event.target.closest('[data-thumb-remove]');
      if (remove) { event.preventDefault(); event.stopPropagation(); removeDraft(remove.dataset.thumbRemove); return; }
      const pick = event.target.closest('[data-thumb]');
      if (pick) { event.preventDefault(); setActiveDraft(Number(pick.dataset.thumb)); return; }
      if (event.target.closest('[data-thumb-add]')) { event.preventDefault(); openPhotoPicker(); }
    });
    $('#memoryForm')?.addEventListener('input', onEditorInput);
    $('#memoryForm')?.addEventListener('change', (event) => {
      if (event.target && event.target.id === 'syncAll') { onSyncAllChange(); return; }
      onEditorInput(event);
    });
    $('#memoryForm')?.addEventListener('submit', submitEditor);
    document.addEventListener('paste', (event) => {
      if (!editorDialog || !editorDialog.open || editor.mode !== 'add') return;
      const items = event.clipboardData && event.clipboardData.items ? Array.from(event.clipboardData.items) : [];
      const files = items.filter((item) => item.kind === 'file' && item.type.startsWith('image/')).map((item) => item.getAsFile()).filter(Boolean);
      if (files.length) { event.preventDefault(); addFiles(files); }
    });

    // detail
    const detailDialog = $('#detailDialog');
    $('#detailClose')?.addEventListener('click', () => closeModal(detailDialog));
    $('#detailPrev')?.addEventListener('click', () => detailGo(-1));
    $('#detailNext')?.addEventListener('click', () => detailGo(1));
    $('#detailFavBtn')?.addEventListener('click', () => { const card = detailList[detailIdx]; if (card) toggleFavorite(card.id); });
    $('#detailEditBtn')?.addEventListener('click', () => { const card = detailList[detailIdx]; if (card) openEditorForEdit(card.id); });
    $('#detailDeleteBtn')?.addEventListener('click', deleteCurrentMemory);
    detailDialog?.addEventListener('close', () => {
      syncModalLock();
      if (pendingGalleryRefresh) { pendingGalleryRefresh = false; renderGallery(); }
    });

    // cinema
    const cinemaDialog = $('#cinemaDialog');
    $('#cinemaClose')?.addEventListener('click', closeCinema);
    $('#cinemaPrev')?.addEventListener('click', () => cinemaGo(-1));
    $('#cinemaNext')?.addEventListener('click', () => cinemaGo(1));
    $('#cinemaPrevBtn')?.addEventListener('click', () => cinemaGo(-1));
    $('#cinemaNextBtn')?.addEventListener('click', () => cinemaGo(1));
    $('#cinemaPlay')?.addEventListener('click', () => setCinemaPlaying(!cinema.playing));
    $('#cinemaSoundBtn')?.addEventListener('click', () => setSoundEnabled(!state.sound));
    $('#cinemaBgmBtn')?.addEventListener('click', openBgmDialog);
    cinemaDialog?.addEventListener('close', () => { Bgm.stop(); syncModalLock(); onCinemaClosed(); });
    cinemaDialog?.addEventListener('click', (event) => { if (event.target === cinemaDialog) closeCinema(); });

    // poster
    const posterDialog = $('#posterDialog');
    $('#posterClose')?.addEventListener('click', () => closeModal(posterDialog));
    $('#posterDownload')?.addEventListener('click', () => {
      if (!posterState.dataUrl) return;
      downloadDataUrl(posterState.dataUrl, `HALCYON-${YEAR}-Yearbook.png`);
      Sound.chime();
      showToast('年度海报已保存，去下载文件夹看看吧', '✦');
    });
    $('#posterRefresh')?.addEventListener('click', () => {
      if (posterState.busy) return;
      posterState.variant = (posterState.variant + 1) % 4;
      generatePoster();
    });
    posterDialog?.addEventListener('close', () => {
      posterState.runId++;
      posterState.busy = false;
      syncModalLock();
    });

    // manage & backup
    const manageDialog = $('#manageDialog');
    $('#manageClose')?.addEventListener('click', () => closeModal(manageDialog));
    $('#manageExport')?.addEventListener('click', exportBackup);
    $('#manageClear')?.addEventListener('click', clearAllMemories);
    $('#manageImport')?.addEventListener('click', () => {
      const input = $('#backupInput');
      if (input) { input.value = ''; input.click(); }
    });
    $('#backupInput')?.addEventListener('change', (event) => {
      const file = event.target.files && event.target.files[0];
      if (file) handleBackupFile(file);
    });
    manageDialog?.addEventListener('close', syncModalLock);

    // local BGM playlist
    const bgmDialog = $('#bgmDialog');
    $('#bgmBtn')?.addEventListener('click', openBgmDialog);
    $('#bgmClose')?.addEventListener('click', () => closeModal(bgmDialog));
    $('#bgmAddBtn')?.addEventListener('click', () => {
      const input = $('#bgmInput');
      if (input) { input.value = ''; input.click(); }
    });
    $('#bgmInput')?.addEventListener('change', (event) => {
      const files = event.target.files;
      if (files && files.length) handleBgmFiles(files);
    });
    $$('.bgm-source-btn').forEach((btn) => {
      btn.addEventListener('click', () => setBgmSource(btn.dataset.bgmSource));
    });
    $('#bgmDefaultList')?.addEventListener('click', (event) => {
      const pick = event.target.closest('[data-bgm-default-pick]');
      if (pick) pickDefaultBgmTrack(pick.dataset.bgmDefaultPick);
    });
    $('#bgmList')?.addEventListener('click', (event) => {
      const del = event.target.closest('[data-bgm-del]');
      if (del) { removeBgmTrack(del.dataset.bgmDel); return; }
      const pick = event.target.closest('[data-bgm-pick]');
      if (pick) pickBgmTrack(pick.dataset.bgmPick);
    });
    $('#bgmPreviewBtn')?.addEventListener('click', () => Bgm.togglePreview());
    $('#bgmVolume')?.addEventListener('input', (event) => applyBgmVolume(event.target.value));
    $('#bgmVolume')?.addEventListener('change', () => { saveBgmState(); });
    bgmDialog?.addEventListener('close', () => {
      if (Bgm.context === 'preview') Bgm.pause();
      syncModalLock();
      renderBgmUI();
    });
    bgmDialog?.addEventListener('click', (event) => { if (event.target === bgmDialog) closeModal(bgmDialog); });

    // confirm
    const confirmDialog = $('#confirmDialog');
    $('#confirmOk')?.addEventListener('click', () => {
      if (!confirmResolve) return;
      const resolve = confirmResolve;
      confirmResolve = null;
      closeModal(confirmDialog);
      resolve(true);
    });
    $('#confirmCancel')?.addEventListener('click', () => closeModal(confirmDialog));
    confirmDialog?.addEventListener('close', () => {
      syncModalLock();
      if (confirmResolve) {
        const resolve = confirmResolve;
        confirmResolve = null;
        resolve(false);
      }
    });

    // dialog backdrops
    [editorDialog, detailDialog, cinemaDialog, posterDialog, manageDialog, bgmDialog].forEach((dialog) => {
      if (!dialog) return;
      dialog.addEventListener('click', (event) => {
        if (event.target !== dialog) return;
        if (dialog === editorDialog) requestCloseEditor();
        else closeModal(dialog);
      });
    });
    confirmDialog?.addEventListener('click', (event) => {
      if (event.target === confirmDialog) closeModal(confirmDialog);
    });

    // keyboard
    document.addEventListener('keydown', (event) => {
      const target = event.target;
      const inField = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
      if (editorDialog?.open && isTopDialog(editorDialog)) {
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
          event.preventDefault();
          submitEditor();
        }
        return;
      }
      if (detailDialog?.open && isTopDialog(detailDialog) && !inField) {
        if (event.key === 'ArrowLeft') { event.preventDefault(); detailGo(-1); }
        else if (event.key === 'ArrowRight') { event.preventDefault(); detailGo(1); }
      }
      if (cinemaDialog?.open && isTopDialog(cinemaDialog)) {
        if (event.key === 'ArrowLeft') { event.preventDefault(); cinemaGo(-1); }
        else if (event.key === 'ArrowRight') { event.preventDefault(); cinemaGo(1); }
        else if (event.key === ' ' || event.key === 'Spacebar') {
          const onControl = target && target.closest && target.closest('button, a, input, textarea, select');
          if (!onControl) { event.preventDefault(); setCinemaPlaying(!cinema.playing); }
        }
      }
    });

  }

  async function boot() {
    // static decoration
    buildStarField($('#heroStars'), { seed: 11, dots: 52, sparks: 10, maxTop: 66 });
    const reportStars = $('.report-stars');
    if (reportStars) reportStars.innerHTML = '<span class="report-star">✦</span><span class="report-star">✦</span><span class="report-star">✦</span><span class="report-star">✦</span>';
    // load saved state (the formal yearbook starts empty; old demo records are dropped)
    let saved = null;
    try { saved = await readSaved(); } catch (err) { saved = null; }
    if (saved && typeof saved === 'object' && Array.isArray(saved.cards)) {
      const rawCards = saved.cards;
      state.cards = normalizeCards(rawCards) || [];
      state.sound = saved.sound === true;
      // Upgrading from the early debug build: persist the cleaned state so
      // demo cards disappear for good while user-added photos stay untouched.
      if (rawCards.some((c) => c && c.demo === true)) {
        setTimeout(() => { writeSaved().catch(() => {}); }, 80);
      }
    } else {
      state.cards = [];
      state.sound = false;
    }
    await loadBgmState();
    Sound.enabled = !!state.sound;
    syncSoundUI();
    bindEvents();
    renderAll();
    loadInitialBgmTracks();
    setupNavigationSpy();
    if (state.cards.length) requestPersistentStorage();
    document.addEventListener('pointerdown', () => { if (state.cards.length) requestPersistentStorage(); }, { once: true, capture: true });
    window.addEventListener('beforeunload', () => { try { Sound.stopMusic(); } catch (err) { /* ignore */ } });
    window.__pixelDaysReady = true;
  }

  // Expose a small read-only-ish debug surface for local QA and curious tinkerers.
  window.__pixelDays = {
    getState: () => ({ cards: state.cards, sound: state.sound, filters: { ...filters } }),
    getStats: () => computeStats(),
    getBgm: () => ({
      source: bgm.source, activeId: bgm.activeId, defaultId: bgm.defaultId, volume: bgm.volume,
      context: Bgm.context, paused: Bgm.audio ? Bgm.audio.paused : null,
      currentTime: Bgm.audio ? Bgm.audio.currentTime : 0,
      duration: Bgm.audio && Number.isFinite(Bgm.audio.duration) ? Bgm.audio.duration : 0,
      loadedKind: Bgm.loadedKind,
      tracks: bgm.tracks.map((t) => ({ id: t.id, name: t.name, type: t.type, size: t.size })),
      defaultTracks: DEFAULT_BGM_TRACKS.map((t) => ({ id: t.id, name: t.name, duration: t.duration, src: DEFAULT_BGM_BASE + t.file }))
    }),
    openAdd: () => openEditorForAdd(),
    openManage: () => openManage(),
    openBgm: () => openBgmDialog(),
    openPoster: () => openPoster()
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();


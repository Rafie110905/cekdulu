(() => {
  'use strict';

  /* ===== State ===== */
  const state = {
    user: null, // { email, ai_configured, is_demo }
    authMode: 'login',
    tab: 'Dasbor',
    shownTab: '',
    products: [],
    orders: [],
    mutations: [],
    proposals: [],
    logs: [],
    loading: false,
    // Verifikasi
    verifFilter: 'Semua',
    verifSearch: '',
    selectedKey: null, // "p:<proposal_id>" | "o:<order_id>"
    draftEdits: {}, // { [proposalId]: { reply, mutation_id } }
    agentBusy: false,
    agentStep: 0,
    agentElapsed: 0,
    agentMode: 'gemini',
    agentReport: null,
    instruction: 'Proses semua pesanan yang belum diverifikasi hari ini',
    showTrace: true,
    // Pesanan
    orderFilter: 'Semua',
    orderSearch: '',
    showOrderForm: false,
    orderProofMode: 'file', // 'file' | 'manual'
    // Mutasi
    mutFilter: 'Semua',
    mutSearch: '',
    mutTab: 'quick', // 'quick' | 'csv'
    // Log
    logTool: 'Semua',
    logSearch: '',
    expandedLog: null,
  };

  /* ===== Meta & Maps ===== */
  const ICONS = {
    Dasbor: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    Verifikasi: 'M9 12l2 2 4-4m5.6-4.1A12 12 0 0 1 12 22a12 12 0 0 1-8.6-16.1L12 2l8.6 3.9z',
    Pesanan: 'M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0',
    Produk: 'M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.3 7L12 12l8.7-5M12 22V12',
    Mutasi: 'M4 7h15l-4-4M20 17H5l4 4',
    Log: 'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2M9 12h6M9 16h6',
    Plus: 'M12 5v14M5 12h14',
    Search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zm10 2l-4.35-4.35',
    Refresh: 'M23 4v6h-6M1 20v-6h6M3.5 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
    Sun: 'M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
    Moon: 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z',
    Upload: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',
    Copy: 'M9 9h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V11a2 2 0 0 1 2-2zM5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1',
    Download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
    Check: 'M20 6L9 17l-5-5',
    X: 'M18 6L6 18M6 6l12 12',
    Wallet: 'M21 12V7H5a2 2 0 0 1 0-4h14v4M3 5v14a2 2 0 0 0 2 2h16v-5M18 12a2 2 0 0 0 0 4h4v-4h-4z',
    Clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zm0-14v4l3 2',
    Spark: 'M12 3l1.9 5.8H20l-4.9 3.6 1.9 5.8L12 14.6 7 18.2l1.9-5.8L4 8.8h6.1z',
  };

  const NAV_META = [
    { key: 'Dasbor', label: 'Dasbor', sub: 'Ringkasan verifikasi pembayaran & kesiapan kirim toko.' },
    { key: 'Verifikasi', label: 'Verifikasi', sub: 'Jalankan agen, periksa bukti vs mutasi, lalu putuskan usulan.' },
    { key: 'Pesanan', label: 'Pesanan', sub: 'Buat pesanan baru dan unggah bukti transfer pelanggan.' },
    { key: 'Produk', label: 'Produk', sub: 'Kelola katalog produk, harga satuan, dan stok toko.' },
    { key: 'Mutasi', label: 'Mutasi', sub: 'Catat atau impor CSV mutasi bank sebagai acuan pencocokan.' },
    { key: 'Log', label: 'Log Agen', sub: 'Jejak audit lengkap setiap pemanggilan alat & keputusan penjual.' },
  ];

  const MATCH_META = {
    cocok: { label: 'Cocok', tone: 'ok' },
    nominal_kurang: { label: 'Nominal kurang', tone: 'warn' },
    nominal_lebih: { label: 'Nominal lebih', tone: 'warn' },
    bukti_ganda: { label: 'Bukti ganda', tone: 'bad' },
    dana_tidak_ditemukan: { label: 'Dana tidak ditemukan', tone: 'bad' },
    perlu_cek_manual: { label: 'Perlu cek manual', tone: 'warn' },
  };

  const ACTION_META = {
    tandai_lunas: { label: 'Tandai lunas & siap kirim', btn: 'Setujui & Tandai Lunas', cls: 'primary' },
    minta_kekurangan: { label: 'Tandai kurang bayar & minta kekurangan', btn: 'Setujui: Minta Kekurangan', cls: 'warn-btn' },
    tolak_bukti: { label: 'Tolak bukti transfer', btn: 'Setujui: Tolak Bukti', cls: 'danger-btn' },
    cek_manual: { label: 'Cek manual (pilih mutasi jika valid)', btn: 'Setujui dengan Mutasi Terpilih', cls: 'primary' },
  };

  const ORDER_STATUS = {
    belum_diproses: { label: 'Belum diproses', tone: 'neutral' },
    lunas: { label: 'Lunas', tone: 'ok' },
    kurang_bayar: { label: 'Kurang bayar', tone: 'warn' },
    bukti_ditolak: { label: 'Bukti ditolak', tone: 'bad' },
  };

  const TOOL_META = {
    ambil_pesanan: { label: 'Ambil Pesanan', tone: 'info' },
    baca_bukti: { label: 'Baca Bukti', tone: 'info' },
    cek_duplikat: { label: 'Cek Duplikat', tone: 'warn' },
    cari_mutasi: { label: 'Cari Mutasi', tone: 'info' },
    buat_draf_balasan: { label: 'Buat Draf Balasan', tone: 'neutral' },
    usulkan_aksi: { label: 'Usulkan Aksi', tone: 'ok' },
    keputusan_penjual: { label: 'Keputusan Penjual', tone: 'ok' },
  };

  const PIPELINE_STEPS = ['Rencana', 'Ambil Pesanan', 'Baca Bukti', 'Cocokkan Mutasi', 'Usulkan Aksi'];

  /* ===== Helpers ===== */
  const $ = (id) => document.getElementById(id);
  const ico = (name) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name] || ''}"/></svg>`;
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rp = (v) => 'Rp' + Number(v || 0).toLocaleString('id-ID');
  const hasRealImage = (name) => /^[a-f0-9]{32}\.(jpg|png|webp)$/.test(String(name || ''));

  function fmtDate(val) {
    if (!val) return '—';
    const d = new Date(String(val).replace(' ', 'T'));
    if (Number.isNaN(d.getTime())) return String(val);
    return d.toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function nowLocalInput() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function toIsoWib(localStr) {
    if (!localStr) return '';
    return localStr.length === 16 ? `${localStr}:00+07:00` : `${localStr}+07:00`;
  }

  function safeParseJson(str) {
    if (typeof str !== 'string') return str;
    try { return JSON.parse(str); } catch { return str; }
  }

  function badgeHtml(label, tone = 'neutral', dot = true) {
    return `<span class="badge ${tone}${dot ? '' : ' no-dot'}">${esc(label)}</span>`;
  }

  function fmtNote(text) {
    return esc(text)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br>');
  }

  let toastTimer = null;
  function toast(msg, tone = '') {
    const el = $('toast');
    el.textContent = msg;
    el.className = 'toast' + (tone ? ' ' + tone : '');
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 3400);
  }

  function copyText(text, okMsg = 'Teks berhasil disalin.') {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(() => toast(okMsg, 'ok'), () => fallbackCopy(text, okMsg));
    } else {
      fallbackCopy(text, okMsg);
    }
  }
  function fallbackCopy(text, okMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      toast(okMsg, 'ok');
    } catch {
      toast('Gagal menyalin otomatis. Salin secara manual.', 'warn');
    }
    ta.remove();
  }

  function downloadFile(name, content, mime = 'text/csv;charset=utf-8') {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  /* ===== Theme ===== */
  function getPreferredTheme() {
    const saved = localStorage.getItem('cekdulu_theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    localStorage.setItem('cekdulu_theme', t);
    const label = t === 'dark' ? 'Mode Terang' : 'Mode Gelap';
    const iconName = t === 'dark' ? 'Sun' : 'Moon';
    document.querySelectorAll('.theme-btn').forEach((btn) => {
      if (btn.classList.contains('icon-btn')) {
        btn.innerHTML = ico(iconName);
        btn.setAttribute('aria-label', label);
        btn.title = label;
      } else {
        btn.innerHTML = `${ico(iconName)}<span>${label}</span>`;
      }
    });
  }

  /* ===== API Client ===== */
  async function api(route, opts = {}) {
    const { method = opts.body !== undefined || opts.rawCsv !== undefined || opts.formData ? 'POST' : 'GET', body, rawCsv, formData, silentAuth = false } = opts;
    const headers = {};
    let payload;
    if (method === 'POST') headers['X-Requested-With'] = 'cekdulu';
    if (formData) {
      payload = formData;
    } else if (rawCsv !== undefined) {
      headers['Content-Type'] = 'text/csv; charset=utf-8';
      payload = rawCsv;
    } else if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      payload = JSON.stringify(body);
    }

    const res = await fetch(`api.php?r=${route}`, {
      method,
      headers,
      body: payload,
      credentials: 'same-origin',
    });
    let json = null;
    try { json = await res.json(); } catch { json = null; }

    if (res.status === 401 && !silentAuth) {
      state.user = null;
      showAuth();
      toast('Sesi berakhir, silakan masuk kembali.', 'warn');
      throw new Error(json?.error || 'Belum login');
    }
    if (!res.ok) {
      throw new Error(json?.error || `Permintaan gagal (${res.status})`);
    }
    return json;
  }

  async function refreshAll(quiet = false) {
    if (!state.user) return;
    if (!quiet) state.loading = true;
    try {
      const [products, orders, mutations, proposals, logs] = await Promise.all([
        api('products'),
        api('orders'),
        api('mutations'),
        api('proposals'),
        api('logs'),
      ]);
      state.products = products || [];
      state.orders = orders || [];
      state.mutations = mutations || [];
      state.proposals = proposals || [];
      state.logs = logs || [];
      syncChrome();
      renderView();
    } catch (err) {
      toast(err.message || 'Gagal memuat data dari server.', 'bad');
    } finally {
      state.loading = false;
    }
  }

  /* ===== Modal System ===== */
  function openModal(html, wide = false) {
    const root = $('modal-root');
    const box = $('modal-box');
    box.className = 'modal-box' + (wide ? ' wide' : '');
    box.innerHTML = html;
    root.hidden = false;
  }
  function closeModal() {
    $('modal-root').hidden = true;
    $('modal-box').innerHTML = '';
  }

  /* ===== Auth & Shell Visibility ===== */
  function showAuth() {
    $('boot').hidden = true;
    $('shell').hidden = true;
    $('auth-screen').hidden = false;
    $('auth-error').hidden = true;
  }

  function showShell() {
    $('boot').hidden = true;
    $('auth-screen').hidden = true;
    $('shell').hidden = false;
    syncChrome();
  }

  function setAuthMode(mode) {
    state.authMode = mode;
    const isLogin = mode === 'login';
    $('tab-login').classList.toggle('active', isLogin);
    $('tab-register').classList.toggle('active', !isLogin);
    $('tab-login').setAttribute('aria-selected', String(isLogin));
    $('tab-register').setAttribute('aria-selected', String(!isLogin));
    $('auth-title').textContent = isLogin ? 'Masuk ke Dasbor' : 'Daftar Toko Baru';
    $('auth-desc').textContent = isLogin
      ? 'Gunakan akun toko terdaftar atau akun demo dari hasil seeding.'
      : 'Buat ruang kerja toko terisolasi milikmu sendiri (kata sandi min. 8 karakter).';
    $('auth-submit').textContent = isLogin ? 'Masuk' : 'Daftar & Masuk';
    $('auth-pw').setAttribute('autocomplete', isLogin ? 'current-password' : 'new-password');
    if (!isLogin && $('auth-email').value === 'demo@cekdulu.test') $('auth-email').value = '';
    $('auth-error').hidden = true;
  }

  function syncChrome() {
    if (!state.user) return;
    $('user-email').textContent = state.user.email;
    $('user-avatar').textContent = (state.user.email[0] || 'C').toUpperCase();
    $('user-role').textContent = state.user.is_demo ? 'Akun Demo' : 'Pemilik Toko';
    $('btn-reset-demo').hidden = !state.user.is_demo;

    const pill = $('ai-status-pill');
    if (state.user.ai_configured) {
      pill.className = 'ai-pill on';
      $('ai-status-text').textContent = 'Gemini AI Aktif';
    } else {
      pill.className = 'ai-pill';
      $('ai-status-text').textContent = 'Mode Aturan Server';
    }

    const pendingProps = state.proposals.filter((p) => p.decision === 'menunggu').length;
    const unprocessedOrders = state.orders.filter((o) => o.status === 'belum_diproses').length;
    const badges = { Verifikasi: pendingProps, Pesanan: unprocessedOrders };

    const navHtml = NAV_META.map((item) => {
      const count = badges[item.key] || 0;
      const bClass = item.key === 'Verifikasi' ? 'nav-badge warn' : 'nav-badge';
      return `<button type="button" data-tab="${item.key}" ${state.tab === item.key ? 'aria-current="page"' : ''}>
        ${ico(item.key)}
        <span class="nav-label">${item.label}</span>
        ${count > 0 ? `<span class="${bClass}">${count}</span>` : ''}
      </button>`;
    }).join('');
    $('nav').innerHTML = navHtml;
    $('bottom-nav').innerHTML = NAV_META.map((item) => {
      const count = badges[item.key] || 0;
      const bClass = item.key === 'Verifikasi' ? 'nav-badge warn' : 'nav-badge';
      return `<button type="button" data-tab="${item.key}" ${state.tab === item.key ? 'aria-current="page"' : ''}>
        ${ico(item.key)}
        <span>${item.key === 'Log' ? 'Log' : item.label}</span>
        ${count > 0 ? `<span class="${bClass}">${count}</span>` : ''}
      </button>`;
    }).join('');

    const meta = NAV_META.find((m) => m.key === state.tab) || NAV_META[0];
    $('page-title').textContent = meta.label;
    $('page-subtitle').textContent = meta.sub;
    $('header-actions').innerHTML = `
      <button type="button" class="btn sm" data-action="refresh">${ico('Refresh')}<span>Segarkan</span></button>
      <button type="button" class="btn primary sm" data-action="quick-order">${ico('Plus')}<span>Pesanan Baru</span></button>
    `;
  }

  /* ===== Views ===== */
  function renderView() {
    const view = $('view');
    const animate = state.shownTab !== state.tab;
    state.shownTab = state.tab;
    view.classList.toggle('anim', animate);

    const map = {
      Dasbor: renderDashboard,
      Verifikasi: renderVerifikasi,
      Pesanan: renderPesanan,
      Produk: renderProduk,
      Mutasi: renderMutasi,
      Log: renderLog,
    };
    view.innerHTML = (map[state.tab] || renderDashboard)();
  }

  /* --- 1. Dashboard --- */
  function renderDashboard() {
    const orders = state.orders;
    const props = state.proposals;
    const products = state.products;

    const totalOrders = orders.length;
    const belumDiproses = orders.filter((o) => o.status === 'belum_diproses').length;
    const menunggu = props.filter((p) => p.decision === 'menunggu').length;
    const lunasOrders = orders.filter((o) => o.status === 'lunas');
    const nilaiBelumLunas = orders.filter((o) => o.status !== 'lunas').reduce((s, o) => s + Number(o.total || 0), 0);

    // Latest match_status per order
    const latestPropByOrder = new Map();
    props.forEach((p) => {
      if (!latestPropByOrder.has(p.order_id)) latestPropByOrder.set(p.order_id, p);
    });
    const matchKeys = ['cocok', 'nominal_kurang', 'nominal_lebih', 'bukti_ganda', 'dana_tidak_ditemukan', 'perlu_cek_manual'];
    const matchCounts = Object.fromEntries(matchKeys.map((k) => [k, 0]));
    latestPropByOrder.forEach((p) => {
      if (matchCounts[p.match_status] !== undefined) matchCounts[p.match_status]++;
    });
    const totalMatch = Object.values(matchCounts).reduce((a, b) => a + b, 0);

    // Order status donut
    const donutSegs = [
      { label: 'Lunas', val: lunasOrders.length, color: 'var(--ok)' },
      { label: 'Belum diproses', val: belumDiproses, color: 'var(--info)' },
      { label: 'Kurang bayar', val: orders.filter((o) => o.status === 'kurang_bayar').length, color: 'var(--warn)' },
      { label: 'Bukti ditolak', val: orders.filter((o) => o.status === 'bukti_ditolak').length, color: 'var(--bad)' },
    ];
    const donutTotal = donutSegs.reduce((a, s) => a + s.val, 0);
    const circ = 2 * Math.PI * 56;
    let offset = 0;
    const donutCircles = donutTotal > 0
      ? donutSegs.filter((s) => s.val > 0).map((s) => {
        const len = (s.val / donutTotal) * circ;
        const el = `<circle cx="78" cy="78" r="56" fill="none" stroke="${s.color}" stroke-width="18" stroke-dasharray="${len} ${circ - len}" stroke-dashoffset="${-offset}" transform="rotate(-90 78 78)"/>`;
        offset += len;
        return el;
      }).join('')
      : `<circle cx="78" cy="78" r="56" fill="none" stroke="var(--line)" stroke-width="18"/>`;

    const lowStockCount = products.filter((p) => Number(p.stock) <= 5).length;

    return `<div class="stack">
      <section class="guard-banner">
        <div>
          <h3>Human-in-the-Loop Aktif</h3>
          <p>Agen hanya mengusulkan dan status pembayaran ditentukan oleh kode deterministik server. Tidak ada pesanan atau stok yang berubah tanpa persetujuanmu.</p>
        </div>
        <div class="row">
          <button type="button" class="btn light" data-tab="Verifikasi">${ico('Verifikasi')}<span>Buka Verifikasi${menunggu ? ` (${menunggu})` : ''}</span></button>
          <button type="button" class="btn outline-light" data-action="quick-order">${ico('Plus')}<span>Tambah Pesanan</span></button>
        </div>
      </section>

      <div class="kpi-grid">
        <div class="kpi info">
          <div class="kpi-top"><span class="kpi-label">Total Pesanan</span><span class="kpi-ico">${ico('Pesanan')}</span></div>
          <div class="kpi-val">${totalOrders}</div>
          <div class="kpi-sub">${state.mutations.filter((m) => !Number(m.used)).length} mutasi belum terpakai</div>
        </div>
        <div class="kpi">
          <div class="kpi-top"><span class="kpi-label">Belum Diproses</span><span class="kpi-ico">${ico('Clock')}</span></div>
          <div class="kpi-val">${belumDiproses}</div>
          <div class="kpi-sub">Siap dicek agen</div>
        </div>
        <div class="kpi warn">
          <div class="kpi-top"><span class="kpi-label">Menunggu Keputusan</span><span class="kpi-ico">${ico('Verifikasi')}</span></div>
          <div class="kpi-val">${menunggu}</div>
          <div class="kpi-sub">Butuh persetujuanmu</div>
        </div>
        <div class="kpi ok">
          <div class="kpi-top"><span class="kpi-label">Lunas &amp; Siap Kirim</span><span class="kpi-ico">${ico('Check')}</span></div>
          <div class="kpi-val">${lunasOrders.length}</div>
          <div class="kpi-sub">${lunasOrders.filter((o) => Number(o.ready_to_ship)).length} masuk daftar kirim</div>
        </div>
        <div class="kpi bad">
          <div class="kpi-top"><span class="kpi-label">Nilai Belum Lunas</span><span class="kpi-ico">${ico('Wallet')}</span></div>
          <div class="kpi-val money">${rp(nilaiBelumLunas)}</div>
          <div class="kpi-sub">Total tagihan tertahan</div>
        </div>
      </div>

      <div class="dash-grid">
        <section class="card">
          <div class="card-head">
            <h3 class="card-title">Distribusi Hasil Verifikasi</h3>
            <span class="mut tiny">${totalMatch} pesanan dianalisis</span>
          </div>
          <div class="bar-list">
            ${matchKeys.map((k) => {
              const meta = MATCH_META[k];
              const count = matchCounts[k];
              const pct = totalMatch ? Math.round((count / totalMatch) * 100) : 0;
              return `<div class="bar-row">
                <div class="bar-meta"><span>${meta.label}</span><span class="num">${count} <span class="mut">(${pct}%)</span></span></div>
                <div class="bar-track"><div class="bar-fill ${meta.tone}" style="width:${pct}%"></div></div>
              </div>`;
            }).join('')}
          </div>
        </section>

        <section class="card">
          <div class="card-head">
            <h3 class="card-title">Status Alur Pesanan</h3>
            <span class="mut tiny">${totalOrders} total</span>
          </div>
          <div class="donut-wrap">
            <svg class="donut-svg" viewBox="0 0 156 156" role="img" aria-label="Diagram status pesanan">
              ${donutCircles}
              <text x="78" y="74" text-anchor="middle" fill="var(--fg)" font-size="24" font-weight="800">${totalOrders}</text>
              <text x="78" y="94" text-anchor="middle" fill="var(--mut)" font-size="11" font-weight="600">Pesanan</text>
            </svg>
            <div class="donut-legend">
              ${donutSegs.map((s) => `<div class="legend-item">
                <span class="legend-left"><span class="swatch" style="background:${s.color}"></span>${s.label}</span>
                <strong class="num">${s.val}</strong>
              </div>`).join('')}
            </div>
          </div>
        </section>
      </div>

      <div class="dash-grid">
        <section class="card">
          <div class="card-head">
            <h3 class="card-title">Daftar Siap Kirim</h3>
            ${lunasOrders.length ? `<div class="row">
              <button type="button" class="btn sm" data-action="copy-shipping">${ico('Copy')}<span>Salin</span></button>
              <button type="button" class="btn sm" data-action="export-shipping">${ico('Download')}<span>CSV</span></button>
            </div>` : ''}
          </div>
          ${lunasOrders.length ? `<div class="ship-list">
            ${lunasOrders.map((o) => `<div class="ship-item">
              <div>
                <strong>#${o.id} · ${esc(o.customer_name)}</strong>
                <div class="mut tiny">${o.qty}× ${esc(o.product_name)} · <span class="num">${rp(o.total)}</span></div>
              </div>
              ${badgeHtml('Siap kirim', 'ok')}
            </div>`).join('')}
          </div>` : `<div class="empty">${ico('Pesanan')}<strong>Belum ada pesanan siap kirim</strong><p class="tiny">Setujui usulan berstatus Cocok di tab Verifikasi untuk memasukkannya ke sini.</p></div>`}
        </section>

        <section class="card">
          <div class="card-head">
            <h3 class="card-title">Ringkasan Stok Produk</h3>
            ${lowStockCount > 0 ? badgeHtml(`${lowStockCount} menipis`, 'warn') : `<button type="button" class="btn sm" data-tab="Produk">Kelola</button>`}
          </div>
          ${products.length ? `<div class="stock-list">
            ${products.map((p) => {
              const s = Number(p.stock);
              const tone = s === 0 ? 'bad' : s <= 5 ? 'warn' : 'ok';
              return `<div class="stock-item">
                <div>
                  <strong>${esc(p.name)}</strong>
                  <span class="mut tiny num">${rp(p.price)}</span>
                </div>
                ${badgeHtml(`Stok ${s}`, tone)}
              </div>`;
            }).join('')}
          </div>` : `<div class="empty">${ico('Produk')}<strong>Belum ada produk</strong><button type="button" class="btn sm primary" data-tab="Produk">Tambah Produk</button></div>`}
        </section>
      </div>
    </div>`;
  }

  /* --- 2. Verifikasi --- */
  function buildVerifItems() {
    const items = [];
    const ordersWithPending = new Set();

    state.proposals.forEach((p) => {
      if (p.decision === 'menunggu') ordersWithPending.add(Number(p.order_id));
      items.push({
        key: `p:${p.id}`,
        kind: 'proposal',
        order_id: Number(p.order_id),
        customer_name: p.customer_name,
        total: Number(p.total),
        statusGroup: p.decision === 'menunggu' ? 'Menunggu' : p.decision === 'disetujui' ? 'Disetujui' : 'Ditolak',
        ref: p.proof_ref || p.mutation_ref || '',
        data: p,
      });
    });

    state.orders.forEach((o) => {
      const hasAnyProp = state.proposals.some((p) => Number(p.order_id) === Number(o.id));
      if (!hasAnyProp || (o.status !== 'lunas' && !ordersWithPending.has(Number(o.id)) && Number(o.jumlah_bukti) > 0 && isOrderNeedingRecheck(o))) {
        items.unshift({
          key: `o:${o.id}`,
          kind: 'order',
          order_id: Number(o.id),
          customer_name: o.customer_name,
          total: Number(o.total),
          statusGroup: 'Belum dianalisis',
          ref: o.proof_ref || '',
          data: o,
        });
      }
    });

    // Prioritaskan usulan menunggu & pesanan belum dianalisis di bagian atas antrean
    const rank = { 'Menunggu': 0, 'Belum dianalisis': 1, 'Disetujui': 2, 'Ditolak': 3 };
    items.sort((a, b) => (rank[a.statusGroup] ?? 9) - (rank[b.statusGroup] ?? 9));
    return items;
  }

  function isOrderNeedingRecheck(o) {
    if (o.status === 'lunas') return false;
    const latestProofId = Number(o.proof_id || 0);
    const maxPropProofId = Math.max(0, ...state.proposals.filter((p) => Number(p.order_id) === Number(o.id)).map((p) => Number(p.proof_id || 0)));
    return latestProofId > maxPropProofId;
  }

  function renderVerifikasi() {
    const allItems = buildVerifItems();
    const q = state.verifSearch.trim().toLowerCase();
    const visible = allItems.filter((it) => {
      if (state.verifFilter !== 'Semua' && it.statusGroup !== state.verifFilter) return false;
      if (q && !(`${it.order_id} ${it.customer_name} ${it.ref}`.toLowerCase().includes(q))) return false;
      return true;
    });

    let selected = visible.find((it) => it.key === state.selectedKey);
    if (!selected && visible.length) {
      selected = visible[0];
      state.selectedKey = selected.key;
    }

    const aiOn = state.user.ai_configured;
    const reportHtml = state.agentReport ? `
      <div class="agent-report">
        <div class="row between">
          <div class="row">
            <strong>${state.agentReport.mode === 'gemini' ? 'Laporan Agen AI (Gemini)' : 'Laporan Mode Aturan Server'}</strong>
            ${badgeHtml(state.agentReport.selesai ? 'Selesai' : 'Berhenti sebagian', state.agentReport.selesai ? 'ok' : 'warn')}
            <span class="mut tiny">${(state.agentReport.steps || []).length} langkah alat</span>
          </div>
          <button type="button" class="btn sm ghost" data-action="toggle-trace">${state.showTrace ? 'Sembunyikan Jejak' : 'Tampilkan Jejak'}</button>
        </div>
        ${(state.agentReport.notes || []).length ? `<div class="agent-notes">${state.agentReport.notes.map((n) => `<p>${fmtNote(n)}</p>`).join('')}</div>` : ''}
        ${!state.agentReport.selesai ? `<p class="tiny" style="color:var(--warn);font-weight:600">Batas waktu 90 detik/60 langkah tercapai. Jalankan lagi untuk memproses sisa pesanan.</p>` : ''}
        ${state.showTrace && (state.agentReport.steps || []).length ? `<div class="trace-list">
          ${state.agentReport.steps.map((s, idx) => {
            const tm = TOOL_META[s.tool] || { label: s.tool, tone: 'neutral' };
            return `<div class="trace-item">
              <div class="row between">
                <span class="row">${badgeHtml(`${idx + 1}. ${tm.label}`, tm.tone, false)}</span>
                <span class="mono mut tiny">${esc(JSON.stringify(s.input || {}))}</span>
              </div>
              <pre>${esc(JSON.stringify(s.output, null, 2))}</pre>
            </div>`;
          }).join('')}
        </div>` : ''}
      </div>` : '';

    return `<div class="stack">
      <section class="card agent-card">
        <div class="card-head">
          <div>
            <h3 class="card-title">${ico('Spark')}<span>Panel Agen Verifikasi</span></h3>
            <p class="mut tiny">${aiOn ? 'Gemini AI siap membaca gambar bukti & memanggil 6 alat verifikasi.' : 'Gemini key belum diisi di config.php. Kamu tetap bisa menjalankan Mode Aturan Server (deterministik) dengan data bukti manual.'}</p>
          </div>
          ${aiOn ? badgeHtml('Gemini AI Siap', 'ok') : badgeHtml('Gemini Belum Dikonfigurasi', 'warn')}
        </div>
        <div class="field" style="margin-bottom:10px">
          <label for="agent-cmd">Instruksi untuk agen</label>
          <input id="agent-cmd" value="${esc(state.instruction)}" placeholder="Mis. Proses semua pesanan yang belum diverifikasi hari ini" ${state.agentBusy ? 'disabled' : ''}>
          <div class="chip-row">
            <button type="button" class="chip" data-chip="Proses semua pesanan yang belum diverifikasi hari ini">Proses semua pesanan</button>
            <button type="button" class="chip" data-chip="Prioritaskan pesanan yang sudah mengunggah bukti transfer">Prioritaskan yg ada bukti</button>
            <button type="button" class="chip" data-chip="Periksa bukti ganda dan buat draf balasan sopan">Cek duplikat &amp; draf</button>
          </div>
        </div>
        <div class="row">
          <button type="button" class="btn primary" data-action="run-agent" data-mode="gemini" ${state.agentBusy || !aiOn ? 'disabled' : ''} title="${aiOn ? 'Jalankan agen AI Gemini' : 'Isi gemini_key dan gemini_model di config.php terlebih dahulu'}">
            ${ico('Spark')}<span>${state.agentBusy && state.agentMode === 'gemini' ? `Agen AI bekerja… (${state.agentElapsed}d)` : 'Jalankan Agen AI'}</span>
          </button>
          <button type="button" class="btn soft" data-action="run-agent" data-mode="rules" ${state.agentBusy ? 'disabled' : ''}>
            ${ico('Verifikasi')}<span>${state.agentBusy && state.agentMode === 'rules' ? `Memeriksa… (${state.agentElapsed}d)` : 'Jalankan Mode Aturan Server'}</span>
          </button>
        </div>
        ${state.agentBusy ? `<div class="pipeline">
          <div class="pipeline-head">
            <span>${state.agentMode === 'gemini' ? 'Agen Gemini sedang memanggil alat server…' : 'Menjalankan pipeline pencocokan deterministik…'}</span>
            <span class="mono">${state.agentElapsed}s</span>
          </div>
          <ol class="pipeline-steps">
            ${PIPELINE_STEPS.map((label, idx) => `<li class="${idx < state.agentStep ? 'done' : idx === state.agentStep ? 'now' : ''}"><span class="p-dot"></span>${label}</li>`).join('')}
          </ol>
        </div>` : ''}
        ${reportHtml}
      </section>

      <div class="toolbar">
        <div class="filter-pills">
          ${['Semua', 'Menunggu', 'Belum dianalisis', 'Disetujui', 'Ditolak'].map((f) => {
            const cnt = f === 'Semua' ? allItems.length : allItems.filter((x) => x.statusGroup === f).length;
            return `<button type="button" class="${state.verifFilter === f ? 'active' : ''}" data-vfilter="${f}">${f} (${cnt})</button>`;
          }).join('')}
        </div>
        <div class="search-box">
          ${ico('Search')}
          <input id="verif-search" type="search" value="${esc(state.verifSearch)}" placeholder="Cari nama, #ID, referensi…">
        </div>
      </div>

      ${visible.length ? `<div class="split">
        <div class="queue">
          ${visible.map((it) => {
            const tag = it.kind === 'proposal'
              ? (() => {
                const mm = MATCH_META[it.data.match_status] || { label: it.data.match_status, tone: 'neutral' };
                return badgeHtml(mm.label, mm.tone);
              })()
              : badgeHtml('Belum dianalisis', 'neutral');
            const subTag = it.kind === 'proposal'
              ? (it.data.decision === 'menunggu' ? `Usulan #${it.data.id} · Menunggu` : it.data.decision === 'disetujui' ? `Riwayat #${it.data.id} · Disetujui` : `Riwayat #${it.data.id} · Ditolak`)
              : (Number(it.data.jumlah_bukti) > 0 ? `${it.data.jumlah_bukti} bukti` : 'Tanpa bukti');
            return `<button type="button" class="queue-item" data-vsel="${it.key}" ${selected?.key === it.key ? 'aria-current="true"' : ''}>
              <div class="queue-top">
                <span class="queue-name">#${it.order_id} · ${esc(it.customer_name)}</span>
                ${tag}
              </div>
              <div class="queue-sub">
                <span class="num strong">${rp(it.total)}</span>
                <span>${subTag}</span>
              </div>
            </button>`;
          }).join('')}
        </div>
        <div>${selected ? renderVerifDetail(selected) : ''}</div>
      </div>` : `<section class="card"><div class="empty">${ico('Verifikasi')}<strong>Tidak ada item pada filter ini</strong><p class="tiny">Buat pesanan baru atau ubah filter pencarian.</p></div></section>`}
    </div>`;
  }

  function renderVerifDetail(item) {
    const isProp = item.kind === 'proposal';
    const d = item.data;
    const oid = item.order_id;
    const proofId = Number(d.proof_id || 0);
    const hasImg = proofId > 0 && hasRealImage(d.proof_file);
    const orderTotal = Number(d.total || 0);
    const paidAmount = d.mutation_amount !== null && d.mutation_amount !== undefined ? Number(d.mutation_amount) : null;
    const delta = paidAmount !== null ? paidAmount - orderTotal : null;
    const unusedMuts = state.mutations.filter((m) => !Number(m.used));

    let headerBadge = badgeHtml('Belum dianalisis', 'neutral');
    if (isProp) {
      const mm = MATCH_META[d.match_status] || { label: d.match_status, tone: 'neutral' };
      headerBadge = badgeHtml(mm.label, mm.tone);
    }

    let actionArea = '';
    if (!isProp) {
      actionArea = `<div class="reason-box">
        <strong>Belum ada usulan agen untuk pesanan ini</strong>
        <p class="mut tiny">Pastikan bukti transfer sudah diunggah (atau data bukti diisi manual), lalu jalankan agen di panel atas untuk menghasilkan rekomendasi verifikasi.</p>
      </div>`;
    } else if (d.decision !== 'menunggu') {
      const tone = d.decision === 'disetujui' ? 'ok' : 'bad';
      actionArea = `<div class="stamp">
        <div class="row between">
          <strong>Keputusan Penjual: ${d.decision === 'disetujui' ? 'Disetujui' : 'Ditolak'}</strong>
          ${badgeHtml(d.decision === 'disetujui' ? 'Final · Disetujui' : 'Final · Ditolak', tone)}
        </div>
        <p class="mut tiny">Aksi: ${(ACTION_META[d.action] || {}).label || d.action} · Diputuskan pada ${fmtDate(d.decided_at)}</p>
        <div class="field" style="margin-top:6px">
          <label>Balasan tersimpan</label>
          <textarea readonly rows="2">${esc(d.draft_reply)}</textarea>
        </div>
        <div class="row">
          <button type="button" class="btn sm" data-action="copy-text" data-text="${esc(d.draft_reply)}">${ico('Copy')}<span>Salin Balasan</span></button>
        </div>
      </div>`;
    } else {
      const edit = state.draftEdits[d.id] || {};
      const replyVal = edit.reply !== undefined ? edit.reply : (d.draft_reply || '');
      const chosenMut = edit.mutation_id !== undefined ? edit.mutation_id : '';
      const actMeta = ACTION_META[d.action] || { label: d.action, btn: 'Setujui', cls: 'primary' };
      const isManual = d.action === 'cek_manual';

      actionArea = `<div class="decision-box">
        <div class="row between">
          <strong>Keputusan Penjual (Human-in-the-Loop)</strong>
          ${badgeHtml(`Usulan: ${actMeta.label}`, (MATCH_META[d.match_status] || {}).tone || 'info', false)}
        </div>
        ${isManual ? `<div class="field" style="margin-bottom:4px">
          <label for="mut-pick-${d.id}">Pilih mutasi bank valid (wajib jika menyetujui lunas manual)</label>
          <select id="mut-pick-${d.id}" data-edit-mut="${d.id}">
            <option value="">— Pilih mutasi bank yang belum terpakai —</option>
            ${unusedMuts.map((m) => {
              const eq = Number(m.amount) === orderTotal ? ' [SESUAI]' : Number(m.amount) >= orderTotal ? ' [CUKUP]' : ' [KURANG]';
              return `<option value="${m.id}" ${String(chosenMut) === String(m.id) ? 'selected' : ''}>#${m.id} · ${esc(m.sender_name)} · ${rp(m.amount)} (${esc(m.reference_no || 'tanpa ref')})${eq}</option>`;
            }).join('')}
          </select>
          <p class="hint">Server tetap memvalidasi nominal mutasi ≥ tagihan, belum dipakai pesanan lain, dan stok mencukupi.</p>
        </div>` : ''}
        <div class="field" style="margin-bottom:4px">
          <div class="row between" style="margin-bottom:6px">
            <label for="reply-${d.id}" style="margin:0">Draf balasan untuk pelanggan</label>
            <span class="mut tiny num" id="reply-len-${d.id}">${replyVal.length}/1000</span>
          </div>
          <textarea id="reply-${d.id}" rows="3" maxlength="1000" data-edit-reply="${d.id}">${esc(replyVal)}</textarea>
        </div>
        <div class="row">
          <button type="button" class="btn ${actMeta.cls}" data-decide="true" data-pid="${d.id}">${ico('Check')}<span>${actMeta.btn}</span></button>
          <button type="button" class="btn" data-decide="false" data-pid="${d.id}">${ico('X')}<span>Tolak Usulan</span></button>
          <button type="button" class="btn soft" data-action="copy-reply" data-pid="${d.id}">${ico('Copy')}<span>Salin Balasan</span></button>
        </div>
      </div>`;
    }

    return `<article class="card detail-card">
      <div class="detail-head">
        <div>
          <div class="row" style="margin-bottom:4px">
            <span class="detail-title">#${oid} · ${esc(d.customer_name)}</span>
            ${headerBadge}
          </div>
          <p class="mut">${d.qty}× ${esc(d.product_name)} · Tagihan server <strong class="num" style="color:var(--fg)">${rp(orderTotal)}</strong></p>
        </div>
        <div class="row">
          ${badgeHtml((ORDER_STATUS[d.order_status || d.status] || {}).label || d.status, (ORDER_STATUS[d.order_status || d.status] || {}).tone || 'neutral')}
        </div>
      </div>

      <div class="duo">
        <div class="compare-box">
          <h4>
            <span>Bukti Transfer</span>
            ${proofId > 0 ? (Number(d.proof_is_read) ? (Number(d.proof_uncertain) ? badgeHtml('Ragu / perlu cek', 'warn', false) : badgeHtml('Terbaca', 'ok', false)) : badgeHtml('Belum dibaca AI', 'info', false)) : badgeHtml('Kosong', 'neutral', false)}
          </h4>
          ${hasImg ? `<img src="api.php?r=proof_file&id=${proofId}" alt="Bukti transfer pesanan #${oid}" class="proof-thumb" data-action="lightbox" data-src="api.php?r=proof_file&id=${proofId}" data-title="Bukti Transfer #${oid} — ${esc(d.customer_name)}">` : `<div class="proof-placeholder">${proofId > 0 ? 'Data bukti dimasukkan secara manual (tanpa berkas gambar).' : 'Belum ada bukti transfer yang diunggah.'}</div>`}
          ${proofId > 0 ? `<div class="kv">
            <div class="kv-row"><span>Nominal</span><strong class="num">${d.proof_amount ? rp(d.proof_amount) : '—'}</strong></div>
            <div class="kv-row"><span>Pengirim</span><strong>${esc(d.proof_sender || '—')}</strong></div>
            <div class="kv-row"><span>Referensi</span><strong class="mono">${esc(d.proof_ref || '—')}</strong></div>
            <div class="kv-row"><span>Waktu</span><strong>${fmtDate(d.proof_paid_at)}</strong></div>
          </div>` : ''}
          <div class="row" style="margin-top:auto">
            <button type="button" class="btn sm" data-action="open-upload-proof" data-oid="${oid}">${ico('Upload')}<span>${proofId > 0 ? 'Ganti Gambar' : 'Unggah Gambar'}</span></button>
            <button type="button" class="btn sm ghost" data-action="open-manual-proof" data-oid="${oid}" data-pid="${proofId || ''}" data-amt="${d.proof_amount || orderTotal}" data-sender="${esc(d.proof_sender || d.customer_name)}" data-ref="${esc(d.proof_ref || '')}">Isi Data Manual</button>
          </div>
        </div>

        <div class="compare-box">
          <h4>
            <span>Mutasi Bank</span>
            ${paidAmount !== null ? (delta === 0 ? badgeHtml('Nominal Pas', 'ok', false) : delta > 0 ? badgeHtml(`Lebih ${rp(delta)}`, 'warn', false) : badgeHtml(`Kurang ${rp(Math.abs(delta))}`, 'warn', false)) : badgeHtml('Belum cocok', 'neutral', false)}
          </h4>
          ${paidAmount !== null ? `<div class="kv" style="margin-top:6px">
            <div class="kv-row"><span>Nominal masuk</span><strong class="num" style="font-size:1.05rem;color:var(--pri)">${rp(paidAmount)}</strong></div>
            <div class="kv-row"><span>Selisih tagihan</span><strong class="num" style="color:${delta === 0 ? 'var(--ok)' : delta < 0 ? 'var(--bad)' : 'var(--warn)'}">${delta === 0 ? 'Rp0 (Sesuai)' : (delta > 0 ? '+' : '-') + rp(Math.abs(delta))}</strong></div>
            <div class="kv-row"><span>Pengirim</span><strong>${esc(d.mutation_sender || '—')}</strong></div>
            <div class="kv-row"><span>Referensi</span><strong class="mono">${esc(d.mutation_ref || '—')}</strong></div>
            <div class="kv-row"><span>Waktu masuk</span><strong>${fmtDate(d.mutation_paid_at)}</strong></div>
          </div>` : `<div class="proof-placeholder">Tidak ada mutasi bank yang cocok otomatis. Kamu dapat menambahkan mutasi di tab <strong>Mutasi</strong> atau memilihnya secara manual bila statusnya <em>Perlu cek manual</em>.</div>`}
        </div>
      </div>

      ${isProp ? `<div class="reason-box ${(MATCH_META[d.match_status] || {}).tone || ''}">
        <span class="tiny strong" style="text-transform:uppercase;letter-spacing:0.04em;opacity:0.8">Alasan Pencocokan Server (Deterministik)</span>
        <p>${esc(d.reason)}</p>
      </div>` : ''}

      ${actionArea}
    </article>`;
  }

  /* --- 3. Pesanan --- */
  function renderPesanan() {
    const q = state.orderSearch.trim().toLowerCase();
    const visible = state.orders.filter((o) => {
      if (state.orderFilter !== 'Semua' && o.status !== state.orderFilter) return false;
      if (q && !(`${o.id} ${o.customer_name} ${o.product_name} ${o.proof_ref || ''}`.toLowerCase().includes(q))) return false;
      return true;
    });

    const firstProd = state.products[0];
    const orderFormHtml = state.showOrderForm ? `<section class="card" style="border-left:4px solid var(--pri)">
      <div class="card-head">
        <h3 class="card-title">Buat Pesanan Baru</h3>
        <button type="button" class="btn sm ghost" data-action="toggle-order-form">${ico('X')}<span>Tutup</span></button>
      </div>
      ${state.products.length ? `<form id="order-form">
        <div class="form-grid">
          <div class="field">
            <label for="ord-cust">Nama pembeli</label>
            <input id="ord-cust" name="customer_name" required placeholder="Mis. Sari Wulandari">
          </div>
          <div class="field">
            <label for="ord-prod">Produk</label>
            <select id="ord-prod" name="product_id" required>
              ${state.products.map((p) => `<option value="${p.id}" data-price="${p.price}">${esc(p.name)} — ${rp(p.price)} (Stok ${p.stock})</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="ord-qty">Jumlah</label>
            <input id="ord-qty" name="qty" type="number" min="1" max="10000" value="1" required>
          </div>
          <div class="field">
            <label for="ord-code">Kode unik (0–999)</label>
            <div class="input-row">
              <input id="ord-code" name="unique_code" type="number" min="0" max="999" value="105" required>
              <button type="button" class="btn sm" data-action="rand-code" title="Acak 3 digit">Acak</button>
            </div>
          </div>
        </div>
        <div class="total-preview">
          <span class="mut">Estimasi total (dihitung ulang di server)</span>
          <strong id="ord-total-prev">${rp(firstProd ? Number(firstProd.price) + 105 : 0)}</strong>
        </div>

        <div class="divider"></div>
        <p class="strong" style="font-size:0.86rem;margin-bottom:8px">Bukti Transfer (Opsional, bisa diunggah nanti)</p>
        <div class="sub-tabs">
          <button type="button" class="${state.orderProofMode === 'file' ? 'active' : ''}" data-opmode="file">Unggah Gambar (AI Gemini)</button>
          <button type="button" class="${state.orderProofMode === 'manual' ? 'active' : ''}" data-opmode="manual">Input Data Manual</button>
        </div>

        ${state.orderProofMode === 'file' ? `<div class="field">
          <label for="ord-img">Berkas bukti (JPG, PNG, WEBP · maks. 2 MB)</label>
          <input id="ord-img" name="proof_file" type="file" accept="image/jpeg,image/png,image/webp">
        </div>` : `<div class="form-grid">
          <div class="field"><label for="ord-m-amt">Nominal transfer (Rp)</label><input id="ord-m-amt" name="m_amount" type="number" min="1" placeholder="Mis. 50105"></div>
          <div class="field"><label for="ord-m-time">Waktu transfer (WIB)</label><input id="ord-m-time" name="m_paid_at" type="datetime-local" value="${nowLocalInput()}"></div>
          <div class="field"><label for="ord-m-sender">Nama pengirim</label><input id="ord-m-sender" name="m_sender" placeholder="Mis. SARI WULANDARI"></div>
          <div class="field"><label for="ord-m-ref">Nomor referensi</label><input id="ord-m-ref" name="m_ref" placeholder="Mis. DMY105"></div>
        </div>`}

        <div class="row" style="margin-top:8px">
          <button type="submit" class="btn primary">${ico('Check')}<span>Simpan Pesanan</span></button>
          <button type="button" class="btn ghost" data-action="toggle-order-form">Batal</button>
        </div>
      </form>` : `<div class="alert warn">Tambahkan minimal 1 produk terlebih dahulu di tab <strong>Produk</strong> sebelum membuat pesanan.</div>`}
    </section>` : '';

    return `<div class="stack">
      ${orderFormHtml}
      <div class="toolbar">
        <div class="filter-pills">
          ${[['Semua', 'Semua'], ['belum_diproses', 'Belum diproses'], ['lunas', 'Lunas'], ['kurang_bayar', 'Kurang bayar'], ['bukti_ditolak', 'Bukti ditolak']].map(([k, lbl]) => {
            const cnt = k === 'Semua' ? state.orders.length : state.orders.filter((o) => o.status === k).length;
            return `<button type="button" class="${state.orderFilter === k ? 'active' : ''}" data-ofilter="${k}">${lbl} (${cnt})</button>`;
          }).join('')}
        </div>
        <div class="search-box">
          ${ico('Search')}
          <input id="order-search" type="search" value="${esc(state.orderSearch)}" placeholder="Cari pesanan…">
        </div>
      </div>

      <section class="card" style="padding:0;overflow:hidden">
        ${visible.length ? `<div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Pembeli</th>
                <th>Produk</th>
                <th>Total</th>
                <th>Bukti</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${visible.map((o) => {
                const st = ORDER_STATUS[o.status] || { label: o.status, tone: 'neutral' };
                const proofCount = Number(o.jumlah_bukti || 0);
                const proofLabel = proofCount === 0
                  ? badgeHtml('Belum ada', 'neutral', false)
                  : Number(o.proof_is_read)
                    ? badgeHtml(`${proofCount} · ${o.proof_ref || rp(o.proof_amount)}`, 'ok', false)
                    : badgeHtml(`${proofCount} · Belum dibaca`, 'info', false);
                return `<tr>
                  <td class="mono strong">#${o.id}</td>
                  <td><strong>${esc(o.customer_name)}</strong><div class="mut tiny">${fmtDate(o.created_at)}</div></td>
                  <td>${o.qty}× ${esc(o.product_name)}</td>
                  <td class="num strong">${rp(o.total)}</td>
                  <td>${proofLabel}</td>
                  <td>${badgeHtml(st.label, st.tone)}</td>
                  <td>
                    <div class="row">
                      <button type="button" class="btn sm" data-action="open-upload-proof" data-oid="${o.id}" title="Unggah gambar bukti">${ico('Upload')}</button>
                      <button type="button" class="btn sm" data-action="open-manual-proof" data-oid="${o.id}" data-pid="${o.proof_id || ''}" data-amt="${o.proof_amount || o.total}" data-sender="${esc(o.proof_sender || o.customer_name)}" data-ref="${esc(o.proof_ref || '')}">Manual</button>
                      <button type="button" class="btn sm soft" data-action="jump-verif" data-oid="${o.id}">Cek</button>
                    </div>
                  </td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>` : `<div class="empty">${ico('Pesanan')}<strong>Belum ada pesanan ditemukan</strong><button type="button" class="btn primary sm" data-action="toggle-order-form">Buat Pesanan Pertama</button></div>`}
      </section>
    </div>`;
  }

  /* --- 4. Produk --- */
  function renderProduk() {
    return `<div class="stack">
      <section class="card">
        <div class="card-head">
          <h3 class="card-title">Tambah Produk Baru</h3>
        </div>
        <form id="product-form">
          <div class="form-grid">
            <div class="field"><label for="prod-name">Nama produk</label><input id="prod-name" name="name" required placeholder="Mis. Keripik Tempe 200g"></div>
            <div class="field"><label for="prod-price">Harga satuan (Rp)</label><input id="prod-price" name="price" type="number" min="1" required placeholder="25000"></div>
            <div class="field"><label for="prod-stock">Stok awal</label><input id="prod-stock" name="stock" type="number" min="0" required value="20"></div>
          </div>
          <button type="submit" class="btn primary">${ico('Plus')}<span>Tambah Produk</span></button>
        </form>
      </section>

      ${state.products.length ? `<div class="prod-grid">
        ${state.products.map((p) => {
          const s = Number(p.stock);
          const tone = s === 0 ? 'bad' : s <= 5 ? 'warn' : 'ok';
          const pct = Math.min(100, Math.round((s / 50) * 100));
          return `<article class="prod-card">
            <div class="row between">
              <span class="mono mut tiny">#${p.id}</span>
              ${badgeHtml(s === 0 ? 'Habis' : s <= 5 ? 'Menipis' : 'Aman', tone)}
            </div>
            <div>
              <strong style="font-size:1rem">${esc(p.name)}</strong>
              <div class="prod-price">${rp(p.price)}</div>
            </div>
            <div>
              <div class="row between tiny mut" style="margin-bottom:4px"><span>Stok tersedia</span><strong class="num" style="color:var(--fg)">${s} pcs</strong></div>
              <div class="bar-track"><div class="bar-fill ${tone}" style="width:${pct}%"></div></div>
            </div>
            <button type="button" class="btn sm" data-action="edit-product" data-id="${p.id}">Edit / Restok</button>
          </article>`;
        }).join('')}
      </div>` : `<section class="card"><div class="empty">${ico('Produk')}<strong>Katalog produk masih kosong</strong><p class="tiny">Tambahkan produk pertama agar bisa membuat pesanan.</p></div></section>`}
    </div>`;
  }

  /* --- 5. Mutasi --- */
  function renderMutasi() {
    const q = state.mutSearch.trim().toLowerCase();
    const visible = state.mutations.filter((m) => {
      const used = Number(m.used) === 1;
      if (state.mutFilter === 'Tersedia' && used) return false;
      if (state.mutFilter === 'Terpakai' && !used) return false;
      if (q && !(`${m.sender_name} ${m.reference_no || ''} ${m.amount}`.toLowerCase().includes(q))) return false;
      return true;
    });
    const usedCnt = state.mutations.filter((m) => Number(m.used) === 1).length;
    const freeCnt = state.mutations.length - usedCnt;

    return `<div class="stack">
      <div class="kpi-grid">
        <div class="kpi info"><div class="kpi-top"><span class="kpi-label">Total Mutasi</span></div><div class="kpi-val">${state.mutations.length}</div></div>
        <div class="kpi ok"><div class="kpi-top"><span class="kpi-label">Tersedia</span></div><div class="kpi-val">${freeCnt}</div></div>
        <div class="kpi warn"><div class="kpi-top"><span class="kpi-label">Sudah Terpakai</span></div><div class="kpi-val">${usedCnt}</div></div>
      </div>

      <section class="card">
        <div class="card-head">
          <h3 class="card-title">Tambahkan Mutasi Bank</h3>
        </div>
        <div class="sub-tabs">
          <button type="button" class="${state.mutTab === 'quick' ? 'active' : ''}" data-mtab="quick">Tambah Cepat</button>
          <button type="button" class="${state.mutTab === 'csv' ? 'active' : ''}" data-mtab="csv">Impor CSV</button>
        </div>

        ${state.mutTab === 'quick' ? `<form id="mut-quick-form">
          <div class="form-grid">
            <div class="field"><label for="mq-ref">Nomor referensi</label><input id="mq-ref" name="reference_no" placeholder="Mis. DMY104"></div>
            <div class="field"><label for="mq-sender">Nama pengirim</label><input id="mq-sender" name="sender_name" required placeholder="Mis. RIAN PRATAMA"></div>
            <div class="field"><label for="mq-amt">Nominal masuk (Rp)</label><input id="mq-amt" name="amount" type="number" min="1" required placeholder="65104"></div>
            <div class="field"><label for="mq-time">Waktu masuk (WIB)</label><input id="mq-time" name="paid_at" type="datetime-local" value="${nowLocalInput()}" required></div>
          </div>
          <button type="submit" class="btn primary">${ico('Plus')}<span>Simpan Mutasi</span></button>
        </form>` : `<form id="mut-csv-form">
          <div class="field">
            <div class="row between" style="margin-bottom:6px">
              <label for="csv-text" style="margin:0">Data CSV (wajib header &amp; zona waktu, mis. <span class="mono">+07:00</span>)</label>
              <div class="row">
                <button type="button" class="btn sm" data-action="sample-csv">Isi Contoh</button>
                <label class="btn sm" style="margin:0;cursor:pointer">${ico('Upload')}<span>Pilih .csv</span><input id="csv-file" type="file" accept=".csv,text/csv" hidden></label>
              </div>
            </div>
            <textarea id="csv-text" class="csv-code" rows="5" placeholder="paid_at,amount,sender_name,reference_no&#10;2026-12-27T14:00:00+07:00,65104,RIAN PRATAMA,DMY104"></textarea>
          </div>
          <button type="submit" class="btn primary">${ico('Upload')}<span>Impor CSV Mutasi</span></button>
        </form>`}
      </section>

      <div class="toolbar">
        <div class="filter-pills">
          ${[['Semua', state.mutations.length], ['Tersedia', freeCnt], ['Terpakai', usedCnt]].map(([f, cnt]) => `<button type="button" class="${state.mutFilter === f ? 'active' : ''}" data-mfilter="${f}">${f} (${cnt})</button>`).join('')}
        </div>
        <div class="search-box">
          ${ico('Search')}
          <input id="mut-search" type="search" value="${esc(state.mutSearch)}" placeholder="Cari pengirim / referensi…">
        </div>
      </div>

      <section class="card" style="padding:0;overflow:hidden">
        ${visible.length ? `<div class="table-wrap">
          <table>
            <thead>
              <tr><th>Referensi</th><th>Pengirim</th><th>Nominal</th><th>Waktu Masuk</th><th>Status</th></tr>
            </thead>
            <tbody>
              ${visible.map((m) => {
                const used = Number(m.used) === 1;
                return `<tr>
                  <td class="mono strong">${esc(m.reference_no || '—')}</td>
                  <td>${esc(m.sender_name)}</td>
                  <td class="num strong">${rp(m.amount)}</td>
                  <td class="mut tiny">${fmtDate(m.paid_at)}</td>
                  <td>${used ? badgeHtml(`Terpakai #${m.used_order_id}`, 'warn') : badgeHtml('Tersedia', 'ok')}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>` : `<div class="empty">${ico('Mutasi')}<strong>Tidak ada mutasi ditemukan</strong></div>`}
      </section>
    </div>`;
  }

  /* --- 6. Log Agen --- */
  function renderLog() {
    const q = state.logSearch.trim().toLowerCase();
    const visible = state.logs.filter((l) => {
      if (state.logTool !== 'Semua' && l.tool !== state.logTool) return false;
      if (q && !(`${l.tool} ${l.input} ${l.output}`.toLowerCase().includes(q))) return false;
      return true;
    });

    const tools = ['Semua', ...Object.keys(TOOL_META)];

    return `<div class="stack">
      <div class="toolbar">
        <div class="filter-pills">
          ${tools.map((t) => `<button type="button" class="${state.logTool === t ? 'active' : ''}" data-lfilter="${t}">${t === 'Semua' ? 'Semua' : (TOOL_META[t]?.label || t)}</button>`).join('')}
        </div>
        <div class="search-box">
          ${ico('Search')}
          <input id="log-search" type="search" value="${esc(state.logSearch)}" placeholder="Cari isi log…">
        </div>
      </div>

      ${visible.length ? `<div class="log-list">
        ${visible.map((l) => {
          const tm = TOOL_META[l.tool] || { label: l.tool, tone: 'neutral' };
          const open = state.expandedLog === Number(l.id);
          const inp = safeParseJson(l.input);
          const out = safeParseJson(l.output);
          const summary = buildLogSummary(l.tool, inp, out);
          return `<div class="log-row">
            <button type="button" class="log-trigger" data-ltoggle="${l.id}">
              <div class="row" style="min-width:0">
                ${badgeHtml(tm.label, tm.tone, false)}
                <span style="font-weight:500;font-size:0.86rem;color:var(--fg-2)">${esc(summary)}</span>
              </div>
              <span class="mut tiny mono">${fmtDate(l.created_at)}</span>
            </button>
            ${open ? `<div class="log-body">
              <div><strong class="tiny mut">INPUT</strong><pre>${esc(JSON.stringify(inp, null, 2))}</pre></div>
              <div><strong class="tiny mut">OUTPUT</strong><pre>${esc(JSON.stringify(out, null, 2))}</pre></div>
            </div>` : ''}
          </div>`;
        }).join('')}
      </div>` : `<section class="card"><div class="empty">${ico('Log')}<strong>Belum ada aktivitas tercatat</strong><p class="tiny">Jalankan agen di tab Verifikasi untuk mulai melihat jejak audit alat.</p></div></section>`}
    </div>`;
  }

  function buildLogSummary(tool, inp, out) {
    if (tool === 'ambil_pesanan') return Array.isArray(out) ? `Menemukan ${out.length} pesanan yang perlu diperiksa` : 'Memuat antrean pesanan';
    if (tool === 'keputusan_penjual') return `Usulan #${inp?.usulan} ${inp?.setuju ? 'disetujui' : 'ditolak'} (Pesanan #${out?.pesanan})`;
    if (tool === 'usulkan_aksi') return `Pesanan #${inp?.order_id} → ${out?.status || out?.error || 'selesai'}`;
    if (tool === 'cari_mutasi') return `Pesanan #${inp?.order_id}: ${out?.status || '—'}`;
    if (tool === 'cek_duplikat') return `Pesanan #${inp?.order_id}: ${out?.duplikat ? 'Terindikasi duplikat!' : 'Tidak duplikat'}`;
    if (tool === 'baca_bukti') return `Pesanan #${inp?.order_id}: ${out?.ada_bukti ? (out?.error || (out?.belum_dibaca ? 'Belum diekstrak AI' : rp(out?.amount || 0))) : 'Tidak ada bukti'}`;
    return `Pesanan #${inp?.order_id ?? '—'}`;
  }

  /* ===== Actions ===== */
  let stepTimer = null;
  let elapsedTimer = null;

  async function handleRunAgent(mode) {
    if (state.agentBusy) return;
    const cmdInput = $('agent-cmd');
    const instruction = (cmdInput ? cmdInput.value : state.instruction).trim() || 'Proses semua pesanan hari ini';
    state.instruction = instruction;
    state.agentBusy = true;
    state.agentMode = mode;
    state.agentStep = 0;
    state.agentElapsed = 0;
    state.agentReport = null;
    renderView();

    stepTimer = setInterval(() => {
      if (state.agentStep < PIPELINE_STEPS.length - 1) {
        state.agentStep++;
        renderView();
      }
    }, mode === 'rules' ? 350 : 2200);

    elapsedTimer = setInterval(() => {
      state.agentElapsed++;
      const btn = document.querySelector(`[data-action="run-agent"][data-mode="${mode}"] span`);
      if (btn) btn.textContent = mode === 'gemini' ? `Agen AI bekerja… (${state.agentElapsed}d)` : `Memeriksa… (${state.agentElapsed}d)`;
      const t = document.querySelector('.pipeline-head .mono');
      if (t) t.textContent = `${state.agentElapsed}s`;
    }, 1000);

    try {
      const res = await api('agent', { body: { instruction, mode } });
      state.agentReport = res;
      state.showTrace = true;
      toast(res.selesai ? 'Pemeriksaan selesai. Silakan tinjau usulan.' : 'Sebagian pesanan selesai diproses.', res.selesai ? 'ok' : 'warn');
    } catch (err) {
      toast(err.message || 'Gagal menjalankan agen.', 'bad');
    } finally {
      clearInterval(stepTimer);
      clearInterval(elapsedTimer);
      state.agentBusy = false;
      state.agentStep = PIPELINE_STEPS.length;
      await refreshAll(true);
      // Otomatis arahkan pilihan ke usulan menunggu terbaru agar tidak tertahan di riwayat lama
      const newestPending = state.proposals.find((p) => p.decision === 'menunggu');
      if (newestPending && state.tab === 'Verifikasi') {
        const curProp = state.selectedKey?.startsWith('p:')
          ? state.proposals.find((p) => `p:${p.id}` === state.selectedKey)
          : null;
        if (!curProp || curProp.decision !== 'menunggu') {
          state.selectedKey = `p:${newestPending.id}`;
          renderView();
        }
      }
    }
  }

  async function handleDecide(pid, approve) {
    const prop = state.proposals.find((p) => Number(p.id) === pid);
    if (!prop) return;
    const edit = state.draftEdits[pid] || {};
    const payload = { approve };

    const reply = (edit.reply !== undefined ? edit.reply : prop.draft_reply || '').trim();
    if (reply) payload.reply = reply;

    if (approve && prop.action === 'cek_manual') {
      const mid = parseInt(edit.mutation_id || '', 10);
      if (Number.isNaN(mid) || mid <= 0) {
        toast('Pilih mutasi bank yang valid dulu, atau klik Tolak Usulan.', 'warn');
        return;
      }
      payload.mutation_id = mid;
    }

    try {
      await api(`decide&id=${pid}`, { body: payload });
      delete state.draftEdits[pid];
      toast(approve ? `Usulan pesanan #${prop.order_id} disetujui.` : `Usulan pesanan #${prop.order_id} ditolak.`, approve ? 'ok' : 'info');
      await refreshAll(true);
    } catch (err) {
      toast(err.message || 'Gagal menyimpan keputusan.', 'bad');
    }
  }

  function openUploadProofModal(oid) {
    openModal(`
      <div class="card-head">
        <h3 id="modal-title" class="card-title">Unggah Gambar Bukti (#${oid})</h3>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Tutup">${ico('X')}</button>
      </div>
      <form id="modal-upload-form" data-oid="${oid}">
        <div class="field">
          <label for="up-file">Pilih foto struk transfer (JPG, PNG, WEBP · maks. 2 MB)</label>
          <input id="up-file" name="file" type="file" accept="image/jpeg,image/png,image/webp" required>
          <p class="hint">Jika pesanan pernah diproses sebelumnya, bukti baru otomatis memasukkannya kembali ke antrean agen.</p>
        </div>
        <div class="row" style="justify-content:flex-end;margin-top:16px">
          <button type="button" class="btn ghost" data-action="close-modal">Batal</button>
          <button type="submit" class="btn primary">${ico('Upload')}<span>Unggah Bukti</span></button>
        </div>
      </form>
    `);
  }

  function openManualProofModal(oid, proofId, amt, sender, ref) {
    openModal(`
      <div class="card-head">
        <h3 id="modal-title" class="card-title">Data Bukti Transfer Manual (#${oid})</h3>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Tutup">${ico('X')}</button>
      </div>
      <p class="mut tiny" style="margin-bottom:14px">Cocok untuk menguji pencocokan mutasi tanpa API Gemini. Data tetap divalidasi ulang oleh kode server.</p>
      <form id="modal-manual-form" data-oid="${oid}" data-pid="${proofId || ''}">
        <div class="form-grid">
          <div class="field"><label for="mp-amt">Nominal transfer (Rp)</label><input id="mp-amt" name="amount" type="number" min="1" value="${esc(amt)}" required></div>
          <div class="field"><label for="mp-time">Waktu transfer (WIB)</label><input id="mp-time" name="paid_at" type="datetime-local" value="${nowLocalInput()}" required></div>
        </div>
        <div class="field"><label for="mp-sender">Nama pengirim di bukti</label><input id="mp-sender" name="sender_name" value="${esc(sender)}" placeholder="Mis. SARI WULANDARI"></div>
        <div class="field"><label for="mp-ref">Nomor referensi</label><input id="mp-ref" name="reference_no" value="${esc(ref)}" placeholder="Mis. DMY101"></div>
        <div class="row" style="justify-content:flex-end;margin-top:16px">
          <button type="button" class="btn ghost" data-action="close-modal">Batal</button>
          <button type="submit" class="btn primary">${ico('Check')}<span>Simpan Data Bukti</span></button>
        </div>
      </form>
    `);
  }

  function openEditProductModal(id) {
    const p = state.products.find((x) => Number(x.id) === id);
    if (!p) return;
    openModal(`
      <div class="card-head">
        <h3 id="modal-title" class="card-title">Edit / Restok Produk #${p.id}</h3>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Tutup">${ico('X')}</button>
      </div>
      <form id="modal-prod-form" data-id="${p.id}">
        <div class="field"><label for="ep-name">Nama produk</label><input id="ep-name" name="name" value="${esc(p.name)}" required></div>
        <div class="form-grid">
          <div class="field"><label for="ep-price">Harga satuan (Rp)</label><input id="ep-price" name="price" type="number" min="1" value="${p.price}" required></div>
          <div class="field"><label for="ep-stock">Stok</label><input id="ep-stock" name="stock" type="number" min="0" value="${p.stock}" required></div>
        </div>
        <div class="row" style="justify-content:flex-end;margin-top:16px">
          <button type="button" class="btn ghost" data-action="close-modal">Batal</button>
          <button type="submit" class="btn primary">${ico('Check')}<span>Simpan Perubahan</span></button>
        </div>
      </form>
    `);
  }

  function openResetConfirm() {
    openModal(`
      <div class="card-head">
        <h3 id="modal-title" class="card-title">Reset Data Demo?</h3>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Tutup">${ico('X')}</button>
      </div>
      <p class="mut">Semua pesanan, bukti transfer, usulan, produk, mutasi, dan log pada akun demo akan dikembalikan ke data contoh awal.</p>
      <div class="row" style="justify-content:flex-end;margin-top:18px">
        <button type="button" class="btn ghost" data-action="close-modal">Batal</button>
        <button type="button" class="btn danger-btn" data-action="confirm-reset-demo">Ya, Reset Data</button>
      </div>
    `);
  }

  function updateOrderTotalPreview() {
    const prodSel = $('ord-prod');
    const qtyEl = $('ord-qty');
    const codeEl = $('ord-code');
    const prevEl = $('ord-total-prev');
    if (!prodSel || !qtyEl || !codeEl || !prevEl) return;
    const price = Number(prodSel.selectedOptions[0]?.dataset.price || 0);
    const qty = Math.max(0, parseInt(qtyEl.value || '0', 10));
    const code = Math.max(0, parseInt(codeEl.value || '0', 10));
    prevEl.textContent = rp(price * qty + code);
  }

  /* ===== Global Event Delegation ===== */
  document.addEventListener('click', async (e) => {
    // Modal backdrop close
    if (e.target === $('modal-root')) return closeModal();

    const btn = e.target.closest('button, [data-action="lightbox"]');
    if (!btn) return;
    const d = btn.dataset;

    if (d.tab) {
      state.tab = d.tab;
      syncChrome();
      renderView();
      return;
    }
    if (d.vfilter) { state.verifFilter = d.vfilter; return renderView(); }
    if (d.vsel) { state.selectedKey = d.vsel; return renderView(); }
    if (d.ofilter) { state.orderFilter = d.ofilter; return renderView(); }
    if (d.opmode) { state.orderProofMode = d.opmode; return renderView(); }
    if (d.mfilter) { state.mutFilter = d.mfilter; return renderView(); }
    if (d.mtab) { state.mutTab = d.mtab; return renderView(); }
    if (d.lfilter) { state.logTool = d.lfilter; return renderView(); }
    if (d.ltoggle) {
      const id = Number(d.ltoggle);
      state.expandedLog = state.expandedLog === id ? null : id;
      return renderView();
    }
    if (d.chip) {
      state.instruction = d.chip;
      const inp = $('agent-cmd');
      if (inp) inp.value = d.chip;
      return;
    }
    if (d.decide !== undefined) {
      return handleDecide(Number(d.pid), d.decide === 'true');
    }

    switch (d.action) {
      case 'theme':
        applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
        break;
      case 'close-modal':
        closeModal();
        break;
      case 'refresh':
        await refreshAll();
        toast('Data diperbarui.', 'ok');
        break;
      case 'quick-order':
        state.tab = 'Pesanan';
        state.showOrderForm = true;
        syncChrome();
        renderView();
        break;
      case 'toggle-order-form':
        state.showOrderForm = !state.showOrderForm;
        renderView();
        break;
      case 'rand-code': {
        const c = Math.floor(Math.random() * 899) + 100;
        if ($('ord-code')) { $('ord-code').value = c; updateOrderTotalPreview(); }
        break;
      }
      case 'run-agent':
        await handleRunAgent(d.mode || 'gemini');
        break;
      case 'toggle-trace':
        state.showTrace = !state.showTrace;
        renderView();
        break;
      case 'open-upload-proof':
        openUploadProofModal(Number(d.oid));
        break;
      case 'open-manual-proof':
        openManualProofModal(Number(d.oid), d.pid, d.amt, d.sender, d.ref);
        break;
      case 'edit-product':
        openEditProductModal(Number(d.id));
        break;
      case 'jump-verif': {
        const oid = Number(d.oid);
        const prop = state.proposals.find((p) => Number(p.order_id) === oid);
        state.verifFilter = 'Semua';
        state.verifSearch = '';
        state.selectedKey = prop ? `p:${prop.id}` : `o:${oid}`;
        state.tab = 'Verifikasi';
        syncChrome();
        renderView();
        break;
      }
      case 'lightbox':
        openModal(`
          <div class="card-head">
            <h3 id="modal-title" class="card-title">${esc(d.title || 'Bukti Transfer')}</h3>
            <button type="button" class="icon-btn" data-action="close-modal" aria-label="Tutup">${ico('X')}</button>
          </div>
          <img src="${esc(d.src)}" alt="${esc(d.title || 'Bukti')}" class="lightbox-img">
        `, true);
        break;
      case 'copy-text':
        copyText(d.text || '');
        break;
      case 'copy-reply': {
        const pid = Number(d.pid);
        const el = $(`reply-${pid}`);
        if (el) copyText(el.value, 'Draf balasan disalin.');
        break;
      }
      case 'copy-shipping': {
        const lines = state.orders.filter((o) => o.status === 'lunas').map((o) => `#${o.id} | ${o.customer_name} | ${o.qty}x ${o.product_name} | ${rp(o.total)}`);
        copyText(lines.join('\n'), 'Daftar siap kirim disalin.');
        break;
      }
      case 'export-shipping': {
        const rows = [['id_pesanan', 'pembeli', 'produk', 'qty', 'total'].join(',')];
        state.orders.filter((o) => o.status === 'lunas').forEach((o) => {
          rows.push([o.id, `"${String(o.customer_name).replace(/"/g, '""')}"`, `"${String(o.product_name).replace(/"/g, '""')}"`, o.qty, o.total].join(','));
        });
        downloadFile('cekdulu-daftar-kirim.csv', rows.join('\r\n'));
        toast('File CSV daftar kirim diunduh.', 'ok');
        break;
      }
      case 'sample-csv': {
        const iso = toIsoWib(nowLocalInput());
        const csv = `paid_at,amount,sender_name,reference_no\n${iso},65104,RIAN PRATAMA,DMY104\n${iso},120103,DEWI LESTARI,DMY199`;
        if ($('csv-text')) $('csv-text').value = csv;
        toast('Contoh CSV dimasukkan.', 'ok');
        break;
      }
      case 'reset-demo':
        openResetConfirm();
        break;
      case 'confirm-reset-demo':
        try {
          await api('reset_demo', { body: {} });
          closeModal();
          state.agentReport = null;
          state.draftEdits = {};
          state.selectedKey = null;
          toast('Data demo berhasil direset.', 'ok');
          await refreshAll(true);
        } catch (err) {
          toast(err.message, 'bad');
        }
        break;
      case 'logout':
        try { await api('logout', { body: {} }); } catch { /* ignore */ }
        state.user = null;
        state.agentReport = null;
        state.draftEdits = {};
        showAuth();
        toast('Kamu telah keluar.', 'info');
        break;
    }
  });

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'agent-cmd') { state.instruction = t.value; return; }
    if (t.id === 'verif-search') { state.verifSearch = t.value; renderView(); refocus('verif-search'); return; }
    if (t.id === 'order-search') { state.orderSearch = t.value; renderView(); refocus('order-search'); return; }
    if (t.id === 'mut-search') { state.mutSearch = t.value; renderView(); refocus('mut-search'); return; }
    if (t.id === 'log-search') { state.logSearch = t.value; renderView(); refocus('log-search'); return; }
    if (t.id === 'ord-qty' || t.id === 'ord-code' || t.id === 'ord-prod') { updateOrderTotalPreview(); return; }
    if (t.dataset.editReply) {
      const pid = t.dataset.editReply;
      state.draftEdits[pid] = { ...(state.draftEdits[pid] || {}), reply: t.value };
      const cnt = $(`reply-len-${pid}`);
      if (cnt) cnt.textContent = `${t.value.length}/1000`;
    }
    if (t.dataset.editMut) {
      const pid = t.dataset.editMut;
      state.draftEdits[pid] = { ...(state.draftEdits[pid] || {}), mutation_id: t.value };
    }
  });

  function refocus(id) {
    const el = $(id);
    if (el) {
      el.focus();
      const len = el.value.length;
      try { el.setSelectionRange(len, len); } catch { /* ignore */ }
    }
  }

  document.addEventListener('change', (e) => {
    if (e.target.id === 'csv-file' && e.target.files[0]) {
      const r = new FileReader();
      r.onload = () => {
        if ($('csv-text')) $('csv-text').value = String(r.result || '');
        toast('Isi file CSV dimuat.', 'ok');
      };
      r.readAsText(e.target.files[0]);
    }
    if (e.target.id === 'ord-prod') updateOrderTotalPreview();
  });

  document.addEventListener('submit', async (e) => {
    const form = e.target;
    if (form.id === 'auth-form') return; // handled below
    e.preventDefault();

    try {
      if (form.id === 'order-form') {
        const fd = new FormData(form);
        const body = {
          customer_name: String(fd.get('customer_name') || '').trim(),
          product_id: parseInt(fd.get('product_id'), 10),
          qty: parseInt(fd.get('qty'), 10),
          unique_code: parseInt(fd.get('unique_code') || '0', 10),
        };
        const created = await api('orders', { body });
        const oid = created.id;

        if (state.orderProofMode === 'file') {
          const file = form.querySelector('#ord-img')?.files[0];
          if (file) {
            const up = new FormData();
            up.append('file', file);
            await api(`proof&order_id=${oid}`, { formData: up });
          }
        } else {
          const mAmt = parseInt(fd.get('m_amount') || '0', 10);
          if (mAmt > 0) {
            await api(`proof_manual&order_id=${oid}`, {
              body: {
                amount: mAmt,
                paid_at: toIsoWib(String(fd.get('m_paid_at') || nowLocalInput())),
                sender_name: String(fd.get('m_sender') || '').trim() || undefined,
                reference_no: String(fd.get('m_ref') || '').trim() || undefined,
              },
            });
          }
        }
        state.showOrderForm = false;
        toast(`Pesanan #${oid} dibuat (total ${rp(created.total)}).`, 'ok');
        await refreshAll(true);
      } else if (form.id === 'product-form') {
        const fd = new FormData(form);
        await api('products', {
          body: {
            name: String(fd.get('name') || '').trim(),
            price: parseInt(fd.get('price'), 10),
            stock: parseInt(fd.get('stock'), 10),
          },
        });
        toast('Produk berhasil ditambahkan.', 'ok');
        await refreshAll(true);
      } else if (form.id === 'modal-prod-form') {
        const fd = new FormData(form);
        await api(`product_update&id=${form.dataset.id}`, {
          body: {
            name: String(fd.get('name') || '').trim(),
            price: parseInt(fd.get('price'), 10),
            stock: parseInt(fd.get('stock'), 10),
          },
        });
        closeModal();
        toast('Produk berhasil diperbarui.', 'ok');
        await refreshAll(true);
      } else if (form.id === 'modal-upload-form') {
        const file = form.querySelector('input[type="file"]').files[0];
        if (!file) return;
        const up = new FormData();
        up.append('file', file);
        await api(`proof&order_id=${form.dataset.oid}`, { formData: up });
        closeModal();
        toast('Gambar bukti transfer diunggah.', 'ok');
        await refreshAll(true);
      } else if (form.id === 'modal-manual-form') {
        const fd = new FormData(form);
        const body = {
          amount: parseInt(fd.get('amount'), 10),
          paid_at: toIsoWib(String(fd.get('paid_at') || nowLocalInput())),
          sender_name: String(fd.get('sender_name') || '').trim() || undefined,
          reference_no: String(fd.get('reference_no') || '').trim() || undefined,
        };
        const pid = parseInt(form.dataset.pid || '0', 10);
        if (pid > 0) body.proof_id = pid;
        await api(`proof_manual&order_id=${form.dataset.oid}`, { body });
        closeModal();
        toast('Data bukti transfer disimpan.', 'ok');
        await refreshAll(true);
      } else if (form.id === 'mut-quick-form') {
        const fd = new FormData(form);
        const paidAt = toIsoWib(String(fd.get('paid_at') || nowLocalInput()));
        const amt = String(fd.get('amount') || '').replace(/\D/g, '');
        const sender = String(fd.get('sender_name') || '').trim().replace(/,/g, ' ');
        const ref = String(fd.get('reference_no') || '').trim().replace(/,/g, '');
        const csv = `paid_at,amount,sender_name,reference_no\n${paidAt},${amt},${sender},${ref}`;
        const res = await api('mutations', { rawCsv: csv });
        toast(`${res.ditambahkan} mutasi ditambahkan.`, 'ok');
        await refreshAll(true);
      } else if (form.id === 'mut-csv-form') {
        const csv = String($('csv-text')?.value || '').trim();
        if (!csv) return toast('Masukkan teks CSV terlebih dahulu.', 'warn');
        const res = await api('mutations', { rawCsv: csv });
        toast(`${res.ditambahkan} mutasi berhasil diimpor.`, 'ok');
        await refreshAll(true);
      }
    } catch (err) {
      toast(err.message || 'Terjadi kesalahan saat menyimpan.', 'bad');
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('modal-root').hidden) closeModal();
  });

  /* ===== Auth Form Bindings ===== */
  $('tab-login').addEventListener('click', () => setAuthMode('login'));
  $('tab-register').addEventListener('click', () => setAuthMode('register'));
  $('toggle-pw').addEventListener('click', () => {
    const pw = $('auth-pw');
    pw.type = pw.type === 'password' ? 'text' : 'password';
  });
  $('auth-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = $('auth-error');
    errEl.hidden = true;
    const btn = $('auth-submit');
    btn.disabled = true;
    const prevTxt = btn.textContent;
    btn.textContent = state.authMode === 'login' ? 'Memverifikasi…' : 'Membuat akun…';
    try {
      const user = await api(state.authMode, {
        body: { email: $('auth-email').value.trim(), password: $('auth-pw').value },
        silentAuth: true,
      });
      state.user = user;
      state.tab = 'Dasbor';
      state.shownTab = '';
      showShell();
      await refreshAll();
      toast(`Selamat datang, ${user.email}`, 'ok');
    } catch (err) {
      errEl.textContent = err.message || 'Gagal masuk. Periksa koneksi & config.php.';
      errEl.hidden = false;
    } finally {
      btn.disabled = false;
      btn.textContent = prevTxt;
    }
  });

  /* ===== Boot ===== */
  (async function init() {
    applyTheme(getPreferredTheme());
    try {
      const me = await api('me', { silentAuth: true });
      state.user = me;
      showShell();
      await refreshAll();
    } catch {
      showAuth();
    }
  })();
})();

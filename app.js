// =========================================================================
// 1. KONSTANTA, KATEGORI & STATE
// =========================================================================
function getTodayWib() {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(new Date());
    const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    return `${map.year}-${map.month}-${map.day}`;
  } catch (e) {
    return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
  }
}
const TODAY = getTodayWib();
const STORAGE_KEYS = {
  DB: 'keuangan_toko_v4',
  OLD_DB: 'keuangan_toko_v3',
  LIVE_CACHE: 'keuangan_toko_live_cache_v4',
  CFG: 'keuangan_toko_cfg_v4',
};
let liveBusy = false;

const MONTHS_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

const CAT_META = {
  PENJUALAN: {
    label: 'Penjualan', arah: 'MASUK', bg: '#059669',
    icon: '<path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  },
  CICILAN_KASBON: {
    label: 'Terima Cicilan', arah: 'MASUK', bg: '#047857',
    icon: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M12 9v6M9.5 12.5L12 15l2.5-2.5"/>',
  },
  MODAL_MASUK: {
    label: 'Modal Masuk', arah: 'MASUK', bg: '#0f766e',
    icon: '<path d="M21 12V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h7"/><path d="M18 15v6M15 18h6"/>',
  },
  REFUND_BELI: {
    label: 'Refund Supplier', arah: 'MASUK', bg: '#10b981',
    icon: '<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
  },
  BAYAR_KULAKAN: {
    label: 'Bayar Kulakan', arah: 'KELUAR', bg: '#dc2626',
    icon: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/>',
  },
  BIAYA_OPR: {
    label: 'Biaya Operasional', arah: 'KELUAR', bg: '#e11d48',
    icon: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1z"/><path d="M8 7h8M8 11h8M8 15h5"/>',
  },
  PRIVE_KAS: {
    label: 'Prive / Pribadi', arah: 'KELUAR', bg: '#be123c',
    icon: '<circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>',
  },
  REFUND_JUAL: {
    label: 'Refund Pembeli', arah: 'KELUAR', bg: '#f43f5e',
    icon: '<polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/>',
  },
  PINDAH_AKUN: {
    label: 'Pindah Akun', arah: 'TRANSFER', bg: '#2563eb',
    icon: '<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
  },
  HAPUS_BUKU: {
    label: 'Hapus Buku Kasbon', arah: 'NONKAS', bg: '#64748b',
    icon: '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8"/><path d="M10 12l4 4M14 12l-4 4"/>',
  },
};

const CATS_MASUK = ['PENJUALAN', 'CICILAN_KASBON', 'MODAL_MASUK', 'REFUND_BELI'];
const CATS_KELUAR = ['BAYAR_KULAKAN', 'BIAYA_OPR', 'PRIVE_KAS', 'REFUND_JUAL'];

const state = {
  activeTab: 'beranda',
  hutangFilter: 'belum', // 'belum' | 'lunas' | 'riwayat'
  hutangSearch: '',
  kasbonFilter: 'aktif', // 'aktif' | 'riwayat' | 'selesai'
  kasbonSearch: '',
  laporanSub: 'harian', // 'harian' | 'bulanan' | 'tahunan'
  laporanTgl: TODAY,
  laporanBulan: TODAY.slice(0, 7),
  laporanTahun: TODAY.slice(0, 4),
  mutasi: {
    open: false,
    akunId: null,
    bulan: TODAY.slice(0, 7),
    searchOpen: false,
    search: '',
    filterArah: 'ALL',
    filterKat: 'ALL',
  },
  picker: { target: null, year: 2026, month: 12 },
  modals: [], // stack: [{ id, title, html, flush, onRefresh }]
  drill: { akunFilter: 'ALL' },
  db: null,
};

// =========================================================================
// 2. UTILITAS FORMAT & TANGGAL LOKAL
// =========================================================================
const nfId = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
function toNum(v) { const n = Number(v); return Number.isFinite(n) ? n : 0; }
function fmtRp(n) {
  const num = Math.round(toNum(n));
  return (num < 0 ? 'Rp -' : 'Rp ') + nfId.format(Math.abs(num));
}
function fmtRpShort(n) {
  const num = Math.round(toNum(n));
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  if (abs >= 1000000) return `${sign}${(abs / 1000000).toFixed(abs % 1000000 === 0 ? 0 : 1).replace('.', ',')}jt`;
  if (abs >= 1000) return `${sign}${Math.round(abs / 1000)}rb`;
  return `${sign}${abs}`;
}
function fmtDateSlash(ymd) {
  if (!ymd || ymd.length < 10) return ymd || '-';
  const [y, m, d] = ymd.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}
function fmtDateId(ymd) {
  if (!ymd || ymd.length < 10) return ymd || '-';
  const [y, m, d] = ymd.slice(0, 10).split('-').map(Number);
  return `${d} ${MONTHS_SHORT[m - 1]} ${y}`;
}
function fmtDayHeader(ymd) {
  if (!ymd || ymd.length < 10) return ymd || '-';
  const [y, m, d] = ymd.slice(0, 10).split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return `${DAYS_ID[dt.getDay()]}, ${d} ${MONTHS_ID[m - 1]}`;
}
function fmtMonthYear(ym) {
  const [y, m] = ym.slice(0, 7).split('-').map(Number);
  return `${MONTHS_ID[m - 1]} ${y}`;
}
function lastDayOfMonth(ym) {
  const [y, m] = ym.slice(0, 7).split('-').map(Number);
  const d = new Date(y, m, 0).getDate();
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}
function addDays(ymd, delta) {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(y, m - 1, d + delta);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}
function addMonths(ym, delta) {
  const [y, m] = ym.split('-').map(Number);
  const dt = new Date(y, m - 1 + delta, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
}
function diffDays(a, b) {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.floor((new Date(y1, m1 - 1, d1) - new Date(y2, m2 - 1, d2)) / 86400000);
}
function nowJam() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function svgIcon(paths, size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
}
function showToast(msg, type = 'ok') {
  const wrap = document.getElementById('toast-wrap');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span>${esc(msg)}</span><button type="button" style="border:0;background:transparent;color:#fff;font-size:16px;line-height:1;" onclick="this.parentElement.remove()">&times;</button>`;
  wrap.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.2s'; setTimeout(() => el.remove(), 220); }, 2700);
}

// =========================================================================
// 3. DATA LAYER, MIGRASI v3 -> v4 & DATA CONTOH
// =========================================================================
function getConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CFG);
    if (raw) {
      const c = JSON.parse(raw);
      return { mode: c.mode === 'live' ? 'live' : 'demo', gasUrl: String(c.gasUrl || '').trim(), apiToken: String(c.apiToken || '').trim() };
    }
  } catch (e) {}
  return { mode: 'demo', gasUrl: '', apiToken: '' };
}
function saveConfig(cfg) {
  localStorage.setItem(STORAGE_KEYS.CFG, JSON.stringify({
    mode: cfg.mode === 'live' ? 'live' : 'demo',
    gasUrl: String(cfg.gasUrl || '').trim(),
    apiToken: String(cfg.apiToken || '').trim(),
  }));
  updateModeBadge();
}
function isLive() { return getConfig().mode === 'live'; }

function updateModeBadge() {
  const live = isLive();
  const el = document.getElementById('mode-badge-btn');
  el.textContent = live ? 'LIVE' : 'DATA SIMULASI';
  el.className = `mode-badge ${live ? 'live' : ''}`;
  const syncBtn = document.getElementById('sync-btn');
  if (syncBtn) syncBtn.classList.toggle('hidden', !live);
}

function setHeaderBusy(on) {
  const syncBtn = document.getElementById('sync-btn');
  if (syncBtn) {
    syncBtn.disabled = on;
    syncBtn.style.opacity = on ? '0.45' : '1';
  }
}

function saveLiveCache() {
  localStorage.setItem(STORAGE_KEYS.LIVE_CACHE, JSON.stringify(state.db));
}

async function callLive(action, payload = {}, cfgOverride = null) {
  const cfg = cfgOverride || getConfig();
  if (!cfg.gasUrl || !cfg.apiToken) throw new Error('URL Web App dan API Token belum diisi.');
  const res = await fetch(cfg.gasUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ token: cfg.apiToken, action, ...payload }),
  });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch (e) {
    throw new Error('Respon server bukan JSON. Pastikan Web App sudah di-deploy dengan akses "Anyone".');
  }
  if (!json.ok) throw new Error(json.error || 'Gagal memproses di server.');
  return json.data;
}

async function syncFromLive(silent = false) {
  if (!isLive() || liveBusy) return;
  liveBusy = true;
  setHeaderBusy(true);
  try {
    const db = await callLive('getFullDB');
    if (db && Array.isArray(db.accounts)) {
      state.db = db;
      saveLiveCache();
      updateDatalists();
      refreshAll();
      if (!silent) showToast('Data tersinkron dengan Google Sheets');
    }
  } catch (err) {
    if (!silent) showToast(err.message || 'Gagal mengambil data dari Sheets', 'error');
  } finally {
    liveBusy = false;
    setHeaderBusy(false);
  }
}

async function runMutation(action, payload, demoFn, okMsg, opts = {}) {
  const shouldClose = opts.closeModal !== false;
  if (!isLive()) {
    demoFn();
    saveDB();
    if (shouldClose) closeTopModal(true);
    if (okMsg) showToast(okMsg);
    refreshAll(shouldClose);
    return true;
  }
  if (liveBusy) {
    showToast('Sedang menyimpan ke Sheets, tunggu sebentar...', 'error');
    return false;
  }

  const btn = opts.submitBtn || null;
  const origLabel = btn ? btn.textContent : '';
  liveBusy = true;
  setHeaderBusy(true);
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
  }

  try {
    const data = await callLive(action, payload);
    if (data && data.db) {
      state.db = data.db;
      saveLiveCache();
      updateDatalists();
    } else {
      // Langsung panggil callLive agar tidak mentok guard liveBusy di syncFromLive
      const db = await callLive('getFullDB');
      if (db && Array.isArray(db.accounts)) {
        state.db = db;
        saveLiveCache();
        updateDatalists();
      }
    }
    if (shouldClose) closeTopModal(true);
    if (okMsg) showToast(okMsg);
    refreshAll(shouldClose);
    return true;
  } catch (err) {
    showToast(err.message || 'Gagal menyimpan ke Google Sheets', 'error');
    return false;
  } finally {
    liveBusy = false;
    setHeaderBusy(false);
    if (btn && btn.isConnected) {
      btn.disabled = false;
      btn.textContent = origLabel;
    }
  }
}

function createEmptyDB() {
  return {
    accounts: [
      { id: 'AKN-01', nama: 'Cash (Laci Toko)', type: 'TUNAI', bolehKeluar: true, autoSettleKe: '', saldoAwal: 0, tglSaldoAwal: TODAY, aktif: true },
      { id: 'AKN-02', nama: 'QRIS', type: 'TRANSIT', bolehKeluar: false, autoSettleKe: 'AKN-03', saldoAwal: 0, tglSaldoAwal: TODAY, aktif: true },
      { id: 'AKN-03', nama: 'Bank', type: 'BANK', bolehKeluar: true, autoSettleKe: '', saldoAwal: 0, tglSaldoAwal: TODAY, aktif: true },
    ],
    transactions: [],
    hutangPO: [],
    kasbon: [],
    tutupKas: [],
  };
}

function createDemoDB() {
  const db = {
    accounts: [
      { id: 'AKN-01', nama: 'Cash (Laci Toko)', type: 'TUNAI', bolehKeluar: true, autoSettleKe: '', saldoAwal: 1500000, tglSaldoAwal: '2026-10-01', aktif: true },
      { id: 'AKN-02', nama: 'QRIS', type: 'TRANSIT', bolehKeluar: false, autoSettleKe: 'AKN-03', saldoAwal: 0, tglSaldoAwal: '2026-10-01', aktif: true },
      { id: 'AKN-03', nama: 'Bank', type: 'BANK', bolehKeluar: true, autoSettleKe: '', saldoAwal: 4000000, tglSaldoAwal: '2026-10-01', aktif: true },
    ],
    transactions: [],
    hutangPO: [
      { id: 'PO-001', tglNota: '2026-12-06', supplier: 'Agen Sembako Jaya', noNota: 'ASJ-882', tipe: 'TEMPO', total: 1200000, retur: 50000, jatuhTempo: '2026-12-20', catatan: 'Mie instan & minyak goreng', returLogs: [{ tgl: '2026-12-10', nominal: 50000, alasan: '1 dus mie penyok' }] },
      { id: 'PO-002', tglNota: '2026-12-14', supplier: 'Distributor Beras Makmur', noNota: 'BRS-114', tipe: 'TEMPO', total: 1650000, retur: 0, jatuhTempo: '2026-12-27', catatan: 'Beras 3 karung @25kg', returLogs: [] },
      { id: 'PO-003', tglNota: '2026-12-21', supplier: 'Sales Rokok & Minuman', noNota: 'SRM-509', tipe: 'TEMPO', total: 900000, retur: 0, jatuhTempo: '2027-01-04', catatan: 'Rokok & air mineral', returLogs: [] },
      { id: 'PO-004', tglNota: '2026-11-18', supplier: 'Agen Sembako Jaya', noNota: 'ASJ-741', tipe: 'TEMPO', total: 800000, retur: 0, jatuhTempo: '2026-11-28', catatan: 'Sabun & deterjen', returLogs: [] },
    ],
    kasbon: [
      { id: 'KSB-001', tgl: '2026-11-10', pelanggan: 'Pak Hendra', nominal: 140000, hapusBuku: 0, tglHapusBuku: '', jatuhTempo: '2026-11-17', catatan: 'Rokok & kopi' },
      { id: 'KSB-002', tgl: '2026-12-03', pelanggan: 'Bu Siti', nominal: 120000, hapusBuku: 0, tglHapusBuku: '', jatuhTempo: '2026-12-10', catatan: 'Sembako bulanan' },
      { id: 'KSB-003', tgl: '2026-12-19', pelanggan: 'Bu Siti', nominal: 75000, hapusBuku: 0, tglHapusBuku: '', jatuhTempo: '2026-12-26', catatan: 'Gas 3kg + gula' },
      { id: 'KSB-004', tgl: '2026-10-15', pelanggan: 'Mas Rudi', nominal: 60000, hapusBuku: 60000, tglHapusBuku: '2026-12-01', catatan: 'Hapus buku: pindah alamat' },
    ],
    tutupKas: [],
  };

  const seq = {};
  const add = (tgl, jam, arah, kategori, akunId, nominal, refTipe = 'MANUAL', refId = '', ket = '', partner = '') => {
    const key = tgl.replace(/-/g, '');
    seq[key] = (seq[key] || 0) + 1;
    db.transactions.push({
      id: `KAS-${key}-${String(seq[key]).padStart(3, '0')}`,
      tgl, jam, bulan: tgl.slice(0, 7),
      arah, kategori, akunId, nominal, refTipe, refId, ket, partner,
    });
  };

  // OKTOBER 2026
  add('2026-10-03', '17:00', 'MASUK', 'PENJUALAN', 'AKN-01', 1850000, 'MANUAL', '', 'Penjualan tunai awal bulan');
  add('2026-10-06', '09:00', 'MASUK', 'MODAL_MASUK', 'AKN-03', 1000000, 'MANUAL', '', 'Tambahan modal kulakan');
  add('2026-10-09', '18:10', 'MASUK', 'PENJUALAN', 'AKN-02', 950000, 'MANUAL', '', 'Penjualan QRIS');
  add('2026-10-10', '09:00', 'KELUAR', 'PINDAH_AKUN', 'AKN-02', 950000, 'TRANSFER', 'TRF-20261010-001', 'Cairkan QRIS ke Bank', 'Bank');
  add('2026-10-10', '09:00', 'MASUK', 'PINDAH_AKUN', 'AKN-03', 950000, 'TRANSFER', 'TRF-20261010-001', 'Cairkan QRIS ke Bank', 'QRIS');
  add('2026-10-10', '09:00', 'KELUAR', 'BIAYA_OPR', 'AKN-03', 6650, 'MDR_TRANSFER', 'TRF-20261010-001', 'Potongan MDR QRIS');
  add('2026-10-14', '11:00', 'KELUAR', 'BAYAR_KULAKAN', 'AKN-03', 1800000, 'MANUAL', '', 'Kulakan sembako Okt', 'Agen Sembako Jaya');
  add('2026-10-18', '13:30', 'KELUAR', 'PINDAH_AKUN', 'AKN-01', 1000000, 'TRANSFER', 'TRF-20261018-001', 'Setor tunai ke Bank', 'Bank');
  add('2026-10-18', '13:30', 'MASUK', 'PINDAH_AKUN', 'AKN-03', 1000000, 'TRANSFER', 'TRF-20261018-001', 'Setor tunai dari Cash', 'Cash (Laci Toko)');
  add('2026-10-20', '14:20', 'KELUAR', 'BIAYA_OPR', 'AKN-01', 260000, 'MANUAL', '', 'Token listrik & kresek');
  add('2026-10-26', '19:00', 'KELUAR', 'PRIVE_KAS', 'AKN-01', 550000, 'MANUAL', '', 'Belanja rumah tangga');

  // NOVEMBER 2026
  add('2026-11-04', '17:00', 'MASUK', 'PENJUALAN', 'AKN-01', 2280000, 'MANUAL', '', 'Penjualan tunai Nov');
  add('2026-11-07', '16:00', 'MASUK', 'PENJUALAN', 'AKN-03', 640000, 'MANUAL', '', 'Pesanan sembako transfer');
  add('2026-11-11', '18:00', 'MASUK', 'PENJUALAN', 'AKN-02', 1200000, 'MANUAL', '', 'Penjualan QRIS Nov');
  add('2026-11-12', '08:30', 'KELUAR', 'PINDAH_AKUN', 'AKN-02', 1200000, 'TRANSFER', 'TRF-20261112-001', 'Cairkan QRIS ke Bank', 'Bank');
  add('2026-11-12', '08:30', 'MASUK', 'PINDAH_AKUN', 'AKN-03', 1200000, 'TRANSFER', 'TRF-20261112-001', 'Cairkan QRIS ke Bank', 'QRIS');
  add('2026-11-12', '08:30', 'KELUAR', 'BIAYA_OPR', 'AKN-03', 8400, 'MDR_TRANSFER', 'TRF-20261112-001', 'Potongan MDR QRIS');
  add('2026-11-16', '10:30', 'KELUAR', 'BAYAR_KULAKAN', 'AKN-03', 1400000, 'MANUAL', '', 'Kulakan beras & gula', 'Distributor Beras Makmur');
  add('2026-11-21', '15:00', 'KELUAR', 'BIAYA_OPR', 'AKN-01', 310000, 'MANUAL', '', 'Listrik & bensin kulakan');
  add('2026-11-25', '18:45', 'KELUAR', 'PRIVE_KAS', 'AKN-01', 650000, 'MANUAL', '', 'Keperluan pribadi');
  add('2026-11-27', '10:20', 'KELUAR', 'BAYAR_KULAKAN', 'AKN-03', 800000, 'PO', 'PO-004', 'Pelunasan PO-004', 'Agen Sembako Jaya');

  // DESEMBER 2026
  add('2026-12-02', '17:15', 'MASUK', 'PENJUALAN', 'AKN-01', 790000, 'MANUAL', '', 'Penjualan tunai');
  add('2026-12-06', '10:15', 'KELUAR', 'BAYAR_KULAKAN', 'AKN-03', 500000, 'PO', 'PO-001', 'DP PO-001 mie & minyak', 'Agen Sembako Jaya');
  add('2026-12-08', '11:30', 'KELUAR', 'BIAYA_OPR', 'AKN-01', 65000, 'MANUAL', '', 'Plastik kresek & lakban');
  add('2026-12-10', '16:20', 'MASUK', 'CICILAN_KASBON', 'AKN-01', 40000, 'KASBON', 'KSB-002', 'Cicilan Bu Siti', 'Bu Siti');
  add('2026-12-12', '18:00', 'MASUK', 'PENJUALAN', 'AKN-01', 540000, 'MANUAL', '', 'Penjualan tunai');
  add('2026-12-15', '17:00', 'MASUK', 'PENJUALAN', 'AKN-01', 680000, 'MANUAL', '', 'Penjualan tunai');
  add('2026-12-16', '10:00', 'KELUAR', 'BIAYA_OPR', 'AKN-01', 50000, 'MANUAL', '', 'Bensin kulakan');
  add('2026-12-18', '18:00', 'MASUK', 'PENJUALAN', 'AKN-02', 320000, 'MANUAL', '', 'Penjualan QRIS');
  add('2026-12-19', '09:15', 'KELUAR', 'PINDAH_AKUN', 'AKN-02', 320000, 'TRANSFER', 'TRF-20261219-001', 'Cairkan QRIS ke Bank', 'Bank');
  add('2026-12-19', '09:15', 'MASUK', 'PINDAH_AKUN', 'AKN-03', 320000, 'TRANSFER', 'TRF-20261219-001', 'Cairkan QRIS ke Bank', 'QRIS');
  add('2026-12-19', '09:15', 'KELUAR', 'BIAYA_OPR', 'AKN-03', 2240, 'MDR_TRANSFER', 'TRF-20261219-001', 'Potongan MDR QRIS');
  add('2026-12-20', '11:30', 'KELUAR', 'PINDAH_AKUN', 'AKN-01', 500000, 'TRANSFER', 'TRF-20261220-001', 'Setor tunai ke Bank', 'Bank');
  add('2026-12-20', '11:30', 'MASUK', 'PINDAH_AKUN', 'AKN-03', 500000, 'TRANSFER', 'TRF-20261220-001', 'Setor tunai dari Cash', 'Cash (Laci Toko)');
  add('2026-12-21', '09:40', 'KELUAR', 'BAYAR_KULAKAN', 'AKN-03', 300000, 'PO', 'PO-003', 'DP PO-003 rokok & minuman', 'Sales Rokok & Minuman');
  add('2026-12-22', '12:15', 'KELUAR', 'BIAYA_OPR', 'AKN-01', 45000, 'MANUAL', '', 'Es batu & kresek');
  add('2026-12-23', '19:10', 'KELUAR', 'PRIVE_KAS', 'AKN-01', 120000, 'MANUAL', '', 'Uang makan pribadi');

  // HARI INI: 2026-12-24
  add('2026-12-24', '08:35', 'MASUK', 'PENJUALAN', 'AKN-01', 485000, 'MANUAL', '', 'Penjualan tunai pagi');
  add('2026-12-24', '09:10', 'MASUK', 'PENJUALAN', 'AKN-02', 210000, 'MANUAL', '', 'Penjualan QRIS pagi');
  add('2026-12-24', '10:05', 'KELUAR', 'REFUND_JUAL', 'AKN-01', 25000, 'MANUAL', '', 'Refund gula kemasan robek');
  add('2026-12-24', '10:40', 'KELUAR', 'BIAYA_OPR', 'AKN-01', 35000, 'MANUAL', '', 'Token listrik warung');

  localStorage.setItem(STORAGE_KEYS.DB, JSON.stringify(db));
  return db;
}

function migrateV3(old) {
  const accounts = (old.Master_Akun || []).map((a) => ({
    id: a.ID_Akun, nama: a.Nama_Akun, type: a.Tipe || 'TUNAI',
    bolehKeluar: a.Boleh_Keluar !== false, autoSettleKe: a.Auto_Settle_Ke || '',
    saldoAwal: toNum(a.Saldo_Awal), tglSaldoAwal: a.Tgl_Saldo_Awal || TODAY, aktif: a.Aktif !== false,
  }));
  const transactions = (old.Buku_Kas || []).map((r) => ({
    id: r.ID_Kas, tgl: r.Tgl_Buku, jam: r.Jam || '00:00', bulan: r.Tahun_Bulan || String(r.Tgl_Buku || '').slice(0, 7),
    arah: r.Arah, kategori: r.Kategori === 'REFUND' ? (r.Arah === 'MASUK' ? 'REFUND_BELI' : 'REFUND_JUAL') : r.Kategori,
    akunId: r.ID_Akun, nominal: toNum(r.Nominal), refTipe: r.Ref_Tipe || 'MANUAL', refId: r.Ref_ID || '',
    ket: r.Keterangan || '', partner: r.Partner || '',
  }));
  const hutangPO = (old.Hutang_Kulakan || []).map((h) => ({
    id: h.ID_PO, tglNota: h.Tgl_Nota, supplier: h.Nama_Supplier, noNota: h.No_Nota || '',
    tipe: h.Tipe_Beli || 'TEMPO', total: toNum(h.Total_Tagihan), retur: toNum(h.Potongan_Retur),
    jatuhTempo: h.Tgl_Jatuh_Tempo, catatan: h.Catatan || '', returLogs: h.Retur_Logs || [],
  }));
  const kasbon = (old.Piutang_Kasbon || []).map((k) => ({
    id: k.ID_Kasbon, tgl: k.Tgl_Trx, pelanggan: k.Nama_Pelanggan, nominal: toNum(k.Nominal_Awal),
    hapusBuku: toNum(k.Nominal_Hapus_Buku), tglHapusBuku: k.Nominal_Hapus_Buku > 0 ? k.Tgl_Trx : '',
    jatuhTempo: k.Tgl_Jatuh_Tempo, catatan: k.Catatan || '',
  }));
  return { accounts, transactions, hutangPO, kasbon, tutupKas: [] };
}

function loadDB() {
  if (isLive()) {
    const liveRaw = localStorage.getItem(STORAGE_KEYS.LIVE_CACHE);
    if (liveRaw) {
      const liveParsed = JSON.parse(liveRaw);
      if (liveParsed && Array.isArray(liveParsed.accounts)) return liveParsed;
    }
    return createEmptyDB();
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DB);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.accounts)) return parsed;
    }
    const oldRaw = localStorage.getItem(STORAGE_KEYS.OLD_DB);
    if (oldRaw) {
      const old = JSON.parse(oldRaw);
      if (old && Array.isArray(old.Master_Akun)) {
        const mig = migrateV3(old);
        localStorage.setItem(STORAGE_KEYS.DB, JSON.stringify(mig));
        return mig;
      }
    }
  } catch (e) {}
  return createDemoDB();
}

function saveDB() {
  if (isLive()) saveLiveCache();
  else localStorage.setItem(STORAGE_KEYS.DB, JSON.stringify(state.db));
  updateDatalists();
}

function updateDatalists() {
  const sup = new Set();
  const cus = new Set();
  state.db.hutangPO.forEach((h) => { if (h.supplier) sup.add(h.supplier); });
  state.db.kasbon.forEach((k) => { if (k.pelanggan) cus.add(k.pelanggan); });
  document.getElementById('dl-suppliers').innerHTML = [...sup].sort().map((n) => `<option value="${esc(n)}"></option>`).join('');
  document.getElementById('dl-customers').innerHTML = [...cus].sort().map((n) => `<option value="${esc(n)}"></option>`).join('');
}

// =========================================================================
// 4. KALKULASI SALDO, ARUS KAS, HUTANG & KASBON
// =========================================================================
function getAkunMap() { return Object.fromEntries(state.db.accounts.map((a) => [a.id, a])); }
function getActiveAkun() { return state.db.accounts.filter((a) => a.aktif !== false); }

function calcSaldoAkun(akun, untilDate = null) {
  let s = toNum(akun.saldoAwal);
  const tStart = akun.tglSaldoAwal || '0000-01-01';
  state.db.transactions.forEach((r) => {
    if (r.akunId !== akun.id || r.tgl < tStart) return;
    if (untilDate && r.tgl > untilDate) return;
    s += r.arah === 'MASUK' ? toNum(r.nominal) : -toNum(r.nominal);
  });
  return s;
}

function agregasi(rows) {
  const res = {
    totalMasuk: 0, totalKeluar: 0, transfer: 0,
    byKat: {}, countKat: {},
    surplusOps: 0, surplusBersih: 0,
  };
  rows.forEach((r) => {
    const n = toNum(r.nominal);
    res.byKat[r.kategori] = (res.byKat[r.kategori] || 0) + n;
    res.countKat[r.kategori] = (res.countKat[r.kategori] || 0) + 1;
    if (r.kategori === 'PINDAH_AKUN') {
      if (r.arah === 'KELUAR') res.transfer += n;
      return;
    }
    if (r.arah === 'MASUK') res.totalMasuk += n;
    else res.totalKeluar += n;
  });
  const prive = res.byKat.PRIVE_KAS || 0;
  res.surplusOps = res.totalMasuk - (res.totalKeluar - prive);
  res.surplusBersih = res.totalMasuk - res.totalKeluar;
  return res;
}

function getHutangList() {
  const bayarMap = {};
  state.db.transactions.forEach((r) => {
    if (r.refTipe !== 'PO' || !r.refId) return;
    if (r.kategori === 'BAYAR_KULAKAN') bayarMap[r.refId] = (bayarMap[r.refId] || 0) + toNum(r.nominal);
    else if (r.kategori === 'REFUND_BELI') bayarMap[r.refId] = (bayarMap[r.refId] || 0) - toNum(r.nominal);
  });
  return state.db.hutangPO.map((po) => {
    const dibayar = Math.max(0, bayarMap[po.id] || 0);
    const sisa = Math.max(0, toNum(po.total) - toNum(po.retur) - dibayar);
    const lewat = diffDays(TODAY, po.jatuhTempo);
    let status = 'AMAN';
    if (sisa === 0) status = 'LUNAS';
    else if (lewat > 0) status = 'LEWAT TEMPO';
    else if (lewat === 0) status = 'HARI INI';
    else if (lewat >= -3) status = 'H-3';
    return { ...po, dibayar, sisa, lewat, status };
  }).sort((a, b) => a.jatuhTempo.localeCompare(b.jatuhTempo));
}

function getKasbonList() {
  const bayarMap = {};
  state.db.transactions.forEach((r) => {
    if (r.refTipe === 'KASBON' && r.kategori === 'CICILAN_KASBON' && r.refId) {
      bayarMap[r.refId] = (bayarMap[r.refId] || 0) + toNum(r.nominal);
    }
  });
  return state.db.kasbon.map((k) => {
    const dibayar = bayarMap[k.id] || 0;
    const sisa = Math.max(0, toNum(k.nominal) - toNum(k.hapusBuku) - dibayar);
    const umur = Math.max(0, diffDays(TODAY, k.tgl));
    return { ...k, dibayar, sisa, umur };
  });
}

function nextDateId(prefix, rows, col, tgl) {
  const head = `${prefix}-${tgl.replace(/-/g, '')}-`;
  let max = 0;
  rows.forEach((r) => {
    const s = String(r[col] || '');
    if (s.startsWith(head)) max = Math.max(max, parseInt(s.slice(head.length), 10) || 0);
  });
  return `${head}${String(max + 1).padStart(3, '0')}`;
}
function nextSeqId(prefix, rows, pad = 3) {
  let max = 0;
  const re = new RegExp(`^${prefix}-(\\d+)$`);
  rows.forEach((r) => {
    const m = String(r.id || '').match(re);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  });
  return `${prefix}-${String(max + 1).padStart(pad, '0')}`;
}

// =========================================================================
// 5. MODAL STACK & REFRESH
// =========================================================================
function renderModalStack() {
  const root = document.getElementById('modal-root');
  root.innerHTML = state.modals.map((m, idx) => `
    <div class="modal-backdrop" style="z-index:${70 + idx * 5};" onclick="closeTopModal()">
      <div class="modal-sheet" onclick="event.stopPropagation()">
        <div class="modal-head">
          <div class="modal-title truncate">${esc(m.title)}</div>
          <button type="button" class="modal-close" onclick="closeTopModal()" aria-label="Tutup">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18"/><path d="M6 6l12 12"/></svg>
          </button>
        </div>
        <div class="modal-body ${m.flush ? 'flush' : ''}">${m.html}</div>
      </div>
    </div>
  `).join('');
  attachLayeredDatePickers(root);
}

function pushModal(title, html, opts = {}) {
  state.modals.push({ id: Date.now() + Math.random(), title, html, flush: !!opts.flush, onRefresh: opts.onRefresh || null });
  renderModalStack();
}
function replaceTopModal(title, html, opts = {}) {
  if (state.modals.length === 0) return pushModal(title, html, opts);
  state.modals[state.modals.length - 1] = { id: Date.now(), title, html, flush: !!opts.flush, onRefresh: opts.onRefresh || null };
  renderModalStack();
}
function closeTopModal(skipRender = false) {
  state.modals.pop();
  if (!skipRender) renderModalStack();
}

function refreshAll(forceModalRender = false) {
  renderCurrentTab();
  if (state.mutasi.open) renderMutasiScreen();
  let modalDirty = forceModalRender;
  state.modals.forEach((m) => {
    if (typeof m.onRefresh === 'function') {
      m.onRefresh(m);
      modalDirty = true;
    }
  });
  if (modalDirty) renderModalStack();
}

// =========================================================================
// 6. NAVIGASI & KOMPONEN BERSAMA
// =========================================================================
const NAV_ITEMS = [
  { id: 'beranda', label: 'Beranda', icon: '<path d="M3 12l9-9 9 9"/><path d="M5 10v10h5v-6h4v6h5V10"/>' },
  { id: 'hutang', label: 'Hutang', icon: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>' },
  { id: 'kasbon', label: 'Kasbon', icon: '<circle cx="9" cy="7" r="4"/><path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/><path d="M16 11h6M19 8v6"/>' },
  { id: 'laporan', label: 'Laporan', icon: '<path d="M3 3v18h18"/><rect x="7" y="12" width="3" height="6"/><rect x="12" y="8" width="3" height="10"/><rect x="17" y="5" width="3" height="13"/>' },
];
function renderNav() {
  document.getElementById('bottom-nav').innerHTML = NAV_ITEMS.map((i) => `
    <button type="button" class="nav-btn ${state.activeTab === i.id ? 'active' : ''}" onclick="switchTab('${i.id}')">
      ${svgIcon(i.icon, 20)}<span>${i.label}</span>
    </button>
  `).join('');
}
function switchTab(tab) {
  state.activeTab = tab;
  renderNav();
  renderCurrentTab();
  window.scrollTo({ top: 0, behavior: 'auto' });
}
function renderCurrentTab() {
  if (state.activeTab === 'beranda') renderBeranda();
  else if (state.activeTab === 'hutang') renderHutang();
  else if (state.activeTab === 'kasbon') renderKasbon();
  else if (state.activeTab === 'laporan') renderLaporan();
}

function buildCekSaldoBar() {
  return `
    <div class="saldo-bar">
      <span class="label-xs" style="flex-shrink:0;">Cek Saldo:</span>
      ${getActiveAkun().map((a) => {
        const s = calcSaldoAkun(a);
        return `
          <button type="button" class="saldo-chip" onclick="openMutasiScreen('${esc(a.id)}')">
            <span class="text-muted">${esc(a.nama.split(' (')[0])}</span>
            <span class="tabular ${s < 0 ? 'text-red' : 'text-green'}">${fmtRpShort(s)}</span>
          </button>`;
      }).join('')}
    </div>`;
}

function buildTxRow(r, akunMap) {
  const meta = CAT_META[r.kategori] || { label: r.kategori, bg: '#64748b', icon: '<circle cx="12" cy="12" r="5"/>' };
  const isTrf = r.kategori === 'PINDAH_AKUN';
  const isIn = r.arah === 'MASUK';
  const strip = isTrf ? 'strip-trf' : (isIn ? 'strip-in' : 'strip-out');
  const akunNama = akunMap[r.akunId] ? akunMap[r.akunId].nama : r.akunId;
  const amtCls = isTrf ? 'text-blue' : (isIn ? 'text-green' : 'text-red');
  return `
    <button type="button" class="tx-row ${strip}" onclick="openTxDetailModal('${esc(r.id)}')">
      <div class="tx-icon" style="background:${meta.bg};">${svgIcon(meta.icon, 18)}</div>
      <div class="tx-mid">
        <div class="tx-cat truncate">${esc(meta.label)}</div>
        <div class="tx-sub truncate">${esc(akunNama)}${r.partner ? ` · ${esc(r.partner)}` : ''}</div>
      </div>
      <div class="tx-right">
        <div class="tx-amt tabular ${amtCls}">${fmtRp(isIn ? r.nominal : -r.nominal)}</div>
        <div class="tx-date tabular">${fmtDateSlash(r.tgl)}</div>
        ${r.ket ? `<div class="tx-note truncate">${esc(r.ket)}</div>` : ''}
      </div>
    </button>`;
}

// =========================================================================
// 7. TAB 1: BERANDA
// =========================================================================
function renderBeranda() {
  const akuns = getActiveAkun();
  const akunMap = getAkunMap();
  const totalKas = akuns.reduce((s, a) => s + calcSaldoAkun(a), 0);
  const todayRows = state.db.transactions.filter((r) => r.tgl === TODAY);
  const ring = agregasi(todayRows);
  const hutangUrg = getHutangList().filter((h) => h.sisa > 0 && h.lewat >= -3);
  const kasbonOld = getKasbonList().filter((k) => k.sisa > 0 && k.umur > 30);
  const latest = [...state.db.transactions]
    .sort((a, b) => b.tgl.localeCompare(a.tgl) || String(b.jam).localeCompare(String(a.jam)) || b.id.localeCompare(a.id))
    .slice(0, 6);

  document.getElementById('app-main').innerHTML = `
    <div class="stack">
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="label-xs">TOTAL KAS SEMUA AKUN</span>
          <span class="pill pill-teal">${akuns.length} akun aktif</span>
        </div>
        <div class="kpi-lg tabular ${totalKas < 0 ? 'text-red' : ''}">${fmtRp(totalKas)}</div>
        <div class="grid-2" style="margin-top:12px;">
          <button type="button" class="kpi-click in" onclick="state.laporanSub='harian';state.laporanTgl='${TODAY}';switchTab('laporan');">
            <span class="label-xs" style="color:var(--green-dark);">Masuk Hari Ini</span>
            <strong class="tabular text-green" style="font-size:15px;">${fmtRp(ring.totalMasuk)}</strong>
          </button>
          <button type="button" class="kpi-click out" onclick="state.laporanSub='harian';state.laporanTgl='${TODAY}';switchTab('laporan');">
            <span class="label-xs" style="color:var(--red-dark);">Keluar Hari Ini</span>
            <strong class="tabular text-red" style="font-size:15px;">${fmtRp(ring.totalKeluar)}</strong>
          </button>
        </div>
      </div>

      <div class="quick-actions-grid">
        <button type="button" class="qa-btn qa-primary qa-masuk" onclick="openQuickInputModal('MASUK')">+ Masuk</button>
        <button type="button" class="qa-btn qa-primary qa-keluar" onclick="openQuickInputModal('KELUAR')">- Keluar</button>
        <button type="button" class="qa-btn qa-prive" onclick="openQuickInputModal('PRIVE')">- Prive</button>
        <button type="button" class="qa-btn qa-pindah" onclick="openQuickInputModal('PINDAH')">⇄ Pindah</button>
        <button type="button" class="qa-btn qa-tutup" onclick="state.laporanSub='harian';state.laporanTgl='${TODAY}';switchTab('laporan');">Tutup Kas</button>
      </div>

      <div class="card-flush">
        <div class="card-head">
          <span>DAFTAR AKUN (ketuk untuk mutasi)</span>
          <button type="button" class="btn btn-sm" onclick="openSettingsModal()">Kelola</button>
        </div>
        ${akuns.map((a) => {
          const s = calcSaldoAkun(a);
          const settleTarget = a.autoSettleKe && akunMap[a.autoSettleKe] ? akunMap[a.autoSettleKe].nama.split(' (')[0] : '';
          const iconBg = a.type === 'TRANSIT' ? 'background:var(--blue-soft);color:var(--blue);' : 'background:var(--teal-soft);color:var(--teal);';
          return `
            <button type="button" class="acct-row" onclick="openMutasiScreen('${esc(a.id)}')">
              <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                <div class="acct-icon" style="${iconBg}">${svgIcon('<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/>', 18)}</div>
                <div style="min-width:0;">
                  <div class="font-bold truncate" style="font-size:13.5px;">${esc(a.nama)}</div>
                  <div style="display:flex;gap:4px;margin-top:2px;">
                    <span class="pill ${a.type === 'TRANSIT' ? 'pill-blue' : ''}">${a.type === 'TRANSIT' && settleTarget ? `Transit → ${esc(settleTarget)}` : esc(a.type)}</span>
                  </div>
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
                <strong class="tabular ${s < 0 ? 'text-red' : 'text-green'}" style="font-size:14px;">${fmtRp(s)}</strong>
                <span class="text-muted" style="font-size:18px;line-height:1;">&rsaquo;</span>
              </div>
            </button>`;
        }).join('')}
      </div>

      ${(hutangUrg.length > 0 || kasbonOld.length > 0) ? `
        <div class="grid-2">
          ${hutangUrg.length > 0 ? `<button type="button" class="card" style="text-align:left;padding:11px 12px;border-color:var(--amber-line);background:var(--amber-bg);" onclick="switchTab('hutang')"><div class="font-bold text-amber" style="font-size:12px;">${hutangUrg.length} Hutang Mendesak</div><div class="label-xs" style="color:var(--amber-text);">Ketuk untuk lihat &rsaquo;</div></button>` : ''}
          ${kasbonOld.length > 0 ? `<button type="button" class="card" style="text-align:left;padding:11px 12px;border-color:var(--red-line);background:var(--red-soft);" onclick="switchTab('kasbon')"><div class="font-bold text-red" style="font-size:12px;">${kasbonOld.length} Kasbon &gt;30 Hari</div><div class="label-xs" style="color:var(--red-dark);">Ketuk untuk tagih &rsaquo;</div></button>` : ''}
        </div>
      ` : ''}

      <div class="card-flush">
        <div class="card-head">
          <span>TRANSAKSI TERBARU</span>
          <button type="button" style="border:0;background:transparent;color:var(--teal);font-size:11px;font-weight:700;" onclick="state.laporanSub='harian';switchTab('laporan');">Lihat Laporan &rsaquo;</button>
        </div>
        ${latest.length === 0 ? '<div class="empty-box">Belum ada transaksi tercatat.</div>' : latest.map((r) => buildTxRow(r, akunMap)).join('')}
      </div>
    </div>`;
}

// =========================================================================
// 8. FULL-SCREEN: MUTASI AKUN
// =========================================================================
function openMutasiScreen(akunId) {
  state.mutasi.open = true;
  state.mutasi.akunId = akunId;
  state.mutasi.searchOpen = false;
  state.mutasi.search = '';
  state.mutasi.filterArah = 'ALL';
  state.mutasi.filterKat = 'ALL';
  document.getElementById('mutasi-menu').classList.add('hidden');
  document.getElementById('mutasi-search-bar').classList.add('hidden');
  document.getElementById('mutasi-search-input').value = '';
  const el = document.getElementById('mutasi-screen');
  el.classList.remove('hidden');
  el.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  renderMutasiScreen();
}
function closeMutasiScreen() {
  state.mutasi.open = false;
  const el = document.getElementById('mutasi-screen');
  el.classList.add('hidden');
  el.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}
function shiftMutasiMonth(delta) { state.mutasi.bulan = addMonths(state.mutasi.bulan, delta); renderMutasiScreen(); }
function toggleMutasiSearch() {
  state.mutasi.searchOpen = !state.mutasi.searchOpen;
  document.getElementById('mutasi-search-bar').classList.toggle('hidden', !state.mutasi.searchOpen);
  if (state.mutasi.searchOpen) setTimeout(() => document.getElementById('mutasi-search-input').focus(), 60);
  else { state.mutasi.search = ''; renderMutasiScreen(); }
}
function clearMutasiSearch() {
  state.mutasi.searchOpen = false;
  state.mutasi.search = '';
  document.getElementById('mutasi-search-bar').classList.add('hidden');
  document.getElementById('mutasi-search-input').value = '';
  renderMutasiScreen();
}
function onMutasiSearch(v) { state.mutasi.search = String(v || '').trim(); renderMutasiScreen(); }
function toggleMutasiMenu(e) { e.stopPropagation(); document.getElementById('mutasi-menu').classList.toggle('hidden'); }
function handleMutasiMenu(act) {
  document.getElementById('mutasi-menu').classList.add('hidden');
  const id = state.mutasi.akunId;
  if (act === 'edit') openEditAkunModal(id);
  else if (act === 'pindah') openQuickInputModal('PINDAH', id);
  else if (act === 'tutup') { closeMutasiScreen(); state.laporanSub = 'harian'; state.laporanTgl = TODAY; switchTab('laporan'); }
  else if (act === 'salin') copyMutasiSummary();
}
function copyMutasiSummary() {
  const akun = getAkunMap()[state.mutasi.akunId];
  if (!akun) return;
  const ym = state.mutasi.bulan;
  const rows = state.db.transactions.filter((r) => r.akunId === akun.id && r.bulan === ym);
  const m = rows.filter((r) => r.arah === 'MASUK').reduce((s, r) => s + toNum(r.nominal), 0);
  const k = rows.filter((r) => r.arah === 'KELUAR').reduce((s, r) => s + toNum(r.nominal), 0);
  const tRef = ym === TODAY.slice(0, 7) ? TODAY : lastDayOfMonth(ym);
  const txt = `Ringkasan ${akun.nama} (${fmtMonthYear(ym)})\nMasuk: ${fmtRp(m)}\nKeluar: ${fmtRp(k)}\nSaldo (${fmtDateSlash(tRef)}): ${fmtRp(calcSaldoAkun(akun, tRef))}`;
  const ta = document.createElement('textarea');
  ta.value = txt;
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); showToast('Ringkasan disalin!'); } catch (e) { showToast('Gagal menyalin', 'error'); }
  ta.remove();
}
function openMutasiFilterModal() {
  const m = state.mutasi;
  pushModal('Filter Mutasi Akun', `
    <form class="stack" onsubmit="applyMutasiFilter(event)">
      <div class="field">
        <label>Arah Transaksi</label>
        <select name="arah" class="input">
          <option value="ALL" ${m.filterArah === 'ALL' ? 'selected' : ''}>Semua</option>
          <option value="MASUK" ${m.filterArah === 'MASUK' ? 'selected' : ''}>Masuk</option>
          <option value="KELUAR" ${m.filterArah === 'KELUAR' ? 'selected' : ''}>Keluar</option>
          <option value="TRANSFER" ${m.filterArah === 'TRANSFER' ? 'selected' : ''}>Pindah Akun</option>
        </select>
      </div>
      <div class="field">
        <label>Kategori</label>
        <select name="kat" class="input">
          <option value="ALL" ${m.filterKat === 'ALL' ? 'selected' : ''}>Semua Kategori</option>
          ${Object.entries(CAT_META).filter(([k]) => k !== 'HAPUS_BUKU').map(([k, v]) => `<option value="${k}" ${m.filterKat === k ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}
        </select>
      </div>
      <div style="display:flex;gap:8px;">
        <button type="button" class="btn" style="flex:1;" onclick="state.mutasi.filterArah='ALL';state.mutasi.filterKat='ALL';closeTopModal();renderMutasiScreen();">Reset</button>
        <button type="submit" class="btn btn-primary" style="flex:1;">Terapkan</button>
      </div>
    </form>
  `);
}
function applyMutasiFilter(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  state.mutasi.filterArah = String(fd.get('arah'));
  state.mutasi.filterKat = String(fd.get('kat'));
  closeTopModal();
  renderMutasiScreen();
}
function openMutasiQuickAdd() {
  const akun = getAkunMap()[state.mutasi.akunId];
  if (!akun) return;
  if (!akun.bolehKeluar) {
    pushModal(`Transaksi — ${akun.nama}`, `
      <div class="stack">
        <div class="notice-box">Akun <strong>${esc(akun.nama)}</strong> adalah akun transit. Kamu bisa mencatat uang masuk atau mencairkan saldo ke Bank.</div>
        <button type="button" class="btn btn-primary btn-full" onclick="closeTopModal();openQuickInputModal('MASUK','${esc(akun.id)}')">+ Catat Pemasukan</button>
        <button type="button" class="btn btn-blue btn-full" onclick="closeTopModal();openQuickInputModal('PINDAH','${esc(akun.id)}')">⇄ Cairkan ke Bank</button>
      </div>
    `);
  } else openQuickInputModal('MASUK', akun.id);
}

function renderMutasiScreen() {
  const akunMap = getAkunMap();
  const akun = akunMap[state.mutasi.akunId];
  if (!akun) return;
  const ym = state.mutasi.bulan;
  const settleTarget = akun.autoSettleKe && akunMap[akun.autoSettleKe] ? akunMap[akun.autoSettleKe].nama.split(' (')[0] : '';

  document.getElementById('mutasi-banner').innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;min-width:0;">
      <strong class="truncate" style="font-size:14px;letter-spacing:0.4px;text-transform:uppercase;">${esc(akun.nama)}</strong>
      <span class="pill ${akun.type === 'TRANSIT' ? 'pill-blue' : ''}">${akun.type === 'TRANSIT' && settleTarget ? `Transit → ${esc(settleTarget)}` : esc(akun.type)}</span>
    </div>
    <button type="button" class="btn btn-sm" onclick="openEditAkunModal('${esc(akun.id)}')">Edit</button>
  `;
  document.getElementById('mutasi-period-label').textContent = fmtMonthYear(ym);

  const tRef = ym === TODAY.slice(0, 7) ? TODAY : lastDayOfMonth(ym);
  const saldoRef = calcSaldoAkun(akun, tRef);

  const allRows = state.db.transactions
    .filter((r) => r.akunId === akun.id && r.tgl >= (akun.tglSaldoAwal || '0000-01-01'))
    .sort((a, b) => a.tgl.localeCompare(b.tgl) || String(a.jam).localeCompare(String(b.jam)) || a.id.localeCompare(b.id));

  let running = toNum(akun.saldoAwal);
  const endOfDayBal = {};
  allRows.forEach((r) => {
    running += r.arah === 'MASUK' ? toNum(r.nominal) : -toNum(r.nominal);
    endOfDayBal[r.tgl] = running;
  });

  let monthRows = allRows.filter((r) => r.bulan === ym);
  const totM = monthRows.filter((r) => r.arah === 'MASUK').reduce((s, r) => s + toNum(r.nominal), 0);
  const totK = monthRows.filter((r) => r.arah === 'KELUAR').reduce((s, r) => s + toNum(r.nominal), 0);
  const net = totM - totK;

  if (state.mutasi.filterArah === 'TRANSFER') monthRows = monthRows.filter((r) => r.kategori === 'PINDAH_AKUN');
  else if (state.mutasi.filterArah !== 'ALL') monthRows = monthRows.filter((r) => r.arah === state.mutasi.filterArah);
  if (state.mutasi.filterKat !== 'ALL') monthRows = monthRows.filter((r) => r.kategori === state.mutasi.filterKat);
  if (state.mutasi.search) {
    const q = state.mutasi.search.toLowerCase();
    monthRows = monthRows.filter((r) => `${CAT_META[r.kategori]?.label || r.kategori} ${r.ket} ${r.partner} ${r.nominal}`.toLowerCase().includes(q));
  }

  document.getElementById('mutasi-summary').innerHTML = `
    <div class="mutasi-summary-line tabular">Saldo (${fmtDateSlash(tRef)}): <strong class="${saldoRef < 0 ? 'text-red' : 'text-green'}">${fmtRp(saldoRef)}</strong></div>
    <div class="mutasi-summary-line tabular">Periode (${fmtMonthYear(ym)}): <strong class="${net < 0 ? 'text-red' : 'text-green'}">${fmtRp(net)}</strong></div>
  `;

  const scrollEl = document.getElementById('mutasi-scroll');
  if (monthRows.length === 0) {
    scrollEl.innerHTML = `<div class="empty-box" style="padding:48px 16px;">Tidak ada transaksi pada periode / filter ini.</div>`;
    return;
  }

  const groups = {};
  monthRows.forEach((r) => { (groups[r.tgl] = groups[r.tgl] || []).push(r); });
  const dates = Object.keys(groups).sort((a, b) => b.localeCompare(a));

  scrollEl.innerHTML = dates.map((tgl) => {
    const items = [...groups[tgl]].reverse();
    const delta = items.reduce((s, r) => s + (r.arah === 'MASUK' ? toNum(r.nominal) : -toNum(r.nominal)), 0);
    return `
      <div class="day-header">
        <div class="day-title">${fmtDayHeader(tgl)}</div>
        <div class="day-balance tabular">
          <div class="day-balance-top">Saldo: ${fmtRp(endOfDayBal[tgl] || 0)}</div>
          <div class="day-balance-delta ${delta < 0 ? 'text-red' : 'text-green'}">${fmtRp(delta)}</div>
        </div>
      </div>
      ${items.map((r) => buildTxRow(r, akunMap)).join('')}
    `;
  }).join('');
}

// =========================================================================
// 9. PERIOD PICKER MODAL
// =========================================================================
function openPeriodPicker(target) {
  state.picker.target = target;
  const cur = target === 'mutasi' ? state.mutasi.bulan : state.laporanBulan;
  state.picker.year = parseInt(cur.slice(0, 4), 10);
  state.picker.month = parseInt(cur.slice(5, 7), 10);
  let opts = '';
  for (let y = 2024; y <= 2028; y++) opts += `<option value="${y}" ${y === state.picker.year ? 'selected' : ''}>${y}</option>`;
  document.getElementById('picker-year-select').innerHTML = opts;
  renderPeriodPicker();
  document.getElementById('picker-backdrop').classList.remove('hidden');
}
function closePeriodPicker() { document.getElementById('picker-backdrop').classList.add('hidden'); }
function shiftPickerYear(d) {
  state.picker.year = Math.min(2028, Math.max(2024, state.picker.year + d));
  document.getElementById('picker-year-select').value = String(state.picker.year);
  renderPeriodPicker();
}
function setPickerYear(v) { state.picker.year = parseInt(v, 10) || 2026; renderPeriodPicker(); }
function selectPickerMonth(m) { state.picker.month = m; renderPeriodPicker(); }
function renderPeriodPicker() {
  const y = state.picker.year, m = state.picker.month;
  document.getElementById('picker-preview').textContent = `${MONTHS_ID[m - 1]} ${y}`;
  const active = new Set();
  state.db.transactions.forEach((r) => {
    if (state.picker.target === 'mutasi' && r.akunId !== state.mutasi.akunId) return;
    if (String(r.bulan).startsWith(y + '-')) active.add(parseInt(r.bulan.slice(5, 7), 10));
  });
  document.getElementById('picker-months').innerHTML = MONTHS_SHORT.map((lbl, idx) => {
    const mn = idx + 1;
    return `
      <button type="button" class="picker-month-btn ${mn === m ? 'selected' : ''}" onclick="selectPickerMonth(${mn})">
        <span>${lbl}</span>
        <span class="month-dot ${active.has(mn) ? '' : 'empty'}"></span>
      </button>`;
  }).join('');
}
function confirmPeriodPicker() {
  const ym = `${state.picker.year}-${String(state.picker.month).padStart(2, '0')}`;
  if (state.picker.target === 'mutasi') { state.mutasi.bulan = ym; renderMutasiScreen(); }
  else { state.laporanBulan = ym; renderLaporan(); }
  closePeriodPicker();
}

// =========================================================================
// 10. TAB 2: HUTANG (SUPPLIER)
// =========================================================================
function renderHutang() {
  const all = getHutangList();
  const belum = all.filter((h) => h.sisa > 0);
  const lunas = all.filter((h) => h.sisa === 0);
  const totalSisa = belum.reduce((s, h) => s + h.sisa, 0);
  const akunMap = getAkunMap();
  const riwayat = state.db.transactions
    .filter((r) => r.refTipe === 'PO' || r.kategori === 'BAYAR_KULAKAN')
    .filter((r) => !state.hutangSearch || `${r.ket} ${r.partner} ${r.refId}`.toLowerCase().includes(state.hutangSearch.toLowerCase()))
    .sort((a, b) => b.tgl.localeCompare(a.tgl) || b.id.localeCompare(a.id));

  const displayList = state.hutangFilter === 'lunas' ? lunas : belum;

  document.getElementById('app-main').innerHTML = `
    <div class="stack">
      ${buildCekSaldoBar()}
      <div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
        <div>
          <div class="label-xs">Total Sisa Hutang</div>
          <div class="kpi-md tabular ${totalSisa > 0 ? 'text-red' : 'text-green'}" style="font-size:20px;">${fmtRp(totalSisa)}</div>
        </div>
        <button type="button" class="btn btn-primary" onclick="openCatatKulakanModal()">+ Catat Kulakan</button>
      </div>

      <div class="filter-row">
        <button type="button" class="filter-chip ${state.hutangFilter === 'belum' ? 'active' : ''}" onclick="state.hutangFilter='belum';renderHutang();">Belum Lunas (${belum.length})</button>
        <button type="button" class="filter-chip ${state.hutangFilter === 'lunas' ? 'active' : ''}" onclick="state.hutangFilter='lunas';renderHutang();">Lunas (${lunas.length})</button>
        <button type="button" class="filter-chip ${state.hutangFilter === 'riwayat' ? 'active' : ''}" onclick="state.hutangFilter='riwayat';renderHutang();">Riwayat Bayar</button>
      </div>

      ${state.hutangFilter === 'riwayat' ? `
        <input type="text" class="input" value="${esc(state.hutangSearch)}" placeholder="Cari supplier atau ID PO..." oninput="state.hutangSearch=this.value;renderHutang();" />
        <div class="card-flush">
          ${riwayat.length === 0 ? '<div class="empty-box">Belum ada riwayat pembayaran kulakan.</div>' : riwayat.map((r) => buildTxRow(r, akunMap)).join('')}
        </div>
      ` : displayList.length === 0 ? '<div class="card empty-box">Tidak ada data pada filter ini.</div>' : displayList.map((h) => {
        const pCls = h.status === 'LUNAS' ? 'pill-green' : (h.status === 'LEWAT TEMPO' ? 'pill-red' : (h.status === 'AMAN' ? 'pill-blue' : 'pill-amber'));
        const pct = h.total > 0 ? Math.min(100, Math.round(((h.dibayar + h.retur) / h.total) * 100)) : 100;
        return `
          <div class="card stack-sm">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
              <div>
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <strong style="font-size:14px;">${esc(h.supplier)}</strong>
                  <span class="pill ${pCls}">${h.status}</span>
                </div>
                <div class="label-xs tabular">${esc(h.id)}${h.noNota ? ` · ${esc(h.noNota)}` : ''} · Tempo ${fmtDateId(h.jatuhTempo)}</div>
              </div>
              <div style="text-align:right;flex-shrink:0;">
                <div class="label-xs">Sisa</div>
                <strong class="tabular ${h.sisa > 0 ? 'text-red' : 'text-green'}" style="font-size:15px;">${fmtRp(h.sisa)}</strong>
              </div>
            </div>
            <div>
              <div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div>
              <div class="label-xs tabular" style="display:flex;justify-content:space-between;margin-top:4px;">
                <span>Tagihan ${fmtRpShort(h.total)}${h.retur > 0 ? ` · Retur ${fmtRpShort(h.retur)}` : ''}</span>
                <span>Dibayar ${fmtRpShort(h.dibayar)} (${pct}%)</span>
              </div>
            </div>
            <div style="display:flex;gap:8px;">
              ${h.sisa > 0 ? `<button type="button" class="btn btn-primary" style="flex:1;" onclick="openBayarPOModal('${esc(h.id)}')">Bayar</button><button type="button" class="btn" onclick="openReturPOModal('${esc(h.id)}')">Retur</button>` : ''}
              <button type="button" class="btn" onclick="openRiwayatPOModal('${esc(h.id)}')">Riwayat</button>
            </div>
          </div>`;
      }).join('')}
    </div>`;
}

function openCatatKulakanModal() {
  const akunOut = getActiveAkun().filter((a) => a.bolehKeluar);
  pushModal('Catat Kulakan Baru', `
    <form class="stack" onsubmit="submitCatatKulakan(event)">
      <div class="field"><label>Nama Supplier</label><input name="supplier" list="dl-suppliers" class="input" required placeholder="Ketik atau pilih supplier" /></div>
      <div class="grid-2">
        <div class="field"><label>No Nota</label><input name="noNota" class="input" placeholder="Opsional" /></div>
        <div class="field"><label>Tipe</label><select name="tipe" class="input"><option value="TEMPO">TEMPO</option><option value="TUNAI">TUNAI</option><option value="KONSINYASI">KONSINYASI</option></select></div>
      </div>
      <div class="field"><label>Total Tagihan (Rp)</label><input name="total" type="number" min="1" required class="input input-lg tabular" placeholder="0" /></div>
      <div class="grid-2">
        <div class="field"><label>Tgl Nota</label><input name="tglNota" type="date" value="${TODAY}" class="input" /></div>
        <div class="field"><label>Jatuh Tempo</label><input name="jatuhTempo" type="date" value="${addDays(TODAY, 14)}" class="input" /></div>
      </div>
      <div class="grid-2">
        <div class="field"><label>Bayar Awal / DP</label><input name="dp" type="number" min="0" value="0" class="input tabular" /></div>
        <div class="field"><label>Akun Bayar</label><select name="akunId" class="input">${akunOut.map((a) => `<option value="${esc(a.id)}">${esc(a.nama)}</option>`).join('')}</select></div>
      </div>
      <div class="field"><label>Catatan</label><input name="catatan" class="input" placeholder="Opsional" /></div>
      <button type="submit" class="btn btn-primary btn-full">Simpan Kulakan</button>
    </form>
  `);
}
function submitCatatKulakan(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const supplier = String(fd.get('supplier') || '').trim();
  if (!supplier || supplier.toLowerCase() === 'umum') return showToast("Isi nama supplier yang jelas, jangan 'Umum'.", 'error');
  const total = Math.round(toNum(fd.get('total')));
  const dp = Math.max(0, Math.round(toNum(fd.get('dp'))));
  if (dp > total) return showToast('DP tidak boleh melebihi total tagihan.', 'error');
  const tglNota = String(fd.get('tglNota') || TODAY);
  const payload = {
    supplier, noNota: String(fd.get('noNota') || '').trim(), tipe: String(fd.get('tipe')),
    total, dp, tglNota, jatuhTempo: String(fd.get('jatuhTempo') || tglNota),
    akunId: String(fd.get('akunId') || ''), catatan: String(fd.get('catatan') || '').trim(),
  };
  runMutation('buatKulakan', payload, () => {
    const id = nextSeqId('PO', state.db.hutangPO);
    state.db.hutangPO.push({ id, tglNota, supplier, noNota: payload.noNota, tipe: payload.tipe, total, retur: 0, jatuhTempo: payload.jatuhTempo, catatan: payload.catatan, returLogs: [] });
    if (dp > 0) state.db.transactions.push({ id: nextDateId('KAS', state.db.transactions, 'id', tglNota), tgl: tglNota, jam: nowJam(), bulan: tglNota.slice(0, 7), arah: 'KELUAR', kategori: 'BAYAR_KULAKAN', akunId: payload.akunId, nominal: dp, refTipe: 'PO', refId: id, ket: `DP ${id}`, partner: supplier });
  }, 'Nota kulakan tersimpan');
}
function openBayarPOModal(id) {
  const po = getHutangList().find((h) => h.id === id);
  if (!po) return;
  const akunOut = getActiveAkun().filter((a) => a.bolehKeluar);
  pushModal(`Bayar Hutang — ${id}`, `
    <form class="stack" onsubmit="submitBayarPO(event,'${esc(id)}')">
      <div class="card" style="background:var(--surface-soft);padding:10px 12px;display:flex;justify-content:space-between;">
        <strong>${esc(po.supplier)}</strong><strong class="text-red tabular">Sisa ${fmtRp(po.sisa)}</strong>
      </div>
      <div class="field"><label>Nominal Bayar (Rp)</label><input name="nominal" type="number" min="1" max="${po.sisa}" value="${po.sisa}" required class="input input-lg tabular" /></div>
      <div class="grid-2">
        <div class="field"><label>Akun</label><select name="akunId" class="input">${akunOut.map((a) => `<option value="${esc(a.id)}">${esc(a.nama)}</option>`).join('')}</select></div>
        <div class="field"><label>Tanggal</label><input name="tgl" type="date" value="${TODAY}" class="input" /></div>
      </div>
      <div class="field"><label>Keterangan</label><input name="ket" class="input" placeholder="Bayar / cicil nota" /></div>
      <button type="submit" class="btn btn-primary btn-full">Simpan Pembayaran</button>
    </form>
  `);
}
function submitBayarPO(e, id) {
  e.preventDefault();
  const po = getHutangList().find((h) => h.id === id);
  const fd = new FormData(e.target);
  const tgl = String(fd.get('tgl') || TODAY);
  const nominal = Math.round(toNum(fd.get('nominal')));
  const akunId = String(fd.get('akunId'));
  const ket = String(fd.get('ket') || `Bayar ${id}`).trim();
  runMutation('bayarKulakan', { idPO: id, nominal, akunId, tgl, ket }, () => {
    state.db.transactions.push({ id: nextDateId('KAS', state.db.transactions, 'id', tgl), tgl, jam: nowJam(), bulan: tgl.slice(0, 7), arah: 'KELUAR', kategori: 'BAYAR_KULAKAN', akunId, nominal, refTipe: 'PO', refId: id, ket, partner: po ? po.supplier : '' });
  }, 'Pembayaran hutang tercatat');
}
function openReturPOModal(id) {
  const po = getHutangList().find((h) => h.id === id);
  if (!po) return;
  pushModal(`Retur Barang — ${id}`, `
    <form class="stack" onsubmit="submitReturPO(event,'${esc(id)}')">
      <div class="field"><label>Potongan Retur (maks ${fmtRp(po.sisa)})</label><input name="nominal" type="number" min="1" max="${po.sisa}" required class="input input-lg tabular" placeholder="0" /></div>
      <div class="field"><label>Alasan</label><input name="alasan" required class="input" placeholder="Barang rusak / kedaluwarsa" /></div>
      <button type="submit" class="btn btn-primary btn-full">Simpan Retur</button>
    </form>
  `);
}
function submitReturPO(e, id) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const nominal = Math.round(toNum(fd.get('nominal')));
  const alasan = String(fd.get('alasan') || '').trim();
  runMutation('returKulakan', { idPO: id, nominal, alasan, tgl: TODAY }, () => {
    const po = state.db.hutangPO.find((h) => h.id === id);
    po.retur = toNum(po.retur) + nominal;
    po.returLogs = po.returLogs || [];
    po.returLogs.push({ tgl: TODAY, nominal, alasan });
  }, 'Potongan retur disimpan');
}
function openRiwayatPOModal(id) {
  const po = getHutangList().find((h) => h.id === id);
  if (!po) return;
  const akunMap = getAkunMap();
  const payments = state.db.transactions.filter((r) => r.refTipe === 'PO' && r.refId === id).sort((a, b) => a.tgl.localeCompare(b.tgl));
  pushModal(`Riwayat — ${id}`, `
    <div class="stack">
      <div class="card" style="background:var(--surface-soft);padding:10px 12px;display:flex;justify-content:space-between;">
        <div><strong>${esc(po.supplier)}</strong><div class="label-xs tabular">Tagihan ${fmtRp(po.total)} · ${fmtDateId(po.tglNota)}</div></div>
        <div style="text-align:right;"><div class="label-xs">Sisa</div><strong class="tabular ${po.sisa > 0 ? 'text-red' : 'text-green'}">${fmtRp(po.sisa)}</strong></div>
      </div>
      ${(po.returLogs || []).map((rt) => `<div class="notice-box amber" style="display:flex;justify-content:space-between;"><span><strong>Retur:</strong> ${esc(rt.alasan)} (${fmtDateId(rt.tgl)})</span><strong class="tabular">-${fmtRp(rt.nominal)}</strong></div>`).join('')}
      <div class="card-flush">
        ${payments.length === 0 ? '<div class="empty-box">Belum ada pembayaran untuk nota ini.</div>' : payments.map((r) => buildTxRow(r, akunMap)).join('')}
      </div>
    </div>
  `);
}

// =========================================================================
// 11. TAB 3: KASBON (PIUTANG PELANGGAN)
// =========================================================================
function renderKasbon() {
  const list = getKasbonList();
  const aktif = list.filter((k) => k.sisa > 0);
  const selesai = list.filter((k) => k.sisa === 0);
  const total = aktif.reduce((s, k) => s + k.sisa, 0);
  const akunMap = getAkunMap();

  const groups = {};
  aktif.forEach((k) => {
    const key = k.pelanggan.toLowerCase();
    if (!groups[key]) groups[key] = { nama: k.pelanggan, total: 0, count: 0, maxUmur: 0 };
    groups[key].total += k.sisa;
    groups[key].count += 1;
    groups[key].maxUmur = Math.max(groups[key].maxUmur, k.umur);
  });
  const grupList = Object.values(groups).sort((a, b) => b.maxUmur - a.maxUmur);

  const riwayat = state.db.transactions
    .filter((r) => r.kategori === 'CICILAN_KASBON')
    .filter((r) => !state.kasbonSearch || `${r.ket} ${r.partner} ${r.refId}`.toLowerCase().includes(state.kasbonSearch.toLowerCase()))
    .sort((a, b) => b.tgl.localeCompare(a.tgl) || b.id.localeCompare(a.id));

  document.getElementById('app-main').innerHTML = `
    <div class="stack">
      ${buildCekSaldoBar()}
      <div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
        <div>
          <div class="label-xs">Total Piutang Aktif</div>
          <div class="kpi-md tabular" style="font-size:20px;">${fmtRp(total)}</div>
        </div>
        <button type="button" class="btn btn-primary" onclick="openCatatKasbonModal('')">+ Catat Kasbon</button>
      </div>

      <div class="filter-row">
        <button type="button" class="filter-chip ${state.kasbonFilter === 'aktif' ? 'active' : ''}" onclick="state.kasbonFilter='aktif';renderKasbon();">Aktif (${grupList.length})</button>
        <button type="button" class="filter-chip ${state.kasbonFilter === 'riwayat' ? 'active' : ''}" onclick="state.kasbonFilter='riwayat';renderKasbon();">Riwayat Cicilan</button>
        <button type="button" class="filter-chip ${state.kasbonFilter === 'selesai' ? 'active' : ''}" onclick="state.kasbonFilter='selesai';renderKasbon();">Selesai / Hapus Buku</button>
      </div>

      ${state.kasbonFilter === 'riwayat' ? `
        <input type="text" class="input" value="${esc(state.kasbonSearch)}" placeholder="Cari pelanggan atau ID kasbon..." oninput="state.kasbonSearch=this.value;renderKasbon();" />
        <div class="card-flush">
          ${riwayat.length === 0 ? '<div class="empty-box">Belum ada cicilan kasbon masuk.</div>' : riwayat.map((r) => buildTxRow(r, akunMap)).join('')}
        </div>
      ` : state.kasbonFilter === 'selesai' ? `
        <div class="card-flush divider-list">
          ${selesai.length === 0 ? '<div class="empty-box">Belum ada kasbon selesai atau hapus buku.</div>' : selesai.map((k) => `
            <div style="padding:12px 14px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <div>
                <strong>${esc(k.pelanggan)}</strong> <span class="pill ${k.hapusBuku > 0 ? 'pill-red' : 'pill-green'}">${k.hapusBuku > 0 ? 'Hapus Buku' : 'Lunas'}</span>
                <div class="label-xs tabular">${esc(k.id)} · ${fmtDateId(k.tgl)} · ${esc(k.catatan || '-')}</div>
              </div>
              <strong class="tabular">${fmtRp(k.nominal)}</strong>
            </div>
          `).join('')}
        </div>
      ` : grupList.length === 0 ? '<div class="card empty-box">Tidak ada kasbon pelanggan aktif.</div>' : grupList.map((g) => {
        const pCls = g.maxUmur > 30 ? 'pill-red' : (g.maxUmur > 7 ? 'pill-amber' : 'pill-green');
        const pTxt = g.maxUmur > 30 ? '>30 hr' : (g.maxUmur > 7 ? '8-30 hr' : '0-7 hr');
        return `
          <div class="card stack-sm">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;">
              <div>
                <div style="display:flex;align-items:center;gap:6px;">
                  <strong style="font-size:14px;">${esc(g.nama)}</strong>
                  <span class="pill ${pCls}">${pTxt}</span>
                </div>
                <div class="label-xs">${g.count} catatan aktif · tertua ${g.maxUmur} hari</div>
              </div>
              <strong class="tabular" style="font-size:15px;">${fmtRp(g.total)}</strong>
            </div>
            <div style="display:flex;gap:8px;">
              <button type="button" class="btn btn-primary" style="flex:1;" onclick="openTerimaCicilanModal('${esc(g.nama)}')">Terima Cicilan</button>
              <button type="button" class="btn" onclick="openRiwayatKasbonModal('${esc(g.nama)}')">Riwayat</button>
            </div>
          </div>`;
      }).join('')}
    </div>`;
}

function openCatatKasbonModal(prefill) {
  pushModal('Catat Kasbon Pelanggan', `
    <form class="stack" onsubmit="submitCatatKasbon(event)">
      <div class="field"><label>Nama Pelanggan</label><input name="pelanggan" list="dl-customers" value="${esc(prefill)}" required class="input" placeholder="Ketik nama (misal: Bu Siti)" /></div>
      <div class="field"><label>Nominal Kasbon (Rp)</label><input name="nominal" type="number" min="1" required class="input input-lg tabular" placeholder="0" /></div>
      <div class="grid-2">
        <div class="field"><label>Tanggal</label><input name="tgl" type="date" value="${TODAY}" class="input" /></div>
        <div class="field"><label>Jatuh Tempo</label><input name="jatuhTempo" type="date" value="${addDays(TODAY, 7)}" class="input" /></div>
      </div>
      <div class="field"><label>Catatan</label><input name="catatan" class="input" placeholder="Opsional" /></div>
      <button type="submit" class="btn btn-primary btn-full">Simpan Kasbon</button>
    </form>
  `);
}
function submitCatatKasbon(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const pelanggan = String(fd.get('pelanggan') || '').trim();
  if (!pelanggan || pelanggan.toLowerCase() === 'umum') return showToast("Isi nama pelanggan yang jelas, jangan 'Umum'.", 'error');
  const payload = {
    pelanggan, nominal: Math.round(toNum(fd.get('nominal'))),
    tgl: String(fd.get('tgl') || TODAY),
    jatuhTempo: String(fd.get('jatuhTempo') || addDays(TODAY, 7)),
    catatan: String(fd.get('catatan') || '').trim(),
  };
  runMutation('buatKasbon', payload, () => {
    state.db.kasbon.push({ id: nextSeqId('KSB', state.db.kasbon), ...payload, hapusBuku: 0, tglHapusBuku: '' });
  }, 'Kasbon berhasil dicatat');
}
function openTerimaCicilanModal(nama) {
  const notas = getKasbonList().filter((k) => k.sisa > 0 && k.pelanggan.toLowerCase() === nama.toLowerCase()).sort((a, b) => a.tgl.localeCompare(b.tgl) || a.id.localeCompare(b.id));
  const total = notas.reduce((s, n) => s + n.sisa, 0);
  pushModal(`Terima Cicilan — ${nama}`, `
    <form class="stack" onsubmit="submitTerimaCicilan(event,'${esc(nama)}')">
      <div class="notice-box">Otomatis memotong catatan terlama lebih dulu: ${notas.map((n) => `<strong>${fmtDateId(n.tgl)}</strong> (${fmtRpShort(n.sisa)})`).join(', ')}.</div>
      <div class="field">
        <label>Nominal Cicilan (Rp)</label>
        <input id="inp-cicil" name="nominal" type="number" min="1" max="${total}" required class="input input-lg tabular" placeholder="0" />
        <div class="nom-chips">
          <button type="button" class="nom-chip" onclick="document.getElementById('inp-cicil').value=${Math.min(50000, total)}">50rb</button>
          <button type="button" class="nom-chip" onclick="document.getElementById('inp-cicil').value=${Math.min(100000, total)}">100rb</button>
          <button type="button" class="nom-chip" onclick="document.getElementById('inp-cicil').value=${total}">Lunas (${fmtRpShort(total)})</button>
        </div>
      </div>
      <div class="grid-2">
        <div class="field"><label>Masuk ke Akun</label><select name="akunId" class="input">${getActiveAkun().map((a) => `<option value="${esc(a.id)}">${esc(a.nama)}</option>`).join('')}</select></div>
        <div class="field"><label>Tanggal</label><input name="tgl" type="date" value="${TODAY}" class="input" /></div>
      </div>
      <button type="submit" class="btn btn-primary btn-full">Simpan Cicilan</button>
    </form>
  `);
}
function submitTerimaCicilan(e, nama) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const nominal = Math.round(toNum(fd.get('nominal')));
  const akunId = String(fd.get('akunId'));
  const tgl = String(fd.get('tgl') || TODAY);
  runMutation('bayarKasbon', { pelanggan: nama, nominal, akunId, tgl }, () => {
    let dana = nominal;
    const notas = getKasbonList().filter((k) => k.sisa > 0 && k.pelanggan.toLowerCase() === nama.toLowerCase()).sort((a, b) => a.tgl.localeCompare(b.tgl) || a.id.localeCompare(b.id));
    notas.forEach((n) => {
      if (dana <= 0) return;
      const potong = Math.min(dana, n.sisa);
      state.db.transactions.push({ id: nextDateId('KAS', state.db.transactions, 'id', tgl), tgl, jam: nowJam(), bulan: tgl.slice(0, 7), arah: 'MASUK', kategori: 'CICILAN_KASBON', akunId, nominal: potong, refTipe: 'KASBON', refId: n.id, ket: `Cicilan ${nama} (${n.id})`, partner: nama });
      dana -= potong;
    });
  }, 'Cicilan kasbon tersimpan');
}
function openRiwayatKasbonModal(nama) {
  const notas = getKasbonList().filter((k) => k.pelanggan.toLowerCase() === nama.toLowerCase());
  const ids = new Set(notas.map((n) => n.id));
  const akunMap = getAkunMap();
  const bayar = state.db.transactions.filter((r) => r.refTipe === 'KASBON' && ids.has(r.refId)).sort((a, b) => b.tgl.localeCompare(a.tgl));
  pushModal(`Riwayat Kasbon — ${nama}`, `
    <div class="stack">
      ${notas.map((n) => `
        <div class="card" style="padding:10px 12px;display:flex;justify-content:space-between;align-items:center;">
          <div><strong>${esc(n.id)}</strong> · <span class="label-xs tabular">${fmtDateId(n.tgl)}</span><div class="label-xs">${esc(n.catatan || '-')}</div></div>
          <div style="text-align:right;">
            <div class="tabular font-bold">${fmtRp(n.sisa)}</div>
            ${n.sisa > 0 ? `<button type="button" style="border:0;background:transparent;color:var(--red);font-size:11px;font-weight:700;padding:0;" onclick="openHapusBukuModal('${esc(n.id)}')">Hapus Buku</button>` : `<span class="pill ${n.hapusBuku > 0 ? 'pill-red' : 'pill-green'}">${n.hapusBuku > 0 ? 'Hapus Buku' : 'Lunas'}</span>`}
          </div>
        </div>
      `).join('')}
      <div class="section-title">Riwayat Pembayaran</div>
      <div class="card-flush">${bayar.length === 0 ? '<div class="empty-box">Belum ada cicilan masuk.</div>' : bayar.map((r) => buildTxRow(r, akunMap)).join('')}</div>
    </div>
  `);
}
function openHapusBukuModal(id) {
  const k = getKasbonList().find((x) => x.id === id);
  if (!k) return;
  pushModal(`Hapus Buku — ${id}`, `
    <form class="stack" onsubmit="submitHapusBuku(event,'${esc(id)}')">
      <div class="notice-box amber">Hapus Buku tidak mengurangi uang di laci/bank. Dipakai bila pelanggan tidak mungkin membayar lagi, agar sisa piutang kembali nol dan tercatat sebagai kerugian non-kas sebesar <strong>${fmtRp(k.sisa)}</strong>.</div>
      <div class="field"><label>Alasan</label><input name="alasan" required class="input" placeholder="Contoh: pelanggan pindah alamat" /></div>
      <div style="display:flex;gap:8px;">
        <button type="button" class="btn" style="flex:1;" onclick="closeTopModal()">Batal</button>
        <button type="submit" class="btn btn-danger-solid" style="flex:1;">Hapus Buku</button>
      </div>
    </form>
  `);
}
function submitHapusBuku(e, id) {
  e.preventDefault();
  const alasan = String(new FormData(e.target).get('alasan') || '').trim();
  runMutation('hapusBukuKasbon', { idKasbon: id, alasan, tgl: TODAY }, () => {
    const target = state.db.kasbon.find((x) => x.id === id);
    const comp = getKasbonList().find((x) => x.id === id);
    if (!target || !comp) return;
    target.hapusBuku = toNum(target.hapusBuku) + comp.sisa;
    target.tglHapusBuku = TODAY;
    target.catatan = [target.catatan, `Hapus buku: ${alasan}`].filter(Boolean).join(' | ');
  }, 'Kasbon ditandai hapus buku');
}

// =========================================================================
// 12. TAB 4: LAPORAN + DRILL-DOWN KATEGORI KLIK
// =========================================================================
function renderLaporan() {
  const seg = `
    <div class="segmented" role="tablist" aria-label="Jenis Laporan">
      <button type="button" class="seg-btn ${state.laporanSub === 'harian' ? 'active' : ''}" onclick="state.laporanSub='harian';renderLaporan();">Harian</button>
      <button type="button" class="seg-btn ${state.laporanSub === 'bulanan' ? 'active' : ''}" onclick="state.laporanSub='bulanan';renderLaporan();">Bulanan</button>
      <button type="button" class="seg-btn ${state.laporanSub === 'tahunan' ? 'active' : ''}" onclick="state.laporanSub='tahunan';renderLaporan();">Tahunan</button>
    </div>`;
  const body = state.laporanSub === 'harian' ? buildLapHarian() : (state.laporanSub === 'bulanan' ? buildLapBulanan() : buildLapTahunan());
  document.getElementById('app-main').innerHTML = `<div class="stack">${seg}${body}</div>`;
}

function buildCatListCard(title, cats, a, totalBase, onClickFn) {
  return `
    <div class="card-flush">
      <div class="card-head"><span>${title}</span><span class="label-xs">Ketuk untuk rincian</span></div>
      ${cats.map((k) => {
        const meta = CAT_META[k];
        const val = a.byKat[k] || 0;
        const cnt = a.countKat[k] || 0;
        const pct = totalBase > 0 ? Math.min(100, Math.round((val / totalBase) * 100)) : 0;
        return `
          <button type="button" class="cat-row" onclick="${onClickFn(k)}">
            <div class="tx-icon" style="background:${meta.bg};width:34px;height:34px;">${svgIcon(meta.icon, 16)}</div>
            <div class="cat-row-body">
              <div class="cat-row-top">
                <div class="cat-row-name truncate">${esc(meta.label)} <span class="pill">${cnt} trx</span></div>
                <div style="display:flex;align-items:center;gap:4px;flex-shrink:0;">
                  <strong class="tabular" style="font-size:13px;">${fmtRp(val)}</strong>
                  <span class="text-muted" style="font-size:16px;line-height:1;">&rsaquo;</span>
                </div>
              </div>
              <div class="cat-bar-track"><div class="cat-bar-fill" style="width:${pct}%;background:${meta.bg};"></div></div>
            </div>
          </button>`;
      }).join('')}
    </div>`;
}

function buildLapHarian() {
  const tgl = state.laporanTgl;
  const rows = state.db.transactions.filter((r) => r.tgl === tgl);
  const a = agregasi(rows);
  const akuns = getActiveAkun();
  return `
    <div class="daily-date-bar">
      <button type="button" class="daily-date-nav" onclick="gantiTglHarian(-1)">&lsaquo;</button>
      <button type="button" class="daily-date-pill" onclick="pilihTglHarian()">
        ${cdFormatLabel(tgl, 'date')} &#9662;
      </button>
      <button type="button" class="daily-date-nav" onclick="gantiTglHarian(1)">&rsaquo;</button>
    </div>
    ${tgl !== cdToYmd(cdTodayObj().y, cdTodayObj().m, cdTodayObj().d)
      ? `<button type="button" class="daily-back-today" onclick="keHariIniLaporan()">Kembali ke Hari Ini</button>`
      : ''}

    <div class="grid-2">
      <button type="button" class="kpi-click in" onclick="openDrillModal({scope:'day',date:'${tgl}',arah:'MASUK',title:'Semua Uang Masuk'})">
        <span class="label-xs" style="color:var(--green-dark);">Total Masuk</span>
        <strong class="kpi-md text-green tabular">${fmtRp(a.totalMasuk)}</strong>
        <span class="kpi-hint" style="color:var(--green-dark);">Lihat rincian &rsaquo;</span>
      </button>
      <button type="button" class="kpi-click out" onclick="openDrillModal({scope:'day',date:'${tgl}',arah:'KELUAR',title:'Semua Uang Keluar'})">
        <span class="label-xs" style="color:var(--red-dark);">Total Keluar</span>
        <strong class="kpi-md text-red tabular">${fmtRp(a.totalKeluar)}</strong>
        <span class="kpi-hint" style="color:var(--red-dark);">Lihat rincian &rsaquo;</span>
      </button>
    </div>

    <div class="card" style="display:flex;justify-content:space-between;align-items:center;padding:12px 14px;">
      <span class="font-bold">Arus Bersih Hari Ini</span>
      <strong class="tabular ${a.surplusBersih >= 0 ? 'text-green' : 'text-red'}" style="font-size:16px;">${fmtRp(a.surplusBersih)}</strong>
    </div>

    ${buildCatListCard('KATEGORI UANG MASUK', CATS_MASUK, a, Math.max(1, a.totalMasuk), (k) => `openDrillModal({scope:'day',date:'${tgl}',kat:'${k}'})`)}
    ${buildCatListCard('KATEGORI UANG KELUAR', CATS_KELUAR, a, Math.max(1, a.totalKeluar), (k) => `openDrillModal({scope:'day',date:'${tgl}',kat:'${k}'})`)}

    <button type="button" class="card" style="display:flex;justify-content:space-between;align-items:center;padding:11px 14px;background:var(--blue-soft);border-color:var(--blue-line);" onclick="openDrillModal({scope:'day',date:'${tgl}',kat:'PINDAH_AKUN'})">
      <span class="font-bold text-blue" style="font-size:12.5px;">Pindah Akun (Netral) · ${a.countKat.PINDAH_AKUN || 0} mutasi</span>
      <strong class="tabular text-blue">${fmtRp(a.transfer)} &rsaquo;</strong>
    </button>

    <div class="stack-sm">
      <div class="section-title">Saldo Per Akun &amp; Tutup Kas</div>
      ${akuns.map((ak) => {
        const s = calcSaldoAkun(ak, tgl);
        const saved = state.db.tutupKas.find((t) => t.tgl === tgl && t.akunId === ak.id);
        const selisih = saved ? toNum(saved.fisik) - s : null;
        return `
          <div class="card stack-sm">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <button type="button" style="border:0;background:transparent;padding:0;text-align:left;" onclick="openMutasiScreen('${esc(ak.id)}')">
                <strong>${esc(ak.nama)}</strong> <span class="text-teal" style="font-size:11px;font-weight:700;">Mutasi &rsaquo;</span>
              </button>
              <strong class="tabular">${fmtRp(s)}</strong>
            </div>
            ${ak.bolehKeluar ? `
              <form style="display:flex;gap:8px;" onsubmit="submitTutupKas(event,'${esc(ak.id)}',${s})">
                <input name="fisik" type="number" min="0" required class="input tabular" placeholder="Hitung uang fisik" value="${saved ? saved.fisik : ''}" />
                <button type="submit" class="btn btn-primary">Tutup Kas</button>
              </form>
              ${selisih !== null ? `<div class="label-xs tabular ${selisih === 0 ? 'text-green' : 'text-red'}">${selisih === 0 ? 'Cocok (Selisih Rp 0)' : `Selisih: ${fmtRp(selisih)}`}</div>` : ''}
            ` : '<div class="label-xs">Akun transit — tidak perlu hitung uang fisik.</div>'}
          </div>`;
      }).join('')}
    </div>`;
}
function submitTutupKas(e, akunId, sistem) {
  e.preventDefault();
  const fisik = Math.round(toNum(new FormData(e.target).get('fisik')));
  runMutation('tutupKasHarian', { tgl: state.laporanTgl, akunId, fisik }, () => {
    const idx = state.db.tutupKas.findIndex((t) => t.tgl === state.laporanTgl && t.akunId === akunId);
    const row = { tgl: state.laporanTgl, akunId, sistem, fisik, selisih: fisik - sistem };
    if (idx >= 0) state.db.tutupKas[idx] = row; else state.db.tutupKas.push(row);
  }, 'Tutup kas tersimpan', { closeModal: false });
}

function buildLapBulanan() {
  const ym = state.laporanBulan;
  const rows = state.db.transactions.filter((r) => r.bulan === ym);
  const a = agregasi(rows);
  const hapusList = state.db.kasbon.filter((k) => k.hapusBuku > 0 && String(k.tglHapusBuku || k.tgl).startsWith(ym));
  const hapusTot = hapusList.reduce((s, k) => s + toNum(k.hapusBuku), 0);

  const dailyMap = {};
  rows.forEach((r) => {
    if (r.kategori === 'PINDAH_AKUN') return;
    if (!dailyMap[r.tgl]) dailyMap[r.tgl] = { tgl: r.tgl, m: 0, k: 0, p: 0 };
    if (r.arah === 'MASUK') dailyMap[r.tgl].m += toNum(r.nominal);
    else { dailyMap[r.tgl].k += toNum(r.nominal); if (r.kategori === 'PRIVE_KAS') dailyMap[r.tgl].p += toNum(r.nominal); }
  });
  const dailyDesc = Object.values(dailyMap).sort((x, y) => y.tgl.localeCompare(x.tgl));
  const dailyAsc = [...dailyDesc].reverse();
  const maxD = Math.max(100000, ...dailyAsc.map((d) => Math.max(d.m, d.k)));
  const hutang7 = getHutangList().filter((h) => h.sisa > 0 && h.lewat >= -7);
  const kasbon30 = getKasbonList().filter((k) => k.sisa > 0 && k.umur > 30);

  return `
    <div class="period-bar card" style="padding:8px 10px;">
      <button type="button" class="period-arrow" onclick="state.laporanBulan=addMonths(state.laporanBulan,-1);renderLaporan();">&lsaquo;</button>
      <button type="button" class="period-pill" onclick="openPeriodPicker('laporan')">
        <span>${fmtMonthYear(ym)}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M7 10l5 5 5-5z"></path></svg>
      </button>
      <button type="button" class="period-arrow" onclick="state.laporanBulan=addMonths(state.laporanBulan,1);renderLaporan();">&rsaquo;</button>
    </div>

    <div class="grid-2">
      <button type="button" class="kpi-click in" onclick="openDrillModal({scope:'month',month:'${ym}',arah:'MASUK',title:'Semua Uang Masuk'})">
        <span class="label-xs" style="color:var(--green-dark);">Total Masuk Murni</span>
        <strong class="kpi-md text-green tabular">${fmtRp(a.totalMasuk)}</strong>
        <span class="kpi-hint" style="color:var(--green-dark);">Lihat rincian &rsaquo;</span>
      </button>
      <button type="button" class="kpi-click out" onclick="openDrillModal({scope:'month',month:'${ym}',arah:'KELUAR',title:'Semua Uang Keluar'})">
        <span class="label-xs" style="color:var(--red-dark);">Total Keluar Murni</span>
        <strong class="kpi-md text-red tabular">${fmtRp(a.totalKeluar)}</strong>
        <span class="kpi-hint" style="color:var(--red-dark);">Lihat rincian &rsaquo;</span>
      </button>
      <div class="card" style="padding:11px 12px;"><div class="label-xs">Surplus Operasional</div><div class="kpi-md tabular ${a.surplusOps >= 0 ? 'text-green' : 'text-red'}">${fmtRp(a.surplusOps)}</div></div>
      <div class="card" style="padding:11px 12px;"><div class="label-xs">Surplus Bersih (stlh Prive)</div><div class="kpi-md tabular ${a.surplusBersih >= 0 ? 'text-green' : 'text-red'}">${fmtRp(a.surplusBersih)}</div></div>
    </div>

    <button type="button" class="card" style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;" onclick="openHapusBukuDrill('${ym}')">
      <span class="label-xs">Kasbon Hapus Buku (Non-Kas)</span>
      <strong class="tabular text-red">${fmtRp(hapusTot)} &rsaquo;</strong>
    </button>

    ${buildCatListCard('RINCIAN KATEGORI UANG MASUK', CATS_MASUK, a, Math.max(1, a.totalMasuk), (k) => `openDrillModal({scope:'month',month:'${ym}',kat:'${k}'})`)}
    ${buildCatListCard('RINCIAN KATEGORI UANG KELUAR', CATS_KELUAR, a, Math.max(1, a.totalKeluar), (k) => `openDrillModal({scope:'month',month:'${ym}',kat:'${k}'})`)}

    <button type="button" class="card" style="display:flex;justify-content:space-between;align-items:center;padding:11px 14px;background:var(--blue-soft);border-color:var(--blue-line);" onclick="openDrillModal({scope:'month',month:'${ym}',kat:'PINDAH_AKUN'})">
      <span class="font-bold text-blue" style="font-size:12.5px;">Pindah Akun (Netral) · ${a.countKat.PINDAH_AKUN || 0} mutasi</span>
      <strong class="tabular text-blue">${fmtRp(a.transfer)} &rsaquo;</strong>
    </button>

    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <span class="section-title">Grafik Arus Kas Harian</span>
        <span class="label-xs"><span class="text-green">■</span> Masuk &nbsp;<span class="text-red">■</span> Keluar</span>
      </div>
      ${dailyAsc.length === 0 ? '<div class="empty-box" style="padding:16px;">Belum ada data.</div>' : `
        <div class="vchart">
          ${dailyAsc.map((d) => `
            <div class="vchart-col">
              <div class="vchart-bars">
                <div class="vbar" style="height:${Math.round((d.m / maxD) * 80)}px;background:var(--green);"></div>
                <div class="vbar" style="height:${Math.round((d.k / maxD) * 80)}px;background:var(--red);"></div>
              </div>
              <span class="vchart-lbl">${d.tgl.slice(8, 10)}</span>
            </div>
          `).join('')}
        </div>`}
    </div>

    ${(hutang7.length > 0 || kasbon30.length > 0) ? `
      <div class="notice-box amber">
        <strong>Perhatian Bulan Ini:</strong>
        ${hutang7.length > 0 ? `<br/>• ${hutang7.length} nota hutang jatuh tempo ≤ 7 hari` : ''}
        ${kasbon30.length > 0 ? `<br/>• ${kasbon30.length} catatan kasbon menunggak > 30 hari` : ''}
      </div>
    ` : ''}

    <div class="card-flush">
      <div class="card-head"><span>REKAP PER HARI (ketuk untuk buka)</span></div>
      <div class="tbl-wrap">
        <table class="rpt tabular">
          <thead><tr><th>Tanggal</th><th class="num">Masuk</th><th class="num">Keluar</th><th class="num">Bersih</th></tr></thead>
          <tbody>
            ${dailyDesc.length === 0 ? '<tr><td colspan="4" class="empty-box">Belum ada transaksi.</td></tr>' : dailyDesc.map((d) => `
              <tr class="clickable" onclick="state.laporanTgl='${d.tgl}';state.laporanSub='harian';renderLaporan();">
                <td><strong>${fmtDateId(d.tgl)}</strong></td>
                <td class="num text-green">${fmtRpShort(d.m)}</td>
                <td class="num text-red">${fmtRpShort(d.k)}</td>
                <td class="num font-bold ${d.m - d.k >= 0 ? 'text-green' : 'text-red'}">${fmtRpShort(d.m - d.k)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>`;
}

function buildLapTahunan() {
  const y = state.laporanTahun;
  const yearRows = state.db.transactions.filter((r) => String(r.bulan).startsWith(y + '-'));
  const ya = agregasi(yearRows);
  const perBulan = [];
  let aktifBln = 0;
  for (let m = 1; m <= 12; m++) {
    const ym = `${y}-${String(m).padStart(2, '0')}`;
    const a = agregasi(yearRows.filter((r) => r.bulan === ym));
    if (a.totalMasuk > 0 || a.totalKeluar > 0) aktifBln++;
    perBulan.push({ ym, lbl: MONTHS_SHORT[m - 1], ...a });
  }
  const totalPrive = ya.byKat.PRIVE_KAS || 0;
  const hapusTot = state.db.kasbon.filter((k) => k.hapusBuku > 0 && String(k.tglHapusBuku || k.tgl).startsWith(y + '-')).reduce((s, k) => s + toNum(k.hapusBuku), 0);
  const maxBar = Math.max(100000, ...perBulan.map((b) => Math.max(b.totalMasuk, b.totalKeluar)));

  return `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
      <button type="button" class="period-arrow" onclick="state.laporanTahun=String(Number(state.laporanTahun)-1);renderLaporan();">&lsaquo;</button>
      <strong style="font-size:16px;" class="tabular">Tahun ${y}</strong>
      <button type="button" class="period-arrow" onclick="state.laporanTahun=String(Number(state.laporanTahun)+1);renderLaporan();">&rsaquo;</button>
    </div>

    <div class="grid-2">
      <div class="card" style="padding:11px 12px;"><div class="label-xs">Total Masuk</div><div class="kpi-md text-green tabular">${fmtRp(ya.totalMasuk)}</div></div>
      <div class="card" style="padding:11px 12px;"><div class="label-xs">Total Keluar</div><div class="kpi-md text-red tabular">${fmtRp(ya.totalKeluar)}</div></div>
      <div class="card" style="padding:11px 12px;"><div class="label-xs">Total Prive</div><div class="kpi-md tabular" style="color:#be123c;">${fmtRp(totalPrive)}</div></div>
      <div class="card" style="padding:11px 12px;"><div class="label-xs">Rata-rata Prive/Bln</div><div class="kpi-md tabular">${fmtRp(aktifBln > 0 ? Math.round(totalPrive / aktifBln) : 0)}</div></div>
      <div class="card" style="padding:11px 12px;"><div class="label-xs">Surplus Operasional</div><div class="kpi-md tabular ${ya.surplusOps >= 0 ? 'text-green' : 'text-red'}">${fmtRp(ya.surplusOps)}</div></div>
      <div class="card" style="padding:11px 12px;"><div class="label-xs">Surplus Bersih</div><div class="kpi-md tabular ${ya.surplusBersih >= 0 ? 'text-green' : 'text-red'}">${fmtRp(ya.surplusBersih)}</div></div>
    </div>

    <div class="card" style="display:flex;justify-content:space-between;padding:10px 14px;">
      <span class="label-xs">Kasbon Hapus Buku (Non-Kas)</span>
      <strong class="tabular text-red">${fmtRp(hapusTot)}</strong>
    </div>

    ${buildCatListCard('KATEGORI MASUK & KELUAR TAHUNAN', [...CATS_MASUK, ...CATS_KELUAR], ya, Math.max(1, ya.totalMasuk, ya.totalKeluar), (k) => `openYearCatDrill('${y}','${k}')`)}

    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <span class="section-title">Tren 12 Bulan</span>
        <span class="label-xs"><span class="text-green">■</span> Masuk &nbsp;<span class="text-red">■</span> Keluar</span>
      </div>
      <div class="vchart-12">
        ${perBulan.map((b) => `
          <div class="vchart-col" style="min-width:0;">
            <div class="vchart-bars">
              <div class="vbar" style="width:5px;height:${Math.round((b.totalMasuk / maxBar) * 80)}px;background:var(--green);"></div>
              <div class="vbar" style="width:5px;height:${Math.round((b.totalKeluar / maxBar) * 80)}px;background:var(--red);"></div>
            </div>
            <span class="vchart-lbl">${b.lbl}</span>
          </div>
        `).join('')}
      </div>
    </div>

    <div class="card-flush">
      <div class="card-head"><span>RINGKASAN JAN–DES (ketuk bulan)</span></div>
      <div class="tbl-wrap">
        <table class="rpt tabular">
          <thead><tr><th>Bulan</th><th class="num">Masuk</th><th class="num">Keluar</th><th class="num">Prive</th><th class="num">Bersih</th></tr></thead>
          <tbody>
            ${perBulan.map((b) => `
              <tr class="clickable" style="${b.totalMasuk === 0 && b.totalKeluar === 0 ? 'color:#94a3b8;' : ''}" onclick="state.laporanBulan='${b.ym}';state.laporanSub='bulanan';renderLaporan();">
                <td><strong>${b.lbl}</strong></td>
                <td class="num text-green">${fmtRpShort(b.totalMasuk)}</td>
                <td class="num text-red">${fmtRpShort(b.totalKeluar)}</td>
                <td class="num">${fmtRpShort(b.byKat.PRIVE_KAS || 0)}</td>
                <td class="num font-bold">${fmtRpShort(b.surplusBersih)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>`;
}

// ---- Drill-Down Modals ----
function openDrillModal(opts) {
  state.drill.akunFilter = 'ALL';
  const build = () => {
    const akunMap = getAkunMap();
    let rows = state.db.transactions.filter((r) => {
      if (opts.scope === 'day' && r.tgl !== opts.date) return false;
      if (opts.scope === 'month' && r.bulan !== opts.month) return false;
      if (opts.kat) return r.kategori === opts.kat;
      if (opts.arah) return r.kategori !== 'PINDAH_AKUN' && r.arah === opts.arah;
      return true;
    });
    if (state.drill.akunFilter !== 'ALL') rows = rows.filter((r) => r.akunId === state.drill.akunFilter);
    const total = rows.reduce((s, r) => s + toNum(r.nominal), 0);
    const title = opts.title || (opts.kat ? CAT_META[opts.kat]?.label || opts.kat : 'Rincian');
    const periodLabel = opts.scope === 'day' ? fmtDateId(opts.date) : fmtMonthYear(opts.month);

    const groups = {};
    rows.forEach((r) => { (groups[r.tgl] = groups[r.tgl] || []).push(r); });
    const dates = Object.keys(groups).sort((a, b) => b.localeCompare(a));

    return {
      title: `${title} · ${periodLabel}`,
      html: `
        <div style="padding:12px 14px;background:var(--surface-soft);border-bottom:1px solid var(--line);">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="pill pill-teal">${rows.length} transaksi</span>
            <strong class="tabular" style="font-size:17px;">${fmtRp(total)}</strong>
          </div>
          <div class="filter-row" style="margin-top:10px;">
            <button type="button" class="filter-chip ${state.drill.akunFilter === 'ALL' ? 'active' : ''}" style="padding:4px 10px;font-size:11px;" onclick="state.drill.akunFilter='ALL';refreshAll();">Semua</button>
            ${getActiveAkun().map((ak) => `<button type="button" class="filter-chip ${state.drill.akunFilter === ak.id ? 'active' : ''}" style="padding:4px 10px;font-size:11px;" onclick="state.drill.akunFilter='${esc(ak.id)}';refreshAll();">${esc(ak.nama.split(' (')[0])}</button>`).join('')}
          </div>
        </div>
        ${dates.length === 0 ? '<div class="empty-box">Tidak ada transaksi pada kategori ini.</div>' : dates.map((tgl) => {
          const items = [...groups[tgl]].reverse();
          const sub = items.reduce((s, r) => s + toNum(r.nominal), 0);
          return `
            <button type="button" class="day-header clickable" onclick="jumpToHarian('${tgl}')">
              <span class="day-title">${fmtDayHeader(tgl)}</span>
              <span class="day-balance-delta tabular">${fmtRp(sub)} &rsaquo;</span>
            </button>
            ${items.map((r) => buildTxRow(r, akunMap)).join('')}
          `;
        }).join('')}
      `,
    };
  };
  const init = build();
  pushModal(init.title, init.html, {
    flush: true,
    onRefresh: (m) => { const u = build(); m.title = u.title; m.html = u.html; },
  });
}
function jumpToHarian(tgl) {
  state.modals = [];
  renderModalStack();
  state.laporanTgl = tgl;
  state.laporanSub = 'harian';
  switchTab('laporan');
}

function openYearCatDrill(year, kat) {
  const meta = CAT_META[kat] || { label: kat };
  const rows = state.db.transactions.filter((r) => String(r.bulan).startsWith(year + '-') && r.kategori === kat);
  const total = rows.reduce((s, r) => s + toNum(r.nominal), 0);
  pushModal(`${meta.label} · ${year}`, `
    <div style="padding:12px 14px;background:var(--surface-soft);border-bottom:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;">
      <span class="pill pill-teal">${rows.length} transaksi</span>
      <strong class="tabular" style="font-size:17px;">${fmtRp(total)}</strong>
    </div>
    <div class="divider-list">
      ${MONTHS_ID.map((mn, i) => {
        const ym = `${year}-${String(i + 1).padStart(2, '0')}`;
        const mRows = rows.filter((r) => r.bulan === ym);
        const sub = mRows.reduce((s, r) => s + toNum(r.nominal), 0);
        return `
          <button type="button" class="cat-row" style="${sub === 0 ? 'opacity:0.45;' : ''}" onclick="openDrillModal({scope:'month',month:'${ym}',kat:'${kat}'})">
            <div style="flex:1;font-weight:700;">${mn} ${year} <span class="pill" style="margin-left:4px;">${mRows.length} trx</span></div>
            <strong class="tabular">${fmtRp(sub)}</strong>
            <span class="text-muted" style="font-size:16px;">&rsaquo;</span>
          </button>`;
      }).join('')}
    </div>
  `, { flush: true });
}

function openHapusBukuDrill(ym) {
  const list = state.db.kasbon.filter((k) => k.hapusBuku > 0 && String(k.tglHapusBuku || k.tgl).startsWith(ym));
  pushModal(`Hapus Buku · ${fmtMonthYear(ym)}`, list.length === 0 ? '<div class="empty-box">Tidak ada kasbon hapus buku pada bulan ini.</div>' : `
    <div class="card-flush divider-list">
      ${list.map((k) => `<div style="padding:12px 14px;display:flex;justify-content:space-between;"><div><strong>${esc(k.pelanggan)}</strong><div class="label-xs">${esc(k.id)} · ${esc(k.catatan)}</div></div><strong class="tabular text-red">${fmtRp(k.hapusBuku)}</strong></div>`).join('')}
    </div>
  `);
}

// =========================================================================
// 13. QUICK INPUT, EDIT, REFUND & HAPUS TRANSAKSI
// =========================================================================
function buildNomChips(id) {
  return `<div class="nom-chips">${[10000, 25000, 50000, 100000, 500000].map((v) => `<button type="button" class="nom-chip tabular" onclick="const el=document.getElementById('${id}');el.value=Math.round((Number(el.value)||0)+${v});">+${fmtRpShort(v)}</button>`).join('')}</div>`;
}

function openQuickInputModal(mode = 'MASUK', preAkun = '') {
  const akuns = getActiveAkun();
  const akunOut = akuns.filter((a) => a.bolehKeluar);
  const fromDef = preAkun || (akuns.find((a) => a.type === 'TRANSIT') || akuns[0])?.id;
  const toDef = (akuns.find((a) => a.id !== fromDef && a.type === 'BANK') || akuns.find((a) => a.id !== fromDef))?.id;

  let formHtml = '';
  if (mode === 'PINDAH') {
    formHtml = `
      <form class="stack" onsubmit="submitQuickPindah(event)">
        <div class="grid-2">
          <div class="field"><label>Dari Akun</label><select name="from" class="input">${akuns.map((a) => `<option value="${esc(a.id)}" ${a.id === fromDef ? 'selected' : ''}>${esc(a.nama)}</option>`).join('')}</select></div>
          <div class="field"><label>Ke Akun</label><select name="to" class="input">${akuns.map((a) => `<option value="${esc(a.id)}" ${a.id === toDef ? 'selected' : ''}>${esc(a.nama)}</option>`).join('')}</select></div>
        </div>
        <div class="field"><label>Nominal (Rp)</label><input id="q-nom" name="nominal" type="number" min="1" required class="input input-lg tabular" placeholder="0" />${buildNomChips('q-nom')}</div>
        <div class="grid-2">
          <div class="field"><label>Potongan Admin / MDR</label><input name="mdr" type="number" min="0" value="0" class="input tabular" /></div>
          <div class="field"><label>Tanggal</label><input name="tgl" type="date" value="${TODAY}" class="input" /></div>
        </div>
        <div class="field"><label>Keterangan</label><input name="ket" class="input" placeholder="Cairkan QRIS ke Bank / Setor Tunai" /></div>
        <button type="submit" class="btn btn-primary btn-full">Simpan Pindah Akun</button>
      </form>`;
  } else {
    const cats = mode === 'MASUK' ? CATS_MASUK : (mode === 'PRIVE' ? ['PRIVE_KAS'] : CATS_KELUAR.filter((k) => k !== 'PRIVE_KAS'));
    const listAkun = mode === 'MASUK' ? akuns : akunOut;
    formHtml = `
      <form class="stack" onsubmit="submitQuickKas(event,'${mode}')">
        <div class="field"><label>Kategori</label><select name="kat" class="input">${cats.map((k) => `<option value="${k}">${esc(CAT_META[k].label)}</option>`).join('')}</select></div>
        <div class="field"><label>Nominal (Rp)</label><input id="q-nom" name="nominal" type="number" min="1" required class="input input-lg tabular" placeholder="0" />${buildNomChips('q-nom')}</div>
        <div class="grid-2">
          <div class="field"><label>Akun</label><select name="akunId" class="input">${listAkun.map((a) => `<option value="${esc(a.id)}" ${a.id === preAkun ? 'selected' : ''}>${esc(a.nama)}</option>`).join('')}</select></div>
          <div class="field"><label>Tanggal</label><input name="tgl" type="date" value="${TODAY}" class="input" /></div>
        </div>
        <div class="field"><label>Keterangan</label><input name="ket" class="input" placeholder="Opsional" /></div>
        <button type="submit" class="btn btn-primary btn-full">Simpan Transaksi</button>
      </form>`;
  }

  const tabs = `
    <div class="segmented cols-4" style="margin-bottom:12px;">
  <button type="button" class="seg-btn ${mode === 'MASUK' ? 'active' : ''}" onclick="closeTopModal();openQuickInputModal('MASUK','${esc(preAkun)}')">Masuk</button>
  <button type="button" class="seg-btn ${mode === 'KELUAR' ? 'active' : ''}" onclick="closeTopModal();openQuickInputModal('KELUAR','${esc(preAkun)}')">Keluar</button>
  <button type="button" class="seg-btn ${mode === 'PRIVE' ? 'active' : ''}" onclick="closeTopModal();openQuickInputModal('PRIVE','${esc(preAkun)}')">Prive</button>
  <button type="button" class="seg-btn ${mode === 'PINDAH' ? 'active' : ''}" onclick="closeTopModal();openQuickInputModal('PINDAH','${esc(preAkun)}')">Pindah</button>
</div>`;

  pushModal('Catat Transaksi', tabs + formHtml);
}

function submitQuickKas(e, mode) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const tgl = String(fd.get('tgl') || TODAY);
  const payload = {
    tgl, kategori: String(fd.get('kat')), akunId: String(fd.get('akunId')),
    nominal: Math.round(toNum(fd.get('nominal'))), ket: String(fd.get('ket') || '').trim(),
  };
  runMutation('catatKas', payload, () => {
    state.db.transactions.push({
      id: nextDateId('KAS', state.db.transactions, 'id', tgl), tgl, jam: nowJam(), bulan: tgl.slice(0, 7),
      arah: mode === 'MASUK' ? 'MASUK' : 'KELUAR', kategori: payload.kategori,
      akunId: payload.akunId, nominal: payload.nominal,
      refTipe: 'MANUAL', refId: '', ket: payload.ket, partner: '',
    });
  }, 'Transaksi tersimpan');
}

function submitQuickPindah(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const from = String(fd.get('from')), to = String(fd.get('to'));
  const nominal = Math.round(toNum(fd.get('nominal'))), mdr = Math.max(0, Math.round(toNum(fd.get('mdr'))));
  const tgl = String(fd.get('tgl') || TODAY), ket = String(fd.get('ket') || 'Pindah antar akun').trim();
  if (from === to) return showToast('Akun asal & tujuan tidak boleh sama.', 'error');
  if (mdr >= nominal) return showToast('Potongan MDR tidak boleh melebihi nominal.', 'error');
  runMutation('pindahAkun', { from, to, nominal, mdr, tgl, ket }, () => {
    const map = getAkunMap();
    const refId = nextDateId('TRF', state.db.transactions, 'refId', tgl);
    const jam = nowJam();
    state.db.transactions.push({ id: nextDateId('KAS', state.db.transactions, 'id', tgl), tgl, jam, bulan: tgl.slice(0, 7), arah: 'KELUAR', kategori: 'PINDAH_AKUN', akunId: from, nominal, refTipe: 'TRANSFER', refId, ket, partner: map[to]?.nama || to });
    state.db.transactions.push({ id: nextDateId('KAS', state.db.transactions, 'id', tgl), tgl, jam, bulan: tgl.slice(0, 7), arah: 'MASUK', kategori: 'PINDAH_AKUN', akunId: to, nominal, refTipe: 'TRANSFER', refId, ket, partner: map[from]?.nama || from });
    if (mdr > 0) state.db.transactions.push({ id: nextDateId('KAS', state.db.transactions, 'id', tgl), tgl, jam, bulan: tgl.slice(0, 7), arah: 'KELUAR', kategori: 'BIAYA_OPR', akunId: to, nominal: mdr, refTipe: 'MDR_TRANSFER', refId, ket: `Potongan MDR (${refId})`, partner: '' });
  }, 'Pindah akun berhasil dicatat');
}

function openTxDetailModal(id) {
  const r = state.db.transactions.find((x) => x.id === id);
  if (!r) return;
  const meta = CAT_META[r.kategori] || { label: r.kategori };
  const akun = getAkunMap()[r.akunId];
  pushModal('Detail Transaksi', `
    <div class="stack">
      <div class="card" style="background:var(--surface-soft);">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong>${esc(meta.label)}</strong>
          <strong class="tabular ${r.arah === 'MASUK' ? 'text-green' : 'text-red'}" style="font-size:17px;">${fmtRp(r.arah === 'MASUK' ? r.nominal : -r.nominal)}</strong>
        </div>
        <div class="label-xs" style="margin-top:6px;line-height:1.6;">
          <div>Akun: <strong>${esc(akun ? akun.nama : r.akunId)}</strong></div>
          <div>Tanggal: ${fmtDateId(r.tgl)} · ${esc(r.jam || '00:00')}</div>
          <div>Keterangan: ${esc(r.ket || '-')}</div>
          ${r.partner ? `<div>Terkait: ${esc(r.partner)}</div>` : ''}
        </div>
      </div>
      <div class="grid-3">
        <button type="button" class="btn btn-primary" onclick="openEditTxModal('${esc(r.id)}')">Edit</button>
        <button type="button" class="btn btn-blue" onclick="openRefundTxModal('${esc(r.id)}')">Refund</button>
        <button type="button" class="btn btn-danger" onclick="openDeleteTxModal('${esc(r.id)}')">Hapus</button>
      </div>
    </div>
  `);
}

function openEditTxModal(id) {
  const r = state.db.transactions.find((x) => x.id === id);
  if (!r) return;
  const isTrf = r.refTipe === 'TRANSFER';
  const akunList = getActiveAkun().filter((a) => r.arah !== 'KELUAR' || a.bolehKeluar || a.id === r.akunId);
  const linkedMdr = isTrf ? state.db.transactions.find((x) => x.refTipe === 'MDR_TRANSFER' && x.refId === r.refId) : null;
  replaceTopModal('Edit Transaksi', `
    <form class="stack" onsubmit="submitEditTx(event,'${esc(id)}')">
      ${isTrf ? '<div class="notice-box">Mengubah nominal/tanggal akan menyinkronkan kedua akun pasangan secara otomatis.</div>' : ''}
      <div class="field"><label>Nominal (Rp)</label><input name="nominal" type="number" min="1" required value="${toNum(r.nominal)}" class="input input-lg tabular" /></div>
      ${isTrf ? `<div class="field"><label>Potongan MDR (Rp)</label><input name="mdr" type="number" min="0" value="${linkedMdr ? toNum(linkedMdr.nominal) : 0}" class="input tabular" /></div>` : ''}
      <div class="grid-2">
        <div class="field"><label>Tanggal</label><input name="tgl" type="date" required value="${esc(r.tgl)}" class="input" /></div>
        <div class="field"><label>Akun</label><select name="akunId" class="input" ${isTrf ? 'disabled' : ''}>${akunList.map((a) => `<option value="${esc(a.id)}" ${a.id === r.akunId ? 'selected' : ''}>${esc(a.nama)}</option>`).join('')}</select></div>
      </div>
      <div class="field"><label>Keterangan</label><input name="ket" value="${esc(r.ket || '')}" class="input" /></div>
      <div style="display:flex;gap:8px;">
        <button type="button" class="btn" style="flex:1;" onclick="closeTopModal()">Batal</button>
        <button type="submit" class="btn btn-primary" style="flex:1;">Simpan</button>
      </div>
    </form>
  `);
}
function submitEditTx(e, id) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const nominal = Math.round(toNum(fd.get('nominal')));
  const tgl = String(fd.get('tgl') || TODAY);
  const ket = String(fd.get('ket') || '').trim();
  const akunId = fd.get('akunId') ? String(fd.get('akunId')) : '';
  const mdr = Math.max(0, Math.round(toNum(fd.get('mdr'))));
  runMutation('editTransaksi', { id, nominal, tgl, ket, akunId, mdr }, () => {
    const target = state.db.transactions.find((x) => x.id === id);
    if (!target) return;
    if (target.refTipe === 'TRANSFER' && target.refId) {
      state.db.transactions.forEach((x) => {
        if (x.refTipe === 'TRANSFER' && x.refId === target.refId) { x.nominal = nominal; x.tgl = tgl; x.bulan = tgl.slice(0, 7); x.ket = ket; }
      });
      const mdrIdx = state.db.transactions.findIndex((x) => x.refTipe === 'MDR_TRANSFER' && x.refId === target.refId);
      if (mdrIdx >= 0) {
        if (mdr > 0) { state.db.transactions[mdrIdx].nominal = mdr; state.db.transactions[mdrIdx].tgl = tgl; state.db.transactions[mdrIdx].bulan = tgl.slice(0, 7); }
        else state.db.transactions.splice(mdrIdx, 1);
      }
    } else {
      target.nominal = nominal; target.tgl = tgl; target.bulan = tgl.slice(0, 7); target.ket = ket;
      if (akunId) target.akunId = akunId;
    }
  }, 'Perubahan disimpan');
}

function openRefundTxModal(id) {
  const r = state.db.transactions.find((x) => x.id === id);
  if (!r) return;
  const isOut = r.arah === 'MASUK';
  const kat = isOut ? 'REFUND_JUAL' : 'REFUND_BELI';
  const listAkun = isOut ? getActiveAkun().filter((a) => a.bolehKeluar) : getActiveAkun();
  replaceTopModal('Catat Refund', `
    <form class="stack" onsubmit="submitRefundTx(event,'${esc(id)}','${kat}')">
      <div class="notice-box amber">Refund dicatat terpisah sebagai ${isOut ? 'uang keluar ke pembeli' : 'uang masuk dari supplier'} agar catatan asli tetap rapi.</div>
      <div class="field"><label>Nominal Refund (Rp)</label><input name="nominal" type="number" min="1" max="${toNum(r.nominal)}" value="${toNum(r.nominal)}" required class="input input-lg tabular" /></div>
      <div class="grid-2">
        <div class="field"><label>Akun</label><select name="akunId" class="input">${listAkun.map((a) => `<option value="${esc(a.id)}">${esc(a.nama)}</option>`).join('')}</select></div>
        <div class="field"><label>Tanggal</label><input name="tgl" type="date" value="${TODAY}" class="input" /></div>
      </div>
      <div class="field"><label>Alasan</label><input name="alasan" required class="input" placeholder="Contoh: barang rusak" /></div>
      <button type="submit" class="btn btn-primary btn-full">Simpan Refund</button>
    </form>
  `);
}
function submitRefundTx(e, id, kat) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const tgl = String(fd.get('tgl') || TODAY);
  const payload = {
    origId: id, kat, nominal: Math.round(toNum(fd.get('nominal'))),
    akunId: String(fd.get('akunId')), tgl, alasan: String(fd.get('alasan') || '').trim(),
  };
  runMutation('refundTransaksi', payload, () => {
    const orig = state.db.transactions.find((x) => x.id === id);
    state.db.transactions.push({
      id: nextDateId('KAS', state.db.transactions, 'id', tgl), tgl, jam: nowJam(), bulan: tgl.slice(0, 7),
      arah: kat === 'REFUND_BELI' ? 'MASUK' : 'KELUAR', kategori: kat,
      akunId: payload.akunId, nominal: payload.nominal,
      refTipe: orig && orig.refTipe === 'PO' ? 'PO' : 'MANUAL',
      refId: orig && orig.refTipe === 'PO' ? orig.refId : id,
      ket: `Refund: ${payload.alasan}`, partner: orig ? orig.partner : '',
    });
  }, 'Refund tercatat');
}

function openDeleteTxModal(id) {
  const r = state.db.transactions.find((x) => x.id === id);
  if (!r) return;
  replaceTopModal('Hapus Transaksi', `
    <div class="stack">
      <p style="margin:0;">Hapus transaksi <strong>${esc(CAT_META[r.kategori]?.label || r.kategori)}</strong> sebesar <strong>${fmtRp(r.nominal)}</strong>?</p>
      ${r.refTipe === 'TRANSFER' ? '<div class="notice-box">Pasangan pindah akun &amp; potongan MDR terkait juga akan ikut dihapus.</div>' : ''}
      <div style="display:flex;gap:8px;">
        <button type="button" class="btn" style="flex:1;" onclick="closeTopModal()">Batal</button>
        <button type="button" class="btn btn-danger-solid" style="flex:1;" onclick="confirmDeleteTx('${esc(id)}')">Ya, Hapus</button>
      </div>
    </div>
  `);
}
function confirmDeleteTx(id) {
  runMutation('hapusTransaksi', { id }, () => {
    const t = state.db.transactions.find((x) => x.id === id);
    if (!t) return;
    if (t.refTipe === 'TRANSFER' && t.refId) state.db.transactions = state.db.transactions.filter((x) => !((x.refTipe === 'TRANSFER' || x.refTipe === 'MDR_TRANSFER') && x.refId === t.refId));
    else state.db.transactions = state.db.transactions.filter((x) => x.id !== id);
  }, 'Transaksi dihapus');
}

// =========================================================================
// 14. PENGATURAN & KELOLA AKUN
// =========================================================================
function openSettingsModal() {
  const buildHtml = () => {
    const cfg = getConfig();
    const appVer = (document.querySelector('script[src*="app.js"]')?.src.match(/[?&]v=([^&#]+)/) || [])[1] || 'dev';
    return `
      <div class="stack">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <strong style="font-size:13px;">Kelola &amp; Edit Akun</strong>
        <button type="button" class="btn btn-primary btn-sm" onclick="openEditAkunModal('')">+ Tambah Akun</button>
        <div style="text-align:center;font-size:11px;color:#94a3b8;padding:4px 0 8px;">Versi ${esc(appVer)}</div>
      </div>;
      <div class="card-flush divider-list">
        ${state.db.accounts.map((a) => `
          <div style="padding:10px 12px;display:flex;justify-content:space-between;align-items:center;gap:8px;${a.aktif === false ? 'opacity:0.6;' : ''}">
            <div style="min-width:0;">
              <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;">
                <strong class="truncate">${esc(a.nama)}</strong>
                <span class="pill">${esc(a.type)}</span>
                ${a.aktif === false ? '<span class="pill pill-red">Nonaktif</span>' : ''}
              </div>
              <div class="label-xs">${a.bolehKeluar ? 'Boleh bayar langsung' : 'Akun transit (cairkan via pindah)'}</div>
            </div>
            <button type="button" class="btn btn-sm" onclick="openEditAkunModal('${esc(a.id)}')">Edit</button>
          </div>
        `).join('')}
      </div>

      <form class="stack" onsubmit="submitSettings(event)" style="border-top:1px solid var(--line);padding-top:12px;">
        <strong style="font-size:13px;">Koneksi Mode Live (Opsional)</strong>
        <div class="grid-2">
          <label class="card" style="padding:8px 10px;display:flex;align-items:center;gap:6px;"><input type="radio" name="mode" value="demo" ${cfg.mode === 'demo' ? 'checked' : ''} /> <span>Mode Demo</span></label>
          <label class="card" style="padding:8px 10px;display:flex;align-items:center;gap:6px;"><input type="radio" name="mode" value="live" ${cfg.mode === 'live' ? 'checked' : ''} /> <span>Mode Live</span></label>
        </div>
        <div class="field"><label>URL Web App Google Apps Script</label><input name="gasUrl" type="url" value="${esc(cfg.gasUrl)}" class="input" placeholder="https://script.google.com/macros/s/.../exec" /></div>
        <div class="field"><label>API Token</label><input name="apiToken" type="password" value="${esc(cfg.apiToken)}" class="input" placeholder="API_TOKEN" /></div>
        <button type="submit" class="btn btn-slate btn-full">Simpan Pengaturan</button>
      </form>

      <div class="grid-2" style="border-top:1px solid var(--line);padding-top:12px;">
        <button type="button" class="btn" onclick="resetDemoData()">Reset Data Contoh</button>
        <button type="button" class="btn btn-danger" onclick="clearAllData()">Mulai Kosong</button>
      </div>
    </div>`;
  };

  pushModal('Pengaturan', buildHtml(), {
    onRefresh: (m) => { m.html = buildHtml(); },
  });
}

function openEditAkunModal(id) {
  const isEdit = !!id;
  const a = isEdit ? state.db.accounts.find((x) => x.id === id) : null;
  const txCount = isEdit ? state.db.transactions.filter((r) => r.akunId === id).length : 0;
  const others = state.db.accounts.filter((x) => x.id !== id);
  pushModal(isEdit ? `Edit Akun — ${id}` : 'Tambah Akun Baru', `
    <form class="stack" onsubmit="submitFormAkun(event,'${esc(id || '')}')">
      <div class="field"><label>Nama Akun</label><input name="nama" required value="${esc(a ? a.nama : '')}" class="input" placeholder="Contoh: GoPay Toko" /></div>
      <div class="grid-2">
        <div class="field"><label>Tipe</label><select name="type" class="input"><option value="TUNAI" ${a && a.type === 'TUNAI' ? 'selected' : ''}>TUNAI</option><option value="TRANSIT" ${a && a.type === 'TRANSIT' ? 'selected' : ''}>TRANSIT</option><option value="BANK" ${!a || a.type === 'BANK' ? 'selected' : ''}>BANK</option><option value="EWALLET" ${a && a.type === 'EWALLET' ? 'selected' : ''}>EWALLET</option></select></div>
        <div class="field"><label>Status</label><select name="aktif" class="input"><option value="true" ${!a || a.aktif !== false ? 'selected' : ''}>Aktif</option><option value="false" ${a && a.aktif === false ? 'selected' : ''}>Nonaktif</option></select></div>
      </div>
      <div class="field"><label>Tujuan Pencairan Otomatis</label><select name="autoSettleKe" class="input"><option value="">— Tidak ada —</option>${others.map((o) => `<option value="${esc(o.id)}" ${a && a.autoSettleKe === o.id ? 'selected' : ''}>${esc(o.nama)}</option>`).join('')}</select></div>
      <label class="card" style="padding:10px;display:flex;align-items:center;gap:8px;background:var(--surface-soft);"><input name="bolehKeluar" type="checkbox" ${!a || a.bolehKeluar !== false ? 'checked' : ''} /> <span style="font-size:12px;"><strong>Boleh dipakai langsung untuk bayar/pengeluaran</strong></span></label>
      <div class="grid-2">
        <div class="field"><label>Saldo Awal (Rp)</label><input name="saldoAwal" type="number" min="0" value="${a ? toNum(a.saldoAwal) : 0}" class="input tabular" /></div>
        <div class="field"><label>Tgl Saldo Awal</label><input name="tglSaldoAwal" type="date" value="${esc(a ? a.tglSaldoAwal : TODAY)}" class="input" /></div>
      </div>
      ${isEdit && txCount > 0 ? `<div class="notice-box amber">Akun ini memiliki ${txCount} transaksi. Mengubah saldo awal akan menggeser seluruh saldo berjalan.</div>` : ''}
      <button type="submit" class="btn btn-primary btn-full">${isEdit ? 'Simpan Perubahan' : 'Tambah Akun'}</button>
      ${isEdit && txCount === 0 ? `<button type="button" class="btn btn-danger btn-full" onclick="deleteAkun('${esc(id)}')">Hapus Akun</button>` : ''}
    </form>
  `);
}
function submitFormAkun(e, id) {
  e.preventDefault();
  const btn = e.submitter || e.target.querySelector('button[type="submit"]');
  const fd = new FormData(e.target);
  const obj = {
    nama: String(fd.get('nama') || '').trim(),
    type: String(fd.get('type')),
    aktif: fd.get('aktif') === 'true',
    autoSettleKe: String(fd.get('autoSettleKe') || ''),
    bolehKeluar: fd.get('bolehKeluar') === 'on',
    saldoAwal: Math.max(0, Math.round(toNum(fd.get('saldoAwal')))),
    tglSaldoAwal: String(fd.get('tglSaldoAwal') || TODAY),
  };
  runMutation('simpanAkun', { id: id || '', ...obj }, () => {
    if (id) {
      const target = state.db.accounts.find((x) => x.id === id);
      if (target) Object.assign(target, obj);
    } else {
      state.db.accounts.push({ id: nextSeqId('AKN', state.db.accounts, 2), ...obj });
    }
  }, id ? 'Akun diperbarui' : 'Akun ditambahkan', { submitBtn: btn });
}
function deleteAkun(id) {
  runMutation('hapusAkun', { id }, () => {
    state.db.accounts = state.db.accounts.filter((x) => x.id !== id);
  }, 'Akun dihapus');
}
async function submitSettings(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const mode = fd.get('mode') === 'live' ? 'live' : 'demo';
  const nextCfg = {
    mode,
    gasUrl: String(fd.get('gasUrl') || '').trim(),
    apiToken: String(fd.get('apiToken') || '').trim(),
  };
  if (mode === 'live') {
    try {
      setHeaderBusy(true);
      const db = await callLive('getFullDB', {}, nextCfg);
      saveConfig(nextCfg);
      state.db = db;
      saveLiveCache();
      updateDatalists();
      showToast('Terhubung ke Google Sheets!');
    } catch (err) {
      return showToast(err.message, 'error');
    } finally {
      setHeaderBusy(false);
    }
  } else {
    saveConfig(nextCfg);
    state.db = loadDB();
    updateDatalists();
    showToast('Mode Demo aktif');
  }
  closeTopModal();
  refreshAll();
}

function resetDemoData() {
  if (isLive()) return showToast('Tidak tersedia di Mode Live demi keamanan data Sheets.', 'error');
  state.db = createDemoDB(); updateDatalists(); state.modals = []; renderModalStack(); showToast('Data contoh dikembalikan'); refreshAll();
}

function clearAllData() {
  if (isLive()) return showToast('Kosongkan baris langsung di Google Sheets jika perlu.', 'error');
  state.db = createEmptyDB(); saveDB(); state.modals = []; renderModalStack(); showToast('Semua data dikosongkan'); refreshAll();
}

// =========================================================================
// 15. BOOT & GLOBAL EVENTS
// =========================================================================
document.addEventListener('click', (e) => {
  const menu = document.getElementById('mutasi-menu');
  if (menu && !menu.classList.contains('hidden') && !e.target.closest('#mutasi-menu')) menu.classList.add('hidden');
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const cdModal = document.getElementById('customDateModal');
    if (cdModal && cdModal.classList.contains('show')) closeLayeredPicker();
    else if (!document.getElementById('picker-backdrop').classList.contains('hidden')) closePeriodPicker();
    else if (state.modals.length > 0) closeTopModal();
    else if (state.mutasi.open) closeMutasiScreen();
  }
});
window.addEventListener('DOMContentLoaded', () => {
  document.getElementById('header-date').textContent = `${fmtDayHeader(TODAY)} ${TODAY.slice(0, 4)}`;
  state.db = loadDB();
  updateDatalists();
  updateModeBadge();
  renderNav();
  renderCurrentTab();
  if (isLive()) syncFromLive(true);
});

/* ===== DATE / PERIOD PICKER 3 LAPIS (TAHUN -> BULAN -> TANGGAL) ===== */
const CD_BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];
const CD_BULAN_PDK = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
];
const CD_HARI_PDK = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const CD_HARI_HDR = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

const cdState = {
  mode: 'date',     // 'date' atau 'month'
  layer: 'day',     // 'day' | 'month' | 'year'
  y: 2026,
  m: 12,            // 1..12
  d: 24,            // 1..31
  yearStart: 2020,
  onSelect: null
};

function cdTodayObj() {
  const n = new Date();
  return { y: n.getFullYear(), m: n.getMonth() + 1, d: n.getDate() };
}

function cdDaysInMonth(y, m) {
  return new Date(y, m, 0).getDate();
}

function cdParseValue(val, mode) {
  const t = cdTodayObj();
  if (!val) return t;
  const s = String(val).trim();
  if (mode === 'month' && /^\d{4}-\d{2}/.test(s)) {
    return { y: Number(s.slice(0, 4)), m: Number(s.slice(5, 7)), d: 1 };
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    return {
      y: Number(s.slice(0, 4)),
      m: Number(s.slice(5, 7)),
      d: Number(s.slice(8, 10))
    };
  }
  return t;
}

function cdToYmd(y, m, d) {
  return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
}

function cdToYm(y, m) {
  return y + '-' + String(m).padStart(2, '0');
}

function cdFormatLabel(val, mode) {
  if (!val) return mode === 'month' ? 'Pilih Bulan' : 'Pilih Tanggal';
  const p = cdParseValue(val, mode);
  if (mode === 'month') return CD_BULAN[p.m - 1] + ' ' + p.y;
  const dow = new Date(p.y, p.m - 1, p.d).getDay();
  return CD_HARI_PDK[dow] + ', ' + p.d + ' ' + CD_BULAN_PDK[p.m - 1] + ' ' + p.y;
}

function openLayeredPicker(opts) {
  cdState.mode = opts.mode || 'date';
  cdState.layer = cdState.mode === 'month' ? 'month' : 'day';
  const p = cdParseValue(opts.value, cdState.mode);
  cdState.y = p.y;
  cdState.m = p.m;
  cdState.d = Math.min(p.d, cdDaysInMonth(p.y, p.m));
  cdState.yearStart = cdState.y - 6;
  cdState.onSelect = typeof opts.onSelect === 'function' ? opts.onSelect : null;

  document.getElementById('cdHeaderLabel').textContent =
    cdState.mode === 'month' ? 'Pilih Periode' : 'Pilih Tanggal';
  document.getElementById('cdQuickBtn').textContent =
    cdState.mode === 'month' ? 'Bulan Ini' : 'Hari Ini';

  renderLayeredPicker();
  document.getElementById('customDateModal').classList.add('show');
}

function closeLayeredPicker() {
  document.getElementById('customDateModal').classList.remove('show');
}

function confirmLayeredPicker() {
  const result = cdState.mode === 'month'
    ? cdToYm(cdState.y, cdState.m)
    : cdToYmd(cdState.y, cdState.m, cdState.d);
  closeLayeredPicker();
  if (cdState.onSelect) cdState.onSelect(result);
}

function cdZoomOut() {
  if (cdState.layer === 'day') cdState.layer = 'month';
  else if (cdState.layer === 'month') {
    cdState.yearStart = cdState.y - 6;
    cdState.layer = 'year';
  }
  renderLayeredPicker();
}

function cdStepNav(step) {
  if (cdState.layer === 'day') {
    cdState.m += step;
    if (cdState.m < 1) { cdState.m = 12; cdState.y -= 1; }
    if (cdState.m > 12) { cdState.m = 1; cdState.y += 1; }
    cdState.d = Math.min(cdState.d, cdDaysInMonth(cdState.y, cdState.m));
  } else if (cdState.layer === 'month') {
    cdState.y += step;
    cdState.d = Math.min(cdState.d, cdDaysInMonth(cdState.y, cdState.m));
  } else {
    cdState.yearStart += step * 12;
  }
  renderLayeredPicker();
}

function cdJumpToday() {
  const t = cdTodayObj();
  cdState.y = t.y;
  cdState.m = t.m;
  cdState.d = t.d;
  cdState.layer = cdState.mode === 'month' ? 'month' : 'day';
  renderLayeredPicker();
}

function cdPickYear(y) {
  cdState.y = y;
  cdState.d = Math.min(cdState.d, cdDaysInMonth(cdState.y, cdState.m));
  cdState.layer = 'month';
  renderLayeredPicker();
}

function cdPickMonth(m) {
  cdState.m = m;
  cdState.d = Math.min(cdState.d, cdDaysInMonth(cdState.y, cdState.m));
  if (cdState.mode === 'date') cdState.layer = 'day';
  renderLayeredPicker();
}

function cdPickDay(d) {
  cdState.d = d;
  renderLayeredPicker();
}

function renderLayeredPicker() {
  const hdrVal = document.getElementById('cdHeaderValue');
  const layerBtn = document.getElementById('cdLayerBtn');
  const box = document.getElementById('cdGridContainer');
  const t = cdTodayObj();

  hdrVal.textContent = cdState.mode === 'month'
    ? CD_BULAN[cdState.m - 1] + ' ' + cdState.y
    : cdFormatLabel(cdToYmd(cdState.y, cdState.m, cdState.d), 'date');

  if (cdState.layer === 'day') {
    layerBtn.disabled = false;
    layerBtn.innerHTML = CD_BULAN[cdState.m - 1] + ' ' + cdState.y + ' &#9662;';

    const firstDow = (new Date(cdState.y, cdState.m - 1, 1).getDay() + 6) % 7;
    const totalDays = cdDaysInMonth(cdState.y, cdState.m);

    let html = '<div class="cd-weekdays">';
    CD_HARI_HDR.forEach(function (h) { html += '<div>' + h + '</div>'; });
    html += '</div><div class="cd-grid-day">';

    for (let i = 0; i < firstDow; i++) html += '<div></div>';
    for (let d = 1; d <= totalDays; d++) {
      const cls = ['cd-cell'];
      if (cdState.y === t.y && cdState.m === t.m && d === t.d) cls.push('today');
      if (d === cdState.d) cls.push('selected');
      html += '<button type="button" class="' + cls.join(' ') + '" onclick="cdPickDay(' + d + ')">' + d + '</button>';
    }
    html += '</div>';
    box.innerHTML = html;
  } else if (cdState.layer === 'month') {
    layerBtn.disabled = false;
    layerBtn.innerHTML = cdState.y + ' &#9662;';

    let html = '<div class="cd-grid-3x4">';
    for (let m = 1; m <= 12; m++) {
      const cls = ['cd-cell'];
      if (cdState.y === t.y && m === t.m) cls.push('today');
      if (m === cdState.m) cls.push('selected');
      html += '<button type="button" class="' + cls.join(' ') + '" onclick="cdPickMonth(' + m + ')">' + CD_BULAN_PDK[m - 1] + '</button>';
    }
    html += '</div>';
    box.innerHTML = html;
  } else {
    layerBtn.disabled = true;
    layerBtn.textContent = cdState.yearStart + ' – ' + (cdState.yearStart + 11);

    let html = '<div class="cd-grid-3x4">';
    for (let y = cdState.yearStart; y < cdState.yearStart + 12; y++) {
      const cls = ['cd-cell'];
      if (y === t.y) cls.push('today');
      if (y === cdState.y) cls.push('selected');
      html += '<button type="button" class="' + cls.join(' ') + '" onclick="cdPickYear(' + y + ')">' + y + '</button>';
    }
    html += '</div>';
    box.innerHTML = html;
  }
}

/* Otomatis mengganti tampilan semua input[type="date"] & input[type="month"] */
function refreshDateTrigger(inp) {
  if (!inp || !inp._cdBtn) return;
  const mode = inp._cdMode || 'date';
  inp._cdBtn.querySelector('.cd-text').textContent = cdFormatLabel(inp.value, mode);
}

function attachLayeredDatePickers(root) {
  const scope = root || document;
  const inputs = scope.querySelectorAll('input[type="date"], input[type="month"]');
  inputs.forEach(function (inp) {
    if (inp.dataset.cdAttached === '1') {
      refreshDateTrigger(inp);
      return;
    }
    const mode = inp.type === 'month' ? 'month' : 'date';
    inp.dataset.cdAttached = '1';
    inp._cdMode = mode;
    if (inp.required) inp.required = false; // cegah error validasi input tersembunyi
    inp.style.display = 'none';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cd-trigger';
    btn.innerHTML = '<span class="cd-text"></span><span class="cd-caret">&#9662;</span>';
    btn.addEventListener('click', function () {
      openLayeredPicker({
        mode: mode,
        value: inp.value,
        onSelect: function (val) {
          inp.value = val;
          refreshDateTrigger(inp);
          inp.dispatchEvent(new Event('input', { bubbles: true }));
          inp.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });
    });

    inp.insertAdjacentElement('afterend', btn);
    inp._cdBtn = btn;
    refreshDateTrigger(inp);
  });
}

function pilihTglHarian() {
  const current = state.laporanTgl || cdToYmd(cdTodayObj().y, cdTodayObj().m, cdTodayObj().d);
  openLayeredPicker({
    mode: 'date',
    value: current,
    onSelect: function (ymd) {
      state.laporanTgl = ymd;
      renderLaporan();
    }
  });
}

function gantiTglHarian(selisihHari) {
  const current = state.laporanTgl || cdToYmd(cdTodayObj().y, cdTodayObj().m, cdTodayObj().d);
  const p = cdParseValue(current, 'date');
  const d = new Date(p.y, p.m - 1, p.d + selisihHari);
  state.laporanTgl = cdToYmd(d.getFullYear(), d.getMonth() + 1, d.getDate());
  renderLaporan();
}

function keHariIniLaporan() {
  const t = cdTodayObj();
  state.laporanTgl = cdToYmd(t.y, t.m, t.d);
  renderLaporan();
}

document.addEventListener('DOMContentLoaded', function () {
  attachLayeredDatePickers();
});

// Hóa Học 12 Studio — Đếm ngược TN THPT 2027, Lịch học cá nhân & Nhiệm vụ chung Admin
(function () {
  const SUPABASE_URL = 'https://kjaobctdmyawxqabgylp.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_2MzMBwtAlScTo8Bup4eCZA_WGsOM-Is';
  const DEFAULT_EXAM_ISO = '2027-06-11T07:30:00+07:00'; // Dự kiến QĐ 2308/QĐ-BGDĐT
  const SCHOOL_START_ISO = '2026-09-05T07:30:00+07:00';

  const LS_PERSONAL = 'hoa12_study_personal_v1';
  const LS_GLOBAL_DONE = 'hoa12_study_global_done_v1';
  const LS_TARGET = 'hoa12_study_target_v1';
  const LS_ADMIN_PIN = 'hoa12_comm_admin_pin_v1';

  const CAT_STYLES = {
    'Luyện đề': 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20',
    'Bài tập chương': 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
    'Lý thuyết': 'bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/20',
    'ĐGNL / Khác': 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20'
  };

  let sb = null;
  let rtChannel = null;
  let tickTimer = null;
  let initialized = false;

  const state = {
    personal: loadJSON(LS_PERSONAL, []),
    globalDone: new Set(loadJSON(LS_GLOBAL_DONE, [])),
    target: loadJSON(LS_TARGET, { label: 'Kỳ thi TN THPT 2027 (dự kiến)', iso: DEFAULT_EXAM_ISO }),
    missions: [],
    filter: 'all', // 'all' | 'todo' | 'done'
    adminPin: (() => { try { return localStorage.getItem(LS_ADMIN_PIN) || ''; } catch (_) { return ''; } })(),
    isAdmin: false,
    loadingMissions: false,
    setupMissing: false
  };

  function loadJSON(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v ? JSON.parse(v) : fallback;
    } catch (_) {
      return fallback;
    }
  }
  function saveJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
  }

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function notify(msg) {
    const el = document.getElementById('toast');
    if (el) {
      el.textContent = msg;
      el.classList.remove('hidden');
      clearTimeout(el._spT);
      el._spT = setTimeout(() => el.classList.add('hidden'), 2600);
    }
  }

  function ensureClient() {
    if (sb) return sb;
    if (window.supabase && typeof window.supabase.createClient === 'function') {
      sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    }
    return sb;
  }

  function pad2(n) { return String(Math.max(0, Math.floor(n))).padStart(2, '0'); }

  function calcCountdown() {
    const targetMs = new Date(state.target.iso || DEFAULT_EXAM_ISO).getTime();
    const startMs = new Date(SCHOOL_START_ISO).getTime();
    const now = Date.now();
    const diff = Math.max(0, targetMs - now);
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    const total = Math.max(1, targetMs - startMs);
    const pct = Math.min(100, Math.max(0, Math.round(((now - startMs) / total) * 100)));
    return { days, hours, mins, secs, pct, done: diff === 0 };
  }

  function fmtDue(iso) {
    if (!iso) return 'Không giới hạn';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    const diffDays = Math.ceil((d.getTime() - Date.now()) / 86400000);
    const txt = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    if (diffDays < 0) return `Quá hạn (${txt})`;
    if (diffDays === 0) return `Hôm nay (${txt})`;
    if (diffDays === 1) return `Ngày mai (${txt})`;
    return `Còn ${diffDays} ngày (${txt})`;
  }

  function mountMiniBanner() {
    if (document.getElementById('exam-countdown-mini')) return;
    const hero = document.getElementById('hero-stats');
    if (!hero || !hero.parentNode) return;

    const bar = document.createElement('div');
    bar.id = 'exam-countdown-mini';
    bar.className = 'mb-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-blue-600 to-violet-600 text-white px-3.5 py-2.5 shadow-sm flex flex-wrap items-center justify-between gap-2 cursor-pointer hover:brightness-105 transition';
    bar.innerHTML = `
      <div class="flex items-center gap-2 min-w-0">
        <span class="w-7 h-7 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
          <i data-lucide="calendar-clock" class="w-4 h-4"></i>
        </span>
        <div class="min-w-0">
          <div class="text-[11px] font-bold text-white/90 truncate" id="cd-mini-label">${esc(state.target.label)}</div>
          <div class="text-xs font-extrabold tabular-nums" id="cd-mini-timer">Đang tính...</div>
        </div>
      </div>
      <span class="text-[11px] font-bold bg-white/20 hover:bg-white/30 px-2.5 py-1 rounded-full shrink-0">Mở Lịch học →</span>
    `;
    bar.addEventListener('click', () => {
      const btn = document.querySelector('[data-tab="study"]');
      if (btn) btn.click();
    });
    hero.parentNode.insertBefore(bar, hero.nextSibling);
    if (window.lucide) window.lucide.createIcons();
    updateCountdownDOM();
  }

  function updateCountdownDOM() {
    const c = calcCountdown();
    const miniTimer = document.getElementById('cd-mini-timer');
    const miniLabel = document.getElementById('cd-mini-label');
    if (miniLabel) miniLabel.textContent = state.target.label || 'Kỳ thi TN THPT 2027 (dự kiến)';
    if (miniTimer) {
      miniTimer.textContent = c.done
        ? 'Chúc bạn thi thật tốt!'
        : `Còn ${c.days} ngày ${pad2(c.hours)}:${pad2(c.mins)}:${pad2(c.secs)}`;
    }

    const dEl = document.getElementById('sp-cd-days');
    const hEl = document.getElementById('sp-cd-hours');
    const mEl = document.getElementById('sp-cd-mins');
    const sEl = document.getElementById('sp-cd-secs');
    const pEl = document.getElementById('sp-cd-bar');
    const ptEl = document.getElementById('sp-cd-pct');
    const lblEl = document.getElementById('sp-cd-label');
    if (lblEl) lblEl.textContent = state.target.label || 'Kỳ thi TN THPT 2027 (dự kiến)';
    if (dEl) dEl.textContent = c.days;
    if (hEl) hEl.textContent = pad2(c.hours);
    if (mEl) mEl.textContent = pad2(c.mins);
    if (sEl) sEl.textContent = pad2(c.secs);
    if (pEl) pEl.style.width = c.pct + '%';
    if (ptEl) ptEl.textContent = `Đã qua ${c.pct}% chặng đường ôn thi (mốc 05/09/2026)`;
  }

  function renderShell() {
    const root = document.getElementById('view-study');
    if (!root || root.dataset.rendered === '1') return;
    root.dataset.rendered = '1';

    root.innerHTML = `
      <div class="space-y-4">
        <!-- 1. BIG COUNTDOWN CARD -->
        <div class="rounded-3xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700 text-white p-5 sm:p-6 shadow-lg">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-bold">
                <i data-lucide="hourglass" class="w-3.5 h-3.5"></i> Đếm ngược kỳ thi
              </span>
              <h2 id="sp-cd-label" class="mt-2 text-lg sm:text-xl font-extrabold">${esc(state.target.label)}</h2>
              <p class="text-xs text-white/80 mt-0.5">Theo Khung kế hoạch năm học (QĐ 2308/QĐ-BGDĐT): dự kiến 11–12/06/2027</p>
            </div>
            <button id="sp-edit-target" type="button" class="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold transition">
              Đổi mốc thi
            </button>
          </div>

          <div class="mt-4 grid grid-cols-4 gap-2 sm:gap-3 text-center">
            <div class="rounded-2xl bg-white/15 backdrop-blur py-3 px-1">
              <div id="sp-cd-days" class="text-2xl sm:text-4xl font-extrabold tabular-nums">--</div>
              <div class="text-[11px] text-white/80 font-semibold">Ngày</div>
            </div>
            <div class="rounded-2xl bg-white/15 backdrop-blur py-3 px-1">
              <div id="sp-cd-hours" class="text-2xl sm:text-4xl font-extrabold tabular-nums">--</div>
              <div class="text-[11px] text-white/80 font-semibold">Giờ</div>
            </div>
            <div class="rounded-2xl bg-white/15 backdrop-blur py-3 px-1">
              <div id="sp-cd-mins" class="text-2xl sm:text-4xl font-extrabold tabular-nums">--</div>
              <div class="text-[11px] text-white/80 font-semibold">Phút</div>
            </div>
            <div class="rounded-2xl bg-white/15 backdrop-blur py-3 px-1">
              <div id="sp-cd-secs" class="text-2xl sm:text-4xl font-extrabold tabular-nums">--</div>
              <div class="text-[11px] text-white/80 font-semibold">Giây</div>
            </div>
          </div>

          <div class="mt-4">
            <div class="flex items-center justify-between text-[11px] text-white/85 mb-1.5">
              <span id="sp-cd-pct">Đang tính tiến độ...</span>
              <span id="sp-personal-summary" class="font-bold">0/0 mục tiêu cá nhân</span>
            </div>
            <div class="h-2 rounded-full bg-white/20 overflow-hidden">
              <div id="sp-cd-bar" class="h-full rounded-full bg-amber-300 transition-all duration-500" style="width:0%"></div>
            </div>
          </div>
        </div>

        <!-- Edit Target Modal -->
        <div id="sp-target-modal" style="display:none" class="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-sm p-5 space-y-3">
            <div class="flex items-center justify-between">
              <h3 class="font-extrabold text-sm">Đổi mốc ngày thi của bạn</h3>
              <button id="sp-target-close" type="button" class="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"><i data-lucide="x" class="w-4 h-4"></i></button>
            </div>
            <input id="sp-target-name" type="text" maxlength="60" placeholder="VD: Thi thử ĐGNL / TN THPT 2027..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <input id="sp-target-date" type="date" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <div class="flex gap-2">
              <button id="sp-target-reset" type="button" class="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold">Mặc định 11/6/2027</button>
              <button id="sp-target-save" type="button" class="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold">Lưu mốc</button>
            </div>
          </div>
        </div>

        <!-- 2. GLOBAL MISSIONS (ADMIN) -->
        <div class="rounded-3xl bg-white/95 dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-800 shadow-sm p-4 sm:p-5 space-y-3.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="font-extrabold text-sm sm:text-base flex items-center gap-2">
                <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-gradient-to-r from-amber-500 to-orange-500 text-white">★ CHUNG</span>
                <span>Lịch học &amp; Nhiệm vụ toàn hệ thống</span>
              </h3>
              <p class="text-[11px] text-slate-400 mt-0.5">Do Admin giao đồng bộ trực tiếp tới mọi học sinh trên web</p>
            </div>
            <div class="flex items-center gap-1.5">
              <button id="sp-admin-btn" type="button" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold hover:border-amber-400 transition">
                <i data-lucide="shield" class="w-3.5 h-3.5"></i>
                <span id="sp-admin-lbl">Admin</span>
              </button>
              <button id="sp-global-refresh" type="button" title="Tải lại nhiệm vụ" class="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500">
                <i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i>
              </button>
            </div>
          </div>

          <div id="sp-setup-warn" style="display:none" class="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
            Cần chạy đoạn SQL tạo bảng <code>study_missions</code> trên Supabase để bật tính năng giao nhiệm vụ chung.
          </div>

          <!-- Admin create global mission form -->
          <form id="sp-admin-form" style="display:none" class="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/70 space-y-2.5">
            <div class="text-xs font-extrabold text-amber-800 dark:text-amber-300">+ Giao nhiệm vụ / lịch học chung mới</div>
            <input id="sp-g-title" type="text" maxlength="120" required placeholder="VD: Làm 30 câu Chương 5 Pin điện & Điện phân" class="w-full px-3 py-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-white dark:bg-slate-900 text-xs sm:text-sm" />
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select id="sp-g-cat" class="px-3 py-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-white dark:bg-slate-900 text-xs">
                <option value="Luyện đề">Luyện đề</option>
                <option value="Bài tập chương">Bài tập chương</option>
                <option value="Lý thuyết">Lý thuyết</option>
                <option value="ĐGNL / Khác">ĐGNL / Khác</option>
              </select>
              <input id="sp-g-target" type="number" min="0" max="500" placeholder="Số câu mục tiêu (tùy chọn)" class="px-3 py-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-white dark:bg-slate-900 text-xs" />
              <input id="sp-g-due" type="date" class="px-3 py-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-white dark:bg-slate-900 text-xs" />
            </div>
            <input id="sp-g-note" type="text" maxlength="300" placeholder="Ghi chú ngắn (tùy chọn, VD: Chú ý câu Đúng/Sai...)" class="w-full px-3 py-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-white dark:bg-slate-900 text-xs" />
            <button type="submit" class="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 text-white text-xs font-extrabold shadow-sm transition">
              Đăng nhiệm vụ toàn hệ thống
            </button>
          </form>

          <div id="sp-global-list" class="space-y-2.5"></div>
        </div>

        <!-- 3. PERSONAL STUDY PLAN -->
        <div class="rounded-3xl bg-white/95 dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-800 shadow-sm p-4 sm:p-5 space-y-3.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="font-extrabold text-sm sm:text-base flex items-center gap-2">
                <i data-lucide="user-check" class="w-4 h-4 text-blue-600"></i>
                <span>Lịch học &amp; Mục tiêu cá nhân của bạn</span>
              </h3>
              <p class="text-[11px] text-slate-400 mt-0.5">Chỉ lưu riêng trên máy bạn — tự do lên lịch và theo dõi tiến độ</p>
            </div>
            <div class="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
              <button type="button" data-sp-filter="all" class="sp-flt-btn px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-700 shadow-sm">Tất cả</button>
              <button type="button" data-sp-filter="todo" class="sp-flt-btn px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-500">Đang làm</button>
              <button type="button" data-sp-filter="done" class="sp-flt-btn px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-500">Đã xong</button>
            </div>
          </div>

          <form id="sp-personal-form" class="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 space-y-2.5">
            <input id="sp-p-title" type="text" maxlength="120" required placeholder="VD: Tối nay cày xong 40 câu Ester – Lipid..." class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select id="sp-p-cat" class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
                <option value="Luyện đề">Luyện đề</option>
                <option value="Bài tập chương">Bài tập chương</option>
                <option value="Lý thuyết">Lý thuyết</option>
                <option value="ĐGNL / Khác">ĐGNL / Khác</option>
              </select>
              <input id="sp-p-target" type="number" min="0" max="500" placeholder="Số câu mục tiêu (VD: 40)" class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
              <input id="sp-p-due" type="date" class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
            </div>
            <button type="submit" class="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:brightness-110 text-white text-xs font-extrabold shadow-sm transition inline-flex items-center gap-1.5">
              <i data-lucide="plus" class="w-3.5 h-3.5"></i> Thêm vào lịch cá nhân
            </button>
          </form>

          <div id="sp-personal-list" class="space-y-2.5"></div>
        </div>
      </div>
    `;

    bindEvents();
    updateCountdownDOM();
    renderPersonal();
    renderGlobal();
    syncAdminUI();
    if (window.lucide) window.lucide.createIcons();
  }

  function syncAdminUI() {
    const btn = document.getElementById('sp-admin-btn');
    const lbl = document.getElementById('sp-admin-lbl');
    const form = document.getElementById('sp-admin-form');
    if (btn && lbl) {
      if (state.isAdmin) {
        btn.className = 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-extrabold shadow-sm';
        lbl.textContent = 'Admin ON';
      } else {
        btn.className = 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold hover:border-amber-400 transition';
        lbl.textContent = 'Admin';
      }
    }
    if (form) form.style.display = state.isAdmin ? 'block' : 'none';
  }

  async function verifyAdminPin(pin, silent) {
    if (!ensureClient() || !pin) return false;
    const { data, error } = await sb.rpc('admin_verify_pin', { p_pin: pin, p_client_id: 'study_admin' });
    if (error) {
      if (!silent) notify('Chưa kiểm tra được mã PIN: ' + error.message);
      return false;
    }
    if (data === true) {
      state.adminPin = pin;
      state.isAdmin = true;
      try { localStorage.setItem(LS_ADMIN_PIN, pin); } catch (_) {}
      syncAdminUI();
      renderGlobal();
      if (!silent) notify('Đã bật quyền giao nhiệm vụ Admin!');
      return true;
    }
    if (!silent) notify('Sai mã PIN Admin!');
    state.isAdmin = false;
    syncAdminUI();
    return false;
  }

  async function loadMissions() {
    if (!ensureClient()) return;
    state.loadingMissions = true;
    const { data, error } = await sb
      .from('study_missions')
      .select('*')
      .order('due_date', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: false })
      .limit(40);
    state.loadingMissions = false;
    if (error) {
      if (error.code === '42P01' || /relation|does not exist|schema cache/i.test(error.message || '')) {
        state.setupMissing = true;
        const w = document.getElementById('sp-setup-warn');
        if (w) w.style.display = 'block';
      }
      renderGlobal();
      return;
    }
    state.setupMissing = false;
    const w = document.getElementById('sp-setup-warn');
    if (w) w.style.display = 'none';
    state.missions = data || [];
    renderGlobal();
  }

  function startRealtime() {
    if (!ensureClient() || rtChannel) return;
    rtChannel = sb
      .channel('hoa12-study-missions')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'study_missions' }, (payload) => {
        const m = payload.new;
        if (!m || state.missions.some(x => x.id === m.id)) return;
        state.missions.unshift(m);
        renderGlobal();
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'study_missions' }, (payload) => {
        const old = payload.old;
        if (!old || !old.id) return;
        state.missions = state.missions.filter(x => x.id !== old.id);
        renderGlobal();
      })
      .subscribe();
  }

  function renderGlobal() {
    const box = document.getElementById('sp-global-list');
    if (!box) return;
    if (state.loadingMissions) {
      box.innerHTML = '<div class="text-xs text-slate-400 text-center py-4">Đang tải nhiệm vụ chung...</div>';
      return;
    }
    if (state.missions.length === 0) {
      box.innerHTML = '<div class="text-xs text-slate-400 text-center py-4">Chưa có nhiệm vụ chung nào từ Admin.</div>';
      return;
    }
    box.innerHTML = state.missions.map(m => {
      const done = state.globalDone.has(m.id);
      const cls = CAT_STYLES[m.category] || CAT_STYLES['Luyện đề'];
      return `
        <div class="p-3.5 rounded-2xl border transition flex items-start gap-3 ${done ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/70' : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-700/80'}">
          <button type="button" data-sp-gdone="${m.id}" class="mt-0.5 w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition ${done ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'}">
            ${done ? '<i data-lucide="check" class="w-3.5 h-3.5"></i>' : ''}
          </button>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-1.5 mb-1">
              <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${cls}">${esc(m.category || 'Luyện đề')}</span>
              ${m.target_count > 0 ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/10 text-indigo-700 dark:text-indigo-300">Mục tiêu: ${m.target_count} câu</span>` : ''}
              <span class="text-[11px] text-slate-400">${fmtDue(m.due_date)}</span>
            </div>
            <div class="font-bold text-xs sm:text-sm ${done ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-100'}">${esc(m.title)}</div>
            ${m.note ? `<p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">${esc(m.note)}</p>` : ''}
          </div>
          ${state.isAdmin ? `<button type="button" data-sp-gdel="${m.id}" class="px-2 py-1 rounded-lg bg-rose-500/10 text-rose-600 hover:bg-rose-500 hover:text-white text-[11px] font-bold shrink-0">Xóa</button>` : ''}
        </div>
      `;
    }).join('');
    if (window.lucide) window.lucide.createIcons();
  }

  function renderPersonal() {
    const box = document.getElementById('sp-personal-list');
    const sum = document.getElementById('sp-personal-summary');
    const doneTotal = state.personal.filter(x => x.done).length;
    if (sum) sum.textContent = `${doneTotal}/${state.personal.length} mục tiêu cá nhân`;
    if (!box) return;

    const items = state.personal.filter(x => {
      if (state.filter === 'todo') return !x.done;
      if (state.filter === 'done') return x.done;
      return true;
    });

    if (items.length === 0) {
      box.innerHTML = '<div class="text-xs text-slate-400 text-center py-5">Chưa có mục tiêu nào ở danh sách này. Hãy tự thêm lịch học phía trên!</div>';
      return;
    }

    box.innerHTML = items.map(t => {
      const cls = CAT_STYLES[t.category] || CAT_STYLES['Luyện đề'];
      const hasTarget = Number(t.target) > 0;
      const pct = hasTarget ? Math.min(100, Math.round(((t.progress || 0) / t.target) * 100)) : (t.done ? 100 : 0);
      return `
        <div class="p-3.5 rounded-2xl border transition flex items-start gap-3 ${t.done ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/70' : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-700/80'}">
          <button type="button" data-sp-pdone="${t.id}" class="mt-0.5 w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition ${t.done ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'}">
            ${t.done ? '<i data-lucide="check" class="w-3.5 h-3.5"></i>' : ''}
          </button>
          <div class="min-w-0 flex-1 space-y-1.5">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${cls}">${esc(t.category)}</span>
              <span class="text-[11px] text-slate-400">${fmtDue(t.due)}</span>
            </div>
            <div class="font-bold text-xs sm:text-sm ${t.done ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-100'}">${esc(t.title)}</div>
            ${hasTarget ? `
              <div class="space-y-1">
                <div class="flex items-center justify-between text-[11px] text-slate-500">
                  <span>Tiến độ: <strong>${t.progress || 0}/${t.target}</strong> câu (${pct}%)</span>
                  <div class="flex items-center gap-1">
                    <button type="button" data-sp-inc="${t.id}:5" class="px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-700 dark:text-blue-300 font-bold hover:bg-blue-600 hover:text-white">+5</button>
                    <button type="button" data-sp-inc="${t.id}:10" class="px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 font-bold hover:bg-indigo-600 hover:text-white">+10</button>
                  </div>
                </div>
                <div class="h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div class="h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 transition-all" style="width:${pct}%"></div>
                </div>
              </div>
            ` : ''}
          </div>
          <button type="button" data-sp-pdel="${t.id}" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0" title="Xóa">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
          </button>
        </div>
      `;
    }).join('');
    if (window.lucide) window.lucide.createIcons();
  }

  function bindEvents() {
    document.getElementById('sp-edit-target').addEventListener('click', () => {
      document.getElementById('sp-target-name').value = state.target.label || '';
      document.getElementById('sp-target-date').value = (state.target.iso || DEFAULT_EXAM_ISO).slice(0, 10);
      document.getElementById('sp-target-modal').style.display = 'flex';
    });
    document.getElementById('sp-target-close').addEventListener('click', () => {
      document.getElementById('sp-target-modal').style.display = 'none';
    });
    document.getElementById('sp-target-reset').addEventListener('click', () => {
      state.target = { label: 'Kỳ thi TN THPT 2027 (dự kiến)', iso: DEFAULT_EXAM_ISO };
      saveJSON(LS_TARGET, state.target);
      updateCountdownDOM();
      document.getElementById('sp-target-modal').style.display = 'none';
      notify('Đã đặt lại ngày thi 11/06/2027');
    });
    document.getElementById('sp-target-save').addEventListener('click', () => {
      const name = document.getElementById('sp-target-name').value.trim() || 'Mục tiêu thi của bạn';
      const dt = document.getElementById('sp-target-date').value;
      if (!dt) { notify('Chọn ngày thi trước nhé'); return; }
      state.target = { label: name, iso: `${dt}T07:30:00+07:00` };
      saveJSON(LS_TARGET, state.target);
      updateCountdownDOM();
      document.getElementById('sp-target-modal').style.display = 'none';
      notify('Đã cập nhật mốc đếm ngược!');
    });

    // Admin toggle / unlock
    document.getElementById('sp-admin-btn').addEventListener('click', async () => {
      if (state.isAdmin) {
        state.isAdmin = false;
        syncAdminUI();
        renderGlobal();
        notify('Đã tắt chế độ Admin');
        return;
      }
      const pin = prompt('Nhập mã PIN Admin để giao/xóa nhiệm vụ chung:');
      if (!pin) return;
      await verifyAdminPin(pin.trim(), false);
    });
    document.getElementById('sp-global-refresh').addEventListener('click', () => {
      loadMissions();
      notify('Đã làm mới nhiệm vụ chung');
    });

    // Admin create global mission
    document.getElementById('sp-admin-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!state.isAdmin || !ensureClient()) return;
      const title = document.getElementById('sp-g-title').value.trim();
      if (!title) return;
      const payload = {
        p_pin: state.adminPin,
        p_title: title,
        p_category: document.getElementById('sp-g-cat').value,
        p_target_count: parseInt(document.getElementById('sp-g-target').value || '0', 10) || 0,
        p_due_date: document.getElementById('sp-g-due').value || null,
        p_note: document.getElementById('sp-g-note').value.trim() || ''
      };
      const { error } = await sb.rpc('admin_create_mission', payload);
      if (error) { notify('Không đăng được: ' + error.message); return; }
      e.target.reset();
      notify('Đã giao nhiệm vụ chung toàn hệ thống!');
      loadMissions();
    });

    // Global list clicks (check done / admin delete)
    document.getElementById('sp-global-list').addEventListener('click', async (e) => {
      const doneBtn = e.target.closest('[data-sp-gdone]');
      if (doneBtn) {
        const id = doneBtn.dataset.spGdone;
        if (state.globalDone.has(id)) state.globalDone.delete(id);
        else state.globalDone.add(id);
        saveJSON(LS_GLOBAL_DONE, [...state.globalDone]);
        renderGlobal();
        return;
      }
      const delBtn = e.target.closest('[data-sp-gdel]');
      if (delBtn && state.isAdmin) {
        const id = delBtn.dataset.spGdel;
        if (!confirm('Xóa nhiệm vụ chung này?')) return;
        const { error } = await sb.rpc('admin_delete_mission', { p_pin: state.adminPin, p_id: id });
        if (error) { notify('Không xóa được: ' + error.message); return; }
        state.missions = state.missions.filter(x => x.id !== id);
        renderGlobal();
        notify('Đã xóa nhiệm vụ chung!');
      }
    });

    // Personal form
    document.getElementById('sp-personal-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const title = document.getElementById('sp-p-title').value.trim();
      if (!title) return;
      state.personal.unshift({
        id: 'p_' + Date.now() + Math.random().toString(36).slice(2, 6),
        title,
        category: document.getElementById('sp-p-cat').value,
        target: parseInt(document.getElementById('sp-p-target').value || '0', 10) || 0,
        progress: 0,
        due: document.getElementById('sp-p-due').value || '',
        done: false
      });
      saveJSON(LS_PERSONAL, state.personal);
      e.target.reset();
      renderPersonal();
      notify('Đã thêm vào lịch học cá nhân!');
    });

    // Personal filter
    document.querySelectorAll('[data-sp-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.filter = btn.dataset.spFilter;
        document.querySelectorAll('[data-sp-filter]').forEach(b => {
          const active = b.dataset.spFilter === state.filter;
          b.className = active
            ? 'sp-flt-btn px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-700 shadow-sm'
            : 'sp-flt-btn px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-500';
        });
        renderPersonal();
      });
    });

    // Personal list clicks
    document.getElementById('sp-personal-list').addEventListener('click', (e) => {
      const doneBtn = e.target.closest('[data-sp-pdone]');
      if (doneBtn) {
        const t = state.personal.find(x => x.id === doneBtn.dataset.spPdone);
        if (!t) return;
        t.done = !t.done;
        if (t.done && t.target > 0) t.progress = t.target;
        saveJSON(LS_PERSONAL, state.personal);
        renderPersonal();
        return;
      }
      const incBtn = e.target.closest('[data-sp-inc]');
      if (incBtn) {
        const [id, stepStr] = incBtn.dataset.spInc.split(':');
        const t = state.personal.find(x => x.id === id);
        if (!t) return;
        t.progress = Math.min(t.target || 9999, (t.progress || 0) + parseInt(stepStr, 10));
        if (t.target > 0 && t.progress >= t.target) t.done = true;
        saveJSON(LS_PERSONAL, state.personal);
        renderPersonal();
        return;
      }
      const delBtn = e.target.closest('[data-sp-pdel]');
      if (delBtn) {
        state.personal = state.personal.filter(x => x.id !== delBtn.dataset.spPdel);
        saveJSON(LS_PERSONAL, state.personal);
        renderPersonal();
      }
    });
  }

  function startTicker() {
    if (tickTimer) return;
    tickTimer = setInterval(updateCountdownDOM, 1000);
  }

  window.Hoa12StudyPlan = {
    onTabOpen() {
      renderShell();
      if (!initialized) {
        initialized = true;
        if (state.adminPin) verifyAdminPin(state.adminPin, true);
        loadMissions();
        startRealtime();
      } else {
        updateCountdownDOM();
        renderPersonal();
        renderGlobal();
      }
    }
  };

  function boot() {
    mountMiniBanner();
    startTicker();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();

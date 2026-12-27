// Hóa Học 12 Studio — Cộng đồng Hỏi Đáp & Nhắn tin Realtime (Supabase)
(function () {
  const SUPABASE_URL = 'https://kjaobctdmyawxqabgylp.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_2MzMBwtAlScTo8Bup4eCZA_WGsOM-Is';
  const STORAGE_BUCKET = 'community-media';

  const TAGS = ['Tất cả', '#Đề-2027', '#Ester-Lipid', '#Carbohydrate', '#Amine-Peptide', '#Điện-phân', '#Mẹo-giải'];
  const TAG_STYLES = {
    '#Đề-2027': 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20',
    '#Ester-Lipid': 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20',
    '#Carbohydrate': 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
    '#Amine-Peptide': 'bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/20',
    '#Điện-phân': 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/20',
    '#Mẹo-giải': 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20'
  };

  const ROOMS = [
    { id: 'ch-chung', name: '#chat-chung', desc: 'Trao đổi học tập, chia sẻ mục tiêu 9+ Hóa' },
    { id: 'ch-hoibai', name: '#hoi-bai-nhanh', desc: 'Gửi câu ngắn hoặc ảnh nháp cần gỡ rối gấp' },
    { id: 'ch-de2027', name: '#chia-se-de-2027', desc: 'Chia sẻ đề Sở / Trường 2026–2027 mới nhất' }
  ];

  const LS_PROFILE = 'hoa12_comm_profile_v1';
  const LS_LIKED = 'hoa12_comm_liked_v1';
  const LS_SAVED = 'hoa12_comm_saved_v1';
  const LS_ADMIN_PIN = 'hoa12_comm_admin_pin_v1';

  let sb = null;
  let initialized = false;
  let realtimeChannel = null;

  const state = {
    subTab: 'feed', // 'feed' | 'chat'
    activeTag: 'Tất cả',
    search: '',
    sortBy: 'newest',
    posts: [],
    commentsByPost: {},
    openComments: {},
    linkedQ: null,
    composerFile: null,
    composerPreview: null,
    activeRoom: 'ch-chung',
    messagesByRoom: { 'ch-chung': [], 'ch-hoibai': [], 'ch-de2027': [] },
    unreadByRoom: { 'ch-chung': 0, 'ch-hoibai': 0, 'ch-de2027': 0 },
    mobileShowChat: false,
    chatFile: null,
    chatPreview: null,
    loadingFeed: false,
    loadingChat: false,
    setupMissing: false,
    adminPin: (() => { try { return localStorage.getItem(LS_ADMIN_PIN) || ''; } catch (_) { return ''; } })(),
    isAdmin: false,
    bans: []
  };

  function getProfile() {
    try {
      const raw = localStorage.getItem(LS_PROFILE);
      if (raw) {
        const p = JSON.parse(raw);
        if (p && p.clientId) return p;
      }
    } catch (_) {}
    const cid = 'u_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
    const p = { clientId: cid, name: '', role: 'Mục tiêu 9+ Hóa' };
    try { localStorage.setItem(LS_PROFILE, JSON.stringify(p)); } catch (_) {}
    return p;
  }

  function saveProfile(name, role) {
    const p = getProfile();
    p.name = name.trim().slice(0, 40);
    p.role = role || p.role || 'Học sinh 12';
    try { localStorage.setItem(LS_PROFILE, JSON.stringify(p)); } catch (_) {}
    return p;
  }

  function getSet(key) {
    try { return new Set(JSON.parse(localStorage.getItem(key) || '[]')); } catch (_) { return new Set(); }
  }
  function saveSet(key, set) {
    try { localStorage.setItem(key, JSON.stringify([...set])); } catch (_) {}
  }

  const likedPosts = getSet(LS_LIKED);
  const savedPosts = getSet(LS_SAVED);

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function initials(name) {
    const clean = (name || 'HS').replace(/\([^)]*\)/g, ' ').replace(/[^\p{L}\p{N}\s]/gu, ' ').trim();
    const parts = (clean || 'HS').split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    return (parts[0] || 'HS').slice(0, 2).toUpperCase();
  }

  function avatarGrad(name) {
    const grads = [
      'from-blue-600 to-indigo-600',
      'from-violet-500 to-purple-600',
      'from-emerald-500 to-teal-600',
      'from-amber-500 to-orange-500',
      'from-rose-500 to-pink-600',
      'from-cyan-500 to-blue-600'
    ];
    let h = 0;
    for (let i = 0; i < (name || '').length; i++) h = (h * 31 + name.charCodeAt(i)) % grads.length;
    return grads[Math.abs(h)];
  }

  function adminBadgeHtml(isAdm) {
    if (!isAdm) return '';
    return '<span class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm">★ Admin</span>';
  }

  function fmtTime(iso) {
    if (!iso) return 'Vừa xong';
    const d = new Date(iso);
    const diff = Math.floor((Date.now() - d.getTime()) / 1000);
    if (diff < 60) return 'Vừa xong';
    if (diff < 3600) return Math.floor(diff / 60) + ' phút trước';
    if (diff < 86400) return Math.floor(diff / 3600) + ' giờ trước';
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }) + ' ' +
      d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  }

  function fmtClock(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  }

  function notify(msg) {
    const el = document.getElementById('toast');
    if (el) {
      el.textContent = msg;
      el.classList.remove('hidden');
      clearTimeout(el._commT);
      el._commT = setTimeout(() => el.classList.add('hidden'), 2600);
    }
  }

  function stripHtml(html) {
    const tmp = document.createElement('div');
    tmp.innerHTML = html || '';
    return (tmp.textContent || tmp.innerText || '').replace(/\s+/g, ' ').trim();
  }

  async function compressImage(file) {
    return new Promise((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const maxW = 1280;
        let w = img.width, h = img.height;
        if (w > maxW) {
          h = Math.round((h * maxW) / w);
          w = maxW;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        canvas.toBlob(blob => resolve(blob || file), 'image/jpeg', 0.82);
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  }

  async function uploadImage(file) {
    if (!sb || !file) return null;
    const blob = await compressImage(file);
    const path = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.jpg`;
    const { error } = await sb.storage.from(STORAGE_BUCKET).upload(path, blob, {
      contentType: 'image/jpeg',
      upsert: false
    });
    if (error) {
      notify('Không tải được ảnh: ' + error.message);
      return null;
    }
    const { data } = sb.storage.from(STORAGE_BUCKET).getPublicUrl(path);
    return data?.publicUrl || null;
  }

  function ensureClient() {
    if (sb) return sb;
    if (window.supabase && typeof window.supabase.createClient === 'function') {
      sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    }
    return sb;
  }

  function renderShell() {
    const root = document.getElementById('view-community');
    if (!root || root.dataset.rendered === '1') return;
    root.dataset.rendered = '1';

    root.innerHTML = `
      <div class="space-y-4">
        <!-- Community Top Bar -->
        <div class="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200/60 dark:border-slate-700/60">
            <button type="button" data-comm-sub="feed" class="comm-sub-btn px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm inline-flex items-center gap-1.5">
              <i data-lucide="sparkles" class="w-4 h-4"></i>
              <span>Bảng tin Hỏi – Đáp</span>
            </button>
            <button type="button" data-comm-sub="chat" class="comm-sub-btn px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1.5">
              <i data-lucide="message-circle" class="w-4 h-4"></i>
              <span>Phòng Chat</span>
              <span id="comm-sub-unread" class="hidden px-1.5 py-0.5 text-[10px] rounded-full bg-rose-500 text-white font-bold">0</span>
            </button>
          </div>

          <div class="flex items-center gap-2">
            <button id="comm-btn-profile" type="button" class="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-blue-400 transition text-xs font-semibold">
              <span id="comm-my-avatar" class="w-7 h-7 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center text-[11px] font-bold">HS</span>
              <span id="comm-my-name" class="max-w-[130px] truncate">Đặt tên của bạn</span>
            </button>
            <button id="comm-btn-admin" type="button" title="Quản trị viên" class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-amber-400 text-slate-600 dark:text-slate-300 text-xs font-bold transition">
              <i data-lucide="shield" class="w-3.5 h-3.5"></i>
              <span id="comm-admin-label">Admin</span>
            </button>
            <button id="comm-btn-refresh" type="button" title="Làm mới" class="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition">
              <i data-lucide="refresh-cw" class="w-4 h-4"></i>
            </button>
          </div>
        </div>

        <!-- Setup Warning (shown only if SQL tables not created yet) -->
        <div id="comm-setup-warning" class="hidden rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-4 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
          <div class="font-bold flex items-center gap-2 mb-1">
            <i data-lucide="alert-triangle" class="w-4 h-4 text-amber-600"></i>
            Cần chạy đoạn lệnh SQL tạo bảng trên Supabase trước
          </div>
          <p>Bạn hãy vào <strong>Supabase → SQL Editor</strong>, dán đoạn lệnh thiết lập bảng rồi bấm <strong>Run</strong>, sau đó tải lại trang này là bảng tin &amp; phòng chat sẽ hoạt động ngay!</p>
        </div>

        <!-- SUBTAB 1: FEED -->
        <div id="comm-panel-feed" class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div class="lg:col-span-8 space-y-4">
            <!-- Composer -->
            <div class="bg-white/95 dark:bg-slate-900/95 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-4 sm:p-5">
              <div class="flex items-center justify-between gap-2 mb-3">
                <div class="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <i data-lucide="pen-square" class="w-4 h-4 text-blue-600"></i>
                  Đăng bài hỏi đáp / chia sẻ mẹo giải
                </div>
                <span class="text-[11px] text-slate-400">Hỗ trợ ảnh chụp &amp; công thức</span>
              </div>

              <!-- Linked question box -->
              <div id="comm-linked-q" class="hidden mb-3 p-3.5 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 border-l-4 border-l-indigo-600 relative">
                <button id="comm-clear-linked" type="button" class="absolute top-2 right-2 p-1 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900 text-indigo-600 dark:text-indigo-300" aria-label="Bỏ đính kèm">
                  <i data-lucide="x" class="w-3.5 h-3.5"></i>
                </button>
                <div id="comm-linked-title" class="text-[11px] font-bold text-indigo-700 dark:text-indigo-300 mb-1"></div>
                <p id="comm-linked-stem" class="text-xs text-slate-700 dark:text-slate-300 line-clamp-3 pr-6"></p>
              </div>

              <input id="comm-post-title" type="text" maxlength="180" placeholder="Tiêu đề ngắn gọn (VD: Nhờ giải giúp câu kết tinh đề Hồng Bàng...)" class="w-full mb-2.5 px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <textarea id="comm-post-body" rows="3" maxlength="4000" placeholder="Mô tả chỗ bạn đang vướng hoặc chia sẻ cách bấm nhanh của bạn..." class="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y"></textarea>

              <div class="mt-2 flex flex-wrap items-center gap-1.5">
                <span class="text-[11px] text-slate-400 mr-1">Kí hiệu:</span>
                ${['H₂SO₄', '⇌', '→', 'ΔᵣH°₂₉₈', 'Cu²⁺/Cu'].map(sym =>
                  `<button type="button" data-comm-sym="${sym}" class="px-2.5 py-1 text-xs rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-600 font-medium transition">${sym}</button>`
                ).join('')}
              </div>

              <div id="comm-img-preview-wrap" class="hidden mt-3 relative inline-block">
                <img id="comm-img-preview" alt="Ảnh đính kèm" class="max-h-52 max-w-full rounded-2xl border border-slate-200 dark:border-slate-700 object-contain" />
                <button id="comm-clear-img" type="button" class="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center shadow hover:bg-rose-600">
                  <i data-lucide="x" class="w-3.5 h-3.5"></i>
                </button>
              </div>

              <div class="mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-2">
                  <select id="comm-post-tag" class="text-xs font-semibold px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                    ${TAGS.slice(1).map(t => `<option value="${t}">${t}</option>`).join('')}
                  </select>
                  <label class="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer transition">
                    <i data-lucide="image-plus" class="w-4 h-4 text-emerald-600"></i>
                    <span>Đính kèm ảnh</span>
                    <input id="comm-post-img" type="file" accept="image/*" class="hidden" />
                  </label>
                </div>
                <button id="comm-submit-post" type="button" class="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:brightness-110 text-white text-xs sm:text-sm font-bold shadow-sm transition">
                  <i data-lucide="send" class="w-4 h-4"></i>
                  <span>Đăng lên bảng tin</span>
                </button>
              </div>
            </div>

            <!-- Filter Bar -->
            <div class="bg-white/95 dark:bg-slate-900/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3 space-y-2.5 shadow-sm">
              <div class="flex flex-wrap items-center gap-2">
                <div class="relative flex-1 min-w-[180px]">
                  <i data-lucide="search" class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"></i>
                  <input id="comm-search" type="text" placeholder="Tìm bài hỏi đáp theo từ khóa, tên đề..." class="w-full pl-10 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <select id="comm-sort" class="text-xs font-semibold px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                  <option value="newest">Mới nhất</option>
                  <option value="likes">Nhiều tim nhất</option>
                  <option value="saved">Đã lưu</option>
                </select>
              </div>
              <div id="comm-tag-bar" class="flex items-center gap-1.5 overflow-x-auto pb-0.5"></div>
            </div>

            <!-- Posts Container -->
            <div id="comm-posts-list" class="space-y-4"></div>
          </div>

          <!-- Sidebar -->
          <aside class="lg:col-span-4 space-y-4">
            <div class="rounded-3xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700 p-5 text-white shadow-sm">
              <div class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/15 border border-white/20 mb-2.5">
                <i data-lucide="zap" class="w-3 h-3"></i>
                Kết nối kho đề
              </div>
              <h3 class="font-extrabold text-base mb-1.5">Hỏi trực tiếp từ bất kỳ câu nào</h3>
              <p class="text-xs text-blue-100 leading-relaxed mb-3.5">
                Khi đang luyện tập trong kho câu hỏi, bấm biểu tượng <strong>Hỏi cộng đồng</strong> cạnh nút lưu sổ tay để đính kèm ngay đề bài lên bảng tin.
              </p>
              <button id="comm-go-chat" type="button" class="w-full py-2.5 rounded-xl bg-white text-indigo-700 font-bold text-xs hover:bg-blue-50 transition">
                Vào Phòng Chat trực tiếp →
              </button>
            </div>

            <div class="bg-white/95 dark:bg-slate-900/95 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-4">
              <h3 class="font-bold text-sm mb-3 flex items-center gap-2">
                <i data-lucide="flame" class="w-4 h-4 text-amber-500"></i>
                Thống kê Cộng đồng
              </h3>
              <div class="grid grid-cols-2 gap-2.5 text-center">
                <div class="p-3 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/50 dark:border-blue-900/50">
                  <div id="comm-stat-posts" class="text-lg font-extrabold text-blue-600 dark:text-blue-400">0</div>
                  <div class="text-[11px] text-slate-500 dark:text-slate-400">Bài viết</div>
                </div>
                <div class="p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/50 dark:border-emerald-900/50">
                  <div id="comm-stat-solved" class="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">0</div>
                  <div class="text-[11px] text-slate-500 dark:text-slate-400">Đã có lời giải</div>
                </div>
              </div>
            </div>
          </aside>
        </div>

        <!-- SUBTAB 2: REALTIME CHAT -->
        <div id="comm-panel-chat" style="display:none" class="hidden bg-white/95 dark:bg-slate-900/95 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[540px] max-h-[76vh]">
          <div id="comm-chat-sidebar" class="md:col-span-4 border-r border-slate-200/80 dark:border-slate-800 flex flex-col bg-slate-50/50 dark:bg-slate-950/30">
            <div class="p-4 border-b border-slate-200/80 dark:border-slate-800">
              <h3 class="font-extrabold text-sm">Phòng học nhóm Realtime</h3>
              <p class="text-[11px] text-slate-400">Tin nhắn đồng bộ tức thì qua Supabase</p>
            </div>
            <div id="comm-room-list" class="p-2.5 space-y-1.5 overflow-y-auto flex-1"></div>
          </div>

          <div id="comm-chat-main" class="md:col-span-8 flex flex-col min-h-[480px] max-h-[76vh]">
            <div class="px-4 py-3 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 bg-white dark:bg-slate-900">
              <div class="flex items-center gap-2.5 min-w-0">
                <button id="comm-chat-back" type="button" class="md:hidden p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">
                  <i data-lucide="arrow-left" class="w-4 h-4"></i>
                </button>
                <div class="w-9 h-9 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0">
                  <i data-lucide="hash" class="w-4 h-4"></i>
                </div>
                <div class="min-w-0">
                  <div id="comm-room-name" class="font-extrabold text-sm truncate">#chat-chung</div>
                  <div id="comm-room-desc" class="text-[11px] text-slate-500 dark:text-slate-400 truncate"></div>
                </div>
              </div>
              <span class="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 shrink-0">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                Trực tuyến
              </span>
            </div>

            <div id="comm-messages" class="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/40 dark:bg-slate-950/30"></div>

            <div class="p-3 border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div id="comm-chat-img-wrap" class="hidden mb-2 relative inline-block">
                <img id="comm-chat-img-preview" alt="Ảnh chat" class="max-h-28 rounded-xl border border-slate-200 dark:border-slate-700" />
                <button id="comm-chat-clear-img" type="button" class="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center">
                  <i data-lucide="x" class="w-3 h-3"></i>
                </button>
              </div>
              <form id="comm-chat-form" class="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 rounded-2xl p-1.5 border border-slate-200/70 dark:border-slate-700/70">
                <label class="p-2 rounded-xl hover:bg-white dark:hover:bg-slate-700 cursor-pointer text-slate-500 shrink-0 transition" title="Gửi ảnh">
                  <i data-lucide="image-plus" class="w-4 h-4"></i>
                  <input id="comm-chat-img" type="file" accept="image/*" class="hidden" />
                </label>
                <input id="comm-chat-input" type="text" maxlength="2000" placeholder="Nhập tin nhắn... (Enter để gửi)" class="flex-1 bg-transparent px-1.5 py-1.5 text-sm focus:outline-none" />
                <button type="submit" class="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:brightness-110 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shrink-0 transition">
                  <i data-lucide="send" class="w-3.5 h-3.5"></i>
                  <span>Gửi</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      <!-- Profile Modal -->
      <div id="comm-profile-modal" style="display:none" class="hidden fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
        <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-sm p-5">
          <div class="flex items-center justify-between mb-3">
            <h3 class="font-extrabold text-base">Tên hiển thị của bạn</h3>
            <button id="comm-profile-close" type="button" class="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">
              <i data-lucide="x" class="w-4 h-4"></i>
            </button>
          </div>
          <p class="text-xs text-slate-500 dark:text-slate-400 mb-3">Chỉ cần nhập tên 1 lần là có thể đăng bài và nhắn tin ngay, không cần mật khẩu.</p>
          <div class="space-y-3">
            <input id="comm-input-name" type="text" maxlength="40" placeholder="VD: Minh Anh (12A1)..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <select id="comm-input-role" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
              <option value="Mục tiêu 9+ Hóa">Mục tiêu 9+ Hóa</option>
              <option value="Học sinh 12">Học sinh 12</option>
              <option value="Ôn thi HSG / ĐGNL">Ôn thi HSG / ĐGNL</option>
            </select>
            <button id="comm-profile-save" type="button" class="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold text-sm hover:brightness-110 transition">
              Lưu &amp; Tiếp tục
            </button>
          </div>
        </div>
      </div>

      <!-- Admin Modal -->
      <div id="comm-admin-modal" style="display:none" class="hidden fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
        <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-md p-5 max-h-[85vh] overflow-y-auto">
          <div class="flex items-center justify-between mb-3">
            <h3 class="font-extrabold text-base flex items-center gap-2">
              <i data-lucide="shield-check" class="w-4 h-4 text-amber-500"></i>
              <span>Bảng điều khiển Admin</span>
            </h3>
            <button id="comm-admin-close" type="button" class="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">
              <i data-lucide="x" class="w-4 h-4"></i>
            </button>
          </div>

          <div id="comm-admin-login-box" class="space-y-3">
            <p class="text-xs text-slate-500 dark:text-slate-400">Nhập mã PIN bí mật đã cài trên Supabase để bật quyền xóa bài, xóa tin nhắn và Ban tài khoản vi phạm.</p>
            <input id="comm-admin-pin-input" type="password" maxlength="40" placeholder="Nhập mã PIN Admin..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500" />
            <button id="comm-admin-unlock" type="button" class="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 text-white text-sm font-bold shadow-md transition">Mở khóa quyền Admin</button>
          </div>

          <div id="comm-admin-panel-box" style="display:none" class="space-y-4">
            <div class="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-2">
              <span><strong>Chế độ Admin đang BẬT.</strong> Bạn có thể bấm Xóa hoặc Ban ngay trên từng bài viết và tin nhắn.</span>
              <button id="comm-admin-logout" type="button" class="shrink-0 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700 text-[11px] font-bold text-rose-600 hover:bg-rose-50">Tắt</button>
            </div>
            <div>
              <div class="flex items-center justify-between mb-2">
                <h4 class="font-bold text-xs uppercase tracking-wider text-slate-500">Danh sách đang bị Ban (<span id="comm-ban-count">0</span>)</h4>
                <button id="comm-ban-refresh" type="button" class="text-[11px] font-semibold text-blue-600 hover:underline">Tải lại</button>
              </div>
              <div id="comm-ban-list" class="space-y-2 text-xs"></div>
            </div>
          </div>
        </div>
      </div>
    `;

    bindEvents();
    syncProfileUI();
    renderTagBar();
    if (window.lucide) window.lucide.createIcons();
  }

  function syncProfileUI() {
    const p = getProfile();
    const nameEl = document.getElementById('comm-my-name');
    const avEl = document.getElementById('comm-my-avatar');
    if (nameEl) nameEl.textContent = p.name || 'Đặt tên của bạn';
    if (avEl) avEl.textContent = initials(p.name || 'HS');
  }

  function requireName(onReady) {
    const p = getProfile();
    if (p.name) {
      onReady(p);
      return;
    }
    openProfileModal(onReady);
  }

  let pendingAfterProfile = null;
  function openProfileModal(cb) {
    pendingAfterProfile = cb || null;
    const p = getProfile();
    document.getElementById('comm-input-name').value = p.name || '';
    document.getElementById('comm-input-role').value = p.role || 'Mục tiêu 9+ Hóa';
    const _pm = document.getElementById('comm-profile-modal'); _pm.classList.remove('hidden'); _pm.style.display = 'flex';
    document.getElementById('comm-input-name').focus();
  }

  function switchSubTab(tab) {
    state.subTab = tab;
    document.querySelectorAll('.comm-sub-btn').forEach(btn => {
      const active = btn.dataset.commSub === tab;
      btn.className = active
        ? 'comm-sub-btn px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm inline-flex items-center gap-1.5'
        : 'comm-sub-btn px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1.5';
    });
    const feedEl = document.getElementById('comm-panel-feed');
    const chatEl = document.getElementById('comm-panel-chat');
    if (feedEl) {
      feedEl.classList.toggle('hidden', tab !== 'feed');
      feedEl.style.display = tab === 'feed' ? '' : 'none';
    }
    if (chatEl) {
      chatEl.classList.toggle('hidden', tab !== 'chat');
      chatEl.style.display = tab === 'chat' ? 'grid' : 'none';
    }
    if (tab === 'chat') {
      state.unreadByRoom[state.activeRoom] = 0;
      updateUnreadBadges();
      renderChat();
      loadMessages(state.activeRoom);
    }
    if (window.lucide) window.lucide.createIcons();
  }

  function updateUnreadBadges() {
    const total = Object.values(state.unreadByRoom).reduce((a, b) => a + b, 0);
    const subBadge = document.getElementById('comm-sub-unread');
    const navBadge = document.getElementById('community-unread-pill');
    [subBadge, navBadge].forEach(el => {
      if (!el) return;
      el.textContent = total;
      el.classList.toggle('hidden', total === 0);
    });
  }

  function renderTagBar() {
    const bar = document.getElementById('comm-tag-bar');
    if (!bar) return;
    bar.innerHTML = TAGS.map(t => {
      const active = state.activeTag === t;
      return `<button type="button" data-comm-filter="${esc(t)}" class="whitespace-nowrap px-3 py-1 rounded-full text-xs font-semibold border transition ${active ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-blue-400'}">${esc(t)}</button>`;
    }).join('');
  }

  function syncLinkedQ() {
    const box = document.getElementById('comm-linked-q');
    if (!box) return;
    if (!state.linkedQ) {
      box.classList.add('hidden');
      return;
    }
    document.getElementById('comm-linked-title').textContent = state.linkedQ.bank + ' • ' + state.linkedQ.label;
    document.getElementById('comm-linked-stem').textContent = state.linkedQ.stem;
    box.classList.remove('hidden');
  }

  function renderPosts() {
    const list = document.getElementById('comm-posts-list');
    if (!list) return;

    if (state.loadingFeed && state.posts.length === 0) {
      list.innerHTML = '<div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-400">Đang tải bảng tin cộng đồng...</div>';
      return;
    }

    const myId = getProfile().clientId;
    let items = state.posts.filter(p => {
      if (state.activeTag !== 'Tất cả' && p.tag !== state.activeTag) return false;
      if (state.sortBy === 'saved' && !savedPosts.has(p.id)) return false;
      if (state.search) {
        const q = state.search.toLowerCase();
        const hay = (p.title + ' ' + p.body + ' ' + p.tag + ' ' + (p.linked_q?.bank || '')).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (state.sortBy === 'likes') items = [...items].sort((a, b) => (b.likes_count || 0) - (a.likes_count || 0));

    document.getElementById('comm-stat-posts').textContent = state.posts.length;
    document.getElementById('comm-stat-solved').textContent = state.posts.filter(p => p.best_comment_id || (state.commentsByPost[p.id] || []).length > 0).length;

    if (items.length === 0) {
      list.innerHTML = `
        <div class="bg-white/95 dark:bg-slate-900/95 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-8 text-center">
          <p class="text-sm font-bold text-slate-700 dark:text-slate-200">Chưa có bài viết nào</p>
          <p class="text-xs text-slate-400 mt-1">Hãy là người đầu tiên đăng câu hỏi hoặc chia sẻ mẹo giải Hóa 12!</p>
        </div>
      `;
      return;
    }

    list.innerHTML = items.map(p => {
      const tagCls = TAG_STYLES[p.tag] || 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20';
      const isLiked = likedPosts.has(p.id);
      const isSaved = savedPosts.has(p.id);
      const cmts = state.commentsByPost[p.id] || [];
      const open = !!state.openComments[p.id];
      const isOwner = p.client_id === myId;

      return `
        <article class="bg-white/95 dark:bg-slate-900/95 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-4 sm:p-5">
          <div class="flex items-start justify-between gap-2">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="w-10 h-10 rounded-full bg-gradient-to-br ${avatarGrad(p.author_name)} text-white font-bold text-xs flex items-center justify-center shrink-0">${esc(initials(p.author_name))}</span>
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="font-bold text-xs sm:text-sm">${esc(p.author_name)}</span>
                  ${adminBadgeHtml(p.is_admin)}
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">${esc(p.author_role || 'Học sinh 12')}</span>
                </div>
                <div class="text-[11px] text-slate-400">${fmtTime(p.created_at)}</div>
              </div>
            </div>
            <span class="px-3 py-1 rounded-full text-[11px] font-bold border ${tagCls} shrink-0">${esc(p.tag)}</span>
          </div>

          <h3 class="mt-3 font-extrabold text-sm sm:text-base leading-snug">${esc(p.title)}</h3>
          <p class="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed">${esc(p.body)}</p>

          ${p.linked_q ? `
            <div class="mt-3 p-3.5 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/35 border border-indigo-200/70 dark:border-indigo-900/70 border-l-4 border-l-indigo-600">
              <div class="text-[11px] font-bold text-indigo-700 dark:text-indigo-300 mb-1">${esc(p.linked_q.bank || '')} • ${esc(p.linked_q.label || '')}</div>
              <p class="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">${esc(p.linked_q.stem || '')}</p>
            </div>
          ` : ''}

          ${p.image_url ? `
            <div class="mt-3">
              <img src="${esc(p.image_url)}" alt="Ảnh đính kèm" loading="lazy" class="max-h-80 max-w-full rounded-2xl border border-slate-200 dark:border-slate-700 object-contain" />
            </div>
          ` : ''}

          <div class="mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <div class="flex items-center gap-1.5">
              <button type="button" data-comm-like="${p.id}" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition ${isLiked ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}">
                <i data-lucide="heart" class="w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}"></i>
                <span>${p.likes_count || 0}</span>
              </button>
              <button type="button" data-comm-toggle-cmt="${p.id}" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
                <i data-lucide="message-square" class="w-3.5 h-3.5"></i>
                <span>${cmts.length} bình luận</span>
              </button>
            </div>
            <div class="flex items-center gap-1.5 flex-wrap justify-end">
              ${state.isAdmin ? `
                <button type="button" data-admin-del="community_posts:${p.id}" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-bold bg-rose-500/10 text-rose-600 hover:bg-rose-500 hover:text-white transition">Xóa</button>
                ${!isOwner && !p.is_admin ? `<button type="button" data-admin-warn="${esc(p.client_id)}" data-admin-warn-name="${esc(p.author_name)}" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-bold bg-yellow-500/15 text-yellow-700 dark:text-yellow-300 hover:bg-yellow-500 hover:text-white transition">Cảnh cáo</button><button type="button" data-admin-ban="${esc(p.client_id)}" data-admin-ban-name="${esc(p.author_name)}" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 hover:bg-amber-600 hover:text-white transition">Chặn web</button>` : ''}
              ` : ''}
              <button type="button" data-comm-save="${p.id}" class="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition ${isSaved ? 'text-amber-600 dark:text-amber-400 bg-amber-500/10' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}">
                <i data-lucide="bookmark" class="w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}"></i>
                <span>${isSaved ? 'Đã lưu' : 'Lưu'}</span>
              </button>
            </div>
          </div>

          ${open ? `
            <div class="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              ${cmts.map(c => {
                const isBest = p.best_comment_id === c.id;
                return `
                  <div class="p-3 rounded-2xl ${isBest ? 'bg-emerald-50/90 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800' : 'bg-slate-50 dark:bg-slate-800/60'}">
                    <div class="flex items-center justify-between gap-2 mb-1">
                      <div class="flex items-center gap-2 flex-wrap">
                        <span class="w-6 h-6 rounded-full bg-gradient-to-br ${avatarGrad(c.author_name)} text-white font-bold text-[10px] flex items-center justify-center">${esc(initials(c.author_name))}</span>
                        <span class="font-bold text-xs">${esc(c.author_name)}</span>
                        ${adminBadgeHtml(c.is_admin)}
                        <span class="text-[10px] text-slate-400">${fmtTime(c.created_at)}</span>
                        ${isBest ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white">Lời giải hay nhất</span>' : ''}
                      </div>
                      <div class="flex items-center gap-2 shrink-0">
                        ${isOwner ? `<button type="button" data-comm-best="${p.id}:${c.id}" class="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline">${isBest ? 'Bỏ ghim' : 'Chọn hay nhất'}</button>` : ''}
                        ${state.isAdmin ? `<button type="button" data-admin-del="community_comments:${c.id}" class="text-[11px] font-bold text-rose-600 hover:underline">Xóa</button>` : ''}
                        ${state.isAdmin && c.client_id !== myId && !c.is_admin ? `<button type="button" data-admin-warn="${esc(c.client_id)}" data-admin-warn-name="${esc(c.author_name)}" class="text-[11px] font-bold text-yellow-600 hover:underline">Cảnh cáo</button><button type="button" data-admin-ban="${esc(c.client_id)}" data-admin-ban-name="${esc(c.author_name)}" class="text-[11px] font-bold text-amber-600 hover:underline">Chặn</button>` : ''}
                      </div>
                    </div>
                    <p class="text-xs text-slate-700 dark:text-slate-200 pl-8 whitespace-pre-line leading-relaxed">${esc(c.body)}</p>
                  </div>
                `;
              }).join('')}
              <form data-comm-cmt-form="${p.id}" class="flex items-center gap-2 pt-1">
                <input type="text" maxlength="2000" placeholder="Viết lời giải hoặc bình luận..." class="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500" />
                <button type="submit" class="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition">Gửi</button>
              </form>
            </div>
          ` : ''}
        </article>
      `;
    }).join('');

    if (window.lucide) window.lucide.createIcons();
  }

  function renderChat() {
    const sidebar = document.getElementById('comm-chat-sidebar');
    const main = document.getElementById('comm-chat-main');
    if (!sidebar || !main) return;

    const isMobile = window.innerWidth < 768;
    if (isMobile) {
      sidebar.style.display = state.mobileShowChat ? 'none' : 'flex';
      main.style.display = state.mobileShowChat ? 'flex' : 'none';
    } else {
      sidebar.style.display = 'flex';
      main.style.display = 'flex';
    }

    const rList = document.getElementById('comm-room-list');
    rList.innerHTML = ROOMS.map(r => {
      const active = r.id === state.activeRoom;
      const msgs = state.messagesByRoom[r.id] || [];
      const last = msgs[msgs.length - 1];
      const unread = state.unreadByRoom[r.id] || 0;
      return `
        <button type="button" data-comm-room="${r.id}" class="w-full flex items-center justify-between gap-2.5 p-2.5 rounded-2xl text-left transition ${active ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 shadow-sm ring-1 ring-blue-500/25' : 'hover:bg-white/70 dark:hover:bg-slate-800/50'}">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="w-9 h-9 rounded-2xl ${active ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white' : 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300'} flex items-center justify-center shrink-0 font-bold text-sm">#</span>
            <div class="min-w-0">
              <div class="text-xs font-bold truncate">${esc(r.name)}</div>
              <div class="text-[11px] text-slate-500 dark:text-slate-400 truncate">${last ? esc(last.body || '[Hình ảnh]') : esc(r.desc)}</div>
            </div>
          </div>
          ${unread > 0 ? `<span class="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold shrink-0">${unread}</span>` : ''}
        </button>
      `;
    }).join('');

    const room = ROOMS.find(r => r.id === state.activeRoom) || ROOMS[0];
    document.getElementById('comm-room-name').textContent = room.name;
    document.getElementById('comm-room-desc').textContent = room.desc;

    const myId = getProfile().clientId;
    const msgs = state.messagesByRoom[room.id] || [];
    const box = document.getElementById('comm-messages');
    if (msgs.length === 0) {
      box.innerHTML = '<div class="h-full flex items-center justify-center text-xs text-slate-400">Chưa có tin nhắn nào trong phòng này. Hãy gửi lời chào đầu tiên!</div>';
    } else {
      box.innerHTML = msgs.map(m => {
        const isMe = m.client_id === myId;
        return `
          <div class="flex ${isMe ? 'justify-end' : 'justify-start'} gap-2">
            ${!isMe ? `<span class="w-8 h-8 rounded-full bg-gradient-to-br ${avatarGrad(m.author_name)} text-white font-bold text-[10px] flex items-center justify-center shrink-0 mt-1">${esc(initials(m.author_name))}</span>` : ''}
            <div class="max-w-[82%] sm:max-w-[72%]">
              <div class="flex items-center gap-1.5 flex-wrap text-[10px] text-slate-400 mb-0.5 px-1 ${isMe ? 'justify-end' : ''}">
                <span>${isMe ? fmtClock(m.created_at) : `${esc(m.author_name)} • ${fmtClock(m.created_at)}`}</span>
                ${adminBadgeHtml(m.is_admin)}
                ${state.isAdmin ? `<button type="button" data-admin-del="community_messages:${m.id}" class="text-[10px] font-bold text-rose-500 hover:underline">Xóa</button>` : ''}
                ${state.isAdmin && !isMe && !m.is_admin ? `<button type="button" data-admin-warn="${esc(m.client_id)}" data-admin-warn-name="${esc(m.author_name)}" class="text-[10px] font-bold text-yellow-600 hover:underline">Cảnh cáo</button><button type="button" data-admin-ban="${esc(m.client_id)}" data-admin-ban-name="${esc(m.author_name)}" class="text-[10px] font-bold text-amber-600 hover:underline">Chặn web</button>` : ''}
              </div>
              <div class="px-3.5 py-2 rounded-2xl text-xs sm:text-sm leading-relaxed ${isMe ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-br-sm' : 'bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-bl-sm'}">
                ${m.body ? `<p class="whitespace-pre-line">${esc(m.body)}</p>` : ''}
                ${m.image_url ? `<img src="${esc(m.image_url)}" alt="Ảnh chat" loading="lazy" class="mt-1.5 max-h-52 max-w-full rounded-xl object-contain" />` : ''}
              </div>
            </div>
          </div>
        `;
      }).join('');
      box.scrollTop = box.scrollHeight;
    }
    if (window.lucide) window.lucide.createIcons();
  }

  async function loadFeed() {
    if (!ensureClient()) return;
    state.loadingFeed = true;
    renderPosts();
    const { data: posts, error } = await sb
      .from('community_posts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

    state.loadingFeed = false;
    if (error) {
      if (error.code === '42P01' || /relation|does not exist|schema cache/i.test(error.message || '')) {
        state.setupMissing = true;
        document.getElementById('comm-setup-warning')?.classList.remove('hidden');
      }
      renderPosts();
      return;
    }
    document.getElementById('comm-setup-warning')?.classList.add('hidden');
    state.posts = posts || [];

    const { data: cmts } = await sb
      .from('community_comments')
      .select('*')
      .order('created_at', { ascending: true })
      .limit(200);
    const map = {};
    (cmts || []).forEach(c => {
      if (!map[c.post_id]) map[c.post_id] = [];
      map[c.post_id].push(c);
    });
    state.commentsByPost = map;
    renderPosts();
  }

  async function loadMessages(roomId) {
    if (!ensureClient()) return;
    const { data, error } = await sb
      .from('community_messages')
      .select('*')
      .eq('room_id', roomId)
      .order('created_at', { ascending: true })
      .limit(80);
    if (!error && data) {
      state.messagesByRoom[roomId] = data;
      renderChat();
    }
  }

  function startRealtime() {
    if (!ensureClient() || realtimeChannel) return;
    realtimeChannel = sb
      .channel('hoa12-community-live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'community_messages' }, (payload) => {
        const msg = payload.new;
        if (!msg) return;
        const arr = state.messagesByRoom[msg.room_id] || (state.messagesByRoom[msg.room_id] = []);
        if (arr.some(m => m.id === msg.id)) return;
        arr.push(msg);
        const isViewing = !document.getElementById('view-community')?.classList.contains('hidden') &&
          state.subTab === 'chat' && state.activeRoom === msg.room_id;
        if (!isViewing && msg.client_id !== getProfile().clientId) {
          state.unreadByRoom[msg.room_id] = (state.unreadByRoom[msg.room_id] || 0) + 1;
          updateUnreadBadges();
        }
        renderChat();
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'community_posts' }, (payload) => {
        const post = payload.new;
        if (!post || state.posts.some(p => p.id === post.id)) return;
        state.posts.unshift(post);
        renderPosts();
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'community_comments' }, (payload) => {
        const c = payload.new;
        if (!c) return;
        const arr = state.commentsByPost[c.post_id] || (state.commentsByPost[c.post_id] = []);
        if (arr.some(x => x.id === c.id)) return;
        arr.push(c);
        renderPosts();
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'community_messages' }, (payload) => {
        const old = payload.old;
        if (!old || !old.id) return;
        Object.keys(state.messagesByRoom).forEach(r => {
          state.messagesByRoom[r] = (state.messagesByRoom[r] || []).filter(m => m.id !== old.id);
        });
        renderChat();
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'community_posts' }, (payload) => {
        const old = payload.old;
        if (!old || !old.id) return;
        state.posts = state.posts.filter(p => p.id !== old.id);
        renderPosts();
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'community_comments' }, (payload) => {
        const old = payload.old;
        if (!old || !old.id) return;
        Object.keys(state.commentsByPost).forEach(pid => {
          state.commentsByPost[pid] = (state.commentsByPost[pid] || []).filter(c => c.id !== old.id);
        });
        renderPosts();
      })
      .subscribe();
  }


  function syncAdminUI() {
    const btn = document.getElementById('comm-btn-admin');
    const lbl = document.getElementById('comm-admin-label');
    if (btn && lbl) {
      if (state.isAdmin) {
        btn.className = 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-extrabold shadow-sm transition';
        lbl.textContent = 'Admin ON';
      } else {
        btn.className = 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-amber-400 text-slate-600 dark:text-slate-300 text-xs font-bold transition';
        lbl.textContent = 'Admin';
      }
    }
    const loginBox = document.getElementById('comm-admin-login-box');
    const panelBox = document.getElementById('comm-admin-panel-box');
    if (loginBox && panelBox) {
      loginBox.style.display = state.isAdmin ? 'none' : 'block';
      panelBox.style.display = state.isAdmin ? 'block' : 'none';
    }
  }

  async function verifyAdminPin(pin, silent) {
    if (!ensureClient() || !pin) return false;
    const { data, error } = await sb.rpc('admin_verify_pin', {
      p_pin: pin,
      p_client_id: getProfile().clientId
    });
    if (error) {
      if (!silent) notify('Chưa chạy SQL Admin trên Supabase: ' + error.message);
      return false;
    }
    if (data === true) {
      state.adminPin = pin;
      state.isAdmin = true;
      try { localStorage.setItem(LS_ADMIN_PIN, pin); } catch (_) {}
      syncAdminUI();
      renderPosts();
      renderChat();
      loadBans();
      if (!silent) notify('Đã bật chế độ Admin!');
      return true;
    }
    if (!silent) notify('Sai mã PIN Admin!');
    state.isAdmin = false;
    state.adminPin = '';
    try { localStorage.removeItem(LS_ADMIN_PIN); } catch (_) {}
    syncAdminUI();
    return false;
  }

  async function loadBans() {
    if (!ensureClient()) return;
    const { data, error } = await sb.from('community_bans').select('*').order('banned_at', { ascending: false });
    if (!error && data) {
      state.bans = data;
      renderBans();
    }
  }

  function renderBans() {
    const cnt = document.getElementById('comm-ban-count');
    const list = document.getElementById('comm-ban-list');
    if (cnt) cnt.textContent = state.bans.length;
    if (!list) return;
    if (state.bans.length === 0) {
      list.innerHTML = '<div class="text-slate-400 text-center py-3">Chưa có tài khoản nào bị Ban.</div>';
      return;
    }
    list.innerHTML = state.bans.map(b => `
      <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700">
        <div class="min-w-0">
          <div class="font-bold text-slate-800 dark:text-slate-100 truncate">${esc(b.display_name || b.client_id)}</div>
          <div class="text-[10px] text-slate-400 truncate">${esc(b.reason || 'Vi phạm nội quy')} • ${fmtTime(b.banned_at)}</div>
        </div>
        <button type="button" data-admin-unban="${esc(b.client_id)}" class="shrink-0 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold">Gỡ ban</button>
      </div>
    `).join('');
  }

  async function handleAdminAction(e) {
    const delBtn = e.target.closest('[data-admin-del]');
    if (delBtn && state.isAdmin) {
      const [table, id] = delBtn.dataset.adminDel.split(':');
      if (!confirm('Xóa nội dung này vĩnh viễn?')) return;
      const { data, error } = await sb.rpc('admin_delete_item', {
        p_pin: state.adminPin,
        p_table: table,
        p_id: id
      });
      if (error || !data) { notify('Không xóa được: ' + (error?.message || 'Sai quyền')); return; }
      if (table === 'community_posts') {
        state.posts = state.posts.filter(p => p.id !== id);
        renderPosts();
      } else if (table === 'community_comments') {
        Object.keys(state.commentsByPost).forEach(pid => {
          state.commentsByPost[pid] = (state.commentsByPost[pid] || []).filter(c => c.id !== id);
        });
        renderPosts();
      } else if (table === 'community_messages') {
        Object.keys(state.messagesByRoom).forEach(r => {
          state.messagesByRoom[r] = (state.messagesByRoom[r] || []).filter(m => m.id !== id);
        });
        renderChat();
      }
      notify('Đã xóa nội dung!');
      return true;
    }

    const warnBtn = e.target.closest('[data-admin-warn]');
    if (warnBtn && state.isAdmin) {
      const cid = warnBtn.dataset.adminWarn;
      const name = warnBtn.dataset.adminWarnName || 'Người dùng';
      const msg = prompt('Nhập nội dung cảnh cáo gửi trực tiếp lên màn hình của "' + name + '":', 'Vui lòng giữ lịch sự và tuân thủ nội quy web.');
      if (!msg || !msg.trim()) return true;
      const { data, error } = await sb.rpc('admin_warn_user', {
        p_pin: state.adminPin,
        p_client_id: cid,
        p_name: name,
        p_message: msg.trim()
      });
      if (error || !data) { notify('Không gửi cảnh cáo được: ' + (error?.message || 'Chưa chạy SQL cảnh cáo')); return true; }
      notify('Đã gửi cảnh cáo tới "' + name + '"!');
      return true;
    }

    const banBtn = e.target.closest('[data-admin-ban]');
    if (banBtn && state.isAdmin) {
      const cid = banBtn.dataset.adminBan;
      const name = banBtn.dataset.adminBanName || 'Người dùng';
      const reason = prompt('Nhập lý do CHẶN TOÀN WEB đối với "' + name + '" (bỏ qua nếu Hủy):', 'Vi phạm nội quy cộng đồng');
      if (reason === null) return true;
      const { data, error } = await sb.rpc('admin_ban_user', {
        p_pin: state.adminPin,
        p_client_id: cid,
        p_name: name,
        p_reason: (reason.trim() || 'Vi phạm nội quy cộng đồng')
      });
      if (error || !data) { notify('Không chặn được: ' + (error?.message || 'Sai quyền')); return true; }
      notify('Đã chặn truy cập toàn web đối với "' + name + '"!');
      loadBans();
      return true;
    }
    return false;
  }

  function bindEvents() {
    document.querySelectorAll('.comm-sub-btn').forEach(btn => {
      btn.addEventListener('click', () => switchSubTab(btn.dataset.commSub));
    });
    document.getElementById('comm-go-chat').addEventListener('click', () => switchSubTab('chat'));
    document.getElementById('comm-btn-profile').addEventListener('click', () => openProfileModal());
    document.getElementById('comm-profile-close').addEventListener('click', () => {
      const _pm = document.getElementById('comm-profile-modal'); _pm.classList.add('hidden'); _pm.style.display = 'none';
    });
    document.getElementById('comm-profile-save').addEventListener('click', () => {
      const name = document.getElementById('comm-input-name').value.trim();
      const role = document.getElementById('comm-input-role').value;
      if (!name) { notify('Vui lòng nhập tên hiển thị'); return; }
      const p = saveProfile(name, role);
      syncProfileUI();
      const _pm = document.getElementById('comm-profile-modal'); _pm.classList.add('hidden'); _pm.style.display = 'none';
      notify('Đã lưu tên "' + p.name + '"');
      if (pendingAfterProfile) {
        const fn = pendingAfterProfile;
        pendingAfterProfile = null;
        fn(p);
      }
    });

    document.getElementById('comm-btn-refresh').addEventListener('click', () => {
      loadFeed();
      loadMessages(state.activeRoom);
      notify('Đã làm mới dữ liệu');
    });

    document.querySelectorAll('[data-comm-sym]').forEach(btn => {
      btn.addEventListener('click', () => {
        const ta = document.getElementById('comm-post-body');
        const s = ta.selectionStart || ta.value.length;
        const e = ta.selectionEnd || ta.value.length;
        ta.value = ta.value.slice(0, s) + btn.dataset.commSym + ta.value.slice(e);
        ta.focus();
      });
    });

    document.getElementById('comm-post-img').addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      state.composerFile = f;
      const r = new FileReader();
      r.onload = () => {
        state.composerPreview = r.result;
        document.getElementById('comm-img-preview').src = r.result;
        document.getElementById('comm-img-preview-wrap').classList.remove('hidden');
      };
      r.readAsDataURL(f);
      e.target.value = '';
    });
    document.getElementById('comm-clear-img').addEventListener('click', () => {
      state.composerFile = null;
      state.composerPreview = null;
      document.getElementById('comm-img-preview-wrap').classList.add('hidden');
    });
    document.getElementById('comm-clear-linked').addEventListener('click', () => {
      state.linkedQ = null;
      syncLinkedQ();
    });

    document.getElementById('comm-submit-post').addEventListener('click', () => {
      const title = document.getElementById('comm-post-title').value.trim();
      const body = document.getElementById('comm-post-body').value.trim();
      if (!title && !body) { notify('Hãy nhập tiêu đề hoặc nội dung bài viết'); return; }
      requireName(async (profile) => {
        if (!ensureClient()) { notify('Chưa kết nối được Supabase'); return; }
        const btn = document.getElementById('comm-submit-post');
        btn.disabled = true;
        let imageUrl = null;
        if (state.composerFile) imageUrl = await uploadImage(state.composerFile);

        const payload = {
          client_id: profile.clientId,
          author_name: profile.name,
          author_role: profile.role,
          tag: document.getElementById('comm-post-tag').value,
          title: title || 'Hỏi đáp bài tập Hóa 12',
          body: body || 'Nhờ mọi người xem giúp câu hỏi đính kèm bên dưới ạ!',
          linked_q: state.linkedQ,
          image_url: imageUrl
        };
        const { data, error } = await sb.from('community_posts').insert(payload).select().single();
        btn.disabled = false;
        if (error) { notify('Lỗi đăng bài: ' + error.message); return; }

        if (data && !state.posts.some(p => p.id === data.id)) {
          state.posts.unshift(data);
        }
        state.linkedQ = null;
        state.composerFile = null;
        document.getElementById('comm-post-title').value = '';
        document.getElementById('comm-post-body').value = '';
        document.getElementById('comm-img-preview-wrap').classList.add('hidden');
        syncLinkedQ();
        renderPosts();
        notify('Đã đăng bài lên cộng đồng!');
      });
    });

    document.getElementById('comm-tag-bar').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-comm-filter]');
      if (!btn) return;
      state.activeTag = btn.dataset.commFilter;
      renderTagBar();
      renderPosts();
    });
    document.getElementById('comm-search').addEventListener('input', (e) => {
      state.search = e.target.value.trim();
      renderPosts();
    });
    document.getElementById('comm-sort').addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      renderPosts();
    });

    document.getElementById('comm-posts-list').addEventListener('click', async (e) => {
      if (await handleAdminAction(e)) return;
      const likeBtn = e.target.closest('[data-comm-like]');
      if (likeBtn) {
        const pid = likeBtn.dataset.commLike;
        const p = state.posts.find(x => x.id === pid);
        if (!p || !ensureClient()) return;
        const delta = likedPosts.has(pid) ? -1 : 1;
        if (delta > 0) likedPosts.add(pid); else likedPosts.delete(pid);
        saveSet(LS_LIKED, likedPosts);
        p.likes_count = Math.max(0, (p.likes_count || 0) + delta);
        renderPosts();
        await sb.rpc('increment_post_likes', { p_id: pid, p_delta: delta });
        return;
      }
      const saveBtn = e.target.closest('[data-comm-save]');
      if (saveBtn) {
        const pid = saveBtn.dataset.commSave;
        if (savedPosts.has(pid)) savedPosts.delete(pid); else savedPosts.add(pid);
        saveSet(LS_SAVED, savedPosts);
        renderPosts();
        return;
      }
      const toggleBtn = e.target.closest('[data-comm-toggle-cmt]');
      if (toggleBtn) {
        const pid = toggleBtn.dataset.commToggleCmt;
        state.openComments[pid] = !state.openComments[pid];
        renderPosts();
        return;
      }
      const bestBtn = e.target.closest('[data-comm-best]');
      if (bestBtn) {
        const [pid, cid] = bestBtn.dataset.commBest.split(':');
        const p = state.posts.find(x => x.id === pid);
        if (!p || !ensureClient()) return;
        const nextBest = p.best_comment_id === cid ? null : cid;
        const { error } = await sb.rpc('set_best_comment', {
          p_post_id: pid,
          p_client_id: getProfile().clientId,
          p_comment_id: nextBest
        });
        if (!error) {
          p.best_comment_id = nextBest;
          renderPosts();
          notify(nextBest ? 'Đã ghim lời giải hay nhất!' : 'Đã bỏ ghim');
        }
      }
    });

    document.getElementById('comm-posts-list').addEventListener('submit', (e) => {
      const form = e.target.closest('[data-comm-cmt-form]');
      if (!form) return;
      e.preventDefault();
      const input = form.querySelector('input');
      const body = input.value.trim();
      if (!body) return;
      const pid = form.dataset.commCmtForm;
      requireName(async (profile) => {
        if (!ensureClient()) return;
        const { data, error } = await sb.from('community_comments').insert({
          post_id: pid,
          client_id: profile.clientId,
          author_name: profile.name,
          body
        }).select().single();
        if (error) { notify('Lỗi gửi bình luận: ' + error.message); return; }
        input.value = '';
        const arr = state.commentsByPost[pid] || (state.commentsByPost[pid] = []);
        if (data && !arr.some(x => x.id === data.id)) arr.push(data);
        renderPosts();
      });
    });

    // Chat events
    document.getElementById('comm-room-list').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-comm-room]');
      if (!btn) return;
      state.activeRoom = btn.dataset.commRoom;
      state.unreadByRoom[state.activeRoom] = 0;
      state.mobileShowChat = true;
      updateUnreadBadges();
      renderChat();
      loadMessages(state.activeRoom);
    });
    document.getElementById('comm-chat-back').addEventListener('click', () => {
      state.mobileShowChat = false;
      renderChat();
    });
    document.getElementById('comm-chat-img').addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      state.chatFile = f;
      const r = new FileReader();
      r.onload = () => {
        state.chatPreview = r.result;
        document.getElementById('comm-chat-img-preview').src = r.result;
        document.getElementById('comm-chat-img-wrap').classList.remove('hidden');
      };
      r.readAsDataURL(f);
      e.target.value = '';
    });
    document.getElementById('comm-chat-clear-img').addEventListener('click', () => {
      state.chatFile = null;
      document.getElementById('comm-chat-img-wrap').classList.add('hidden');
    });
    document.getElementById('comm-chat-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('comm-chat-input');
      const submitBtn = e.target.querySelector('button[type="submit"]');
      const body = input.value.trim();
      if (!body && !state.chatFile) return;
      requireName(async (profile) => {
        if (!ensureClient()) { notify('Chưa kết nối được Supabase, thử tải lại trang'); return; }
        if (submitBtn) submitBtn.disabled = true;
        try {
          let imageUrl = null;
          if (state.chatFile) imageUrl = await uploadImage(state.chatFile);
          const { data, error } = await sb.from('community_messages').insert({
            room_id: state.activeRoom,
            client_id: profile.clientId,
            author_name: profile.name,
            body,
            image_url: imageUrl
          }).select().single();
          if (error) { notify('Lỗi gửi tin: ' + error.message); return; }
          input.value = '';
          state.chatFile = null;
          document.getElementById('comm-chat-img-wrap').classList.add('hidden');
          if (data) {
            const arr = state.messagesByRoom[state.activeRoom] || (state.messagesByRoom[state.activeRoom] = []);
            if (!arr.some(m => m.id === data.id)) arr.push(data);
            renderChat();
          }
        } catch (err) {
          notify('Không gửi được tin: ' + (err?.message || 'Lỗi mạng'));
        } finally {
          if (submitBtn) submitBtn.disabled = false;
        }
      });
    });

    // Admin events
    document.getElementById('comm-btn-admin').addEventListener('click', () => {
      const m = document.getElementById('comm-admin-modal');
      m.classList.remove('hidden');
      m.style.display = 'flex';
      syncAdminUI();
      if (state.isAdmin) loadBans();
      else document.getElementById('comm-admin-pin-input')?.focus();
    });
    document.getElementById('comm-admin-close').addEventListener('click', () => {
      const m = document.getElementById('comm-admin-modal');
      m.classList.add('hidden');
      m.style.display = 'none';
    });
    document.getElementById('comm-admin-unlock').addEventListener('click', async () => {
      const pin = document.getElementById('comm-admin-pin-input').value.trim();
      if (!pin) { notify('Vui lòng nhập mã PIN'); return; }
      const ok = await verifyAdminPin(pin, false);
      if (ok) document.getElementById('comm-admin-pin-input').value = '';
    });
    document.getElementById('comm-admin-pin-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') document.getElementById('comm-admin-unlock').click();
    });
    document.getElementById('comm-admin-logout').addEventListener('click', () => {
      state.isAdmin = false;
      state.adminPin = '';
      try { localStorage.removeItem(LS_ADMIN_PIN); } catch (_) {}
      syncAdminUI();
      renderPosts();
      renderChat();
      notify('Đã tắt chế độ Admin');
    });
    document.getElementById('comm-ban-refresh').addEventListener('click', () => loadBans());
    document.getElementById('comm-ban-list').addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-admin-unban]');
      if (!btn || !state.isAdmin) return;
      const cid = btn.dataset.adminUnban;
      const { data, error } = await sb.rpc('admin_unban_user', {
        p_pin: state.adminPin,
        p_client_id: cid
      });
      if (error || !data) { notify('Không gỡ ban được'); return; }
      notify('Đã gỡ Ban!');
      loadBans();
    });
    document.getElementById('comm-messages').addEventListener('click', (e) => {
      handleAdminAction(e);
    });

    window.addEventListener('resize', () => {
      if (state.subTab === 'chat') renderChat();
    });
  }

  window.Hoa12Community = {
    onTabOpen() {
      renderShell();
      if (!initialized) {
        initialized = true;
        if (state.adminPin) verifyAdminPin(state.adminPin, true);
        loadFeed();
        loadMessages(state.activeRoom);
        startRealtime();
      } else {
        renderPosts();
        if (state.subTab === 'chat') renderChat();
      }
    },
    askQuestion(q) {
      if (!q) return;
      renderShell();
      state.linkedQ = {
        id: q.id,
        bank: q.chapter || q.bank || 'Hóa Học 12',
        label: q.level || (q.type === 'tf' ? 'Đúng / Sai' : q.type === 'sa' ? 'Trả lời ngắn' : 'Trắc nghiệm'),
        stem: stripHtml(q.stem).slice(0, 420)
      };
      syncLinkedQ();
      switchSubTab('feed');
      const titleEl = document.getElementById('comm-post-title');
      if (titleEl && !titleEl.value.trim()) {
        titleEl.value = `Nhờ giải giúp câu ${q.chapter || 'Hóa 12'} (${q.id})`;
      }
      const tabBtn = document.querySelector('.tab-btn[data-tab="community"]');
      if (tabBtn) tabBtn.click();
      setTimeout(() => document.getElementById('comm-post-body')?.focus(), 120);
      notify('Đã đính kèm câu hỏi sang khung đăng bài Cộng đồng!');
    }
  };
})();

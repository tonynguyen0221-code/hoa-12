// Hóa Học 12 Studio — Trang chủ / Giới thiệu (Landing Dashboard hiện đại)
(function () {
  const LS_SKIP_HOME = 'hoa12_skip_home_v1';
  const LS_STREAK = 'hoa12_streak_v1';
  const LS_TARGET = 'hoa12_study_target_v1';
  const DEFAULT_EXAM_ISO = '2027-06-11T07:30:00+07:00';

  let tickTimer = null;

  function loadJSON(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v ? JSON.parse(v) : fallback;
    } catch (_) { return fallback; }
  }

  function dateKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function getSkip() {
    try { return localStorage.getItem(LS_SKIP_HOME) === '1'; } catch (_) { return false; }
  }
  function setSkip(v) {
    try { localStorage.setItem(LS_SKIP_HOME, v ? '1' : '0'); } catch (_) {}
  }

  function getCountdown() {
    const t = loadJSON(LS_TARGET, { label: 'TN THPT 2027 (dự kiến)', iso: DEFAULT_EXAM_ISO });
    const diff = Math.max(0, new Date(t.iso || DEFAULT_EXAM_ISO).getTime() - Date.now());
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    return { label: t.label || 'TN THPT 2027', days, hours, mins };
  }

  function getStreakInfo() {
    const s = loadJSON(LS_STREAK, { streak: 0, lastDoneDate: '', todaySec: 0 });
    return {
      streak: s.streak || 0,
      lit: s.lastDoneDate === dateKey(),
      sec: Math.min(60, s.todaySec || 0)
    };
  }

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function buildOverlay() {
    if (document.getElementById('hoa12-home-overlay')) return;

    const el = document.createElement('div');
    el.id = 'hoa12-home-overlay';
    el.style.cssText = 'position:fixed;inset:0;z-index:45;overflow-y:auto;-webkit-overflow-scrolling:touch;';
    el.className = 'bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100';

    el.innerHTML = `
      <div class="relative min-h-screen flex flex-col justify-between">
        <!-- Soft gradient backdrop -->
        <div class="pointer-events-none fixed inset-0 overflow-hidden -z-10">
          <div class="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-blue-500/15 dark:bg-blue-500/10 blur-3xl"></div>
          <div class="absolute top-32 -right-24 w-96 h-96 rounded-full bg-violet-500/15 dark:bg-violet-500/10 blur-3xl"></div>
          <div class="absolute bottom-0 left-1/3 w-80 h-80 rounded-full bg-orange-400/10 blur-3xl"></div>
        </div>

        <div class="max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
          <!-- Top Mini Bar -->
          <div class="flex items-center justify-between gap-3">
            <div class="flex items-center gap-2.5">
              <div class="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-blue-500/25">
                <i data-lucide="flask-conical" class="w-5 h-5"></i>
              </div>
              <div>
                <div class="font-extrabold text-sm sm:text-base leading-tight">Hóa Học 12 Studio</div>
                <div class="text-[11px] text-slate-500 dark:text-slate-400">Ôn thi tốt nghiệp THPT • GDPT 2018</div>
              </div>
            </div>
            <button id="home-skip-btn" type="button" class="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 hover:border-blue-400 text-xs font-bold text-slate-600 dark:text-slate-300 transition">
              Vào thẳng câu hỏi →
            </button>
          </div>

          <!-- Hero Card -->
          <section class="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700 text-white p-6 sm:p-10 shadow-xl shadow-indigo-500/20">
            <div class="pointer-events-none absolute -right-12 -top-12 w-56 h-56 rounded-full bg-white/10 blur-2xl"></div>
            <div class="pointer-events-none absolute -left-10 -bottom-16 w-64 h-64 rounded-full bg-amber-300/15 blur-3xl"></div>

            <div class="relative space-y-4 max-w-2xl">
              <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur text-[11px] font-bold">
                <span>✨</span> Miễn phí • Chuẩn cấu trúc Bộ GD&amp;ĐT 2027
              </span>
              <h1 class="text-2xl sm:text-4xl font-extrabold leading-tight tracking-tight">
                Chinh phục điểm 9+ Hóa học ngay trên một trang web
              </h1>
              <p class="text-sm sm:text-base text-white/85 leading-relaxed">
                Luyện tập thông minh theo từng chương, thi thử bấm giờ, soi bẫy từng câu với <strong>Gia sư AI Gemini</strong> và trao đổi cùng cộng đồng học tập 24/7.
              </p>

              <div class="flex flex-wrap items-center gap-3 pt-2">
                <button id="home-cta-start" type="button" class="px-5 py-3 rounded-2xl bg-white text-indigo-700 hover:bg-blue-50 font-extrabold text-sm shadow-lg transition inline-flex items-center gap-2">
                  <span>Bắt đầu luyện ngay</span>
                  <span>→</span>
                </button>
                <button id="home-cta-exam" type="button" class="px-5 py-3 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur text-white font-bold text-sm border border-white/25 transition inline-flex items-center gap-2">
                  <i data-lucide="timer" class="w-4 h-4"></i>
                  <span>Thi thử 50 phút</span>
                </button>
              </div>
            </div>

            <!-- Live Stats Row -->
            <div class="relative mt-7 grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
              <div class="rounded-2xl bg-white/15 backdrop-blur p-3.5 border border-white/10">
                <div class="text-xl sm:text-2xl font-extrabold tabular-nums">9.377+</div>
                <div class="text-[11px] text-white/80 font-medium">Câu hỏi có lời giải</div>
              </div>
              <div class="rounded-2xl bg-white/15 backdrop-blur p-3.5 border border-white/10">
                <div class="text-xl sm:text-2xl font-extrabold tabular-nums">1.612</div>
                <div class="text-[11px] text-white/80 font-medium">Hình ảnh &amp; đồ thị</div>
              </div>
              <div class="rounded-2xl bg-white/15 backdrop-blur p-3.5 border border-white/10">
                <div id="home-cd-val" class="text-xl sm:text-2xl font-extrabold tabular-nums">-- ngày</div>
                <div id="home-cd-lbl" class="text-[11px] text-white/80 font-medium truncate">Đếm ngược TN THPT</div>
              </div>
              <div class="rounded-2xl bg-white/15 backdrop-blur p-3.5 border border-white/10">
                <div id="home-stk-val" class="text-xl sm:text-2xl font-extrabold tabular-nums">🔥 0</div>
                <div id="home-stk-lbl" class="text-[11px] text-white/80 font-medium">Chuỗi học mỗi ngày</div>
              </div>
            </div>
          </section>

          <!-- Quick Start Feature Cards -->
          <section class="space-y-3">
            <h2 class="font-extrabold text-sm sm:text-base text-slate-800 dark:text-slate-100">Bạn muốn bắt đầu với phần nào?</h2>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <button type="button" data-home-go="practice" class="text-left group p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-blue-400 hover:shadow-md transition flex items-start gap-3.5">
                <span class="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <i data-lucide="book-open" class="w-5 h-5"></i>
                </span>
                <div>
                  <div class="font-extrabold text-sm group-hover:text-blue-600 transition">Luyện tập theo chương</div>
                  <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">Đủ Hóa 10, 11, 12 • lọc nhanh Trắc nghiệm, Đúng/Sai, Trả lời ngắn.</p>
                </div>
              </button>

              <button type="button" data-home-go="exam" class="text-left group p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-indigo-400 hover:shadow-md transition flex items-start gap-3.5">
                <span class="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <i data-lucide="timer" class="w-5 h-5"></i>
                </span>
                <div>
                  <div class="font-extrabold text-sm group-hover:text-indigo-600 transition">Phòng Thi thử chuẩn Bộ</div>
                  <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">18 TN / 4 Đ-S / 6 TLN • bấm giờ thật, chấm điểm &amp; xem giải chi tiết.</p>
                </div>
              </button>

              <button type="button" data-home-go="ai" class="text-left group p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-violet-400 hover:shadow-md transition flex items-start gap-3.5">
                <span class="w-10 h-10 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                  <i data-lucide="sparkles" class="w-5 h-5"></i>
                </span>
                <div>
                  <div class="font-extrabold text-sm group-hover:text-violet-600 transition">Gia sư AI Gemini</div>
                  <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">Hỏi bài tự do, gửi ảnh đề chụp, phân tích bẫy &amp; cân bằng PTHH.</p>
                </div>
              </button>

              <button type="button" data-home-go="study" class="text-left group p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-emerald-400 hover:shadow-md transition flex items-start gap-3.5">
                <span class="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <i data-lucide="calendar-clock" class="w-5 h-5"></i>
                </span>
                <div>
                  <div class="font-extrabold text-sm group-hover:text-emerald-600 transition">Lịch học &amp; Đếm ngược</div>
                  <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">Tự đặt mục tiêu số câu mỗi ngày và xem nhiệm vụ chung từ Admin.</p>
                </div>
              </button>

              <button type="button" data-home-go="community" class="text-left group p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-amber-400 hover:shadow-md transition flex items-start gap-3.5">
                <span class="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <i data-lucide="messages-square" class="w-5 h-5"></i>
                </span>
                <div>
                  <div class="font-extrabold text-sm group-hover:text-amber-600 transition">Cộng đồng &amp; Chat nhóm</div>
                  <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">Đăng câu khó, chia sẻ mẹo giải và nhắn tin realtime cùng bạn bè.</p>
                </div>
              </button>

              <button type="button" data-home-go="formulas" class="text-left group p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-rose-400 hover:shadow-md transition flex items-start gap-3.5">
                <span class="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <i data-lucide="sigma" class="w-5 h-5"></i>
                </span>
                <div>
                  <div class="font-extrabold text-sm group-hover:text-rose-600 transition">Công thức &amp; Phương pháp</div>
                  <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">Tra cứu nhanh công thức tính toán, dãy điện hóa và mẹo nhớ gọn.</p>
                </div>
              </button>
            </div>
          </section>

          <!-- Footer Controls -->
          <div class="pt-2 pb-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/70 dark:border-slate-800/70 text-xs text-slate-500 dark:text-slate-400">
            <label class="inline-flex items-center gap-2 cursor-pointer select-none">
              <input id="home-skip-chk" type="checkbox" class="rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
              <span>Lần sau vào thẳng phần Luyện tập</span>
            </label>
            <span>Mẹo: Bấm vào logo <strong>Hóa Học 12 Studio</strong> để quay lại Trang chủ bất cứ lúc nào.</span>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(el);
    document.body.style.overflow = 'hidden';

    const chk = document.getElementById('home-skip-chk');
    if (chk) {
      chk.checked = getSkip();
      chk.addEventListener('change', () => setSkip(chk.checked));
    }

    document.getElementById('home-skip-btn').addEventListener('click', () => closeHome('practice'));
    document.getElementById('home-cta-start').addEventListener('click', () => closeHome('practice'));
    document.getElementById('home-cta-exam').addEventListener('click', () => closeHome('exam'));

    el.querySelectorAll('[data-home-go]').forEach(btn => {
      btn.addEventListener('click', () => closeHome(btn.dataset.homeGo));
    });

    updateLiveCards();
    if (!tickTimer) tickTimer = setInterval(updateLiveCards, 1000);
    if (window.lucide) window.lucide.createIcons();
  }

  function updateLiveCards() {
    const cdVal = document.getElementById('home-cd-val');
    const cdLbl = document.getElementById('home-cd-lbl');
    if (cdVal) {
      const c = getCountdown();
      cdVal.textContent = `${c.days} ngày`;
      if (cdLbl) cdLbl.textContent = `Còn ${c.hours}g ${c.mins}p • ${escapeHtml(c.label)}`;
    }
    const stkVal = document.getElementById('home-stk-val');
    const stkLbl = document.getElementById('home-stk-lbl');
    if (stkVal) {
      const st = getStreakInfo();
      stkVal.textContent = `🔥 ${st.streak}`;
      if (stkLbl) stkLbl.textContent = st.lit ? 'Hôm nay đã giữ lửa ✓' : `Học ${60 - st.sec}s nữa để giữ lửa`;
    }
  }

  function closeHome(target) {
    const el = document.getElementById('hoa12-home-overlay');
    if (el) {
      el.style.transition = 'opacity 180ms ease';
      el.style.opacity = '0';
      setTimeout(() => {
        el.remove();
        document.body.style.overflow = '';
      }, 180);
    } else {
      document.body.style.overflow = '';
    }

    if (target === 'ai') {
      window.Hoa12Gemini?.open();
    } else if (target) {
      const tabBtn = document.querySelector(`[data-tab="${target}"]`);
      if (tabBtn) tabBtn.click();
    }
  }

  function hookLogoReopen() {
    const h1 = document.querySelector('header h1');
    if (!h1) return;
    const brand = h1.closest('div.flex.items-center.gap-2\\.5');
    if (brand) {
      brand.style.cursor = 'pointer';
      brand.title = 'Mở lại Trang chủ / Giới thiệu';
      brand.addEventListener('click', () => buildOverlay());
    }
  }

  window.Hoa12Home = { open: buildOverlay, close: closeHome };

  function boot() {
    hookLogoReopen();
    if (!getSkip()) buildOverlay();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();

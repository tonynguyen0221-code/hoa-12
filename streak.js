// Hóa Học 12 Studio — Chuỗi ngày học lửa (Streak kiểu Duolingo / TikTok)
(function () {
  const LS_KEY = 'hoa12_streak_v1';
  const GOAL_SEC = 60; // 1 phút mỗi ngày để giữ lửa

  function dateKey(offsetDays) {
    const d = new Date();
    if (offsetDays) d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return { streak: 0, best: 0, todayDate: dateKey(0), todaySec: 0, lastDoneDate: '', history: {} };
  }

  function saveData(d) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(d)); } catch (_) {}
  }

  let data = loadData();
  let timer = null;

  function reconcileDay() {
    const today = dateKey(0);
    const yesterday = dateKey(-1);
    let lost = false;

    if (data.todayDate !== today) {
      data.todayDate = today;
      data.todaySec = 0;
    }

    // Nếu bỏ qua >= 1 ngày hoàn toàn -> mất chuỗi, phải cày lại từ 0
    if (data.lastDoneDate && data.lastDoneDate !== today && data.lastDoneDate !== yesterday) {
      if (data.streak > 0) lost = true;
      data.streak = 0;
    }

    // Giữ lịch sử 14 ngày gần nhất cho gọn
    const keys = Object.keys(data.history || {}).sort();
    if (keys.length > 14) {
      keys.slice(0, keys.length - 14).forEach(k => delete data.history[k]);
    }
    saveData(data);
    return lost;
  }

  function notify(msg) {
    const el = document.getElementById('toast');
    if (el) {
      el.textContent = msg;
      el.classList.remove('hidden');
      clearTimeout(el._stkT);
      el._stkT = setTimeout(() => el.classList.add('hidden'), 3200);
    }
  }

  function injectStyles() {
    if (document.getElementById('hoa12-streak-css')) return;
    const style = document.createElement('style');
    style.id = 'hoa12-streak-css';
    style.textContent = `
      @keyframes streakPulse {
        0%, 100% { transform: scale(1) rotate(-2deg); filter: drop-shadow(0 0 6px rgba(249,115,22,0.55)); }
        50% { transform: scale(1.12) rotate(3deg); filter: drop-shadow(0 0 14px rgba(239,68,68,0.85)); }
      }
      .streak-flame-lit { animation: streakPulse 1.8s ease-in-out infinite; display: inline-block; }
      .streak-pill-lit {
        background: linear-gradient(135deg, #f97316, #ef4444) !important;
        color: #ffffff !important;
        border-color: transparent !important;
        box-shadow: 0 4px 12px rgba(249, 115, 22, 0.35);
      }
      .streak-pill-warm {
        background: rgba(255, 237, 213, 0.9);
        color: #c2410c;
        border-color: #fdba74 !important;
      }
      .dark .streak-pill-warm {
        background: rgba(124, 45, 18, 0.45);
        color: #fdba74;
        border-color: rgba(251, 146, 60, 0.4) !important;
      }
    `;
    document.head.appendChild(style);
  }

  function mountUI() {
    if (document.getElementById('streak-header-btn')) return;
    const anchor = document.getElementById('btn-exam-paper');
    if (!anchor || !anchor.parentNode) return;

    const btn = document.createElement('button');
    btn.id = 'streak-header-btn';
    btn.type = 'button';
    btn.title = 'Chuỗi ngày học liên tiếp (1 phút/ngày để giữ lửa)';
    btn.className = 'inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 transition cursor-pointer shrink-0';
    btn.innerHTML = `<span id="stk-btn-flame">🔥</span><span id="stk-btn-count" class="tabular-nums">0</span>`;
    btn.addEventListener('click', openModal);
    anchor.parentNode.insertBefore(btn, anchor);

    // Modal chi tiết chuỗi
    const modal = document.createElement('div');
    modal.id = 'streak-modal';
    modal.style.cssText = 'display:none';
    modal.className = 'fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4';
    modal.innerHTML = `
      <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-sm p-5 text-center space-y-4">
        <div class="flex justify-end -mb-4">
          <button id="stk-modal-close" type="button" class="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500">✕</button>
        </div>
        <div>
          <div id="stk-big-flame" class="text-6xl leading-none select-none">🔥</div>
          <div class="mt-2 text-3xl font-extrabold tabular-nums text-slate-900 dark:text-white"><span id="stk-big-count">0</span> ngày</div>
          <p id="stk-status-text" class="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1"></p>
        </div>

        <div class="p-3.5 rounded-2xl bg-orange-50/80 dark:bg-orange-950/30 border border-orange-200/80 dark:border-orange-900/60 text-left space-y-1.5">
          <div class="flex items-center justify-between text-xs font-bold text-orange-800 dark:text-orange-200">
            <span>Mục tiêu giữ lửa hôm nay</span>
            <span id="stk-prog-label" class="tabular-nums">0/60s</span>
          </div>
          <div class="h-2.5 rounded-full bg-orange-200/70 dark:bg-orange-900/50 overflow-hidden">
            <div id="stk-prog-bar" class="h-full rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 transition-all duration-300" style="width:0%"></div>
          </div>
          <p class="text-[11px] text-orange-700/80 dark:text-orange-300/80">Chỉ cần mở web học <strong>1 phút mỗi ngày</strong> là lửa cháy sáng. Nghỉ 1 ngày sẽ mất chuỗi và phải cày lại từ đầu!</p>
        </div>

        <div>
          <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">7 ngày gần nhất</div>
          <div id="stk-week-grid" class="grid grid-cols-7 gap-1.5"></div>
        </div>

        <div class="flex items-center justify-between px-3 py-2 rounded-2xl bg-slate-50 dark:bg-slate-800/70 text-xs">
          <span class="text-slate-500 dark:text-slate-400 font-medium">Kỷ lục cao nhất</span>
          <span class="font-extrabold text-orange-600 dark:text-orange-400">🏆 <span id="stk-best-count">0</span> ngày</span>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => { if (e.target.id === 'streak-modal') closeModal(); });
    document.getElementById('stk-modal-close').addEventListener('click', closeModal);
  }

  function showCelebratePopup(count) {
    const old = document.getElementById('stk-celebrate');
    if (old) old.remove();
    const pop = document.createElement('div');
    pop.id = 'stk-celebrate';
    pop.style.cssText = 'position:fixed;inset:0;z-index:99990;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(15,23,42,0.55);backdrop-filter:blur(4px);';
    pop.innerHTML = `
      <div class="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-xs w-full text-center shadow-2xl border border-orange-200 dark:border-orange-800 space-y-3">
        <div class="text-6xl streak-flame-lit">🔥</div>
        <div class="text-2xl font-extrabold text-orange-600 dark:text-orange-400">Chuỗi ${count} ngày!</div>
        <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">Bạn đã hoàn thành 1 phút học hôm nay. Nhớ quay lại ngày mai để giữ lửa nhé!</p>
        <button id="stk-cel-ok" type="button" class="w-full py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-red-500 text-white font-extrabold text-sm shadow-md hover:brightness-110 transition">Tiếp tục cày thôi!</button>
      </div>
    `;
    document.body.appendChild(pop);
    document.getElementById('stk-cel-ok').addEventListener('click', () => pop.remove());
    setTimeout(() => pop.remove(), 5500);
  }

  function renderUI() {
    const today = dateKey(0);
    const isLit = data.lastDoneDate === today;
    const btn = document.getElementById('streak-header-btn');
    const flame = document.getElementById('stk-btn-flame');
    const cnt = document.getElementById('stk-btn-count');

    if (btn && flame && cnt) {
      btn.classList.remove('streak-pill-lit', 'streak-pill-warm');
      if (isLit) {
        btn.classList.add('streak-pill-lit');
        flame.className = 'streak-flame-lit';
        flame.style.opacity = '1';
        cnt.textContent = data.streak;
      } else {
        btn.classList.add('streak-pill-warm');
        flame.className = '';
        flame.style.opacity = '0.75';
        cnt.textContent = data.streak > 0 ? data.streak : `${Math.min(GOAL_SEC, data.todaySec)}s`;
      }
    }

    // Modal DOM
    const bigFlame = document.getElementById('stk-big-flame');
    const bigCnt = document.getElementById('stk-big-count');
    const status = document.getElementById('stk-status-text');
    const progLbl = document.getElementById('stk-prog-label');
    const progBar = document.getElementById('stk-prog-bar');
    const bestEl = document.getElementById('stk-best-count');
    const weekGrid = document.getElementById('stk-week-grid');

    if (!bigCnt) return;
    bigCnt.textContent = data.streak;
    if (bestEl) bestEl.textContent = data.best || data.streak;
    if (bigFlame) {
      bigFlame.className = isLit ? 'text-6xl leading-none select-none streak-flame-lit' : 'text-6xl leading-none select-none opacity-40 grayscale';
    }
    const secClamped = Math.min(GOAL_SEC, data.todaySec);
    const pct = isLit ? 100 : Math.round((secClamped / GOAL_SEC) * 100);
    if (progLbl) progLbl.textContent = isLit ? 'Hoàn thành ✓' : `${secClamped}/${GOAL_SEC}s`;
    if (progBar) progBar.style.width = pct + '%';
    if (status) {
      status.textContent = isLit
        ? 'Hôm nay đã thắp sáng lửa rồi! Mai nhớ quay lại nhé.'
        : (data.streak > 0 ? `Còn ${GOAL_SEC - secClamped} giây nữa để giữ chuỗi ${data.streak} ngày!` : `Học thêm ${GOAL_SEC - secClamped} giây nữa để bật chuỗi ngày 1!`);
    }

    if (weekGrid) {
      const labels = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
      const cells = [];
      for (let i = -6; i <= 0; i++) {
        const k = dateKey(i);
        const dt = new Date();
        dt.setDate(dt.getDate() + i);
        const done = !!(data.history && data.history[k]);
        const isToday = i === 0;
        cells.push(`
          <div class="flex flex-col items-center gap-1 py-1.5 rounded-xl ${isToday ? 'bg-orange-100/80 dark:bg-orange-950/50 ring-1 ring-orange-400/50' : ''}">
            <span class="text-[10px] font-bold ${isToday ? 'text-orange-600 dark:text-orange-400' : 'text-slate-400'}">${labels[dt.getDay()]}</span>
            <span class="text-lg leading-none ${done ? '' : 'opacity-25 grayscale'}">🔥</span>
          </div>
        `);
      }
      weekGrid.innerHTML = cells.join('');
    }
  }

  function openModal() {
    reconcileDay();
    renderUI();
    const m = document.getElementById('streak-modal');
    if (m) m.style.display = 'flex';
  }

  function closeModal() {
    const m = document.getElementById('streak-modal');
    if (m) m.style.display = 'none';
  }

  function tick() {
    const lost = reconcileDay();
    if (lost) {
      notify('Bạn đã bỏ lỡ 1 ngày nên chuỗi lửa bị đặt lại về 0. Cày lại hôm nay nhé!');
    }
    const today = dateKey(0);
    if (!document.hidden && data.lastDoneDate !== today) {
      data.todaySec = (data.todaySec || 0) + 1;
      if (data.todaySec >= GOAL_SEC) {
        const yesterday = dateKey(-1);
        data.streak = data.lastDoneDate === yesterday ? (data.streak || 0) + 1 : 1;
        if (data.streak > (data.best || 0)) data.best = data.streak;
        data.lastDoneDate = today;
        data.history = data.history || {};
        data.history[today] = true;
        saveData(data);
        renderUI();
        showCelebratePopup(data.streak);
        return;
      }
      if (data.todaySec % 5 === 0) saveData(data);
    }
    renderUI();
  }

  function boot() {
    injectStyles();
    const lost = reconcileDay();
    mountUI();
    renderUI();
    if (lost) {
      setTimeout(() => notify('Bạn đã lỡ 1 ngày nên chuỗi lửa đã reset về 0. Học 1 phút hôm nay để bật lại!'), 1200);
    }
    if (!timer) timer = setInterval(tick, 1000);
  }

  window.Hoa12Streak = { open: openModal };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();

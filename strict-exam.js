/**
 * Hóa Học 12 Studio — Chế độ Thi nghiêm túc (Strict Exam Mode v1.0)
 * Hỗ trợ Desktop (Chrome/Edge/Safari/Firefox), Android & iOS:
 *  - Chuyển tab / chuyển app / thoát toàn màn hình: Nhắc nhở lần 1, vi phạm lần 2 tự động nộp bài.
 *  - Tải lại trang (F5 / kéo refresh) hoặc đóng tab mở lại: Tự động nộp bài và chấm điểm ngay.
 *  - Khóa bôi đen/copy đề, khóa chuột phải và chặn chuyển tab thanh điều hướng trong lúc thi.
 */
(function (global) {
  'use strict';

  const KEY_ENABLED = 'hoa12_strict_exam_enabled';
  const KEY_ACTIVE = 'hoa12_strict_active_session';

  let active = false;
  let violations = 0;
  const MAX_VIOLATIONS = 2; // Lần 1: Cảnh báo; Lần 2: Tự động nộp bài
  let lastViolationTs = 0;
  let enteredFullscreen = false;
  let getExamFn = null;
  let onAutoSubmitFn = null;
  let onToastFn = null;
  let warningModalEl = null;

  function getToggleCheckboxes() {
    return ['toggle-strict-exam', 'toggle-strict-exam-banks']
      .map(id => document.getElementById(id))
      .filter(Boolean);
  }

  function isEnabled() {
    try {
      const cbs = getToggleCheckboxes();
      if (cbs.length) return !!cbs[0].checked;
      return localStorage.getItem(KEY_ENABLED) === '1';
    } catch (_) {
      return false;
    }
  }

  function setEnabled(val) {
    const on = !!val;
    try { localStorage.setItem(KEY_ENABLED, on ? '1' : '0'); } catch (_) {}
    getToggleCheckboxes().forEach(cb => { cb.checked = on; });
    ['strict-exam-status-badge', 'strict-exam-banks-badge'].forEach(id => {
      const badge = document.getElementById(id);
      if (!badge) return;
      badge.textContent = on ? 'Đang bật' : 'Đang tắt';
      badge.className = on
        ? 'text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-600 text-white'
        : 'text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300';
    });
  }

  function initToggleUI() {
    const saved = localStorage.getItem(KEY_ENABLED) === '1';
    setEnabled(saved);
    getToggleCheckboxes().forEach(cb => {
      if (!cb.dataset.strictBound) {
        cb.dataset.strictBound = '1';
        cb.addEventListener('change', () => setEnabled(cb.checked));
      }
    });
  }

  function requestSafeFullscreen() {
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
    if (!req) return;
    try {
      const p = req.call(el);
      if (p && typeof p.then === 'function') {
        p.then(() => { enteredFullscreen = true; }).catch(() => { enteredFullscreen = false; });
      } else {
        enteredFullscreen = true;
      }
    } catch (_) {
      enteredFullscreen = false;
    }
  }

  function exitSafeFullscreen() {
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      } else if (document.webkitFullscreenElement && document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
    } catch (_) {}
    enteredFullscreen = false;
  }

  function updateLiveBanner() {
    const bar = document.getElementById('strict-exam-live-bar');
    if (!bar) return;
    if (!active) {
      bar.classList.add('hidden');
      return;
    }
    bar.classList.remove('hidden');
    const pill = document.getElementById('strict-violation-pill');
    if (pill) {
      pill.textContent = `Vi phạm: ${violations}/${MAX_VIOLATIONS}`;
      pill.className = violations > 0
        ? 'px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-rose-600 text-white animate-pulse'
        : 'px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200';
    }
  }

  function ensureWarningModal() {
    if (warningModalEl) return warningModalEl;
    const div = document.createElement('div');
    div.id = 'strict-warning-overlay';
    div.className = 'hidden fixed inset-0 z-[9999] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4';
    div.innerHTML = `
      <div class="max-w-md w-full bg-white dark:bg-slate-900 rounded-2xl border-2 border-rose-500 shadow-2xl p-6 text-center space-y-4">
        <div class="w-14 h-14 mx-auto rounded-full bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 flex items-center justify-center text-3xl font-black">!</div>
        <h3 class="text-lg font-extrabold text-rose-600 dark:text-rose-400">CẢNH BÁO VI PHẠM (LẦN 1/2)</h3>
        <p id="strict-warning-reason" class="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
          Bạn vừa rời khỏi màn hình làm bài trong <strong>Chế độ thi nghiêm túc</strong>.
        </p>
        <div class="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 font-semibold">
          Nếu tiếp tục chuyển tab, sang ứng dụng khác hoặc thoát toàn màn hình thêm <strong>1 lần nữa</strong>, hệ thống sẽ <strong>TỰ ĐỘNG NỘP BÀI NGAY LẬP TỨC</strong>.
        </div>
        <button id="btn-strict-resume" type="button" class="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm shadow-md transition">
          Tôi đã hiểu — Quay lại làm bài
        </button>
      </div>
    `;
    document.body.appendChild(div);
    div.querySelector('#btn-strict-resume').addEventListener('click', () => {
      div.classList.add('hidden');
      if (active && enteredFullscreen && !document.fullscreenElement) {
        requestSafeFullscreen();
      }
    });
    warningModalEl = div;
    return div;
  }

  function showWarningModal(reasonText) {
    const el = ensureWarningModal();
    const p = el.querySelector('#strict-warning-reason');
    if (p && reasonText) p.innerHTML = reasonText;
    el.classList.remove('hidden');
  }

  function hideWarningModal() {
    if (warningModalEl) warningModalEl.classList.add('hidden');
  }

  /**
   * Snapshot active strict exam to localStorage so reload/close triggers auto-submit on return.
   */
  function persistSession(extraFlags) {
    if (!active || !getExamFn) return;
    const ex = getExamFn();
    if (!ex || !Array.isArray(ex.items) || !ex.items.length) return;
    try {
      const payload = {
        v: 1,
        preset: ex.preset,
        presetLabel: ex.presetLabel,
        elapsedSec: ex.elapsedSec || 0,
        remainingSec: ex.remainingSec,
        answers: ex.answers || {},
        times: ex.times || [],
        violations: violations,
        ts: Date.now(),
        items: ex.items.map(it => ({
          id: it.q.id,
          part: it.part,
          displayOptions: it.displayOptions || null,
          displayAnswer: it.displayAnswer || null,
          choiceMap: it.choiceMap || null
        })),
        ...(extraFlags || {})
      };
      localStorage.setItem(KEY_ACTIVE, JSON.stringify(payload));
    } catch (_) {}
  }

  function clearPersistedSession() {
    try { localStorage.removeItem(KEY_ACTIVE); } catch (_) {}
  }

  function registerViolation(sourceLabel) {
    if (!active) return;
    const now = Date.now();
    // Debounce simultaneous visibilitychange + fullscreenchange events within 1.5s
    if (now - lastViolationTs < 1500) return;
    lastViolationTs = now;

    violations += 1;
    updateLiveBanner();
    persistSession();

    if (violations < MAX_VIOLATIONS) {
      showWarningModal(
        `Bạn vừa <strong>${sourceLabel}</strong> trong lúc đang bật <strong>Chế độ thi nghiêm túc</strong> (lần ${violations}/${MAX_VIOLATIONS}).`
      );
    } else {
      hideWarningModal();
      const reason = `Tự động nộp bài do ${sourceLabel} (vượt quá ${MAX_VIOLATIONS - 1} lần cảnh báo).`;
      if (onAutoSubmitFn) onAutoSubmitFn(reason);
    }
  }

  function onVisibilityChange() {
    if (!active) return;
    if (document.visibilityState === 'hidden') {
      registerViolation('rời khỏi trang / chuyển sang ứng dụng khác');
    }
  }

  function onFullscreenChange() {
    if (!active || !enteredFullscreen) return;
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      registerViolation('thoát khỏi chế độ toàn màn hình');
    }
  }

  function onBeforeUnload(e) {
    if (!active) return;
    persistSession({ exited: true });
    e.preventDefault();
    e.returnValue = 'Bạn đang trong Chế độ thi nghiêm túc. Tải lại hoặc thoát trang sẽ tự động nộp bài ngay!';
    return e.returnValue;
  }

  function onPageHide() {
    if (!active) return;
    persistSession({ exited: true });
  }

  function onPopState() {
    if (!active) return;
    try { history.pushState({ hoa12StrictLock: true }, '', location.href); } catch (_) {}
    if (onToastFn) onToastFn('🛡️ Chế độ thi nghiêm túc: Không thể bấm Quay lại khi đang làm bài — hãy nộp bài trước!');
  }

  function onContextMenu(e) {
    if (!active) return;
    e.preventDefault();
    if (onToastFn) onToastFn('🛡️ Chế độ thi nghiêm túc: Đã khóa chuột phải và sao chép đề.');
  }

  function onCopyCut(e) {
    if (!active) return;
    e.preventDefault();
    if (onToastFn) onToastFn('🛡️ Chế độ thi nghiêm túc: Không thể sao chép nội dung đề thi.');
  }

  function onKeyDown(e) {
    if (!active) return;
    const key = (e.key || '').toLowerCase();
    const mod = e.ctrlKey || e.metaKey;
    if ((mod && (key === 'c' || key === 'x' || key === 'u' || key === 'p' || key === 's')) || key === 'f12') {
      e.preventDefault();
      if (onToastFn) onToastFn('🛡️ Phím tắt này bị khóa trong Chế độ thi nghiêm túc.');
    } else if (key === 'f5' || (mod && key === 'r')) {
      e.preventDefault();
      if (onToastFn) onToastFn('⚠️ Không thể tải lại trang khi đang thi nghiêm túc! Nếu cố tải lại, bài thi sẽ tự động nộp.');
    }
  }

  function start(opts) {
    stop();
    getExamFn = opts.getExam;
    onAutoSubmitFn = opts.onAutoSubmit;
    onToastFn = opts.onToast;
    active = true;
    violations = 0;
    lastViolationTs = 0;
    enteredFullscreen = false;

    document.body.classList.add('strict-exam-active');
    updateLiveBanner();
    persistSession();
    requestSafeFullscreen();

    document.addEventListener('visibilitychange', onVisibilityChange);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);
    try { history.pushState({ hoa12StrictLock: true }, '', location.href); } catch (_) {}
    window.addEventListener('popstate', onPopState);
    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('copy', onCopyCut);
    document.addEventListener('cut', onCopyCut);
    document.addEventListener('keydown', onKeyDown);
  }

  function stop() {
    active = false;
    violations = 0;
    document.body.classList.remove('strict-exam-active');
    hideWarningModal();
    updateLiveBanner();
    clearPersistedSession();
    exitSafeFullscreen();

    document.removeEventListener('visibilitychange', onVisibilityChange);
    document.removeEventListener('fullscreenchange', onFullscreenChange);
    document.removeEventListener('webkitfullscreenchange', onFullscreenChange);
    window.removeEventListener('popstate', onPopState);
    window.removeEventListener('beforeunload', onBeforeUnload);
    window.removeEventListener('pagehide', onPageHide);
    document.removeEventListener('contextmenu', onContextMenu);
    document.removeEventListener('copy', onCopyCut);
    document.removeEventListener('cut', onCopyCut);
    document.removeEventListener('keydown', onKeyDown);
  }

  /**
   * Called once on app startup after question banks finish loading.
   * If a strict exam was interrupted by reload / closing the browser, restores and auto-submits it immediately.
   */
  function checkAbandonedSession(allQuestions, onRecoverAutoSubmit) {
    let raw = null;
    try { raw = localStorage.getItem(KEY_ACTIVE); } catch (_) { return false; }
    if (!raw) return false;
    clearPersistedSession();
    try {
      const saved = JSON.parse(raw);
      if (!saved || !Array.isArray(saved.items) || !saved.items.length) return false;
      const qMap = new Map(allQuestions.map(q => [q.id, q]));
      const rebuiltItems = [];
      for (const it of saved.items) {
        const q = qMap.get(it.id);
        if (!q) continue;
        rebuiltItems.push({
          q,
          part: it.part,
          displayOptions: it.displayOptions || q.options || null,
          displayAnswer: it.displayAnswer || q.answer || null,
          choiceMap: it.choiceMap || null
        });
      }
      if (!rebuiltItems.length) return false;
      const examObj = {
        preset: saved.preset || 'standard',
        presetLabel: saved.presetLabel || 'Đề Chuẩn Bộ GD&ĐT',
        items: rebuiltItems,
        idx: 0,
        answers: saved.answers || {},
        times: Array.isArray(saved.times) && saved.times.length === rebuiltItems.length
          ? saved.times
          : new Array(rebuiltItems.length).fill(0),
        elapsedSec: saved.elapsedSec || 0,
        remainingSec: saved.remainingSec ?? null,
        qStartTs: Date.now()
      };
      onRecoverAutoSubmit(
        examObj,
        'Tự động nộp bài do tải lại trang (F5) hoặc thoát trình duyệt trong Chế độ thi nghiêm túc.'
      );
      return true;
    } catch (err) {
      console.warn('StrictExam recovery error:', err);
      return false;
    }
  }

  global.Hoa12StrictExam = {
    version: '1.1.0',
    isEnabled,
    setEnabled,
    initToggleUI,
    isActive: () => active,
    start,
    stop,
    persistSession,
    checkAbandonedSession
  };
})(window);

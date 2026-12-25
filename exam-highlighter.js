/**
 * Hóa Học 12 Studio — Bút Highlight khi làm bài (Exam Highlighter v1.0)
 * Hỗ trợ Desktop (tô ngay khi thả chuột) & Mobile/iPad (thanh nổi "Tô màu" khi kéo chọn chữ).
 * An toàn với công thức hóa học (<sub>, <sup>, <b>, <table>), tự động lưu nét tô theo từng câu
 * trong phiên làm bài và tương thích hoàn toàn với Chế độ thi nghiêm túc (không mở khóa copy).
 */
(function (global) {
  'use strict';

  const COLORS = [
    { id: 'yellow', label: 'Vàng', swatch: '#fde047' },
    { id: 'green', label: 'Xanh lá', swatch: '#86efac' },
    { id: 'pink', label: 'Hồng', swatch: '#f9a8d4' },
    { id: 'blue', label: 'Xanh dương', swatch: '#7dd3fc' }
  ];

  let enabled = false;
  let eraser = false;
  let color = 'yellow';
  let hlCounter = 0;
  let currentQuestionKey = null;
  let savedByQuestion = Object.create(null); // { [qKey]: { [zone]: html } }
  let recentDragTs = 0;
  let floatingBarEl = null;
  let selChangeTimer = null;
  let isTouchDevice = false;

  function detectTouch() {
    isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  }

  function syncBodyClass() {
    document.body.classList.toggle('hl-mode-active', enabled);
    document.body.classList.toggle('hl-eraser-active', enabled && eraser);
  }

  function updateToolbarUI() {
    const toggleBtn = document.getElementById('btn-hl-toggle');
    if (toggleBtn) {
      toggleBtn.classList.toggle('hl-btn-on', enabled && !eraser);
      toggleBtn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
      const statusEl = toggleBtn.querySelector('[data-hl-state]');
      if (statusEl) statusEl.textContent = enabled ? (eraser ? 'Đang tẩy' : 'Đang bật') : 'Tắt';
    }
    const eraserBtn = document.getElementById('btn-hl-eraser');
    if (eraserBtn) {
      eraserBtn.classList.toggle('hl-btn-eraser-on', enabled && eraser);
      eraserBtn.setAttribute('aria-pressed', (enabled && eraser) ? 'true' : 'false');
    }
    document.querySelectorAll('[data-hl-color]').forEach(btn => {
      const active = enabled && !eraser && btn.dataset.hlColor === color;
      btn.classList.toggle('hl-swatch-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    const clearBtn = document.getElementById('btn-hl-clear-q');
    if (clearBtn) {
      const card = document.getElementById('exam-question-card');
      const count = card ? card.querySelectorAll('mark.hl-mark').length : 0;
      clearBtn.disabled = count === 0;
      clearBtn.classList.toggle('opacity-40', count === 0);
    }
    syncBodyClass();
  }

  function setEnabled(val) {
    enabled = !!val;
    if (!enabled) {
      eraser = false;
      hideFloatingBar();
    }
    updateToolbarUI();
  }

  function setColor(c) {
    if (!COLORS.some(x => x.id === c)) return;
    color = c;
    enabled = true;
    eraser = false;
    updateToolbarUI();
  }

  function toggleEraser() {
    if (!enabled) {
      enabled = true;
      eraser = true;
    } else {
      eraser = !eraser;
    }
    hideFloatingBar();
    updateToolbarUI();
  }

  function getCard() {
    return document.getElementById('exam-question-card');
  }

  function saveCurrentZones() {
    const card = getCard();
    if (!card) return;
    const zones = card.querySelectorAll('.hl-zone[data-hl-zone]');
    const grouped = Object.create(null);
    const seenKeys = new Set();
    zones.forEach(z => {
      const qk = z.dataset.hlQ !== undefined ? String(z.dataset.hlQ) : (currentQuestionKey !== null ? String(currentQuestionKey) : null);
      if (qk === null) return;
      seenKeys.add(qk);
      if (z.querySelector('mark.hl-mark')) {
        if (!grouped[qk]) grouped[qk] = {};
        grouped[qk][z.dataset.hlZone] = z.innerHTML;
      }
    });
    seenKeys.forEach(qk => {
      if (grouped[qk]) savedByQuestion[qk] = grouped[qk];
      else delete savedByQuestion[qk];
    });
    updateToolbarUI();
  }

  function restoreForQuestion(cardEl, qKey) {
    currentQuestionKey = qKey !== undefined && qKey !== null ? String(qKey) : null;
    hideFloatingBar();
    const card = cardEl || getCard();
    if (!card) return;
    card.querySelectorAll('.hl-zone[data-hl-zone]').forEach(z => {
      const qk = z.dataset.hlQ !== undefined ? String(z.dataset.hlQ) : currentQuestionKey;
      if (qk === null) return;
      const saved = savedByQuestion[qk];
      if (saved && saved[z.dataset.hlZone]) {
        z.innerHTML = saved[z.dataset.hlZone];
      }
    });
    updateToolbarUI();
  }

  function resetSession() {
    savedByQuestion = Object.create(null);
    currentQuestionKey = null;
    hideFloatingBar();
    updateToolbarUI();
  }

  function clearCurrentQuestion() {
    const card = getCard();
    if (!card) return;
    const marks = Array.from(card.querySelectorAll('mark.hl-mark'));
    if (!marks.length) return;
    marks.forEach(unwrapMark);
    card.querySelectorAll('.hl-zone').forEach(z => z.normalize());
    saveCurrentZones();
  }

  function unwrapMark(mark) {
    const parent = mark.parentNode;
    if (!parent) return;
    while (mark.firstChild) {
      parent.insertBefore(mark.firstChild, mark);
    }
    parent.removeChild(mark);
  }

  function removeHighlightGroup(markEl) {
    const card = getCard();
    if (!card || !markEl) return;
    const hlId = markEl.dataset.hlId;
    if (hlId) {
      card.querySelectorAll(`mark.hl-mark[data-hl-id="${hlId}"]`).forEach(unwrapMark);
    } else {
      unwrapMark(markEl);
    }
    card.querySelectorAll('.hl-zone').forEach(z => z.normalize());
    saveCurrentZones();
  }

  /**
   * Safely highlights a DOM Range across nested inline elements (<sub>, <sup>, <b>, <td>...)
   * by splitting only intersecting Text nodes inside .hl-zone containers.
   */
  function applyHighlightRange(range, applyColor) {
    if (!range || range.collapsed) return false;
    const card = getCard();
    if (!card) return false;

    const root = range.commonAncestorContainer.nodeType === 1
      ? range.commonAncestorContainer
      : range.commonAncestorContainer.parentNode;
    if (!root || !card.contains(root)) return false;

    const walker = document.createTreeWalker(
      card,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          const parentEl = node.parentElement;
          if (!parentEl) return NodeFilter.FILTER_REJECT;
          if (!parentEl.closest('.hl-zone')) return NodeFilter.FILTER_REJECT;
          if (parentEl.closest('input, textarea, script, style, .hl-ignore')) return NodeFilter.FILTER_REJECT;
          try {
            return range.intersectsNode(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
          } catch (_) {
            return NodeFilter.FILTER_REJECT;
          }
        }
      }
    );

    const textNodes = [];
    let n;
    while ((n = walker.nextNode())) {
      textNodes.push(n);
    }
    if (!textNodes.length) return false;

    const hlId = 'hl_' + (++hlCounter) + '_' + Date.now().toString(36);
    const chosenColor = applyColor || color;
    let wrappedCount = 0;

    textNodes.forEach(tn => {
      let start = 0;
      let end = tn.nodeValue.length;
      if (tn === range.startContainer) start = range.startOffset;
      if (tn === range.endContainer) end = range.endOffset;
      if (start >= end) return;

      // If already inside a mark, recolor it if full or replace cleanly
      const existingMark = tn.parentElement && tn.parentElement.closest('mark.hl-mark');
      if (existingMark && start === 0 && end === tn.nodeValue.length) {
        existingMark.className = `hl-mark hl-${chosenColor}`;
        wrappedCount++;
        return;
      }

      let targetNode = tn;
      if (end < targetNode.nodeValue.length) {
        targetNode.splitText(end);
      }
      if (start > 0) {
        targetNode = targetNode.splitText(start);
      }
      const mark = document.createElement('mark');
      mark.className = `hl-mark hl-${chosenColor}`;
      mark.dataset.hlId = hlId;
      targetNode.parentNode.insertBefore(mark, targetNode);
      mark.appendChild(targetNode);
      wrappedCount++;
    });

    if (wrappedCount > 0) {
      recentDragTs = Date.now();
      saveCurrentZones();
      return true;
    }
    return false;
  }

  function applyCurrentSelection(overrideColor) {
    const sel = window.getSelection ? window.getSelection() : null;
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) return false;
    const range = sel.getRangeAt(0).cloneRange();
    const ok = applyHighlightRange(range, overrideColor || color);
    if (ok) {
      try { sel.removeAllRanges(); } catch (_) {}
      hideFloatingBar();
    }
    return ok;
  }

  function ensureFloatingBar() {
    if (floatingBarEl) return floatingBarEl;
    const bar = document.createElement('div');
    bar.id = 'hl-floating-bar';
    bar.className = 'hidden fixed z-[90] left-1/2 -translate-x-1/2 bottom-5 flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-slate-900/95 dark:bg-slate-800/95 text-white shadow-2xl border border-slate-700 backdrop-blur-md';
    bar.innerHTML = `
      <button type="button" data-hl-float-apply class="px-2.5 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold flex items-center gap-1 transition">
        🖍️ Tô màu
      </button>
      <div class="flex items-center gap-1 pl-1 border-l border-slate-700">
        ${COLORS.map(c => `<button type="button" data-hl-float-color="${c.id}" title="${c.label}" class="w-5 h-5 rounded-full border border-white/40 transition active:scale-90" style="background:${c.swatch}"></button>`).join('')}
      </div>
      <button type="button" data-hl-float-close aria-label="Đóng" class="ml-1 w-6 h-6 rounded-lg hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center justify-center">✕</button>
    `;
    document.body.appendChild(bar);

    // Prevent losing text selection when tapping the floating pill
    bar.addEventListener('mousedown', (e) => e.preventDefault());
    bar.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });

    bar.querySelector('[data-hl-float-apply]').addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      applyCurrentSelection();
    });
    bar.querySelectorAll('[data-hl-float-color]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        setColor(btn.dataset.hlFloatColor);
        applyCurrentSelection(btn.dataset.hlFloatColor);
      });
    });
    bar.querySelector('[data-hl-float-close]').addEventListener('click', (e) => {
      e.preventDefault();
      hideFloatingBar();
    });

    floatingBarEl = bar;
    return bar;
  }

  function showFloatingBar() {
    const bar = ensureFloatingBar();
    bar.classList.remove('hidden');
  }

  function hideFloatingBar() {
    if (floatingBarEl) floatingBarEl.classList.add('hidden');
  }

  function selectionInsideExamZone() {
    const sel = window.getSelection ? window.getSelection() : null;
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) return false;
    const card = getCard();
    if (!card) return false;
    const range = sel.getRangeAt(0);
    const anc = range.commonAncestorContainer;
    const el = anc.nodeType === 1 ? anc : anc.parentElement;
    if (!el || !card.contains(el)) return false;
    if (el.closest('input, textarea')) return false;
    return Boolean(el.closest('.hl-zone') || card.querySelector('.hl-zone'));
  }

  function consumeRecentDrag() {
    if (Date.now() - recentDragTs < 350) {
      recentDragTs = 0;
      return true;
    }
    return false;
  }

  function init() {
    detectTouch();

    // Bind toolbar buttons
    const toggleBtn = document.getElementById('btn-hl-toggle');
    if (toggleBtn && !toggleBtn.dataset.hlBound) {
      toggleBtn.dataset.hlBound = '1';
      toggleBtn.addEventListener('click', () => {
        if (enabled && eraser) {
          eraser = false;
          updateToolbarUI();
        } else {
          setEnabled(!enabled);
        }
      });
    }

    document.querySelectorAll('[data-hl-color]').forEach(btn => {
      if (btn.dataset.hlBound) return;
      btn.dataset.hlBound = '1';
      btn.addEventListener('click', () => setColor(btn.dataset.hlColor));
    });

    const eraserBtn = document.getElementById('btn-hl-eraser');
    if (eraserBtn && !eraserBtn.dataset.hlBound) {
      eraserBtn.dataset.hlBound = '1';
      eraserBtn.addEventListener('click', toggleEraser);
    }

    const clearBtn = document.getElementById('btn-hl-clear-q');
    if (clearBtn && !clearBtn.dataset.hlBound) {
      clearBtn.dataset.hlBound = '1';
      clearBtn.addEventListener('click', clearCurrentQuestion);
    }

    // Desktop instant highlight on mouseup inside #exam-question-card
    document.addEventListener('mouseup', (e) => {
      if (!enabled || eraser) return;
      if (e.target && e.target.closest('#hl-floating-bar, #exam-hl-toolbar')) return;
      if (!selectionInsideExamZone()) return;
      // On desktop mouse, apply right away
      applyCurrentSelection();
    });

    // Touch / mobile selectionchange -> show floating "Tô màu" pill so user can drag handles smoothly
    document.addEventListener('selectionchange', () => {
      if (!enabled || eraser) {
        hideFloatingBar();
        return;
      }
      clearTimeout(selChangeTimer);
      selChangeTimer = setTimeout(() => {
        if (isTouchDevice && selectionInsideExamZone()) {
          showFloatingBar();
        } else if (!selectionInsideExamZone()) {
          hideFloatingBar();
        }
      }, 120);
    });

    // Click on existing <mark.hl-mark> to erase it when Highlight or Eraser mode is ON
    document.addEventListener('click', (e) => {
      if (!enabled) return;
      const mark = e.target && e.target.closest ? e.target.closest('#exam-question-card mark.hl-mark') : null;
      if (!mark) return;
      const sel = window.getSelection ? window.getSelection() : null;
      if (sel && !sel.isCollapsed) return; // user is selecting text, not clicking to erase
      e.preventDefault();
      e.stopPropagation();
      recentDragTs = Date.now();
      removeHighlightGroup(mark);
    }, true);

    updateToolbarUI();
  }

  global.Hoa12Highlighter = {
    version: '1.1.0',
    init,
    isEnabled: () => enabled,
    setEnabled,
    setColor,
    toggleEraser,
    restoreForQuestion,
    clearCurrentQuestion,
    resetSession,
    consumeRecentDrag
  };
})(window);

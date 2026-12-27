// STATE & LOCAL STORAGE (WRAPPED IN TRY/CATCH)
    // =========================================================================
    const STORE_KEY = 'chem12_studio_state_v2';
    const OLD_STORE_KEY = 'chem12_studio_state_v1';
    let DEFAULT_QUESTIONS = [];
    let state = {
      questions: [],
      answered: {},      // id -> { correct: bool, userAns: any }
      wrongIds: [],
      bookmarks: [],
      seenMap: {},       // id -> timestamp (chống lặp câu)
      antiRepeat: false, // chỉ chống trùng lặp khi người dùng bật
      examHistory: [],   // [{ date, presetLabel, score, maxScore, scale10, p1, p2, p3, durationSec }]
      trapMode: false,
      activeTab: 'chapters',
      examViewMode: (function(){ try { return localStorage.getItem('hoa12_exam_view_mode') || 'single'; } catch(_){ return 'single'; } })(),
      notebookView: 'wrong',
      examPreset: 'standard',
      exam: null
    };

    function loadState() {
      try {
        const raw = localStorage.getItem(STORE_KEY) || localStorage.getItem(OLD_STORE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.wrongIds)) state.wrongIds = parsed.wrongIds;
        if (Array.isArray(parsed.bookmarks)) state.bookmarks = parsed.bookmarks;
        if (parsed.answered && typeof parsed.answered === 'object') state.answered = parsed.answered;
        if (parsed.seenMap && typeof parsed.seenMap === 'object') state.seenMap = parsed.seenMap;
        if (typeof parsed.antiRepeat === 'boolean') state.antiRepeat = parsed.antiRepeat;
        if (Array.isArray(parsed.examHistory)) state.examHistory = parsed.examHistory;
        if (Array.isArray(parsed.customQuestions) && parsed.customQuestions.length) {
          state._pendingCustomQuestions = parsed.customQuestions;
        }
        if (parsed.dark) document.documentElement.classList.add('dark');
      } catch (e) {}
    }

    function saveState() {
      try {
        const defaultIds = new Set(DEFAULT_QUESTIONS.map(q => q.id));
        const customQuestions = state.questions.filter(q => !defaultIds.has(q.id));
        localStorage.setItem(STORE_KEY, JSON.stringify({
          wrongIds: state.wrongIds,
          bookmarks: state.bookmarks,
          answered: state.answered,
          seenMap: state.seenMap,
          antiRepeat: !!state.antiRepeat,
          examHistory: state.examHistory.slice(0, 30),
          customQuestions,
          dark: document.documentElement.classList.contains('dark')
        }));
      } catch (e) {}
    }

    function buildImgRetryCandidates(origSrc) {
      if (!origSrc || /^https?:|^data:/i.test(origSrc)) return [];
      const clean = origSrc.replace(/^\.\//, '').replace(/^\//, '');
      const parts = clean.split('/');
      const base = parts[parts.length - 1];
      const cands = [];
      if (clean.startsWith('images/')) {
        const rest = clean.slice('images/'.length);
        if (rest.includes('/')) cands.push('images/' + base);
        cands.push('images/images/' + rest);
        if (rest.includes('/')) cands.push('images/images/' + base);
        cands.push('images/moon/' + base);
      } else {
        cands.push('images/' + base);
      }
      return [...new Set(cands.filter(u => u !== clean && u !== origSrc))];
    }

    function markImgFallback(img) {
      if (!img || img.dataset.fbApplied) return;
      const orig = img.dataset.origSrc || img.getAttribute('src') || '';
      if (!img.dataset.origSrc) img.dataset.origSrc = orig;
      const tried = Number(img.dataset.retryIdx || '0');
      const cands = buildImgRetryCandidates(orig);
      if (tried < cands.length) {
        const nextSrc = cands[tried];
        img.dataset.retryIdx = String(tried + 1);
        img.setAttribute('src', nextSrc);
        if (img.dataset.zoomSrc) img.dataset.zoomSrc = nextSrc;
        return;
      }
      img.dataset.fbApplied = '1';
      const box = document.createElement('div');
      box.className = 'img-fallback-box';
      box.textContent = 'Không tải được hình minh họa. Vui lòng kiểm tra kết nối mạng hoặc thư mục images/.';
      img.replaceWith(box);
    }
    window.addEventListener('error', (ev) => {
      if (ev.target && ev.target.tagName === 'IMG') {
        markImgFallback(ev.target);
      }
    }, true);

    function toast(msg) {
      const el = document.getElementById('toast');
      el.textContent = msg;
      el.classList.remove('hidden');
      clearTimeout(el._t);
      el._t = setTimeout(() => el.classList.add('hidden'), 2600);
    }

    function openConfirm(title, msg, onOk) {
      document.getElementById('confirm-title').textContent = title;
      document.getElementById('confirm-msg').textContent = msg;
      const modal = document.getElementById('confirm-modal');
      modal.classList.remove('hidden');
      const okBtn = document.getElementById('confirm-ok');
      const cancelBtn = document.getElementById('confirm-cancel');
      const close = () => modal.classList.add('hidden');
      okBtn.onclick = () => { close(); onOk(); };
      cancelBtn.onclick = close;
    }

    // =========================================================================
    // HELPERS
    // =========================================================================
    function escapeHtml(s) {
      return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    }

    function highlightTraps(html, traps, enabled) {
      if (!enabled || !traps || !traps.length) return html;
      const parts = String(html).split(/(<[^>]+>)/g);
      traps.forEach(t => {
        if (!t) return;
        const safe = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const rx = new RegExp(`(${safe})`, 'gi');
        for (let i = 0; i < parts.length; i += 2) {
          parts[i] = parts[i].replace(rx, '<span class="trap-hl">$1</span>');
        }
      });
      return parts.join('');
    }

    // =========================================================================
    // AUTHENTIC EXAM LAYOUT FORMATTER (v2.5)
    // =========================================================================
    function makeChemArrow(cond, isEq) {
      const c = String(cond || '').trim();
      if (!c) return isEq ? '⇌' : '→';
      if (isEq) {
        return `<span class="chem-arrow" aria-label="${escapeHtml(c)}"><span class="chem-cond">${c}</span><span class="chem-arrow-eq-wrap"><span class="chem-eq-top"></span><span class="chem-eq-bot"></span></span></span>`;
      }
      return `<span class="chem-arrow" aria-label="${escapeHtml(c)}"><span class="chem-cond">${c}</span><span class="chem-shaft chem-shaft-r"></span></span>`;
    }

    function renderChemArrows(html) {
      if (!html) return html;
      let src = (window.Hoa12Sanitizer ? window.Hoa12Sanitizer.sanitizeChemText(html) : String(html));
      // Safety net: convert any →<sup>cond</sup> / ⇌<sup>cond</sup> / <span class="arrow">⟶<sup>cond</sup></span> into stacked arrow
      if (src.includes('<sup>')) {
        src = src.replace(/<span\s+class="arrow">\s*([→⟶⇌⇄])\s*<sup>([\s\S]*?)<\/sup>\s*<\/span>/g,
          (_, arr, cond) => makeChemArrow(cond.trim(), arr === '⇌' || arr === '⇄'));
        src = src.replace(/([→⟶⇌⇄])\s*<sup>([^<]{1,40}(?:<sub>[^<]*<\/sub>[^<]{0,20})*)<\/sup>/g,
          (_, arr, cond) => makeChemArrow(cond.trim(), arr === '⇌' || arr === '⇄'));
      }
      const parts = src.split(/(<[^>]+>)/g);
      for (let i = 0; i < parts.length; i += 2) {
        let t = parts[i];
        // Clean textbook thermodynamic subscripts: ΔfH°₂₉₈, ΔᵣH°₂₉₈, ΔᵣS°ₜ, ΔᵣH°ₜ, ΔᵣG°ₜ
        if (t.includes('Δ')) {
          t = t.replace(/Δ([rfᵣ])([HSG])°(₂₉₈|298|ₜ|_T)/g, (_, sub1, sym, sub2) => {
            const s1 = sub1 === 'ᵣ' ? 'r' : sub1;
            const s2 = (sub2 === 'ₜ' || sub2 === '_T') ? 'T' : '298';
            return `Δ<sub>${s1}</sub>${sym}°<sub>${s2}</sub>`;
          });
        }
        if (/[→⇌⇋⟶⇄]/.test(t)) {
          // 1. Canonical —(condition)→ and —(condition)⇌ (supports 1 level of nested parens inside condition)
          t = t.replace(/—\(((?:[^()]+|\([^()]*\))+)\)([→⇌])/g, (_, cond, arr) => makeChemArrow(cond, arr === '⇌'));
          // 2. Trailing condition right after arrow: ⇌ (xt V₂O₅, 450–500 °C) or → (xt, t°)
          t = t.replace(/([→⇌])\s*\(((?:xt|t°|nhiệt độ|H₂SO₄|H⁺|OH⁻|NaOH|enzyme|men|ánh sáng|as|Fe|Ni|Pt|Pd|V₂O₅|Al₂O₃|đp)[^()]{0,40})\)/gi, (_, arr, cond) => makeChemArrow(cond, arr === '⇌'));
          // 3. Preceding condition right before arrow: (xt, t°) → or (H⁺, t°) ⇌
          t = t.replace(/\(((?:xt|t°|nhiệt độ|H₂SO₄|H⁺|OH⁻|enzyme|men|ánh sáng|as|đp)[^()]{0,35})\)\s*([→⇌])/gi, (_, cond, arr) => makeChemArrow(cond, arr === '⇌'));
        }
        parts[i] = t;
      }
      return parts.join('');
    }

    function formatExamNotes(htmlText) {
      return htmlText.replace(
        /(\((?:Kết quả|Làm tròn|Cho biết|Biết rằng|Biết |Giả sử|Giả thiết|Cho nguyên tử khối|Nguyên tử khối|Cho M\b|Với |Lấy |Coi )[^()]{8,}\))/g,
        '<span class="exam-note">$1</span>'
      );
    }

    function isStandaloneEquation(line) {
      const t = line.trim();
      if (!t || !/[→⇌⇋⟶⇄]/.test(t)) return false;
      // Numbered equation like "(1) Fe + I2 -> FeI2"
      if (/^\([1-9]\)\s+/.test(t)) return true;
      // Remove inline HTML tags to inspect plain content
      const plain = t.replace(/<[^>]+>/g, '').trim();
      const arrowIdx = plain.search(/[→⇌⇋⟶⇄]/);
      const before = plain.slice(0, arrowIdx).trim();
      // If the text before the arrow starts with a long Vietnamese prose clause, not a standalone eq
      if (/^(?:Khi |Nếu |Trong |Cho |Một |Để |Tại |Ở |Sau |Trước |Quá trình |Phản ứng |Thí nghiệm |Dung dịch |Hỗn hợp |Người ta |Học sinh |Phương pháp |Ở điều kiện )/i.test(before)) {
        return false;
      }
      // Count lowercase Vietnamese words (excluding state labels (s), (l), (g), (aq), (k) and short catalysts)
      const vnWords = before.replace(/\((?:s|l|g|aq|k|r|dd)\)/gi, '').match(/[a-zàáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ]{4,}/gi) || [];
      return vnWords.length <= 3;
    }

    function splitInlineEquations(line) {
      let t = line.trim();
      if (!/[→⇌⇋⟶⇄]/.test(t)) return [t];

      // Case A: Multiple numbered equations on one line — either "(1) eq; (2) eq" OR "eq (1) eq (2) eq (3)"
      if (/\(1\)/.test(t) && /\(2\)/.test(t) && /[→⇌⇋⟶⇄]/.test(t)) {
        let s = t;
        if (/^\(1\)|:\s*\(1\)/.test(s)) {
          s = s.replace(/(:)\s*(\(1\)\s+)/, '$1\n$2');
          s = s.replace(/[;.]\s*(\(\d+\)\s+)/g, '\n$1');
        } else {
          // Equations numbered at the end: "eq1 (1) eq2 (2) eq3 (3) Trailing prose..."
          s = s.replace(/(\(\d+\))\s+(?=\S)/g, '$1\n');
        }
        // Split trailing Vietnamese question after the last equation
        s = s.replace(/([.)])\s+((?:Chiều |Số |Nếu |Khi |Trong |Hãy |Phát biểu |Nhận định |Các |Cho |Tính |Biết |Giá trị |Tổng |Ở |Tại |Kết luận |Từ |Nhằm |Để |Gán |Liệt kê |Xét |Sắp xếp |Xác định )[^→⇌⇋⟶⇄]+)$/, '$1\n$2');
        const out = [];
        s.split('\n').forEach(p => { if (p.trim()) out.push(p.trim()); });
        if (out.length > 1) return out;
      }

      // Case B: Prose ending with ":" followed by an equation (and optional trailing sentence)
      const colonIdx = t.indexOf(':');
      if (colonIdx > 4 && colonIdx < t.length - 6) {
        const left = t.slice(0, colonIdx + 1).trim();
        const right = t.slice(colonIdx + 1).trim();
        if (/[→⇌⇋⟶⇄]/.test(right) && !/[→⇌⇋⟶⇄]/.test(left) && !/^\([1-9]\)/.test(left)) {
          const rightParts = splitInlineEquations(right);
          if (rightParts.length && isStandaloneEquation(rightParts[0])) {
            return [left, ...rightParts];
          }
        }
      }

      // Case C: Already a standalone equation — check if a Vietnamese prose sentence follows it
      if (isStandaloneEquation(t)) {
        const mTrail = t.match(/^(.+?[→⇌⇋⟶⇄].+?(?:\.|\)|kJ(?:\/mol)?))\s+((?:Một |Khi |Để |Nhằm |Nếu |Biết |Cho |Có các |Tính |Trong |Sau |Ở |Tại |Giá trị |Khối lượng |Thể tích |Phần trăm |Số |Hiệu suất |Tổng |Giả |Nhiệt |Người ta |Phản ứng |Cần |Hòa tan |Đốt cháy |Gán |Liệt kê |Xét |Sắp xếp |Xác định |Hãy )[^→⇌⇋⟶⇄]+)$/);
        if (mTrail) {
          return [mTrail[1].trim(), mTrail[2].trim()];
        }
        return [t];
      }

      return [t];
    }

    function tryParsePipeTable(line) {
      const t = line.replace(/^\s*[-•+]\s*/, '').trim();
      if (!t.includes('|') || t.includes('||')) return null;
      const cols = t.split('|').map(c => c.trim()).filter(Boolean);
      if (cols.length < 3) return null;
      // Require key: value pairs in at least 75% of cells
      const pairs = cols.map(c => {
        const i = c.indexOf(':');
        if (i <= 0 || i >= c.length - 1) return null;
        return [c.slice(0, i).trim(), c.slice(i + 1).trim()];
      });
      if (pairs.filter(Boolean).length < Math.ceil(cols.length * 0.75)) return null;
      if (pairs.some(p => !p)) return null;
      const ths = pairs.map(([k]) => `<th>${k}</th>`).join('');
      const tds = pairs.map(([, v]) => `<td>${v}</td>`).join('');
      return `<div class="table-wrap"><table class="exam-table"><thead><tr>${ths}</tr></thead><tbody><tr>${tds}</tr></tbody></table></div>`;
    }

    function formatExamStem(raw, traps, trapOn) {
      if (!raw) return '';
      let str = (window.Hoa12Sanitizer ? window.Hoa12Sanitizer.prepareExamStem(raw) : String(raw).trim());
      // Unwrap a single outer <p>...</p> wrapper (no tables/divs/lists/br) so multi-step stems still format cleanly
      if (/^<p>[^]*<\/p>$/i.test(str) && !/<(?:div|table|ul|ol|br)\b/i.test(str) && (str.match(/<p\b/gi) || []).length === 1) {
        str = str.slice(3, -4).trim();
      }
      // Preserve complex block-HTML formatted stems verbatim
      if (/<(?:p|div|table|ul|ol)\b/i.test(str)) {
        return highlightTraps(renderChemArrows(str), traps, trapOn);
      }

      let s = str.replace(/\r\n?/g, '\n');

      // 1. Break before Stages / Steps / Experiments / Day headings when inline after punctuation
      s = s.replace(/([.:;?!])\s+((?:[-•–+]\s*)?(?:Giai đoạn|Bước|Thí nghiệm|Trường hợp)\s*\d+\s*[:.])/g, '$1\n$2');
      s = s.replace(/([.:;?!])\s+([-•–]\s*(?:Ngày thứ [^\n:]{1,20}|Lần [^\n:]{1,15}|Mẫu [^\n:]{1,15}):)/g, '$1\n$2');

      // 2. Break "Cho các phát biểu sau:" / "Cho các nhận định sau:" onto its own line after a sentence
      s = s.replace(/([.?!])\s+((?:Cho các phát biểu|Cho các nhận định|Có các nhận định|Có các phát biểu)[^\n:]{0,60}:)/g, '$1\n$2');

      // 2b. Break inline (a), (b), (c), (d)... list items when both (a) and (b) exist
      if (/\(a\)/.test(s) && /\(b\)/.test(s)) {
        s = s.replace(/([\n]|[.:;?!]|\s+)(\([a-g]\)\s+)/g, (m, pre, lbl) => (pre === '\n' ? '\n' + lbl : pre.trimEnd() + '\n' + lbl));
      } else if (/(?:^|[:\n])\s*a\)\s+/.test(s) && /\sb\)\s+/.test(s)) {
        s = s.replace(/([\n]|[.:;?!]|\s+)([a-f]\)\s+)/g, (m, pre, lbl) => (pre === '\n' ? '\n' + lbl : pre.trimEnd() + '\n' + lbl));
      } else if (/(?:^|[:\n])\s*a\.\s+[A-ZÀ-Ỹ]/.test(s) && /\sb\.\s+[A-ZÀ-Ỹ]/.test(s)) {
        s = s.replace(/([\n]|[.:;?!]|\s+)([a-g]\.\s+)(?=[A-ZÀ-Ỹ])/g, (m, pre, lbl) => (pre === '\n' ? '\n' + lbl : pre.trimEnd() + '\n' + lbl));
      } else if (/(?:nhận định|phát biểu|thí nghiệm|quá trình|ý kiến|kết luận)[^\n:]{0,40}:\s*\(1\)\s+/.test(s) && /\(2\)\s+/.test(s) && !/…\s*\(1\)|\.\.\.\s*\(1\)/.test(s)) {
        s = s.replace(/([.:;?!])\s*(\([1-7]\)\s+)/g, '$1\n$2');
      }

      // 3. Break closing question after the last (a)-(g) or (1)-(6) item
      s = s.replace(/([.?!])\s+((?:Các nhận định (?:không )?đúng|Các nhận định sai|Số nhận định (?:không )?đúng|Số nhận định sai|Các phát biểu (?:không )?đúng|Các phát biểu sai|Số phát biểu (?:không )?đúng|Số phát biểu sai|Phát biểu (?:không )?đúng|Nhận định (?:không )?đúng|Phát biểu nào sau đây|Nhận định nào sau đây|Những phát biểu nào|Những nhận định nào|Tổng số phát biểu|Thứ tự đúng|Cặp nhận định|Số thí nghiệm|Số chất|Số phản ứng|Có bao nhiêu|Liệt kê các|Gán số thứ tự)[^\n]{0,140})$/gm, '$1\n$2');

      // 4. Split lines and further extract inline chemical equations
      const rawLines = s.split('\n').map(l => l.trim()).filter(Boolean);
      const lines = [];
      rawLines.forEach(l => {
        splitInlineEquations(l).forEach(part => {
          if (part) lines.push(part);
        });
      });

      // 5. Render each line into authentic exam HTML blocks
      const blocks = [];
      let listBuf = [];
      let mdTableBuf = [];
      const flushList = () => {
        if (listBuf.length) {
          blocks.push(`<div class="exam-list">${listBuf.join('')}</div>`);
          listBuf = [];
        }
      };
      const flushMdTable = () => {
        if (mdTableBuf.length) {
          const rows = mdTableBuf.map(r => r.slice(1, -1).split('|').map(c => formatExamNotes(c.trim())));
          const head = `<thead><tr>${rows[0].map(c => `<th>${c}</th>`).join('')}</tr></thead>`;
          const body = rows.length > 1
            ? `<tbody>${rows.slice(1).map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>`
            : '';
          blocks.push(`<div class="table-wrap"><table class="exam-table">${head}${body}</table></div>`);
          mdTableBuf = [];
        }
      };

      const closingRx = /^(?:Các nhận định (?:không )?đúng|Các nhận định sai|Số nhận định (?:không )?đúng|Số nhận định sai|Các phát biểu (?:không )?đúng|Các phát biểu sai|Số phát biểu (?:không )?đúng|Số phát biểu sai|Phát biểu (?:không )?đúng|Nhận định (?:không )?đúng|Phát biểu nào sau đây|Nhận định nào sau đây|Những phát biểu|Những nhận định|Tổng số phát biểu|Thứ tự đúng|Cặp nhận định|Có bao nhiêu phát biểu|Có bao nhiêu nhận định|Liệt kê các|Gán số thứ tự)/i;

      lines.forEach((line, idx) => {
        // Multi-row Markdown-style pipe table: | col1 | col2 | ... |
        if (line.startsWith('|') && line.endsWith('|') && line.split('|').length >= 4) {
          flushList();
          mdTableBuf.push(line);
          return;
        }
        flushMdTable();

        // Single-line pipe-separated mini data table
        const tbl = tryParsePipeTable(line);
        if (tbl) {
          flushList();
          blocks.push(tbl);
          return;
        }

        // Standalone or numbered chemical equation
        if (isStandaloneEquation(line)) {
          flushList();
          const mNum = line.match(/^(\(\d+\))\s+(.+)$/);
          if (mNum) {
            blocks.push(`<div class="exam-eq exam-eq-numbered"><span class="exam-eq-num">${mNum[1]}</span><span class="exam-eq-body">${formatExamNotes(mNum[2])}</span></div>`);
          } else {
            blocks.push(`<div class="exam-eq">${formatExamNotes(line)}</div>`);
          }
          return;
        }

        // Step / Stage / Experiment
        const mStep = line.match(/^(?:[-•–+]\s*)?((?:Giai đoạn|Bước|Thí nghiệm|Trường hợp)\s*\d+\s*[:.])\s*(.*)$/);
        if (mStep) {
          flushList();
          blocks.push(`<div class="exam-step"><strong class="exam-step-label">${mStep[1]}</strong>${formatExamNotes(mStep[2])}</div>`);
          return;
        }

        // Statement item: (a) ... or a) ...
        const mItem = line.match(/^(\([a-g]\)|[a-g][.)]|\([1-7]\))\s+(.+)$/);
        if (mItem) {
          listBuf.push(`<div class="exam-item"><span class="exam-item-lbl">${mItem[1]}</span><span>${formatExamNotes(mItem[2])}</span></div>`);
          return;
        }

        flushList();

        // Bullet sub-item: + ..., - ..., • ...
        const mBul = line.match(/^([-•+])\s+(.+)$/);
        if (mBul) {
          blocks.push(`<div class="exam-bullet"><span class="exam-bullet-mark">${mBul[1]}</span><span>${formatExamNotes(mBul[2])}</span></div>`);
          return;
        }

        // Closing question prompt (when after multiple lines)
        if (idx > 0 && closingRx.test(line)) {
          blocks.push(`<p class="exam-ask">${formatExamNotes(line)}</p>`);
          return;
        }

        // Normal paragraph
        blocks.push(`<p class="exam-p">${formatExamNotes(line)}</p>`);
      });

      flushList();
      flushMdTable();
      return highlightTraps(renderChemArrows(blocks.join('')), traps, trapOn);
    }

    function formatExamOption(op) {
      const m = String(op || '').trim().match(/^([A-D]\.)\s*(.*)$/s);
      if (!m) return op;
      return `<strong class="exam-opt-lbl">${m[1]}</strong><span>${renderChemArrows(m[2])}</span>`;
    }

    function mcqGridClass(options) {
      if (!Array.isArray(options) || !options.length) return 'grid grid-cols-1 sm:grid-cols-2 gap-2';
      const maxLen = Math.max(...options.map(o => String(o || '').replace(/<[^>]+>/g, '').trim().length));
      if (maxLen <= 16) return 'grid grid-cols-2 sm:grid-cols-4 gap-2';
      if (maxLen <= 56) return 'grid grid-cols-1 sm:grid-cols-2 gap-2';
      return 'grid grid-cols-1 gap-2';
    }

    function getExamSectionBanner(ex) {
      const item = ex.items[ex.idx];
      if (!item) return '';
      const part = item.part;
      let first = -1, last = -1;
      ex.items.forEach((it, i) => {
        if (it.part === part) {
          if (first === -1) first = i + 1;
          last = i + 1;
        }
      });
      const range = first === last ? `câu ${first}` : `từ câu ${first} đến câu ${last}`;
      if (part === 'I') {
        return `<div class="exam-section-banner"><strong>PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn.</strong> <em>Thí sinh trả lời ${range}. Mỗi câu hỏi thí sinh chỉ chọn một phương án.</em></div>`;
      }
      if (part === 'II') {
        return `<div class="exam-section-banner"><strong>PHẦN II. Câu trắc nghiệm đúng sai.</strong> <em>Thí sinh trả lời ${range}. Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai.</em></div>`;
      }
      return `<div class="exam-section-banner"><strong>PHẦN III. Câu trắc nghiệm yêu cầu trả lời ngắn.</strong> <em>Thí sinh trả lời ${range}.</em></div>`;
    }

    function normalizeNum(s) {
      if (s === null || s === undefined) return '';
      return String(s).trim().toLowerCase().replace(/\s+/g, '').replace(',', '.');
    }

    function checkShortAnswer(q, val) {
      const u = normalizeNum(val);
      const a = normalizeNum(q.answer);
      if (!u) return false;
      if (u === a) return true;
      const un = parseFloat(u), an = parseFloat(a);
      if (!isNaN(un) && !isNaN(an) && q.tolerance !== undefined) {
        return Math.abs(un - an) <= (q.tolerance + 1e-6);
      }
      return false;
    }

    function gradeBadge(grade) {
      const map = {
        '12': 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
        '11': 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
        '10': 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
      };
      return `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${map[grade] || map['12']}">Lớp ${grade}</span>`;
    }

    function typeBadge(type) {
      const map = {
        mcq: ['Trắc nghiệm', 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'],
        tf: ['Đúng / Sai', 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'],
        sa: ['Trả lời ngắn', 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300']
      };
      const [label, cls] = map[type] || map.sa;
      return `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold ${cls}">${label}</span>`;
    }

    function openLightbox(src, caption) {
      document.getElementById('lightbox-img').src = src;
      document.getElementById('lightbox-caption').textContent = caption || '';
      document.getElementById('lightbox').classList.remove('hidden');
    }

    function updateKPIs() {
      const total = state.questions.length;
      const correct = Object.values(state.answered).filter(v => v.correct).length;
      const wrong = state.wrongIds.length;
      const imgCount = state.questions.filter(q => q.image).length;
      document.getElementById('stat-total-badge').textContent = `${total} câu hỏi`;
      document.getElementById('kpi-total').textContent = `${total} câu`;
      document.getElementById('kpi-correct').textContent = correct;
      document.getElementById('kpi-wrong').textContent = wrong;
      document.getElementById('kpi-img').textContent = imgCount;
      const pill = document.getElementById('notebook-count-pill');
      pill.textContent = wrong;
      pill.classList.toggle('hidden', wrong === 0);
      document.getElementById('nb-wrong-n').textContent = wrong;
      document.getElementById('nb-bm-n').textContent = state.bookmarks.length;
    }

    function recordAnswer(id, isCorrect, userAns) {
      state.answered[id] = { correct: isCorrect, userAns };
      if (!isCorrect && !state.wrongIds.includes(id)) state.wrongIds.push(id);
      if (isCorrect) state.wrongIds = state.wrongIds.filter(x => x !== id);
      saveState();
      updateKPIs();
      renderWeaknessAnalytics();
    }

    function toggleBookmark(id) {
      if (state.bookmarks.includes(id)) {
        state.bookmarks = state.bookmarks.filter(x => x !== id);
        toast('Đã bỏ đánh dấu');
      } else {
        state.bookmarks.push(id);
        toast('Đã lưu vào mục Đánh dấu');
      }
      saveState();
      updateKPIs();
      renderCurrentTab();
    }

    // =========================================================================
    // QUESTION CARD BUILDER (Used in Chapters, Theory, VDC, Notebook)
    // =========================================================================
    function buildRichSolution(q) {
      const parts = [];
      // 1. For Đúng/Sai (tf): render full per-statement analysis from statements[].trap
      if (q.type === 'tf' && Array.isArray(q.statements) && q.statements.length) {
        const hasDetailedTraps = q.statements.some(s => s.trap && s.trap.trim().length > 6);
        if (hasDetailedTraps) {
          const rows = q.statements.map(s => {
            const badge = s.ans
              ? '<span class="inline-block px-1.5 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200 mr-1.5">ĐÚNG</span>'
              : '<span class="inline-block px-1.5 py-0.5 rounded text-[11px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200 mr-1.5">SAI</span>';
            const explain = s.trap ? s.trap : (s.ans ? 'Nhận định phù hợp với dữ kiện và quy luật hóa học.' : 'Nhận định chưa chính xác so với dữ kiện đề bài.');
            return `<div class="sol-stmt-item"><strong class="text-slate-800 dark:text-slate-100 mr-1">${s.label})</strong>${badge}<span>${explain}</span></div>`;
          }).join('');
          parts.push(`<div class="sol-stmt-list">${rows}</div>`);
        }
      }

      // 2. For VD / Vận dụng / VDC / calc / hard theory: show step-by-step method from hints[]
      const isHard = ['VDC', 'Vận dụng', 'VD', 'Thông hiểu'].includes(q.level) || q.category === 'calc' || q.category === 'vdc';
      if (Array.isArray(q.hints) && q.hints.length && (isHard || q.type !== 'tf')) {
        const stepHtml = q.hints.map((h, idx) =>
          `<div class="mt-0.5"><span class="font-bold text-emerald-700 dark:text-emerald-300">Bước ${idx + 1}:</span> ${h}</div>`
        ).join('');
        parts.push(`<div class="sol-steps"><div class="font-bold text-xs uppercase tracking-wide text-emerald-700 dark:text-emerald-300 mb-0.5">Hướng giải &amp; Công thức cốt lõi</div>${stepHtml}</div>`);
      }

      // 3. Main verified solution / numerical calculation
      if (q.solution) {
        const solTitle = q.type === 'tf'
          ? '<div class="font-semibold text-xs text-emerald-800 dark:text-emerald-300 mb-0.5">Tóm tắt &amp; Phép tính kiểm chứng:</div>'
          : '<div class="font-semibold text-xs text-emerald-800 dark:text-emerald-300 mb-0.5">Trình bày chi tiết &amp; Đáp án:</div>';
        parts.push(`<div class="leading-relaxed">${solTitle}${renderChemArrows(q.solution)}</div>`);
      }

      // 4. Common traps / key theory takeaway
      if (Array.isArray(q.traps) && q.traps.length) {
        const trapItems = q.traps.map(t => `• ${t}`).join('<br/>');
        parts.push(`<div class="sol-trap-box"><div class="font-bold mb-0.5">⚠️ Lưu ý / Điểm dễ nhầm:</div>${trapItems}</div>`);
      }

      return parts.join('');
    }

    function renderQuestionCard(q, opts = {}) {
      const isBm = state.bookmarks.includes(q.id);
      const trapOn = opts.forceTrap !== undefined ? opts.forceTrap : state.trapMode;
      const prev = state.answered[q.id];
      const borderCls = prev
        ? (prev.correct ? 'border-emerald-300 dark:border-emerald-800' : 'border-rose-300 dark:border-rose-800')
        : 'border-slate-200 dark:border-slate-800';

      let bodyHtml = '';
      if (q.type === 'mcq') {
        const expectedAns = String(q.answer || '').trim().toUpperCase();
        const pickedAns = prev && prev.userAns ? String(prev.userAns).trim().toUpperCase() : '';
        bodyHtml = `<div class="${mcqGridClass(q.options)} mt-3.5" data-q-mcq="${q.id}">` +
          q.options.map((op) => {
            const letter = op.trim()[0].toUpperCase();
            const isSel = !!prev && pickedAns === letter;
            const isRight = letter === expectedAns;
            let cls = 'border-slate-200 dark:border-slate-700 hover:border-blue-400 hover:bg-blue-50/40 dark:hover:bg-blue-950/30';
            let tagHtml = '';
            if (prev) {
              if (isRight && isSel) {
                cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-semibold ring-1 ring-emerald-400';
                tagHtml = '<span class="ml-auto pl-2 shrink-0 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">✓ Bạn chọn</span>';
              } else if (isRight) {
                cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-semibold';
                tagHtml = '<span class="ml-auto pl-2 shrink-0 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">✓ Đáp án</span>';
              } else if (isSel) {
                cls = 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 font-semibold';
                tagHtml = '<span class="ml-auto pl-2 shrink-0 text-[11px] font-bold text-rose-600 dark:text-rose-300">✗ Bạn chọn</span>';
              }
            }
            return `<button type="button" data-pick-mcq="${q.id}" data-val="${letter}" class="text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition chem flex items-baseline gap-1 ${cls}"><span class="flex-1 min-w-0 flex items-baseline">${formatExamOption(op)}</span>${tagHtml}</button>`;
          }).join('') + `</div>`;
      } else if (q.type === 'tf') {
        const revealed = !!prev;
        let tfCorrectCnt = 0;
        const tfWrongLabels = [];
        const tfRowsHtml = q.statements.map((st, idx) => {
          const u = prev
            ? (Array.isArray(prev.userAns) ? prev.userAns[idx] : null)
            : (tempTf[q.id] && tempTf[q.id][idx] !== undefined ? tempTf[q.id][idx] : null);
          const isAnswered = (u === true || u === false);
          const isRight = revealed && isAnswered && (u === st.ans);
          const isWrong = revealed && isAnswered && (u !== st.ans);
          const isBlank = revealed && !isAnswered;
          if (isRight) tfCorrectCnt++;
          else if (revealed) tfWrongLabels.push(st.label + ')');

          const rowCls = isRight
            ? 'border-emerald-400/80 dark:border-emerald-600/70 bg-emerald-50/75 dark:bg-emerald-950/30'
            : isWrong
              ? 'border-rose-400/90 dark:border-rose-600/80 bg-rose-50/80 dark:bg-rose-950/35'
              : isBlank
                ? 'border-amber-400/80 dark:border-amber-600/70 bg-amber-50/70 dark:bg-amber-950/25'
                : 'border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40';

          let statusPill = '';
          if (isRight) {
            statusPill = `<div class="mt-1.5"><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300">✓ Đúng rồi • Đáp án: ${st.ans ? 'Đúng' : 'Sai'}</span></div>`;
          } else if (isWrong) {
            statusPill = `<div class="mt-1.5"><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300">✗ Bạn sai (bạn chọn ${u ? 'Đúng' : 'Sai'} → Đáp án: ${st.ans ? 'Đúng' : 'Sai'})</span></div>`;
          } else if (isBlank) {
            statusPill = `<div class="mt-1.5"><span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300">○ Chưa chọn • Đáp án: ${st.ans ? 'Đúng' : 'Sai'}</span></div>`;
          }

          const trueBtnCls = u === true
            ? (revealed ? (st.ans === true ? 'bg-emerald-600 text-white border-emerald-600 font-bold' : 'bg-rose-600 text-white border-rose-600 font-bold line-through') : 'tf-picked-true')
            : (revealed && st.ans === true ? 'border-emerald-500 text-emerald-700 dark:text-emerald-300 bg-emerald-50/80 dark:bg-emerald-950/40 font-bold ring-1 ring-emerald-500/60' : 'border-slate-300 dark:border-slate-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30');
          const falseBtnCls = u === false
            ? (revealed ? (st.ans === false ? 'bg-emerald-600 text-white border-emerald-600 font-bold' : 'bg-rose-600 text-white border-rose-600 font-bold line-through') : 'tf-picked-false')
            : (revealed && st.ans === false ? 'border-emerald-500 text-emerald-700 dark:text-emerald-300 bg-emerald-50/80 dark:bg-emerald-950/40 font-bold ring-1 ring-emerald-500/60' : 'border-slate-300 dark:border-slate-600 hover:bg-rose-50 dark:hover:bg-rose-950/30');

          return `<div class="p-3 rounded-xl border ${rowCls} flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition">
            <div class="text-xs sm:text-sm chem">
              <strong class="text-blue-600 dark:text-blue-400">${st.label})</strong> ${highlightTraps(renderChemArrows(st.text), q.traps, trapOn)}
              ${(trapOn && st.trap) ? `<div class="mt-1 text-[11px] text-rose-600 dark:text-rose-400 font-medium">💡 Soi bẫy: ${st.trap}</div>` : ''}
              ${statusPill}
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button type="button" data-tf-btn="${q.id}:${idx}:true" class="px-3 py-1 rounded-lg text-xs font-semibold border transition ${trueBtnCls}">${revealed && st.ans === true ? '✓ ' : (isWrong && u === true ? '✗ ' : '')}Đúng</button>
              <button type="button" data-tf-btn="${q.id}:${idx}:false" class="px-3 py-1 rounded-lg text-xs font-semibold border transition ${falseBtnCls}">${revealed && st.ans === false ? '✓ ' : (isWrong && u === false ? '✗ ' : '')}Sai</button>
            </div>
          </div>`;
        }).join('');

        const tfPtsTable = [0, 0.1, 0.25, 0.5, 1.0];
        const tfSummaryHtml = revealed
          ? `<div class="mt-2 px-3 py-2 rounded-xl text-xs font-bold flex flex-wrap items-center justify-between gap-2 ${tfCorrectCnt === 4 ? 'bg-emerald-100/90 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-800' : 'bg-rose-50/90 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800/70'}">
              <span>${tfCorrectCnt === 4 ? '✓ Đúng trọn 4/4 ý' : `Đúng ${tfCorrectCnt}/4 ý • Chưa đúng: ${tfWrongLabels.join(', ')}`}</span>
              <span>+${tfPtsTable[tfCorrectCnt].toFixed(2).replace('.', ',')} điểm</span>
            </div>`
          : '';

        bodyHtml = `<div class="space-y-2 mt-3" data-q-tf="${q.id}">` +
          tfRowsHtml +
          tfSummaryHtml +
          `<button type="button" data-check-tf="${q.id}" class="mt-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition">${revealed ? 'Kiểm tra lại 4 ý' : 'Kiểm tra 4 ý'}</button></div>`;
      } else {
        const val = prev && prev.userAns !== undefined ? prev.userAns : '';
        bodyHtml = `<div class="mt-3.5 space-y-2">
          <div class="flex items-stretch gap-2">
            <input type="text" data-sa-input="${q.id}" value="${escapeHtml(val)}" placeholder="Nhập đáp số${q.unit ? ' (' + q.unit + ')' : ''}..." class="flex-1 min-w-0 sm:max-w-[240px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <button type="button" data-check-sa="${q.id}" class="shrink-0 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold transition whitespace-nowrap">Chấm</button>
          </div>
          ${prev ? `<div class="text-xs font-bold ${prev.correct ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}">${prev.correct ? 'Chính xác!' : `Chưa đúng — Đáp án: ${q.answer}${q.unit ? ' ' + q.unit : ''}`}</div>` : ''}
        </div>`;
      }

      const imgHtml = q.image ? `<div class="exam-fig-wrap">
        <img src="${q.image}" data-zoom-src="${q.image}" data-zoom-cap="${escapeHtml(q.chapter + ' — ' + q.source)}" alt="Sơ đồ minh họa" class="diagram-thumb max-h-64 w-auto max-w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white p-1.5 object-contain" />
        <p class="text-[11px] text-slate-400 mt-1 flex items-center gap-1"><i data-lucide="zoom-in" class="w-3 h-3"></i>Nhấn vào hình để phóng to</p>
      </div>` : '';

      const hintsHtml = (q.hints && q.hints.length) ? `<div class="hidden mt-3 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-xs sm:text-sm space-y-1.5" data-hints-box="${q.id}">
        <div class="font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5"><i data-lucide="lightbulb" class="w-4 h-4"></i>Gợi ý từng bước</div>
        <ol class="list-decimal pl-5 space-y-1 text-amber-900 dark:text-amber-200 chem" data-hints-list="${q.id}"></ol>
      </div>` : '';

      const solHtml = `<div class="hidden mt-3 p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 text-xs sm:text-sm text-slate-800 dark:text-slate-200 chem leading-relaxed" data-sol-box="${q.id}">
        <div class="font-bold text-emerald-700 dark:text-emerald-300 mb-1.5 flex items-center gap-1.5"><i data-lucide="check-check" class="w-4 h-4"></i>Lời giải chi tiết (Đã kiểm chứng)</div>
        ${buildRichSolution(q)}
      </div>`;

      return `<article class="q-card-perf min-w-0 max-w-full bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border ${borderCls} shadow-sm transition">
        <div class="flex items-start justify-between gap-2 mb-3">
          <div class="flex flex-wrap items-center gap-1.5 min-w-0">
            <span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-600 text-white whitespace-nowrap shadow-sm">Câu ${opts.displayNum ?? (state.questions.indexOf(q) + 1)}</span>
            ${gradeBadge(q.grade)}
            ${typeBadge(q.type)}
            <span class="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 truncate max-w-[200px] sm:max-w-none">${q.chapter}</span>
            <span class="text-[11px] text-slate-400 whitespace-nowrap">• ${q.level}</span>
          </div>
          <div class="flex items-center gap-1 shrink-0 -mt-0.5 -mr-1">
            <button type="button" data-ask-ai="${q.id}" title="Hỏi Gia sư AI Gemini câu này" class="p-1.5 rounded-lg hover:bg-violet-50 dark:hover:bg-violet-950/50 text-violet-500 hover:text-violet-600 dark:hover:text-violet-400 transition">
              <i data-lucide="sparkles" class="w-4 h-4"></i>
            </button>
            <button type="button" data-ask-comm="${q.id}" title="Hỏi cộng đồng câu này" class="p-1.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition">
              <i data-lucide="message-circle-question" class="w-4 h-4"></i>
            </button>
            <button type="button" data-bm="${q.id}" title="Đánh dấu câu này" class="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition ${isBm ? 'text-amber-500' : 'text-slate-400'}">
              <i data-lucide="bookmark" class="w-4 h-4 ${isBm ? 'fill-current' : ''}"></i>
            </button>
          </div>
        </div>

        <div class="q-stem text-[14px] sm:text-[15px] leading-relaxed chem text-slate-800 dark:text-slate-100">${formatExamStem(q.stem, q.traps, trapOn)}</div>
        ${imgHtml}
        ${bodyHtml}

        <div class="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-2">
            ${(q.hints && q.hints.length) ? `<button type="button" data-show-hint="${q.id}" class="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 hover:bg-amber-100 transition"><i data-lucide="lightbulb" class="w-3.5 h-3.5"></i>Gợi ý bước tiếp</button>` : ''}
            ${prev ? `<button type="button" data-reset-q="${q.id}" class="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"><i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>Làm lại</button>` : ''}
            <button type="button" data-toggle-sol="${q.id}" class="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 transition"><i data-lucide="book-open-check" class="w-3.5 h-3.5"></i>Xem lời giải</button>
          </div>
          <span class="text-[11px] text-slate-400">${q.source || ''}</span>
        </div>
        ${hintsHtml}
        ${solHtml}
      </article>`;
    }

    // Track temporary True/False picks before checking
    const tempTf = {};
    const hintStep = {};

    function bindCardEvents(container) {
      container.querySelectorAll('[data-zoom-src]').forEach(img => {
        img.addEventListener('click', () => openLightbox(img.dataset.zoomSrc, img.dataset.zoomCap));
      });
      container.querySelectorAll('[data-bm]').forEach(btn => {
        btn.addEventListener('click', () => toggleBookmark(btn.dataset.bm));
      });
      container.querySelectorAll('[data-ask-ai]').forEach(btn => {
        btn.addEventListener('click', () => {
          const q = state.questions.find(x => x.id === btn.dataset.askAi);
          if (q) window.Hoa12Gemini?.explainQuestion(q);
        });
      });
      container.querySelectorAll('[data-ask-comm]').forEach(btn => {
        btn.addEventListener('click', () => {
          const q = state.questions.find(x => x.id === btn.dataset.askComm);
          if (q) window.Hoa12Community?.askQuestion(q);
        });
      });
      container.querySelectorAll('[data-toggle-sol]').forEach(btn => {
        btn.addEventListener('click', () => {
          const box = container.querySelector(`[data-sol-box="${btn.dataset.toggleSol}"]`);
          if (box) box.classList.toggle('hidden');
        });
      });
      container.querySelectorAll('[data-show-hint]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.showHint;
          const q = state.questions.find(x => x.id === id);
          if (!q || !q.hints) return;
          hintStep[id] = Math.min((hintStep[id] || 0) + 1, q.hints.length);
          const box = container.querySelector(`[data-hints-box="${id}"]`);
          const list = container.querySelector(`[data-hints-list="${id}"]`);
          if (box && list) {
            box.classList.remove('hidden');
            list.innerHTML = q.hints.slice(0, hintStep[id]).map(h => `<li>${h}</li>`).join('');
          }
          if (hintStep[id] >= q.hints.length) btn.textContent = 'Đã hiện hết gợi ý';
        });
      });
      container.querySelectorAll('[data-pick-mcq]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.pickMcq;
          const val = btn.dataset.val;
          const q = state.questions.find(x => x.id === id);
          if (!q) return;
          const prev = state.answered[id];
          if (prev && prev.userAns === val) {
            delete state.answered[id];
            saveState();
            renderCurrentTab();
            return;
          }
          recordAnswer(id, val === q.answer, val);
          renderCurrentTab();
          const sol = document.querySelector(`[data-sol-box="${id}"]`);
          if (sol) sol.classList.remove('hidden');
        });
      });
      container.querySelectorAll('[data-tf-btn]').forEach(btn => {
        btn.addEventListener('click', () => {
          const [id, idx, valStr] = btn.dataset.tfBtn.split(':');
          const i = Number(idx);
          const val = valStr === 'true';
          if (!tempTf[id]) tempTf[id] = {};
          const wasSame = tempTf[id][i] === val;
          const parent = btn.parentElement;
          parent.querySelectorAll('button').forEach(b => {
            b.classList.remove('tf-picked-true', 'tf-picked-false', 'bg-emerald-600', 'bg-rose-600', 'text-white', 'border-emerald-600', 'border-rose-600');
          });
          if (wasSame) {
            delete tempTf[id][i];
          } else {
            tempTf[id][i] = val;
            btn.classList.add(val ? 'tf-picked-true' : 'tf-picked-false');
          }
          // If already graded earlier, clear graded flag so user can re-check freely
          if (state.answered[id]) {
            delete state.answered[id];
            saveState();
          }
        });
      });
      container.querySelectorAll('[data-reset-q]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.resetQ;
          delete state.answered[id];
          delete tempTf[id];
          saveState();
          renderCurrentTab();
        });
      });
      container.querySelectorAll('[data-check-tf]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.checkTf;
          const q = state.questions.find(x => x.id === id);
          if (!q) return;
          const picks = q.statements.map((_, i) => tempTf[id] ? tempTf[id][i] : null);
          const allCorrect = q.statements.every((st, i) => picks[i] === st.ans);
          recordAnswer(id, allCorrect, picks);
          renderCurrentTab();
          const sol = document.querySelector(`[data-sol-box="${id}"]`);
          if (sol) sol.classList.remove('hidden');
          toast(allCorrect ? 'Đúng cả 4 ý!' : 'Có ý chưa đúng, xem đáp án và soi bẫy nhé.');
        });
      });
      container.querySelectorAll('[data-check-sa]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.checkSa;
          const q = state.questions.find(x => x.id === id);
          const inp = container.querySelector(`[data-sa-input="${id}"]`);
          if (!q || !inp) return;
          const ok = checkShortAnswer(q, inp.value);
          recordAnswer(id, ok, inp.value);
          renderCurrentTab();
          const sol = document.querySelector(`[data-sol-box="${id}"]`);
          if (sol) sol.classList.remove('hidden');
        });
      });
    }

    // =========================================================================

    // =========================================================================
    // CANONICAL CHAPTER NORMALIZER (148 raw labels -> 16 clean GDPT 2018 topics)
    // =========================================================================
    const CANONICAL_CHAPTER_ORDER = [
      'Chương 1: Ester – Lipid',
      'Chương 2: Carbohydrate',
      'Chương 3: Hợp chất chứa nitrogen',
      'Chương 4: Polymer',
      'Chương 5: Pin điện và điện phân',
      'Chương 6: Đại cương về kim loại',
      'Chương 7: Nguyên tố nhóm IA và IIA',
      'Chương 8: Kim loại chuyển tiếp & Phức chất',
      'Cân bằng hóa học & pH',
      'Nitrogen – Sulfur – Halogen',
      'Đại cương hữu cơ & Hydrocarbon',
      'Dẫn xuất halogen – Alcohol – Phenol',
      'Hợp chất carbonyl – Carboxylic acid',
      'Năng lượng hóa học & Nhiệt hóa học',
      'Tổng hợp vô cơ & Thực tiễn',
      'Tổng hợp hữu cơ & Hóa học chung'
    ];

    function canonicalChapter(raw) {
      const s = String(raw || '').trim();
      const lo = s.toLowerCase();
      if (lo.includes('ester') || lo.includes('lipid') || lo.includes('biodiesel')) return 'Chương 1: Ester – Lipid';
      if (lo.includes('carbohydrate')) return 'Chương 2: Carbohydrate';
      if (lo.includes('hợp chất chứa nitrogen') || lo.includes('amine') || lo.includes('amino acid') || lo.includes('peptide') || lo.includes('protein')) return 'Chương 3: Hợp chất chứa nitrogen';
      if (lo.includes('polymer')) return 'Chương 4: Polymer';
      if (lo.includes('pin điện') || lo.includes('điện phân') || lo.includes('mạ điện') || lo.includes('chlorine-kiềm')) return 'Chương 5: Pin điện và điện phân';
      if (lo.includes('đại cương kim loại') || lo.includes('đại cương về kim loại') || lo.includes('ăn mòn kim loại')) return 'Chương 6: Đại cương về kim loại';
      if (lo.includes('nhóm ia') || lo.includes('nhóm iia') || lo.includes('ia và iia') || lo.includes('ia & iia') || lo.includes('ia - iia') || lo.includes('ia – iia')) return 'Chương 7: Nguyên tố nhóm IA và IIA';
      if (lo.includes('chuyển tiếp') || lo.includes('phức chất')) return 'Chương 8: Kim loại chuyển tiếp & Phức chất';
      if (lo.includes('cân bằng') || lo.includes('tốc độ') || lo.includes('haber') || lo.includes('chuẩn độ acid')) return 'Cân bằng hóa học & pH';
      if ((lo.includes('nitrogen') || lo.includes('sulfur') || lo.includes('sulfuric') || lo.includes('phân bón') || lo.includes('phân đạm') || lo.includes('halogen') || lo.includes('phi kim') || lo.includes('anammox')) && !lo.includes('dẫn xuất halogen')) return 'Nitrogen – Sulfur – Halogen';
      if (lo.includes('dẫn xuất halogen') || lo.includes('alcohol') || lo.includes('phenol') || lo.includes('iodoform')) return 'Dẫn xuất halogen – Alcohol – Phenol';
      if (lo.includes('carbonyl') || lo.includes('carboxylic') || lo.includes('aldehyde')) return 'Hợp chất carbonyl – Carboxylic acid';
      if (lo.includes('đại cương hữu cơ') || lo.includes('đại cương hóa hữu cơ') || lo.includes('đại cương hóa học hữu cơ') || lo.includes('hydrocarbon') || lo.includes('arene') || lo.includes('cơ chế phản ứng') || lo.includes('phổ hồng ngoại') || lo.includes('tách và tinh chế')) return 'Đại cương hữu cơ & Hydrocarbon';
      if (lo.includes('nhiệt hóa học') || lo.includes('năng lượng') || lo.includes('cháy nổ') || lo.includes('bình gas') || lo.includes('cấu tạo nguyên tử') || lo.includes('bảng tuần hoàn') || lo.includes('liên kết') || lo.includes('phản ứng oxi hóa') || lo.includes('cấu tạo & dung dịch') || lo.includes('đại cương hóa học') || lo.includes('phổ ms')) return 'Năng lượng hóa học & Nhiệt hóa học';
      if (lo.includes('vô cơ') || lo.includes('độ tan') || lo.includes('muối ngậm nước') || lo.includes('nhôm') || lo.includes('chuẩn độ oxi hóa') || lo.includes('môi trường') || lo.includes('hấp phụ') || lo.includes('thí nghiệm') || lo.includes('phân tích định lượng')) return 'Tổng hợp vô cơ & Thực tiễn';
      return 'Tổng hợp hữu cơ & Hóa học chung';
    }

    function chapterOrderRank(ch) {
      const idx = CANONICAL_CHAPTER_ORDER.indexOf(ch);
      return idx === -1 ? 999 : idx;
    }

    // =========================================================================
    // RUNTIME SELF-HEALING QUESTION GUARD (v2.336)
    // Tự động làm sạch lỗi nhẹ và chặn câu lỗi nặng không cho hiện ra đề thi
    // =========================================================================
    window.__hoa12Quarantined = window.__hoa12Quarantined || [];

    function guardAndRepairQuestions(list) {
      if (!Array.isArray(list)) return;
      const cleanTxt = s => String(s || '').replace(/<[^>]+>/g, ' ').trim();
      const idxToLet = { 0: 'A', 1: 'B', 2: 'C', 3: 'D', '0': 'A', '1': 'B', '2': 'C', '3': 'D' };
      for (let i = list.length - 1; i >= 0; i--) {
        const q = list[i];
        if (!q || typeof q !== 'object') { list.splice(i, 1); continue; }
        if (q._disabled === true) {
          window.__hoa12Quarantined.push({ id: q.id, reason: 'Flagged _disabled by auto-audit' });
          list.splice(i, 1);
          continue;
        }
        // Rule 23: Auto-wrap raw HTML <table> tags into responsive scrollable .table-wrap + .exam-table
        const fixRawTables = html => {
          if (typeof html !== 'string' || !/<table\b/i.test(html)) return html;
          return html.replace(/(?:<div[^>]*class=["'][^"']*table-wrap[^"']*["'][^>]*>\s*)?<table([^>]*)>([\s\S]*?)<\/table>(?:\s*<\/div>)?/gi, (m, attrs, inner) => {
            const cls = /class=/i.test(attrs)
              ? attrs.replace(/class=(["'])(.*?)\1/i, (cm, qm, val) => val.includes('exam-table') ? cm : `class=${qm}${val} exam-table${qm}`)
              : ` class="exam-table"${attrs}`;
            return `<div class="table-wrap"><table${cls}>${inner}</table></div>`;
          });
        };
        if (typeof q.stem === 'string') q.stem = fixRawTables(q.stem);
        if (typeof q.question === 'string') q.question = fixRawTables(q.question);
        if (typeof q.solution === 'string') q.solution = fixRawTables(q.solution);

        // Auto-strip stray JS artifacts
        if (typeof q.stem === 'string' && /\b(?:undefined|NaN|\[object Object\])\b/.test(q.stem)) {
          q.stem = q.stem.replace(/\b(?:undefined|NaN|\[object Object\])\b/g, '').trim();
        }
        if (typeof q.solution === 'string' && /\b(?:undefined|NaN|\[object Object\])\b/.test(q.solution)) {
          q.solution = q.solution.replace(/\b(?:undefined|NaN|\[object Object\])\b/g, '').trim();
        }
        const stem = cleanTxt(q.stem);
        const sol = cleanTxt(q.solution);
        let fatal = null;

        if (!stem) {
          fatal = 'Empty stem';
        } else if (q.type === 'mcq') {
          if (!Array.isArray(q.options) || q.options.length < 4) fatal = 'Missing MCQ options';
          else {
            const ansLet = idxToLet[q.answer] || String(q.answer || '').trim().toUpperCase();
            if (!['A', 'B', 'C', 'D'].includes(ansLet)) fatal = 'Invalid MCQ answer';
            else {
              const mAll = [...sol.matchAll(/(?:chọn|đáp án(?:\s+đúng)?(?:\s+là)?)\s*[:\-]?\s*([A-D])(?:\.|\b)(?!\w)/gi)];
              if (mAll.length && mAll[mAll.length - 1][1].toUpperCase() !== ansLet && !/in nhầm|sai đáp án/i.test(sol)) {
                fatal = `MCQ answer (${ansLet}) != solution (${mAll[mAll.length - 1][1].toUpperCase()})`;
              }
            }
          }
        } else if (q.type === 'tf') {
          if (!Array.isArray(q.statements) || q.statements.length < 4) fatal = 'Missing TF statements';
        }

        // Cross-style marker guard: stem has (1)..(k) without lettered items, while sol cites (a)..(h)
        if (!fatal && (q.type === 'mcq' || q.type === 'sa')) {
          const stemNums = new Set([...stem.matchAll(/\(([1-9])\)/g)].map(m => m[1]));
          const stemLets = new Set([...stem.matchAll(/(?:^|\s|\()([a-h])(?:\)|\.)/g)].map(m => m[1]));
          const solLets = new Set([...sol.matchAll(/\(([a-h])\)/g)].map(m => m[1]).filter(c => c !== 'g'));
          if (stemNums.size >= 3 && stemLets.size === 0 && solLets.size >= 1 && !/chùm \(a\)|\(a\).*\([1-9]\)/i.test(sol)) {
            fatal = 'Cross-style numbering mismatch (1..N vs a..h)';
          }
          // Auto-fix Đúng/Sai prompt inversion on the fly
          const asksDung = /(?:số phát biểu đúng|bao nhiêu phát biểu đúng|số nhận định đúng)/i.test(stem);
          const asksSai = /(?:số phát biểu sai|bao nhiêu phát biểu sai|số phát biểu không đúng)/i.test(stem);
          if (asksDung && !asksSai && /\d+\s*(?:phát biểu|nhận định)\s*(?:sai|không đúng)[\.\)\s,;]*(?:chọn|đáp án|⇒|→)/i.test(sol)) {
            q.stem = String(q.stem).replace(/((?:Số|bao nhiêu)\s+(?:phát biểu|nhận định)\s+)đúng/i, '$1sai');
          }
        }

        // Missing-image guard: hide questions that ask to look at a diagram/figure when no image exists
        if (!fatal && !q.image && !q.img && !q.images && !/<img|<svg/i.test(String(q.stem || ''))) {
          if (/(?:hình dưới đây|như hình dưới|như hình vẽ|ở hình bên|như hình bên|trong hình vẽ bên|được biểu diễn như hình)/i.test(stem)) {
            fatal = 'References missing diagram/image';
          }
        }

        if (fatal) {
          window.__hoa12Quarantined.push({ id: q.id || '?', reason: fatal });
          list.splice(i, 1);
        }
      }
    }

    function normalizeQuestionChapters(list) {
      if (!Array.isArray(list)) return;
      guardAndRepairQuestions(list);
      list.forEach(q => {
        if (!q.rawChapter) q.rawChapter = q.chapter || '';
        q.chapter = canonicalChapter(q.rawChapter);
      });
    }

    // TAB RENDERERS
    // =========================================================================
    function populateChapterDropdown() {
      const sel = document.getElementById('filter-chapter');
      const current = sel.value;
      const chapters = [...new Set(state.questions.map(q => q.chapter))].sort((a, b) => chapterOrderRank(a) - chapterOrderRank(b));
      sel.innerHTML = `<option value="all">Tất cả chuyên đề</option>` +
        chapters.map(c => `<option value="${escapeHtml(c)}">${c}</option>`).join('');
      if ([...sel.options].some(o => o.value === current)) sel.value = current;

      const chips = document.getElementById('chapter-chips');
      chips.innerHTML = chapters.map(c => {
        const cnt = state.questions.filter(q => q.chapter === c).length;
        const g = state.questions.find(q => q.chapter === c).grade;
        const active = sel.value === c;
        return `<button type="button" data-chip-chapter="${escapeHtml(c)}" class="px-3 py-1.5 rounded-full text-xs font-semibold border transition ${active ? 'bg-blue-600 text-white border-blue-600' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-blue-400'}">${c} <span class="opacity-70">(${cnt} • L${g})</span></button>`;
      }).join('');
      chips.querySelectorAll('[data-chip-chapter]').forEach(b => {
        b.addEventListener('click', () => {
          sel.value = sel.value === b.dataset.chipChapter ? 'all' : b.dataset.chipChapter;
          renderChapters();
        });
      });
    }

    const MATH_ASK_RE = /(?:tính\s+(?:khối lượng|thể tích|nồng độ|giá trị|hiệu suất|phần trăm|số gam|số mol|sức điện động|ph|khối lượng riêng|tổng|thời gian|cường độ|điện lượng|m\b|v\b|x\b|y\b|a\b|b\b)|giá trị của\s+[a-zA-Z0-9]|làm tròn\s+(?:đến|kết quả)|bằng bao nhiêu|cần dùng bao nhiêu|thu được bao nhiêu|khối lượng\s+.*?\s+là|thể tích\s+.*?\s+là|nồng độ\s+.*?\s+là|hiệu suất\s+(?:đạt|là|=)|sức điện động chuẩn\s+.*?\s+(?:là|bằng))/i;
    const MATH_OPT_NUM_RE = /^\s*(?:[A-D][.)]\s*)?[−\-+]?\d+(?:[.,]\d+)?\s*(?:gam|g|kg|tấn|ml|lít|l|mol|m|%|kj|j|a|v|giây|phút|giờ|cm²|cm³|dm³|ppm|mg)?\s*$/i;
    const THEORY_COUNT_SA_RE = /(?:có bao nhiêu|số phát biểu|số nhận định|số chất|số phản ứng|số thí nghiệm|số kim loại|số polymer|số ester|số amine|số đồng phân|liệt kê.*số thứ tự|gán số|đánh số|thứ tự)/i;

    function isMathQuestion(q) {
      if (!q) return false;
      const cat = String(q.category || '').toLowerCase();
      if (cat === 'calc' || cat === 'calculation' || cat === 'math') return true;
      if (cat === 'theory') return false;
      const bid = String(q._bankId || '').toLowerCase();
      if (bid.startsWith('toan-')) return true;
      if (bid.startsWith('lt-')) return false;
      const stem = String(q.stem || '');
      if (q.type === 'sa') {
        if (THEORY_COUNT_SA_RE.test(stem) && !MATH_ASK_RE.test(stem)) return false;
        return true;
      }
      if (MATH_ASK_RE.test(stem)) return true;
      if (q.type === 'mcq' && Array.isArray(q.options) && q.options.length >= 2) {
        const numOpts = q.options.filter(op => MATH_OPT_NUM_RE.test(String(op || '').replace(/<[^>]+>/g, '').trim())).length;
        if (numOpts >= 3) return true;
      }
      if (bid.startsWith('vdc-') && /\d+(?:[.,]\d+)?\s*(?:gam|g\b|kg|ml|lít|mol|%|kJ|A\b|V\b)/i.test(stem)) return true;
      return false;
    }

    function renderChapters() {
      populateChapterDropdown();
      const g = document.getElementById('filter-grade').value;
      const c = document.getElementById('filter-chapter').value;
      const t = document.getElementById('filter-type').value;
      const kw = document.getElementById('filter-search').value.trim().toLowerCase();
      const trap = document.getElementById('toggle-trap-chapters').checked;

      // Update active bank banner if filtering by a specific Special Math bank
      const bankBanner = document.getElementById('active-bank-banner');
      const bankTitleEl = document.getElementById('active-bank-title');
      if (bankBanner && bankTitleEl) {
        if (activeBankFilter) {
          bankTitleEl.textContent = activeBankFilter.title;
          bankBanner.classList.remove('hidden');
        } else {
          bankBanner.classList.add('hidden');
        }
      }

      const numMatch = kw.match(/^(?:c[aâ]u\s*|#)?(\d+)$/i);
      const baseList = state.questions.filter((q, idx) => {
        if (activeBankFilter && q._bankId !== activeBankFilter.id) return false;
        if (numMatch) {
          return (idx + 1) === parseInt(numMatch[1], 10);
        }
        if (g !== 'all' && q.grade !== g) return false;
        if (c !== 'all' && q.chapter !== c) return false;
        if (t !== 'all' && q.type !== t) return false;
        if (kw && !(q.stem + ' ' + q.chapter + ' ' + (q.rawChapter || '') + ' ' + (q.id || '') + ' ' + (q.source || '') + ' ' + (q.solution || '')).toLowerCase().includes(kw)) return false;
        return true;
      });

      // Live counts for Tất cả / Lý thuyết / Toán
      let cntMath = 0;
      for (const q of baseList) {
        if (isMathQuestion(q)) cntMath++;
      }
      const cntTheory = baseList.length - cntMath;
      const elAll = document.getElementById('kind-count-all');
      const elTh = document.getElementById('kind-count-theory');
      const elMa = document.getElementById('kind-count-math');
      if (elAll) elAll.textContent = baseList.length.toLocaleString('vi-VN');
      if (elTh) elTh.textContent = cntTheory.toLocaleString('vi-VN');
      if (elMa) elMa.textContent = cntMath.toLocaleString('vi-VN');

      const list = chapterKindFilter === 'all'
        ? baseList
        : baseList.filter(q => chapterKindFilter === 'math' ? isMathQuestion(q) : !isMathQuestion(q));

      const sumEl = document.getElementById('chapters-result-summary');
      if (sumEl) {
        const kindTxt = chapterKindFilter === 'math' ? 'câu Toán' : (chapterKindFilter === 'theory' ? 'câu Lý thuyết' : 'câu hỏi');
        sumEl.textContent = `Hiển thị ${list.length.toLocaleString('vi-VN')} ${kindTxt}`;
      }

      if (window.Hoa12Theory) {
        window.Hoa12Theory.renderInlineBox(document.getElementById('chapter-theory-box'), c, {
          onSelectChapter: (ch) => {
            const sel = document.getElementById('filter-chapter');
            if (sel) sel.value = ch;
            PAGE_LIMIT.chapters = PAGE_SIZE;
            renderChapters();
          },
          onJumpToExercises: () => {
            document.getElementById('chapters-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        });
      }
      const el = document.getElementById('chapters-list');
      if (!list.length) {
        el.innerHTML = `<div class="bg-white dark:bg-slate-900 rounded-2xl p-10 text-center text-slate-500 border border-slate-200 dark:border-slate-800">Không tìm thấy câu hỏi phù hợp bộ lọc.</div>`;
        return;
      }
      renderPaginatedList(el, list, 'chapters', { forceTrap: trap });
    }

    function renderBasicTheory() {
      const el = document.getElementById('basic-list');
      const list = state.questions.filter(q =>
        q.category === 'theory' && (q.level === 'Nhận biết' || q.level === 'Cơ bản')
      );
      const badge = document.getElementById('basic-count-badge');
      if (badge) badge.textContent = `${list.length} câu`;
      if (window.Hoa12Theory) {
        window.Hoa12Theory.renderInlineBox(document.getElementById('basic-theory-bar'), 'all', {
          onSelectChapter: (ch) => window.Hoa12Theory.openModal(ch)
        });
      }
      renderPaginatedList(el, list, 'basic', { forceTrap: false });
    }

    function renderTheory() {
      const el = document.getElementById('theory-list');
      const list = state.questions.filter(q => {
        // Strictly pure theory — NO calc, NO VDC math!
        if (q.category !== 'theory' || q.level === 'VDC') return false;
        if (theorySubFilter === 'tf') return q.type === 'tf';
        if (theorySubFilter === 'hard') return q.level === 'Thông hiểu' || q.level === 'Vận dụng' || q.level === 'VD';
        return true;
      });
      const badge = document.getElementById('theory-count-badge');
      if (badge) badge.textContent = `${list.length} câu`;
      document.getElementById('label-trap-theory').textContent = state.trapMode ? 'Tắt Soi bẫy' : 'Bật Soi bẫy';
      renderPaginatedList(el, list, 'theory', { forceTrap: state.trapMode });
    }

    function renderVDC() {
      const topic = document.getElementById('filter-vdc-topic').value;
      const list = state.questions.filter(q => {
        if (q.category !== 'vdc' && q.level !== 'VDC' && !q.image) return false;
        const rawCh = (q.rawChapter || q.chapter || '');
        if (topic === 'pin') return rawCh.includes('Pin điện');
        if (topic === 'dp') return rawCh.includes('Điện phân') || rawCh.includes('Mạ điện');
        if (topic === 'nhiet') return rawCh.includes('Nhiệt') || rawCh.includes('Năng lượng') || rawCh.includes('Haber') || rawCh.includes('Biodiesel') || rawCh.includes('Amino');
        return true;
      });
      const el = document.getElementById('vdc-list');
      renderPaginatedList(el, list, 'vdc');
    }

    function renderNotebook() {
      const ids = state.notebookView === 'wrong' ? state.wrongIds : state.bookmarks;
      const list = state.questions.filter(q => ids.includes(q.id));
      const el = document.getElementById('notebook-list');
      document.querySelectorAll('.nb-tab').forEach(b => {
        const active = b.dataset.nb === state.notebookView;
        b.className = active
          ? 'nb-tab px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-rose-600 text-white'
          : 'nb-tab px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300';
      });
      if (!list.length) {
        el.innerHTML = `<div class="bg-white dark:bg-slate-900 rounded-2xl p-10 text-center text-slate-500 border border-slate-200 dark:border-slate-800">
          ${state.notebookView === 'wrong' ? 'Tuyệt vời! Bạn chưa có câu làm sai nào cần ôn lại.' : 'Bạn chưa đánh dấu câu hỏi nào.'}
        </div>`;
        return;
      }
      el.innerHTML = list.map(q => renderQuestionCard(q)).join('');
      bindCardEvents(el);
      lucide.createIcons();
    }

    // =========================================================================
    // PHÒNG THI THỬ & THỐNG KÊ TỐC ĐỘ LÀM BÀI
    // =========================================================================
    let examTimerId = null;

    function shuffle(arr) {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }

    // --- Helper: chuẩn hóa mức độ & trộn chống lặp + rải đều chuyên đề ---
    function normLevel(lv) {
      const s = String(lv || '').trim().toLowerCase();
      if (s === 'nhận biết') return 'Nhận biết';
      if (s === 'cơ bản') return 'Cơ bản';
      if (s === 'thông hiểu') return 'Thông hiểu';
      if (s === 'vd' || s === 'vận dụng') return 'Vận dụng';
      if (s === 'vdc') return 'VDC';
      return 'Cơ bản';
    }

    function isVdc(q) {
      return q.category === 'vdc' || normLevel(q.level) === 'VDC';
    }

    function levelRank(lv) {
      const n = normLevel(lv);
      if (n === 'Nhận biết') return 1;
      if (n === 'Cơ bản') return 2;
      if (n === 'Thông hiểu') return 3;
      if (n === 'Vận dụng') return 4;
      if (n === 'VDC') return 5;
      return 2;
    }

    function stripAccents(str) {
      return String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
    }

    function calcSuggestedMinutes(p1, p2, p3, minVdc = 0) {
      const total = p1 + p2 + p3;
      if (total <= 0) return 0;
      let mins = p1 * 1.1 + p2 * 4.0 + p3 * 2.3;
      const extraVdc = Math.max(0, minVdc - Math.floor(total * 0.2));
      mins += extraVdc * 1.2;
      return Math.max(5, Math.min(180, Math.round(mins)));
    }

    function pickDiverse(pool, count, avoidSet) {
      if (count <= 0 || !pool.length) return [];
      const avail = pool.filter(q => !avoidSet || !avoidSet.has(q.id));
      // Sort by least-recently seen first (0 = never seen), shuffle inside same bucket
      const grouped = new Map();
      shuffle(avail).forEach(q => {
        const ch = q.chapter || 'Khác';
        if (!grouped.has(ch)) grouped.set(ch, []);
        grouped.get(ch).push(q);
      });
      if (state.antiRepeat) {
        grouped.forEach(arr => {
          arr.sort((a, b) => (state.seenMap[a.id] || 0) - (state.seenMap[b.id] || 0));
        });
      }
      const chapters = shuffle(Array.from(grouped.keys()));
      const picked = [];
      let round = 0;
      while (picked.length < count) {
        let addedInRound = false;
        for (const ch of chapters) {
          const arr = grouped.get(ch);
          if (round < arr.length) {
            const item = arr[round];
            if (!avoidSet || !avoidSet.has(item.id)) {
              picked.push(item);
              if (avoidSet) avoidSet.add(item.id);
              addedInRound = true;
              if (picked.length >= count) break;
            }
          }
        }
        if (!addedInRound) break;
        round += 1;
      }
      return picked;
    }

    function canShuffleMcqOptions(q) {
      if (q.type !== 'mcq' || !Array.isArray(q.options) || q.options.length !== 4) return false;
      const joined = q.options.join(' ').toLowerCase();
      if (/(cả\s*[abcd]|tất cả|a,\s*b|b,\s*c|a\s*và\s*b|b\s*và\s*c|c\s*và\s*d|không có đáp án|đáp án khác|ý trên)/.test(joined)) {
        return false;
      }
      // Không trộn nếu các phương án tham chiếu trực tiếp nhãn A/B/C/D trong hình vẽ
      const bodies = q.options.map(op => op.replace(/^[A-D][\.\)]\s*/i, '').trim().toLowerCase());
      if (bodies.every(b => /^(hình|công thức|đồ thị|sơ đồ|phương án|mẫu)?\s*[a-d]\.?$/.test(b))) {
        return false;
      }
      return true;
    }

    function prepareExamItem(q, part, doShuffleChoices) {
      if (!doShuffleChoices || !canShuffleMcqOptions(q)) {
        return { q, part, displayOptions: q.options, displayAnswer: q.answer, choiceMap: null };
      }
      const origAnsLetter = String(q.answer || 'A').trim().toUpperCase();
      const letters = ['A', 'B', 'C', 'D'];
      const entries = q.options.map((op, i) => ({
        origLetter: (op.trim()[0] || letters[i]).toUpperCase(),
        body: op.replace(/^[A-D][\.\)]\s*/i, '').trim()
      }));
      const shuffled = shuffle(entries);
      let newAns = origAnsLetter;
      const choiceMap = {};
      const displayOptions = shuffled.map((e, i) => {
        choiceMap[letters[i]] = e.origLetter;
        if (e.origLetter === origAnsLetter) newAns = letters[i];
        return `${letters[i]}. ${e.body}`;
      });
      return { q, part, displayOptions, displayAnswer: newAns, choiceMap };
    }

    function mapExamChoiceToOriginal(item, ua) {
      if (!ua || !item || !item.q || item.q.type !== 'mcq') return ua;
      const key = String(ua).trim().toUpperCase();
      if (item.choiceMap && item.choiceMap[key]) {
        return item.choiceMap[key];
      }
      // Fallback: đối chiếu nội dung phương án nếu khôi phục từ phiên cũ không có choiceMap
      if (Array.isArray(item.displayOptions) && Array.isArray(item.q.options)) {
        const pickedOpt = item.displayOptions.find(op => op.trim().toUpperCase().startsWith(key));
        if (pickedOpt) {
          const pickedBody = pickedOpt.replace(/^[A-D][\.\)]\s*/i, '').trim();
          const origOpt = item.q.options.find(op => op.replace(/^[A-D][\.\)]\s*/i, '').trim() === pickedBody);
          if (origOpt) return origOpt.trim()[0].toUpperCase();
        }
      }
      return key;
    }

    // ===== OFFICIAL MINISTRY OF EDUCATION MATRIX ENGINE (2025 MINH HỌA + 2026 CHÍNH THỨC) =====
    function classifyMatrixDomain(q) {
      const ch = (q.chapter || q.topic || '').toLowerCase();
      const stem = (q.stem || '').toLowerCase();
      const g = Number(q.grade) || 12;

      if (/ester|lipid|xà phòng|chất béo|biodiesel|chương 1\b/.test(ch)) return 'G12_CH1_ESTER';
      if (/carbohydrate|cacbohidrat|glucose|saccharose|tinh bột|cellulose|maltose|chương 2\b/.test(ch) && g === 12) return 'G12_CH2_CARB';
      if (/amine|amino|peptide|protein|chứa nitrogen|chương 3\b/.test(ch) && g === 12) return 'G12_CH3_NITRO';
      if (/polymer|polime|tơ |cao su|nhựa|chương 4\b/.test(ch) && g === 12) return 'G12_CH4_POLY';
      if (/pin điện|điện phân|điện hóa|mạ điện|tinh chế|chương 5\b/.test(ch) && g === 12) return 'G12_CH5_DIEN';
      if (/đại cương kim loại|ăn mòn|luyện kim|tách kim loại|chương 6\b/.test(ch) && g === 12) return 'G12_CH6_DCKL';
      if (/nhóm ia|nhóm iia|ia – iia|ia & iia|kiềm|kiềm thổ|nước cứng|solvay|chương 7\b/.test(ch)) return 'G12_CH7_IA_IIA';
      if (/chuyển tiếp|phức chất|chuẩn độ|mohr|chương 8\b/.test(ch)) return 'G12_CH8_PHUC';

      if (g === 10 || /nhiệt hóa|năng lượng hóa|enthalpy|nguyên tử|bảng tuần hoàn|liên kết hóa|tốc độ phản ứng|halogen|oxi hóa.*khử/.test(ch)) {
        if (/nhiệt|năng lượng|enthalpy/.test(ch) || /enthalpy|δ[rf]h|nhiệt tạo thành|nhiệt lượng/.test(stem)) return 'G10_NHIET';
        return 'G10_COBAN';
      }

      if (g === 11 || /nitrogen\s*[–-]\s*sulfur|haber|cân bằng hóa học|\bph\b|hydrocarbon|đại cương.*hữu cơ|alcohol|phenol|carbonyl|aldehyde|ketone|carboxylic|dẫn xuất halogen|phân bón/.test(ch)) {
        if (/nitrogen|sulfur|haber|cân bằng|\bph\b|phân bón|ammonia/.test(ch)) return 'G11_VOC';
        return 'G11_HUUCO';
      }

      if (/phức chất|phối tử|mohr|kmno4|cr3\+|co2\+|cu\(oh2\)|fe2\+.*mno4/.test(stem)) return 'G12_CH8_PHUC';
      if (/pin galvani|thế điện cực|điện phân|cathode|anode|cầu muối/.test(stem)) return 'G12_CH5_DIEN';
      if (/ester|chất béo|xà phòng|triglyceride|glycerol|thủy phân.*naoh/.test(stem)) return 'G12_CH1_ESTER';
      if (/glucose|fructose|saccharose|maltose|tinh bột|cellulose|amylase/.test(stem)) return 'G12_CH2_CARB';
      if (/amine|amino acid|peptide|protein|gly|ala|val|lys|glu|biuret|điện di/.test(stem)) return 'G12_CH3_NITRO';
      if (/polymer|trùng hợp|trùng ngưng|pvc|tơ |cao su|monomer/.test(stem)) return 'G12_CH4_POLY';
      if (/nhóm ia|nhóm iia|nước cứng|solvay|baking soda|nahco3|caco3|xi măng|phèn/.test(stem)) return 'G12_CH7_IA_IIA';
      if (/ăn mòn|quặng|gang|thép|hợp kim|dãy hoạt động/.test(stem)) return 'G12_CH6_DCKL';
      if (/enthalpy|δ[rf]h|nhiệt tạo thành|nhiệt lượng/.test(stem)) return 'G10_NHIET';
      if (/haber|ammonia|h2so4|so2|no2|\bph\s*=|cân bằng|ka\s*=/.test(stem)) return 'G11_VOC';
      if (/hydrocarbon|alkane|alkene|alkyne|arene|alcohol|phenol|aldehyde|ketone|phổ hồng ngoại|phổ khối/.test(stem)) return 'G11_HUUCO';
      return 'G12_TONGHOP';
    }

    const OFFICIAL_MATRICES = {
      // Tổng hợp chuẩn cả Đề Minh họa 2025 & Đề Chính thức 2026
      hybrid: {
        label: 'Đề chuẩn Bộ GD — Ma trận 2025–2026 (50p)',
        ratioBadge: 'Lớp 10: 5–7,5% • Lớp 11: 12,5–15% • Lớp 12: 77,5–80%',
        previewHtml: `
          <div><strong class="text-blue-700 dark:text-blue-300">P1 (18 TN):</strong> 8 Biết → 6 Hiểu → 4 VD (1–2 Hóa 10, 3 Hóa 11, 13–14 Hóa 12 phủ đủ 8 chương).</div>
          <div><strong class="text-indigo-700 dark:text-indigo-300">P2 (4 Đ/S):</strong> 4 mảng tách biệt (Ester–Lipid • Carbohydrate/Polymer • Điện phân/IA–IIA • Phức chất).</div>
          <div><strong class="text-violet-700 dark:text-violet-300">P3 (6 TLN):</strong> 2 câu Hiểu đầu → 4 bài toán thực tế/công nghiệp (Nhiệt/Haber, Ester, Carb/Amine, KL/Chuẩn độ).</div>
        `,
        p1: [
          // 8 Nhận biết / Cơ bản
          { domains: ['G12_CH1_ESTER'], tier: 'easy' },
          { domains: ['G12_CH2_CARB'], tier: 'easy' },
          { domains: ['G12_CH3_NITRO'], tier: 'easy' },
          { domains: ['G12_CH4_POLY'], tier: 'easy' },
          { domains: ['G12_CH6_DCKL'], tier: 'easy' },
          { domains: ['G12_CH7_IA_IIA'], tier: 'easy' },
          { domains: ['G10_COBAN', 'G10_NHIET'], tier: 'easy' },
          { domains: ['G11_HUUCO'], tier: 'easy' },
          // 6 Thông hiểu
          { domains: ['G12_CH3_NITRO'], tier: 'mid' },
          { domains: ['G12_CH5_DIEN'], tier: 'mid' },
          { domains: ['G12_CH5_DIEN'], tier: 'mid' },
          { domains: ['G12_CH6_DCKL', 'G12_CH7_IA_IIA'], tier: 'mid' },
          { domains: ['G12_CH8_PHUC'], tier: 'mid' },
          { domains: ['G11_HUUCO'], tier: 'mid' },
          // 4 Vận dụng / Đọc hiểu thực tiễn
          { domains: ['G11_VOC'], tier: 'hard' },
          { domains: ['G12_CH1_ESTER', 'G12_CH3_NITRO'], tier: 'hard' },
          { domains: ['G12_CH4_POLY', 'G12_CH7_IA_IIA'], tier: 'hard' },
          { domains: ['G12_CH7_IA_IIA', 'G12_CH8_PHUC', 'G12_TONGHOP'], tier: 'hard' }
        ],
        p2: [
          { domains: ['G12_CH1_ESTER'], tier: 'any', preferPractical: true },
          { domains: ['G12_CH2_CARB', 'G12_CH4_POLY'], tier: 'any', preferPractical: true },
          { domains: ['G12_CH5_DIEN', 'G12_CH7_IA_IIA'], tier: 'any', preferPractical: true },
          { domains: ['G12_CH8_PHUC'], tier: 'any', preferPractical: true }
        ],
        p3: [
          // 2 câu Hiểu đầu đề (dãy số / đếm / tính nhanh)
          { domains: ['G12_CH2_CARB', 'G12_CH4_POLY', 'G12_CH1_ESTER'], tier: 'mid' },
          { domains: ['G12_CH5_DIEN', 'G12_CH3_NITRO'], tier: 'mid' },
          // 4 câu Vận dụng / VDC tính toán thực tế & công nghiệp
          { domains: ['G10_NHIET', 'G11_VOC'], tier: 'hard', preferPractical: true },
          { domains: ['G12_CH1_ESTER', 'G12_CH2_CARB'], tier: 'hard', preferPractical: true },
          { domains: ['G12_CH6_DCKL', 'G12_CH7_IA_IIA'], tier: 'hard', preferPractical: true },
          { domains: ['G12_CH8_PHUC', 'G12_CH3_NITRO'], tier: 'vdc', preferPractical: true }
        ]
      },

      // Sát Đề Thi Chính Thức TN THPT 2026 (File GV Trần Thanh Bình)
      official2026: {
        label: 'Đề chuẩn Bộ GD — Sát Đề Chính thức 2026 (50p)',
        ratioBadge: 'Đề Chính thức 2026 • 2 Hóa 10 • 4 Hóa 11 • 22 Hóa 12',
        previewHtml: `
          <div><strong class="text-blue-700 dark:text-blue-300">P1 (18 TN):</strong> 2 Hóa 10 (Nguyên tử/BTH), 3 Hóa 11 (ĐCHC, Hydrocarbon, Carbonyl), 1 Ester (TN), 3 Amine–Protein, 1 Polymer, 2 Pin/Điện phân, 2 ĐCKL, 1 IA–IIA, 1 Phức chất, 2 Vô cơ ứng dụng/Tổng hợp.</div>
          <div><strong class="text-indigo-700 dark:text-indigo-300">P2 (4 Đ/S):</strong> Nhóm IA–IIA/Chuẩn độ thực nghiệm • Phức chất (Co/Cu) • Ester–Lipid (Chất béo/IR) • Carbohydrate &amp; Polymer thiên nhiên.</div>
          <div><strong class="text-violet-700 dark:text-violet-300">P3 (6 TLN):</strong> Hữu cơ/Polymer (Hiểu) • Pin điện (Hiểu) • Ester (Hiểu/VD) • Nitrogen–Sulfur/Haber (Hóa 11 - VD) • Carbohydrate thực tế (VD) • Vô cơ/Xi măng/IA–IIA (VD).</div>
        `,
        p1: [
          { domains: ['G10_COBAN'], tier: 'easy' },
          { domains: ['G10_COBAN'], tier: 'easy' },
          { domains: ['G11_HUUCO'], tier: 'easy' },
          { domains: ['G11_HUUCO'], tier: 'easy' },
          { domains: ['G12_CH3_NITRO'], tier: 'easy' },
          { domains: ['G12_CH3_NITRO'], tier: 'easy' },
          { domains: ['G12_CH4_POLY'], tier: 'easy' },
          { domains: ['G12_CH6_DCKL'], tier: 'easy' },
          { domains: ['G12_CH6_DCKL'], tier: 'mid' },
          { domains: ['G12_CH8_PHUC'], tier: 'easy' },
          { domains: ['G11_HUUCO'], tier: 'mid' },
          { domains: ['G12_CH3_NITRO'], tier: 'mid' },
          { domains: ['G12_CH5_DIEN'], tier: 'mid' },
          { domains: ['G12_CH5_DIEN'], tier: 'mid' },
          { domains: ['G12_CH1_ESTER'], tier: 'hard', preferPractical: true },
          { domains: ['G12_CH7_IA_IIA'], tier: 'hard' },
          { domains: ['G12_CH7_IA_IIA', 'G12_TONGHOP'], tier: 'hard' },
          { domains: ['G12_TONGHOP', 'G12_CH6_DCKL', 'G12_CH8_PHUC'], tier: 'hard' }
        ],
        p2: [
          { domains: ['G12_CH7_IA_IIA', 'G12_CH6_DCKL'], tier: 'any', preferPractical: true },
          { domains: ['G12_CH8_PHUC'], tier: 'any', preferPractical: true },
          { domains: ['G12_CH1_ESTER'], tier: 'any', preferPractical: true },
          { domains: ['G12_CH2_CARB', 'G12_CH4_POLY'], tier: 'any', preferPractical: true }
        ],
        p3: [
          { domains: ['G12_CH4_POLY', 'G12_CH3_NITRO'], tier: 'mid' },
          { domains: ['G12_CH5_DIEN'], tier: 'mid' },
          { domains: ['G12_CH1_ESTER'], tier: 'mid' },
          { domains: ['G11_VOC'], tier: 'vdc', preferPractical: true },
          { domains: ['G12_CH2_CARB'], tier: 'vdc', preferPractical: true },
          { domains: ['G12_CH7_IA_IIA', 'G12_CH6_DCKL', 'G12_CH8_PHUC'], tier: 'vdc', preferPractical: true }
        ]
      },

      // Sát Đề Tham khảo (Minh họa) Bộ GD&ĐT từ năm 2025 (File GV Phan Văn Nhân & Nguyễn Quốc Dũng)
      sample2025: {
        label: 'Đề chuẩn Bộ GD — Sát Đề Minh họa 2025 (50p)',
        ratioBadge: 'Đề Minh họa 2025 • Biết 27,5% • Hiểu 40% • VD 32,5%',
        previewHtml: `
          <div><strong class="text-blue-700 dark:text-blue-300">P1 (18 TN — 8B/6H/4VD):</strong> 1 Hóa 10, 3 Hóa 11 (N–S/Phân bón, ĐCHC, Hydrocarbon), 2 Ester, 1 Carb, 3 Amine–Protein, 2 Polymer, 2 Pin điện, 2 ĐCKL, 2 IA–IIA.</div>
          <div><strong class="text-indigo-700 dark:text-indigo-300">P2 (4 Đ/S):</strong> Điện phân (Ch5) • Carbohydrate thí nghiệm/đồ thị (Ch2) • Ester–Phổ IR (Ch1 + ĐCHC 11) • Kim loại chuyển tiếp &amp; Phức chất (Ch8).</div>
          <div><strong class="text-violet-700 dark:text-violet-300">P3 (6 TLN — 2H/4VD):</strong> Carb (Hiểu) • Amine (Hiểu) • ĐCKL (VD) • Ester–Lipid (VD) • Năng lượng hóa học Hóa 10 (VD) • Chuẩn độ/Phức chất (VD).</div>
        `,
        p1: [
          // 8 Biết
          { domains: ['G12_CH6_DCKL'], tier: 'easy' },
          { domains: ['G12_CH6_DCKL'], tier: 'easy' },
          { domains: ['G12_CH7_IA_IIA'], tier: 'easy' },
          { domains: ['G12_CH4_POLY'], tier: 'easy' },
          { domains: ['G12_CH1_ESTER'], tier: 'easy' },
          { domains: ['G12_CH1_ESTER'], tier: 'easy' },
          { domains: ['G12_CH2_CARB'], tier: 'easy' },
          { domains: ['G12_CH3_NITRO'], tier: 'easy' },
          // 6 Hiểu
          { domains: ['G10_COBAN'], tier: 'mid' },
          { domains: ['G12_CH7_IA_IIA'], tier: 'mid' },
          { domains: ['G11_HUUCO'], tier: 'mid' },
          { domains: ['G12_CH3_NITRO'], tier: 'mid' },
          { domains: ['G12_CH5_DIEN'], tier: 'mid' },
          { domains: ['G12_CH5_DIEN'], tier: 'mid' },
          // 4 Vận dụng
          { domains: ['G12_CH4_POLY'], tier: 'hard' },
          { domains: ['G11_VOC'], tier: 'hard' },
          { domains: ['G11_HUUCO'], tier: 'hard' },
          { domains: ['G12_CH3_NITRO'], tier: 'hard' }
        ],
        p2: [
          { domains: ['G12_CH5_DIEN'], tier: 'any', preferPractical: true },
          { domains: ['G12_CH2_CARB'], tier: 'any', preferPractical: true },
          { domains: ['G12_CH1_ESTER', 'G11_HUUCO'], tier: 'any', preferPractical: true },
          { domains: ['G12_CH8_PHUC'], tier: 'any', preferPractical: true }
        ],
        p3: [
          { domains: ['G12_CH2_CARB'], tier: 'mid' },
          { domains: ['G12_CH3_NITRO'], tier: 'mid' },
          { domains: ['G12_CH6_DCKL'], tier: 'hard', preferPractical: true },
          { domains: ['G12_CH1_ESTER'], tier: 'hard', preferPractical: true },
          { domains: ['G10_NHIET'], tier: 'vdc', preferPractical: true },
          { domains: ['G12_CH8_PHUC'], tier: 'vdc', preferPractical: true }
        ]
      }
    };

    function matchesMatrixTier(q, tier) {
      if (!tier || tier === 'any') return true;
      const lv = normLevel(q.level);
      if (tier === 'easy') return lv === 'Nhận biết' || lv === 'Cơ bản';
      if (tier === 'mid')  return lv === 'Thông hiểu' || lv === 'Cơ bản';
      if (tier === 'hard') return lv === 'Vận dụng' || lv === 'VDC' || isVdc(q);
      if (tier === 'vdc')  return isVdc(q) || lv === 'VDC' || lv === 'Vận dụng';
      return true;
    }

    function pickMatrixSlot(pool, slot, used, usedDomainsInPart) {
      const rankAndPick = (candidates) => {
        const avail = candidates.filter(q => !used.has(q.id));
        if (!avail.length) return null;
        const scored = avail.map(q => {
          let score = Math.random() * 1.6;
          if (state.antiRepeat && state.seenMap[q.id]) score -= 5;
          if (slot.preferPractical) {
            if (q.image) score += 1.4;
            if ((q.stem || '').length >= 220) score += 1.0;
            if (/\|.*\|/.test(q.stem || '') || /bước 1|giai đoạn 1|thí nghiệm/i.test(q.stem || '')) score += 1.2;
          }
          if (slot.tier === 'vdc' && isVdc(q)) score += 1.2;
          if (slot.tier === 'easy' && normLevel(q.level) === 'Nhận biết') score += 0.9;
          if (slot.tier === 'mid' && normLevel(q.level) === 'Thông hiểu') score += 0.9;
          return { q, score };
        });
        scored.sort((a, b) => b.score - a.score);
        const chosen = scored[0].q;
        used.add(chosen.id);
        if (usedDomainsInPart) usedDomainsInPart.add(classifyMatrixDomain(chosen));
        return chosen;
      };

      const doms = slot.domains || [];
      const primaryDom = doms[0];
      const notColliding = (q) => !usedDomainsInPart || !usedDomainsInPart.has(classifyMatrixDomain(q));

      // 1. Khớp đúng chuyên đề chính + đúng mức độ
      let hit = rankAndPick(pool.filter(q => classifyMatrixDomain(q) === primaryDom && matchesMatrixTier(q, slot.tier) && notColliding(q)));
      if (hit) return hit;

      // 2. Khớp nhóm chuyên đề kế cận + đúng mức độ
      if (doms.length > 1) {
        hit = rankAndPick(pool.filter(q => doms.includes(classifyMatrixDomain(q)) && matchesMatrixTier(q, slot.tier) && notColliding(q)));
        if (hit) return hit;
      }

      // 3. Khớp đúng chuyên đề chính (mọi mức độ)
      hit = rankAndPick(pool.filter(q => doms.includes(classifyMatrixDomain(q)) && notColliding(q)));
      if (hit) return hit;

      // 4. Bất kỳ câu chưa trùng chuyên đề (nếu cần) + đúng mức độ
      hit = rankAndPick(pool.filter(q => matchesMatrixTier(q, slot.tier) && notColliding(q)));
      if (hit) return hit;

      // 5. Fallback cuối cùng
      return rankAndPick(pool);
    }

    function buildOfficialMatrixExam(mcqs, tfs, sas, used, mode) {
      const blueprint = OFFICIAL_MATRICES[mode] || OFFICIAL_MATRICES.hybrid;

      const p1 = [];
      for (const slot of blueprint.p1) {
        const q = pickMatrixSlot(mcqs, slot, used, null);
        if (q) p1.push(q);
      }
      if (p1.length < 18) p1.push(...pickDiverse(mcqs, 18 - p1.length, used));
      // Sắp xếp tự nhiên từ Biết -> Hiểu -> Vận dụng như đề thi thật
      p1.sort((a, b) => levelRank(a.level) - levelRank(b.level));

      const p2 = [];
      const p2Domains = new Set();
      for (const slot of blueprint.p2) {
        const q = pickMatrixSlot(tfs, slot, used, p2Domains);
        if (q) p2.push(q);
      }
      if (p2.length < 4) p2.push(...pickDiverse(tfs, 4 - p2.length, used));

      const p3 = [];
      for (const slot of blueprint.p3) {
        const q = pickMatrixSlot(sas, slot, used, null);
        if (q) p3.push(q);
      }
      if (p3.length < 6) p3.push(...pickDiverse(sas, 6 - p3.length, used));
      // 2 câu nhẹ đầu Phần III -> 4 câu tính toán/thực tế cuối Phần III
      p3.sort((a, b) => levelRank(a.level) - levelRank(b.level));

      return { p1, p2, p3, presetLabel: blueprint.label };
    }

    function updateStandardMatrixPreview() {
      const mode = document.getElementById('std-matrix-mode')?.value || 'hybrid';
      const bp = OFFICIAL_MATRICES[mode] || OFFICIAL_MATRICES.hybrid;
      const ratioEl = document.getElementById('std-matrix-ratio');
      const prevEl = document.getElementById('std-matrix-preview');
      if (ratioEl) ratioEl.textContent = bp.ratioBadge;
      if (prevEl) prevEl.innerHTML = bp.previewHtml;
    }

    function buildExam(preset) {
      const doShuffle = document.getElementById('opt-shuffle-choices')?.checked !== false;
      const all = state.questions;
      const mcqs = all.filter(q => q.type === 'mcq');
      const tfs = all.filter(q => q.type === 'tf');
      const sas = all.filter(q => q.type === 'sa');
      const used = new Set();
      let p1 = [], p2 = [], p3 = [], mins = 50, presetLabel = 'Đề chuẩn Bộ GD (50 phút)';

      if (preset === 'fast') {
        presetLabel = 'Luyện nhanh (20 phút)';
        p1 = pickDiverse(mcqs, 5, used);
        // Luôn đảm bảo có câu VDC trong đề luyện nhanh (ít nhất 1 Đ/S VDC + 1 TLN VDC)
        const vdcTfs = tfs.filter(isVdc);
        const vdcSas = sas.filter(isVdc);
        p2 = [...pickDiverse(tfs.filter(q => !isVdc(q)), 1, used), ...pickDiverse(vdcTfs, 1, used)];
        if (p2.length < 2) p2.push(...pickDiverse(tfs, 2 - p2.length, used));
        p3 = [...pickDiverse(sas.filter(q => !isVdc(q)), 2, used), ...pickDiverse(vdcSas, 1, used)];
        if (p3.length < 3) p3.push(...pickDiverse(sas, 3 - p3.length, used));
        mins = 20;
      } else if (preset === 'vdc') {
        presetLabel = 'Chuyên VDC Điện hóa (35 phút)';
        const vdcTfs = tfs.filter(q => q.image && (q.chapter || '').toLowerCase().includes('điện'));
        p2 = pickDiverse(vdcTfs.length >= 3 ? vdcTfs : tfs.filter(q => q.image || isVdc(q)), 3, used);
        const vdcSas = sas.filter(isVdc);
        p3 = pickDiverse(vdcSas.length >= 6 ? vdcSas : sas, 6, used);
        mins = 35;
      } else if (preset === 'tinhhoa') {
        const thMins = Number(document.getElementById('th-time-mode')?.value || 50);
        const preferElite = document.getElementById('th-prefer-elite')?.checked !== false;
        const maxVdc = document.getElementById('th-max-vdc')?.checked !== false;
        mins = thMins;
        presetLabel = `Đề Tinh Hoa — Siêu khó (${thMins} phút)`;

        const isHardOnly = q => ['VDC', 'Vận dụng', 'VD'].includes(normLevel(q.level)) || isVdc(q);
        const eliteScore = q => {
          let s = 0;
          if (isVdc(q)) s += 4;
          if (q.image) s += 2;
          const src = (q.source || '').toLowerCase();
          if (src.includes('tinh hoa') || src.includes('vdc') || src.includes('độ tan') || src.includes('chuẩn độ')) s += 3;
          if ((q.stem || '').length > 260) s += 1;
          return s;
        };
        const rankPool = arr => {
          if (!preferElite) return arr;
          return [...arr].sort((a, b) => (eliteScore(b) - eliteScore(a)) + (Math.random() - 0.5) * 2.2);
        };

        // Phần I (18 TN): 0 câu Cơ bản/Nhận biết — 100% VDC + Vận dụng
        const mcqVdc = rankPool(mcqs.filter(isVdc));
        const mcqVd  = rankPool(mcqs.filter(q => !isVdc(q) && isHardOnly(q)));
        const needMcqVdc = maxVdc ? 12 : 8;
        p1 = [
          ...pickDiverse(mcqVdc, Math.min(needMcqVdc, mcqVdc.length), used),
        ];
        if (p1.length < 18) p1.push(...pickDiverse(mcqVd, 18 - p1.length, used));
        if (p1.length < 18) p1.push(...pickDiverse(mcqVdc, 18 - p1.length, used));
        if (p1.length < 18) p1.push(...pickDiverse(mcqs, 18 - p1.length, used));

        // Phần II (4 Đ/S): 100% VDC (ưu tiên câu có hình sơ đồ / bảng số liệu)
        const tfVdcImg = rankPool(tfs.filter(q => isVdc(q) && q.image));
        const tfVdcAll = rankPool(tfs.filter(isVdc));
        const tfVdAll  = rankPool(tfs.filter(isHardOnly));
        p2 = [...pickDiverse(tfVdcImg, preferElite ? 2 : 1, used)];
        if (p2.length < 4) p2.push(...pickDiverse(tfVdcAll, 4 - p2.length, used));
        if (p2.length < 4) p2.push(...pickDiverse(tfVdAll, 4 - p2.length, used));
        if (p2.length < 4) p2.push(...pickDiverse(tfs, 4 - p2.length, used));

        // Phần III (6 TLN): 100% VDC tính toán / thực nghiệm chuyên sâu
        const saVdcAll = rankPool(sas.filter(isVdc));
        const saVdAll  = rankPool(sas.filter(isHardOnly));
        p3 = [...pickDiverse(saVdcAll, 6, used)];
        if (p3.length < 6) p3.push(...pickDiverse(saVdAll, 6 - p3.length, used));
        if (p3.length < 6) p3.push(...pickDiverse(sas, 6 - p3.length, used));
      } else if (preset === 'custom') {
        const cP1 = Math.max(0, Math.min(40, Number(document.getElementById('cb-p1')?.value || 0)));
        const cP2 = Math.max(0, Math.min(12, Number(document.getElementById('cb-p2')?.value || 0)));
        const cP3 = Math.max(0, Math.min(20, Number(document.getElementById('cb-p3')?.value || 0)));
        const totalReq = cP1 + cP2 + cP3;
        mins = Math.max(0, Math.min(180, Number(document.getElementById('cb-mins')?.value || 0)));
        const minVdc = totalReq > 0
          ? Math.max(1, Math.min(totalReq, Number(document.getElementById('cb-min-vdc')?.value || 2)))
          : 0;

        const pool = getCustomFilteredPool();
        const selCh = new Set(Array.from(document.querySelectorAll('#cb-chapters input:checked')).map(el => el.value));
        const srcPool = document.getElementById('cb-source-pool')?.value || 'all';
        const matchSrc = q => {
          if (srcPool === 'unseen' && state.seenMap[q.id]) return false;
          if (srcPool === 'wrong' && !state.wrongIds.includes(q.id)) return false;
          if (srcPool === 'bookmark' && !state.bookmarks.includes(q.id)) return false;
          return true;
        };

        // Kho VDC ưu tiên trong đúng các chuyên đề đã chọn, nếu thiếu sẽ bổ sung từ toàn kho VDC
        const chVdcPool = all.filter(q => isVdc(q) && selCh.has(q.chapter || 'Khác') && matchSrc(q));
        const globalVdcPool = all.filter(q => isVdc(q) && matchSrc(q));
        const anyVdcPool = all.filter(isVdc);

        const pickVdcByType = (type, need) => {
          if (need <= 0) return [];
          const out = pickDiverse(chVdcPool.filter(q => q.type === type), need, used);
          if (out.length < need) out.push(...pickDiverse(globalVdcPool.filter(q => q.type === type), need - out.length, used));
          if (out.length < need) out.push(...pickDiverse(anyVdcPool.filter(q => q.type === type), need - out.length, used));
          return out;
        };

        // Phân bổ suất VDC bắt buộc (ưu tiên P3 TLN -> P2 Đ/S -> P1 TN theo số câu yêu cầu)
        let remVdc = minVdc;
        let v3 = Math.min(cP3, remVdc); remVdc -= v3;
        let v2 = Math.min(cP2, remVdc); remVdc -= v2;
        let v1 = Math.min(cP1, remVdc); remVdc -= v1;

        p3.push(...pickVdcByType('sa', v3));
        p2.push(...pickVdcByType('tf', v2));
        p1.push(...pickVdcByType('mcq', v1));

        // Bù phần còn lại từ pool người dùng đã lọc
        if (p1.length < cP1) p1.push(...pickDiverse(pool.filter(q => q.type === 'mcq'), cP1 - p1.length, used));
        if (p2.length < cP2) p2.push(...pickDiverse(pool.filter(q => q.type === 'tf'), cP2 - p2.length, used));
        if (p3.length < cP3) p3.push(...pickDiverse(pool.filter(q => q.type === 'sa'), cP3 - p3.length, used));

        // Sắp xếp dễ -> khó trong từng phần cho tự nhiên
        const byDiff = (a, b) => levelRank(a.level) - levelRank(b.level);
        p1.sort(byDiff);
        p2.sort(byDiff);
        p3.sort(byDiff);

        const totalGot = p1.length + p2.length + p3.length;
        if (selCh.size > 0 && selCh.size <= 2) {
          presetLabel = `Tự chọn: ${Array.from(selCh).join(', ')} (${totalGot} câu)`;
        } else {
          presetLabel = `Đề tự chọn (${totalGot} câu)`;
        }
      } else {
        // ĐỀ CHUẨN MA TRẬN BỘ GD&ĐT (Bám sát Đề Minh họa 2025 & Chính thức 2026: 18 TN - 4 Đ/S - 6 TLN, 50 phút)
        const stdMode = document.getElementById('std-matrix-mode')?.value || 'hybrid';
        const builtStd = buildOfficialMatrixExam(mcqs, tfs, sas, used, stdMode);
        p1 = builtStd.p1;
        p2 = builtStd.p2;
        p3 = builtStd.p3;
        presetLabel = builtStd.presetLabel;
        mins = 50;
      }

      const items = [
        ...p1.map(q => prepareExamItem(q, 'I', doShuffle)),
        ...p2.map(q => prepareExamItem(q, 'II', doShuffle)),
        ...p3.map(q => prepareExamItem(q, 'III', doShuffle))
      ];
      return {
        items,
        idx: 0,
        answers: {},
        times: items.map(() => 0),
        lastSwitch: Date.now(),
        remainingSec: mins > 0 ? mins * 60 : null,
        totalSec: mins > 0 ? mins * 60 : null,
        elapsedSec: 0,
        preset,
        presetLabel
      };
    }

    function recordExamTime() {
      if (!state.exam) return;
      const now = Date.now();
      const dt = Math.max(0, (now - state.exam.lastSwitch) / 1000);
      state.exam.times[state.exam.idx] += dt;
      state.exam.lastSwitch = now;
    }

    function formatClock(sec) {
      if (sec === null || sec === undefined) return '∞';
      const s = Math.max(0, Math.floor(sec));
      const m = Math.floor(s / 60);
      const r = s % 60;
      return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    }

    function startExam() {
      clearInterval(examTimerId);
      const built = buildExam(state.examPreset);
      if (!built.items.length) {
        toast('Không có câu hỏi phù hợp với bộ lọc tự chọn!');
        return;
      }
      // Chỉ ghi nhận lịch sử chống trùng lặp khi người dùng bật chế độ này
      if (state.antiRepeat) {
        const now = Date.now();
        built.items.forEach(it => { state.seenMap[it.q.id] = now; });
        saveState();
      }
      updateAntiRepeatBadge();

      state.exam = built;
      if (window.Hoa12Highlighter) window.Hoa12Highlighter.resetSession();
      document.getElementById('exam-lobby').classList.add('hidden');
      document.getElementById('exam-result').classList.add('hidden');
      document.getElementById('exam-active').classList.remove('hidden');
      document.getElementById('hero-stats')?.classList.add('hidden');
      if (window.Hoa12StrictExam && window.Hoa12StrictExam.isEnabled()) {
        window.Hoa12StrictExam.start({
          getExam: () => state.exam,
          onAutoSubmit: (reason) => submitExam(reason),
          onToast: toast
        });
      }
      renderExamQuestion();
      examTimerId = setInterval(() => {
        if (!state.exam) return;
        state.exam.elapsedSec += 1;
        if (window.Hoa12StrictExam && window.Hoa12StrictExam.isActive()) {
          window.Hoa12StrictExam.persistSession();
        }
        if (state.exam.remainingSec !== null) {
          state.exam.remainingSec -= 1;
          const tStr = formatClock(state.exam.remainingSec);
          document.getElementById('exam-timer').textContent = tStr;
          const tm = document.getElementById('exam-timer-mobile');
          if (tm) tm.textContent = tStr;
          if (state.exam.remainingSec <= 0) submitExam();
        } else {
          const tStr = formatClock(state.exam.elapsedSec);
          document.getElementById('exam-timer').textContent = tStr;
          const tm = document.getElementById('exam-timer-mobile');
          if (tm) tm.textContent = tStr;
        }
      }, 1000);
    }

    function updateExamViewModeButtons() {
      const isScroll = state.examViewMode === 'scroll';
      const bS = document.getElementById('btn-exam-mode-single');
      const bV = document.getElementById('btn-exam-mode-scroll');
      const activeCls = 'exam-view-btn px-2.5 py-1 rounded-lg text-[11px] font-bold transition bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm';
      const idleCls = 'exam-view-btn px-2.5 py-1 rounded-lg text-[11px] font-bold transition text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white';
      if (bS) bS.className = isScroll ? idleCls : activeCls;
      if (bV) bV.className = isScroll ? activeCls : idleCls;
      const navRow = document.getElementById('exam-nav-row');
      if (navRow) navRow.classList.toggle('hidden', isScroll);
      const clearHlBtn = document.getElementById('btn-hl-clear-q');
      if (clearHlBtn) {
        const sp = clearHlBtn.querySelector('span');
        if (sp) sp.textContent = isScroll ? 'Xóa hết nét tô' : 'Xóa câu này';
      }
    }

    function setExamViewMode(mode) {
      state.examViewMode = mode === 'scroll' ? 'scroll' : 'single';
      try { localStorage.setItem('hoa12_exam_view_mode', state.examViewMode); } catch (_) {}
      updateExamViewModeButtons();
      if (state.exam) renderExamQuestion();
    }

    function getExamAnswerState(ex, i) {
      const it = ex.items[i];
      const val = ex.answers[i];
      if (!it || val === undefined || val === null) return { status: 'empty', filled: 0, total: 1 };
      if (it.q.type === 'tf') {
        const total = (it.q.statements && it.q.statements.length) || 4;
        const filled = Array.isArray(val) ? val.filter(v => v === true || v === false).length : 0;
        if (filled === 0) return { status: 'empty', filled: 0, total };
        if (filled >= total) return { status: 'done', filled, total };
        return { status: 'partial', filled, total };
      }
      const ok = String(val).trim() !== '';
      return { status: ok ? 'done' : 'empty', filled: ok ? 1 : 0, total: 1 };
    }

    function renderQuestionStatusBadgeHtml(st) {
      if (st.status === 'done') {
        return `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500 text-white shadow-[0_0_8px_rgba(16,185,129,0.45)]"><span class="w-1.5 h-1.5 rounded-full bg-white"></span>Đã làm</span>`;
      }
      if (st.status === 'partial') {
        return `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-400 text-slate-950"><span class="w-1.5 h-1.5 rounded-full bg-amber-900"></span>Đã chọn ${st.filled}/${st.total} ý</span>`;
      }
      return `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500">Chưa làm</span>`;
    }

    function syncQuestionCardStatusUI(qIdx) {
      const ex = state.exam;
      if (!ex) return;
      const st = getExamAnswerState(ex, qIdx);
      const badgeHost = document.querySelector(`[data-ex-status-badge="${qIdx}"]`);
      if (badgeHost) badgeHost.innerHTML = renderQuestionStatusBadgeHtml(st);
      const numBadge = document.querySelector(`[data-ex-num-badge="${qIdx}"]`);
      if (numBadge) {
        numBadge.className = st.status === 'done'
          ? 'px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold shadow-[0_0_8px_rgba(16,185,129,0.4)] transition'
          : st.status === 'partial'
            ? 'px-2.5 py-1 rounded-lg bg-amber-500 text-white text-xs font-bold transition'
            : 'px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-bold transition';
      }
      const itemBox = document.getElementById(`exam-q-item-${qIdx}`);
      if (itemBox && state.examViewMode === 'scroll') {
        itemBox.classList.toggle('exam-q-done', st.status === 'done');
        itemBox.classList.toggle('exam-q-partial', st.status === 'partial');
      }
    }

    function updateExamStatusAndPalette() {
      const ex = state.exam;
      if (!ex) return;
      const isScroll = state.examViewMode === 'scroll';
      const item = ex.items[ex.idx] || ex.items[0];
      const { q, part } = item;
      const timerText = ex.remainingSec !== null ? formatClock(ex.remainingSec) : formatClock(ex.elapsedSec);
      document.getElementById('exam-section-pill').textContent = isScroll
        ? `Cả đề (${ex.items.length} câu) • Cuộn dọc`
        : `Câu ${ex.idx + 1}/${ex.items.length} • Phần ${part} • Lớp ${q.grade}`;
      document.getElementById('exam-timer').textContent = timerText;
      const tm = document.getElementById('exam-timer-mobile');
      if (tm) tm.textContent = timerText;
      const pm = document.getElementById('exam-progress-mobile');
      if (pm) pm.textContent = isScroll ? `Cả đề (${ex.items.length} câu)` : `Câu ${ex.idx + 1}/${ex.items.length} • Phần ${part}`;

      let ansCount = 0;
      const states = ex.items.map((_, i) => {
        const st = getExamAnswerState(ex, i);
        if (st.status === 'done') ansCount += 1;
        return st;
      });
      document.getElementById('exam-answered-count').textContent = `${ansCount}/${ex.items.length}`;
      const am = document.getElementById('exam-answered-mobile');
      if (am) am.textContent = `Đã làm ${ansCount}/${ex.items.length}`;

      const palette = document.getElementById('exam-palette');
      palette.innerHTML = ex.items.map((it, i) => {
        const st = states[i];
        const cur = i === ex.idx;
        let colorCls = 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-400';
        if (st.status === 'done') {
          colorCls = 'bg-emerald-500 text-white border-emerald-600 shadow-[0_0_8px_rgba(16,185,129,0.45)]';
        } else if (st.status === 'partial') {
          colorCls = 'bg-amber-400 text-slate-950 border-amber-500 shadow-[0_0_6px_rgba(245,158,11,0.35)]';
        } else if (cur) {
          colorCls = 'bg-blue-600 text-white border-blue-600';
        }
        const curRing = cur ? ' ring-2 ring-blue-500 ring-offset-1 dark:ring-offset-slate-900 scale-[1.04]' : '';
        const dot = st.status === 'done'
          ? '<span class="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-white border-2 border-emerald-600"></span>'
          : st.status === 'partial'
            ? '<span class="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-white border-2 border-amber-500"></span>'
            : '';
        return `<button type="button" data-ex-jump="${i}" class="relative h-9 rounded-lg text-xs font-bold border transition ${colorCls}${curRing}">${i + 1}${dot}</button>`;
      }).join('');
      palette.querySelectorAll('[data-ex-jump]').forEach(b => {
        b.addEventListener('click', () => {
          recordExamTime();
          ex.idx = Number(b.dataset.exJump);
          if (state.examViewMode === 'scroll') {
            updateExamStatusAndPalette();
            const target = document.getElementById(`exam-q-item-${ex.idx}`);
            if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          } else {
            renderExamQuestion();
            if (window.innerWidth < 1024) {
              const c = document.getElementById('exam-question-card');
              if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          }
        });
      });
    }

    function buildExamQuestionBlockHtml(ex, qIdx, includeBanner) {
      const item = ex.items[qIdx];
      const { q, displayOptions } = item;
      const curAns = ex.answers[qIdx];
      let inputHtml = '';
      if (q.type === 'mcq') {
        const opts = displayOptions || q.options;
        inputHtml = `<div class="${mcqGridClass(opts)} mt-4">` +
          opts.map(op => {
            const letter = op.trim()[0];
            const sel = curAns === letter;
            return `<button type="button" data-ex-q="${qIdx}" data-ex-mcq="${letter}" class="text-left px-4 py-3 rounded-xl border text-sm transition chem break-words overflow-hidden flex items-baseline ${sel ? 'bg-blue-600 text-white border-blue-600 font-semibold' : 'border-slate-200 dark:border-slate-700 hover:border-blue-400'}"><span class="hl-zone flex items-baseline w-full" data-hl-q="${qIdx}" data-hl-zone="mcq-${letter}">${formatExamOption(op)}</span></button>`;
          }).join('') + `</div>`;
      } else if (q.type === 'tf') {
        const arr = Array.isArray(curAns) ? curAns : [];
        inputHtml = `<div class="space-y-2.5 mt-4">` +
          q.statements.map((st, sIdx) => `
            <div class="p-3 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div class="text-sm chem hl-zone" data-hl-q="${qIdx}" data-hl-zone="tf-${sIdx}"><strong>${st.label})</strong> ${renderChemArrows(st.text)}</div>
              <div class="flex gap-1.5 shrink-0">
                <button type="button" data-ex-q="${qIdx}" data-ex-tf="${sIdx}:true" class="px-3 py-1.5 rounded-lg text-xs font-bold border ${arr[sIdx] === true ? 'bg-emerald-600 text-white border-emerald-600' : 'border-slate-300 dark:border-slate-600'}">Đúng</button>
                <button type="button" data-ex-q="${qIdx}" data-ex-tf="${sIdx}:false" class="px-3 py-1.5 rounded-lg text-xs font-bold border ${arr[sIdx] === false ? 'bg-rose-600 text-white border-rose-600' : 'border-slate-300 dark:border-slate-600'}">Sai</button>
              </div>
            </div>`).join('') + `</div>`;
      } else {
        inputHtml = `<div class="mt-4">
          <input type="text" ${state.examViewMode === 'single' ? 'id="ex-sa-inp"' : ''} data-ex-q="${qIdx}" data-ex-sa="1" value="${escapeHtml(curAns || '')}" placeholder="Nhập đáp số${q.unit ? ' (' + q.unit + ')' : ''}..." class="w-full sm:w-64 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>`;
      }

      const bannerHtml = includeBanner ? getExamSectionBanner({ items: ex.items, idx: qIdx }) : '';
      const qSt = getExamAnswerState(ex, qIdx);
      const numCls = qSt.status === 'done'
        ? 'px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold shadow-[0_0_8px_rgba(16,185,129,0.4)] transition'
        : qSt.status === 'partial'
          ? 'px-2.5 py-1 rounded-lg bg-amber-500 text-white text-xs font-bold transition'
          : 'px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-bold transition';
      const scrollStatusCls = state.examViewMode === 'scroll'
        ? `scroll-mt-32 pb-6 border-b border-slate-200 dark:border-slate-800 last:border-b-0 last:pb-0 pl-3 border-l-4 border-l-transparent rounded-l-sm transition-colors ${qSt.status === 'done' ? 'exam-q-done' : qSt.status === 'partial' ? 'exam-q-partial' : ''}`
        : '';
      return `
        <div id="exam-q-item-${qIdx}" class="${scrollStatusCls}">
          ${bannerHtml}
          <div class="flex items-start justify-between gap-2 mb-3 flex-wrap">
            <div class="flex items-center gap-2 flex-wrap">
              <span data-ex-num-badge="${qIdx}" class="${numCls}">Câu ${qIdx + 1}</span>
              <span data-ex-status-badge="${qIdx}">${renderQuestionStatusBadgeHtml(qSt)}</span>
              ${gradeBadge(q.grade)}
              ${typeBadge(q.type)}
              <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">${normLevel(q.level)}</span>
            </div>
            <span class="text-xs text-slate-400">${q.chapter}</span>
          </div>
          <div class="q-stem hl-zone text-[14px] sm:text-[15.5px] leading-relaxed chem" data-hl-q="${qIdx}" data-hl-zone="stem">${formatExamStem(q.stem, q.traps, false)}</div>
          ${q.image ? `<div class="exam-fig-wrap"><img src="${q.image}" loading="lazy" decoding="async" data-zoom-src="${q.image}" data-zoom-cap="${escapeHtml(q.chapter)}" class="diagram-thumb max-h-72 w-auto max-w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white p-1.5 object-contain" alt="Sơ đồ" /><p class="text-[11px] text-slate-400 mt-1 flex items-center gap-1"><i data-lucide="zoom-in" class="w-3 h-3"></i>Nhấn vào hình để phóng to</p></div>` : ''}
          ${inputHtml}
        </div>
      `;
    }

    function renderExamQuestion() {
      const ex = state.exam;
      if (!ex) return;
      if (window.Hoa12StrictExam && window.Hoa12StrictExam.isActive()) {
        window.Hoa12StrictExam.persistSession();
      }
      updateExamViewModeButtons();
      updateExamStatusAndPalette();

      const card = document.getElementById('exam-question-card');
      const isScroll = state.examViewMode === 'scroll';

      if (isScroll) {
        let lastPart = null;
        const blocks = ex.items.map((it, i) => {
          const showBanner = it.part !== lastPart;
          lastPart = it.part;
          return buildExamQuestionBlockHtml(ex, i, showBanner);
        }).join('');
        card.innerHTML = `<div class="space-y-6">${blocks}</div>
          <div class="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 flex justify-center">
            <button type="button" id="btn-submit-exam-bottom" class="w-full sm:w-auto px-8 min-h-[46px] py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md transition inline-flex items-center justify-center gap-2">
              <i data-lucide="send" class="w-4 h-4"></i>Nộp bài &amp; Chấm điểm
            </button>
          </div>`;
        card.querySelector('#btn-submit-exam-bottom')?.addEventListener('click', () => {
          document.getElementById('btn-submit-exam')?.click();
        });
      } else {
        card.innerHTML = buildExamQuestionBlockHtml(ex, ex.idx, true);
      }

      card.querySelectorAll('[data-zoom-src]').forEach(z => {
        z.addEventListener('click', () => openLightbox(z.dataset.zoomSrc, z.dataset.zoomCap));
      });

      if (window.Hoa12Highlighter) window.Hoa12Highlighter.restoreForQuestion(card, ex.idx);

      card.querySelectorAll('[data-ex-mcq]').forEach(b => {
        b.addEventListener('click', () => {
          if (window.Hoa12Highlighter && window.Hoa12Highlighter.consumeRecentDrag()) return;
          const sel = window.getSelection ? window.getSelection() : null;
          if (window.Hoa12Highlighter && window.Hoa12Highlighter.isEnabled() && sel && !sel.isCollapsed) return;
          const qIdx = Number(b.dataset.exQ);
          ex.idx = qIdx;
          ex.answers[qIdx] = b.dataset.exMcq;
          if (state.examViewMode === 'scroll') {
            const container = document.getElementById(`exam-q-item-${qIdx}`);
            if (container) {
              container.querySelectorAll('[data-ex-mcq]').forEach(btn => {
                const on = btn.dataset.exMcq === ex.answers[qIdx];
                btn.classList.toggle('bg-blue-600', on);
                btn.classList.toggle('text-white', on);
                btn.classList.toggle('border-blue-600', on);
                btn.classList.toggle('font-semibold', on);
                btn.classList.toggle('border-slate-200', !on);
                btn.classList.toggle('dark:border-slate-700', !on);
              });
            }
            syncQuestionCardStatusUI(qIdx);
            updateExamStatusAndPalette();
            if (window.Hoa12StrictExam && window.Hoa12StrictExam.isActive()) window.Hoa12StrictExam.persistSession();
          } else {
            renderExamQuestion();
          }
        });
      });

      card.querySelectorAll('[data-ex-tf]').forEach(b => {
        b.addEventListener('click', () => {
          const qIdx = Number(b.dataset.exQ);
          const [sIdxStr, v] = b.dataset.exTf.split(':');
          const sIdx = Number(sIdxStr);
          ex.idx = qIdx;
          if (!Array.isArray(ex.answers[qIdx])) ex.answers[qIdx] = [null, null, null, null];
          ex.answers[qIdx][sIdx] = (v === 'true');
          if (state.examViewMode === 'scroll') {
            const container = document.getElementById(`exam-q-item-${qIdx}`);
            if (container) {
              const btnTrue = container.querySelector(`[data-ex-tf="${sIdx}:true"]`);
              const btnFalse = container.querySelector(`[data-ex-tf="${sIdx}:false"]`);
              const cur = ex.answers[qIdx][sIdx];
              if (btnTrue) {
                btnTrue.className = `px-3 py-1.5 rounded-lg text-xs font-bold border ${cur === true ? 'bg-emerald-600 text-white border-emerald-600' : 'border-slate-300 dark:border-slate-600'}`;
              }
              if (btnFalse) {
                btnFalse.className = `px-3 py-1.5 rounded-lg text-xs font-bold border ${cur === false ? 'bg-rose-600 text-white border-rose-600' : 'border-slate-300 dark:border-slate-600'}`;
              }
            }
            syncQuestionCardStatusUI(qIdx);
            updateExamStatusAndPalette();
            if (window.Hoa12StrictExam && window.Hoa12StrictExam.isActive()) window.Hoa12StrictExam.persistSession();
          } else {
            renderExamQuestion();
          }
        });
      });

      card.querySelectorAll('[data-ex-sa]').forEach(saInp => {
        saInp.addEventListener('input', () => {
          const qIdx = Number(saInp.dataset.exQ);
          ex.idx = qIdx;
          ex.answers[qIdx] = saInp.value;
          syncQuestionCardStatusUI(qIdx);
          updateExamStatusAndPalette();
        });
      });

      card.querySelectorAll('table').forEach(tbl => {
        if (!tbl.closest('.table-wrap')) {
          const wrap = document.createElement('div');
          wrap.className = 'table-wrap';
          tbl.parentNode.insertBefore(wrap, tbl);
          wrap.appendChild(tbl);
        }
      });
      document.getElementById('btn-exam-prev').disabled = ex.idx === 0;
      document.getElementById('btn-exam-next').disabled = ex.idx === ex.items.length - 1;
      if (window.lucide) lucide.createIcons({ nodes: [card] });
    }

    function submitExam(autoReason) {
      if (!state.exam) return;
      const strictReason = (typeof autoReason === 'string' && autoReason.trim()) ? autoReason.trim() : '';
      if (window.Hoa12StrictExam) window.Hoa12StrictExam.stop();
      if (window.Hoa12Highlighter) window.Hoa12Highlighter.resetSession();
      recordExamTime();
      clearInterval(examTimerId);
      const ex = state.exam;
      const tfPts = [0, 0.1, 0.25, 0.5, 1.0];
      let score = 0, maxScore = 0;
      const partScores = { I: 0, II: 0, III: 0 };
      const partMax = { I: 0, II: 0, III: 0 };
      const partTimes = { I: [], II: [], III: [] };
      const details = [];

      ex.items.forEach((item, i) => {
        const { q, part, displayAnswer } = item;
        const expectedMcq = String(displayAnswer || q.answer || '').trim().toUpperCase();
        const ua = ex.answers[i];
        let pts = 0, mx = 0, ok = false;
        let recordedAns = ua;
        if (q.type === 'mcq') {
          mx = 0.25;
          const uaNorm = ua ? String(ua).trim().toUpperCase() : '';
          if (uaNorm && uaNorm === expectedMcq) { pts = 0.25; ok = true; }
          recordedAns = uaNorm ? mapExamChoiceToOriginal(item, uaNorm) : undefined;
        } else if (q.type === 'tf') {
          mx = 1.0;
          const cnt = q.statements.filter((st, k) => Array.isArray(ua) && ua[k] === st.ans).length;
          pts = tfPts[cnt];
          ok = (cnt === 4);
          recordedAns = Array.isArray(ua) ? [...ua] : null;
        } else {
          mx = 0.25;
          if (checkShortAnswer(q, ua)) { pts = 0.25; ok = true; }
          recordedAns = ua !== undefined && ua !== null ? String(ua) : '';
        }
        score += pts; maxScore += mx;
        partScores[part] += pts; partMax[part] += mx;
        partTimes[part].push(ex.times[i]);
        recordAnswer(q.id, ok, recordedAns);
        details.push({ i: i + 1, q, part, pts, mx, ok, t: ex.times[i] });
      });

      const slowest = [...details].sort((a, b) => b.t - a.t).slice(0, 3);
      const avg = arr => arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length) : 0;
      const scale10 = maxScore > 0 ? (score / maxScore) * 10 : 0;
      const totalSpent = ex.times.reduce((a, b) => a + b, 0);

      // Save exam history
      state.examHistory.unshift({
        date: new Date().toISOString(),
        presetLabel: ex.presetLabel,
        score: Number(score.toFixed(2)),
        maxScore: Number(maxScore.toFixed(2)),
        scale10: Number(scale10.toFixed(2)),
        p1: `${partScores.I.toFixed(2)}/${partMax.I.toFixed(2)}`,
        p2: `${partScores.II.toFixed(2)}/${partMax.II.toFixed(2)}`,
        p3: `${partScores.III.toFixed(2)}/${partMax.III.toFixed(2)}`,
        durationSec: Math.round(totalSpent)
      });
      if (state.examHistory.length > 30) state.examHistory = state.examHistory.slice(0, 30);
      saveState();
      renderExamHistory();
      renderWeaknessAnalytics();

      document.getElementById('exam-active').classList.add('hidden');
      document.getElementById('hero-stats')?.classList.remove('hidden');
      const thBadgeHtml = ex.preset === 'tinhhoa'
        ? (scale10 >= 9 ? '<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold bg-gradient-to-r from-amber-500 to-purple-600 text-white">🏆 Bậc Thầy Tinh Hoa</span>'
          : scale10 >= 8 ? '<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold bg-amber-500 text-white">⭐ Đạt Chuẩn Tinh Hoa</span>'
          : scale10 >= 6.5 ? '<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold bg-purple-600 text-white">🔥 Vượt Thử Thách Tinh Hoa</span>'
          : '<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">💪 Đang Rèn Bản Lĩnh Tinh Hoa</span>')
        : '';
      const isTinhHoaExam = ex.preset === 'tinhhoa' || /tinh\s*hoa/i.test(ex.presetLabel || '');
      const verdictObj = window.Hoa12Verdict ? window.Hoa12Verdict.getVerdict(scale10, isTinhHoaExam) : null;
      const verdictBannerHtml = (window.Hoa12Verdict && verdictObj) ? window.Hoa12Verdict.renderInlineBanner(verdictObj) : '';
      const verdictPayload = {
        scale10,
        score,
        maxScore,
        isTinhHoa: isTinhHoaExam,
        presetLabel: ex.presetLabel,
        durationText: formatClock(totalSpent)
      };

      const res = document.getElementById('exam-result');
      res.classList.remove('hidden');
      const strictNoticeHtml = strictReason
        ? `<div class="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs sm:text-sm font-semibold flex items-start gap-2"><span>🛡️</span><span>${escapeHtml(strictReason)}</span></div>`
        : '';
      res.innerHTML = `
        <div class="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 space-y-5">
          ${strictNoticeHtml}
          ${verdictBannerHtml}
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <div class="flex flex-wrap items-center gap-2"><h2 class="text-xl font-bold">Kết quả: ${escapeHtml(ex.presetLabel)}</h2>${thBadgeHtml}</div>
              <p class="text-xs text-slate-500 mt-0.5">Các câu làm sai đã tự động lưu vào <strong>Sổ tay câu sai</strong>. Tổng thời gian: <strong>${formatClock(totalSpent)}</strong>.</p>
            </div>
            <div class="text-left sm:text-right">
              <div class="text-3xl font-extrabold text-blue-600 dark:text-blue-400">${score.toFixed(2)} / ${maxScore.toFixed(2)} đ</div>
              <div class="text-xs font-semibold text-slate-500">Quy đổi thang 10: ${scale10.toFixed(2)} điểm</div>
            </div>
          </div>

          <div class="grid sm:grid-cols-3 gap-3">
            ${['I', 'II', 'III'].map(p => {
              const a = avg(partTimes[p]);
              return `<div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div class="text-xs text-slate-500 font-semibold">Phần ${p}: ${partScores[p].toFixed(2)} / ${partMax[p].toFixed(2)} đ</div>
                <div class="text-lg font-bold mt-1">${a.toFixed(0)} giây / câu</div>
              </div>`;
            }).join('')}
          </div>

          <div>
            <h3 class="text-sm font-bold mb-2 flex items-center gap-1.5 text-amber-600 dark:text-amber-400"><i data-lucide="clock" class="w-4 h-4"></i>3 câu tốn nhiều thời gian nhất</h3>
            <div class="space-y-2">
              ${slowest.map(d => `<div class="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 flex items-center justify-between text-xs sm:text-sm">
                <span><strong>Câu ${d.i} (P${d.part})</strong> — ${d.q.chapter} ${d.ok ? '✅' : '❌'}</span>
                <span class="font-bold font-mono">${d.t.toFixed(0)}s</span>
              </div>`).join('')}
            </div>
          </div>

          <div id="exam-result-map" class="p-4 rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 class="text-sm font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <i data-lucide="layout-grid" class="w-4 h-4 text-blue-600 dark:text-blue-400"></i>
                  Bảng số câu (bấm vào câu để nhảy tới ngay)
                </h3>
                <div class="flex flex-wrap items-center gap-3 mt-1 text-xs font-bold">
                  <span class="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                    <span class="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
                    Đúng: ${details.filter(d => d.ok).length}
                  </span>
                  <span class="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                    <span class="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span>
                    Sai: ${details.filter(d => !d.ok).length}
                  </span>
                </div>
              </div>
              <div class="inline-flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold">
                <button type="button" data-res-filter="all" class="px-2.5 py-1 rounded-lg bg-blue-600 text-white transition">Tất cả (${details.length})</button>
                <button type="button" data-res-filter="wrong" class="px-2.5 py-1 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition">Chỉ câu sai (${details.filter(d => !d.ok).length})</button>
              </div>
            </div>

            <div class="grid grid-cols-7 sm:grid-cols-10 md:grid-cols-14 gap-1.5">
              ${details.map(d => {
                const btnCls = d.ok
                  ? 'bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-600/30'
                  : 'bg-rose-500 hover:bg-rose-600 text-white border-rose-600/30';
                return `<button type="button" data-jump-res="${d.i}" title="Câu ${d.i} (Phần ${d.part}) — ${d.ok ? 'Đúng' : 'Sai'}" class="h-9 rounded-xl border text-xs font-extrabold shadow-xs transition active:scale-95 flex flex-col items-center justify-center leading-none ${btnCls}">
                  <span>${d.i}</span>
                  <span class="text-[8px] opacity-85 mt-0.5">P${d.part}</span>
                </button>`;
              }).join('')}
            </div>
          </div>

          <button id="btn-retry-exam" type="button" class="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm inline-flex items-center gap-2">
            <i data-lucide="rotate-ccw" class="w-4 h-4"></i>Trộn đề mới
          </button>
        </div>

        <div id="exam-result-cards" class="space-y-3">
          ${details.map(d => `<div id="exam-res-q-${d.i}" data-res-ok="${d.ok ? '1' : '0'}" class="scroll-mt-24 rounded-2xl transition-all duration-300">
            <div class="flex items-center justify-between px-1 pb-1">
              <span class="text-[11px] font-bold ${d.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}">
                ${d.ok ? `✓ Câu ${d.i} (Phần ${d.part}) — Đúng (+${d.pts.toFixed(2)}đ)` : `✗ Câu ${d.i} (Phần ${d.part}) — Chưa đúng (+${d.pts.toFixed(2)}/${d.mx.toFixed(2)}đ)`}
              </span>
              <button type="button" data-back-to-map class="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline">↑ Về bảng số câu</button>
            </div>
            ${renderQuestionCard(d.q, { displayNum: d.i })}
          </div>`).join('')}
        </div>
      `;
      document.getElementById('btn-retry-exam').addEventListener('click', () => {
        res.classList.add('hidden');
        document.getElementById('exam-lobby').classList.remove('hidden');
      });

      const applyResFilter = (mode) => {
        res.querySelectorAll('[data-res-filter]').forEach(b => {
          const active = b.dataset.resFilter === mode;
          if (active) {
            b.className = 'px-2.5 py-1 rounded-lg bg-blue-600 text-white transition';
          } else {
            b.className = b.dataset.resFilter === 'wrong'
              ? 'px-2.5 py-1 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition'
              : 'px-2.5 py-1 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition';
          }
        });
        res.querySelectorAll('#exam-result-cards > [data-res-ok]').forEach(wrap => {
          wrap.classList.toggle('hidden', mode === 'wrong' && wrap.dataset.resOk === '1');
        });
      };

      res.querySelectorAll('[data-res-filter]').forEach(btn => {
        btn.addEventListener('click', () => applyResFilter(btn.dataset.resFilter));
      });

      res.querySelectorAll('[data-jump-res]').forEach(btn => {
        btn.addEventListener('click', () => {
          const num = btn.dataset.jumpRes;
          const target = document.getElementById(`exam-res-q-${num}`);
          if (!target) return;
          if (target.classList.contains('hidden')) applyResFilter('all');
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          target.classList.add('ring-2', 'ring-blue-500', 'ring-offset-2', 'dark:ring-offset-slate-950');
          if (target.dataset.resOk === '0') {
            const solBox = target.querySelector('[data-sol-box]');
            if (solBox) solBox.classList.remove('hidden');
          }
          setTimeout(() => {
            target.classList.remove('ring-2', 'ring-blue-500', 'ring-offset-2', 'dark:ring-offset-slate-950');
          }, 1600);
        });
      });

      res.querySelectorAll('[data-back-to-map]').forEach(btn => {
        btn.addEventListener('click', () => {
          document.getElementById('exam-result-map')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      });
      document.getElementById('btn-replay-verdict')?.addEventListener('click', () => {
        if (window.Hoa12Verdict) window.Hoa12Verdict.showPopup(verdictPayload);
      });
      bindCardEvents(res);
      if (window.lucide) lucide.createIcons({ nodes: [res] });
      if (window.Hoa12Verdict) {
        window.Hoa12Verdict.showPopup(verdictPayload);
      }
    }

    // --- Custom Builder & Anti-repeat & History ---
    function getCustomFilteredPool() {
      const selCh = new Set(Array.from(document.querySelectorAll('#cb-chapters input:checked')).map(el => el.value));
      const selLv = new Set(Array.from(document.querySelectorAll('#cb-levels input:checked')).map(el => el.value));
      if (!selCh.size || !selLv.size) return [];
      const srcPool = document.getElementById('cb-source-pool')?.value || 'all';
      return state.questions.filter(q => {
        if (!selCh.has(q.chapter || 'Khác')) return false;
        if (!selLv.has(normLevel(q.level))) return false;
        if (srcPool === 'unseen' && state.seenMap[q.id]) return false;
        if (srcPool === 'wrong' && !state.wrongIds.includes(q.id)) return false;
        if (srcPool === 'bookmark' && !state.bookmarks.includes(q.id)) return false;
        return true;
      });
    }

    function syncCustomTimeSuggestion(forceApply = false) {
      const cP1 = Math.max(0, Math.min(40, Number(document.getElementById('cb-p1')?.value || 0)));
      const cP2 = Math.max(0, Math.min(12, Number(document.getElementById('cb-p2')?.value || 0)));
      const cP3 = Math.max(0, Math.min(20, Number(document.getElementById('cb-p3')?.value || 0)));
      const minVdc = Math.max(1, Math.min(15, Number(document.getElementById('cb-min-vdc')?.value || 2)));
      const sug = calcSuggestedMinutes(cP1, cP2, cP3, minVdc);
      const btnSug = document.getElementById('btn-cb-suggest-time');
      if (btnSug) btnSug.textContent = `Đề xuất: ${sug}p`;
      const autoEl = document.getElementById('cb-auto-time');
      const minsEl = document.getElementById('cb-mins');
      if (minsEl && (forceApply || (autoEl && autoEl.checked))) {
        minsEl.value = sug;
      }
      return sug;
    }

    function updateCustomPreviewCount() {
      const el = document.getElementById('cb-preview-count');
      const planEl = document.getElementById('cb-preview-plan');
      if (!el) return;
      const selChCount = document.querySelectorAll('#cb-chapters input:checked').length;
      const selLvCount = document.querySelectorAll('#cb-levels input:checked').length;
      if (!selChCount) {
        el.innerHTML = '<span class="text-amber-600 dark:text-amber-400 font-semibold">Vui lòng chọn ít nhất 1 chuyên đề để tạo đề.</span>';
        if (planEl) planEl.textContent = '';
        return;
      }
      if (!selLvCount) {
        el.innerHTML = '<span class="text-amber-600 dark:text-amber-400 font-semibold">Vui lòng chọn ít nhất 1 mức độ.</span>';
        if (planEl) planEl.textContent = '';
        return;
      }
      const pool = getCustomFilteredPool();
      const c1 = pool.filter(q => q.type === 'mcq').length;
      const c2 = pool.filter(q => q.type === 'tf').length;
      const c3 = pool.filter(q => q.type === 'sa').length;
      const vdcCnt = pool.filter(isVdc).length;
      el.innerHTML = `Kho khớp bộ lọc: <strong>${pool.length} câu</strong> (${c1} TN • ${c2} Đ/S • ${c3} TLN • <span class="text-amber-600 dark:text-amber-400 font-semibold">${vdcCnt} VDC</span>)`;

      if (planEl) {
        const r1 = Math.max(0, Math.min(40, Number(document.getElementById('cb-p1')?.value || 0)));
        const r2 = Math.max(0, Math.min(12, Number(document.getElementById('cb-p2')?.value || 0)));
        const r3 = Math.max(0, Math.min(20, Number(document.getElementById('cb-p3')?.value || 0)));
        const tot = r1 + r2 + r3;
        const mins = Math.max(0, Number(document.getElementById('cb-mins')?.value || 0));
        const minVdc = tot > 0 ? Math.max(1, Math.min(tot, Number(document.getElementById('cb-min-vdc')?.value || 2))) : 0;
        const timeStr = mins > 0 ? `${mins} phút` : 'Không giới hạn';
        planEl.textContent = `Đề dự kiến: ${tot} câu • ${timeStr} • ≥ ${minVdc} VDC`;
      }
    }

    function applyQuickTopicConfig() {
      const qInput = document.getElementById('cb-quick-topic');
      const tInput = document.getElementById('cb-quick-total');
      const rawQuery = (qInput?.value || '').trim();
      const normQuery = stripAccents(rawQuery);
      const totalReq = Math.max(4, Math.min(60, Number(tInput?.value || 15)));

      const checkboxes = Array.from(document.querySelectorAll('#cb-chapters input[type="checkbox"]'));
      let matchedBoxes = [];
      if (!normQuery) {
        matchedBoxes = checkboxes;
      } else {
        matchedBoxes = checkboxes.filter(cb => stripAccents(cb.value).includes(normQuery));
      }

      if (!matchedBoxes.length) {
        toast(`Không tìm thấy chuyên đề khớp "${rawQuery}". Hãy thử từ khóa ngắn hơn (VD: Điện phân, Ester, Pin...).`);
        return;
      }

      // Chọn đúng các chuyên đề khớp & bật đủ mức độ
      const matchedSet = new Set(matchedBoxes.map(cb => cb.value));
      checkboxes.forEach(cb => { cb.checked = matchedSet.has(cb.value); });
      document.querySelectorAll('#cb-levels input[type="checkbox"]').forEach(cb => { cb.checked = true; });

      // Đếm câu khả dụng theo từng dạng trong nhóm chuyên đề vừa chọn
      const pool = getCustomFilteredPool();
      const avail1 = pool.filter(q => q.type === 'mcq').length;
      const avail2 = pool.filter(q => q.type === 'tf').length;
      const avail3 = pool.filter(q => q.type === 'sa').length;
      const maxTotal = Math.min(totalReq, avail1 + avail2 + avail3);

      // Chia tỷ lệ hợp lý (ưu tiên ~55% TN, 18% Đ/S, 27% TLN nếu đều có sẵn)
      let p1 = Math.min(avail1, Math.round(maxTotal * 0.55));
      let p2 = Math.min(avail2, Math.max(avail2 > 0 ? 1 : 0, Math.round(maxTotal * 0.18)));
      let p3 = Math.min(avail3, Math.max(avail3 > 0 ? 1 : 0, maxTotal - p1 - p2));

      // Bù nếu còn thiếu so với maxTotal
      let rem = maxTotal - (p1 + p2 + p3);
      if (rem > 0 && p1 < avail1) { const add = Math.min(rem, avail1 - p1); p1 += add; rem -= add; }
      if (rem > 0 && p3 < avail3) { const add = Math.min(rem, avail3 - p3); p3 += add; rem -= add; }
      if (rem > 0 && p2 < avail2) { const add = Math.min(rem, avail2 - p2); p2 += add; rem -= add; }
      // Cắt nếu lỡ vượt maxTotal
      while (p1 + p2 + p3 > maxTotal) {
        if (p1 > 0) p1--;
        else if (p3 > 0) p3--;
        else if (p2 > 0) p2--;
        else break;
      }

      const minVdc = Math.max(1, Math.min(p1 + p2 + p3, Math.min(6, Math.max(2, Math.round((p1 + p2 + p3) * 0.2)))));
      document.getElementById('cb-p1').value = p1;
      document.getElementById('cb-p2').value = p2;
      document.getElementById('cb-p3').value = p3;
      document.getElementById('cb-min-vdc').value = minVdc;
      const autoEl = document.getElementById('cb-auto-time');
      if (autoEl) autoEl.checked = true;
      const sugMins = syncCustomTimeSuggestion(true);
      updateCustomPreviewCount();

      const topicDesc = rawQuery ? `"${rawQuery}" (${matchedBoxes.length} chuyên đề)` : 'tất cả chuyên đề';
      toast(`Đã cấu hình ${topicDesc}: ${p1} TN • ${p2} Đ/S • ${p3} TLN (≥ ${minVdc} VDC) — ${sugMins} phút`);
    }

    function populateCustomBuilderChapters() {
      const wrap = document.getElementById('cb-chapters');
      if (!wrap) return;
      const stats = {};
      state.questions.forEach(q => {
        const ch = q.chapter || 'Khác';
        if (!stats[ch]) stats[ch] = { total: 0, vdc: 0 };
        stats[ch].total += 1;
        if (isVdc(q)) stats[ch].vdc += 1;
      });
      const chapters = Object.keys(stats).sort((a, b) => chapterOrderRank(a) - chapterOrderRank(b));
      wrap.innerHTML = chapters.map(ch => {
        const s = stats[ch];
        const vdcTag = s.vdc > 0 ? ` <span class="text-[10px] text-amber-600 dark:text-amber-400">• ${s.vdc} VDC</span>` : '';
        return `<label class="builder-chip" data-ch-name="${escapeHtml(stripAccents(ch))}"><input type="checkbox" value="${escapeHtml(ch)}" checked /><span>${escapeHtml(ch)} <span class="opacity-60">(${s.total})</span>${vdcTag}</span></label>`;
      }).join('');
      wrap.querySelectorAll('input').forEach(inp => inp.addEventListener('change', updateCustomPreviewCount));

      const dl = document.getElementById('cb-topic-suggestions');
      if (dl) {
        dl.innerHTML = chapters.map(ch => `<option value="${escapeHtml(ch)}"></option>`).join('');
      }
      syncCustomTimeSuggestion(false);
      updateCustomPreviewCount();
    }

    function updateAntiRepeatBadge() {
      const cb = document.getElementById('opt-anti-repeat');
      if (cb) cb.checked = !!state.antiRepeat;
      const seenCount = Object.keys(state.seenMap).length;
      const total = state.questions.length;
      const b = document.getElementById('anti-repeat-badge');
      if (b) {
        if (state.antiRepeat) {
          b.textContent = `Đang bật • đã gặp ${seenCount}/${total} câu`;
          b.className = 'text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-full';
        } else {
          b.textContent = seenCount > 0 ? `Đang tắt • lưu ${seenCount} câu` : 'Chống lặp: Đang tắt';
          b.className = 'text-[11px] font-semibold text-slate-600 dark:text-slate-300 bg-slate-200/70 dark:bg-slate-700/70 px-2.5 py-1 rounded-full';
        }
      }
      const btnTop = document.getElementById('btn-reset-seen');
      if (btnTop) btnTop.textContent = `Xóa lịch sử chống lặp (${seenCount})`;
      const btnInline = document.getElementById('btn-clear-seen-inline');
      if (btnInline) {
        btnInline.textContent = `Xóa (${seenCount})`;
        btnInline.classList.toggle('opacity-50', seenCount === 0);
      }
    }

    function renderExamHistory() {
      const card = document.getElementById('exam-history-card');
      const list = document.getElementById('exam-history-list');
      if (!card || !list) return;
      if (!state.examHistory.length) {
        card.classList.add('hidden');
        return;
      }
      card.classList.remove('hidden');
      list.innerHTML = state.examHistory.map((h, idx) => {
        const dt = new Date(h.date);
        const dateStr = `${String(dt.getDate()).padStart(2,'0')}/${String(dt.getMonth()+1).padStart(2,'0')} ${String(dt.getHours()).padStart(2,'0')}:${String(dt.getMinutes()).padStart(2,'0')}`;
        const color = h.scale10 >= 8 ? 'text-emerald-600 dark:text-emerald-400' : h.scale10 >= 6 ? 'text-blue-600 dark:text-blue-400' : 'text-rose-600 dark:text-rose-400';
        return `<div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div>
            <div class="font-bold">${escapeHtml(h.presetLabel)} <span class="font-normal text-slate-400 ml-1">${dateStr}</span></div>
            <div class="text-slate-500 mt-0.5">P1: ${h.p1} • P2: ${h.p2} • P3: ${h.p3} • TG: ${formatClock(h.durationSec)}</div>
          </div>
          <div class="flex items-center gap-2.5">
            <div class="text-right font-extrabold text-sm ${color}">${Number(h.scale10).toFixed(2)} đ</div>
            <button type="button" data-del-history="${idx}" title="Xóa lần thi này" class="p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition">✕</button>
          </div>
        </div>`;
      }).join('');
      list.querySelectorAll('[data-del-history]').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.delHistory);
          if (idx >= 0 && idx < state.examHistory.length) {
            state.examHistory.splice(idx, 1);
            saveState();
            renderExamHistory();
            toast('Đã xóa 1 mục khỏi lịch sử thi.');
          }
        });
      });
    }

    // --- Chapter Weakness Analytics ---
    function renderWeaknessAnalytics() {
      const card = document.getElementById('chapter-weakness-card');
      const wrap = document.getElementById('chapter-weakness-bars');
      const btn = document.getElementById('btn-practice-weakest');
      if (!card || !wrap) return;

      const stats = {};
      state.questions.forEach(q => {
        const rec = state.answered[q.id];
        if (!rec) return;
        const ch = q.chapter || 'Khác';
        if (!stats[ch]) stats[ch] = { ok: 0, total: 0 };
        stats[ch].total += 1;
        if (rec.correct) stats[ch].ok += 1;
      });
      const rows = Object.entries(stats).map(([ch, v]) => ({
        ch, ok: v.ok, total: v.total, pct: Math.round((v.ok / v.total) * 100)
      })).sort((a, b) => a.pct - b.pct || b.total - a.total);

      if (!rows.length) {
        card.classList.add('hidden');
        return;
      }
      card.classList.remove('hidden');
      const weakest = rows[0];
      if (btn) {
        btn.onclick = () => {
          const sel = document.getElementById('filter-chapter');
          if (sel) { sel.value = weakest.ch; renderChapters(); }
          toast(`Đã lọc chuyên đề yếu nhất: ${weakest.ch} (${weakest.pct}%)`);
        };
      }
      wrap.innerHTML = rows.slice(0, 9).map(r => {
        const barColor = r.pct < 50 ? 'bg-rose-500' : r.pct < 75 ? 'bg-amber-500' : 'bg-emerald-500';
        const txtColor = r.pct < 50 ? 'text-rose-600 dark:text-rose-400' : r.pct < 75 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400';
        return `<button type="button" data-weak-ch="${escapeHtml(r.ch)}" class="text-left p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 hover:border-blue-400 transition">
          <div class="flex items-center justify-between gap-2 text-xs mb-1.5">
            <span class="font-semibold truncate">${escapeHtml(r.ch)}</span>
            <span class="font-bold shrink-0 ${txtColor}">${r.pct}% (${r.ok}/${r.total})</span>
          </div>
          <div class="weak-bar-track"><div class="weak-bar-fill ${barColor}" style="width:${r.pct}%"></div></div>
        </button>`;
      }).join('');
      wrap.querySelectorAll('[data-weak-ch]').forEach(el => {
        el.addEventListener('click', () => {
          const sel = document.getElementById('filter-chapter');
          if (sel) { sel.value = el.dataset.weakCh; renderChapters(); }
        });
      });
    }

    // =========================================================================
    // TAB SWITCHING & INIT
    // =========================================================================
    const PAGE_LIMIT = { chapters: 25, basic: 25, theory: 25, vdc: 25, notebook: 30 };
    const PAGE_SIZE = 25;
    let theorySubFilter = 'all';
    let chapterKindFilter = 'all';
    let activeBankFilter = null;
    let chapterExamPreset = 'standard50';
    let specialMathCat = 'all';
    let specialMathOpen = false;
    let mathMethods = [];
    let formulaSubTab = 'methods';
    let mathMethodCat = 'all';
    const expandedMathMethods = new Set(['mm-01-ester-lipid']);

    function renderPaginatedList(el, list, key, cardOpts = {}) {
      const limit = PAGE_LIMIT[key] || 25;
      const shown = list.slice(0, limit);
      const html = shown.map(q => renderQuestionCard(q, cardOpts)).join('')
        .replace(/<img(?![^>]*loading=)/g, '<img loading="lazy" decoding="async"');
      const moreBtn = list.length > limit
        ? `<div class="pt-2 text-center"><button type="button" data-load-more="${key}" class="px-5 py-2.5 rounded-xl text-sm font-semibold bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:border-blue-500 hover:text-blue-600 transition shadow-sm">Xem thêm ${Math.min(PAGE_SIZE, list.length - limit)} câu (đang hiện ${shown.length}/${list.length})</button></div>`
        : (list.length > 0 ? `<p class="text-center text-xs text-slate-400 pt-2">Đã hiển thị tất cả ${list.length} câu</p>` : '');
      el.innerHTML = (list.length ? html + moreBtn : '<div class="bg-white dark:bg-slate-900 rounded-2xl p-8 text-center text-slate-400 border border-dashed border-slate-300 dark:border-slate-700">Không có câu hỏi phù hợp bộ lọc này.</div>');
      bindCardEvents(el);
      const lm = el.querySelector(`[data-load-more="${key}"]`);
      if (lm) {
        lm.addEventListener('click', () => {
          PAGE_LIMIT[key] = limit + PAGE_SIZE;
          renderPaginatedList(el, list, key, cardOpts);
          if (window.lucide) lucide.createIcons({ nodes: [el] });
        });
      }
      if (window.lucide) lucide.createIcons({ nodes: [el] });
    }

    const PRACTICE_MODES = ['chapters', 'basic', 'theory', 'vdc'];
    state.practiceMode = 'chapters';

    function switchTab(tab) {
      if (tab !== 'exam' && window.Hoa12StrictExam && window.Hoa12StrictExam.isActive()) {
        toast('🛡️ Đang trong Chế độ thi nghiêm túc — hãy nộp bài trước khi rời khỏi phòng thi!');
        return;
      }
      let targetView = tab;
      let topTab = tab;
      if (tab === 'practice') {
        targetView = state.practiceMode || 'chapters';
        topTab = 'practice';
      } else if (PRACTICE_MODES.includes(tab)) {
        state.practiceMode = tab;
        targetView = tab;
        topTab = 'practice';
      }
      state.activeTab = targetView;

      document.querySelectorAll('.tab-btn').forEach(b => {
        const isAct = b.dataset.tab === topTab;
        b.classList.toggle('active', isAct);
        b.setAttribute('aria-selected', isAct ? 'true' : 'false');
      });

      const pBar = document.getElementById('practice-mode-bar');
      if (pBar) pBar.classList.toggle('hidden', topTab !== 'practice');
      document.querySelectorAll('[data-practice-mode]').forEach(p => {
        p.classList.toggle('active', p.dataset.practiceMode === state.practiceMode);
      });

      ['chapters', 'basic', 'theory', 'vdc', 'exam', 'formulas', 'notebook', 'study', 'community'].forEach(t => {
        const sec = document.getElementById(`view-${t}`);
        if (sec) sec.classList.toggle('hidden', t !== targetView);
      });

      // Keep hero-stats visible outside active exam
      const examAct = document.getElementById('exam-active');
      const isDoingExam = targetView === 'exam' && examAct && !examAct.classList.contains('hidden');
      document.getElementById('hero-stats')?.classList.toggle('hidden', isDoingExam);

      if (targetView === 'exam') {
        updateTinhHoaPoolBadge();
        renderBankLibrary();
      }
      // Let browser paint active blue highlight FIRST so tap feels instant!
      requestAnimationFrame(() => renderCurrentTab());
    }

    function renderCurrentTab() {
      if (state.activeTab === 'chapters') renderChapters();
      else if (state.activeTab === 'basic') renderBasicTheory();
      else if (state.activeTab === 'theory') renderTheory();
      else if (state.activeTab === 'vdc') renderVDC();
      else if (state.activeTab === 'notebook') renderNotebook();
      else if (state.activeTab === 'study') window.Hoa12StudyPlan?.onTabOpen();
      else if (state.activeTab === 'community') window.Hoa12Community?.onTabOpen();
    }

    let bankLibraryGroup = 'all';
    let bankLibraryLimit = 6;

    function updateTinhHoaPoolBadge() {
      const el = document.getElementById('tinhhoa-pool-badge');
      if (!el) return;
      const vdcCount = state.questions.filter(isVdc).length;
      const vdCount = state.questions.filter(q => !isVdc(q) && ['Vận dụng', 'VD'].includes(normLevel(q.level))).length;
      el.textContent = `Kho sẵn sàng: ${vdcCount} VDC • ${vdCount} Vận dụng`;
    }

    function matchBankGroup(bank, groupKey) {
      if (groupKey === 'all') return true;
      const g = (bank.group || '').toLowerCase();
      const id = (bank.id || '').toLowerCase();
      if (groupKey === 'exam') return g.includes('thi thử') || g.includes('tổng hợp') || id.startsWith('de-');
      if (groupKey === 'vdc') return g.includes('vdc') || g.includes('điện hóa') || g.includes('nhiệt') || id.startsWith('vdc-');
      if (groupKey === 'theory') return g.includes('lý thuyết') || id.startsWith('lt-');
      if (groupKey === 'sa') return g.includes('nâng cao') || id.startsWith('sa-');
      return true;
    }

    async function startSpecificBankExam(bankMeta) {
      try {
        const qs = await window.DataManager.loadBank(bankMeta);
        if (!qs || !qs.length) { toast('Bộ đề này chưa có câu hỏi.'); return; }
        normalizeQuestionChapters(qs);
        const doShuffle = document.getElementById('opt-shuffle-choices')?.checked !== false;
        const p1 = qs.filter(q => q.type === 'mcq');
        const p2 = qs.filter(q => q.type === 'tf');
        const p3 = qs.filter(q => q.type === 'sa');
        const items = [
          ...p1.map(q => prepareExamItem(q, 'I', doShuffle)),
          ...p2.map(q => prepareExamItem(q, 'II', doShuffle)),
          ...p3.map(q => prepareExamItem(q, 'III', doShuffle))
        ];
        const mins = items.length >= 25 ? 50 : Math.max(15, Math.round(items.length * 1.8));
        clearInterval(examTimerId);
        state.exam = {
          items,
          idx: 0,
          answers: {},
          times: items.map(() => 0),
          lastSwitch: Date.now(),
          remainingSec: mins * 60,
          totalSec: mins * 60,
          elapsedSec: 0,
          preset: bankMeta.id.includes('tinh-hoa') ? 'tinhhoa' : 'bank',
          presetLabel: `${bankMeta.title} (${mins} phút)`
        };
        if (window.Hoa12Highlighter) window.Hoa12Highlighter.resetSession();
        document.getElementById('exam-lobby').classList.add('hidden');
        document.getElementById('exam-result').classList.add('hidden');
        document.getElementById('exam-active').classList.remove('hidden');
        document.getElementById('hero-stats')?.classList.add('hidden');
        if (window.Hoa12StrictExam && window.Hoa12StrictExam.isEnabled()) {
          window.Hoa12StrictExam.start({
            getExam: () => state.exam,
            onAutoSubmit: (reason) => submitExam(reason),
            onToast: toast
          });
        }
        renderExamQuestion();
        examTimerId = setInterval(() => {
          if (!state.exam) return;
          state.exam.elapsedSec += 1;
          if (window.Hoa12StrictExam && window.Hoa12StrictExam.isActive()) {
            window.Hoa12StrictExam.persistSession();
          }
          if (state.exam.remainingSec !== null) {
            state.exam.remainingSec -= 1;
            const tStr = formatClock(state.exam.remainingSec);
            document.getElementById('exam-timer').textContent = tStr;
            const tm = document.getElementById('exam-timer-mobile');
            if (tm) tm.textContent = tStr;
            if (state.exam.remainingSec <= 0) submitExam();
          }
        }, 1000);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (e) {
        toast('Không tải được bộ đề: ' + e.message);
      }
    }

    // =========================================================================
    // v2.22.0: THI THỬ THEO CHƯƠNG (HÓA 12) & KHO DẠNG TOÁN ĐẶC BIỆT
    // =========================================================================
    const CHAPTER_EXAM_DEFS = [
      { num: 1, short: 'Ester – Lipid', canonical: 'Chương 1: Ester – Lipid', color: 'blue' },
      { num: 2, short: 'Carbohydrate', canonical: 'Chương 2: Carbohydrate', color: 'emerald' },
      { num: 3, short: 'Hợp chất chứa N', canonical: 'Chương 3: Hợp chất chứa nitrogen', color: 'violet' },
      { num: 4, short: 'Polymer', canonical: 'Chương 4: Polymer', color: 'amber' },
      { num: 5, short: 'Pin điện & Điện phân', canonical: 'Chương 5: Pin điện và điện phân', color: 'rose' },
      { num: 6, short: 'Đại cương Kim loại', canonical: 'Chương 6: Đại cương về kim loại', color: 'cyan' },
      { num: 7, short: 'Nhóm IA & IIA', canonical: 'Chương 7: Nguyên tố nhóm IA và IIA', color: 'indigo' },
      { num: 8, short: 'KL chuyển tiếp & Phức', canonical: 'Chương 8: Kim loại chuyển tiếp & Phức chất', color: 'teal' }
    ];

    const CHAPTER_EXAM_PRESETS = {
      standard50: { label: 'Chuẩn 50p', p1: 18, p2: 4, p3: 6, mins: 50, preferHard: false },
      fast25:     { label: 'Nhanh 25p', p1: 10, p2: 2, p3: 3, mins: 25, preferHard: false },
      deep40:     { label: 'Chuyên sâu 40p', p1: 12, p2: 4, p3: 4, mins: 40, preferHard: true }
    };

    function getChapterExamConfig() {
      if (chapterExamPreset === 'custom') {
        const p1 = Math.max(0, Math.min(40, Number(document.getElementById('ch-cb-p1')?.value || 0)));
        const p2 = Math.max(0, Math.min(12, Number(document.getElementById('ch-cb-p2')?.value || 0)));
        const p3 = Math.max(0, Math.min(20, Number(document.getElementById('ch-cb-p3')?.value || 0)));
        const mins = Math.max(0, Math.min(180, Number(document.getElementById('ch-cb-mins')?.value || 0)));
        const preferHard = !!document.getElementById('ch-cb-prefer-math')?.checked;
        return { label: mins > 0 ? `Tùy chỉnh ${mins}p` : 'Tùy chỉnh (tự do)', p1, p2, p3, mins, preferHard };
      }
      return CHAPTER_EXAM_PRESETS[chapterExamPreset] || CHAPTER_EXAM_PRESETS.standard50;
    }

    function updateChapterExamPresetSummary() {
      const cfg = getChapterExamConfig();
      const el = document.getElementById('ch-exam-preset-summary');
      if (el) {
        const timeTxt = cfg.mins > 0 ? `${cfg.mins}p` : 'Tự do';
        el.textContent = `${cfg.label}: ${cfg.p1} TN • ${cfg.p2} Đ/S • ${cfg.p3} TLN (${timeTxt})`;
      }
    }

    function selectChapterExamPreset(presetKey) {
      chapterExamPreset = presetKey;
      document.querySelectorAll('[data-ch-preset]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.chPreset === presetKey);
      });
      const customRow = document.getElementById('ch-exam-custom-row');
      if (customRow) customRow.classList.toggle('hidden', presetKey !== 'custom');
      updateChapterExamPresetSummary();
    }

    function renderChapterExamGrid() {
      const grid = document.getElementById('chapter-exam-grid');
      if (!grid) return;
      const statsMap = new Map();
      CHAPTER_EXAM_DEFS.forEach(d => statsMap.set(d.canonical, { total: 0, mcq: 0, tf: 0, sa: 0 }));
      state.questions.forEach(q => {
        const st = statsMap.get(q.chapter);
        if (!st) return;
        st.total++;
        if (q.type === 'mcq') st.mcq++;
        else if (q.type === 'tf') st.tf++;
        else if (q.type === 'sa') st.sa++;
      });

      grid.innerHTML = CHAPTER_EXAM_DEFS.map(d => {
        const st = statsMap.get(d.canonical) || { total: 0, mcq: 0, tf: 0, sa: 0 };
        return `<div class="ch-exam-card p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-800/40 flex flex-col justify-between gap-2.5">
          <div>
            <div class="flex items-center justify-between gap-1.5">
              <span class="text-[10px] font-extrabold uppercase tracking-wide px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300">Chương ${d.num}</span>
              <span class="text-[11px] font-bold text-slate-600 dark:text-slate-300">${st.total} câu</span>
            </div>
            <div class="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100 mt-1.5 leading-snug">${escapeHtml(d.short)}</div>
            <div class="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">${st.mcq} TN · ${st.tf} Đ/S · ${st.sa} TLN</div>
          </div>
          <div class="flex items-center gap-1.5 pt-1">
            <button type="button" data-ch-exam="${escapeHtml(d.canonical)}" class="flex-1 py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition inline-flex items-center justify-center gap-1">
              <i data-lucide="play" class="w-3 h-3"></i>Thi thử
            </button>
            <button type="button" data-ch-theory="${escapeHtml(d.canonical)}" title="Đọc lý thuyết cơ bản chương này" class="py-1.5 px-2 rounded-lg border border-indigo-200 dark:border-indigo-700 bg-indigo-50/80 dark:bg-indigo-950/50 hover:border-indigo-400 text-indigo-700 dark:text-indigo-200 text-[11px] font-semibold transition">
              📖 LT
            </button>
            <button type="button" data-ch-practice="${escapeHtml(d.canonical)}" title="Luyện tập chương này" class="py-1.5 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-400 text-slate-700 dark:text-slate-200 text-[11px] font-semibold transition">
              Ôn
            </button>
          </div>
        </div>`;
      }).join('');

      grid.querySelectorAll('[data-ch-theory]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (!window.Hoa12Theory) return;
          const ch = btn.dataset.chTheory;
          window.Hoa12Theory.openModal(ch, {
            onExam: (targetCh) => startChapterExam(targetCh),
            onPractice: (targetCh) => {
              activeBankFilter = null;
              chapterKindFilter = 'all';
              syncKindFilterPills();
              document.getElementById('filter-grade').value = 'all';
              document.getElementById('filter-type').value = 'all';
              document.getElementById('filter-search').value = '';
              const sel = document.getElementById('filter-chapter');
              if (sel) sel.value = targetCh;
              PAGE_LIMIT.chapters = PAGE_SIZE;
              switchTab('practice');
              renderChapters();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          });
        });
      });
      grid.querySelectorAll('[data-ch-exam]').forEach(btn => {
        btn.addEventListener('click', () => startChapterExam(btn.dataset.chExam));
      });
      grid.querySelectorAll('[data-ch-practice]').forEach(btn => {
        btn.addEventListener('click', () => {
          activeBankFilter = null;
          chapterKindFilter = 'all';
          syncKindFilterPills();
          document.getElementById('filter-grade').value = 'all';
          document.getElementById('filter-type').value = 'all';
          document.getElementById('filter-search').value = '';
          const sel = document.getElementById('filter-chapter');
          if (sel) sel.value = btn.dataset.chPractice;
          PAGE_LIMIT.chapters = PAGE_SIZE;
          switchTab('practice');
          renderChapters();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      });
      if (window.lucide) lucide.createIcons({ nodes: [grid] });
    }

    function startChapterExam(chapterCanonical) {
      const cfg = getChapterExamConfig();
      const totalReq = cfg.p1 + cfg.p2 + cfg.p3;
      if (totalReq <= 0) {
        toast('Vui lòng chọn ít nhất 1 câu hỏi cho đề thi chương.');
        return;
      }
      const chPool = state.questions.filter(q => q.chapter === chapterCanonical);
      if (!chPool.length) {
        toast('Chương này chưa có câu hỏi nào.');
        return;
      }
      const doShuffle = document.getElementById('opt-shuffle-choices')?.checked !== false;
      const used = new Set();

      const pickForPart = (type, need) => {
        if (need <= 0) return [];
        const pool = chPool.filter(q => q.type === type);
        if (!cfg.preferHard) {
          return pickDiverse(pool, need, used);
        }
        const priority = pool.filter(q => isVdc(q) || ['Vận dụng', 'VD'].includes(normLevel(q.level)) || isMathQuestion(q));
        const out = pickDiverse(priority, need, used);
        if (out.length < need) out.push(...pickDiverse(pool, need - out.length, used));
        return out;
      };

      const p1 = pickForPart('mcq', cfg.p1).sort((a, b) => levelRank(a.level) - levelRank(b.level));
      const p2 = pickForPart('tf', cfg.p2).sort((a, b) => levelRank(a.level) - levelRank(b.level));
      const p3 = pickForPart('sa', cfg.p3).sort((a, b) => levelRank(a.level) - levelRank(b.level));

      const items = [
        ...p1.map(q => prepareExamItem(q, 'I', doShuffle)),
        ...p2.map(q => prepareExamItem(q, 'II', doShuffle)),
        ...p3.map(q => prepareExamItem(q, 'III', doShuffle))
      ];
      if (!items.length) {
        toast('Không đủ câu hỏi cho cấu hình đã chọn.');
        return;
      }

      if (state.antiRepeat) {
        const now = Date.now();
        items.forEach(it => { state.seenMap[it.q.id] = now; });
        saveState();
      }
      updateAntiRepeatBadge();

      clearInterval(examTimerId);
      const mins = cfg.mins;
      const chShort = CHAPTER_EXAM_DEFS.find(d => d.canonical === chapterCanonical);
      const labelTitle = chShort ? `Chương ${chShort.num}: ${chShort.short}` : chapterCanonical;
      state.exam = {
        items,
        idx: 0,
        answers: {},
        times: items.map(() => 0),
        lastSwitch: Date.now(),
        remainingSec: mins > 0 ? mins * 60 : null,
        totalSec: mins > 0 ? mins * 60 : null,
        elapsedSec: 0,
        preset: 'chapter',
        presetLabel: `Thi ${labelTitle} — ${cfg.label}`
      };

      if (window.Hoa12Highlighter) window.Hoa12Highlighter.resetSession();
      document.getElementById('exam-lobby').classList.add('hidden');
      document.getElementById('exam-result').classList.add('hidden');
      document.getElementById('exam-active').classList.remove('hidden');
      document.getElementById('hero-stats')?.classList.add('hidden');
      if (window.Hoa12StrictExam && window.Hoa12StrictExam.isEnabled()) {
        window.Hoa12StrictExam.start({
          getExam: () => state.exam,
          onAutoSubmit: (reason) => submitExam(reason),
          onToast: toast
        });
      }
      renderExamQuestion();
      examTimerId = setInterval(() => {
        if (!state.exam) return;
        state.exam.elapsedSec += 1;
        if (window.Hoa12StrictExam && window.Hoa12StrictExam.isActive()) {
          window.Hoa12StrictExam.persistSession();
        }
        if (state.exam.remainingSec !== null) {
          state.exam.remainingSec -= 1;
          const tStr = formatClock(state.exam.remainingSec);
          document.getElementById('exam-timer').textContent = tStr;
          const tm = document.getElementById('exam-timer-mobile');
          if (tm) tm.textContent = tStr;
          if (state.exam.remainingSec <= 0) submitExam();
        } else {
          const tStr = formatClock(state.exam.elapsedSec);
          document.getElementById('exam-timer').textContent = tStr;
          const tm = document.getElementById('exam-timer-mobile');
          if (tm) tm.textContent = tStr;
        }
      }, 1000);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function isSpecialMathBank(bank) {
      if (!bank || !bank.id) return false;
      const id = bank.id.toLowerCase();
      return id.startsWith('vdc-') || id.startsWith('toan-') || id.startsWith('chuyen-de-') || id.startsWith('sa-chuan-do-');
    }

    function getSpecialMathCategory(bank) {
      const id = (bank.id || '').toLowerCase();
      if (/vdc-2[0-3]-/.test(id)) return 'graph';
      if (/chuan-do|ph-acid|can-bang/.test(id)) return 'titration';
      if (/toan-c[57]-|pin-dien|dien-phan|luyen-kim|xu-ly-nuoc|do-cung|do-tan|bien-hoa-vo-co/.test(id)) return 'inorg';
      return 'org';
    }

    function getSpecialMathCatLabel(cat) {
      if (cat === 'inorg') return 'Điện hóa & Kim loại';
      if (cat === 'titration') return 'Chuẩn độ & Cân bằng';
      if (cat === 'graph') return 'Đồ thị & Thực tế';
      return 'Hữu cơ & Nhiệt–CN';
    }

    function syncKindFilterPills() {
      document.querySelectorAll('#filter-kind-bar [data-kind]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.kind === chapterKindFilter);
      });
    }

    function openBankInPractice(bankMeta) {
      activeBankFilter = { id: bankMeta.id, title: bankMeta.title };
      chapterKindFilter = 'all';
      syncKindFilterPills();
      document.getElementById('filter-grade').value = 'all';
      document.getElementById('filter-chapter').value = 'all';
      document.getElementById('filter-type').value = 'all';
      document.getElementById('filter-search').value = '';
      PAGE_LIMIT.chapters = PAGE_SIZE;
      switchTab('practice');
      renderChapters();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      toast(`Đã mở chuyên đề: ${bankMeta.title}`);
    }

    function renderSpecialMathDrawer() {
      const grid = document.getElementById('special-math-grid');
      const totalBadge = document.getElementById('special-math-total-badge');
      const banks = (window.DataManager?.manifest?.banks || []).filter(isSpecialMathBank);
      if (totalBadge) {
        const sumQ = banks.reduce((acc, b) => acc + (Number(b.count) || 0), 0);
        totalBadge.textContent = `${banks.length} dạng • ${sumQ.toLocaleString('vi-VN')} câu`;
      }
      if (!grid) return;

      const kw = (document.getElementById('special-math-search')?.value || '').trim().toLowerCase();
      const kwNoAcc = stripAccents(kw);
      // Put newest toan-* and chuyen-de-* first, then vdc-01..26 in order
      const ordered = [
        ...banks.filter(b => b.id.startsWith('toan-')),
        ...banks.filter(b => b.id.startsWith('chuyen-de-')),
        ...banks.filter(b => b.id.startsWith('sa-chuan-do-')),
        ...banks.filter(b => b.id.startsWith('vdc-'))
      ];

      const filtered = ordered.filter(b => {
        const cat = getSpecialMathCategory(b);
        if (specialMathCat !== 'all' && cat !== specialMathCat) return false;
        if (kw) {
          const hay = (b.title || '').toLowerCase() + ' ' + (b.group || '').toLowerCase() + ' ' + (b.id || '').toLowerCase();
          if (!hay.includes(kw) && !stripAccents(hay).includes(kwNoAcc)) return false;
        }
        return true;
      });

      grid.innerHTML = filtered.map(b => {
        const cat = getSpecialMathCategory(b);
        const isToan = b.id.startsWith('toan-');
        return `<div class="special-math-card p-3 rounded-xl border ${isToan ? 'border-amber-300 dark:border-amber-700/80 bg-amber-50/40 dark:bg-amber-950/20' : 'border-slate-200 dark:border-slate-700/80 bg-slate-50/50 dark:bg-slate-800/40'} flex flex-col justify-between gap-2">
          <div class="min-w-0">
            <div class="flex items-center justify-between gap-1.5 mb-1">
              <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100/90 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 truncate">${getSpecialMathCatLabel(cat)}</span>
              <span class="text-[11px] font-bold text-slate-600 dark:text-slate-300 shrink-0">${b.count} câu</span>
            </div>
            <div class="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 leading-snug line-clamp-2">${escapeHtml(b.title)}</div>
          </div>
          <div class="flex items-center gap-1.5 pt-1">
            <button type="button" data-sm-method="${escapeHtml(b.id)}" title="Xem phương pháp giải dạng này" class="py-1.5 px-2 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 text-[11px] font-bold transition shrink-0">
              📖 PP
            </button>
            <button type="button" data-sm-practice="${escapeHtml(b.id)}" class="flex-1 py-1.5 px-2.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-[11px] font-bold transition">
              Luyện tập
            </button>
            <button type="button" data-sm-exam="${escapeHtml(b.id)}" class="flex-1 py-1.5 px-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold transition">
              Thi thử
            </button>
          </div>
        </div>`;
      }).join('') || '<p class="text-xs text-slate-500 col-span-2 text-center py-4">Không tìm thấy dạng toán phù hợp.</p>';

      grid.querySelectorAll('[data-sm-method]').forEach(btn => {
        btn.addEventListener('click', () => openMathMethodForBank(btn.dataset.smMethod));
      });
      grid.querySelectorAll('[data-sm-practice]').forEach(btn => {
        btn.addEventListener('click', () => {
          const b = banks.find(x => x.id === btn.dataset.smPractice);
          if (b) openBankInPractice(b);
        });
      });
      grid.querySelectorAll('[data-sm-exam]').forEach(btn => {
        btn.addEventListener('click', () => {
          const b = banks.find(x => x.id === btn.dataset.smExam);
          if (b) startSpecificBankExam(b);
        });
      });
    }

    // =========================================================================
    // v2.23.0: PHÒNG LÝ THUYẾT & PHƯƠNG PHÁP GIẢI TOÁN (16 CHUYÊN ĐỀ)
    // =========================================================================
    async function loadMathMethods() {
      try {
        const res = await fetch('data/math-methods.json?v=2.231', { cache: 'no-cache' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        mathMethods = Array.isArray(data) ? data : (Array.isArray(data.methods) ? data.methods : []);
        const pill = document.getElementById('mm-total-pill');
        if (pill) pill.textContent = `${mathMethods.length} dạng`;
        renderMathMethods();
      } catch (e) {
        console.warn('Không tải được math-methods.json:', e);
      }
    }

    function switchFormulaSubTab(sub) {
      formulaSubTab = sub;
      document.querySelectorAll('#formulas-sub-bar [data-formula-sub]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.formulaSub === sub);
      });
      document.getElementById('formulas-methods-pane')?.classList.toggle('hidden', sub !== 'methods');
      document.getElementById('formulas-cheatsheet-pane')?.classList.toggle('hidden', sub !== 'cheatsheet');
      if (sub === 'methods') renderMathMethods();
    }

    function openMathMethodForBank(bankId) {
      const found = mathMethods.find(m => Array.isArray(m.bankIds) && m.bankIds.includes(bankId));
      switchTab('formulas');
      switchFormulaSubTab('methods');
      if (!found) {
        toast('Đã mở Phòng Phương pháp giải toán.');
        return;
      }
      mathMethodCat = 'all';
      document.querySelectorAll('#mm-cat-pills [data-mm-cat]').forEach(x => {
        x.classList.toggle('active', x.dataset.mmCat === 'all');
      });
      const searchEl = document.getElementById('mm-search');
      if (searchEl) searchEl.value = '';
      expandedMathMethods.add(found.id);
      renderMathMethods();
      setTimeout(() => {
        const card = document.querySelector(`[data-mm-card="${found.id}"]`);
        if (card) {
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          card.classList.add('mm-highlight-pulse');
          setTimeout(() => card.classList.remove('mm-highlight-pulse'), 1800);
        }
      }, 60);
    }

    function renderMathMethods() {
      const container = document.getElementById('math-methods-list');
      if (!container) return;
      if (!mathMethods.length) {
        container.innerHTML = '<div class="bg-white dark:bg-slate-900 rounded-2xl p-8 text-center text-xs sm:text-sm text-slate-500 border border-slate-200 dark:border-slate-800">Đang tải danh sách phương pháp giải toán...</div>';
        return;
      }

      const kw = (document.getElementById('mm-search')?.value || '').trim().toLowerCase();
      const kwNoAcc = stripAccents(kw);
      const banks = window.DataManager?.manifest?.banks || [];
      const bankById = new Map(banks.map(b => [b.id, b]));

      const filtered = mathMethods.filter(m => {
        if (mathMethodCat !== 'all' && m.cat !== mathMethodCat) return false;
        if (kw) {
          const hay = [
            m.title, m.subtitle, m.chapterTag,
            ...(m.recognize || []), ...(m.essence || []), ...(m.formulas || []), ...(m.steps || []), ...(m.traps || [])
          ].join(' ').toLowerCase();
          if (!hay.includes(kw) && !stripAccents(hay).includes(kwNoAcc)) return false;
        }
        return true;
      });

      const toggleAllBtn = document.getElementById('btn-mm-toggle-all');
      if (toggleAllBtn) {
        const allOpen = filtered.length > 0 && filtered.every(m => expandedMathMethods.has(m.id));
        toggleAllBtn.textContent = allOpen ? 'Thu gọn tất cả' : 'Mở tất cả';
      }

      if (!filtered.length) {
        container.innerHTML = '<div class="bg-white dark:bg-slate-900 rounded-2xl p-8 text-center text-xs sm:text-sm text-slate-500 border border-slate-200 dark:border-slate-800">Không tìm thấy chuyên đề phương pháp nào khớp từ khóa.</div>';
        return;
      }

      container.innerHTML = filtered.map((m, idx) => {
        const isOpen = expandedMathMethods.has(m.id) || !!kw;
        const linkedBanks = (m.bankIds || []).map(id => bankById.get(id)).filter(Boolean);
        const primaryBank = linkedBanks[0] || null;
        const totalLinkedQ = linkedBanks.reduce((s, b) => s + (Number(b.count) || 0), 0);

        const bodyHtml = !isOpen ? '' : `
          <div class="px-4 sm:px-5 pb-5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-4 chem">
            <!-- 1. Nhận diện đề -->
            <div class="space-y-1.5">
              <div class="text-xs font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <i data-lucide="scan-search" class="w-3.5 h-3.5 text-blue-600 dark:text-blue-400"></i>1. Dấu hiệu nhận diện đề
              </div>
              <ul class="list-disc pl-5 space-y-1 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                ${(m.recognize || []).map(r => `<li>${r}</li>`).join('')}
              </ul>
            </div>

            <!-- 2. Bản chất hóa học -->
            ${Array.isArray(m.essence) && m.essence.length ? `
            <div class="p-3.5 rounded-xl bg-violet-50/80 dark:bg-violet-950/30 border border-violet-200/80 dark:border-violet-800/60 space-y-1.5">
              <div class="text-xs font-extrabold uppercase tracking-wide text-violet-800 dark:text-violet-300 flex items-center gap-1.5">
                <i data-lucide="atom" class="w-3.5 h-3.5"></i>2. Bản chất hóa học (Hiểu gốc để nhớ lâu)
              </div>
              <ul class="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                ${m.essence.map(e => `<li>${e}</li>`).join('')}
              </ul>
            </div>` : ''}

            <!-- 3. Công thức cốt lõi -->
            <div class="p-3.5 rounded-xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-800/60 space-y-1.5">
              <div class="text-xs font-extrabold uppercase tracking-wide text-blue-800 dark:text-blue-300 flex items-center gap-1.5">
                <i data-lucide="sigma" class="w-3.5 h-3.5"></i>3. Kiến thức &amp; Công thức cốt lõi
              </div>
              <ul class="space-y-1.5 text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                ${(m.formulas || []).map(f => `<li class="pl-2 border-l-2 border-blue-400/70">${f}</li>`).join('')}
              </ul>
            </div>

            <!-- 3. Quy trình giải -->
            <div class="space-y-1.5">
              <div class="text-xs font-extrabold uppercase tracking-wide text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <i data-lucide="list-ordered" class="w-3.5 h-3.5"></i>4. Quy trình giải nhanh
              </div>
              <ol class="list-decimal pl-5 space-y-1 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                ${(m.steps || []).map(s => `<li>${s}</li>`).join('')}
              </ol>
            </div>

            <!-- 4. Ví dụ mẫu -->
            ${m.example ? `
            <div class="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/80 dark:border-emerald-800/60 space-y-2">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="text-xs font-extrabold uppercase tracking-wide text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                  <i data-lucide="check-circle-2" class="w-3.5 h-3.5"></i>5. Ví dụ mẫu chuẩn THPT
                </div>
                <span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 text-white">Đáp số: ${m.example.answer}</span>
              </div>
              <p class="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 leading-relaxed">${m.example.problem}</p>
              <div class="text-xs sm:text-sm text-slate-700 dark:text-slate-300 bg-white/80 dark:bg-slate-900/70 p-2.5 rounded-lg border border-emerald-200/60 dark:border-emerald-800/50 leading-relaxed">
                <strong class="text-emerald-700 dark:text-emerald-400">Lời giải:</strong> ${m.example.solution}
              </div>
            </div>` : ''}

            <!-- 6. Bẫy hay mất điểm -->
            <div class="p-3.5 rounded-xl bg-rose-50/80 dark:bg-rose-950/25 border border-rose-200/80 dark:border-rose-800/60 space-y-1.5">
              <div class="text-xs font-extrabold uppercase tracking-wide text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                <i data-lucide="alert-triangle" class="w-3.5 h-3.5"></i>5. Bẫy hay mất điểm
              </div>
              <ul class="list-disc pl-5 space-y-1 text-xs sm:text-sm text-rose-900/90 dark:text-rose-200/90">
                ${(m.traps || []).map(t => `<li>${t}</li>`).join('')}
              </ul>
            </div>

            <!-- 6. Liên kết 1 chạm tới kho bài tập -->
            ${linkedBanks.length ? `
            <div class="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Thực hành ngay (${linkedBanks.length} bộ đề • ${totalLinkedQ} câu)</span>
                ${primaryBank ? `
                <div class="flex items-center gap-1.5">
                  <button type="button" data-mm-practice="${escapeHtml(primaryBank.id)}" class="px-3 py-1.5 rounded-lg border border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 text-xs font-bold transition">
                    Luyện dạng này
                  </button>
                  <button type="button" data-mm-exam="${escapeHtml(primaryBank.id)}" class="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition">
                    Thi thử ngay
                  </button>
                </div>` : ''}
              </div>
              ${linkedBanks.length > 1 ? `
              <div class="flex flex-wrap gap-1.5">
                ${linkedBanks.map(b => `<button type="button" data-mm-practice="${escapeHtml(b.id)}" class="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/50 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition truncate max-w-full">${escapeHtml(b.title)} (${b.count})</button>`).join('')}
              </div>` : ''}
            </div>` : ''}
          </div>`;

        return `<article data-mm-card="${escapeHtml(m.id)}" class="mm-card bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <button type="button" data-mm-toggle="${escapeHtml(m.id)}" aria-expanded="${isOpen ? 'true' : 'false'}" class="w-full p-4 sm:p-5 text-left flex items-start justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
            <div class="min-w-0 space-y-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-[10px] font-extrabold uppercase tracking-wide px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300">${escapeHtml(m.chapterTag)}</span>
                ${totalLinkedQ > 0 ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">${totalLinkedQ} câu luyện</span>` : ''}
              </div>
              <h3 class="font-bold text-sm sm:text-base text-slate-900 dark:text-white leading-snug">${escapeHtml(m.title)}</h3>
              <p class="text-xs text-slate-500 dark:text-slate-400 leading-snug">${escapeHtml(m.subtitle)}</p>
            </div>
            <span class="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0 mt-0.5">
              <i data-lucide="chevron-down" class="w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}"></i>
            </span>
          </button>
          ${bodyHtml}
        </article>`;
      }).join('');

      container.querySelectorAll('[data-mm-toggle]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.mmToggle;
          if (expandedMathMethods.has(id)) expandedMathMethods.delete(id);
          else expandedMathMethods.add(id);
          renderMathMethods();
        });
      });
      container.querySelectorAll('[data-mm-practice]').forEach(btn => {
        btn.addEventListener('click', () => {
          const b = bankById.get(btn.dataset.mmPractice);
          if (b) openBankInPractice(b);
        });
      });
      container.querySelectorAll('[data-mm-exam]').forEach(btn => {
        btn.addEventListener('click', () => {
          const b = bankById.get(btn.dataset.mmExam);
          if (b) {
            switchTab('exam');
            startSpecificBankExam(b);
          }
        });
      });
      if (window.lucide) lucide.createIcons({ nodes: [container] });
    }

    function renderBankLibrary() {
      const grid = document.getElementById('bank-library-grid');
      const countEl = document.getElementById('bank-library-count');
      const moreWrap = document.getElementById('bank-library-more-wrap');
      const moreBtn = document.getElementById('btn-bank-library-more');
      const banks = window.DataManager?.manifest?.banks || [];
      if (!grid || !banks.length) return;

      const kw = (document.getElementById('bank-search')?.value || '').trim().toLowerCase();
      // Reverse order so newest banks (Đề Tinh Hoa, Đề Ôn Tập, SA Vô Cơ...) appear first
      const filtered = [...banks].reverse().filter(b => {
        if (!matchBankGroup(b, bankLibraryGroup)) return false;
        if (kw && !(b.title || '').toLowerCase().includes(kw) && !(b.group || '').toLowerCase().includes(kw)) return false;
        return true;
      });

      if (countEl) countEl.textContent = `${filtered.length} bộ đề`;
      const shown = kw ? filtered : filtered.slice(0, bankLibraryLimit);
      grid.innerHTML = shown.map(b => {
        const isElite = (b.id || '').includes('tinh-hoa');
        return `<div class="p-3 rounded-xl border ${isElite ? 'border-amber-300 dark:border-amber-700 bg-amber-50/40 dark:bg-amber-950/20' : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40'} flex items-center justify-between gap-2.5">
          <div class="min-w-0">
            <div class="text-xs sm:text-sm font-bold truncate ${isElite ? 'text-amber-800 dark:text-amber-300' : 'text-slate-800 dark:text-slate-100'}">${isElite ? '👑 ' : ''}${escapeHtml(b.title)}</div>
            <div class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">${escapeHtml(b.group)} • <strong>${b.count} câu</strong></div>
          </div>
          <button type="button" data-run-bank="${b.id}" class="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-indigo-600 hover:bg-indigo-700 text-white shrink-0 transition">Làm đề</button>
        </div>`;
      }).join('') || '<p class="text-xs text-slate-500 col-span-2 text-center py-3">Không tìm thấy bộ đề phù hợp.</p>';

      grid.querySelectorAll('[data-run-bank]').forEach(btn => {
        btn.addEventListener('click', () => {
          const b = banks.find(x => x.id === btn.dataset.runBank);
          if (b) startSpecificBankExam(b);
        });
      });

      if (moreWrap && moreBtn) {
        const hasMore = !kw && filtered.length > bankLibraryLimit;
        moreWrap.classList.toggle('hidden', !hasMore);
        if (hasMore) moreBtn.textContent = `Xem thêm (${filtered.length - bankLibraryLimit} bộ đề còn lại)`;
      }
    }

    async function init() {
      loadState();
      updateKPIs();

      document.querySelectorAll('.tab-btn').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));
      document.querySelectorAll('[data-theory-sub]').forEach(p => p.addEventListener('click', () => {
        theorySubFilter = p.dataset.theorySub;
        PAGE_LIMIT.theory = PAGE_SIZE;
        document.querySelectorAll('[data-theory-sub]').forEach(x => x.classList.toggle('active', x === p));
        renderTheory();
      }));
      document.getElementById('btn-theme').addEventListener('click', () => {
        document.documentElement.classList.toggle('dark');
        saveState();
      });

      const btnPaper = document.getElementById('btn-exam-paper');
      if (btnPaper) {
        if (localStorage.getItem('hoa12_paper_mode') === '1') {
          document.body.classList.add('exam-paper-mode');
          btnPaper.classList.add('paper-active');
        }
        btnPaper.addEventListener('click', () => {
          const on = document.body.classList.toggle('exam-paper-mode');
          btnPaper.classList.toggle('paper-active', on);
          localStorage.setItem('hoa12_paper_mode', on ? '1' : '0');
          toast(on ? 'Đã bật kiểu chữ Đề thi giấy (Serif)' : 'Đã về kiểu chữ hiện đại');
        });
      }

      ['filter-grade', 'filter-chapter', 'filter-type', 'toggle-trap-chapters'].forEach(id => {
        document.getElementById(id).addEventListener('change', renderChapters);
      });
      document.getElementById('filter-search').addEventListener('input', renderChapters);

      document.getElementById('btn-toggle-trap-theory').addEventListener('click', () => {
        state.trapMode = !state.trapMode;
        document.getElementById('toggle-trap-chapters').checked = state.trapMode;
        renderTheory();
      });

      document.getElementById('filter-vdc-topic').addEventListener('change', renderVDC);

      function selectExamPreset(presetName) {
        state.examPreset = presetName;
        document.querySelectorAll('.exam-preset').forEach(x => {
          const isTh = x.dataset.preset === 'tinhhoa';
          x.classList.remove('border-blue-500', 'bg-blue-50/70', 'dark:bg-blue-950/30', 'preset-selected');
          if (!isTh) x.classList.add('border-slate-200', 'dark:border-slate-700');
        });
        const activeBtn = document.querySelector(`.exam-preset[data-preset="${presetName}"]`);
        if (activeBtn) {
          if (presetName === 'tinhhoa') {
            activeBtn.classList.add('preset-selected');
          } else {
            activeBtn.classList.add('border-blue-500', 'bg-blue-50/70', 'dark:bg-blue-950/30');
            activeBtn.classList.remove('border-slate-200', 'dark:border-slate-700');
          }
        }
        const stdPanel = document.getElementById('standard-matrix-panel');
        if (stdPanel) {
          stdPanel.classList.toggle('hidden', presetName !== 'standard');
          if (presetName === 'standard') {
            updateStandardMatrixPreview();
            if (window.lucide) lucide.createIcons({ nodes: [stdPanel] });
          }
        }
        const thPanel = document.getElementById('tinhhoa-options-panel');
        if (thPanel) {
          thPanel.classList.toggle('hidden', presetName !== 'tinhhoa');
          if (presetName === 'tinhhoa') {
            updateTinhHoaPoolBadge();
            if (window.lucide) lucide.createIcons({ nodes: [thPanel] });
          }
        }
        const cbPanel = document.getElementById('custom-builder-panel');
        if (cbPanel) {
          cbPanel.classList.toggle('hidden', presetName !== 'custom');
          if (presetName === 'custom') {
            syncCustomTimeSuggestion(false);
            updateCustomPreviewCount();
            if (window.lucide) lucide.createIcons({ nodes: [cbPanel] });
          }
        }
      }

      document.querySelectorAll('.exam-preset').forEach(b => {
        b.addEventListener('click', () => selectExamPreset(b.dataset.preset));
      });

      // Quick Tinh Hoa shortcut button in compact stats bar
      document.getElementById('btn-quick-tinhhoa')?.addEventListener('click', () => {
        switchTab('exam');
        document.getElementById('exam-active')?.classList.add('hidden');
        document.getElementById('exam-result')?.classList.add('hidden');
        document.getElementById('exam-lobby')?.classList.remove('hidden');
        selectExamPreset('tinhhoa');
        document.getElementById('tinhhoa-options-panel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });

      // Practice mode pills inside tab Luyện tập
      document.querySelectorAll('[data-practice-mode]').forEach(p => {
        p.addEventListener('click', () => switchTab(p.dataset.practiceMode));
      });

      // Collapsible filter drawer in Theo chương
      document.getElementById('btn-toggle-filters')?.addEventListener('click', () => {
        const dr = document.getElementById('chapters-filter-drawer');
        if (dr) dr.classList.toggle('hidden');
      });

      function updateFilterActiveBadge() {
        const g = document.getElementById('filter-grade')?.value || 'all';
        const c = document.getElementById('filter-chapter')?.value || 'all';
        const t = document.getElementById('filter-type')?.value || 'all';
        const cnt = (g !== 'all' ? 1 : 0) + (c !== 'all' ? 1 : 0) + (t !== 'all' ? 1 : 0);
        const badge = document.getElementById('filter-active-badge');
        if (badge) {
          badge.textContent = cnt;
          badge.classList.toggle('hidden', cnt === 0);
        }
      }
      ['filter-grade', 'filter-chapter', 'filter-type'].forEach(id => {
        document.getElementById(id)?.addEventListener('change', updateFilterActiveBadge);
      });

      // Custom Builder controls
      ['cb-p1', 'cb-p2', 'cb-p3', 'cb-min-vdc'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', () => {
          syncCustomTimeSuggestion(false);
          updateCustomPreviewCount();
        });
      });
      const cbMins = document.getElementById('cb-mins');
      if (cbMins) cbMins.addEventListener('input', () => {
        const autoEl = document.getElementById('cb-auto-time');
        if (autoEl) autoEl.checked = false;
        updateCustomPreviewCount();
      });
      const cbAutoTime = document.getElementById('cb-auto-time');
      if (cbAutoTime) cbAutoTime.addEventListener('change', () => {
        if (cbAutoTime.checked) syncCustomTimeSuggestion(true);
        updateCustomPreviewCount();
      });
      const btnSuggestTime = document.getElementById('btn-cb-suggest-time');
      if (btnSuggestTime) btnSuggestTime.addEventListener('click', () => {
        const autoEl = document.getElementById('cb-auto-time');
        if (autoEl) autoEl.checked = true;
        const sug = syncCustomTimeSuggestion(true);
        updateCustomPreviewCount();
        toast(`Đã áp dụng thời gian đề xuất: ${sug} phút`);
      });
      const cbSrcPool = document.getElementById('cb-source-pool');
      if (cbSrcPool) cbSrcPool.addEventListener('change', updateCustomPreviewCount);
      document.querySelectorAll('#cb-levels input').forEach(inp => inp.addEventListener('change', updateCustomPreviewCount));

      const btnChAll = document.getElementById('cb-ch-all');
      if (btnChAll) btnChAll.addEventListener('click', () => {
        document.querySelectorAll('#cb-chapters label').forEach(lbl => {
          if (!lbl.classList.contains('hidden')) {
            const inp = lbl.querySelector('input');
            if (inp) inp.checked = true;
          }
        });
        updateCustomPreviewCount();
      });
      const btnChNone = document.getElementById('cb-ch-none');
      if (btnChNone) btnChNone.addEventListener('click', () => {
        document.querySelectorAll('#cb-chapters input').forEach(inp => { inp.checked = false; });
        updateCustomPreviewCount();
      });
      const cbChSearch = document.getElementById('cb-ch-search');
      if (cbChSearch) cbChSearch.addEventListener('input', () => {
        const q = stripAccents(cbChSearch.value.trim());
        document.querySelectorAll('#cb-chapters label').forEach(lbl => {
          const name = lbl.dataset.chName || '';
          lbl.classList.toggle('hidden', !!q && !name.includes(q));
        });
      });

      const btnQuickApply = document.getElementById('btn-cb-quick-apply');
      if (btnQuickApply) btnQuickApply.addEventListener('click', applyQuickTopicConfig);
      ['cb-quick-topic', 'cb-quick-total'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('keydown', e => {
          if (e.key === 'Enter') { e.preventDefault(); applyQuickTopicConfig(); }
        });
      });

      // Clear Exam History & Reset Anti-Repeat
      const btnClearHistory = document.getElementById('btn-clear-history');
      if (btnClearHistory) {
        btnClearHistory.addEventListener('click', () => {
          openConfirm('Xóa toàn bộ lịch sử làm đề?', 'Danh sách kết quả các lần thi thử gần đây sẽ bị xóa sạch.', () => {
            state.examHistory = [];
            saveState();
            renderExamHistory();
            toast('Đã xóa toàn bộ lịch sử làm đề!');
          });
        });
      }
      const optAntiRepeat = document.getElementById('opt-anti-repeat');
      if (optAntiRepeat) {
        optAntiRepeat.checked = !!state.antiRepeat;
        optAntiRepeat.addEventListener('change', () => {
          state.antiRepeat = !!optAntiRepeat.checked;
          saveState();
          updateAntiRepeatBadge();
          toast(state.antiRepeat ? 'Đã bật chế độ chống trùng lặp câu hỏi!' : 'Đã tắt chế độ chống trùng lặp câu hỏi.');
        });
      }
      function handleClearSeen() {
        const seenCount = Object.keys(state.seenMap).length;
        if (!seenCount) {
          toast('Lịch sử chống trùng lặp hiện đang trống (0 câu).');
          return;
        }
        openConfirm('Xóa lịch sử chống trùng lặp?', `Xóa toàn bộ ${seenCount} câu đã lưu về 0 để hệ thống có thể trộn lại từ đầu?`, () => {
          state.seenMap = {};
          saveState();
          updateAntiRepeatBadge();
          updateCustomPreviewCount();
          toast('Đã xóa lịch sử chống trùng lặp!');
        });
      }
      const btnResetSeen = document.getElementById('btn-reset-seen');
      if (btnResetSeen) btnResetSeen.addEventListener('click', handleClearSeen);
      const btnClearSeenInline = document.getElementById('btn-clear-seen-inline');
      if (btnClearSeenInline) btnClearSeenInline.addEventListener('click', handleClearSeen);

      document.getElementById('std-matrix-mode')?.addEventListener('change', updateStandardMatrixPreview);
      updateStandardMatrixPreview();
      document.getElementById('btn-start-exam').addEventListener('click', startExam);
      const scrollExamCardTop = () => {
        if (window.innerWidth < 1024) {
          const c = document.getElementById('exam-question-card');
          if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      };
      document.getElementById('btn-exam-prev').addEventListener('click', () => {
        if (!state.exam || state.exam.idx <= 0) return;
        recordExamTime(); state.exam.idx--; renderExamQuestion(); scrollExamCardTop();
      });
      document.getElementById('btn-exam-next').addEventListener('click', () => {
        if (!state.exam || state.exam.idx >= state.exam.items.length - 1) return;
        recordExamTime(); state.exam.idx++; renderExamQuestion(); scrollExamCardTop();
      });
      const btnJumpPal = document.getElementById('btn-exam-jump-palette');
      if (btnJumpPal) {
        btnJumpPal.addEventListener('click', () => {
          const aside = document.getElementById('exam-aside');
          if (aside) aside.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
      document.getElementById('btn-submit-exam').addEventListener('click', () => {
        openConfirm('Nộp bài thi thử?', 'Bạn muốn kết thúc bài làm và xem điểm + thống kê tốc độ ngay bây giờ?', submitExam);
      });

      document.querySelectorAll('.nb-tab').forEach(b => {
        b.addEventListener('click', () => { state.notebookView = b.dataset.nb; renderNotebook(); });
      });
      document.getElementById('btn-clear-nb').addEventListener('click', () => {
        const label = state.notebookView === 'wrong' ? 'câu làm sai' : 'câu đã đánh dấu';
        openConfirm(`Xóa ${label}?`, `Toàn bộ danh sách ${label} sẽ bị làm trống.`, () => {
          if (state.notebookView === 'wrong') state.wrongIds = [];
          else state.bookmarks = [];
          saveState(); updateKPIs(); renderNotebook();
        });
      });

      // Lightbox close
      document.getElementById('lightbox-close').addEventListener('click', () => document.getElementById('lightbox').classList.add('hidden'));
      document.getElementById('lightbox').addEventListener('click', (e) => {
        if (e.target.id === 'lightbox') document.getElementById('lightbox').classList.add('hidden');
      });

      // JSON Modal
      const jsonModal = document.getElementById('json-modal');
      const jsonText = document.getElementById('json-textarea');
      document.getElementById('btn-import-export').addEventListener('click', () => jsonModal.classList.remove('hidden'));
      document.getElementById('json-modal-close').addEventListener('click', () => jsonModal.classList.add('hidden'));
      document.getElementById('btn-export-json').addEventListener('click', () => {
        jsonText.value = JSON.stringify(state.questions, null, 2);
        toast('Đã xuất toàn bộ kho câu hỏi ra ô văn bản.');
      });
      document.getElementById('btn-copy-json').addEventListener('click', () => {
        if (!jsonText.value) jsonText.value = JSON.stringify(state.questions, null, 2);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(jsonText.value).then(() => toast('Đã sao chép JSON!')).catch(() => {
            jsonText.select(); document.execCommand('copy'); toast('Đã sao chép JSON!');
          });
        } else {
          jsonText.select(); document.execCommand('copy'); toast('Đã sao chép JSON!');
        }
      });
      document.getElementById('btn-import-json').addEventListener('click', () => {
        try {
          const arr = JSON.parse(document.getElementById('json-textarea').value);
          if (!Array.isArray(arr)) throw new Error('Phải là mảng JSON []');
          const ids = new Set(state.questions.map(q => q.id));
          const { accepted, skipped } = window.DataManager.validateAndSanitizeImport(arr, ids);
          accepted.forEach(q => state.questions.push(q));
          saveState();
          updateKPIs();
          populateChapterDropdown();
          populateCustomBuilderChapters();
          updateAntiRepeatBadge();
          renderCurrentTab();
          const msg = skipped.length
            ? `Đã nhập ${accepted.length} câu hợp lệ (bỏ qua ${skipped.length} mục lỗi/trùng)`
            : `Đã nhập an toàn ${accepted.length} câu mới!`;
          toast(msg);
          document.getElementById('json-modal').classList.add('hidden');
        } catch (e) {
          toast('Lỗi JSON: ' + e.message);
        }
      });

// Load data banks from data/manifest.json via DataManager
      const banner = document.getElementById('data-loading-banner');
      const loadTxt = document.getElementById('data-loading-text');
      const loadPct = document.getElementById('data-loading-pct');
      try {
        const res = await window.DataManager.loadAllBanks((done, total, bank) => {
          const pct = Math.round((done / total) * 100);
          if (loadPct) loadPct.textContent = pct + '%';
          if (loadTxt) loadTxt.textContent = `Đang tải: ${bank.title} (${done}/${total})...`;
        });
        DEFAULT_QUESTIONS = res.questions;
        const existingIds = new Set(DEFAULT_QUESTIONS.map(q => q.id));
        state.questions = [...DEFAULT_QUESTIONS];
        normalizeQuestionChapters(state.questions);
        if (Array.isArray(state._pendingCustomQuestions)) {
          state._pendingCustomQuestions.forEach(q => {
            if (!existingIds.has(q.id)) state.questions.push(q);
          });
          delete state._pendingCustomQuestions;
        }
        if (banner) banner.classList.add('hidden');
        if (res.errors.length) {
          console.warn('DataManager warnings:', res.errors);
          toast(`Đã tải ${state.questions.length} câu (${res.errors.length} cảnh báo)`);
        }
      } catch (err) {
        console.error(err);
        if (loadTxt) {
          loadTxt.innerHTML = 'Không tải được file JSON dữ liệu. Nếu bạn đang mở offline bằng <code>file://</code>, hãy tải lên <strong>GitHub Pages</strong> hoặc chạy live server!';
        }
        if (loadPct) loadPct.textContent = 'Lỗi';
        return;
      }

      populateChapterDropdown();
      populateCustomBuilderChapters();
      updateKPIs();
      updateAntiRepeatBadge();
      renderExamHistory();
      renderWeaknessAnalytics();
      document.querySelectorAll('[data-bank-group]').forEach(btn => {
        btn.addEventListener('click', () => {
          bankLibraryGroup = btn.dataset.bankGroup;
          bankLibraryLimit = 6;
          document.querySelectorAll('[data-bank-group]').forEach(x => x.classList.toggle('active', x === btn));
          renderBankLibrary();
        });
      });
      document.getElementById('bank-search')?.addEventListener('input', renderBankLibrary);
      document.getElementById('btn-bank-library-more')?.addEventListener('click', () => {
        bankLibraryLimit += 12;
        renderBankLibrary();
      });
      // v2.22.0: Bộ lọc Tất cả / Lý thuyết / Toán + Active Bank banner
      document.querySelectorAll('#filter-kind-bar [data-kind]').forEach(btn => {
        btn.addEventListener('click', () => {
          chapterKindFilter = btn.dataset.kind;
          PAGE_LIMIT.chapters = PAGE_SIZE;
          syncKindFilterPills();
          renderChapters();
        });
      });
      document.getElementById('btn-clear-active-bank')?.addEventListener('click', () => {
        activeBankFilter = null;
        PAGE_LIMIT.chapters = PAGE_SIZE;
        renderChapters();
      });

      // v2.22.0: Thi thử theo Chương (4 presets + inline custom controls)
      document.querySelectorAll('[data-ch-preset]').forEach(btn => {
        btn.addEventListener('click', () => selectChapterExamPreset(btn.dataset.chPreset));
      });
      ['ch-cb-p1', 'ch-cb-p2', 'ch-cb-p3', 'ch-cb-mins', 'ch-cb-prefer-math'].forEach(id => {
        document.getElementById(id)?.addEventListener('input', updateChapterExamPresetSummary);
        document.getElementById(id)?.addEventListener('change', updateChapterExamPresetSummary);
      });
      updateChapterExamPresetSummary();

      // v2.22.0: Ngăn Kho Dạng Toán & VDC Đặc Biệt
      document.getElementById('btn-toggle-special-math')?.addEventListener('click', () => {
        specialMathOpen = !specialMathOpen;
        const body = document.getElementById('special-math-drawer-body');
        const btn = document.getElementById('btn-toggle-special-math');
        const lbl = document.getElementById('special-math-toggle-label');
        const chev = document.getElementById('special-math-chevron');
        if (body) body.classList.toggle('hidden', !specialMathOpen);
        if (btn) btn.setAttribute('aria-expanded', specialMathOpen ? 'true' : 'false');
        if (lbl) lbl.textContent = specialMathOpen ? 'Thu gọn' : 'Mở ngăn';
        if (chev) chev.style.transform = specialMathOpen ? 'rotate(180deg)' : '';
        if (specialMathOpen) renderSpecialMathDrawer();
      });
      document.querySelectorAll('#special-math-cat-pills [data-sm-cat]').forEach(btn => {
        btn.addEventListener('click', () => {
          specialMathCat = btn.dataset.smCat;
          document.querySelectorAll('#special-math-cat-pills [data-sm-cat]').forEach(x => x.classList.toggle('active', x === btn));
          renderSpecialMathDrawer();
        });
      });
      document.getElementById('special-math-search')?.addEventListener('input', renderSpecialMathDrawer);

      // v2.23.0: Phòng Phương pháp giải toán listeners
      document.querySelectorAll('#formulas-sub-bar [data-formula-sub]').forEach(btn => {
        btn.addEventListener('click', () => switchFormulaSubTab(btn.dataset.formulaSub));
      });
      document.querySelectorAll('#mm-cat-pills [data-mm-cat]').forEach(btn => {
        btn.addEventListener('click', () => {
          mathMethodCat = btn.dataset.mmCat;
          document.querySelectorAll('#mm-cat-pills [data-mm-cat]').forEach(x => x.classList.toggle('active', x === btn));
          renderMathMethods();
        });
      });
      document.getElementById('mm-search')?.addEventListener('input', renderMathMethods);
      document.getElementById('btn-mm-toggle-all')?.addEventListener('click', () => {
        const visible = mathMethods.filter(m => mathMethodCat === 'all' || m.cat === mathMethodCat);
        const allOpen = visible.length > 0 && visible.every(m => expandedMathMethods.has(m.id));
        if (allOpen) visible.forEach(m => expandedMathMethods.delete(m.id));
        else visible.forEach(m => expandedMathMethods.add(m.id));
        renderMathMethods();
      });

      updateTinhHoaPoolBadge();
      renderChapterExamGrid();
      renderSpecialMathDrawer();
      loadMathMethods();
      renderBankLibrary();
      renderChapters();
      if (window.Hoa12Highlighter) {
        window.Hoa12Highlighter.init();
      }
      document.getElementById('btn-exam-mode-single')?.addEventListener('click', () => setExamViewMode('single'));
      document.getElementById('btn-exam-mode-scroll')?.addEventListener('click', () => setExamViewMode('scroll'));
      updateExamViewModeButtons();
      if (window.Hoa12StrictExam) {
        window.Hoa12StrictExam.initToggleUI();
        window.Hoa12StrictExam.checkAbandonedSession(state.questions, (examObj, reason) => {
          state.exam = examObj;
          switchTab('exam');
          document.getElementById('exam-lobby')?.classList.add('hidden');
          submitExam(reason);
          toast('🛡️ Đã tự động nộp bài thi nghiêm túc trước đó do tải lại / thoát trang.');
        });
      }
      lucide.createIcons();
    }

    window.addEventListener('DOMContentLoaded', init);

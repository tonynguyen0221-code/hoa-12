// =========================================================================
// Hóa Học 12 Studio — DataManager (v2.0)
// Quản lý manifest, tải JSON theo nhu cầu, cache, kiểm tra lỗi & chống XSS
// =========================================================================
(function (global) {
  'use strict';

  const ALLOWED_TAGS = new Set([
    'b','strong','i','em','u','sub','sup','br','p','div','span','ul','ol','li',
    'table','thead','tbody','tr','th','td','img','code','small','sup','sub'
  ]);
  const ALLOWED_ATTRS = new Set(['class','src','alt','data-zoom-src','data-zoom-cap','colspan','rowspan','loading','decoding']);

  function sanitizeHtml(raw) {
    if (typeof raw !== 'string') return '';
    // Quick exit if no tags
    if (raw.indexOf('<') === -1) return raw;
    try {
      const tpl = document.createElement('template');
      tpl.innerHTML = raw;
      const walk = (node) => {
        const children = Array.from(node.childNodes);
        for (const ch of children) {
          if (ch.nodeType === Node.ELEMENT_NODE) {
            const tag = ch.tagName.toLowerCase();
            if (!ALLOWED_TAGS.has(tag)) {
              const text = document.createTextNode(ch.textContent || '');
              node.replaceChild(text, ch);
              continue;
            }
            for (const attr of Array.from(ch.attributes)) {
              const name = attr.name.toLowerCase();
              const val = (attr.value || '').trim();
              if (!ALLOWED_ATTRS.has(name)) {
                ch.removeAttribute(attr.name);
                continue;
              }
              if ((name === 'src' || name === 'data-zoom-src') && /^javascript:/i.test(val)) {
                ch.removeAttribute(attr.name);
              }
            }
            walk(ch);
          } else if (ch.nodeType === Node.COMMENT_NODE) {
            node.removeChild(ch);
          }
        }
      };
      walk(tpl.content);
      return tpl.innerHTML;
    } catch (e) {
      return raw.replace(/<script[\s\S]*?<\/script>/gi, '');
    }
  }

  function validateQuestion(q) {
    if (!q || typeof q !== 'object') return { ok: false, reason: 'Không phải object câu hỏi' };
    if (!q.id || typeof q.id !== 'string') return { ok: false, reason: 'Thiếu trường id hợp lệ' };
    if (!['mcq', 'tf', 'sa'].includes(q.type)) return { ok: false, reason: `Loại câu hỏi không hợp lệ (${q.type})` };
    if (typeof q.stem !== 'string' || !q.stem.trim()) return { ok: false, reason: `Câu ${q.id}: thiếu nội dung stem` };
    if (q.type === 'mcq') {
      if (!Array.isArray(q.options) || q.options.length < 2) return { ok: false, reason: `Câu ${q.id}: options MCQ không hợp lệ` };
      if (!['A', 'B', 'C', 'D'].includes(String(q.answer || '').trim().toUpperCase())) {
        return { ok: false, reason: `Câu ${q.id}: đáp án MCQ phải là A/B/C/D` };
      }
    } else if (q.type === 'tf') {
      if (!Array.isArray(q.statements) || q.statements.length !== 4) {
        return { ok: false, reason: `Câu ${q.id}: câu Đúng/Sai phải có 4 ý` };
      }
      for (const s of q.statements) {
        if (typeof s.ans !== 'boolean') return { ok: false, reason: `Câu ${q.id}: ý ${s.label} thiếu ans boolean` };
      }
    } else if (q.type === 'sa') {
      if (q.answer === undefined || q.answer === null || String(q.answer).trim() === '') {
        return { ok: false, reason: `Câu ${q.id}: thiếu đáp án trả lời ngắn` };
      }
    }
    return { ok: true };
  }

  function sanitizeQuestion(q) {
    const copy = Object.assign({}, q);
    copy.stem = sanitizeHtml(copy.stem);
    if (Array.isArray(copy.options)) copy.options = copy.options.map(sanitizeHtml);
    if (Array.isArray(copy.statements)) {
      copy.statements = copy.statements.map(s => Object.assign({}, s, {
        text: sanitizeHtml(s.text),
        trap: s.trap ? sanitizeHtml(s.trap) : ''
      }));
    }
    if (Array.isArray(copy.hints)) copy.hints = copy.hints.map(sanitizeHtml);
    if (typeof copy.solution === 'string') copy.solution = sanitizeHtml(copy.solution);
    if (typeof copy.traps === 'string') copy.traps = sanitizeHtml(copy.traps);
    return copy;
  }

  const DataManager = {
    manifest: null,
    bankCache: new Map(),     // bankId -> Array<Question>
    inFlight: new Map(),      // bankId -> Promise
    allLoaded: false,

    async loadManifest(url = 'data/manifest.json') {
      if (this.manifest) return this.manifest;
      const res = await fetch(url, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`Không tải được manifest (${res.status})`);
      const data = await res.json();
      if (!data || !Array.isArray(data.banks)) throw new Error('Cấu trúc manifest.json không hợp lệ');
      this.manifest = data;
      return data;
    },

    async loadBank(bankMeta) {
      if (this.bankCache.has(bankMeta.id)) return this.bankCache.get(bankMeta.id);
      if (this.inFlight.has(bankMeta.id)) return this.inFlight.get(bankMeta.id);
      const p = fetch(bankMeta.path, { cache: 'no-cache' })
        .then(res => {
          if (!res.ok) throw new Error(`Lỗi tải ${bankMeta.path} (${res.status})`);
          return res.json();
        })
        .then(raw => {
          const arr = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.questions) ? raw.questions : null);
          if (!arr) throw new Error(`Dữ liệu ${bankMeta.id} không phải mảng`);
          this.bankCache.set(bankMeta.id, arr);
          this.inFlight.delete(bankMeta.id);
          return arr;
        })
        .catch(err => {
          this.inFlight.delete(bankMeta.id);
          throw err;
        });
      this.inFlight.set(bankMeta.id, p);
      return p;
    },

    async loadAllBanks(onProgress) {
      const manifest = await this.loadManifest();
      const total = manifest.banks.length;
      let done = 0;
      const seenIds = new Set();
      const merged = [];
      const errors = [];

      const results = await Promise.allSettled(
        manifest.banks.map(async (b) => {
          const qs = await this.loadBank(b);
          done += 1;
          if (typeof onProgress === 'function') onProgress(done, total, b);
          return { bank: b, qs };
        })
      );

      for (const r of results) {
        if (r.status === 'rejected') {
          errors.push(r.reason ? r.reason.message : 'Lỗi tải dữ liệu');
          continue;
        }
        for (const q of r.value.qs) {
          if (seenIds.has(q.id)) {
            errors.push(`Trùng ID: ${q.id}`);
            continue;
          }
          seenIds.add(q.id);
          q._bankId = r.value.bank.id;
          q._bankGroup = r.value.bank.group || '';
          merged.push(q);
        }
      }
      this.allLoaded = true;
      return { questions: merged, errors, manifest };
    },

    validateAndSanitizeImport(arr, existingIdsSet) {
      const accepted = [];
      const skipped = [];
      const localSeen = new Set();
      for (const item of arr) {
        const check = validateQuestion(item);
        if (!check.ok) {
          skipped.push(check.reason);
          continue;
        }
        if (existingIdsSet.has(item.id) || localSeen.has(item.id)) {
          skipped.push(`Trùng ID: ${item.id}`);
          continue;
        }
        localSeen.add(item.id);
        accepted.push(sanitizeQuestion(item));
      }
      return { accepted, skipped };
    },

    sanitizeHtml,
    validateQuestion,
    sanitizeQuestion
  };

  global.DataManager = DataManager;
})(window);

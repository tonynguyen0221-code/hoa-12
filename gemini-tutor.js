// Hóa Học 12 Studio — Gia sư AI Gemini (gọi an toàn qua Supabase Edge Function)
(function () {
  const EDGE_URL = 'https://kjaobctdmyawxqabgylp.supabase.co/functions/v1/gemini-tutor';
  const SUPABASE_KEY = 'sb_publishable_2MzMBwtAlScTo8Bup4eCZA_WGsOM-Is';

  const QUICK_PROMPTS = [
    'Mẹo giải nhanh bài tập điện phân',
    'So sánh Glucose, Fructose, Saccharose',
    'Cách nhớ nhanh dãy điện hóa kim loại',
    'Các bẫy hay gặp ở câu Đúng/Sai Hóa 12'
  ];

  const state = {
    open: false,
    loading: false,
    lastSentAt: 0,
    messages: [], // { role: 'user' | 'model', text, imageDataUrl? }
    pendingImage: null // { dataUrl, base64, mimeType }
  };

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function stripHtml(html) {
    const tmp = document.createElement('div');
    tmp.innerHTML = html || '';
    return (tmp.textContent || tmp.innerText || '').replace(/\s+/g, ' ').trim();
  }

  function formatAiText(raw) {
    let s = esc(raw || '');
    // Bold **...**
    s = s.replace(/\*\*(.+?)\*\*/g, '<strong class="font-bold text-slate-900 dark:text-white">$1</strong>');
    // Inline code `...`
    s = s.replace(/`([^`]+)`/g, '<code class="px-1 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700 text-[11px] font-mono">$1</code>');
    // Line breaks
    s = s.replace(/\n/g, '<br>');
    return s;
  }

  async function compressToBase64(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const maxW = 1024;
        let w = img.width, h = img.height;
        if (w > maxW) {
          h = Math.round((h * maxW) / w);
          w = maxW;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        const base64 = dataUrl.split(',')[1] || '';
        resolve({ dataUrl, base64, mimeType: 'image/jpeg' });
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Không đọc được ảnh'));
      };
      img.src = url;
    });
  }

  function ensureUI() {
    if (document.getElementById('gemini-fab')) return;

    const wrap = document.createElement('div');
    wrap.innerHTML = `
      <!-- Floating Gemini AI Tutor Button -->
      <button id="gemini-fab" type="button" title="Hỏi Gia sư AI Gemini"
        class="fixed bottom-5 right-4 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 hover:brightness-110 active:scale-95 text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-indigo-500/35 transition">
        <i data-lucide="sparkles" class="w-4 h-4"></i>
        <span>Gia sư AI</span>
      </button>

      <!-- Gemini Drawer Modal -->
      <div id="gemini-modal" style="display:none" class="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4">
        <div class="bg-white dark:bg-slate-900 w-full sm:max-w-lg h-[86vh] sm:h-[80vh] rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden">
          <!-- Header -->
          <div class="px-4 py-3.5 border-b border-slate-200/80 dark:border-slate-800 bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 text-white flex items-center justify-between gap-2">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-9 h-9 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center shrink-0">
                <i data-lucide="sparkles" class="w-5 h-5"></i>
              </div>
              <div class="min-w-0">
                <div class="font-extrabold text-sm truncate">Gia sư Hóa 12 AI (Gemini)</div>
                <div class="text-[11px] text-white/80 truncate">Giải bài tập, soi bẫy &amp; cân bằng PTHH 24/7</div>
              </div>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button id="gemini-clear-btn" type="button" title="Cuộc trò chuyện mới" class="p-2 rounded-xl hover:bg-white/15 transition">
                <i data-lucide="trash-2" class="w-4 h-4"></i>
              </button>
              <button id="gemini-close-btn" type="button" title="Đóng" class="p-2 rounded-xl hover:bg-white/15 transition">
                <i data-lucide="x" class="w-4 h-4"></i>
              </button>
            </div>
          </div>

          <!-- Messages -->
          <div id="gemini-messages" class="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/70 dark:bg-slate-950/40"></div>

          <!-- Composer -->
          <div class="p-3 border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div id="gemini-img-wrap" style="display:none" class="mb-2 relative inline-block">
              <img id="gemini-img-preview" alt="Ảnh đề bài" class="max-h-24 rounded-xl border border-slate-200 dark:border-slate-700" />
              <button id="gemini-img-clear" type="button" class="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center">
                <i data-lucide="x" class="w-3 h-3"></i>
              </button>
            </div>
            <form id="gemini-form" class="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 rounded-2xl p-1.5 border border-slate-200/70 dark:border-slate-700/70">
              <label class="p-2 rounded-xl hover:bg-white dark:hover:bg-slate-700 cursor-pointer text-slate-500 shrink-0 transition" title="Chụp/chọn ảnh đề bài">
                <i data-lucide="image-plus" class="w-4 h-4"></i>
                <input id="gemini-img-input" type="file" accept="image/*" class="hidden" />
              </label>
              <input id="gemini-input" type="text" maxlength="2500" placeholder="Hỏi bài Hóa 12 hoặc gửi ảnh đề..." class="flex-1 bg-transparent px-1.5 py-1.5 text-sm focus:outline-none" />
              <button id="gemini-send-btn" type="submit" class="px-3.5 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:brightness-110 disabled:opacity-50 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shrink-0 transition">
                <i data-lucide="send" class="w-3.5 h-3.5"></i>
                <span>Gửi</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);

    // Events
    document.getElementById('gemini-fab').addEventListener('click', () => openModal());
    document.getElementById('gemini-close-btn').addEventListener('click', () => closeModal());
    document.getElementById('gemini-modal').addEventListener('click', (e) => {
      if (e.target.id === 'gemini-modal') closeModal();
    });
    document.getElementById('gemini-clear-btn').addEventListener('click', () => {
      state.messages = [];
      state.pendingImage = null;
      document.getElementById('gemini-img-wrap').style.display = 'none';
      renderMessages();
    });
    document.getElementById('gemini-img-input').addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      e.target.value = '';
      if (!f) return;
      try {
        const res = await compressToBase64(f);
        state.pendingImage = res;
        document.getElementById('gemini-img-preview').src = res.dataUrl;
        document.getElementById('gemini-img-wrap').style.display = 'inline-block';
      } catch (_) {}
    });
    document.getElementById('gemini-img-clear').addEventListener('click', () => {
      state.pendingImage = null;
      document.getElementById('gemini-img-wrap').style.display = 'none';
    });
    document.getElementById('gemini-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = document.getElementById('gemini-input');
      const text = inp.value.trim();
      if (!text && !state.pendingImage) return;
      inp.value = '';
      sendMessage(text || 'Hãy giải chi tiết bài tập Hóa học trong ảnh này giúp mình.');
    });

    renderMessages();
    if (window.lucide) window.lucide.createIcons();
  }

  function openModal() {
    ensureUI();
    state.open = true;
    document.getElementById('gemini-modal').style.display = 'flex';
    renderMessages();
    setTimeout(() => document.getElementById('gemini-input')?.focus(), 100);
  }

  function closeModal() {
    state.open = false;
    const m = document.getElementById('gemini-modal');
    if (m) m.style.display = 'none';
  }

  function renderMessages() {
    const box = document.getElementById('gemini-messages');
    if (!box) return;

    if (state.messages.length === 0) {
      box.innerHTML = `
        <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-3">
          <div class="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">Chào bạn! Mình là Gia sư Hóa 12 AI 👋</div>
          <p class="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">Bạn có thể hỏi bất kỳ câu nào về chương trình Hóa 12 GDPT 2018, gửi ảnh chụp đề bài, hoặc bấm biểu tượng <strong>✨</strong> ngay trên từng câu hỏi trong ngân hàng đề.</p>
          <div class="flex flex-wrap gap-1.5 pt-1">
            ${QUICK_PROMPTS.map(q => `<button type="button" data-gemini-quick="${esc(q)}" class="px-2.5 py-1.5 rounded-xl bg-violet-50 dark:bg-violet-950/40 border border-violet-200/70 dark:border-violet-800 text-[11px] font-semibold text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/50 transition text-left">${esc(q)}</button>`).join('')}
          </div>
        </div>
      `;
      box.querySelectorAll('[data-gemini-quick]').forEach(btn => {
        btn.addEventListener('click', () => sendMessage(btn.dataset.geminiQuick));
      });
      return;
    }

    box.innerHTML = state.messages.map(m => {
      const isUser = m.role === 'user';
      return `
        <div class="flex ${isUser ? 'justify-end' : 'justify-start'} gap-2">
          ${!isUser ? '<span class="w-7 h-7 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">AI</span>' : ''}
          <div class="max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm leading-relaxed ${isUser ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-br-sm' : 'bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-bl-sm'}">
            ${m.imageDataUrl ? `<img src="${m.imageDataUrl}" alt="Ảnh gửi AI" class="mb-2 max-h-48 max-w-full rounded-xl object-contain" />` : ''}
            <div>${isUser ? esc(m.text).replace(/\n/g, '<br>') : formatAiText(m.text)}</div>
          </div>
        </div>
      `;
    }).join('') + (state.loading ? `
      <div class="flex justify-start gap-2">
        <span class="w-7 h-7 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">AI</span>
        <div class="px-3.5 py-2.5 rounded-2xl rounded-bl-sm bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400">
          Đang suy nghĩ lời giải...
        </div>
      </div>
    ` : '');

    box.scrollTop = box.scrollHeight;
  }

  async function sendMessage(text) {
    if (state.loading) return;
    const now = Date.now();
    if (now - state.lastSentAt < 2500) return;
    state.lastSentAt = now;

    const img = state.pendingImage;
    state.pendingImage = null;
    const imgWrap = document.getElementById('gemini-img-wrap');
    if (imgWrap) imgWrap.style.display = 'none';

    state.messages.push({
      role: 'user',
      text,
      imageDataUrl: img ? img.dataUrl : null
    });
    state.loading = true;
    const sendBtn = document.getElementById('gemini-send-btn');
    if (sendBtn) sendBtn.disabled = true;
    renderMessages();

    // Build compact history (last 8 text turns + current message with optional image)
    const history = state.messages.slice(-9, -1).map(m => ({
      role: m.role,
      text: m.text
    }));

    try {
      const resp = await fetch(EDGE_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_KEY
        },
        body: JSON.stringify({
          message: text,
          history,
          imageBase64: img ? img.base64 : null,
          imageMimeType: img ? img.mimeType : null
        })
      });

      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || data.error) {
        const errMsg = data.error || `Lỗi kết nối (${resp.status}). Kiểm tra lại Edge Function "gemini-tutor" và Secret GEMINI_API_KEY trên Supabase.`;
        state.messages.push({ role: 'model', text: '⚠️ ' + errMsg });
      } else {
        state.messages.push({ role: 'model', text: data.reply || 'Mình chưa nhận được câu trả lời, bạn thử hỏi lại nhé!' });
      }
    } catch (err) {
      state.messages.push({ role: 'model', text: '⚠️ Không gọi được máy chủ AI. Hãy đảm bảo đã Deploy Edge Function `gemini-tutor` trên Supabase.' });
    } finally {
      state.loading = false;
      if (sendBtn) sendBtn.disabled = false;
      renderMessages();
    }
  }

  function explainQuestion(q) {
    if (!q) return;
    openModal();
    const parts = [];
    parts.push(`Hãy giải thích chi tiết và chỉ ra các bẫy dễ sai của câu Hóa học sau:`);
    parts.push(`Đề bài: ${stripHtml(q.stem)}`);
    if (Array.isArray(q.options) && q.options.length) {
      const labels = ['A', 'B', 'C', 'D'];
      parts.push(q.options.map((o, i) => `${labels[i] || (i + 1)}. ${stripHtml(o)}`).join('\n'));
    }
    if (Array.isArray(q.statements) && q.statements.length) {
      const labels = ['a', 'b', 'c', 'd'];
      parts.push(q.statements.map((st, i) => `${labels[i] || (i + 1)}) ${stripHtml(st.text || st)}`).join('\n'));
    }
    sendMessage(parts.join('\n'));
  }

  window.Hoa12Gemini = {
    open: openModal,
    explainQuestion
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ensureUI);
  } else {
    ensureUI();
  }
})();

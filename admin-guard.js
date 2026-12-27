// Hóa Học 12 Studio — Bảo vệ toàn web: Chặn & Cảnh cáo người dùng theo Realtime (Supabase)
(function () {
  const SUPABASE_URL = 'https://kjaobctdmyawxqabgylp.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_2MzMBwtAlScTo8Bup4eCZA_WGsOM-Is';
  const LS_PROFILE = 'hoa12_comm_profile_v1';
  const LS_DISMISSED_WARNS = 'hoa12_dismissed_warns_v1';
  const LS_ADMIN_PIN = 'hoa12_comm_admin_pin_v1';

  let sb = null;
  let rt = null;

  function getClientId() {
    try {
      const raw = localStorage.getItem(LS_PROFILE);
      if (raw) {
        const p = JSON.parse(raw);
        if (p && p.clientId) return p.clientId;
      }
    } catch (_) {}
    const cid = 'u_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
    try {
      localStorage.setItem(LS_PROFILE, JSON.stringify({ clientId: cid, name: '', role: 'Mục tiêu 9+ Hóa' }));
    } catch (_) {}
    return cid;
  }

  function getDismissed() {
    try { return new Set(JSON.parse(localStorage.getItem(LS_DISMISSED_WARNS) || '[]')); } catch (_) { return new Set(); }
  }
  function saveDismissed(set) {
    try { localStorage.setItem(LS_DISMISSED_WARNS, JSON.stringify([...set])); } catch (_) {}
  }

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showBanLock(ban) {
    let el = document.getElementById('hoa12-ban-lock');
    if (!el) {
      el = document.createElement('div');
      el.id = 'hoa12-ban-lock';
      el.style.cssText = 'position:fixed;inset:0;z-index:999999;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(15,23,42,0.96);backdrop-filter:blur(8px);';
      document.body.appendChild(el);
    }
    const reason = esc(ban?.reason || 'Vi phạm nội quy cộng đồng Hóa Học 12 Studio.');
    const when = ban?.banned_at ? new Date(ban.banned_at).toLocaleString('vi-VN') : '';
    el.innerHTML = `
      <div style="max-width:420px;width:100%;background:#ffffff;color:#0f172a;border-radius:24px;padding:28px;text-align:center;box-shadow:0 25px 50px rgba(0,0,0,0.45);font-family:Inter,system-ui,sans-serif;">
        <div style="width:56px;height:56px;border-radius:18px;background:#fee2e2;color:#dc2626;display:flex;align-items:center;justify-content:center;margin:0 auto 14px;font-size:26px;font-weight:900;">⛔</div>
        <h2 style="font-size:20px;font-weight:800;margin:0 0 8px;">Tài khoản đã bị khóa truy cập</h2>
        <p style="font-size:13px;color:#475569;line-height:1.55;margin:0 0 14px;">Quản trị viên đã tạm chặn thiết bị này sử dụng <strong>Hóa Học 12 Studio</strong>.</p>
        <div style="background:#fef2f2;border:1px solid #fecaca;color:#991b1b;border-radius:14px;padding:12px 14px;font-size:13px;text-align:left;line-height:1.5;">
          <strong>Lý do:</strong> ${reason}
          ${when ? `<div style="font-size:11px;color:#b91c1c;margin-top:4px;">Thời điểm: ${esc(when)}</div>` : ''}
        </div>
        <p style="font-size:11px;color:#64748b;margin:14px 0 0;">Nếu cho rằng đây là nhầm lẫn, vui lòng liên hệ Admin để được xem xét gỡ chặn.</p>
      </div>
    `;
    document.body.style.overflow = 'hidden';
  }

  function clearBanLock() {
    const el = document.getElementById('hoa12-ban-lock');
    if (el) el.remove();
    document.body.style.overflow = '';
  }

  function showWarningPopup(warn) {
    if (!warn || !warn.id) return;
    const dismissed = getDismissed();
    if (dismissed.has(warn.id)) return;
    if (document.getElementById('hoa12-warn-popup')) return;

    const el = document.createElement('div');
    el.id = 'hoa12-warn-popup';
    el.style.cssText = 'position:fixed;inset:0;z-index:999990;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(15,23,42,0.72);backdrop-filter:blur(6px);';
    const msg = esc(warn.message || 'Vui lòng tuân thủ nội quy và giữ thái độ tôn trọng khi sử dụng web.');
    const when = warn.created_at ? new Date(warn.created_at).toLocaleString('vi-VN') : '';
    el.innerHTML = `
      <div style="max-width:420px;width:100%;background:#ffffff;color:#0f172a;border-radius:24px;padding:24px;box-shadow:0 25px 50px rgba(0,0,0,0.35);font-family:Inter,system-ui,sans-serif;">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
          <span style="width:40px;height:40px;border-radius:14px;background:#fef3c7;color:#d97706;display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0;">⚠️</span>
          <div>
            <div style="font-size:16px;font-weight:800;color:#92400e;">Cảnh cáo từ Quản trị viên</div>
            ${when ? `<div style="font-size:11px;color:#64748b;">${esc(when)}</div>` : ''}
          </div>
        </div>
        <div style="background:#fffbeb;border:1px solid #fde68a;color:#78350f;border-radius:14px;padding:12px 14px;font-size:13px;line-height:1.55;margin-bottom:16px;">
          ${msg}
        </div>
        <button id="hoa12-warn-ok" type="button" style="width:100%;padding:11px 16px;border:0;border-radius:14px;background:linear-gradient(135deg,#f59e0b,#ea580c);color:#ffffff;font-size:13px;font-weight:800;cursor:pointer;">
          Tôi đã đọc và cam kết tuân thủ
        </button>
      </div>
    `;
    document.body.appendChild(el);
    document.getElementById('hoa12-warn-ok')?.addEventListener('click', () => {
      dismissed.add(warn.id);
      saveDismissed(dismissed);
      el.remove();
    });
  }

  function hasLocalAdminPin() {
    try { return Boolean(localStorage.getItem(LS_ADMIN_PIN)); } catch (_) { return false; }
  }

  async function checkStatus() {
    if (!window.supabase || typeof window.supabase.createClient !== 'function') return;
    if (!sb) sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    const cid = getClientId();

    // Never lock out a browser holding an Admin PIN session if accidentally clicked
    const { data: banData, error: banErr } = await sb
      .from('community_bans')
      .select('*')
      .eq('client_id', cid)
      .maybeSingle();

    if (!banErr) {
      if (banData && !hasLocalAdminPin()) {
        showBanLock(banData);
        return;
      } else {
        clearBanLock();
      }
    }

    const { data: warns, error: warnErr } = await sb
      .from('community_warnings')
      .select('*')
      .eq('client_id', cid)
      .order('created_at', { ascending: false })
      .limit(1);

    if (!warnErr && Array.isArray(warns) && warns.length > 0) {
      showWarningPopup(warns[0]);
    }

    if (!rt) {
      rt = sb
        .channel('hoa12-admin-guard-' + cid)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'community_bans', filter: `client_id=eq.${cid}` }, (payload) => {
          if (payload.eventType === 'DELETE') clearBanLock();
          else if (payload.new && !hasLocalAdminPin()) showBanLock(payload.new);
        })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'community_warnings', filter: `client_id=eq.${cid}` }, (payload) => {
          if (payload.new) showWarningPopup(payload.new);
        })
        .subscribe();
    }
  }

  window.Hoa12Guard = { checkStatus };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', checkStatus);
  } else {
    checkStatus();
  }
})();

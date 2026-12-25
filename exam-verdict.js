/* === HÓA HỌC 12 STUDIO — EXAM VERDICT: VOICE + VIDEO-FIRST -> COLOR-MATCHED CARD (v2.320) === */
(function () {
  'use strict';

  function resolveMediaSrc(path) {
    if (!path) return '';
    const map = window.__HOA12_VERDICT_MEDIA_MAP;
    if (map && Object.prototype.hasOwnProperty.call(map, path)) {
      return map[path];
    }
    return path;
  }

  function getVerdict(scale10, isTinhHoa) {
    const s = Math.max(0, Math.min(10, Math.round((Number(scale10) || 0) * 100) / 100));

    // Cutscene 1: 0.00 – 1.00 (Kinetic Black Intro -> B&W Impact -> Imperial Decree "TỬ" Seal)
    if (s <= 1.0) {
      if (isTinhHoa) {
        return {
          tier: 'decree-tinhhoa',
          scene: 'decree',
          audio: s <= 0 ? 'audio/verdict/std_zero.mp3' : 'audio/verdict/th_decree.mp3',
          introWords: ['ĐẤU TRƯỜNG', 'CỦA THẦN', 'ÁN TỬ.'],
          modeLabel: 'ÁN LỆNH ĐỀ TINH HOA',
          icon: '☠️',
          title: 'ÁN TỬ — ĐẤU TRƯỜNG THẦN',
          quote: s <= 0
            ? 'Đồ ngốc.'
            : 'Đồ ngốc lạc vào đấu trường của thần. Bay màu ngay cửa ải đầu tiên.',
          theme: 'roast-crimson',
          effect: 'shake',
          confetti: false
        };
      }
      return {
        tier: 'decree-std',
        scene: 'decree',
        audio: s <= 0 ? 'audio/verdict/std_zero.mp3' : 'audio/verdict/std_decree.mp3',
        introWords: ['KẾT QUẢ', 'ĐÃ ĐỊNH', 'ÁN TỬ.'],
        modeLabel: 'SẮC LỆNH PHÁN QUYẾT',
        icon: '☠️',
        title: s <= 0 ? 'ĐỒ NGỐC' : 'TỬ TRẬN',
        quote: s <= 0 ? 'Đồ ngốc.' : 'Tử trận ngay vạch xuất phát.',
        theme: 'roast-crimson',
        effect: 'shake',
        confetti: false
      };
    }

    if (isTinhHoa) {
      if (s < 3) {
        return {
          tier: 'mythic-low',
          audio: 'audio/verdict/th_low.mp3',
          modeLabel: 'ĐỀ TINH HOA • PHÁN QUYẾT',
          icon: '💀',
          title: 'LẠC VÀO ĐẤU TRƯỜNG THẦN',
          quote: 'Đồ ngốc lạc vào đấu trường của thần. Quay xe về đề thường gấp.',
          theme: 'roast-crimson',
          effect: 'shake',
          confetti: false
        };
      }
      if (s < 5) {
        return {
          tier: 'mythic-fail',
          audio: 'audio/verdict/th_fail.mp3',
          modeLabel: 'ĐỀ TINH HOA • PHÁN QUYẾT',
          icon: '🎯',
          title: 'BIA TẬP BẮN HẠNG BÉT',
          quote: 'Bia tập bắn hạng bét. Đề này không dành cho kẻ yếu.',
          theme: 'roast-rose',
          effect: 'shake',
          confetti: false
        };
      }
      if (s < 7) {
        return {
          tier: 'mythic-mid',
          audio: 'audio/verdict/th_mid.mp3',
          modeLabel: 'ĐỀ TINH HOA • PHÁN QUYẾT',
          icon: '🩹',
          title: 'SỐNG SÓT ĐÁY TINH HOA',
          quote: 'Sống sót ở đáy xã hội Tinh Hoa. Ít ra chưa bay màu.',
          theme: 'slate-steel',
          effect: 'pop',
          confetti: false
        };
      }
      if (s < 8) {
        return {
          tier: 'mythic-knight',
          audio: 'audio/verdict/th_knight.mp3',
          modeLabel: 'ĐỀ TINH HOA • PHÁN QUYẾT',
          icon: '🛡️',
          title: 'KỴ SĨ GÁC CỔNG',
          quote: 'Đủ tư chất làm kỵ sĩ gác cổng cho giới thượng lưu.',
          theme: 'royal-blue',
          effect: 'pop',
          confetti: true
        };
      }
      if (s < 9) {
        return {
          tier: 'mythic-noble',
          audio: 'audio/verdict/th_noble.mp3',
          modeLabel: 'ĐỀ TINH HOA • PHÁN QUYẾT',
          icon: '⚜️',
          title: 'QUÝ TỘC ĐỊA NGỤC',
          quote: 'Quý tộc thực thụ giữa địa ngục đề khó.',
          theme: 'noble-purple',
          effect: 'pop',
          confetti: true
        };
      }
      if (s < 10) {
        return {
          tier: 'mythic-demigod',
          audio: 'audio/verdict/th_demigod.mp3',
          modeLabel: 'ĐỀ TINH HOA • PHÁN QUYẾT',
          icon: '⚡',
          title: 'Á THẦN TINH HOA',
          quote: 'Á thần. Chỉ thiếu một dấu phẩy để chạm đỉnh hoàn mỹ.',
          theme: 'demigod-violet',
          effect: 'pop',
          confetti: true
        };
      }
      // Cutscene 3: 10.00 Đề Tinh Hoa — Blinding White-Gold Video -> Radiant Gold Card
      return {
        tier: 'mythic-apex',
        scene: 'video-first',
        video: 'videos/verdict/tinhhoa-10-gold.mp4',
        poster: 'images/verdict/apex-titan-planet.webp',
        ctaText: 'Bước tiếp vào chiến trường & Xem bài',
        modeLabel: 'ĐỀ TINH HOA • ĐỈNH CAO TUYỆT ĐỐI',
        icon: '👑',
        title: 'KẺ ĐỨNG TRÊN ĐỈNH',
        quote: 'Kẻ đứng trên đỉnh, người có quyền nhìn xuống thế giới này với sự kiêu ngạo tuyệt đối — nhưng nên nhớ, chiến trường thật sự vẫn chưa bắt đầu.',
        theme: 'radiant-gold',
        confettiPalette: 'radiant-gold',
        effect: 'pop',
        confetti: 'epic'
      };
    }

    // Standard mock exam (1.01 – 10.00)
    if (s < 3) {
      return {
        tier: 'std-trash',
        audio: 'audio/verdict/std_trash.mp3',
        modeLabel: 'THI THỬ • PHÁN QUYẾT',
        icon: '🪦',
        title: 'PHẾ PHẨM',
        quote: 'Phế phẩm. Khoanh bừa còn cao hơn.',
        theme: 'roast-crimson',
        effect: 'shake',
        confetti: false
      };
    }
    if (s < 5) {
      return {
        tier: 'std-peasant',
        audio: 'audio/verdict/std_peasant.mp3',
        modeLabel: 'THI THỬ • PHÁN QUYẾT',
        icon: '🌾',
        title: 'TIỆN DÂN',
        quote: 'Đồ tiện dân chưa thuộc nổi mặt chữ.',
        theme: 'roast-rose',
        effect: 'shake',
        confetti: false
      };
    }
    if (s < 6) {
      return {
        tier: 'std-low-avg',
        audio: 'audio/verdict/std_low_avg.mp3',
        modeLabel: 'THI THỬ • PHÁN QUYẾT',
        icon: '🪙',
        title: 'TRUNG BÌNH THẤP KÉM',
        quote: 'Đồ trung bình thấp kém.',
        theme: 'slate-steel',
        effect: 'pop',
        confetti: false
      };
    }
    if (s < 7) {
      return {
        tier: 'std-grunt',
        audio: 'audio/verdict/std_grunt.mp3',
        modeLabel: 'THI THỬ • PHÁN QUYẾT',
        icon: '🛡️',
        title: 'LÍNH QUÈN',
        quote: 'Lính quèn ngoài cổng thành, chưa đủ tuổi ngồi chung mâm.',
        theme: 'slate-steel',
        effect: 'pop',
        confetti: false
      };
    }
    if (s < 8) {
      return {
        tier: 'std-commoner',
        audio: 'audio/verdict/std_commoner.mp3',
        modeLabel: 'THI THỬ • PHÁN QUYẾT',
        icon: '🏘️',
        title: 'THƯỜNG DÂN',
        quote: 'Hế lô đồ thường dân.',
        theme: 'royal-blue',
        effect: 'pop',
        confetti: false
      };
    }
    if (s < 8.5) {
      return {
        tier: 'std-nouveau',
        audio: 'audio/verdict/std_nouveau.mp3',
        modeLabel: 'THI THỬ • PHÁN QUYẾT',
        icon: '💰',
        title: 'NHÀ GIÀU MỚI NỔI',
        quote: 'Đồ nhà giàu mới nổi.',
        theme: 'emerald-gold',
        effect: 'pop',
        confetti: true
      };
    }
    if (s < 9) {
      return {
        tier: 'std-gate',
        audio: 'audio/verdict/std_gate.mp3',
        modeLabel: 'THI THỬ • PHÁN QUYẾT',
        icon: '💎',
        title: 'CẬN VỆ DINH THỰ',
        quote: 'Có mùi tiền rồi, nhưng vẫn chỉ là kẻ chầu rìa dinh thự.',
        theme: 'emerald-gold',
        effect: 'pop',
        confetti: true
      };
    }
    if (s < 9.5) {
      return {
        tier: 'std-noble',
        audio: 'audio/verdict/std_noble.mp3',
        modeLabel: 'THI THỬ • THĂNG HẠNG QUÝ TỘC',
        icon: '⚜️',
        title: 'QUÝ TỘC MỚI',
        quote: 'Chào mừng đến thế giới của quý tộc, người mới.',
        theme: 'noble-purple',
        effect: 'pop',
        confetti: true
      };
    }
    if (s < 10) {
      return {
        tier: 'std-duke',
        audio: 'audio/verdict/std_duke.mp3',
        modeLabel: 'THI THỬ • ĐẠI CÔNG TƯỚC',
        icon: '⚔️',
        title: 'ĐẠI CÔNG TƯỚC',
        quote: 'Đại công tước cận kề ngai vàng. Thiếu đúng một nhát để soán ngôi.',
        theme: 'demigod-violet',
        effect: 'pop',
        confetti: true
      };
    }
    // Cutscene 2: 10.00 Đề thường — Pitch-Black / Blood-Moon Video -> Shadow Crimson-Black Card
    return {
      tier: 'std-king',
      scene: 'video-first',
      video: 'videos/verdict/king-10-dark.mp4',
      poster: 'images/verdict/king-throne-mountain.webp',
      ctaText: 'Lên ngai & Xem bài làm',
      modeLabel: 'THI THỬ • ĐĂNG QUANG QUỐC VƯƠNG',
      icon: '👑',
      title: 'QUỐC VƯƠNG',
      quote: 'Mời quốc vương lên ngai, nhưng đừng quên vẫn còn có những ngọn núi cao hơn.',
      theme: 'shadow-crimson',
      confettiPalette: 'shadow-crimson',
      effect: 'pop',
      confetti: 'epic'
    };
  }

  function escapeStr(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  let activeVoiceAudio = null;
  let activeVoiceTimer = null;

  function stopVoiceAudio() {
    if (activeVoiceTimer) {
      clearTimeout(activeVoiceTimer);
      activeVoiceTimer = null;
    }
    if (activeVoiceAudio) {
      try {
        activeVoiceAudio.pause();
        activeVoiceAudio.currentTime = 0;
        activeVoiceAudio.removeAttribute('src');
        activeVoiceAudio.load();
      } catch (_) {}
      activeVoiceAudio = null;
    }
  }

  function playVerdictVoice(audioPath, fallbackFn) {
    stopVoiceAudio();
    if (!audioPath) {
      if (typeof fallbackFn === 'function') fallbackFn();
      return;
    }
    try {
      const audio = new Audio(resolveMediaSrc(audioPath));
      audio.volume = 1.0;
      activeVoiceAudio = audio;
      let fellBack = false;
      const triggerFallback = () => {
        if (fellBack) return;
        fellBack = true;
        if (typeof fallbackFn === 'function') fallbackFn();
      };
      audio.addEventListener('error', triggerFallback, { once: true });
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          // Autoplay blocked — user can still tap "Nghe lại giọng đọc"
        });
      }
    } catch (_) {
      if (typeof fallbackFn === 'function') fallbackFn();
    }
  }

  function playDecreeSfx() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const dropAt = now + 1.28;

      const addSubDrop = (startAt, startFreq, endFreq, peak, dur) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(startFreq, startAt);
        osc.frequency.exponentialRampToValueAtTime(endFreq, startAt + dur);
        gain.gain.setValueAtTime(0.001, startAt);
        gain.gain.linearRampToValueAtTime(peak, startAt + 0.016);
        gain.gain.exponentialRampToValueAtTime(0.001, startAt + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startAt);
        osc.stop(startAt + dur + 0.05);
      };

      const addNoiseSlash = (startAt, dur, freqFrom, freqTo, peak) => {
        const bufSize = Math.floor(ctx.sampleRate * dur);
        const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(freqFrom, startAt);
        filter.frequency.exponentialRampToValueAtTime(freqTo, startAt + dur);
        filter.Q.value = 3.0;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, startAt);
        gain.gain.linearRampToValueAtTime(peak, startAt + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, startAt + dur);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start(startAt);
      };

      addSubDrop(now + 0.06, 95, 38, 0.22, 0.22);
      addSubDrop(now + 0.44, 105, 40, 0.26, 0.24);
      addSubDrop(now + 0.82, 125, 36, 0.34, 0.32);
      addNoiseSlash(dropAt, 0.22, 3400, 420, 0.16);
      addSubDrop(dropAt + 0.34, 150, 28, 0.42, 1.0);
      addNoiseSlash(dropAt + 0.34, 0.18, 950, 180, 0.18);

      setTimeout(() => { try { ctx.close(); } catch (_) {} }, 3500);
    } catch (_) {}
  }

  function playTierSfx(v) {
    if (!v) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      const note = (freq, startAt, dur, type, peak, slideTo) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type || 'triangle';
        osc.frequency.setValueAtTime(freq, startAt);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, startAt + dur);
        gain.gain.setValueAtTime(0.001, startAt);
        gain.gain.linearRampToValueAtTime(peak, startAt + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.001, startAt + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startAt);
        osc.stop(startAt + dur + 0.04);
      };

      const t = v.tier || '';
      if (t === 'std-trash' || t === 'std-peasant' || t === 'mythic-low' || t === 'mythic-fail') {
        note(293.66, now + 0.02, 0.22, 'sawtooth', 0.09);
        note(277.18, now + 0.25, 0.22, 'sawtooth', 0.09);
        note(261.63, now + 0.48, 0.22, 'sawtooth', 0.09);
        note(246.94, now + 0.72, 0.58, 'sawtooth', 0.10, 215.0);
      } else if (t === 'std-low-avg' || t === 'std-grunt' || t === 'mythic-mid') {
        note(185.0, now + 0.02, 0.16, 'triangle', 0.14, 150.0);
        note(146.83, now + 0.22, 0.28, 'triangle', 0.14, 118.0);
      } else if (t === 'std-commoner' || t === 'mythic-knight') {
        note(523.25, now + 0.02, 0.14, 'triangle', 0.15);
        note(659.25, now + 0.14, 0.14, 'triangle', 0.15);
        note(783.99, now + 0.26, 0.16, 'triangle', 0.16);
        note(880.00, now + 0.40, 0.36, 'sine', 0.17);
        note(523.25, now + 0.40, 0.36, 'triangle', 0.09);
      } else if (t === 'std-nouveau' || t === 'std-gate' || t === 'mythic-noble') {
        note(987.77, now + 0.02, 0.11, 'sine', 0.14);
        note(1318.51, now + 0.11, 0.28, 'sine', 0.16);
        note(1567.98, now + 0.18, 0.34, 'triangle', 0.12);
        note(1975.53, now + 0.24, 0.44, 'sine', 0.13);
      } else if (t === 'std-noble' || t === 'std-duke' || t === 'mythic-demigod') {
        note(392.00, now + 0.02, 0.16, 'triangle', 0.12);
        note(523.25, now + 0.16, 0.16, 'triangle', 0.13);
        note(659.25, now + 0.30, 0.18, 'triangle', 0.14);
        [523.25, 659.25, 783.99, 1046.5].forEach(f => note(f, now + 0.46, 0.72, 'triangle', 0.08));
      }
      setTimeout(() => { try { ctx.close(); } catch (_) {} }, 1900);
    } catch (_) {}
  }

  function buildConfettiHtml(level, paletteKey) {
    if (!level) return '';
    const count = level === 'epic' ? 38 : 22;
    let palette = ['#fbbf24', '#38bdf8', '#34d399', '#a78bfa', '#f472b6', '#facc15'];
    if (paletteKey === 'shadow-crimson') {
      palette = ['#ef4444', '#dc2626', '#f59e0b', '#fca5a5', '#ffffff', '#991b1b'];
    } else if (paletteKey === 'radiant-gold') {
      palette = ['#ffffff', '#fef9c3', '#fde047', '#facc15', '#f59e0b', '#fef08a'];
    } else if (level === 'epic') {
      palette = ['#fbbf24', '#f59e0b', '#fde047', '#c084fc', '#a855f7', '#ffffff'];
    }
    let out = '<div class="verdict-confetti-layer" aria-hidden="true">';
    for (let i = 0; i < count; i++) {
      const left = ((i * 37 + 13) % 96) + 2;
      const delay = ((i * 0.08) % 0.9).toFixed(2);
      const dur = (2.1 + ((i * 0.19) % 1.4)).toFixed(2);
      const color = palette[i % palette.length];
      const size = i % 3 === 0 ? 10 : (i % 2 === 0 ? 8 : 6);
      const rot = (i * 47) % 360;
      out += `<span class="verdict-confetti-piece" style="left:${left}%;background:${color};width:${size}px;height:${Math.round(size * 0.55)}px;animation-delay:${delay}s;animation-duration:${dur}s;--rot:${rot}deg"></span>`;
    }
    out += '</div>';
    return out;
  }

  function buildEmbersHtml(variant) {
    const count = 22;
    const colors = variant === 'radiant-gold'
      ? ['#ffffff', '#fef9c3', '#fde047', '#facc15', '#f59e0b']
      : variant === 'shadow-crimson'
        ? ['#ef4444', '#dc2626', '#f59e0b', '#fca5a5', '#ffffff']
        : ['#ef4444', '#dc2626', '#fca5a5', '#991b1b'];
    let out = '<div class="anime-embers-layer" aria-hidden="true">';
    for (let i = 0; i < count; i++) {
      const left = ((i * 43 + 7) % 96) + 2;
      const delay = ((i * 0.14) % 2.2).toFixed(2);
      const dur = (1.8 + ((i * 0.23) % 2.0)).toFixed(2);
      const size = 3 + (i % 4);
      const drift = ((i % 2 === 0 ? 1 : -1) * (18 + (i * 7) % 40)) + 'px';
      const color = colors[i % colors.length];
      out += `<span class="anime-ember" style="left:${left}%;width:${size}px;height:${size}px;background:${color};box-shadow:0 0 ${size * 3}px ${color};animation-delay:${delay}s;animation-duration:${dur}s;--drift:${drift}"></span>`;
    }
    out += '</div>';
    return out;
  }

  function buildTuCalligraphySealSvg() {
    return `
      <svg class="verdict-tu-svg" viewBox="0 0 220 220" xmlns="http://www.w3.org/2000/svg" aria-label="Ấn triện chữ TỬ">
        <defs>
          <filter id="tuInkRough" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" result="noise"/>
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.8" xChannelSelector="R" yChannelSelector="G"/>
          </filter>
        </defs>
        <g filter="url(#tuInkRough)">
          <rect x="14" y="14" width="192" height="192" rx="18" fill="rgba(153, 27, 27, 0.12)" stroke="#991b1b" stroke-width="7"/>
          <rect x="24" y="24" width="172" height="172" rx="11" fill="none" stroke="#b91c1c" stroke-width="2.2" stroke-dasharray="14 4 28 3"/>
          <circle cx="38" cy="40" r="3" fill="#991b1b" opacity="0.75"/>
          <circle cx="184" cy="44" r="2.2" fill="#991b1b" opacity="0.65"/>
          <circle cx="178" cy="182" r="3.2" fill="#991b1b" opacity="0.7"/>
          <circle cx="44" cy="176" r="2.5" fill="#991b1b" opacity="0.6"/>
          <text x="110" y="146" text-anchor="middle" fill="#991b1b"
                font-family="'Noto Serif', 'Times New Roman', Georgia, serif"
                font-size="94" font-weight="900" letter-spacing="-2"
                stroke="#7f1d1d" stroke-width="2.2" paint-order="stroke">TỬ</text>
          <path d="M 36 168 Q 110 154 186 164" fill="none" stroke="#991b1b" stroke-width="3.2" stroke-linecap="round" opacity="0.65"/>
        </g>
      </svg>
    `;
  }

  function buildTikTokIntroHtml(v) {
    const words = v.introWords || ['KẾT QUẢ', 'ĐÃ ĐỊNH', 'ÁN TỬ.'];
    return `
      <div class="tt-intro-curtain tt-intro-crimson" id="tt-intro-curtain">
        <div class="tt-halo-rings" aria-hidden="true">
          <span class="tt-ring tt-ring-1"></span>
          <span class="tt-ring tt-ring-2"></span>
          <span class="tt-ring tt-ring-3"></span>
        </div>
        <div class="tt-pillar-beam" aria-hidden="true"></div>
        <div class="tt-words-stage">
          <div class="tt-word tt-word-1">${escapeStr(words[0])}</div>
          <div class="tt-word tt-word-2">${escapeStr(words[1])}</div>
          <div class="tt-word tt-word-3">${escapeStr(words[2])}</div>
        </div>
        <div class="tt-bw-impact" aria-hidden="true"></div>
        <button type="button" class="tt-skip-btn" id="tt-skip-btn">Bỏ qua ⏭</button>
      </div>
    `;
  }

  // Stage 1 for 10-point scores: Clean Full-Focus Video Player -> auto exits on video end
  function buildFullVideoStageHtml(v) {
    const isGold = v.theme === 'radiant-gold';
    return `
      <div class="verdict-fullvid-curtain ${isGold ? 'verdict-fullvid-gold' : 'verdict-fullvid-dark'}">
        <video id="verdict-cutscene-video"
               class="verdict-fullvid-el verdict-fullvid-cover"
               src="${escapeStr(resolveMediaSrc(v.video))}"
               poster="${escapeStr(resolveMediaSrc(v.poster || ''))}"
               playsinline webkit-playsinline autoplay preload="auto"></video>
        <div class="verdict-fullvid-hud">
          <span class="verdict-fullvid-pill">${escapeStr(v.modeLabel)}</span>
          <div class="verdict-fullvid-actions">
            <button type="button" id="verdict-btn-fit" class="verdict-video-ctrl-btn" title="Chuyển Phủ kín / Vừa khung">⛶ Vừa khung</button>
            <button type="button" id="verdict-btn-mute" class="verdict-video-ctrl-btn">🔊 Tiếng</button>
            <button type="button" id="verdict-btn-skip-vid" class="verdict-video-ctrl-btn">Bỏ qua ⏭</button>
          </div>
        </div>
      </div>
    `;
  }

  let activeCleanup = null;

  function closePopup() {
    stopVoiceAudio();
    const existing = document.getElementById('verdict-popup-overlay');
    if (existing) {
      const vid = existing.querySelector('video');
      if (vid) {
        try { vid.pause(); vid.removeAttribute('src'); vid.load(); } catch (_) {}
      }
      existing.classList.add('verdict-closing');
      setTimeout(() => existing.remove(), 180);
    }
    if (activeCleanup) {
      activeCleanup();
      activeCleanup = null;
    }
  }

  function buildDecreeModalHtml(v, s10Text, score, maxScore, presetLabel, durationText) {
    return `
      <div class="anime-speedlines anime-speedlines-crimson" aria-hidden="true"></div>
      <div class="anime-slash-beam anime-slash-crimson" aria-hidden="true"></div>
      <div class="anime-impact-flash anime-impact-decree" aria-hidden="true"></div>
      ${buildEmbersHtml('decree')}
      <div class="verdict-decree-vignette" aria-hidden="true"></div>
      <div class="verdict-decree-stage anime-rgb-hit">
        <div class="verdict-scroll-rod verdict-scroll-rod-top" aria-hidden="true"></div>
        <div class="verdict-scroll-body">
          <button type="button" class="verdict-decree-close" aria-label="Đóng án lệnh">✕</button>
          <div class="verdict-decree-kicker">❖ ${escapeStr(v.modeLabel)} ❖</div>
          <div class="verdict-decree-score">ĐIỂM QUY ĐỔI: <strong>${s10Text} / 10</strong></div>

          <div class="verdict-seal-arena">
            <div class="verdict-seal-shockwave" aria-hidden="true"></div>
            <div class="verdict-seal-shockwave verdict-seal-shockwave-2" aria-hidden="true"></div>
            <div class="verdict-seal-dust" aria-hidden="true"></div>
            <div class="verdict-seal-stamp">
              ${buildTuCalligraphySealSvg()}
            </div>
          </div>

          <div class="verdict-decree-quote">“${escapeStr(v.quote)}”</div>

          <div class="verdict-decree-meta">
            ${presetLabel ? `<span>${escapeStr(presetLabel)}</span>` : ''}
            <span>Điểm thực: ${Number(score).toFixed(2)}/${Number(maxScore).toFixed(2)}</span>
            ${durationText ? `<span>Thời gian: ${escapeStr(durationText)}</span>` : ''}
          </div>

          <div class="verdict-card-actions" style="justify-content:center">
            ${v.audio ? '<button type="button" id="verdict-btn-replay-voice" class="verdict-rewatch-btn" style="color:#7f1d1d;border-color:rgba(127,29,29,0.4);background:rgba(127,29,29,0.08)">🔊 Nghe lại giọng đọc</button>' : ''}
            <button type="button" class="verdict-decree-btn">
              Chấp nhận số phận &amp; Xem bài
            </button>
          </div>
        </div>
        <div class="verdict-scroll-rod verdict-scroll-rod-bot" aria-hidden="true"></div>
      </div>
    `;
  }

  // Stage 2 for 10-point scores & standard scores: Color-Matched Verdict Notification Card
  function buildStandardModalHtml(v, s10Text, score, maxScore, presetLabel, durationText, hasVideoReplay) {
    const isGold = v.theme === 'radiant-gold';
    const isShadow = v.theme === 'shadow-crimson';
    const extraBg = isGold
      ? `<div class="anime-speedlines anime-speedlines-gold" aria-hidden="true"></div>
         <div class="tt-bg-halo tt-bg-halo-gold" aria-hidden="true"></div>
         <div class="anime-impact-flash anime-impact-gold" aria-hidden="true"></div>
         ${buildEmbersHtml('radiant-gold')}`
      : isShadow
        ? `<div class="anime-speedlines anime-speedlines-crimson" aria-hidden="true"></div>
           <div class="tt-bg-halo tt-bg-halo-crimson" aria-hidden="true"></div>
           <div class="anime-impact-flash anime-impact-decree" aria-hidden="true"></div>
           ${buildEmbersHtml('shadow-crimson')}`
        : '';

    return `
      ${extraBg}
      ${buildConfettiHtml(v.confetti, v.confettiPalette)}
      <div class="verdict-card ${hasVideoReplay ? 'anime-velocity-enter' : (v.effect === 'shake' ? 'verdict-anim-shake' : 'verdict-anim-pop')}">
        <button type="button" class="verdict-close-x" aria-label="Đóng thông báo">✕</button>
        <div class="verdict-ribbon">${escapeStr(v.modeLabel)}</div>

        <div class="verdict-emblem-wrap">
          <div class="verdict-rays" aria-hidden="true"></div>
          <div class="verdict-emblem-ring">
            <span class="verdict-emblem-icon">${v.icon}</span>
          </div>
        </div>

        <div class="verdict-rank-title ${hasVideoReplay ? 'anime-glitch-title' : ''}" data-text="${escapeStr(v.title)}">${escapeStr(v.title)}</div>

        <div class="verdict-score-pill">
          <span class="verdict-score-main">${s10Text}</span>
          <span class="verdict-score-sub">/ 10 điểm</span>
        </div>

        <div class="verdict-quote-box">
          <p class="verdict-quote-text">“${escapeStr(v.quote)}”</p>
        </div>

        <div class="verdict-meta">
          ${presetLabel ? `<span>${escapeStr(presetLabel)}</span>` : ''}
          <span>Điểm thực: ${Number(score).toFixed(2)}/${Number(maxScore).toFixed(2)}</span>
          ${durationText ? `<span>Thời gian: ${escapeStr(durationText)}</span>` : ''}
        </div>

        <div class="verdict-card-actions">
          ${hasVideoReplay ? '<button type="button" id="verdict-btn-rewatch" class="verdict-rewatch-btn">▶ Xem lại video</button>' : ''}
          ${(!hasVideoReplay && v.audio) ? '<button type="button" id="verdict-btn-replay-voice" class="verdict-rewatch-btn">🔊 Nghe lại</button>' : ''}
          <button type="button" class="verdict-cta-btn">
            ${escapeStr(v.ctaText || 'Nhận phán quyết & Xem bài')}
          </button>
        </div>
      </div>
    `;
  }

  function showPopup(opts) {
    closePopup();
    const {
      scale10 = 0,
      score = 0,
      maxScore = 10,
      isTinhHoa = false,
      presetLabel = '',
      durationText = ''
    } = opts || {};

    const v = getVerdict(scale10, isTinhHoa);
    const s10Text = (Math.round((Number(scale10) || 0) * 100) / 100).toFixed(2);

    const overlay = document.createElement('div');
    overlay.id = 'verdict-popup-overlay';
    overlay.className = `verdict-overlay verdict-theme-${v.theme}${v.scene === 'decree' ? ' verdict-overlay-decree' : ''}`;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', `Phán quyết kết quả: ${v.title}`);

    let introTimer = null;

    const bindMainCloseHandlers = () => {
      overlay.querySelector('.verdict-close-x, .verdict-decree-close')?.addEventListener('click', closePopup);
      overlay.querySelector('.verdict-cta-btn, .verdict-decree-btn')?.addEventListener('click', closePopup);
      overlay.querySelector('#verdict-btn-replay-voice')?.addEventListener('click', (e) => {
        e.stopPropagation();
        playVerdictVoice(v.audio, () => playTierSfx(v));
      });
    };

    const mountDecreeScene = () => {
      if (introTimer) { clearTimeout(introTimer); introTimer = null; }
      if (!document.body.contains(overlay)) return;
      overlay.innerHTML = buildDecreeModalHtml(v, s10Text, score, maxScore, presetLabel, durationText);
      bindMainCloseHandlers();
      if (v.audio) {
        activeVoiceTimer = setTimeout(() => {
          if (document.body.contains(overlay)) {
            playVerdictVoice(v.audio);
          }
        }, 420);
      }
    };

    const mountVerdictCard = (hasVideoReplay) => {
      if (!document.body.contains(overlay)) return;
      const oldVid = overlay.querySelector('video');
      if (oldVid) {
        try { oldVid.pause(); oldVid.removeAttribute('src'); oldVid.load(); } catch (_) {}
      }
      overlay.innerHTML = buildStandardModalHtml(v, s10Text, score, maxScore, presetLabel, durationText, hasVideoReplay);
      bindMainCloseHandlers();
      overlay.querySelector('#verdict-btn-rewatch')?.addEventListener('click', (e) => {
        e.stopPropagation();
        mountFullVideoStage();
      });
    };

    const mountFullVideoStage = () => {
      if (!document.body.contains(overlay)) return;
      stopVoiceAudio();
      overlay.innerHTML = buildFullVideoStageHtml(v);
      const vid = overlay.querySelector('#verdict-cutscene-video');
      const muteBtn = overlay.querySelector('#verdict-btn-mute');
      const skipBtn = overlay.querySelector('#verdict-btn-skip-vid');
      let finished = false;

      const finishVideo = () => {
        if (finished) return;
        finished = true;
        mountVerdictCard(true);
      };

      const syncMuteUi = () => {
        if (!muteBtn || !vid) return;
        muteBtn.textContent = vid.muted ? '🔇 Bật tiếng' : '🔊 Tiếng';
        muteBtn.classList.toggle('is-muted', !!vid.muted);
      };

      if (vid) {
        vid.addEventListener('ended', finishVideo, { once: true });
        vid.addEventListener('error', finishVideo, { once: true });
        vid.muted = false;
        const p = vid.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            vid.muted = true;
            syncMuteUi();
            vid.play().catch(finishVideo);
          });
        }
        syncMuteUi();
      }

      const fitBtn = overlay.querySelector('#verdict-btn-fit');
      fitBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!vid) return;
        const isCover = vid.classList.toggle('verdict-fullvid-cover');
        vid.classList.toggle('verdict-fullvid-contain', !isCover);
        fitBtn.textContent = isCover ? '⛶ Vừa khung' : '⛶ Phủ kín';
      });

      muteBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!vid) return;
        vid.muted = !vid.muted;
        if (!vid.muted && vid.paused) vid.play().catch(() => {});
        syncMuteUi();
      });

      skipBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        finishVideo();
      });
    };

    document.body.appendChild(overlay);

    if (v.scene === 'decree') {
      overlay.innerHTML = buildTikTokIntroHtml(v);
      playDecreeSfx();
      introTimer = setTimeout(mountDecreeScene, 1280);
      overlay.querySelector('#tt-skip-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        mountDecreeScene();
      });
    } else if (v.scene === 'video-first') {
      mountFullVideoStage();
    } else {
      mountVerdictCard(false);
      playVerdictVoice(v.audio, () => playTierSfx(v));
    }

    const onKeyDown = (e) => {
      if (e.key === 'Escape') closePopup();
    };
    document.addEventListener('keydown', onKeyDown);
    activeCleanup = () => {
      if (introTimer) clearTimeout(introTimer);
      stopVoiceAudio();
      document.removeEventListener('keydown', onKeyDown);
    };

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closePopup();
    });

    return v;
  }

  function renderInlineBanner(verdict) {
    if (!verdict) return '';
    return `
      <div class="verdict-inline-banner verdict-theme-${verdict.theme}">
        <div class="verdict-inline-left">
          <span class="verdict-inline-icon">${verdict.icon}</span>
          <div class="min-w-0">
            <div class="verdict-inline-title">${escapeStr(verdict.title)}</div>
            <p class="verdict-inline-quote">“${escapeStr(verdict.quote)}”</p>
          </div>
        </div>
        <button id="btn-replay-verdict" type="button" class="verdict-inline-btn">
          Hiện lại phán quyết
        </button>
      </div>
    `;
  }

  window.Hoa12Verdict = {
    getVerdict,
    showPopup,
    closePopup,
    renderInlineBanner
  };
})();

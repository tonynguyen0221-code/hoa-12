/**
 * Hóa Học 12 Studio — Runtime Chemistry Sanitizer & Authentic THPT Exam Formatter (v1.0)
 * Loaded before app.js as a zero-latency safety net that:
 *   1. Fixes residual chemistry/unit/OCR glitches right before rendering.
 *   2. Unwraps accidental <p> wrappers around pipe tables so tables always render cleanly.
 *   3. Enforces authentic Bộ GD&ĐT exam layout (clean step breaks, closing prompt separation).
 */
(function (global) {
  'use strict';

  const SUP_DIGITS = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };
  const ASCII_SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };

  function toAsciiDigits(s) {
    return s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, ch => SUP_DIGITS[ch] || ch);
  }
  function toSupDigits(s) {
    return s.replace(/[0-9]/g, ch => ASCII_SUP[ch] || ch);
  }

  /**
   * Cleans residual typography, units, superscripts, and OCR spacing glitches
   * while strictly preserving valid HTML tags (<sub>, <sup>, <table>, etc.).
   */
  function sanitizeChemText(input) {
    if (input == null || input === '') return '';
    let src = String(input);

    // Strip leaked watermarks or answer-blank tails
    src = src.replace(/\s*μ?\s*Pham Van Trong Education Đề ôn thi TNTHPT môn hóa học\s*/gi, ' ');
    src = src.replace(/\s*Đáp án\s*:\s*[.…_]{3,}(\s*BÀI TẬP TỰ LUYỆN)?\s*$/g, '');

    // Fix corrupted 10⁰⁰ -> 1000 and 10^⁶ -> 10⁶
    src = src.replace(/10(⁰[⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (_, m) => '10' + toAsciiDigits(m));
    src = src.replace(/10\^([⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+)/g, '10$1');

    // Protect HTML tags while cleaning plain-text segments
    const parts = src.split(/(<[^>]+>)/g);
    for (let i = 0; i < parts.length; i += 2) {
      let t = parts[i];
      if (!t) continue;
      // Temperature degrees: 50° C, 40oC, t oC -> 50 °C, 40 °C, t °C
      t = t.replace(/(\d)\s*[°o]\s+C\b/g, '$1 °C');
      t = t.replace(/(\d)\s*oC\b/g, '$1 °C');
      t = t.replace(/\b([ta])\s*oC\b/g, '$1 °C');
      // Spaced volume/area units: 20 cm 3 -> 20 cm³
      t = t.replace(/(\d)\s*(cm|dm|mm|km|m)\s+3\b(?!\s*[×x=])/g, '$1 $2³');
      t = t.replace(/(\d)\s*(cm|dm|mm|km|m)\s+2\b(?!\s*[×x=])/g, '$1 $2²');
      // Negative unit exponents: g mL-1, cm-1, mol-1, L-1
      // Multi-letter units allow optional spaces around '-' (e.g. cm -1, mol −1); single-letter units require no space before '-' (e.g. m-1, L-1) so algebra like "m - 1" is never touched
      t = t.replace(/\b(mL|μL|uL|dL|mg|μg|kg|kJ|mol|mmol|cm|dm|mm|km|Pa|kPa|atm|min)\s*[-−]\s*([1-9])\b/g,
        (_, u, n) => u + '⁻' + toSupDigits(n));
      t = t.replace(/\b(J|s|h|K|g|L|m)[-−]([1-9])\b/g,
        (_, u, n) => u + '⁻' + toSupDigits(n));
      // Positive unit exponents: g/cm3, m3, m2
      t = t.replace(/([\s(/·.])(cm|dm|mm|km|m)3\b/g, '$1$2³');
      t = t.replace(/([\s(/·.])(cm|dm|mm|km|m)2\b/g, '$1$2²');
      // Standard electrode potential Eo / E0 -> E° and ASCII ion charges like X+/X, Y2+/Y, Pt2+
      t = t.replace(/\bE[o0](?=\s*[\(=])/g, 'E°');
      t = t.replace(/\b([XYZTM]|Pt)(2\+|3\+|\+)(?=[\/\s,.;:)>\]])/g, (_, sym, chg) =>
        sym + (chg === '2+' ? '²⁺' : chg === '3+' ? '³⁺' : '⁺'));
      // Glued ion superscripts + Vietnamese words (e.g. Ca²⁺được)
      t = t.replace(/([⁺⁻])([a-zàáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ]{2,})/g, '$1 $2');
      // Common OCR broken Vietnamese words
      t = t.replace(/\bc\s+ủa\b/g, 'của').replace(/\bch\s+ất\b/g, 'chất');
      parts[i] = t;
    }
    return parts.join('');
  }

  /**
   * Normalizes stem layout before formatExamStem() parses equations, tables, and lists:
   * - Unwraps <p> tags that accidentally wrap Markdown pipe tables (| ... |).
   * - Splits inline Bước/Giai đoạn steps and closing exam prompts onto separate lines.
   */
  function prepareExamStem(raw) {
    if (!raw) return '';
    let s = sanitizeChemText(raw).trim();

    // If a stem has <p> tags AND pipe table rows (| col1 | col2 |), convert <p> breaks to \n so pipe tables render properly
    if (/<p[\s>]/i.test(s) && !/<(?:table|div|ul|ol)\b/i.test(s) && /\|\s*[^|]+\s*\|\s*[^|]+\s*\|/.test(s)) {
      s = s.replace(/<\/p>\s*<p[^>]*>/gi, '\n')
           .replace(/^<p[^>]*>/i, '')
           .replace(/<\/p>$/i, '')
           .trim();
    }

    // Only apply line-break formatting on plain/markdown stems (preserve intentional rich HTML)
    if (!/<(?:p|div|table|ul|ol)\b/i.test(s)) {
      // Split inline steps: "… . – Bước 2:" -> "\n– Bước 2:"
      s = s.replace(/([^\n])\s+([–\-•]\s*(?:Bước|Giai đoạn|Thí nghiệm)\s*\d+\s*[:.])/g, '$1\n$2');
      // Ensure closing question prompt sits cleanly on its own line
      s = s.replace(
        /([.?!])\s+((?:Số phát biểu|Số nhận định|Các phát biểu|Các nhận định|Liệt kê (?:các )?(?:phát biểu|nhận định)|Phát biểu nào sau đây|Giá trị của [a-zA-Z] (?:là|bằng))[^\n]{0,85}[?:]?)$/,
        '$1\n$2'
      );
    }
    return s;
  }

  global.Hoa12Sanitizer = {
    version: '1.2.0',
    sanitizeChemText: sanitizeChemText,
    prepareExamStem: prepareExamStem
  };
})(window);

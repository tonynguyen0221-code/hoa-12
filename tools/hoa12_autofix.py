#!/usr/bin/env python3
"""
Hóa Học 12 Studio — Automated Chemistry Error Fixer, Exam Layout Normalizer & Linter.

Usage:
  python3 tools/hoa12_autofix.py --check                  # Audit all banks (exit 1 if errors)
  python3 tools/hoa12_autofix.py --fix                    # Auto-fix safe rules + exam layout
  python3 tools/hoa12_autofix.py --check --report         # Audit + generate tools/audit-report.html
  python3 tools/hoa12_autofix.py --fix --file data/x.json # Auto-fix a single newly added bank
"""
import argparse
import glob
import html
import json
import os
import re
import sys
from datetime import datetime

SUP_TO_ASCII = str.maketrans('⁰¹²³⁴⁵⁶⁷⁸⁹', '0123456789')
ASCII_TO_SUP = str.maketrans('0123456789+-', '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻')

# ---------------- Balanced-brace LaTeX to clean Unicode/HTML ----------------
def _read_brace_group(s, pos):
    if pos >= len(s) or s[pos] != '{':
        return None, pos
    depth, start, i = 0, pos + 1, pos
    while i < len(s):
        if s[i] == '{':
            depth += 1
        elif s[i] == '}':
            depth -= 1
            if depth == 0:
                return s[start:i], i + 1
        i += 1
    return s[start:], len(s)

def latex_to_html(s):
    if not isinstance(s, str) or not re.search(r'\\[a-zA-Z]{2,}|\$\$', s):
        return s
    s = s.replace('$$', '').replace('$', '')

    def replace_frac(text):
        for cmd in ('\\dfrac', '\\frac', '\\tfrac'):
            while cmd in text:
                idx = text.find(cmd)
                pos = idx + len(cmd)
                while pos < len(text) and text[pos] == ' ':
                    pos += 1
                num, pos2 = _read_brace_group(text, pos)
                if num is None:
                    text = text[:idx] + text[idx + len(cmd):]
                    continue
                while pos2 < len(text) and text[pos2] == ' ':
                    pos2 += 1
                den, pos3 = _read_brace_group(text, pos2)
                if den is None:
                    text = text[:idx] + num + text[pos2:]
                    continue
                num, den = replace_frac(num).strip(), replace_frac(den).strip()
                n_disp = f'({num})' if re.search(r'[\+\-×·\s]', num) and not (num.startswith('(') and num.endswith(')')) else num
                d_disp = f'({den})' if re.search(r'[\+\-×·\s]', den) and not (den.startswith('(') and den.endswith(')')) else den
                text = text[:idx] + f'{n_disp}/{d_disp}' + text[pos3:]
        return text

    def replace_unary(text, cmd, wrap_open='', wrap_close=''):
        while cmd in text:
            idx = text.find(cmd)
            pos = idx + len(cmd)
            while pos < len(text) and text[pos] == ' ':
                pos += 1
            arg, pos2 = _read_brace_group(text, pos)
            if arg is None:
                text = text[:idx] + text[idx + len(cmd):]
            else:
                text = text[:idx] + wrap_open + arg + wrap_close + text[pos2:]
        return text

    s = replace_frac(s)
    for cmd, o, c in (
        ('\\mathbf', '<b>', '</b>'),
        ('\\textbf', '<b>', '</b>'),
        ('\\text', '', ''),
        ('\\mathrm', '', ''),
        ('\\ce', '', ''),
        ('\\sqrt', '√(', ')'),
    ):
        s = replace_unary(s, cmd, o, c)

    for k, v in (
        ('\\Rightarrow', '⇒'), ('\\Longrightarrow', '⇒'),
        ('\\rightleftharpoons', '⇌'), ('\\leftrightarrow', '↔'),
        ('\\rightarrow', '→'), ('\\longrightarrow', '→'), ('\\to', '→'),
        ('\\times', '×'), ('\\cdot', '·'), ('\\div', '÷'),
        ('\\approx', '≈'), ('\\sim', '~'), ('\\equiv', '≡'),
        ('\\leq', '≤'), ('\\le', '≤'), ('\\geq', '≥'), ('\\ge', '≥'),
        ('\\neq', '≠'), ('\\ne', '≠'), ('\\pm', '±'),
        ('\\Delta', 'Δ'), ('\\delta', 'δ'), ('\\sigma', 'σ'),
        ('\\Pi', 'Π'), ('\\pi', 'π'), ('\\varepsilon', 'ε'), ('\\epsilon', 'ε'),
        ('\\alpha', 'α'), ('\\beta', 'β'), ('\\gamma', 'γ'), ('\\mu', 'μ'),
        ('\\in', '∈'), ('\\circ', '°'), ('\\degree', '°'),
        ('\\ln', 'ln'), ('\\log', 'log'), ('\\exp', 'exp'),
        ('\\min', 'min'), ('\\max', 'max'),
        ('\\left', ''), ('\\right', ''), ('\\,', ' '), ('\\;', ' '), ('\\!', ''),
        ('\\%', '%'), ('\\_', '_'),
    ):
        s = s.replace(k, v)

    while '^{' in s:
        idx = s.find('^{')
        arg, pos2 = _read_brace_group(s, idx + 1)
        s = s[:idx] + ('°' if arg == '°' else f'<sup>{arg}</sup>') + s[pos2:]
    while '_{' in s:
        idx = s.find('_{')
        arg, pos2 = _read_brace_group(s, idx + 1)
        s = s[:idx] + f'<sub>{arg}</sub>' + s[pos2:]

    s = re.sub(r'\^([0-9+\-°])', lambda m: '°' if m.group(1) == '°' else f'<sup>{m.group(1)}</sup>', s)
    s = re.sub(r'_([0-9a-zA-Z])', r'<sub>\1</sub>', s)
    return re.sub(r' {2,}', ' ', s)

# ---------------- Safe Auto-Fixer (Characters, Units, Layout) ----------------
def sanitize_text(txt, is_stem=False):
    if not isinstance(txt, str) or not txt:
        return txt
    orig = txt

    # 1. LaTeX conversion (only if LaTeX commands present)
    txt = latex_to_html(txt)

    # 2. Strip leaked watermarks & answer-blank tails
    txt = re.sub(r'\s*μ?\s*Pham Van Trong Education Đề ôn thi TNTHPT môn hóa học\s*', ' ', txt)
    txt = re.sub(r'\s*Đáp án\s*:\s*[.…_]{3,}(\s*BÀI TẬP TỰ LUYỆN)?\s*$', '', txt)
    txt = re.sub(r'\s*\(Thí sinh không được sử dụng tài liệu\)\s*$', '', txt)

    # 3. Fix corrupted 10⁰⁰ -> 1000 & 10^⁶ -> 10⁶
    txt = re.sub(r'10(⁰[⁰¹²³⁴⁵⁶⁷⁸⁹]+)', lambda m: '10' + m.group(1).translate(SUP_TO_ASCII), txt)
    txt = re.sub(r'10\^([⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+)', r'10\1', txt)

    # 4. Fix →<sup>cond</sup> to canonical —(cond)→
    txt = re.sub(r'([→⇌])\s*<sup>([^<]{1,50})</sup>', r'—(\2)\1', txt)

    # 5. Protect HTML tags during plain-text unit & spacing cleanup
    parts = re.split(r'(<[^>]+>)', txt)
    for i in range(0, len(parts), 2):
        seg = parts[i]
        # Temperature units
        seg = re.sub(r'(\d)\s*[°o]\s+C\b', r'\1 °C', seg)
        seg = re.sub(r'(\d)\s*oC\b', r'\1 °C', seg)
        seg = re.sub(r'\b(t|a)\s*oC\b', r'\1 °C', seg)
        seg = seg.replace('(toC)', '(t °C)')
        # Spaced volume/area units: 20 cm 3 -> 20 cm³
        seg = re.sub(r'(\d)\s*(cm|dm|mm|km|m)\s+3\b(?!\s*[×x=])', r'\1 \2³', seg)
        seg = re.sub(r'(\d)\s*(cm|dm|mm|km|m)\s+2\b(?!\s*[×x=])', r'\1 \2²', seg)
        # Negative unit exponents: multi-letter units allow optional space; single-letter units require tight hyphen (avoids "m - 1")
        seg = re.sub(
            r'\b(mL|μL|uL|dL|cL|mg|μg|ug|kg|kJ|cal|kcal|mol|mmol|cm|dm|mm|km|nm|pm|µm|μm|Pa|kPa|atm|bar|Hz|min)\s*[-−]\s*([1-9])\b',
            lambda m: m.group(1) + '⁻' + m.group(2).translate(ASCII_TO_SUP),
            seg
        )
        seg = re.sub(
            r'\b(J|s|h|K|g|L|m)[-−]([1-9])\b',
            lambda m: m.group(1) + '⁻' + m.group(2).translate(ASCII_TO_SUP),
            seg
        )
        # Positive unit exponents: g/cm3, m3, m2
        seg = re.sub(r'(?<=[\s(/·\.])(cm|dm|mm|km|m)3\b', r'\1³', seg)
        seg = re.sub(r'(?<=[\s(/·\.])(cm|dm|mm|km|m)2\b', r'\1²', seg)
        seg = re.sub(r'(\d)\s*(cm|dm|mm|km|m)3\b', r'\1 \2³', seg)
        seg = re.sub(r'(\d)\s*(cm|dm|mm|km|m)2\b', r'\1 \2²', seg)
        # Standard electrode potential Eo / E0 -> E° and generic ASCII ion charges (X+, Y2+, Z2+, T+, M+, Pt2+)
        seg = re.sub(r'\bE[o0](?=\s*[\(=])', 'E°', seg)
        seg = re.sub(r'\b([XYZTM]|Pt)(2\+|3\+|\+)(?=[\/\s,.;:)>\]])',
                     lambda m: m.group(1) + {'2+': '²⁺', '3+': '³⁺', '+': '⁺'}[m.group(2)], seg)
        # Glued superscript ion + Vietnamese word (e.g. Ca²⁺được)
        seg = re.sub(r'([⁺⁻])([a-zàáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ]{2,})', r'\1 \2', seg)
        # Common OCR broken Vietnamese words & Chemistry OCR typos (v3.0)
        seg = re.sub(r'\bc\s+ủa\b', 'của', seg)
        seg = re.sub(r'\bch\s+ất\b', 'chất', seg)
        seg = re.sub(r'\bthan tồn tính\b', 'than hoạt tính', seg)
        seg = re.sub(r'\bThan tồn tính\b', 'Than hoạt tính', seg)
        seg = re.sub(r'\bchuyến hóa\b', 'chuyển hóa', seg)
        seg = re.sub(r'\bchuyến hoá\b', 'chuyển hoá', seg)
        seg = re.sub(r'\bdung dich\b', 'dung dịch', seg)
        seg = re.sub(r'\bDung dich\b', 'Dung dịch', seg)
        seg = re.sub(r'\bnguyên tủ\b', 'nguyên tử', seg)
        seg = re.sub(r'\bphản ứmg\b|\bphản ưng\b', 'phản ứng', seg)
        seg = re.sub(r'\bnhiêt độ\b|\bnhiẹt độ\b', 'nhiệt độ', seg)
        seg = re.sub(r'\bđiện cưc\b', 'điện cực', seg)
        seg = re.sub(r'\bphát biếu\b|\bphát biêu\b', 'phát biểu', seg)
        seg = re.sub(r'\bthí nghiẹm\b|\bthí nghiêm\b', 'thí nghiệm', seg)
        seg = re.sub(r'\bThí nghiẹm\b|\bThí nghiêm\b', 'Thí nghiệm', seg)
        seg = re.sub(r'\bnồng đọ\b|\bnông độ\b', 'nồng độ', seg)
        seg = re.sub(r'\bgiải phó?ng khi\s+(O₂|H₂|CO₂|Cl₂|SO₂|NO₂|NH₃)', r'giải phóng khí \1', seg)
        seg = re.sub(r'[Δ∆]f\s*H298\b', 'ΔfH°₂₉₈', seg)
        seg = re.sub(r'[Δ∆]r\s*H298\b', 'ΔrH°₂₉₈', seg)
        # Mangled 4-digit numbers turned into superscripts (e.g. 10⁸⁵ -> 1085, 0,10²⁵ -> 0,1025), preserving ×10²³ / .10²²
        seg = re.sub(
            r'(?<![×x\*·\.])10([⁰¹²³⁴⁵⁶⁷⁸⁹]{2,4})(?!\d)',
            lambda m: '10' + m.group(1).translate(SUP_TO_ASCII),
            seg
        )
        parts[i] = seg
    txt = ''.join(parts)

    # 5b. Broken HTML enthalpy subscripts & stray section headers (v3.0)
    txt = re.sub(r'[Δ∆]f\s*H<sub>2</sub>98', 'ΔfH°₂₉₈', txt)
    txt = re.sub(r'[Δ∆]r\s*H<sub>2</sub>98', 'ΔrH°₂₉₈', txt)
    if is_stem:
        txt = re.sub(r'\s*(?:BÀI TẬP TỰ LUYỆN|DẠNG\s+\d+\s*:[^\n]*)$', '', txt).strip()

    # 6. Authentic THPT Exam Layout Normalization (stems only)
    if is_stem:
        # Unwrap <p> wrappers ONLY when they accidentally trap pipe tables or inline steps (avoids noisy diffs on clean stems)
        if re.search(r'<p[\s>]', txt, re.I) and not re.search(r'<(?:div|table|ul|ol)\b', txt, re.I) and re.search(r'\|\s*[^|]+\s*\|\s*[^|]+\s*\|', txt):
            txt = re.sub(r'</p>\s*<p[^>]*>', '\n', txt, flags=re.I)
            txt = re.sub(r'^<p[^>]*>|</p>$', '', txt, flags=re.I).strip()
        # Only normalize plain/markdown stems (preserve intentional rich HTML blocks)
        if not re.search(r'<(?:p|div|table|ul|ol)\b', txt, re.I):
            # Split inline steps onto separate lines
            txt = re.sub(r'([^\n])\s+([–\-•]\s*(?:Bước|Giai đoạn|Thí nghiệm)\s*\d+\s*[:.])', r'\1\n\2', txt)
            # Split closing question prompt onto its own line after punctuation
            txt = re.sub(
                r'([.?!])\s+((?:Số phát biểu|Số nhận định|Các phát biểu|Các nhận định|Liệt kê (?:các )?(?:phát biểu|nhận định)|Phát biểu nào sau đây)[^\n]{0,80}[?:]?)$',
                r'\1\n\2',
                txt
            )

    if txt != orig:
        txt = re.sub(r' {2,}', ' ', txt).strip()
    return txt

# ---------------- 26-Rule Exhaustive Linter & Quarantine Scanner ----------------
def strip_tags(s):
    return re.sub(r'</?(?:sub|sup|b|strong|i|em|p|br|span|table|thead|tbody|tr|th|td|ul|ol|li|div|code)[^>]*>', '', s)

def audit_repo(repo_dir, target_files=None):
    rules = {k: [] for k in [
        'rawLatex', 'pua', 'mathItalic', 'oC_deg', 'spacedDeg', 'spacedUnits',
        'spacedMT', 'brokenArrow', 'brokenComplex', 'arrowSup', 'gluedSuper',
        'asciiChemReal', 'unitExpReal', 'sciNotReal', 'corrupt10_00', 'caretSup',
        'watermark', 'dapanTail', 'badStmtLabel', 'htmlWrappedPipeTable',
        'unbalancedHtml', 'ocrChartNoise', 'spacedWordMT', 'vnBroken',
        'missingImg', 'invalidJson', 'flatTable', 'asciiIonGeneric',
        'manifestSchema', 'chemOcrTypo', 'mangledSup4', 'strayHeader',
        'gluedCaption', 'saListingUnit', 'mcqStructure'
    ]}
    warnings = []  # Needs human review (e.g. mentions "bảng sau" without table/image)

    # v3.0 Manifest Schema & Integrity Check (prevents 'file' vs 'path' silent drop bugs)
    mp = os.path.join(repo_dir, 'data', 'manifest.json')
    if not target_files and os.path.exists(mp):
        try:
            m = json.load(open(mp, encoding='utf-8'))
            m_banks = m.get('banks', [])
            actual_total = 0
            for idx, b in enumerate(m_banks):
                bp = b.get('path')
                if not bp:
                    rules['manifestSchema'].append(('data/manifest.json', b.get('id', f'#{idx}'), 'path', f"Missing 'path' key (keys={list(b.keys())})"))
                    continue
                full_bp = os.path.join(repo_dir, bp)
                if not os.path.exists(full_bp):
                    rules['manifestSchema'].append(('data/manifest.json', b.get('id', '?'), 'path', f"File not found: {bp}"))
                else:
                    bd = json.load(open(full_bp, encoding='utf-8'))
                    bqs = bd if isinstance(bd, list) else bd.get('questions', [])
                    actual_total += len(bqs)
                    if b.get('count') != len(bqs):
                        rules['manifestSchema'].append(('data/manifest.json', b.get('id', '?'), 'count', f"manifest={b.get('count')} != actual={len(bqs)}"))
                for req_k in ('group', 'byType', 'grades'):
                    if req_k not in b:
                        rules['manifestSchema'].append(('data/manifest.json', b.get('id', '?'), req_k, f"Missing '{req_k}' metadata"))
            if m.get('totalQuestions') != actual_total:
                rules['manifestSchema'].append(('data/manifest.json', '-', 'totalQuestions', f"manifest={m.get('totalQuestions')} != sum={actual_total}"))
        except Exception as e:
            rules['manifestSchema'].append(('data/manifest.json', '-', 'file', str(e)))

    files = target_files if target_files else sorted(glob.glob(os.path.join(repo_dir, 'data', '*.json')))
    total_banks = 0
    total_q = 0

    for p in files:
        if os.path.basename(p) == 'manifest.json':
            continue
        total_banks += 1
        rel = os.path.relpath(p, repo_dir)
        try:
            data = json.load(open(p, encoding='utf-8'))
        except Exception as e:
            rules['invalidJson'].append((rel, '-', 'file', str(e)))
            continue
        qs = data if isinstance(data, list) else data.get('questions', [])
        for q in qs:
            total_q += 1
            qid = q.get('id', '?')
            img = q.get('image')
            if img and not os.path.exists(os.path.join(repo_dir, img)):
                rules['missingImg'].append((rel, qid, 'image', img))

            stem = q.get('stem', '')
            if re.search(r'<p[\s>]|<div[\s>]', stem, re.I) and re.search(r'\|\s*[^|]+\s*\|\s*[^|]+\s*\|', stem):
                rules['htmlWrappedPipeTable'].append((rel, qid, 'stem', stem[:100]))

            # Hard error: flattened table rows without pipe '|' or <table>
            if '|' not in stem and '<table' not in stem and re.search(
                r'(?:Cặp oxi h[oó]a\s*[–-]\s*khử.*Thế điện cực|Liên kết\s+O[–-]H.*Số sóng|Liên kết\s+H[–-]H.*Năng lượng liên kết)',
                stem, re.S
            ):
                rules['flatTable'].append((rel, qid, 'stem', stem[:120]))

            # Hard error: generic ASCII ions (X+, Y2+, Z2+, T+, M+, Pt2+) or Eo/E0 outside <sup> tags
            no_sup_stem = re.sub(r'<sup>.*?</sup>', '', stem, flags=re.I)
            plain_stem = strip_tags(no_sup_stem)
            m_ion = re.search(r'\b([XYZTM]|Pt)(2\+|3\+|\+)(?=[\/\s,.;:)>\]])|\bE[o0](?=\s*[\(=])', plain_stem)
            if m_ion:
                rules['asciiIonGeneric'].append((rel, qid, 'stem', m_ion.group(0)))

            # Quarantine warning: mentions table OR has >=4 space-separated values on one line without <table> or |
            if '|' not in stem and '<table' not in stem:
                if re.search(r'(?:trong bảng sau|theo bảng sau|bảng dưới đây)', stem, re.I) and not img:
                    warnings.append((rel, qid, 'Possible flat table (no |, <table>, or image)', stem[:140]))
                else:
                    _val = r'[+-−–]?\d+(?:[.,]\d+)?(?:\s*(?:lít|L|mL|g|kg|%|°C|K|V|M|s|phút|kJ|J))?'
                    _seq = re.search(rf'(?<!\w){_val}(?:\s+{_val}){{3,}}(?!\w)', stem)
                    if _seq:
                        warnings.append((rel, qid, 'Possible flattened table row (4+ inline values, no <table>)', _seq.group(0)[:100]))

            # v3.0 Glued caption check (Sơ đồ 1. / Hình 1. glued mid-paragraph)
            if re.search(r'\S[ \t]+(?:Sơ đồ|Hình|Bảng)[ \t]+\d+\.[ \t]+[^\n]{5,80}[ \t]+[A-ZÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚÝĐ]', stem):
                rules['gluedCaption'].append((rel, qid, 'stem', stem[:120]))

            # v3.0 Stray section header check
            if re.search(r'(?:BÀI TẬP TỰ LUYỆN|DẠNG\s+\d+\s*:)', stem):
                rules['strayHeader'].append((rel, qid, 'stem', stem[-80:]))

            # v3.0 SA listing stem with physical unit check
            if q.get('type') == 'sa':
                unit = str(q.get('unit', '') or '').strip()
                if re.search(r'Liệt kê.*theo thứ tự tăng dần', stem, re.I) and unit not in ('', 'phát biểu'):
                    rules['saListingUnit'].append((rel, qid, 'unit', f"Listing stem has unit={unit!r}"))

            # v3.0 MCQ structural integrity check
            if q.get('type') == 'mcq':
                opts = q.get('options') or []
                ans = q.get('answer')
                if len(opts) != 4 or any(not str(o).strip() for o in opts) or len(set(str(o).strip() for o in opts)) < 4:
                    rules['mcqStructure'].append((rel, qid, 'options', f"Invalid/duplicate MCQ options ({len(opts)})"))
                if ans not in (0, 1, 2, 3, '0', '1', '2', '3', 'A', 'B', 'C', 'D'):
                    rules['mcqStructure'].append((rel, qid, 'answer', f"Invalid MCQ answer={ans!r}"))

            fields = [('stem', stem)]
            for i, o in enumerate(q.get('options') or []):
                if isinstance(o, str):
                    fields.append((f'opt{i}', o))
            for i, st in enumerate(q.get('statements') or []):
                if isinstance(st, dict):
                    lbl = st.get('label', '')
                    if ')' in lbl or '.' in lbl:
                        rules['badStmtLabel'].append((rel, qid, f'st{i}.label', lbl))
                    fields.append((f'st{i}', st.get('text', '')))
                    fields.append((f'trap{i}', st.get('trap', '')))
            for i, h in enumerate(q.get('hints') or []):
                if isinstance(h, str):
                    fields.append((f'hint{i}', h))
            if isinstance(q.get('solution'), str):
                fields.append(('sol', q['solution']))

            for fn, raw in fields:
                if not isinstance(raw, str) or not raw:
                    continue
                if re.search(r'\\[a-zA-Z]{2,}|\$\$|\\frac|\\text|\\rightarrow|\\ce\{', raw):
                    rules['rawLatex'].append((rel, qid, fn, raw[:90]))
                if re.search(r'[\uE000-\uF8FF]', raw):
                    rules['pua'].append((rel, qid, fn, raw[:90]))
                if re.search(r'[\U0001D400-\U0001D7FF]', raw):
                    rules['mathItalic'].append((rel, qid, fn, raw[:90]))
                if re.search(r'→\s*<sup>', raw):
                    rules['arrowSup'].append((rel, qid, fn, raw[:90]))
                if '⎯' in raw:
                    rules['brokenArrow'].append((rel, qid, fn, raw[:90]))
                if re.search(r'Pham Van Trong|Phạm Văn Trọng', raw, re.I):
                    rules['watermark'].append((rel, qid, fn, raw[:90]))
                if re.search(r'Đáp án\s*:\s*[.…_]{3,}', raw):
                    rules['dapanTail'].append((rel, qid, fn, raw[-70:]))
                if re.search(r'10⁰[⁰¹²³⁴⁵⁶⁷⁸⁹]+', raw):
                    rules['corrupt10_00'].append((rel, qid, fn, raw[:90]))
                if re.search(r'10\^[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+', raw):
                    rules['caretSup'].append((rel, qid, fn, raw[:90]))
                if raw.count('<sub') != raw.count('</sub>') or raw.count('<sup') != raw.count('</sup>'):
                    rules['unbalancedHtml'].append((rel, qid, fn, raw[:90]))
                if re.search(r'iờhT|Môitrường\(pH\)', raw):
                    rules['ocrChartNoise'].append((rel, qid, fn, raw[:90]))

                masked = re.sub(r'<(sub|sup)>[^<]*</\1>', '§', raw)
                masked = strip_tags(masked)

                if re.search(r'(?:\d|\b[ta])\s*oC\b|\(toC\)|\btoC\b', masked):
                    rules['oC_deg'].append((rel, qid, fn, masked[:90]))
                if re.search(r'\d\s*[°o]\s+C\b', masked):
                    rules['spacedDeg'].append((rel, qid, fn, masked[:90]))
                if re.search(r'\d\s*(?:cm|dm|mm|km|m)\s+[23]\b(?!\s*[×x=])', masked):
                    rules['spacedUnits'].append((rel, qid, fn, masked[:90]))
                if re.search(r'(?:2\+\s+2\+|3\+\s+3\+|²⁺\s*²⁺|³⁺\s*³⁺|\(\s*H\s*2O\s*\))', masked):
                    rules['brokenComplex'].append((rel, qid, fn, masked[:90]))
                if re.search(r'\b(c\s+ủa|ch\s+ất|đư\s+ợc|ng\s+ười|nh\s+ưng|kh\s+ông|th\s+ường|tr\s+ong|n\s+ước|ph\s+ản)\b', masked):
                    rules['vnBroken'].append((rel, qid, fn, masked[:90]))
                if re.search(r'(?:N H \+4|N O −3|H C O −3|C H [23]|N a [OSC]|H S O |K I 0|C2 O 24|n F e \+2|Δ f H 298|H C l\b|N a O H|C u \( O H \)|A g N O|B e n z e n e|A n i l i n e)', masked):
                    rules['spacedMT'].append((rel, qid, fn, masked[:90]))
                if re.search(r'(?<![A-Za-z])([a-z]\s+){4,}[a-z](?![A-Za-z])', masked):
                    rules['spacedWordMT'].append((rel, qid, fn, masked[:90]))
                if re.search(r'[⁺⁻][a-zàáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ]{2,}', masked):
                    rules['gluedSuper'].append((rel, qid, fn, masked[:90]))
                if re.search(r'\b(?:mL|μL|uL|dL|cL|mg|μg|ug|kg|kJ|cal|kcal|mol|mmol|cm|dm|mm|km|nm|pm|µm|μm|Pa|kPa|atm|bar|Hz|min)\s*[-−]\s*[1-9]\b|\b(?:J|s|h|K|g|L|m)[-−][1-9]\b|(?<=[\s(/·\.])(?:cm|dm|mm|km|m)[23]\b|\d\s*(?:cm|dm|mm|km|m)[23]\b', masked):
                    rules['unitExpReal'].append((rel, qid, fn, masked[:90]))
                if re.search(r'\b(?:H2O|CO2|SO2|SO3|NO2|NH3|CH4|C2H5|C6H5|C6H12O6|H2SO4|HNO3|Na2CO3|CaCO3|Fe2O3|Al2O3|CH3|HCO3|SO4|NO3)\b', masked):
                    rules['asciiChemReal'].append((rel, qid, fn, masked[:90]))
                if re.search(r'10\s*[–-]\s*\d+\s*m\b|\d[.,]\d+\s*[\.×·]\s*10\d+[A-Za-z]', masked):
                    rules['sciNotReal'].append((rel, qid, fn, masked[:90]))
                if re.search(r'\b(?:than tồn tính|chuyến h[oó]a|dung dich|nguyên tủ|phản ứmg|phản ưng|nhiêt độ|nhiẹt độ|điện cưc|phát biếu|phát biêu|thí nghiẹm|thí nghiêm|nồng đọ|nông độ)\b|\bgiải phó?ng khi\s+(?:O₂|H₂|CO₂)', masked, re.I):
                    rules['chemOcrTypo'].append((rel, qid, fn, masked[:90]))
                if re.search(r'(?<![×x\*·\.])10[⁰¹²³⁴⁵⁶⁷⁸⁹]{2,4}(?!\d)', masked):
                    rules['mangledSup4'].append((rel, qid, fn, masked[:90]))

    return total_banks, total_q, rules, warnings

def fix_repo(repo_dir, target_files=None, dry_run=False):
    files = target_files if target_files else sorted(glob.glob(os.path.join(repo_dir, 'data', '*.json')))
    changed_files = []
    changed_qs = 0

    for p in files:
        if os.path.basename(p) == 'manifest.json':
            continue
        data = json.load(open(p, encoding='utf-8'))
        qs = data if isinstance(data, list) else data.get('questions', [])
        fc = False
        for q in qs:
            qc = False
            for field in ('stem', 'solution'):
                v = q.get(field)
                if isinstance(v, str):
                    nv = sanitize_text(v, is_stem=(field == 'stem'))
                    if nv != v:
                        q[field] = nv
                        qc = True
            for lst_key in ('options', 'hints'):
                if isinstance(q.get(lst_key), list):
                    for i, item in enumerate(q[lst_key]):
                        if isinstance(item, str):
                            nv = sanitize_text(item)
                            if nv != item:
                                q[lst_key][i] = nv
                                qc = True
            if isinstance(q.get('statements'), list):
                for st in q['statements']:
                    if isinstance(st, dict):
                        lbl = st.get('label', '')
                        if isinstance(lbl, str) and (lbl.endswith(')') or lbl.endswith('.')):
                            st['label'] = lbl.rstrip(').').strip()
                            qc = True
                        for sf in ('text', 'trap'):
                            v = st.get(sf)
                            if isinstance(v, str):
                                nv = sanitize_text(v)
                                if nv != v:
                                    st[sf] = nv
                                    qc = True
            if qc:
                fc = True
                changed_qs += 1
        if fc:
            if not dry_run:
                with open(p, 'w', encoding='utf-8') as f:
                    json.dump(data, f, ensure_ascii=False, indent=2)
            changed_files.append(os.path.relpath(p, repo_dir))
    return changed_files, changed_qs

def write_html_report(report_path, total_banks, total_q, rules, warnings):
    total_errs = sum(len(v) for v in rules.values())
    rows = ''.join(
        f'<tr><td><code>{html.escape(k)}</code></td><td class="{"ok" if len(v)==0 else "err"}">{len(v)}</td></tr>'
        for k, v in rules.items()
    )
    err_details = ''
    for k, v in rules.items():
        for rel, qid, fn, snippet in v[:30]:
            err_details += f'<tr><td><code>{html.escape(k)}</code></td><td>{html.escape(rel)}</td><td><code>{html.escape(qid)}</code> ({html.escape(fn)})</td><td>{html.escape(snippet)}</td></tr>'
    warn_details = ''.join(
        f'<tr><td>{html.escape(rel)}</td><td><code>{html.escape(qid)}</code></td><td>{html.escape(msg)}</td><td>{html.escape(snip)}</td></tr>'
        for rel, qid, msg, snip in warnings
    )
    doc = f"""<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><title>Hóa Học 12 Studio — Audit Report</title>
<style>
body{{font-family:system-ui,-apple-system,sans-serif;max-width:1080px;margin:28px auto;padding:0 16px;color:#0f172a;background:#f8fafc}}
h1{{margin:0 0 6px}} .meta{{color:#475569;margin-bottom:20px}}
.cards{{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-bottom:20px}}
.card{{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:14px}}
.card b{{font-size:24px;display:block;margin-top:4px}}
.ok{{color:#059669;font-weight:700}} .err{{color:#dc2626;font-weight:700}} .warn{{color:#d97706;font-weight:700}}
table{{width:100%;border-collapse:collapse;background:#fff;border:1px solid #e2e8f0;margin:12px 0 24px;font-size:13px}}
th,td{{border:1px solid #e2e8f0;padding:8px 10px;text-align:left;vertical-align:top}}
th{{background:#f1f5f9}} code{{background:#f1f5f9;padding:1px 5px;border-radius:4px}}
</style></head><body>
<h1>Hóa Học 12 Studio — Báo cáo kiểm định tự động</h1>
<div class="meta">Thời điểm quét: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}</div>
<div class="cards">
  <div class="card">Ngân hàng câu hỏi<b>{total_banks}</b></div>
  <div class="card">Tổng số câu hỏi<b>{total_q}</b></div>
  <div class="card">Lỗi nghiêm trọng (35 quy tắc — v3.0)<b class="{"ok" if total_errs==0 else "err"}">{total_errs}</b></div>
  <div class="card">Cảnh báo cần kiểm tra tay<b class="{"ok" if len(warnings)==0 else "warn"}">{len(warnings)}</b></div>
</div>
<h2>Tổng hợp 35 quy tắc kiểm tra</h2>
<table><thead><tr><th>Quy tắc</th><th>Số lỗi</th></tr></thead><tbody>{rows}</tbody></table>
{"<h2>Chi tiết lỗi nghiêm trọng</h2><table><thead><tr><th>Quy tắc</th><th>File</th><th>Câu</th><th>Đoạn trích</th></tr></thead><tbody>" + err_details + "</tbody></table>" if err_details else "<p class='ok'>✓ Không phát hiện lỗi nghiêm trọng nào trên toàn bộ 35 quy tắc.</p>"}
{"<h2>Cảnh báo cần mắt người đối chiếu (bảng/bố cục)</h2><table><thead><tr><th>File</th><th>Câu</th><th>Lý do</th><th>Đoạn trích</th></tr></thead><tbody>" + warn_details + "</tbody></table>" if warn_details else "<p class='ok'>✓ Không có cảnh báo bảng dẹt nào.</p>"}
</body></html>"""
    os.makedirs(os.path.dirname(report_path), exist_ok=True)
    with open(report_path, 'w', encoding='utf-8') as f:
        f.write(doc)

def main():
    ap = argparse.ArgumentParser(description='Hóa Học 12 Studio Auto-Fixer & Exam Linter')
    ap.add_argument('--check', action='store_true', help='Audit all banks (exit 1 if errors found)')
    ap.add_argument('--fix', action='store_true', help='Auto-fix safe rules and exam layout')
    ap.add_argument('--dry-run', action='store_true', help='Preview fixes without writing files')
    ap.add_argument('--bump-manifest', action='store_true', help='Auto-increment data/manifest.json patch version when files change')
    ap.add_argument('--report', action='store_true', help='Write tools/audit-report.html')
    ap.add_argument('--file', nargs='*', help='Specific JSON bank file(s) to process')
    args = ap.parse_args()

    repo_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    target_files = [os.path.abspath(f) for f in args.file] if args.file else None

    if args.fix or args.dry_run:
        changed_files, changed_qs = fix_repo(repo_dir, target_files, dry_run=args.dry_run)
        tag = "DRY-RUN" if args.dry_run else "AUTO-FIX"
        print(f"[{tag}] {'Would update' if args.dry_run else 'Updated'} {changed_qs} questions across {len(changed_files)} files.")
        if args.bump_manifest and not args.dry_run and changed_files:
            mp = os.path.join(repo_dir, 'data', 'manifest.json')
            m = json.load(open(mp, encoding='utf-8'))
            parts = str(m.get('version', '2.13.0')).split('.')
            if parts[-1].isdigit():
                parts[-1] = str(int(parts[-1]) + 1)
                m['version'] = '.'.join(parts)
                json.dump(m, open(mp, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
                print(f"[MANIFEST] Bumped version to {m['version']}")
        for f in changed_files:
            print("  -", f)

    total_banks, total_q, rules, warnings = audit_repo(repo_dir, target_files)
    total_errs = sum(len(v) for v in rules.values())
    print(f"[AUDIT] {total_banks} banks | {total_q} questions | {total_errs} errors | {len(warnings)} review warnings")
    for k, v in rules.items():
        if v:
            print(f"  [ERR] {k}: {len(v)}")
            for item in v[:5]:
                print("       ", item)

    if args.report:
        rp = os.path.join(repo_dir, 'tools', 'audit-report.html')
        write_html_report(rp, total_banks, total_q, rules, warnings)
        print(f"[REPORT] Written to {rp}")

    if args.check and total_errs > 0:
        sys.exit(1)

if __name__ == '__main__':
    main()

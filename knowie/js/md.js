/* ============================================================
   md.js — markdown minimale e sicuro (niente innerHTML di terzi)
   Supporta titoli, liste, citazioni, code, tabelle, link, bold.
   ============================================================ */

export function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function inlineFmt(raw) {
  let s = escapeHtml(raw);
  // link [testo](https://…)
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  // evidenziazioni
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/__([^_]+)__/g, '<strong>$1</strong>');
  s = s.replace(/(^|[\s(>])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  s = s.replace(/(^|[\s(>])_([^_\n]+)_/g, '$1<em>$2</em>');
  s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');
  return s;
}

function isTableDivider(line) {
  return /^\s*\|?[\s:-]*-[\s:|-]*\|?\s*$/.test(line) && line.includes('-');
}

function splitRow(line) {
  return line.replace(/^\s*\|/, '').replace(/\|\s*$/, '').split('|').map((c) => c.trim());
}

export function renderMarkdown(src) {
  if (!src) return '';
  let text = String(src).replace(/\r\n/g, '\n');

  // 1) isoliamo i blocchi di codice
  const blocks = [];
  text = text.replace(/```([a-zA-Z0-9+#-]*)\n?([\s\S]*?)```/g, (_m, lang, code) => {
    const cls = lang ? ` class="language-${escapeHtml(lang)}"` : '';
    blocks.push(`<pre><code${cls}>${escapeHtml(code.replace(/\n$/, ''))}</code></pre>`);
    return `\u0000B${blocks.length - 1}\u0000`;
  });

  // 2) isoliamo il codice inline
  const inlines = [];
  text = text.replace(/`([^`\n]+)`/g, (_m, code) => {
    inlines.push(`<code>${escapeHtml(code)}</code>`);
    return `\u0001I${inlines.length - 1}\u0001`;
  });

  const lines = text.split('\n');
  const out = [];
  let listType = null; // 'ul' | 'ol'
  let inQuote = false;
  let para = [];

  const closeList = () => { if (listType) { out.push(`</${listType}>`); listType = null; } };
  const closeQuote = () => { if (inQuote) { out.push('</blockquote>'); inQuote = false; } };
  const flushPara = () => {
    if (para.length) { out.push(`<p>${para.join('<br>')}</p>`); para = []; }
  };
  const closeAll = () => { flushPara(); closeList(); closeQuote(); };

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trimEnd();

    if (!line.trim()) { closeAll(); continue; }

    // blocco di codice isolato
    const bm = line.match(/^\u0000B(\d+)\u0000$/);
    if (bm) { closeAll(); out.push(blocks[Number(bm[1])]); continue; }

    // titoli
    const h = line.match(/^(#{1,4})\s+(.*)$/);
    if (h) {
      closeAll();
      const lvl = Math.min(h[1].length + 1, 5);
      out.push(`<h${lvl}>${inlineFmt(h[2])}</h${lvl}>`);
      continue;
    }

    // separatore
    if (/^(\s*[-*_]){3,}\s*$/.test(line)) { closeAll(); out.push('<hr>'); continue; }

    // citazione
    const q = line.match(/^>\s?(.*)$/);
    if (q) {
      flushPara(); closeList();
      if (!inQuote) { out.push('<blockquote>'); inQuote = true; }
      out.push(`<p>${inlineFmt(q[1])}</p>`);
      continue;
    }
    closeQuote();

    // tabella
    if (line.includes('|') && i + 1 < lines.length && isTableDivider(lines[i + 1])) {
      closeAll();
      const head = splitRow(line);
      const rows = [];
      let j = i + 2;
      while (j < lines.length && lines[j].includes('|') && lines[j].trim()) {
        rows.push(splitRow(lines[j]));
        j++;
      }
      let html = '<table><thead><tr>' + head.map((c) => `<th>${inlineFmt(c)}</th>`).join('') + '</tr></thead><tbody>';
      for (const r of rows) {
        html += '<tr>' + head.map((_c, k) => `<td>${inlineFmt(r[k] || '')}</td>`).join('') + '</tr>';
      }
      html += '</tbody></table>';
      out.push(html);
      i = j - 1;
      continue;
    }

    // liste
    const ul = line.match(/^\s*[-*•+]\s+(.*)$/);
    const ol = line.match(/^\s*(\d+)[.)]\s+(.*)$/);
    if (ul || ol) {
      flushPara();
      const want = ul ? 'ul' : 'ol';
      if (listType && listType !== want) closeList();
      if (!listType) { out.push(`<${want}>`); listType = want; }
      let content = ul ? ul[1] : ol[2];
      // checkbox tipo - [ ] / - [x]
      const cb = content.match(/^\[( |x|X)\]\s+(.*)$/);
      if (cb) content = `${cb[1].toLowerCase() === 'x' ? '☑' : '☐'} ${cb[2]}`;
      out.push(`<li>${inlineFmt(content)}</li>`);
      continue;
    }
    closeList();

    // paragrafo
    para.push(inlineFmt(line));
  }
  closeAll();

  let html = out.join('\n');
  html = html.replace(/\u0001I(\d+)\u0001/g, (_m, idx) => inlines[Number(idx)] || '');
  return html;
}

/** Testo semplice da markdown (per anteprime e titoli). */
export function stripMarkdown(src, max = 120) {
  const plain = String(src || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_~|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length > max ? `${plain.slice(0, max - 1)}…` : plain;
}

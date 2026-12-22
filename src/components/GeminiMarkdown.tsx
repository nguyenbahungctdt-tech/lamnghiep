import React, { useState } from 'react';
import { Check, Copy, Info, AlertTriangle, Lightbulb, ExternalLink } from 'lucide-react';

export interface MarkdownCitationMeta {
  index: number;
  code: string;
  title: string;
  page?: number;
  docType?: string;
  effectiveLabel?: string;
}

/**
 * Repairs common Vietnamese PDF text-extraction spacing artifacts
 * (e.g. "c ủa" -> "của", "hi ệu" -> "hiệu", "QĐ -TTg" -> "QĐ-TTg").
 */
export function cleanVietnamesePdfText(raw: string, pageNum?: number): string {
  if (!raw) return '';
  let text = raw.replace(/\r\n/g, '\n').replace(/\u00a0/g, ' ');

  // Strip leading redundant page number printed at the top of extracted PDF chunks
  if (typeof pageNum === 'number' && pageNum > 0) {
    const pagePrefix = new RegExp(`^\\s*${pageNum}\\s+(?=[A-Za-zÀ-ỹĐ0-9])`);
    text = text.replace(pagePrefix, '');
  }

  // Repair split onset consonant + accented/unaccented Vietnamese vowel nucleus
  // Bare consonants (c, k, v, g, s, t, th, ch, ph, nh, ng, ngh, kh, gh, gi, tr, qu, d, đ, b, h, l, m, n, p, q, r, x)
  // are never standalone Vietnamese words before a vowel-starting syllable.
  const viVowelStart =
    '[aàáảãạăằắẳẵặâầấẩẫậeèéẻẽẹêềếểễệiìíỉĩịoòóỏõọôồốổỗộơờớởỡợuùúủũụưừứửữựyỳýỷỹỵ]';
  const viWordTail =
    '[a-zàáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]*';

  const splitConsonantRe = new RegExp(
    `(^|[\\s([{"'“‘/])(ngh|ch|gh|gi|kh|ng|nh|ph|qu|th|tr|[bcdfghklmnpqrstvxđ])\\s+(${viVowelStart}${viWordTail})`,
    'gi'
  );
  // Run twice to catch adjacent split syllables
  text = text.replace(splitConsonantRe, '$1$2$3');
  text = text.replace(splitConsonantRe, '$1$2$3');

  // Repair split diphthongs like "hi ệu", "tri ển", "ki ểm", "đi ều", "ti êu", "nghi ên", "bi ện"
  const splitDiphthongRe = new RegExp(
    `(^|[\\s([{"'“‘])(nghi|chi|khi|nhi|phi|thi|tri|bi|di|đi|hi|ki|li|mi|ni|pi|si|ti|vi|xi)\\s+([êềếểễệ][a-zđ]*)`,
    'gi'
  );
  text = text.replace(splitDiphthongRe, '$1$2$3');

  // Repair split ươ / uô diphthongs like "nư ớc", "trư ờng", "đư ợc", "thu ộc", "ngu ồn"
  const splitUoRe = new RegExp(
    `(^|[\\s([{"'“‘])([a-zđ]*ư)\\s+([ơờớởỡợ][a-zđ]*)`,
    'gi'
  );
  text = text.replace(splitUoRe, '$1$2$3');

  const splitUocRe = new RegExp(
    `(^|[\\s([{"'“‘])([a-zđ]*u)\\s+([ôồốổỗộ][a-zđ]*)`,
    'gi'
  );
  text = text.replace(splitUocRe, '$1$2$3');

  // Repair common hyphenated legal codes: "QĐ -TTg", "TT -BNNMT", "NĐ -CP"
  text = text.replace(/\b(QĐ|TT|NĐ|VBHN|CT|NQ|CV|TB|QCVN|TCVN)\s*-\s*([A-Za-zĐ0-9]+)/g, '$1-$2');
  // Remove stray space before punctuation
  text = text.replace(/\s+([,.;:!?])/g, '$1');
  // Collapse excess horizontal spaces while preserving newlines
  text = text.replace(/[ \t]{2,}/g, ' ');

  return text.trim();
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatInlineHtml(text: string): string {
  let out = escapeHtml(text);
  out = out.replace(/`([^`]+)`/g, '<code style="background:#f1f5f9;padding:1px 5px;border-radius:4px;font-family:monospace;font-size:0.92em;white-space:nowrap">$1</code>');
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  out = out.replace(/\[(\d+)(?:#p\d+)?(?:\s*,\s*\d+(?:#p\d+)?)*\]/g, (m) => {
    const clean = m.replace(/#p\d+/g, '');
    return `<sup style="color:#0d3b2e;font-weight:bold">${clean}</sup>`;
  });
  return out;
}

/**
 * Converts Gemini-style Markdown into clean executive HTML suitable for Word (.doc) and Print/PDF export.
 */
export function markdownToExportHtml(md: string): string {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const htmlParts: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i++;
      continue;
    }

    if (/^---+$|^\*\*\*+$/.test(line)) {
      htmlParts.push('<hr style="border:none;border-top:1px solid #cbd5e1;margin:14px 0"/>');
      i++;
      continue;
    }

    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const lvl = Math.min(4, headingMatch[1].length + 1);
      const size = lvl === 2 ? '16px' : lvl === 3 ? '14px' : '13px';
      htmlParts.push(
        `<h${lvl} style="color:#0d3b2e;font-size:${size};margin:14px 0 6px;border-bottom:${lvl === 2 ? '1px solid #d1fae5' : 'none'};padding-bottom:${lvl === 2 ? '4px' : '0'}">${formatInlineHtml(headingMatch[2])}</h${lvl}>`
      );
      i++;
      continue;
    }

    // Markdown table
    if (line.startsWith('|') && i + 1 < lines.length && /^\|?[\s:-]+\|/.test(lines[i + 1].trim())) {
      const headerCells = line.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      i += 2;
      const bodyRows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        bodyRows.push(lines[i].trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
        i++;
      }
      const thead = `<tr>${headerCells
        .map((c) => `<th style="background:#ecfdf5;color:#0d3b2e;border:1px solid #cbd5e1;padding:6px 8px;text-align:left;font-size:12px">${formatInlineHtml(c)}</th>`)
        .join('')}</tr>`;
      const tbody = bodyRows
        .map(
          (row) =>
            `<tr>${row
              .map((c) => `<td style="border:1px solid #cbd5e1;padding:6px 8px;vertical-align:top;font-size:12px">${formatInlineHtml(c)}</td>`)
              .join('')}</tr>`
        )
        .join('');
      htmlParts.push(
        `<table style="width:100%;border-collapse:collapse;margin:10px 0">${thead}${tbody}</table>`
      );
      continue;
    }

    // Blockquote
    if (line.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, '').replace(/^\[!(NOTE|WARNING|TIP)\]\s*/i, ''));
        i++;
      }
      htmlParts.push(
        `<blockquote style="margin:10px 0;padding:8px 12px;border-left:3px solid #24a77e;background:#f0fdf4;color:#1e293b;font-size:13px">${quoteLines
          .filter(Boolean)
          .map((q) => formatInlineHtml(q))
          .join('<br/>')}</blockquote>`
      );
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(`<li>${formatInlineHtml(lines[i].trim().replace(/^[-*•]\s+/, ''))}</li>`);
        i++;
      }
      htmlParts.push(`<ul style="margin:6px 0 10px 20px;padding:0">${items.join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(`<li>${formatInlineHtml(lines[i].trim().replace(/^\d+\.\s+/, ''))}</li>`);
        i++;
      }
      htmlParts.push(`<ol style="margin:6px 0 10px 20px;padding:0">${items.join('')}</ol>`);
      continue;
    }

    // Paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4}\s+|[-*•]\s+|\d+\.\s+|>|\||---+$|\*\*\*+$)/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    htmlParts.push(`<p style="margin:6px 0">${formatInlineHtml(paraLines.join(' '))}</p>`);
  }

  return htmlParts.join('\n');
}

interface InlineProps {
  text: string;
  citationMap: Map<number, MarkdownCitationMeta>;
  onCitationClick?: (index: number, pageOverride?: number) => void;
}

const InlineMarkdown: React.FC<InlineProps> = ({ text, citationMap, onCitationClick }) => {
  // Tokenize bold, inline code, links, italic, and inline citation markers [1], [1#p3], or [1, 2]
  const tokenRe =
    /(\*\*[^*\n]+\*\*|`[^`\n]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\)|\[\d+(?:#p\d+)?(?:\s*,\s*\d+(?:#p\d+)?)*\]|\*[^*\n]+\*)/g;

  const parts = text.split(tokenRe);

  return (
    <>
      {parts.map((part, idx) => {
        if (!part) return null;

        // Bold
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return (
            <strong key={idx} className="font-semibold text-slate-900">
              <InlineMarkdown
                text={part.slice(2, -2)}
                citationMap={citationMap}
                onCitationClick={onCitationClick}
              />
            </strong>
          );
        }

        // Inline code / legal symbol
        if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
          return (
            <code
              key={idx}
              className="px-1.5 py-0.5 mx-0.5 rounded-md bg-emerald-50/90 text-[#0d3b2e] border border-emerald-200/70 font-mono text-[0.86em] font-medium whitespace-nowrap"
            >
              {part.slice(1, -1)}
            </code>
          );
        }

        // Markdown link
        const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
        if (linkMatch) {
          return (
            <a
              key={idx}
              href={linkMatch[2]}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 text-[#0d6e52] hover:text-[#0a4d3a] underline decoration-emerald-400/70 underline-offset-2 font-medium"
            >
              {linkMatch[1]}
              <ExternalLink className="w-3 h-3 inline shrink-0" />
            </a>
          );
        }

        // Inline citations [1], [2#p3], or [1, 2]
        const citeMatch = part.match(/^\[(\d+(?:#p\d+)?(?:\s*,\s*\d+(?:#p\d+)?)*)\]$/);
        if (citeMatch) {
          const items = citeMatch[1].split(',').map((raw) => {
            const [numStr, pageStr] = raw.trim().split('#p');
            return {
              num: parseInt(numStr, 10),
              pageOverride: pageStr ? parseInt(pageStr, 10) : undefined
            };
          });
          return (
            <span key={idx} className="inline-flex items-center gap-0.5 align-baseline mx-0.5">
              {items.map(({ num, pageOverride }) => {
                const meta = citationMap.get(num);
                const targetPage = pageOverride ?? meta?.page;
                const tooltip = meta
                  ? `[${num}] ${meta.code}${targetPage ? ` (Tr.${targetPage})` : ''} — ${meta.title}`
                  : `Xem nguồn [${num}]`;
                return (
                  <button
                    key={`${num}-${pageOverride ?? 'd'}`}
                    type="button"
                    onClick={() => onCitationClick?.(num, pageOverride)}
                    title={tooltip}
                    className="inline-flex items-center justify-center min-w-[20px] h-[19px] px-1.5 rounded-full bg-[#e6f4ef] hover:bg-[#0d3b2e] text-[#0d3b2e] hover:text-white border border-[#b9e1d3] hover:border-[#0d3b2e] text-[10.5px] font-bold leading-none transition-colors cursor-pointer align-middle -translate-y-[1px]"
                  >
                    {num}
                  </button>
                );
              })}
            </span>
          );
        }

        // Italic
        if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
          return (
            <em key={idx} className="italic text-slate-700">
              {part.slice(1, -1)}
            </em>
          );
        }

        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </>
  );
};

const CodeBlock: React.FC<{ language: string; code: string }> = ({ language, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="my-3.5 rounded-2xl overflow-hidden border border-slate-200/90 bg-[#f8faf9]">
      <div className="flex items-center justify-between px-3.5 py-2 bg-[#eef3f1] border-b border-slate-200/80 text-[11px] text-slate-600">
        <span className="font-semibold uppercase tracking-wider">{language || 'Công thức / Mẫu'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 text-slate-600 hover:text-[#0d3b2e] font-medium transition"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Đã chép' : 'Sao chép'}
        </button>
      </div>
      <pre className="p-3.5 text-[13px] leading-relaxed text-slate-800 overflow-x-auto font-mono">
        <code>{code}</code>
      </pre>
    </div>
  );
};

interface GeminiMarkdownProps {
  content: string;
  citations?: MarkdownCitationMeta[];
  onCitationClick?: (index: number, pageOverride?: number) => void;
  isStreaming?: boolean;
}

export const GeminiMarkdown: React.FC<GeminiMarkdownProps> = ({
  content,
  citations = [],
  onCitationClick,
  isStreaming = false
}) => {
  const citationMap = new Map<number, MarkdownCitationMeta>();
  citations.forEach((c) => citationMap.set(c.index, c));

  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line) {
      i++;
      continue;
    }

    // Fenced code block
    if (line.startsWith('```')) {
      const lang = line.slice(3).trim();
      i++;
      const codeLines: string[] = [];
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push(<CodeBlock key={`code-${i}`} language={lang} code={codeLines.join('\n')} />);
      continue;
    }

    // Horizontal rule
    if (/^---+$|^\*\*\*+$|^___+$/.test(line)) {
      blocks.push(<hr key={`hr-${i}`} className="my-4 border-slate-200/80" />);
      i++;
      continue;
    }

    // Headings (#, ##, ###, ####)
    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const titleText = headingMatch[2].trim();
      if (level <= 2) {
        blocks.push(
          <h2
            key={`h2-${i}`}
            className="mt-5 first:mt-0 mb-2.5 text-[16px] sm:text-[17px] font-semibold text-slate-900 tracking-tight flex items-center gap-2"
          >
            <InlineMarkdown text={titleText} citationMap={citationMap} onCitationClick={onCitationClick} />
          </h2>
        );
      } else if (level === 3) {
        blocks.push(
          <h3
            key={`h3-${i}`}
            className="mt-4 first:mt-0 mb-2 text-[15px] font-semibold text-[#0d3b2e] tracking-tight"
          >
            <InlineMarkdown text={titleText} citationMap={citationMap} onCitationClick={onCitationClick} />
          </h3>
        );
      } else {
        blocks.push(
          <h4 key={`h4-${i}`} className="mt-3 mb-1.5 text-[14px] font-semibold text-slate-800">
            <InlineMarkdown text={titleText} citationMap={citationMap} onCitationClick={onCitationClick} />
          </h4>
        );
      }
      i++;
      continue;
    }

    // Roman numeral standalone section header fallback (e.g. "I. TRẢ LỜI TRỰC TIẾP...")
    if (/^(I|II|III|IV|V)\.\s+[A-ZĐÀ-Ỹ\s&(),-]{5,}$/.test(line)) {
      blocks.push(
        <h3
          key={`roman-${i}`}
          className="mt-5 first:mt-0 mb-2 text-[15px] font-semibold text-[#0d3b2e] tracking-tight border-b border-emerald-100 pb-1.5"
        >
          {line}
        </h3>
      );
      i++;
      continue;
    }

    // Markdown Table
    if (line.startsWith('|') && i + 1 < lines.length && /^\|?[\s:-]+\|/.test(lines[i + 1].trim())) {
      const headers = line
        .replace(/^\||\|$/g, '')
        .split('|')
        .map((c) => c.trim());
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(
          lines[i]
            .trim()
            .replace(/^\||\|$/g, '')
            .split('|')
            .map((c) => c.trim())
        );
        i++;
      }

      blocks.push(
        <div
          key={`tbl-${i}`}
          className="my-4 rounded-2xl border border-slate-200/90 overflow-hidden bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
        >
          <div className="overflow-x-auto legal-scroll">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[#f3f7f5] border-b border-slate-200/90">
                  {headers.map((h, hIdx) => (
                    <th
                      key={hIdx}
                      className="px-3.5 py-2.5 font-semibold text-[#0d3b2e] whitespace-nowrap text-[12px]"
                    >
                      <InlineMarkdown text={h} citationMap={citationMap} onCitationClick={onCitationClick} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-[#f8fbfa] transition-colors">
                    {headers.map((_, cIdx) => (
                      <td key={cIdx} className="px-3.5 py-2.5 text-slate-700 align-top leading-snug">
                        <InlineMarkdown
                          text={row[cIdx] || ''}
                          citationMap={citationMap}
                          onCitationClick={onCitationClick}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
      continue;
    }

    // Blockquote / Callout (> [!NOTE], > [!WARNING], > [!TIP], > ...)
    if (line.startsWith('>')) {
      const qLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      let variant: 'note' | 'warning' | 'tip' = 'note';
      if (qLines[0] && /^\[!WARNING\]/i.test(qLines[0])) {
        variant = 'warning';
        qLines[0] = qLines[0].replace(/^\[!WARNING\]\s*/i, '');
      } else if (qLines[0] && /^\[!TIP\]/i.test(qLines[0])) {
        variant = 'tip';
        qLines[0] = qLines[0].replace(/^\[!TIP\]\s*/i, '');
      } else if (qLines[0] && /^\[!NOTE\]/i.test(qLines[0])) {
        variant = 'note';
        qLines[0] = qLines[0].replace(/^\[!NOTE\]\s*/i, '');
      }
      const cleanedLines = qLines.filter((l) => l.trim().length > 0);

      const styleMap = {
        note: {
          box: 'bg-[#f2f9f6] border-[#a8dbc8] text-slate-800',
          icon: <Info className="w-4 h-4 text-[#0d6e52] shrink-0 mt-0.5" />
        },
        warning: {
          box: 'bg-amber-50/85 border-amber-300/90 text-amber-950',
          icon: <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        },
        tip: {
          box: 'bg-sky-50/80 border-sky-200 text-slate-800',
          icon: <Lightbulb className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
        }
      }[variant];

      blocks.push(
        <div
          key={`bq-${i}`}
          className={`my-3.5 rounded-2xl border px-4 py-3 text-[13.5px] leading-relaxed flex items-start gap-2.5 ${styleMap.box}`}
        >
          {styleMap.icon}
          <div className="space-y-1 flex-1 min-w-0">
            {cleanedLines.map((ql, qIdx) => (
              <p key={qIdx}>
                <InlineMarkdown text={ql} citationMap={citationMap} onCitationClick={onCitationClick} />
              </p>
            ))}
          </div>
        </div>
      );
      continue;
    }

    // Unordered list (- , * , • )
    if (/^[-*•]\s+/.test(line)) {
      const items: { text: string; indent: boolean }[] = [];
      while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
        const leadingSpaces = lines[i].match(/^(\s*)/)?.[1].length || 0;
        items.push({
          text: lines[i].trim().replace(/^[-*•]\s+/, ''),
          indent: leadingSpaces >= 2
        });
        i++;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="my-2.5 space-y-2 text-[14.5px] leading-[1.7] text-slate-800">
          {items.map((item, idx) => (
            <li key={idx} className={`flex items-start gap-2.5 ${item.indent ? 'ml-5' : ''}`}>
              <span
                className={`mt-[10px] rounded-full shrink-0 ${
                  item.indent ? 'w-1.5 h-1.5 border border-[#24a77e]' : 'w-1.5 h-1.5 bg-[#1b7a5c]'
                }`}
              />
              <span className="flex-1 min-w-0">
                <InlineMarkdown text={item.text} citationMap={citationMap} onCitationClick={onCitationClick} />
              </span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list (1. , 2. )
    if (/^\d+\.\s+/.test(line)) {
      const items: { num: string; text: string }[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        const m = lines[i].trim().match(/^(\d+)\.\s+(.+)$/);
        if (m) {
          items.push({ num: m[1], text: m[2] });
        }
        i++;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="my-2.5 space-y-2.5 text-[14.5px] leading-[1.7] text-slate-800">
          {items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2.5">
              <span className="mt-[2px] w-5 h-5 rounded-full bg-[#e8f4ef] text-[#0d3b2e] text-[11.5px] font-bold flex items-center justify-center shrink-0">
                {item.num}
              </span>
              <span className="flex-1 min-w-0">
                <InlineMarkdown text={item.text} citationMap={citationMap} onCitationClick={onCitationClick} />
              </span>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Normal paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4}\s+|[-*•]\s+|\d+\.\s+|>|\||```|---+$|\*\*\*+$|___+$|(I|II|III|IV|V)\.\s+[A-ZĐÀ-Ỹ\s&(),-]{5,}$)/.test(
        lines[i].trim()
      )
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push(
      <p key={`p-${i}`} className="my-2.5 first:mt-0 text-[14.5px] sm:text-[15px] leading-[1.72] text-slate-800">
        <InlineMarkdown text={paraLines.join(' ')} citationMap={citationMap} onCitationClick={onCitationClick} />
      </p>
    );
  }

  return (
    <div className="gemini-prose">
      {blocks}
      {isStreaming && (
        <span className="inline-block w-2 h-4 ml-1 align-middle rounded-xs bg-[#24a77e] animate-pulse" />
      )}
    </div>
  );
};

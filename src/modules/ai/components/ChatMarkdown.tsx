// Renders the Markdown the AI advisor replies with (paragraphs, lists, tables, code, bold, links)
// as React elements. No HTML from the model is ever injected, and only http(s) or in-app links are kept.
import { Fragment, type ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '@/shared/lib/utils';

type Block =
  | { kind: 'heading'; level: number; text: string }
  | { kind: 'paragraph'; lines: string[] }
  | { kind: 'list'; ordered: boolean; start: number; items: ListItem[] }
  | { kind: 'quote'; lines: string[] }
  | { kind: 'code'; text: string }
  | { kind: 'table'; header: string[]; rows: string[][] }
  | { kind: 'rule' };

interface ListItem {
  text: string;
  children: ListItem[];
  ordered: boolean;
}

const LIST_RE = /^(\s*)([-*+•]|\d+[.)])\s+(.*)$/;
const TABLE_SEPARATOR_RE = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;

const splitRow = (line: string) =>
  line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());

function parseList(lines: string[], start: number): { block: Block; next: number } {
  const first = LIST_RE.exec(lines[start])!;
  const baseIndent = first[1].length;
  const ordered = /\d/.test(first[2]);
  const items: ListItem[] = [];
  let i = start;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      // A blank line inside a list only continues it when the next line is another item.
      const nextLine = lines[i + 1];
      if (nextLine !== undefined && LIST_RE.test(nextLine)) {
        i++;
        continue;
      }
      break;
    }
    const m = LIST_RE.exec(line);
    if (m) {
      const indent = m[1].length;
      const item: ListItem = { text: m[3], children: [], ordered: /\d/.test(m[2]) };
      if (indent > baseIndent && items.length > 0) items[items.length - 1].children.push(item);
      else items.push(item);
    } else if (items.length > 0 && /^\s+\S/.test(line)) {
      // Indented continuation of the previous item.
      const last = items[items.length - 1];
      const target = last.children.length ? last.children[last.children.length - 1] : last;
      target.text += ` ${line.trim()}`;
    } else {
      break;
    }
    i++;
  }
  return { block: { kind: 'list', ordered, start: ordered ? parseInt(first[2], 10) || 1 : 1, items }, next: i };
}

export function parseMarkdown(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) {
      i++;
      continue;
    }
    if (trimmed.startsWith('```')) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) body.push(lines[i++]);
      i++;
      blocks.push({ kind: 'code', text: body.join('\n') });
      continue;
    }
    const heading = /^(#{1,6})\s+(.*)$/.exec(trimmed);
    if (heading) {
      blocks.push({ kind: 'heading', level: heading[1].length, text: heading[2].replace(/#+$/, '').trim() });
      i++;
      continue;
    }
    if (/^([-*_])(\s*\1){2,}$/.test(trimmed)) {
      blocks.push({ kind: 'rule' });
      i++;
      continue;
    }
    if (trimmed.includes('|') && i + 1 < lines.length && TABLE_SEPARATOR_RE.test(lines[i + 1])) {
      const header = splitRow(line);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) rows.push(splitRow(lines[i++]));
      blocks.push({ kind: 'table', header, rows });
      continue;
    }
    if (LIST_RE.test(line)) {
      const { block, next } = parseList(lines, i);
      blocks.push(block);
      i = next;
      continue;
    }
    if (trimmed.startsWith('>')) {
      const quote: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) quote.push(lines[i++].trim().replace(/^>\s?/, ''));
      blocks.push({ kind: 'quote', lines: quote });
      continue;
    }
    const paragraph: string[] = [];
    while (i < lines.length && lines[i].trim() && !LIST_RE.test(lines[i]) && !/^(#{1,6})\s/.test(lines[i].trim())
      && !lines[i].trim().startsWith('```') && !lines[i].trim().startsWith('>')) {
      paragraph.push(lines[i++].trim());
    }
    blocks.push({ kind: 'paragraph', lines: paragraph });
  }
  return blocks;
}

const INLINE_RE = /(`[^`]+`)|(\*\*[^*]+\*\*|__[^_]+__)|(\[[^\]]+\]\([^)\s]+\))|(\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g;

function safeHref(href: string): string | null {
  if (/^https?:\/\//i.test(href)) return href;
  if (href.startsWith('/') && !href.startsWith('//')) return href;
  return null;
}

const LATEX_SYMBOLS: [RegExp, string][] = [
  [/\\(?:rightarrow|to)\b/g, '→'],
  [/\\leftarrow\b/g, '←'],
  [/\\leftrightarrow\b/g, '↔'],
  [/\\(?:Rightarrow|implies)\b/g, '⇒'],
  [/\\Leftarrow\b/g, '⇐'],
  [/\\(?:Leftrightarrow|iff)\b/g, '⇔'],
  [/\\(?:geq|ge)\b/g, '≥'],
  [/\\(?:leq|le)\b/g, '≤'],
  [/\\(?:neq|ne)\b/g, '≠'],
  [/\\approx\b/g, '≈'],
  [/\\times\b/g, '×'],
  [/\\cdot\b/g, '·'],
  [/\\div\b/g, '÷'],
  [/\\pm\b/g, '±'],
  [/\\infty\b/g, '∞'],
  [/\\sum\b/g, '∑'],
  [/\\%/g, '%'],
];

function convertLatexExpr(expr: string): string {
  let out = expr.trim();
  out = out.replace(/\\(?:text|mathrm|mathbf|textit)\{([^}]*)\}/g, '$1');
  out = out.replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1/$2');
  out = out.replace(/\\sqrt\{([^}]*)\}/g, '√($1)');
  for (const [re, sym] of LATEX_SYMBOLS) out = out.replace(re, sym);
  return out.replace(/\s{2,}/g, ' ').trim();
}

/** Replaces inline LaTeX math ($...$ or \(...\)) with readable Unicode symbols while preserving plain currency. */
export function normalizeLatexText(segment: string): string {
  if (!segment.includes('$') && !segment.includes('\\')) return segment;
  let out = segment.replace(/\$\$([^$]+)\$\$/g, (_, inner: string) => convertLatexExpr(inner));
  out = out.replace(/\\\(([^)]+)\\\)/g, (_, inner: string) => convertLatexExpr(inner));
  out = out.replace(/\$([^$\n]+?)\$/g, (full, inner: string) => {
    const trimmed = inner.trim();
    if (!trimmed) return full;
    // Only treat as LaTeX math if it contains a backslash command or math operator (avoid mangling "$50 to $100").
    if (/[\\=<>+\-*/^]/.test(trimmed)) return convertLatexExpr(trimmed);
    return full;
  });
  // Also catch bare LaTeX arrows/comparisons that models sometimes emit without $ delimiters.
  for (const [re, sym] of LATEX_SYMBOLS) out = out.replace(re, sym);
  return out;
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let n = 0;
  for (const match of text.matchAll(INLINE_RE)) {
    const index = match.index ?? 0;
    if (index > last) out.push(normalizeLatexText(text.slice(last, index)));
    const token = match[0];
    const key = `${keyPrefix}-${n++}`;
    if (match[1]) {
      out.push(
        <code key={key} className="rounded-sm bg-surface-page px-1 py-0.5 font-mono text-[0.85em] text-ink-primary">
          {token.slice(1, -1)}
        </code>,
      );
    } else if (match[2]) {
      out.push(<strong key={key} className="font-semibold text-ink-primary">{renderInline(token.slice(2, -2), key)}</strong>);
    } else if (match[3]) {
      const [, label, href] = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(token) ?? [];
      const safe = href ? safeHref(href) : null;
      if (!safe) out.push(label ?? token);
      else if (safe.startsWith('/'))
        out.push(<Link key={key} to={safe} className="font-medium text-brand-ink underline underline-offset-2 hover:text-brand">{label}</Link>);
      else
        out.push(
          <a key={key} href={safe} target="_blank" rel="noreferrer noopener" className="font-medium text-brand-ink underline underline-offset-2 hover:text-brand">
            {label}
          </a>,
        );
    } else if (match[4]) {
      out.push(<em key={key}>{renderInline(token.slice(1, -1), key)}</em>);
    }
    last = index + token.length;
  }
  if (last < text.length) out.push(normalizeLatexText(text.slice(last)));
  return out;
}

function ListView({ items, ordered, start, depth, keyPrefix }: {
  items: ListItem[]; ordered: boolean; start?: number; depth: number; keyPrefix: string;
}) {
  const Tag = ordered ? 'ol' : 'ul';
  return (
    <Tag
      start={ordered ? start : undefined}
      className={cn('space-y-1 pl-5', ordered ? 'list-decimal' : depth > 0 ? 'list-[circle]' : 'list-disc', depth > 0 && 'mt-1')}
    >
      {items.map((item, idx) => (
        <li key={`${keyPrefix}-${idx}`} className="pl-0.5 marker:text-ink-subtle">
          {renderInline(item.text, `${keyPrefix}-${idx}`)}
          {item.children.length > 0 && (
            <ListView items={item.children} ordered={item.children[0].ordered} depth={depth + 1} keyPrefix={`${keyPrefix}-${idx}c`} />
          )}
        </li>
      ))}
    </Tag>
  );
}

export function ChatMarkdown({ content, className }: { content: string; className?: string }) {
  const blocks = parseMarkdown(content);
  return (
    <div className={cn('space-y-2.5 break-words text-sm leading-relaxed text-ink-primary', className)}>
      {blocks.map((block, b) => {
        const key = `b${b}`;
        switch (block.kind) {
          case 'heading':
            return (
              <p key={key} className={cn('font-semibold text-ink-primary', block.level <= 2 ? 'text-[15px]' : 'text-sm', b > 0 && 'pt-1')}>
                {renderInline(block.text, key)}
              </p>
            );
          case 'paragraph':
            return (
              <p key={key}>
                {block.lines.map((line, l) => (
                  <Fragment key={l}>
                    {l > 0 && <br />}
                    {renderInline(line, `${key}-${l}`)}
                  </Fragment>
                ))}
              </p>
            );
          case 'list':
            return <ListView key={key} items={block.items} ordered={block.ordered} start={block.start} depth={0} keyPrefix={key} />;
          case 'quote':
            return (
              <blockquote key={key} className="border-l-2 border-brand/40 pl-3 text-ink-secondary">
                {block.lines.map((line, l) => (
                  <Fragment key={l}>
                    {l > 0 && <br />}
                    {renderInline(line, `${key}-${l}`)}
                  </Fragment>
                ))}
              </blockquote>
            );
          case 'code':
            return (
              <pre key={key} className="overflow-x-auto rounded-md bg-surface-page px-3 py-2 font-mono text-xs leading-relaxed text-ink-primary">
                {block.text}
              </pre>
            );
          case 'table':
            return (
              <div key={key} className="overflow-x-auto rounded-md border border-line">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead className="bg-surface-page">
                    <tr>
                      {block.header.map((cell, c) => (
                        <th key={c} className="whitespace-nowrap px-2.5 py-1.5 font-semibold text-ink-primary">
                          {renderInline(cell, `${key}-h${c}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, r) => (
                      <tr key={r} className="border-t border-line">
                        {row.map((cell, c) => (
                          <td key={c} className="px-2.5 py-1.5 align-top text-ink-secondary">
                            {renderInline(cell, `${key}-${r}-${c}`)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case 'rule':
            return <hr key={key} className="border-line" />;
          default:
            return null;
        }
      })}
    </div>
  );
}

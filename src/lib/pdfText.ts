import type { jsPDF } from 'jspdf';

/**
 * Normalizes Unicode characters that standard PDF WinAnsi (Helvetica / Courier)
 * fonts cannot render cleanly (e.g. "▾" rendering as "%¾"), while keeping
 * line breaks and printable Latin-1 / Indonesian punctuation intact.
 */
export function sanitizePdfText(value: unknown): string {
  if (value === null || value === undefined) return '';
  let text = String(value);

  const replacements: Array<[RegExp, string]> = [
    [/\r\n/g, '\n'],
    [/\r/g, '\n'],
    [/[\u25BE\u25BC\u25B4\u25B2]/g, ' '],
    [/[\u2192\u21D2\u279C\u27A4\u2197]/g, '->'],
    [/[\u2190\u21D0]/g, '<-'],
    [/[\u2195\u2194]/g, '-'],
    [/\u2265/g, '>='],
    [/\u2264/g, '<='],
    [/\u2260/g, '!='],
    [/[\u2713\u2714\u2611]/g, '[v]'],
    [/[\u2717\u2718]/g, '[x]'],
    [/[\u2022\u25CF\u25CB\u25AA\u25A0]/g, '*'],
    [/\u2630/g, 'Menu'],
    [/\u2026/g, '...'],
    [/[\u2014\u2013\u2212]/g, '-'],
    [/[\u201C\u201D]/g, '"'],
    [/[\u2018\u2019]/g, "'"],
    [/\u203A/g, '>'],
    [/\u2039/g, '<'],
    [/\u00A0/g, ' '],
  ];

  for (const [pattern, replacement] of replacements) {
    text = text.replace(pattern, replacement);
  }

  // Strip emojis / pictographs / variation selectors outside WinAnsi range
  text = text
    .replace(/[\uFE00-\uFE0F\u200D]/g, '')
    .replace(/[^\x09\x0A\x20-\x7E\xA0-\xFF]/g, '');

  // Collapse repeated horizontal spaces created when stripping symbols, keeping newlines
  return text
    .split('\n')
    .map((line) => line.replace(/[ \t]{2,}/g, ' ').trimEnd())
    .join('\n');
}

/**
 * Fits a single-line string into `maxWidth` mm using the currently active font on `doc`.
 */
export function fitPdfSingleLine(
  doc: jsPDF,
  value: unknown,
  maxWidth: number,
  ellipsis = '...'
): string {
  const clean = sanitizePdfText(value).replace(/\s+/g, ' ').trim();
  if (!clean || maxWidth <= 0) return '';
  if (doc.getTextWidth(clean) <= maxWidth) return clean;

  const ellW = doc.getTextWidth(ellipsis);
  if (ellW >= maxWidth) return '';

  let result = clean;
  while (result.length > 1 && doc.getTextWidth(`${result}${ellipsis}`) > maxWidth) {
    result = result.slice(0, -1).trimEnd();
  }
  return `${result}${ellipsis}`;
}

/**
 * Wraps text into at most `maxLines` lines using `doc.splitTextToSize`,
 * appending `ellipsis` on the final line if clamped.
 */
export function wrapPdfMaxLines(
  doc: jsPDF,
  value: unknown,
  maxWidth: number,
  maxLines: number,
  ellipsis = '...'
): string[] {
  const clean = sanitizePdfText(value).trim();
  if (!clean) return [];
  const wrapped = doc.splitTextToSize(clean, maxWidth) as string[];
  if (wrapped.length <= maxLines) return wrapped;
  const kept = wrapped.slice(0, maxLines);
  const lastIdx = maxLines - 1;
  kept[lastIdx] = fitPdfSingleLine(
    doc,
    `${kept[lastIdx]} ${wrapped.slice(maxLines).join(' ')}`,
    maxWidth,
    ellipsis
  );
  return kept;
}

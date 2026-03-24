/**
 * Rendering Utilities
 *
 * Shared utilities for rendering HUD elements.
 * Includes robust Unicode string width calculation adapted from claude-hud.
 */

// ============================================================================
// ANSI Escape Code Handling
// ============================================================================

// eslint-disable-next-line no-control-regex
const ANSI_ESCAPE_PATTERN = /^\x1b\[[0-9;]*m/;
const ANSI_ESCAPE_GLOBAL = /\x1b\[[0-9;]*m/g;
const ANSI_RESET = '\x1b[0m';

/**
 * Strip ANSI escape codes from a string.
 */
export function stripAnsi(str: string): string {
  return str.replace(ANSI_ESCAPE_GLOBAL, '');
}

/**
 * Split a string into ANSI tokens and text tokens.
 */
function splitAnsiTokens(str: string): Array<{ type: 'ansi' | 'text'; value: string }> {
  const tokens: Array<{ type: 'ansi' | 'text'; value: string }> = [];
  let i = 0;

  while (i < str.length) {
    const ansiMatch = ANSI_ESCAPE_PATTERN.exec(str.slice(i));
    if (ansiMatch) {
      tokens.push({ type: 'ansi', value: ansiMatch[0] });
      i += ansiMatch[0].length;
      continue;
    }

    let j = i;
    while (j < str.length) {
      const nextAnsi = ANSI_ESCAPE_PATTERN.exec(str.slice(j));
      if (nextAnsi) {
        break;
      }
      j += 1;
    }
    tokens.push({ type: 'text', value: str.slice(i, j) });
    i = j;
  }

  return tokens;
}

// ============================================================================
// Grapheme Segmentation
// ============================================================================

// Intl.Segmenter type declaration for TypeScript compatibility
interface IntlSegmenter {
  segment(input: string): Iterable<{ segment: string }>;
}

const GRAPHEME_SEGMENTER: IntlSegmenter | null = typeof Intl !== 'undefined' && 'Segmenter' in Intl
  ? new (Intl as unknown as { Segmenter: new (locale: string | undefined, options: { granularity: string }) => IntlSegmenter }).Segmenter(undefined, { granularity: 'grapheme' })
  : null;

/**
 * Split text into grapheme clusters (user-perceived characters).
 * Uses Intl.Segmenter when available, falls back to Array.from.
 */
function segmentGraphemes(text: string): string[] {
  if (!text) {
    return [];
  }
  if (!GRAPHEME_SEGMENTER) {
    return Array.from(text);
  }
  return Array.from(GRAPHEME_SEGMENTER.segment(text), segment => segment.segment);
}

// ============================================================================
// Character Width Calculation
// ============================================================================

/**
 * Check if a code point is a wide character (CJK, Hangul, fullwidth forms, etc.).
 * Based on Unicode East Asian Width and claude-hud implementation.
 */
function isWideCodePoint(codePoint: number): boolean {
  return codePoint >= 0x1100 && (
    codePoint <= 0x115F || // Hangul Jamo
    codePoint === 0x2329 ||
    codePoint === 0x232A ||
    (codePoint >= 0x2E80 && codePoint <= 0xA4CF && codePoint !== 0x303F) ||
    (codePoint >= 0xAC00 && codePoint <= 0xD7A3) || // Hangul Syllables
    (codePoint >= 0xF900 && codePoint <= 0xFAFF) || // CJK Compatibility Ideographs
    (codePoint >= 0xFE10 && codePoint <= 0xFE19) || // Vertical Forms
    (codePoint >= 0xFE30 && codePoint <= 0xFE6F) || // CJK Compatibility Forms
    (codePoint >= 0xFF00 && codePoint <= 0xFF60) || // Fullwidth Forms
    (codePoint >= 0xFFE0 && codePoint <= 0xFFE6) || // Fullwidth Symbols
    (codePoint >= 0x1F300 && codePoint <= 0x1FAFF) || // Emoji & Pictographs
    (codePoint >= 0x20000 && codePoint <= 0x3FFFD)   // CJK Extension B-G
  );
}

/**
 * Calculate the display width of a single grapheme.
 * Handles emoji, combining marks, zero-width joiners, and wide characters.
 * 
 * Adapted from claude-hud's graphemeWidth function.
 */
function graphemeWidth(grapheme: string): number {
  if (!grapheme || /^\p{Control}$/u.test(grapheme)) {
    return 0;
  }

  // Emoji glyphs and ZWJ sequences generally render as double-width
  if (/\p{Extended_Pictographic}/u.test(grapheme)) {
    return 2;
  }

  let hasVisibleBase = false;
  let width = 0;
  for (const char of Array.from(grapheme)) {
    if (/^\p{Mark}$/u.test(char) || char === '\u200D' || char === '\uFE0F') {
      // Zero-width joiner and variation selectors are combining
      continue;
    }
    hasVisibleBase = true;
    const codePoint = char.codePointAt(0);
    if (codePoint !== undefined && isWideCodePoint(codePoint)) {
      width = Math.max(width, 2);
    } else {
      width = Math.max(width, 1);
    }
  }

  return hasVisibleBase ? width : 0;
}

// ============================================================================
// String Width Utilities
// ============================================================================

/**
 * Get the visual width of a string (handles ANSI codes, emoji, CJK, combining characters).
 * 
 * This implementation uses proper grapheme segmentation and correctly handles:
 * - ANSI escape codes (ignored in width calculation)
 * - Emoji and emoji sequences (width 2)
 * - CJK characters (width 2)
 * - Combining marks and zero-width characters (width 0)
 * 
 * Adapted from claude-hud's visualLength function.
 */
export function visualWidth(str: string): number {
  let width = 0;
  for (const token of splitAnsiTokens(str)) {
    if (token.type === 'ansi') {
      continue;
    }
    for (const grapheme of segmentGraphemes(token.value)) {
      width += graphemeWidth(grapheme);
    }
  }
  return width;
}

/**
 * Slice a string to a maximum visible width, preserving ANSI codes.
 * 
 * Adapted from claude-hud's sliceVisible function.
 */
function sliceVisible(str: string, maxVisible: number): string {
  if (maxVisible <= 0) {
    return '';
  }

  let result = '';
  let visibleWidth = 0;
  let done = false;
  let i = 0;

  while (i < str.length && !done) {
    const ansiMatch = ANSI_ESCAPE_PATTERN.exec(str.slice(i));
    if (ansiMatch) {
      result += ansiMatch[0];
      i += ansiMatch[0].length;
      continue;
    }

    let j = i;
    while (j < str.length) {
      const nextAnsi = ANSI_ESCAPE_PATTERN.exec(str.slice(j));
      if (nextAnsi) {
        break;
      }
      j += 1;
    }

    const plainChunk = str.slice(i, j);
    for (const grapheme of segmentGraphemes(plainChunk)) {
      const graphemeCellWidth = graphemeWidth(grapheme);
      if (visibleWidth + graphemeCellWidth > maxVisible) {
        done = true;
        break;
      }
      result += grapheme;
      visibleWidth += graphemeCellWidth;
    }

    i = j;
  }

  return result;
}

/**
 * Truncate a string to fit within a given visual width.
 * Preserves ANSI codes and adds a suffix if truncated.
 * 
 * Adapted from claude-hud's truncateToWidth function.
 */
export function truncateToWidth(str: string, maxWidth: number, suffix: string = '…'): string {
  if (maxWidth <= 0 || visualWidth(str) <= maxWidth) {
    return str;
  }

  const suffixToUse = maxWidth >= 3 ? suffix : (maxWidth >= 1 ? '.' : '');
  const keep = Math.max(0, maxWidth - visualWidth(suffixToUse));
  return `${sliceVisible(str, keep)}${suffixToUse}${ANSI_RESET}`;
}

// ============================================================================
// Bar Rendering
// ============================================================================

const BAR_CHARS = ['░', '▒', '▓', '█'];
const BAR_EMPTY = '░';
const BAR_FILLED = '█';

/**
 * Render a progress bar.
 */
export function renderBar(
  percentage: number,
  width: number,
  filledChar: string = BAR_FILLED,
  emptyChar: string = BAR_EMPTY
): string {
  const filled = Math.round((percentage / 100) * width);
  const empty = width - filled;
  return filledChar.repeat(filled) + emptyChar.repeat(empty);
}

/**
 * Render a gradient bar with multiple colors based on thresholds.
 */
export function renderGradientBar(
  percentage: number,
  width: number,
  thresholds: { warning: number; critical: number },
  colors: { good: string; warning: string; critical: string },
  colorFn: (color: string, text: string) => string
): string {
  const color = percentage >= thresholds.critical
    ? colors.critical
    : percentage >= thresholds.warning
      ? colors.warning
      : colors.good;

  return colorFn(color, renderBar(percentage, width));
}

// ============================================================================
// Time Formatting
// ============================================================================

/**
 * Format a duration in milliseconds to a human-readable string.
 * Matches claude-hud format: <1m, 2m, 1h 30m, etc.
 */
export function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    const remainingMinutes = minutes % 60;
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
  } else if (minutes > 0) {
    return `${minutes}m`;
  } else {
    return '<1m';  // Match claude-hud format
  }
}

/**
 * Format elapsed time for agents (more detailed).
 * Format: <1s, 30s, 2m 15s, 1h 30m
 */
export function formatElapsed(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    const remainingMinutes = minutes % 60;
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
  } else if (minutes > 0) {
    const remainingSeconds = seconds % 60;
    return remainingSeconds > 0 ? `${minutes}m ${remainingSeconds}s` : `${minutes}m`;
  } else {
    return '<1s';
  }
}

/**
 * Format a timestamp to a relative time string.
 */
export function formatRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  return formatDuration(diff);
}

// ============================================================================
// Number Formatting
// ============================================================================

/**
 * Format a number with K/M suffixes.
 */
export function formatNumber(num: number): string {
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(1)}M`;
  } else if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}K`;
  }
  return num.toString();
}

/**
 * Format tokens with appropriate suffix.
 */
export function formatTokens(tokens: number): string {
  return formatNumber(tokens);
}

// ============================================================================
// ANSI Color Helpers
// ============================================================================

export const ANSI = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  italic: '\x1b[3m',

  // Foreground colors
  black: '\x1b[30m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',

  // Bright foreground colors
  brightBlack: '\x1b[90m',
  brightRed: '\x1b[91m',
  brightGreen: '\x1b[92m',
  brightYellow: '\x1b[93m',
  brightBlue: '\x1b[94m',
  brightMagenta: '\x1b[95m',
  brightCyan: '\x1b[96m',
  brightWhite: '\x1b[97m',
};

/**
 * Apply ANSI color to text.
 */
export function colorize(text: string, colorCode: string): string {
  return `${colorCode}${text}${ANSI.reset}`;
}

// ============================================================================
// Symbol Constants
// ============================================================================

export const SYMBOLS = {
  // Status indicators
  running: '◐',
  completed: '✓',
  error: '✗',
  pending: '○',

  // Git
  branch: '⑂',
  dirty: '*',
  ahead: '↑',
  behind: '↓',

  // Separators
  bullet: '•',
  separator: '│',
  arrow: '→',

  // Progress
  bar: {
    empty: '░',
    filled: '█',
    partial: ['▏', '▎', '▍', '▌', '▋', '▊', '▉'],
  },
};

/**
 * Context Bar Renderer
 *
 * Renders the context window usage bar and percentage display.
 * Matches claude-hud's format with adaptive bar width and token breakdown.
 */

import type { ContextUsage, HudConfig } from '../types.js';
import { renderBar, formatTokens, SYMBOLS, visualWidth, truncateToWidth } from './utils.js';

// ============================================================================
// Adaptive Bar Width (matching claude-hud)
// ============================================================================

/**
 * Get the appropriate bar width based on terminal width.
 * Matches claude-hud's getAdaptiveBarWidth():
 * - Narrow (<60 cols): 4 chars
 * - Medium (60-99 cols): 6 chars
 * - Wide (>=100 cols): 10 chars
 *
 * @param terminalWidth - The terminal width
 * @param isWidget - Whether the HUD is displayed as a widget (above/below editor)
 *                   If true, accounts for widget padding (4 chars)
 */
function getAdaptiveBarWidth(terminalWidth: number, isWidget: boolean = true): number {
  // Account for widget padding if displayed as widget
  const padding = isWidget ? 4 : 0;
  const effectiveWidth = terminalWidth - padding;

  if (effectiveWidth >= 100) return 10;
  if (effectiveWidth >= 60) return 6;
  return 4;
}

// ============================================================================
// Context Bar Rendering
// ============================================================================

/**
 * Get color for context percentage based on thresholds.
 */
function getContextColor(
  percentage: number,
  thresholds: HudConfig['thresholds'],
  colors: HudConfig['colors']
): string {
  if (percentage >= thresholds.contextCritical) {
    return colors.contextCritical;
  } else if (percentage >= thresholds.contextWarning) {
    return colors.contextWarning;
  }
  return colors.contextGood;
}

/**
 * Format context display based on mode.
 */
function formatContextValue(
  context: ContextUsage,
  displayMode: string
): string {
  switch (displayMode) {
    case 'tokens':
      return `${formatTokens(context.inputTokens)}/${formatTokens(context.contextWindowSize)}`;

    case 'remaining': {
      const remaining = Math.max(0, 100 - context.usedPercentage);
      return `${remaining.toFixed(0)}% remaining`;
    }

    case 'both':
      return `${context.usedPercentage.toFixed(0)}% (${formatTokens(context.inputTokens)}/${formatTokens(context.contextWindowSize)})`;

    case 'percent':
    default:
      return `${context.usedPercentage.toFixed(0)}%`;
  }
}

/**
 * Render the context bar with percentage.
 * Matches claude-hud's format with token breakdown at >=85%.
 */
export function renderContextBar(
  context: ContextUsage | null,
  config: HudConfig,
  width: number,
  themeColorFn: (color: string, text: string) => string
): string {
  if (!context || !config.elements.context.enabled) {
    return '';
  }

  const displayMode = config.elements.context.displayMode;
  const showBar = config.elements.context.showBar;
  const percent = context.usedPercentage;

  // Calculate bar width using adaptive sizing
  const barWidth = showBar ? getAdaptiveBarWidth(width) : 0;

  // Format main value
  const valueStr = formatContextValue(context, displayMode);

  // Build result
  let result = '';

  // Render bar if enabled
  if (showBar && barWidth >= 4) {
    const color = getContextColor(percent, config.thresholds, config.colors);
    const bar = renderBar(percent, barWidth);
    result += themeColorFn(color, bar) + ' ';
  }

  // Render value with color
  const color = getContextColor(percent, config.thresholds, config.colors);
  result += themeColorFn(color, valueStr);

  // Add token breakdown at high context (>=85%), matching claude-hud
  if (percent >= 85 && config.elements.context.displayMode !== 'tokens') {
    const input = formatTokens(context.inputTokens);
    const cache = formatTokens(context.cacheReadTokens + context.cacheWriteTokens);
    const breakdown = themeColorFn('dim', ` (in: ${input}, cache: ${cache})`);
    result += breakdown;
  }

  return result;
}

/**
 * Render context bar in compact mode (single line).
 */
export function renderContextCompact(
  context: ContextUsage | null,
  config: HudConfig,
  width: number,
  themeColorFn: (color: string, text: string) => string
): string {
  if (!context || !config.elements.context.enabled) {
    return '';
  }

  const result = renderContextBar(context, config, width, themeColorFn);
  return truncateToWidth(result, width);
}

/**
 * Render context bar in expanded mode (with more details).
 */
export function renderContextExpanded(
  context: ContextUsage | null,
  config: HudConfig,
  width: number,
  themeColorFn: (color: string, text: string) => string
): string[] {
  if (!context || !config.elements.context.enabled) {
    return [];
  }

  const lines: string[] = [];
  const displayMode = config.elements.context.displayMode;

  // Main context line
  const mainLine = renderContextBar(context, config, width, themeColorFn);
  lines.push(`Context: ${mainLine}`);

  // Additional details in expanded mode
  if (displayMode === 'both' || displayMode === 'tokens') {
    const details = [
      `Input: ${formatTokens(context.inputTokens)}`,
      `Output: ${formatTokens(context.outputTokens)}`,
    ];

    if (context.cacheReadTokens > 0) {
      details.push(`Cache read: ${formatTokens(context.cacheReadTokens)}`);
    }
    if (context.cacheWriteTokens > 0) {
      details.push(`Cache write: ${formatTokens(context.cacheWriteTokens)}`);
    }

    const detailLine = details.join(` ${SYMBOLS.separator} `);
    lines.push('  ' + truncateToWidth(detailLine, width - 2));
  }

  return lines;
}

/**
 * Usage/Rate Limit Line Renderer
 *
 * Renders API rate limit usage with visual progress bars.
 * Shows 5-hour and 7-day usage windows with color-coded warnings.
 */

import type { UsageData, HudConfig, UsageWindow } from '../types.js';
import { SYMBOLS, visualWidth } from './utils.js';

// ============================================================================
// Usage Formatting Helpers
// ============================================================================

/**
 * Format a reset time timestamp to a human-readable string.
 * Returns empty string if reset time has passed.
 */
function formatResetTime(resetTime: number | undefined): string {
  if (!resetTime) return '';

  const now = Date.now();
  const diffMs = resetTime - now;
  if (diffMs <= 0) return '';

  const diffMins = Math.ceil(diffMs / 60000);
  if (diffMins < 60) return `${diffMins}m`;

  const hours = Math.floor(diffMins / 60);
  const mins = diffMins % 60;

  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    if (remHours > 0) return `${days}d ${remHours}h`;
    return `${days}d`;
  }

  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

/**
 * Get color for a usage percentage.
 */
function getUsageColor(percent: number, themeColorFn: (color: string, text: string) => string): string {
  if (percent >= 100) return 'error';
  if (percent >= 85) return 'error';
  if (percent >= 70) return 'warning';
  return 'success';
}

/**
 * Render a usage bar using block characters.
 */
function renderUsageBar(percent: number, width: number): string {
  const clampedPercent = Math.max(0, Math.min(100, percent));
  const filled = Math.round((clampedPercent / 100) * width);
  const empty = width - filled;

  return '█'.repeat(filled) + '░'.repeat(empty);
}

/**
 * Format a single usage window for display.
 */
function formatUsageWindow(
  label: string,
  window: UsageWindow | undefined,
  config: HudConfig,
  themeColorFn: (color: string, text: string) => string,
  barWidth: number
): string | null {
  if (!window) return null;

  const percent = window.usedPercentage;
  const color = getUsageColor(percent, themeColorFn);

  const parts: string[] = [];

  // Add bar if enabled
  if (config.elements.usage.showBars) {
    const bar = renderUsageBar(percent, barWidth);
    parts.push(themeColorFn(color, bar));
  }

  // Add percentage
  parts.push(themeColorFn(color, `${percent}%`));

  // Add label
  parts.push(themeColorFn('dim', label));

  // Add reset time if enabled and available
  if (config.elements.usage.showResetTime && window.resetTime) {
    const resetText = formatResetTime(window.resetTime);
    if (resetText) {
      parts.push(themeColorFn('dim', `resets ${resetText}`));
    }
  }

  return parts.join(' ');
}

// ============================================================================
// Usage Line Rendering
// ============================================================================

/**
 * Check if any usage limit is reached (100%).
 */
export function isLimitReached(usage: UsageData): boolean {
  return (
    usage.fiveHour?.usedPercentage === 100 ||
    usage.sevenDay?.usedPercentage === 100
  );
}

/**
 * Render the usage line with rate limit information.
 * Returns null if usage display is disabled or no data to show.
 */
export function renderUsageLine(
  usage: UsageData | null,
  config: HudConfig,
  width: number,
  themeColorFn: (color: string, text: string) => string
): string | null {
  // Check if usage display is enabled
  if (!config.elements.usage.enabled) {
    return null;
  }

  // Check if we have any usage data
  if (!usage || (!usage.fiveHour && !usage.sevenDay)) {
    return null;
  }

  const threshold = config.elements.usage.threshold ?? 0;

  // Check if limit is reached
  if (isLimitReached(usage)) {
    const fiveHourReset = usage.fiveHour?.usedPercentage === 100
      ? formatResetTime(usage.fiveHour?.resetTime)
      : '';
    const sevenDayReset = usage.sevenDay?.usedPercentage === 100
      ? formatResetTime(usage.sevenDay?.resetTime)
      : '';
    const resetTime = fiveHourReset || sevenDayReset;

    const warning = resetTime
      ? `⚠ Limit reached (resets ${resetTime})`
      : '⚠ Limit reached';

    return themeColorFn('error', warning);
  }

  // Check threshold - don't show if below
  const fiveHourPercent = usage.fiveHour?.usedPercentage ?? 0;
  const sevenDayPercent = usage.sevenDay?.usedPercentage ?? 0;
  const maxPercent = Math.max(fiveHourPercent, sevenDayPercent);

  if (maxPercent < threshold) {
    return null;
  }

  // Calculate bar width (adaptive based on available width)
  const barWidth = Math.min(10, Math.max(5, Math.floor(width / 20)));

  const parts: string[] = [];

  // Label
  parts.push(themeColorFn('dim', 'Usage'));

  // Five hour window
  const fiveHourPart = formatUsageWindow('5h', usage.fiveHour, config, themeColorFn, barWidth);
  if (fiveHourPart) {
    parts.push(fiveHourPart);
  }

  // Seven day window (only if above threshold or five hour is showing)
  const sevenDayThreshold = 80; // Always show 7d if >= 80%
  if (
    usage.sevenDay &&
    (sevenDayPercent >= sevenDayThreshold || fiveHourPart)
  ) {
    const sevenDayPart = formatUsageWindow('7d', usage.sevenDay, config, themeColorFn, barWidth);
    if (sevenDayPart) {
      parts.push(sevenDayPart);
    }
  }

  if (parts.length <= 1) {
    return null;
  }

  return parts.join(` ${SYMBOLS.bullet} `);
}

/**
 * Render a compact usage display (single line, minimal info).
 */
export function renderUsageCompact(
  usage: UsageData | null,
  config: HudConfig,
  width: number,
  themeColorFn: (color: string, text: string) => string
): string | null {
  if (!config.elements.usage.enabled || !usage) {
    return null;
  }

  const threshold = config.elements.usage.threshold ?? 0;
  const fiveHourPercent = usage.fiveHour?.usedPercentage ?? 0;
  const sevenDayPercent = usage.sevenDay?.usedPercentage ?? 0;
  const maxPercent = Math.max(fiveHourPercent, sevenDayPercent);

  if (maxPercent < threshold) {
    return null;
  }

  // If limit reached, show warning
  if (isLimitReached(usage)) {
    return themeColorFn('error', '⚠ Limit');
  }

  // Compact format: "Usage: 65%"
  const color = getUsageColor(maxPercent, themeColorFn);
  return themeColorFn(color, `Usage: ${maxPercent}%`);
}

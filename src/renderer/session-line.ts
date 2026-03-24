/**
 * Session Line Renderer
 *
 * Renders session information (duration, model, tokens, etc.).
 */

import type { SessionInfo, HudConfig } from '../types.js';
import { SYMBOLS, truncateToWidth, formatDuration, formatTokens, visualWidth } from './utils.js';
import { formatSpeed } from '../speed-tracker.js';

// ============================================================================
// Session Formatting
// ============================================================================

/**
 * Format session duration.
 */
function formatSessionDuration(durationMs: number): string {
  return formatDuration(durationMs);
}

/**
 * Format model name for display.
 */
function formatModelName(model?: string, provider?: string): string {
  if (!model) return '';

  // Shorten common model names
  const shortNames: Record<string, string> = {
    'claude-sonnet-4-6': 'Sonnet 4.6',
    'claude-opus-4-6': 'Opus 4.6',
    'claude-haiku-4-5': 'Haiku',
    'gpt-4': 'GPT-4',
    'gpt-4o': 'GPT-4o',
    'gpt-4-turbo': 'GPT-4 Turbo',
  };

  let name = shortNames[model] || model;

  // Add provider prefix if different from default
  if (provider && provider !== 'anthropic') {
    const providerPrefix = provider.charAt(0).toUpperCase();
    name = `${providerPrefix}:${name}`;
  }

  return name;
}

// ============================================================================
// Session Line Rendering
// ============================================================================

/**
 * Render session info in compact mode.
 */
export function renderSessionCompact(
  session: SessionInfo | null,
  config: HudConfig,
  width: number,
  themeColorFn: (color: string, text: string) => string
): string {
  if (!session || !config.elements.session.enabled) {
    return '';
  }

  const parts: string[] = [];

  // Model name
  if (session.model) {
    const modelName = formatModelName(session.model, session.provider);
    parts.push(themeColorFn('accent', modelName));
  }

  // Duration
  if (config.elements.session.showDuration) {
    const duration = formatSessionDuration(session.duration);
    parts.push(themeColorFn('dim', duration));
  }

  // Output speed
  if (config.elements.session.showSpeed && session.outputSpeed !== null && session.outputSpeed !== undefined) {
    const speedText = formatSpeed(session.outputSpeed);
    parts.push(themeColorFn('dim', speedText));
  }

  // Session name (if custom)
  if (session.name) {
    parts.push(themeColorFn('text', truncateToWidth(session.name, 20)));
  }

  return parts.join(` ${SYMBOLS.bullet} `);
}

/**
 * Render session info in expanded mode.
 */
export function renderSessionExpanded(
  session: SessionInfo | null,
  config: HudConfig,
  width: number,
  themeColorFn: (color: string, text: string) => string
): string[] {
  if (!session || !config.elements.session.enabled) {
    return [];
  }

  const lines: string[] = [];

  // Session name and duration
  const nameParts: string[] = [];

  if (session.name) {
    nameParts.push(`Session: ${session.name}`);
  } else {
    nameParts.push('Session');
  }

  if (config.elements.session.showDuration) {
    const duration = formatSessionDuration(session.duration);
    nameParts.push(duration);
  }

  lines.push(nameParts.join(` ${SYMBOLS.bullet} `));

  // Model info
  if (session.model) {
    const modelName = formatModelName(session.model, session.provider);
    let modelLine = `  Model: ${themeColorFn('accent', modelName)}`;

    if (session.thinkingLevel) {
      modelLine += ` ${themeColorFn('dim', `(${session.thinkingLevel})`)}`;
    }

    lines.push(modelLine);
  }

  // Output speed
  if (config.elements.session.showSpeed && session.outputSpeed !== null && session.outputSpeed !== undefined) {
    const speedText = formatSpeed(session.outputSpeed);
    lines.push(`  Speed: ${themeColorFn('text', speedText)}`);
  }

  return lines;
}

/**
 * Get a quick session summary.
 */
export function getSessionSummary(session: SessionInfo | null): string {
  if (!session) {
    return '';
  }

  const duration = formatSessionDuration(session.duration);
  const model = session.model ? formatModelName(session.model, session.provider) : '';

  if (model) {
    return `${model} ${SYMBOLS.bullet} ${duration}`;
  }

  return duration;
}

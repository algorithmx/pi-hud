/**
 * Main HUD Renderer
 *
 * Coordinates all HUD element renderers to produce the final HUD output.
 */

import type { HudState, HudConfig, ContextUsage, ToolEntry, AgentEntry, TodoItem, GitStatus, SessionInfo } from '../types.js';
import { SYMBOLS, visualWidth, truncateToWidth } from './utils.js';
import { renderContextCompact, renderContextExpanded } from './context-bar.js';
import { renderToolsCompact, renderToolsExpanded } from './tools-line.js';
import { renderGitCompact, renderGitExpanded } from './git-status.js';
import { renderAgentsCompact, renderAgentsExpanded } from './agents-line.js';
import { renderTodosCompact, renderTodosExpanded } from './todos-line.js';
import { renderSessionCompact, renderSessionExpanded } from './session-line.js';
import { renderUsageLine, renderUsageCompact } from './usage-line.js';

// ============================================================================
// Renderer Type
// ============================================================================

export interface ThemeColorFn {
  (color: string, text: string): string;
}

export interface RenderOptions {
  width: number;
  layout?: HudConfig['layout'];
  themeColorFn: ThemeColorFn;
}

// ============================================================================
// Compact Mode Rendering
// ============================================================================

/**
 * Render HUD in compact (single-line) mode.
 */
function renderCompactLine(
  state: HudState,
  options: RenderOptions
): string {
  const { width, themeColorFn } = options;
  const { config } = state;

  const parts: string[] = [];

  // Session/model info
  if (config.elements.session.enabled && state.session) {
    const sessionStr = renderSessionCompact(state.session, config, width, themeColorFn);
    if (sessionStr) parts.push(sessionStr);
  }

  // Context bar
  if (config.elements.context.enabled && state.context) {
    const contextStr = renderContextCompact(state.context, config, width, themeColorFn);
    if (contextStr) parts.push(contextStr);
  }

  // Git status
  if (config.elements.git.enabled && state.git) {
    const gitStr = renderGitCompact(state.git, config, width, themeColorFn);
    if (gitStr) parts.push(gitStr);
  }

  // Tools
  if (config.elements.tools.enabled && state.tools.length > 0) {
    const toolsStr = renderToolsCompact(state.tools, config, width, themeColorFn);
    if (toolsStr) parts.push(toolsStr);
  }

  // Agents
  if (config.elements.agents.enabled && state.agents.length > 0) {
    const agentsStr = renderAgentsCompact(state.agents, config, width, themeColorFn);
    if (agentsStr) parts.push(agentsStr);
  }

  // Todos
  if (config.elements.todos.enabled && state.todos.length > 0) {
    const todosStr = renderTodosCompact(state.todos, config, width, themeColorFn);
    if (todosStr) parts.push(todosStr);
  }

  // Usage/Rate limits
  if (config.elements.usage.enabled && state.usage) {
    const usageStr = renderUsageCompact(state.usage, config, width, themeColorFn);
    if (usageStr) parts.push(usageStr);
  }

  // Join with separators
  const separator = ` ${SYMBOLS.separator} `;
  let result = parts.join(separator);

  // Truncate to width
  if (visualWidth(result) > width) {
    result = truncateToWidth(result, width);
  }

  return result;
}

// ============================================================================
// Expanded Mode Rendering
// ============================================================================

/**
 * Render HUD in expanded (multi-line) mode.
 */
function renderExpandedLines(
  state: HudState,
  options: RenderOptions
): string[] {
  const { width, themeColorFn } = options;
  const { config } = state;

  const allLines: string[] = [];

  // Session info
  if (config.elements.session.enabled && state.session) {
    allLines.push(...renderSessionExpanded(state.session, config, width, themeColorFn));
  }

  // Context
  if (config.elements.context.enabled && state.context) {
    allLines.push(...renderContextExpanded(state.context, config, width, themeColorFn));
  }

  // Git status
  if (config.elements.git.enabled && state.git) {
    allLines.push(...renderGitExpanded(state.git, config, width, themeColorFn));
  }

  // Tools
  if (config.elements.tools.enabled && state.tools.length > 0) {
    allLines.push(...renderToolsExpanded(state.tools, config, width, themeColorFn));
  }

  // Agents
  if (config.elements.agents.enabled && state.agents.length > 0) {
    allLines.push(...renderAgentsExpanded(state.agents, config, width, themeColorFn));
  }

  // Todos
  if (config.elements.todos.enabled && state.todos.length > 0) {
    allLines.push(...renderTodosExpanded(state.todos, config, width, themeColorFn));
  }

  // Usage/Rate limits
  if (config.elements.usage.enabled && state.usage) {
    const usageStr = renderUsageLine(state.usage, config, width, themeColorFn);
    if (usageStr) allLines.push(usageStr);
  }

  return allLines;
}

// ============================================================================
// Main Render Function
// ============================================================================

/**
 * Render the HUD based on the current state and configuration.
 */
export function renderHud(
  state: HudState,
  options: RenderOptions
): string[] {
  if (!state.config.enabled) {
    return [];
  }

  const layout = options.layout ?? state.config.layout;

  if (layout === 'compact') {
    const line = renderCompactLine(state, options);
    return line ? [line] : [];
  }

  return renderExpandedLines(state, options);
}

/**
 * Render HUD as a widget (simplified for above/below editor placement).
 */
export function renderHudWidget(
  state: HudState,
  width: number,
  themeColorFn: ThemeColorFn
): string[] {
  if (!state.config.enabled) {
    return [];
  }

  return renderHud(state, { width, themeColorFn });
}

// ============================================================================
// Re-exports for convenience
// ============================================================================

export * from './utils.js';
export * from './context-bar.js';
export * from './tools-line.js';
export * from './git-status.js';
export * from './agents-line.js';
export * from './todos-line.js';
export * from './session-line.js';
export * from './usage-line.js';

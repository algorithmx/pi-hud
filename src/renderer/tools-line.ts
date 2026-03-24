/**
 * Tools Line Renderer
 *
 * Renders the active and recent tools display.
 * Matches claude-hud's format with tool count aggregation.
 */

import type { ToolEntry, HudConfig } from '../types.js';
import { SYMBOLS, truncateToWidth, visualWidth, formatElapsed } from './utils.js';

// ============================================================================
// Tool Formatting
// ============================================================================

const TOOL_DISPLAY_NAMES: Record<string, string> = {
  // File operations
  Read: 'Read',
  Edit: 'Edit',
  Write: 'Write',
  Glob: 'Glob',
  Grep: 'Grep',
  ls: 'Ls',
  find: 'Find',
  cat: 'Cat',
  head: 'Head',
  tail: 'Tail',

  // Shell/Bash operations
  Bash: 'Bash',
  Shell: 'Shell',

  // Agent/Task operations
  Task: 'Task',
  agent: 'Agent',

  // Todo management
  TodoWrite: 'Todo',
  TodoRead: 'TodoRd',

  // Web operations
  WebFetch: 'Fetch',
  WebSearch: 'Search',

  // MCP tools
  mcp__web_search_prime__web_search_prime: 'WebSearch',
  mcp__web_reader__webReader: 'WebRead',
  mcp__context7__resolve_library_id: 'LibID',
  mcp__context7__query_docs: 'Docs',
  mcp__deepwiki__read_wiki_structure: 'Wiki',
  mcp__deepwiki__read_wiki_contents: 'Wiki',
  mcp__deepwiki__ask_question: 'AskWiki',
  mcp__exa__web_search_exa: 'Exa',
  mcp__exa__get_code_context_exa: 'ExaCode',
  mcp__chrome_devtools__navigate_page: 'Chrome',
  mcp__chrome_devtools__take_screenshot: 'Screenshot',
  mcp__chrome_devtools__click: 'Click',

  // Claude Code tools
  Skill: 'Skill',
  EnterPlanMode: 'Plan',
  ExitPlanMode: 'Plan',
  EnterWorktree: 'Worktree',
  TaskOutput: 'TaskOut',
  TaskStop: 'Stop',
  NoteRead: 'NoteRd',
  NoteEdit: 'NoteEd',
  NotebookRead: 'NbRead',
  NotebookEdit: 'NbEdit',
};

/**
 * Get display name for a tool.
 */
function getToolDisplayName(name: string): string {
  return TOOL_DISPLAY_NAMES[name] || name;
}

/**
 * Get status symbol for a tool (matching claude-hud).
 */
function getToolSymbol(status: ToolEntry['status']): string {
  switch (status) {
    case 'running':
      return '◐';  // claude-hud uses ◐ for running
    case 'completed':
      return '✓';  // claude-hud uses ✓ for completed
    case 'error':
      return '✗';  // claude-hud uses ✗ for error
    default:
      return '○';
  }
}

/**
 * Format a single running tool entry with target.
 */
function formatRunningTool(
  tool: ToolEntry,
  showTarget: boolean,
  maxTargetLength: number = 20  // Match claude-hud's 20 character limit
): string {
  const symbol = getToolSymbol(tool.status);
  const name = getToolDisplayName(tool.name);

  let target = '';
  if (showTarget && tool.target) {
    target = truncateToWidth(tool.target, maxTargetLength);
  }

  return target ? `${symbol} ${name}: ${target}` : `${symbol} ${name}`;
}

/**
 * Format completed tool with count (matching claude-hud).
 * Format: `✓ Read ×5` instead of individual entries.
 */
function formatCompletedTool(name: string, count: number): string {
  const displayName = getToolDisplayName(name);
  return `✓ ${displayName} ×${count}`;
}

/**
 * Format a tool entry (running or completed) for display.
 * Dispatches to formatRunningTool or formatCompletedTool based on status.
 */
function formatTool(tool: ToolEntry, showTarget: boolean, maxTargetLength: number = 30): string {
  if (tool.status === 'running') {
    return formatRunningTool(tool, showTarget, maxTargetLength);
  }
  return formatCompletedTool(tool.name, 1);
}

// ============================================================================
// Tools Line Rendering
// ============================================================================

/**
 * Render tools in compact mode (single line, truncated).
 * Matches claude-hud format:
 * - Running tools: `◐ Read: src/file.ts | ◐ Bash`
 * - Completed tools aggregated: `✓ Read ×5 | ✓ Grep ×3`
 */
export function renderToolsCompact(
  tools: ToolEntry[],
  config: HudConfig,
  width: number,
  themeColorFn: (color: string, text: string) => string
): string {
  if (!config.elements.tools.enabled || tools.length === 0) {
    return '';
  }

  const showTargets = config.elements.tools.showTargets;
  const separator = ` ${SYMBOLS.separator} `;
  const separatorWidth = visualWidth(separator);

  const parts: string[] = [];
  let currentWidth = 0;

  // Running tools (max 2, show with targets)
  const runningTools = tools.filter(t => t.status === 'running').slice(-2);
  for (const tool of runningTools) {
    const formatted = formatRunningTool(tool, showTargets, 25);
    const toolWidth = visualWidth(formatted);
    const color = tool.status === 'error' ? 'error' : 'warning';  // Yellow for running
    parts.push(themeColorFn(color, formatted));
    currentWidth += (parts.length > 1 ? separatorWidth : 0) + toolWidth;
  }

  // Completed/error tools aggregated by type (max 4 types)
  const completedTools = tools.filter(t => t.status === 'completed' || t.status === 'error');
  const toolCounts = new Map<string, { count: number; hasError: boolean }>();

  for (const tool of completedTools) {
    const entry = toolCounts.get(tool.name) ?? { count: 0, hasError: false };
    entry.count++;
    if (tool.status === 'error') entry.hasError = true;
    toolCounts.set(tool.name, entry);
  }

  // Sort by count, take top 4
  const sortedTools = Array.from(toolCounts.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 4);

  for (const [name, { count, hasError }] of sortedTools) {
    const formatted = formatCompletedTool(name, count);
    const toolWidth = visualWidth(formatted);
    const additionalWidth = (parts.length > 0 ? separatorWidth : 0) + toolWidth;

    if (currentWidth + additionalWidth > width * 0.8) {
      break;  // Don't overflow
    }

    const color = hasError ? 'error' : 'success';  // Green for completed
    parts.push(themeColorFn(color, formatted));
    currentWidth += additionalWidth;
  }

  return parts.join(separator);
}

/**
 * Render tools in expanded mode (multiple lines with more detail).
 */
export function renderToolsExpanded(
  tools: ToolEntry[],
  config: HudConfig,
  width: number,
  themeColorFn: (color: string, text: string) => string
): string[] {
  if (!config.elements.tools.enabled || tools.length === 0) {
    return [];
  }

  const lines: string[] = [];
  const showTargets = config.elements.tools.showTargets;
  const maxDisplay = config.elements.tools.maxDisplay;

  // Count by status
  const running = tools.filter(t => t.status === 'running').length;
  const completed = tools.filter(t => t.status === 'completed').length;
  const errors = tools.filter(t => t.status === 'error').length;

  // Summary line
  const summaryParts: string[] = [`Tools: ${tools.length}`];
  if (running > 0) summaryParts.push(`${SYMBOLS.running} ${running} running`);
  if (completed > 0) summaryParts.push(`${SYMBOLS.completed} ${completed} done`);
  if (errors > 0) summaryParts.push(`${SYMBOLS.error} ${errors} errors`);

  lines.push(summaryParts.join(` ${SYMBOLS.bullet} `));

  // Recent tools
  const displayTools = tools.slice(0, maxDisplay);
  for (const tool of displayTools) {
    const formatted = formatTool(tool, showTargets, 30);
    const color = tool.status === 'error' ? 'error' : 'tools';
    const duration = tool.duration ? ` (${(tool.duration / 1000).toFixed(1)}s)` : '';
    lines.push('  ' + themeColorFn(config.colors[color], formatted) +
               themeColorFn('dim', duration));
  }

  return lines;
}

/**
 * Get a quick summary of current tool activity.
 */
export function getToolSummary(tools: ToolEntry[]): string {
  const running = tools.filter(t => t.status === 'running');
  if (running.length === 0) {
    return '';
  }
  const names = running.map(t => getToolDisplayName(t.name));
  return `${SYMBOLS.running} ${names.join(', ')}`;
}

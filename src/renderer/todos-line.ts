/**
 * Todos Line Renderer
 *
 * Renders the todo progress and current task information.
 * Matches claude-hud's format:
 * - In progress: `▸ Implement authentication (2/5)`
 * - All complete: `✓ All todos complete (5/5)`
 */

import type { TodoItem, HudConfig } from '../types.js';
import { SYMBOLS, truncateToWidth, visualWidth } from './utils.js';

// ============================================================================
// Todo Formatting
// ============================================================================

/**
 * Get status symbol for a todo (matching claude-hud).
 */
function getTodoSymbol(status: TodoItem['status']): string {
  switch (status) {
    case 'completed':
      return '✓';  // Checkmark for completed (claude-hud style)
    case 'in_progress':
      return '▸';  // Arrow for in progress (claude-hud style)
    case 'pending':
    default:
      return '○';  // Empty circle for pending
  }
}

/**
 * Format a single todo item.
 */
function formatTodo(todo: TodoItem, maxWidth: number = 40): string {
  const symbol = getTodoSymbol(todo.status);
  const content = truncateToWidth(todo.content, maxWidth);
  return `${symbol} ${content}`;
}

/**
 * Format todo progress (e.g., "3/5").
 */
function formatProgress(completed: number, total: number): string {
  return `${completed}/${total}`;
}

/**
 * Truncate content for display.
 */
function truncateContent(content: string, maxLength: number = 40): string {
  return truncateToWidth(content, maxLength);
}

// ============================================================================
// Todos Line Rendering
// ============================================================================

/**
 * Render todos in compact mode.
 * Matches claude-hud format:
 * - In progress: `▸ Task content (2/5)`
 * - All complete: `✓ All todos complete (5/5)`
 */
export function renderTodosCompact(
  todos: TodoItem[],
  config: HudConfig,
  width: number,
  themeColorFn: (color: string, text: string) => string
): string {
  if (!config.elements.todos.enabled || todos.length === 0) {
    return '';
  }

  const completed = todos.filter(t => t.status === 'completed').length;
  const total = todos.length;
  const inProgress = todos.find(t => t.status === 'in_progress');
  const progress = formatProgress(completed, total);

  // All complete case (matching claude-hud)
  if (!inProgress && completed === total && total > 0) {
    return themeColorFn('success', `✓ All todos complete (${progress})`);
  }

  // Show in-progress task (matching claude-hud)
  if (inProgress) {
    const content = truncateContent(inProgress.content, 35);
    return `▸ ${themeColorFn(config.colors.todos, content)} ${themeColorFn('dim', `(${progress})`)}`;
  }

  // Just show progress if no in-progress
  if (config.elements.todos.showProgress) {
    return themeColorFn('dim', `Tasks ${progress}`);
  }

  return '';
}

/**
 * Render todos in expanded mode (multi-line display).
 */
export function renderTodosExpanded(
  todos: TodoItem[],
  config: HudConfig,
  width: number,
  themeColorFn: (color: string, text: string) => string
): string[] {
  if (!config.elements.todos.enabled || todos.length === 0) {
    return [];
  }

  const lines: string[] = [];
  const completed = todos.filter(t => t.status === 'completed').length;
  const inProgress = todos.filter(t => t.status === 'in_progress').length;
  const pending = todos.filter(t => t.status === 'pending').length;
  const total = todos.length;

  // Check for all complete
  if (completed === total && total > 0) {
    lines.push(themeColorFn('success', `✓ All todos complete (${completed}/${total})`));
    return lines;
  }

  // Summary line (matching claude-hud)
  const summaryParts: string[] = [];
  if (inProgress > 0) {
    const current = todos.find(t => t.status === 'in_progress');
    if (current) {
      const content = truncateToWidth(current.content, 40);
      summaryParts.push(`▸ ${themeColorFn(config.colors.todos, content)}`);
    }
  }
  summaryParts.push(themeColorFn('dim', `(${completed}/${total})`));
  lines.push(summaryParts.join(' '));

  // Show all todos (up to 10) with status icons
  const displayTodos = todos.slice(0, 10);
  for (const todo of displayTodos) {
    const symbol = getTodoSymbol(todo.status);
    const content = truncateToWidth(todo.content, width - 6);

    let color = 'dim';
    if (todo.status === 'completed') color = 'success';
    else if (todo.status === 'in_progress') color = config.colors.todos;

    lines.push('  ' + themeColorFn(color, `${symbol} ${content}`));
  }

  if (todos.length > 10) {
    lines.push(themeColorFn('dim', `  ... and ${todos.length - 10} more`));
  }

  return lines;
}

/**
 * Get a quick summary of todo progress.
 */
export function getTodoSummary(todos: TodoItem[]): string {
  if (todos.length === 0) {
    return '';
  }

  const completed = todos.filter(t => t.status === 'completed').length;
  const total = todos.length;
  const inProgress = todos.find(t => t.status === 'in_progress');

  if (completed === total && total > 0) {
    return `✓ All complete (${completed}/${total})`;
  }

  if (inProgress) {
    return `▸ ${formatProgress(completed, total)}`;
  }

  return formatProgress(completed, total);
}

/**
 * Calculate completion percentage.
 */
export function getCompletionPercentage(todos: TodoItem[]): number {
  if (todos.length === 0) return 0;
  const completed = todos.filter(t => t.status === 'completed').length;
  return Math.round((completed / todos.length) * 100);
}

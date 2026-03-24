/**
 * Git Status Renderer
 *
 * Renders the git branch and status information.
 */

import type { GitStatus, HudConfig } from '../types.js';
import { SYMBOLS, truncateToWidth, visualWidth } from './utils.js';

// ============================================================================
// Git Status Formatting
// ============================================================================

/**
 * Format branch name with optional dirty indicator.
 */
function formatBranch(git: GitStatus, showDirty: boolean): string {
  if (!git.branch) {
    return 'no git';
  }

  let branch = git.branch;
  if (showDirty && git.isDirty) {
    branch += SYMBOLS.dirty;
  }

  return branch;
}

/**
 * Format ahead/behind indicators.
 */
function formatAheadBehind(git: GitStatus): string {
  const parts: string[] = [];

  if (git.ahead > 0) {
    parts.push(`${SYMBOLS.ahead}${git.ahead}`);
  }
  if (git.behind > 0) {
    parts.push(`${SYMBOLS.behind}${git.behind}`);
  }

  return parts.join(' ');
}

/**
 * Format file change statistics.
 */
function formatFileStats(git: GitStatus): string {
  const parts: string[] = [];

  if (git.modified > 0) {
    parts.push(`~${git.modified}`);
  }
  if (git.added > 0) {
    parts.push(`+${git.added}`);
  }
  if (git.deleted > 0) {
    parts.push(`-${git.deleted}`);
  }
  if (git.untracked > 0) {
    parts.push(`?${git.untracked}`);
  }

  return parts.join(' ');
}

// ============================================================================
// Git Status Rendering
// ============================================================================

/**
 * Render git status in compact mode.
 */
export function renderGitCompact(
  git: GitStatus | null,
  config: HudConfig,
  width: number,
  themeColorFn: (color: string, text: string) => string
): string {
  if (!git || !config.elements.git.enabled) {
    return '';
  }

  const parts: string[] = [];

  // Branch name
  const branch = formatBranch(git, config.elements.git.showDirty);
  parts.push(themeColorFn(config.colors.git, branch));

  // Ahead/behind
  if (config.elements.git.showAheadBehind) {
    const aheadBehind = formatAheadBehind(git);
    if (aheadBehind) {
      parts.push(themeColorFn('dim', aheadBehind));
    }
  }

  // File stats
  if (config.elements.git.showFileStats && git.isDirty) {
    const stats = formatFileStats(git);
    if (stats) {
      parts.push(themeColorFn('warning', stats));
    }
  }

  const result = parts.join(' ');
  return truncateToWidth(result, width);
}

/**
 * Render git status in expanded mode.
 */
export function renderGitExpanded(
  git: GitStatus | null,
  config: HudConfig,
  width: number,
  themeColorFn: (color: string, text: string) => string
): string[] {
  if (!git || !config.elements.git.enabled) {
    return [];
  }

  const lines: string[] = [];

  // Branch line
  const branch = formatBranch(git, config.elements.git.showDirty);
  let branchLine = `Git: ${themeColorFn(config.colors.git, branch)}`;

  // Add ahead/behind to same line
  if (config.elements.git.showAheadBehind) {
    const aheadBehind = formatAheadBehind(git);
    if (aheadBehind) {
      branchLine += ` ${themeColorFn('dim', aheadBehind)}`;
    }
  }

  lines.push(branchLine);

  // File stats on separate line if enabled
  if (config.elements.git.showFileStats && git.isDirty) {
    const stats = formatFileStats(git);
    if (stats) {
      lines.push('  ' + themeColorFn('warning', stats + ' changes'));
    }
  }

  return lines;
}

/**
 * Get a quick git status string for the status line.
 */
export function getGitQuickStatus(git: GitStatus | null, showDirty: boolean = true): string {
  if (!git || !git.branch) {
    return '';
  }

  let status = git.branch;
  if (showDirty && git.isDirty) {
    status += SYMBOLS.dirty;
  }

  return status;
}

/**
 * Agents Line Renderer
 *
 * Renders the sub-agent status and activity information.
 */

import type { AgentEntry, HudConfig } from '../types.js';
import { SYMBOLS, truncateToWidth, formatDuration } from './utils.js';

// ============================================================================
// Agent Formatting
// ============================================================================

const AGENT_DISPLAY_NAMES: Record<string, string> = {
  'general-purpose': 'Agent',
  'Explore': 'Explorer',
  'Plan': 'Planner',
  'codebase-inspector': 'Inspector',
  'statusline-setup': 'Setup',
};

/**
 * Get display name for an agent type.
 */
function getAgentDisplayName(type: string): string {
  return AGENT_DISPLAY_NAMES[type] || type;
}

/**
 * Get status symbol for an agent.
 */
function getAgentSymbol(status: AgentEntry['status']): string {
  switch (status) {
    case 'running':
      return SYMBOLS.running;
    case 'completed':
      return SYMBOLS.completed;
    case 'error':
      return SYMBOLS.error;
    default:
      return SYMBOLS.pending;
  }
}

/**
 * Format a single agent entry.
 */
function formatAgent(agent: AgentEntry, includeDescription: boolean = true): string {
  const symbol = getAgentSymbol(agent.status);
  const name = getAgentDisplayName(agent.type);

  let desc = '';
  if (includeDescription && agent.description) {
    desc = ': ' + truncateToWidth(agent.description, 30);
  }

  return `${symbol} ${name}${desc}`;
}

// ============================================================================
// Agents Line Rendering
// ============================================================================

/**
 * Render agents in compact mode.
 */
export function renderAgentsCompact(
  agents: AgentEntry[],
  config: HudConfig,
  width: number,
  themeColorFn: (color: string, text: string) => string
): string {
  if (!config.elements.agents.enabled || agents.length === 0) {
    return '';
  }

  // Only show running agents in compact mode
  const runningAgents = agents.filter(a => a.status === 'running');
  if (runningAgents.length === 0) {
    // If no running agents, show the most recent one
    const recent = agents[0];
    if (recent) {
      const formatted = formatAgent(recent, false);
      return themeColorFn(config.colors.agents, truncateToWidth(formatted, width));
    }
    return '';
  }

  const parts: string[] = [];
  let currentWidth = 0;

  for (const agent of runningAgents) {
    const formatted = formatAgent(agent, false);
    const agentWidth = formatted.length;

    if (currentWidth + agentWidth + (parts.length > 0 ? 2 : 0) > width) {
      const remaining = runningAgents.length - parts.length;
      if (remaining > 0) {
        parts.push(`+${remaining}`);
      }
      break;
    }

    parts.push(themeColorFn(config.colors.agents, formatted));
    currentWidth += agentWidth + (parts.length > 1 ? 2 : 0);
  }

  return parts.join(', ');
}

/**
 * Render agents in expanded mode.
 */
export function renderAgentsExpanded(
  agents: AgentEntry[],
  config: HudConfig,
  width: number,
  themeColorFn: (color: string, text: string) => string
): string[] {
  if (!config.elements.agents.enabled || agents.length === 0) {
    return [];
  }

  const lines: string[] = [];

  // Count by status
  const running = agents.filter(a => a.status === 'running').length;
  const completed = agents.filter(a => a.status === 'completed').length;
  const errors = agents.filter(a => a.status === 'error').length;

  // Summary line
  const summaryParts: string[] = [`Agents: ${agents.length}`];
  if (running > 0) summaryParts.push(`${SYMBOLS.running} ${running} running`);
  if (completed > 0) summaryParts.push(`${SYMBOLS.completed} ${completed} done`);
  if (errors > 0) summaryParts.push(`${SYMBOLS.error} ${errors} errors`);

  lines.push(summaryParts.join(` ${SYMBOLS.bullet} `));

  // Recent agents (up to 5)
  const displayAgents = agents.slice(0, 5);
  for (const agent of displayAgents) {
    const formatted = formatAgent(agent, true);
    const duration = agent.endTime
      ? ` (${formatDuration(agent.endTime - agent.startTime)})`
      : agent.status === 'running'
        ? ' (running)'
        : '';

    const color = agent.status === 'error' ? 'error' : 'agents';
    lines.push('  ' + themeColorFn(config.colors[color], formatted) +
               themeColorFn('dim', duration));
  }

  return lines;
}

/**
 * Get a quick summary of current agent activity.
 */
export function getAgentSummary(agents: AgentEntry[]): string {
  const running = agents.filter(a => a.status === 'running');
  if (running.length === 0) {
    return '';
  }

  const types = [...new Set(running.map(a => getAgentDisplayName(a.type)))];
  return `${SYMBOLS.running} ${types.join(', ')}`;
}

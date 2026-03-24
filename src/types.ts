/**
 * pi-hud Type Definitions
 *
 * Types for the HUD extension data structures and configuration.
 */

// ============================================================================
// Tool Tracking Types
// ============================================================================

export type ToolStatus = 'running' | 'completed' | 'error';

export interface ToolEntry {
  id: string;
  name: string;
  target?: string;
  status: ToolStatus;
  startTime: number;
  endTime?: number;
  duration?: number;
}

// ============================================================================
// Agent Tracking Types
// ============================================================================

export type AgentStatus = 'running' | 'completed' | 'error';

export interface AgentEntry {
  id: string;
  type: string;
  model?: string;
  description?: string;
  status: AgentStatus;
  startTime: number;
  endTime?: number;
}

// ============================================================================
// Todo Tracking Types
// ============================================================================

export type TodoStatus = 'pending' | 'in_progress' | 'completed';

export interface TodoItem {
  content: string;
  status: TodoStatus;
}

// ============================================================================
// Context Usage Types
// ============================================================================

export interface ContextUsage {
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  totalTokens: number;
  contextWindowSize: number;
  usedPercentage: number;
}

// ============================================================================
// Git Status Types
// ============================================================================

export interface GitStatus {
  branch: string | null;
  isDirty: boolean;
  ahead: number;
  behind: number;
  modified: number;
  added: number;
  deleted: number;
  untracked: number;
}

// ============================================================================
// Session Info Types
// ============================================================================

export interface SessionInfo {
  name?: string;
  startTime: number;
  duration: number;
  model?: string;
  provider?: string;
  thinkingLevel?: string;
  outputSpeed?: number | null;  // tokens per second
}

// ============================================================================
// Usage/Rate Limit Types
// ============================================================================

export interface UsageWindow {
  usedPercentage: number;
  resetTime?: number;
}

export interface UsageData {
  fiveHour?: UsageWindow;
  sevenDay?: UsageWindow;
}

// ============================================================================
// HUD Configuration Types
// ============================================================================

export type HudLayout = 'compact' | 'expanded';
export type ContextDisplayMode = 'percent' | 'tokens' | 'remaining' | 'both';
export type HudPosition = 'footer' | 'above-editor' | 'below-editor';

export interface ContextConfig {
  enabled: boolean;
  showBar: boolean;
  displayMode: ContextDisplayMode;
}

export interface ToolsConfig {
  enabled: boolean;
  maxDisplay: number;
  showTargets: boolean;
}

export interface GitConfig {
  enabled: boolean;
  showDirty: boolean;
  showAheadBehind: boolean;
  showFileStats: boolean;
}

export interface AgentsConfig {
  enabled: boolean;
}

export interface TodosConfig {
  enabled: boolean;
  showProgress: boolean;
}

export interface SessionConfig {
  enabled: boolean;
  showDuration: boolean;
  showTokens: boolean;
  showCost: boolean;
  showSpeed: boolean;
}

export interface UsageConfig {
  enabled: boolean;
  showBars: boolean;
  threshold?: number;        // Show only if usage > threshold (default 0)
  showResetTime?: boolean;   // Show "resets in X" text
}

export interface ThresholdsConfig {
  contextWarning: number;
  contextCritical: number;
  usageWarning: number;
}

export interface ColorsConfig {
  contextGood: string;
  contextWarning: string;
  contextCritical: string;
  tools: string;
  git: string;
  agents: string;
  todos: string;
  error: string;
}

export interface HudElementsConfig {
  context: ContextConfig;
  tools: ToolsConfig;
  git: GitConfig;
  agents: AgentsConfig;
  todos: TodosConfig;
  session: SessionConfig;
  usage: UsageConfig;
}

export interface HudConfig {
  enabled: boolean;
  position: HudPosition;
  layout: HudLayout;
  elements: HudElementsConfig;
  thresholds: ThresholdsConfig;
  colors: ColorsConfig;
}

// ============================================================================
// Aggregated HUD State
// ============================================================================

export interface HudState {
  context: ContextUsage | null;
  tools: ToolEntry[];
  agents: AgentEntry[];
  todos: TodoItem[];
  git: GitStatus | null;
  session: SessionInfo | null;
  usage: UsageData | null;
  config: HudConfig;
}

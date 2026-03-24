/**
 * pi-hud Extension Entry Point
 *
 * This is the main entry point for the pi-hud extension.
 * It registers event handlers and commands with the pi-coding-agent.
 */

import type {
  ExtensionAPI,
  ExtensionContext,
  ExtensionCommandContext,
  TurnEndEvent,
  ToolCallEvent,
  ToolResultEvent,
} from '@mariozechner/pi-coding-agent';
import type { Theme, ReadonlyFooterDataProvider } from '@mariozechner/pi-coding-agent';
import type { TUI } from '@mariozechner/pi-tui';
import { getHudDataProvider, resetHudDataProvider, type HudDataProvider } from './hud-data-provider.js';
import { createHudWidget, type HudWidget } from './hud-component.js';
import { handleHudCommand } from './commands/hud-config.js';
import { type HudConfig, type GitStatus, type TodoItem, type TodoStatus, type AgentEntry } from './types.js';
import { DEFAULT_CONFIG, loadConfigWithPersistence } from './config.js';
import { spawn } from 'child_process';

// ============================================================================
// Local Type Definitions (for API compatibility)
// ============================================================================

/**
 * Assistant message usage data (from pi-ai, not exported by pi-coding-agent).
 */
interface AssistantMessage {
  usage?: {
    input?: number;
    output?: number;
    cacheRead?: number;
    cacheWrite?: number;
  };
}

/**
 * Tool execution start event (not exported by pi-coding-agent).
 */
interface ToolExecutionStartEvent {
  toolCallId: string;
  toolName: string;
  args?: Record<string, unknown>;
}

/**
 * Tool execution end event (not exported by pi-coding-agent).
 */
interface ToolExecutionEndEvent {
  toolCallId: string;
  isError: boolean;
}

// ============================================================================
// Extension State
// ============================================================================

let currentContext: ExtensionContext | undefined;
let hudWidget: HudWidget | null = null;
let footerDataProvider: ReadonlyFooterDataProvider | null = null;
let unsubscribeBranchChange: (() => void) | null = null;

// ============================================================================
// Theme Color Function
// ============================================================================

/**
 * Create a theme color function that wraps text with theme colors.
 * This adapts the pi Theme to our ThemeColorFn interface.
 */
function createThemeColorFn(theme: Theme): (color: string, text: string) => string {
  return (color: string, text: string): string => {
    // Map our color names to theme methods
    switch (color) {
      case 'success':
      case 'contextGood':
        return theme.fg('success', text);

      case 'warning':
      case 'contextWarning':
        return theme.fg('warning', text);

      case 'error':
      case 'contextCritical':
        return theme.fg('error', text);

      case 'accent':
      case 'tools':
      case 'agents':
        return theme.fg('accent', text);

      case 'muted':
      case 'git':
        return theme.fg('muted', text);

      case 'dim':
        return theme.fg('dim', text);

      case 'text':
      case 'todos':
        return theme.fg('text', text);

      default:
        // Try to use the color name directly with theme.fg
        return theme.fg(color as any, text);
    }
  };
}

// ============================================================================
// Git Status Helper (Non-blocking with caching)
// ============================================================================

// Git status cache to avoid blocking operations
let gitStatusCache: Partial<GitStatus> = {
  branch: null,
  isDirty: false,
  ahead: 0,
  behind: 0,
  modified: 0,
  added: 0,
  deleted: 0,
  untracked: 0,
};
let gitStatusPromise: Promise<void> | null = null;
let lastGitStatusUpdate: number = 0;
const GIT_STATUS_CACHE_TTL = 2000; // 2 seconds cache TTL

/**
 * Run a git command asynchronously and return stdout.
 */
function runGitAsync(args: string[]): Promise<string> {
  return new Promise((resolve) => {
    const proc = spawn('git', args, {
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    let stdout = '';
    proc.stdout?.on('data', (data) => {
      stdout += data.toString();
    });
    proc.on('close', () => {
      resolve(stdout);
    });
    proc.on('error', () => {
      resolve('');
    });
  });
}

/**
 * Get git status asynchronously with caching.
 * This avoids blocking the main thread during tool execution.
 */
async function getGitStatusAsync(): Promise<Partial<GitStatus>> {
  const now = Date.now();

  // Return cached result if still valid
  // Check if cache has been initialized (branch is not null)
  if (now - lastGitStatusUpdate < GIT_STATUS_CACHE_TTL && gitStatusCache.branch !== null) {
    return gitStatusCache;
  }

  // If already updating, wait for that update to complete
  if (gitStatusPromise) {
    await gitStatusPromise;
    return gitStatusCache;
  }

  // Start async update
  gitStatusPromise = updateGitStatusInternal();
  await gitStatusPromise;
  gitStatusPromise = null;

  return gitStatusCache;
}

/**
 * Internal function to update git status asynchronously.
 */
async function updateGitStatusInternal(): Promise<void> {
  const result: Partial<GitStatus> = {
    branch: null,
    isDirty: false,
    ahead: 0,
    behind: 0,
    modified: 0,
    added: 0,
    deleted: 0,
    untracked: 0,
  };

  try {
    // Get branch name (using rev-parse like claude-hud)
    const branchOutput = await runGitAsync(['rev-parse', '--abbrev-ref', 'HEAD']);
    if (branchOutput) {
      const branch = branchOutput.trim();
      result.branch = branch === 'HEAD' ? 'detached' : branch;
    }

    // Check if dirty + file stats (using porcelain like claude-hud)
    const statusOutput = await runGitAsync(['--no-optional-locks', 'status', '--porcelain']);
    if (statusOutput) {
      const lines = statusOutput.trim().split('\n').filter(Boolean);
      result.isDirty = lines.length > 0;

      // Parse porcelain format (Starship-compatible like claude-hud)
      for (const line of lines) {
        const index = line[0];
        const worktree = line[1];

        if (line.startsWith('??')) {
          result.untracked = (result.untracked || 0) + 1;
        } else if (index === 'A') {
          result.added = (result.added || 0) + 1;
        } else if (index === 'D' || worktree === 'D') {
          result.deleted = (result.deleted || 0) + 1;
        } else if (index === 'M' || worktree === 'M' || index === 'R' || index === 'C') {
          result.modified = (result.modified || 0) + 1;
        }
      }
    }

    // Get ahead/behind
    if (result.branch && result.branch !== 'detached') {
      const aheadBehindOutput = await runGitAsync(['rev-list', '--left-right', '--count', '@{upstream}...HEAD']);
      if (aheadBehindOutput) {
        const parts = aheadBehindOutput.trim().split(/\s+/);
        if (parts.length >= 2) {
          result.behind = parseInt(parts[0], 10) || 0;
          result.ahead = parseInt(parts[1], 10) || 0;
        }
      }
    }
  } catch {
    // Git not available or not in a repo
  }

  gitStatusCache = result;
  lastGitStatusUpdate = Date.now();
}

/**
 * Synchronous git status for initial setup (uses cache if available).
 * Falls back to null if cache is empty and async update is needed.
 */
function getGitStatus(): Partial<GitStatus> {
  // Trigger async update in background
  getGitStatusAsync().catch(() => {});
  return gitStatusCache;
}

// ============================================================================
// Tool Target Extraction (matching claude-hud)
// ============================================================================

/**
 * Extract a display target from tool input based on tool name.
 * Matches claude-hud's extractTarget function.
 */
function extractToolTarget(toolName: string, input: Record<string, unknown> | undefined): string | undefined {
  if (!input) return undefined;

  switch (toolName) {
    case 'Read':
    case 'Write':
    case 'Edit':
      return (input.file_path as string) ?? (input.path as string);

    case 'Glob':
      return input.pattern as string;

    case 'Grep':
      return input.pattern as string;

    case 'Bash': {
      const cmd = input.command as string;
      if (cmd) {
        return cmd.length > 30 ? cmd.slice(0, 30) + '...' : cmd;
      }
      return undefined;
    }

    case 'Task':
      return (input.description as string)?.slice(0, 50);

    default:
      return (input.file_path as string) ?? (input.path as string);
  }
}

// ============================================================================
// Token Usage Aggregation (matching claude-hud)
// ============================================================================

/**
 * Aggregate token usage from session manager's branch.
 * This matches how claude-hud calculates total tokens.
 */
function aggregateTokenUsage(ctx: ExtensionContext): {
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
} {
  let inputTokens = 0;
  let outputTokens = 0;
  let cacheReadTokens = 0;
  let cacheWriteTokens = 0;

  try {
    for (const entry of ctx.sessionManager.getBranch()) {
      if (entry.type === 'message' && entry.message.role === 'assistant') {
        const msg = entry.message as AssistantMessage;
        if (msg.usage) {
          inputTokens += msg.usage.input ?? 0;
          outputTokens += msg.usage.output ?? 0;
          cacheReadTokens += msg.usage.cacheRead ?? 0;
          cacheWriteTokens += msg.usage.cacheWrite ?? 0;
        }
      }
    }
  } catch {
    // Ignore errors in token aggregation
  }

  return { inputTokens, outputTokens, cacheReadTokens, cacheWriteTokens };
}

// ============================================================================
// Todo Status Normalization (matching claude-hud)
// ============================================================================

/**
 * Normalize todo status from various formats.
 * Matches claude-hud's normalizeTaskStatus function.
 */
function normalizeTodoStatus(status: unknown): TodoStatus | null {
  switch (status) {
    case 'pending':
    case 'not_started':
      return 'pending';
    case 'in_progress':
    case 'running':
      return 'in_progress';
    case 'completed':
    case 'complete':
    case 'done':
      return 'completed';
    default:
      return null;
  }
}

// ============================================================================
// Widget Management
// ============================================================================

/**
 * Set up the HUD widget in the UI.
 */
function setupWidget(ctx: ExtensionContext, provider: HudDataProvider): void {
  const themeColorFn = createThemeColorFn(ctx.ui.theme);

  // Create widget
  hudWidget = createHudWidget(themeColorFn, provider.getConfig().layout === 'compact' ? 1 : 3);

  // Determine placement
  const position = provider.getConfig().position;
  const placement = position === 'above-editor' ? 'aboveEditor' :
                    position === 'below-editor' ? 'belowEditor' :
                    undefined;

  // Set the widget
  if (placement) {
    ctx.ui.setWidget('hud', (tui: TUI, theme: Theme) => {
      hudWidget!.setThemeColorFn(createThemeColorFn(theme));
      return hudWidget!;
    }, { placement });
  }

  // Also set status in footer
  ctx.ui.setStatus('hud', themeColorFn('accent', 'HUD'));

  // Get initial git status asynchronously
  getGitStatusAsync().then(gitStatus => {
    if (gitStatus.branch) {
      provider.updateGit(gitStatus as GitStatus);
      updateWidget();
    }
  }).catch(() => {
    // Git not available, ignore
  });
}

/**
 * Update the widget rendering.
 */
function updateWidget(): void {
  if (hudWidget) {
    hudWidget.invalidate();
  }
}

// ============================================================================
// Event Handlers
// ============================================================================

/**
 * Handle session start event.
 */
async function onSessionStart(event: unknown, ctx: ExtensionContext): Promise<void> {
  currentContext = ctx;
  const provider = getHudDataProvider();

  // Reset state for new session
  provider.reset();

  // Initialize session info
  provider.setSessionStart(Date.now());

  // Set up widget
  setupWidget(ctx, provider);

  // Set up custom footer to receive footer data
  ctx.ui.setFooter((tui: TUI, theme: Theme, footerData: ReadonlyFooterDataProvider) => {
    footerDataProvider = footerData;

    // Subscribe to branch changes (async to avoid blocking)
    unsubscribeBranchChange = footerData.onBranchChange(async () => {
      const gitStatus = await getGitStatusAsync();
      provider.updateGit(gitStatus as GitStatus);
      updateWidget();
    });

    // Return minimal component - we use widget for display
    return {
      dispose: () => {
        if (unsubscribeBranchChange) {
          unsubscribeBranchChange();
        }
      },
      invalidate: () => {},
      render: () => [],
    };
  });

  // Update initial context usage
  updateContextUsage(ctx, provider);
}

/**
 * Handle session shutdown event.
 */
async function onSessionShutdown(event: unknown, ctx: ExtensionContext): Promise<void> {
  if (unsubscribeBranchChange) {
    unsubscribeBranchChange();
    unsubscribeBranchChange = null;
  }
  currentContext = undefined;
  hudWidget = null;
}

/**
 * Update context usage from both getContextUsage and session manager.
 */
function updateContextUsage(ctx: ExtensionContext, provider: HudDataProvider): void {
  // Try getContextUsage first (pi's native API)
  const contextUsage = ctx.getContextUsage();
  const contextWindow = ctx.model?.contextWindow ?? 200000;

  // Aggregate tokens from session manager for accurate counts
  const aggregated = aggregateTokenUsage(ctx);

  if (contextUsage && contextUsage.tokens !== null) {
    provider.setContextFromTokens(
      contextUsage.tokens,
      aggregated.outputTokens,
      aggregated.cacheReadTokens,
      aggregated.cacheWriteTokens,
      contextWindow
    );
  } else if (aggregated.inputTokens > 0) {
    // Fall back to aggregating from session manager
    provider.setContextFromTokens(
      aggregated.inputTokens,
      aggregated.outputTokens,
      aggregated.cacheReadTokens,
      aggregated.cacheWriteTokens,
      contextWindow
    );
  }

  // Update output speed based on aggregated output tokens
  provider.updateOutputSpeed(aggregated.outputTokens);
}

/**
 * Handle turn start event.
 */
async function onTurnStart(event: unknown, ctx: ExtensionContext): Promise<void> {
  const provider = getHudDataProvider();
  provider.updateSessionDuration();
  updateWidget();
}

/**
 * Handle turn end event.
 */
async function onTurnEnd(event: TurnEndEvent, ctx: ExtensionContext): Promise<void> {
  const provider = getHudDataProvider();
  provider.updateSessionDuration();

  // Update context usage
  updateContextUsage(ctx, provider);
  updateWidget();
}

/**
 * Handle message start event.
 */
async function onMessageStart(event: unknown, ctx: ExtensionContext): Promise<void> {
  // Update model info
  if (ctx.model) {
    const provider = getHudDataProvider();
    const providerData = ctx.model.provider;
    const providerName = providerData && typeof providerData === 'object' && 'name' in providerData 
      ? String((providerData as Record<string, unknown>).name) 
      : undefined;
    provider.updateSession({
      model: ctx.model.id,
      provider: providerName,
    });
  }
}

/**
 * Handle message end event.
 */
async function onMessageEnd(event: unknown, ctx: ExtensionContext): Promise<void> {
  const provider = getHudDataProvider();

  // Update context usage from session manager
  updateContextUsage(ctx, provider);
  updateWidget();
}

/**
 * Handle tool_call event - fires before tool execution.
 */
async function onToolCall(event: ToolCallEvent, ctx: ExtensionContext): Promise<void> {
  const provider = getHudDataProvider();
  const toolId = event.toolCallId;
  const toolName = event.toolName;
  const input = event.input as Record<string, unknown> | undefined;

  // Extract target based on tool type
  const target = extractToolTarget(toolName, input);

  // Check if this is a Task tool (agent)
  if (toolName === 'Task' || toolName === 'task') {
    const agentType = (input?.subagent_type as string) ?? 'unknown';
    const agentModel = input?.model as string | undefined;
    const description = input?.description as string | undefined;

    provider.startAgent(toolId, agentType, description, agentModel);
  } else {
    provider.startTool(toolId, toolName, target);
  }

  updateWidget();
}

/**
 * Handle tool_result event - fires after tool execution.
 */
async function onToolResult(event: ToolResultEvent, ctx: ExtensionContext): Promise<void> {
  const provider = getHudDataProvider();
  const toolId = event.toolCallId;
  const isError = event.isError;

  // End the tool or agent
  const agent = provider.getAgents().find(a => a.id === toolId);
  if (agent) {
    provider.endAgent(toolId, isError ? 'error' : 'completed');
  } else {
    provider.endTool(toolId, isError ? 'error' : 'completed');
  }

  // Check for TodoWrite to update todos
  // Note: tool_result doesn't have toolName directly, we need to check the tool entry
  const tool = provider.getTools().find(t => t.id === toolId);
  if (tool?.name?.toLowerCase() === 'todowrite') {
    // Todos are in the input, not the result - already captured in tool_call
  }

  updateWidget();
}

/**
 * Handle tool_execution_start event - fires when tool starts executing.
 */
async function onToolExecutionStart(event: ToolExecutionStartEvent, ctx: ExtensionContext): Promise<void> {
  const provider = getHudDataProvider();
  const toolId = event.toolCallId;
  const toolName = event.toolName;
  const args = event.args as Record<string, unknown> | undefined;

  // Only add if not already added by tool_call
  const existingTool = provider.getTools().find(t => t.id === toolId);
  const existingAgent = provider.getAgents().find(a => a.id === toolId);

  if (!existingTool && !existingAgent) {
    const target = extractToolTarget(toolName, args);

    if (toolName === 'Task' || toolName === 'task') {
      const agentType = (args?.subagent_type as string) ?? 'unknown';
      const agentModel = args?.model as string | undefined;
      const description = args?.description as string | undefined;
      provider.startAgent(toolId, agentType, description, agentModel);
    } else {
      provider.startTool(toolId, toolName, target);
    }

    // Handle TodoWrite (case-insensitive)
    if (String(toolName).toLowerCase() === 'todowrite') {
      const todos = parseTodosFromInput(args);
      if (todos.length > 0) {
        provider.updateTodos(todos);
      }
    }
  }

  updateWidget();
}

/**
 * Handle tool_execution_end event - fires when tool finishes.
 */
async function onToolExecutionEnd(event: ToolExecutionEndEvent, ctx: ExtensionContext): Promise<void> {
  const provider = getHudDataProvider();
  const toolId = event.toolCallId;
  const isError = event.isError;

  const agent = provider.getAgents().find(a => a.id === toolId);
  if (agent) {
    provider.endAgent(toolId, isError ? 'error' : 'completed');
  } else {
    provider.endTool(toolId, isError ? 'error' : 'completed');
  }

  updateWidget();
}

/**
 * Handle session_switch event - fires when session is switched.
 * Resets session duration to track the new session correctly.
 */
async function onSessionSwitch(event: unknown, ctx: ExtensionContext): Promise<void> {
  const provider = getHudDataProvider();

  // Reset session start time for new session
  provider.setSessionStart(Date.now());

  // Clear tools and agents from previous session
  provider.reset();

  // Re-initialize with new session
  provider.setSessionStart(Date.now());

  // Update git status for new session
  const gitStatus = await getGitStatusAsync();
  if (gitStatus.branch) {
    provider.updateGit(gitStatus as GitStatus);
  }

  updateWidget();
}

/**
 * Model select event payload (not exported by pi-coding-agent).
 */
interface ModelSelectEvent {
  model?: {
    id?: string;
    name?: string;
    provider?: {
      name?: string;
    };
  };
}

/**
 * Handle model_select event - fires when model is changed.
 * Updates the model info in the session display.
 */
async function onModelSelect(event: ModelSelectEvent, ctx: ExtensionContext): Promise<void> {
  const provider = getHudDataProvider();

  // Update session with new model info
  if (event?.model) {
    provider.updateSession({
      model: event.model.id || event.model.name,
      provider: event.model.provider?.name,
    });
  }

  // Update theme if widget exists
  if (hudWidget && ctx.ui?.theme) {
    hudWidget.setThemeColorFn(createThemeColorFn(ctx.ui.theme));
  }

  updateWidget();
}

/**
 * Handle session_compact event - fires when context is compacted.
 * Updates context usage display after compaction.
 */
async function onSessionCompact(event: unknown, ctx: ExtensionContext): Promise<void> {
  const provider = getHudDataProvider();

  // Update context usage after compaction
  updateContextUsage(ctx, provider);
  updateWidget();
}

// ============================================================================
// Todo Parsing Helper
// ============================================================================

/**
 * Parse todos from a TodoWrite tool input.
 * Matches claude-hud's todo parsing logic.
 */
function parseTodosFromInput(input: Record<string, unknown> | undefined): TodoItem[] {
  if (!input?.todos || !Array.isArray(input.todos)) {
    return [];
  }

  return input.todos
    .map((t: any) => {
      const content = t.content || t.task || '';
      const status = normalizeTodoStatus(t.status);
      return status ? { content, status } : null;
    })
    .filter((t): t is TodoItem => t !== null);
}

// ============================================================================
// Extension Factory
// ============================================================================

/**
 * Extension entry point.
 * This function is called by pi-coding-agent when the extension is loaded.
 */
export default function (pi: ExtensionAPI): void {
  // Initialize the data provider with persisted config (or defaults)
  const persistedConfig = loadConfigWithPersistence();
  const provider = getHudDataProvider(persistedConfig);

  // Register event handlers
  pi.on('session_start', onSessionStart);
  pi.on('session_shutdown', onSessionShutdown);
  pi.on('session_switch', onSessionSwitch);
  pi.on('turn_start', onTurnStart);
  pi.on('turn_end', onTurnEnd);
  pi.on('message_start', onMessageStart);
  pi.on('message_end', onMessageEnd);
  // Note: model_select event type is not properly exported, using any workaround
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (pi as any).on('model_select', onModelSelect);
  pi.on('session_compact', onSessionCompact);
  pi.on('tool_call', onToolCall);
  pi.on('tool_result', onToolResult);
  pi.on('tool_execution_start', onToolExecutionStart);
  pi.on('tool_execution_end', onToolExecutionEnd);

  // Register the /hud command
  pi.registerCommand('hud', {
    description: 'HUD status and configuration',
    handler: async (args: string, ctx: ExtensionCommandContext) => {
      const result = await handleHudCommand(args, ctx as ExtensionContext);
      ctx.ui.notify(result.message, 'info');
    },
  });

  // Register aliases for convenience
  pi.registerCommand('hud-status', {
    description: 'Show HUD status',
    handler: async (args: string, ctx: ExtensionCommandContext) => {
      const result = await handleHudCommand('status', ctx as ExtensionContext);
      ctx.ui.notify(result.message, 'info');
    },
  });

  pi.registerCommand('hud-toggle', {
    description: 'Toggle HUD on/off',
    handler: async (args: string, ctx: ExtensionCommandContext) => {
      const result = await handleHudCommand('toggle', ctx as ExtensionContext);
      ctx.ui.notify(result.message, 'info');
    },
  });

  // Log extension loaded
  console.log('[pi-hud] Extension loaded');
}

// ============================================================================
// Cleanup
// ============================================================================

/**
 * Called when the extension is unloaded.
 */
export function dispose(): void {
  if (unsubscribeBranchChange) {
    unsubscribeBranchChange();
  }
  resetHudDataProvider();
  console.log('[pi-hud] Extension unloaded');
}

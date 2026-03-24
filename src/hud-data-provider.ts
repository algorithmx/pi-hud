/**
 * HUD Data Provider
 *
 * Aggregates HUD state from pi events and provides a unified interface
 * for the HUD component to render.
 */

import type {
  HudState,
  HudConfig,
  ContextUsage,
  ToolEntry,
  AgentEntry,
  TodoItem,
  GitStatus,
  SessionInfo,
  ToolStatus,
  UsageData,
} from './types.js';
import { DEFAULT_CONFIG, loadConfig } from './config.js';
import { getOutputSpeed } from './speed-tracker.js';

// ============================================================================
// Constants
// ============================================================================

const MAX_TOOLS = 50;
const MAX_AGENTS = 20;
const DEBOUNCE_MS = 50;
const MIN_UPDATE_INTERVAL_MS = 100; // Rate limiting minimum interval

// ============================================================================
// HUD Data Provider Class
// ============================================================================

export class HudDataProvider {
  private config: HudConfig;
  private state: HudState;
  private listeners: Set<() => void> = new Set();
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private lastNotifyTime: number = 0;

  constructor(userConfig?: Partial<HudConfig>) {
    this.config = loadConfig(userConfig);
    this.state = this.createInitialState();
  }

  private createInitialState(): HudState {
    return {
      context: null,
      tools: [],
      agents: [],
      todos: [],
      git: null,
      session: null,
      usage: null,
      config: this.config,
    };
  }

  // ============================================================================
  // State Getters
  // ============================================================================

  getState(): HudState {
    return this.state;
  }

  getConfig(): HudConfig {
    return this.config;
  }

  getContext(): ContextUsage | null {
    return this.state.context;
  }

  getTools(): ToolEntry[] {
    return this.state.tools;
  }

  getActiveTools(): ToolEntry[] {
    return this.state.tools.filter(t => t.status === 'running');
  }

  getRecentTools(maxCount: number = 5): ToolEntry[] {
    const sorted = [...this.state.tools].sort((a, b) => b.startTime - a.startTime);
    return sorted.slice(0, maxCount);
  }

  getAgents(): AgentEntry[] {
    return this.state.agents;
  }

  getActiveAgents(): AgentEntry[] {
    return this.state.agents.filter(a => a.status === 'running');
  }

  getTodos(): TodoItem[] {
    return this.state.todos;
  }

  getInProgressTodos(): TodoItem[] {
    return this.state.todos.filter(t => t.status === 'in_progress');
  }

  getCompletedTodoCount(): { completed: number; total: number } {
    const total = this.state.todos.length;
    const completed = this.state.todos.filter(t => t.status === 'completed').length;
    return { completed, total };
  }

  getGit(): GitStatus | null {
    return this.state.git;
  }

  getSession(): SessionInfo | null {
    return this.state.session;
  }

  // ============================================================================
  // State Update Methods
  // ============================================================================

  updateContext(data: Partial<ContextUsage>): void {
    this.state.context = data.contextWindowSize
      ? {
          inputTokens: data.inputTokens ?? 0,
          outputTokens: data.outputTokens ?? 0,
          cacheReadTokens: data.cacheReadTokens ?? 0,
          cacheWriteTokens: data.cacheWriteTokens ?? 0,
          totalTokens: data.totalTokens ?? 0,
          contextWindowSize: data.contextWindowSize,
          usedPercentage: data.usedPercentage ?? 0,
        }
      : null;
    this.notifyListeners();
  }

  setContextFromTokens(
    inputTokens: number,
    outputTokens: number,
    cacheRead: number,
    cacheWrite: number,
    contextWindowSize: number
  ): void {
    const totalTokens = inputTokens + outputTokens;
    const usedPercentage = contextWindowSize > 0
      ? Math.min(100, (inputTokens / contextWindowSize) * 100)
      : 0;

    this.state.context = {
      inputTokens,
      outputTokens,
      cacheReadTokens: cacheRead,
      cacheWriteTokens: cacheWrite,
      totalTokens,
      contextWindowSize,
      usedPercentage,
    };
    this.notifyListeners();
  }

  startTool(id: string, name: string, target?: string): void {
    const existing = this.state.tools.find(t => t.id === id);
    if (existing) return;

    const tool: ToolEntry = {
      id,
      name,
      target,
      status: 'running',
      startTime: Date.now(),
    };

    this.state.tools = [tool, ...this.state.tools].slice(0, MAX_TOOLS);
    this.notifyListeners();
  }

  endTool(id: string, status: ToolStatus = 'completed'): void {
    const tool = this.state.tools.find(t => t.id === id);
    if (!tool) return;

    tool.status = status;
    tool.endTime = Date.now();
    tool.duration = tool.endTime - tool.startTime;
    this.notifyListeners();
  }

  startAgent(id: string, type: string, description?: string, model?: string): void {
    const existing = this.state.agents.find(a => a.id === id);
    if (existing) return;

    const agent: AgentEntry = {
      id,
      type,
      model,
      description,
      status: 'running',
      startTime: Date.now(),
    };

    this.state.agents = [agent, ...this.state.agents].slice(0, MAX_AGENTS);
    this.notifyListeners();
  }

  endAgent(id: string, status: 'completed' | 'error' = 'completed'): void {
    const agent = this.state.agents.find(a => a.id === id);
    if (!agent) return;

    agent.status = status;
    agent.endTime = Date.now();
    this.notifyListeners();
  }

  updateTodos(todos: TodoItem[]): void {
    this.state.todos = todos;
    this.notifyListeners();
  }

  updateGit(status: Partial<GitStatus>): void {
    this.state.git = {
      branch: status.branch ?? null,
      isDirty: status.isDirty ?? false,
      ahead: status.ahead ?? 0,
      behind: status.behind ?? 0,
      modified: status.modified ?? 0,
      added: status.added ?? 0,
      deleted: status.deleted ?? 0,
      untracked: status.untracked ?? 0,
    };
    this.notifyListeners();
  }

  updateSession(info: Partial<SessionInfo>): void {
    this.state.session = {
      ...this.state.session,
      ...info,
    } as SessionInfo;
    this.notifyListeners();
  }

  /**
   * Update output speed based on current output token count.
   * Calculates tokens/second using cached previous values.
   */
  updateOutputSpeed(outputTokens: number): void {
    const speed = getOutputSpeed(outputTokens);
    if (this.state.session) {
      this.state.session.outputSpeed = speed;
    } else {
      this.state.session = {
        startTime: Date.now(),
        duration: 0,
        outputSpeed: speed,
      };
    }
    this.notifyListeners();
  }

  /**
   * Update usage/rate limit data.
   */
  updateUsage(usage: UsageData): void {
    this.state.usage = usage;
    this.notifyListeners();
  }

  setSessionStart(startTime: number, name?: string): void {
    this.state.session = {
      name,
      startTime,
      duration: 0,
    };
    this.notifyListeners();
  }

  updateSessionDuration(): void {
    if (this.state.session) {
      this.state.session.duration = Date.now() - this.state.session.startTime;
    }
  }

  // ============================================================================
  // Configuration Management
  // ============================================================================

  updateConfig(newConfig: Partial<HudConfig>): void {
    this.config = loadConfig({ ...this.config, ...newConfig });
    this.state.config = this.config;
    this.notifyListeners();
  }

  setEnabled(enabled: boolean): void {
    this.config.enabled = enabled;
    this.state.config = this.config;
    this.notifyListeners();
  }

  // ============================================================================
  // Listener Management
  // ============================================================================

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notifyListeners(): void {
    // Rate limiting: check if enough time has passed since last update
    const now = Date.now();
    const timeSinceLastNotify = now - this.lastNotifyTime;

    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    // If we're within the minimum interval, delay the notification
    if (timeSinceLastNotify < MIN_UPDATE_INTERVAL_MS) {
      this.debounceTimer = setTimeout(() => {
        this.debounceTimer = null;
        this.lastNotifyTime = Date.now();
        for (const listener of this.listeners) {
          listener();
        }
      }, DEBOUNCE_MS + (MIN_UPDATE_INTERVAL_MS - timeSinceLastNotify));
    } else {
      // Normal debounce behavior
      this.debounceTimer = setTimeout(() => {
        this.debounceTimer = null;
        this.lastNotifyTime = Date.now();
        for (const listener of this.listeners) {
          listener();
        }
      }, DEBOUNCE_MS);
    }
  }

  // ============================================================================
  // Cleanup
  // ============================================================================

  reset(): void {
    this.state = this.createInitialState();
    this.notifyListeners();
  }

  dispose(): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }
    this.listeners.clear();
  }
}

// ============================================================================
// Singleton Instance
// ============================================================================

let instance: HudDataProvider | null = null;

export function getHudDataProvider(userConfig?: Partial<HudConfig>): HudDataProvider {
  if (!instance) {
    instance = new HudDataProvider(userConfig);
  }
  return instance;
}

export function resetHudDataProvider(): void {
  if (instance) {
    instance.dispose();
    instance = null;
  }
}

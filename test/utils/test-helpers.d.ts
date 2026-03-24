/**
 * Test Utilities and Helpers
 *
 * Shared utilities for testing pi-hud.
 */
/**
 * Mock theme color function that just returns the text (no coloring).
 */
export declare function mockThemeColorFn(color: string, text: string): string;
/**
 * Mock theme color function that wraps text with color markers for testing.
 */
export declare function mockThemeColorFnWithMarkers(color: string, text: string): string;
/**
 * Execute a function with a temporary HOME directory.
 * Used for isolating file-based tests (speed-tracker, config persistence).
 */
export declare function withTempHome(fn: (homeDir: string) => Promise<void>): Promise<void>;
/**
 * Execute a function with a temporary HOME directory (sync version).
 */
export declare function withTempHomeSync<T>(fn: (homeDir: string) => T): T;
/**
 * Strip ANSI escape codes from a string.
 */
export declare function stripAnsi(str: string): string;
/**
 * Check if a string contains ANSI escape codes.
 */
export declare function hasAnsi(str: string): boolean;
/**
 * Default HUD config for testing.
 */
export declare function getDefaultTestConfig(): {
    enabled: boolean;
    position: "above-editor";
    layout: "compact";
    elements: {
        context: {
            enabled: boolean;
            showBar: boolean;
            displayMode: "percent";
        };
        tools: {
            enabled: boolean;
            maxDisplay: number;
            showTargets: boolean;
        };
        git: {
            enabled: boolean;
            showDirty: boolean;
            showAheadBehind: boolean;
            showFileStats: boolean;
        };
        agents: {
            enabled: boolean;
        };
        todos: {
            enabled: boolean;
            showProgress: boolean;
        };
        session: {
            enabled: boolean;
            showDuration: boolean;
            showTokens: boolean;
            showCost: boolean;
            showSpeed: boolean;
        };
        usage: {
            enabled: boolean;
            showBars: boolean;
            threshold: number;
            showResetTime: boolean;
        };
    };
    thresholds: {
        contextWarning: number;
        contextCritical: number;
        usageWarning: number;
    };
    colors: {
        contextGood: string;
        contextWarning: string;
        contextCritical: string;
        tools: string;
        git: string;
        agents: string;
        todos: string;
        error: string;
    };
};
/**
 * Default test context usage.
 */
export declare function getTestContextUsage(overrides?: Partial<{
    inputTokens: number;
    outputTokens: number;
    cacheReadTokens: number;
    cacheWriteTokens: number;
    totalTokens: number;
    contextWindowSize: number;
    usedPercentage: number;
}>): {
    inputTokens: number;
    outputTokens: number;
    cacheReadTokens: number;
    cacheWriteTokens: number;
    totalTokens: number;
    contextWindowSize: number;
    usedPercentage: number;
};
/**
 * Default test git status.
 */
export declare function getTestGitStatus(overrides?: Partial<{
    branch: string | null;
    isDirty: boolean;
    ahead: number;
    behind: number;
    modified: number;
    added: number;
    deleted: number;
    untracked: number;
}>): {
    branch: string | null;
    isDirty: boolean;
    ahead: number;
    behind: number;
    modified: number;
    added: number;
    deleted: number;
    untracked: number;
};
//# sourceMappingURL=test-helpers.d.ts.map
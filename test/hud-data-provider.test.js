"use strict";
/**
 * HUD Data Provider Tests
 *
 * Tests for state management and data aggregation.
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const hud_data_provider_js_1 = require("../src/hud-data-provider.js");
const test_helpers_js_1 = require("./utils/test-helpers.js");
(0, node_test_1.describe)('HudDataProvider', () => {
    let provider;
    (0, node_test_1.beforeEach)(() => {
        (0, hud_data_provider_js_1.resetHudDataProvider)();
        provider = new hud_data_provider_js_1.HudDataProvider((0, test_helpers_js_1.getDefaultTestConfig)());
    });
    (0, node_test_1.describe)('constructor', () => {
        (0, node_test_1.test)('creates with default config', () => {
            const p = new hud_data_provider_js_1.HudDataProvider();
            strict_1.default.ok(p.getState());
        });
        (0, node_test_1.test)('creates with user config', () => {
            const p = new hud_data_provider_js_1.HudDataProvider({ enabled: false });
            strict_1.default.equal(p.getConfig().enabled, false);
        });
        (0, node_test_1.test)('initializes with empty state', () => {
            const state = provider.getState();
            strict_1.default.equal(state.context, null);
            strict_1.default.deepStrictEqual(state.tools, []);
            strict_1.default.deepStrictEqual(state.agents, []);
            strict_1.default.deepStrictEqual(state.todos, []);
            strict_1.default.equal(state.git, null);
            strict_1.default.equal(state.session, null);
            strict_1.default.equal(state.usage, null);
        });
    });
    (0, node_test_1.describe)('context management', () => {
        (0, node_test_1.test)('updateContext sets context data', () => {
            provider.updateContext({
                inputTokens: 10000,
                outputTokens: 2000,
                cacheReadTokens: 0,
                cacheWriteTokens: 0,
                totalTokens: 12000,
                contextWindowSize: 200000,
                usedPercentage: 5,
            });
            const context = provider.getContext();
            strict_1.default.ok(context);
            strict_1.default.equal(context?.inputTokens, 10000);
            strict_1.default.equal(context?.usedPercentage, 5);
        });
        (0, node_test_1.test)('setContextFromTokens calculates percentage', () => {
            provider.setContextFromTokens(50000, 10000, 0, 0, 200000);
            const context = provider.getContext();
            strict_1.default.ok(context);
            strict_1.default.equal(context?.inputTokens, 50000);
            strict_1.default.equal(context?.usedPercentage, 25);
        });
        (0, node_test_1.test)('handles zero context window size', () => {
            provider.setContextFromTokens(1000, 0, 0, 0, 0);
            const context = provider.getContext();
            strict_1.default.ok(context);
            strict_1.default.equal(context?.usedPercentage, 0);
        });
        (0, node_test_1.test)('getContext returns null initially', () => {
            strict_1.default.equal(provider.getContext(), null);
        });
    });
    (0, node_test_1.describe)('tool management', () => {
        (0, node_test_1.test)('startTool adds new tool', () => {
            provider.startTool('tool-1', 'Read', 'file.txt');
            const tools = provider.getTools();
            strict_1.default.equal(tools.length, 1);
            strict_1.default.equal(tools[0].id, 'tool-1');
            strict_1.default.equal(tools[0].name, 'Read');
            strict_1.default.equal(tools[0].target, 'file.txt');
            strict_1.default.equal(tools[0].status, 'running');
        });
        (0, node_test_1.test)('startTool ignores duplicate id', () => {
            provider.startTool('tool-1', 'Read');
            provider.startTool('tool-1', 'Write'); // Same ID
            const tools = provider.getTools();
            strict_1.default.equal(tools.length, 1);
            strict_1.default.equal(tools[0].name, 'Read');
        });
        (0, node_test_1.test)('endTool marks tool as completed', () => {
            provider.startTool('tool-1', 'Read');
            provider.endTool('tool-1', 'completed');
            const tools = provider.getTools();
            strict_1.default.equal(tools[0].status, 'completed');
            strict_1.default.ok(tools[0].endTime);
            strict_1.default.ok(tools[0].duration !== undefined);
        });
        (0, node_test_1.test)('endTool marks tool as error', () => {
            provider.startTool('tool-1', 'Read');
            provider.endTool('tool-1', 'error');
            const tools = provider.getTools();
            strict_1.default.equal(tools[0].status, 'error');
        });
        (0, node_test_1.test)('endTool ignores unknown tool', () => {
            provider.startTool('tool-1', 'Read');
            provider.endTool('tool-2', 'completed'); // Unknown
            const tools = provider.getTools();
            strict_1.default.equal(tools[0].status, 'running');
        });
        (0, node_test_1.test)('getActiveTools returns only running tools', () => {
            provider.startTool('tool-1', 'Read');
            provider.startTool('tool-2', 'Write');
            provider.endTool('tool-1', 'completed');
            const active = provider.getActiveTools();
            strict_1.default.equal(active.length, 1);
            strict_1.default.equal(active[0].id, 'tool-2');
        });
        (0, node_test_1.test)('getRecentTools returns tools sorted by start time', () => {
            provider.startTool('tool-1', 'Read');
            provider.startTool('tool-2', 'Write');
            const recent = provider.getRecentTools(1);
            strict_1.default.equal(recent.length, 1);
            strict_1.default.equal(recent[0].id, 'tool-2'); // Most recent
        });
    });
    (0, node_test_1.describe)('agent management', () => {
        (0, node_test_1.test)('startAgent adds new agent', () => {
            provider.startAgent('agent-1', 'Explore', 'Find files', 'claude');
            const agents = provider.getAgents();
            strict_1.default.equal(agents.length, 1);
            strict_1.default.equal(agents[0].id, 'agent-1');
            strict_1.default.equal(agents[0].type, 'Explore');
            strict_1.default.equal(agents[0].description, 'Find files');
            strict_1.default.equal(agents[0].model, 'claude');
        });
        (0, node_test_1.test)('startAgent ignores duplicate id', () => {
            provider.startAgent('agent-1', 'Explore');
            provider.startAgent('agent-1', 'Plan');
            const agents = provider.getAgents();
            strict_1.default.equal(agents.length, 1);
            strict_1.default.equal(agents[0].type, 'Explore');
        });
        (0, node_test_1.test)('endAgent marks agent as completed', () => {
            provider.startAgent('agent-1', 'Explore');
            provider.endAgent('agent-1', 'completed');
            const agents = provider.getAgents();
            strict_1.default.equal(agents[0].status, 'completed');
            strict_1.default.ok(agents[0].endTime);
        });
        (0, node_test_1.test)('getActiveAgents returns only running agents', () => {
            provider.startAgent('agent-1', 'Explore');
            provider.startAgent('agent-2', 'Plan');
            provider.endAgent('agent-1', 'completed');
            const active = provider.getActiveAgents();
            strict_1.default.equal(active.length, 1);
            strict_1.default.equal(active[0].id, 'agent-2');
        });
    });
    (0, node_test_1.describe)('todo management', () => {
        (0, node_test_1.test)('updateTodos sets todos', () => {
            const todos = [
                { content: 'Task 1', status: 'in_progress' },
                { content: 'Task 2', status: 'pending' },
            ];
            provider.updateTodos(todos);
            strict_1.default.deepStrictEqual(provider.getTodos(), todos);
        });
        (0, node_test_1.test)('getInProgressTodos returns only in-progress items', () => {
            const todos = [
                { content: 'Task 1', status: 'completed' },
                { content: 'Task 2', status: 'in_progress' },
            ];
            provider.updateTodos(todos);
            const inProgress = provider.getInProgressTodos();
            strict_1.default.equal(inProgress.length, 1);
            strict_1.default.equal(inProgress[0].content, 'Task 2');
        });
        (0, node_test_1.test)('getCompletedTodoCount returns correct counts', () => {
            const todos = [
                { content: 'Task 1', status: 'completed' },
                { content: 'Task 2', status: 'in_progress' },
                { content: 'Task 3', status: 'completed' },
            ];
            provider.updateTodos(todos);
            const counts = provider.getCompletedTodoCount();
            strict_1.default.equal(counts.completed, 2);
            strict_1.default.equal(counts.total, 3);
        });
    });
    (0, node_test_1.describe)('git management', () => {
        (0, node_test_1.test)('updateGit sets git status', () => {
            provider.updateGit({
                branch: 'main',
                isDirty: true,
                ahead: 2,
            });
            const git = provider.getGit();
            strict_1.default.ok(git);
            strict_1.default.equal(git?.branch, 'main');
            strict_1.default.equal(git?.isDirty, true);
            strict_1.default.equal(git?.ahead, 2);
        });
        (0, node_test_1.test)('updateGit provides defaults for missing fields', () => {
            provider.updateGit({ branch: 'develop' });
            const git = provider.getGit();
            strict_1.default.equal(git?.branch, 'develop');
            strict_1.default.equal(git?.isDirty, false);
            strict_1.default.equal(git?.ahead, 0);
            strict_1.default.equal(git?.behind, 0);
        });
        (0, node_test_1.test)('getGit returns null initially', () => {
            strict_1.default.equal(provider.getGit(), null);
        });
    });
    (0, node_test_1.describe)('session management', () => {
        (0, node_test_1.test)('setSessionStart sets session start time', () => {
            const now = Date.now();
            provider.setSessionStart(now, 'Test Session');
            const session = provider.getSession();
            strict_1.default.ok(session);
            strict_1.default.equal(session?.startTime, now);
            strict_1.default.equal(session?.name, 'Test Session');
        });
        (0, node_test_1.test)('updateSession merges session info', () => {
            provider.setSessionStart(Date.now());
            provider.updateSession({ model: 'claude-sonnet', provider: 'anthropic' });
            const session = provider.getSession();
            strict_1.default.ok(session);
            strict_1.default.equal(session?.model, 'claude-sonnet');
            strict_1.default.equal(session?.provider, 'anthropic');
        });
        (0, node_test_1.test)('updateSessionDuration calculates duration', () => {
            const startTime = Date.now() - 60000;
            provider.setSessionStart(startTime);
            provider.updateSessionDuration();
            const session = provider.getSession();
            strict_1.default.ok(session);
            strict_1.default.ok(session.duration >= 60000);
        });
        (0, node_test_1.test)('getSession returns null initially', () => {
            strict_1.default.equal(provider.getSession(), null);
        });
    });
    (0, node_test_1.describe)('usage management', () => {
        (0, node_test_1.test)('updateUsage sets usage data', () => {
            const usage = {
                fiveHour: { usedPercentage: 50 },
                sevenDay: { usedPercentage: 20 },
            };
            provider.updateUsage(usage);
            strict_1.default.deepStrictEqual(provider.getState().usage, usage);
        });
    });
    (0, node_test_1.describe)('config management', () => {
        (0, node_test_1.test)('updateConfig merges new config', () => {
            provider.updateConfig({ enabled: false });
            strict_1.default.equal(provider.getConfig().enabled, false);
            // Other settings should remain
            strict_1.default.equal(provider.getConfig().layout, 'compact');
        });
        (0, node_test_1.test)('setEnabled toggles enabled state', () => {
            provider.setEnabled(false);
            strict_1.default.equal(provider.getConfig().enabled, false);
            provider.setEnabled(true);
            strict_1.default.equal(provider.getConfig().enabled, true);
        });
    });
    (0, node_test_1.describe)('subscription', () => {
        (0, node_test_1.test)('subscribe adds listener', () => {
            let called = false;
            const unsubscribe = provider.subscribe(() => {
                called = true;
            });
            // Trigger an update
            provider.startTool('tool-1', 'Read');
            // Wait a bit for debounce
            return new Promise(resolve => {
                setTimeout(() => {
                    strict_1.default.ok(called, 'Listener should have been called');
                    unsubscribe();
                    resolve();
                }, 100);
            });
        });
        (0, node_test_1.test)('unsubscribe removes listener', () => {
            let called = false;
            const unsubscribe = provider.subscribe(() => {
                called = true;
            });
            unsubscribe();
            // Trigger an update
            provider.startTool('tool-1', 'Read');
            return new Promise(resolve => {
                setTimeout(() => {
                    strict_1.default.ok(!called, 'Listener should not have been called after unsubscribe');
                    resolve();
                }, 100);
            });
        });
    });
    (0, node_test_1.describe)('reset and dispose', () => {
        (0, node_test_1.test)('reset clears state but keeps config', () => {
            provider.startTool('tool-1', 'Read');
            provider.updateContext({ inputTokens: 1000, contextWindowSize: 10000, usedPercentage: 10 });
            provider.reset();
            strict_1.default.deepStrictEqual(provider.getTools(), []);
            strict_1.default.equal(provider.getContext(), null);
            // Config should be preserved
            strict_1.default.ok(provider.getConfig());
        });
        (0, node_test_1.test)('dispose clears listeners', () => {
            let called = false;
            provider.subscribe(() => {
                called = true;
            });
            provider.dispose();
            // Trigger an update
            provider.startTool('tool-1', 'Read');
            return new Promise(resolve => {
                setTimeout(() => {
                    strict_1.default.ok(!called, 'Listener should not be called after dispose');
                    resolve();
                }, 100);
            });
        });
    });
});
(0, node_test_1.describe)('getHudDataProvider', () => {
    (0, node_test_1.test)('returns singleton instance', () => {
        (0, hud_data_provider_js_1.resetHudDataProvider)();
        const p1 = (0, hud_data_provider_js_1.getHudDataProvider)();
        const p2 = (0, hud_data_provider_js_1.getHudDataProvider)();
        strict_1.default.strictEqual(p1, p2);
    });
    (0, node_test_1.test)('resetHudDataProvider clears instance', () => {
        (0, hud_data_provider_js_1.resetHudDataProvider)();
        const p1 = (0, hud_data_provider_js_1.getHudDataProvider)();
        (0, hud_data_provider_js_1.resetHudDataProvider)();
        const p2 = (0, hud_data_provider_js_1.getHudDataProvider)();
        strict_1.default.notStrictEqual(p1, p2);
    });
});
//# sourceMappingURL=hud-data-provider.test.js.map
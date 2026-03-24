/**
 * HUD Data Provider Tests
 *
 * Tests for state management and data aggregation.
 */

import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
	HudDataProvider,
	getHudDataProvider,
	resetHudDataProvider,
} from '../src/hud-data-provider.js';
import type { ToolEntry, AgentEntry, TodoItem } from '../src/types.js';
import { getDefaultTestConfig, waitImmediate, waitMs, mockDateNow, ToolBuilder, AgentBuilder } from './utils/test-helpers.js';

describe('HudDataProvider', () => {
	let provider: HudDataProvider;

	beforeEach(() => {
		resetHudDataProvider();
		provider = new HudDataProvider(getDefaultTestConfig());
	});

	describe('constructor', () => {
		test('creates with default config', () => {
			const p = new HudDataProvider();
			assert.ok(p.getState());
		});

		test('creates with user config', () => {
			const p = new HudDataProvider({ enabled: false });
			assert.equal(p.getConfig().enabled, false);
		});

		test('initializes with empty state', () => {
			const state = provider.getState();
			assert.equal(state.context, null);
			assert.deepStrictEqual(state.tools, []);
			assert.deepStrictEqual(state.agents, []);
			assert.deepStrictEqual(state.todos, []);
			assert.equal(state.git, null);
			assert.equal(state.session, null);
			assert.equal(state.usage, null);
		});
	});

	describe('context management', () => {
		test('updateContext sets context data', () => {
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
			assert.ok(context);
			assert.equal(context?.inputTokens, 10000);
			assert.equal(context?.usedPercentage, 5);
		});

		test('setContextFromTokens calculates percentage', () => {
			provider.setContextFromTokens(50000, 10000, 0, 0, 200000);

			const context = provider.getContext();
			assert.ok(context);
			assert.equal(context?.inputTokens, 50000);
			assert.equal(context?.usedPercentage, 25);
		});

		test('handles zero context window size', () => {
			provider.setContextFromTokens(1000, 0, 0, 0, 0);

			const context = provider.getContext();
			assert.ok(context);
			assert.equal(context?.usedPercentage, 0);
		});

		test('getContext returns null initially', () => {
			assert.equal(provider.getContext(), null);
		});

		test('calculates context with cache tokens', () => {
			provider.setContextFromTokens(50000, 10000, 5000, 2000, 200000);
			const context = provider.getContext();
			assert.ok(context);
			// Verify all token types are stored correctly
			assert.equal(context?.inputTokens, 50000);
			assert.equal(context?.outputTokens, 10000);
			assert.equal(context?.cacheReadTokens, 5000);
			assert.equal(context?.cacheWriteTokens, 2000);
			// usedPercentage should be calculated correctly
			assert.equal(context?.usedPercentage, 25);
		});
	});

	describe('tool management', () => {
		test('startTool adds new tool', () => {
			provider.startTool('tool-1', 'Read', 'file.txt');

			const tools = provider.getTools();
			assert.equal(tools.length, 1);
			assert.equal(tools[0].id, 'tool-1');
			assert.equal(tools[0].name, 'Read');
			assert.equal(tools[0].target, 'file.txt');
			assert.equal(tools[0].status, 'running');
		});

		test('startTool ignores duplicate id', () => {
			provider.startTool('tool-1', 'Read');
			provider.startTool('tool-1', 'Write'); // Same ID

			const tools = provider.getTools();
			assert.equal(tools.length, 1);
			assert.equal(tools[0].name, 'Read');
		});

		test('endTool marks tool as completed', () => {
			provider.startTool('tool-1', 'Read');
			provider.endTool('tool-1', 'completed');

			const tools = provider.getTools();
			assert.equal(tools[0].status, 'completed');
			assert.ok(tools[0].endTime);
			assert.ok(tools[0].duration !== undefined);
		});

		test('endTool marks tool as error', () => {
			provider.startTool('tool-1', 'Read');
			provider.endTool('tool-1', 'error');

			const tools = provider.getTools();
			assert.equal(tools[0].status, 'error');
		});

		test('endTool ignores unknown tool', () => {
			provider.startTool('tool-1', 'Read');
			provider.endTool('tool-2', 'completed'); // Unknown

			const tools = provider.getTools();
			assert.equal(tools[0].status, 'running');
		});

		test('getActiveTools returns only running tools', () => {
			provider.startTool('tool-1', 'Read');
			provider.startTool('tool-2', 'Write');
			provider.endTool('tool-1', 'completed');

			const active = provider.getActiveTools();
			assert.equal(active.length, 1);
			assert.equal(active[0].id, 'tool-2');
		});

		test('getRecentTools returns tools sorted by start time', () => {
			provider.startTool('tool-1', 'Read');
			provider.startTool('tool-2', 'Write');

			const recent = provider.getRecentTools(1);
			assert.equal(recent.length, 1);
			assert.equal(recent[0].id, 'tool-2'); // Most recent
		});

		test('limits recent tools to available count', () => {
			provider.startTool('tool-1', 'Read');
			const recent = provider.getRecentTools(5);
			assert.equal(recent.length, 1);
		});

		test('uses Builder pattern for creating tools', () => {
			const tools: ToolEntry[] = [
				new ToolBuilder().withId('builder-1').withName('Test').running().build(),
			];
			assert.equal(tools[0].id, 'builder-1');
			assert.equal(tools[0].name, 'Test');
			assert.equal(tools[0].status, 'running');
		});
	});

	describe('agent management', () => {
		test('startAgent adds new agent', () => {
			provider.startAgent('agent-1', 'Explore', 'Find files', 'claude');

			const agents = provider.getAgents();
			assert.equal(agents.length, 1);
			assert.equal(agents[0].id, 'agent-1');
			assert.equal(agents[0].type, 'Explore');
			assert.equal(agents[0].description, 'Find files');
			assert.equal(agents[0].model, 'claude');
		});

		test('startAgent ignores duplicate id', () => {
			provider.startAgent('agent-1', 'Explore');
			provider.startAgent('agent-1', 'Plan');

			const agents = provider.getAgents();
			assert.equal(agents.length, 1);
			assert.equal(agents[0].type, 'Explore');
		});

		test('endAgent marks agent as completed', () => {
			provider.startAgent('agent-1', 'Explore');
			provider.endAgent('agent-1', 'completed');

			const agents = provider.getAgents();
			assert.equal(agents[0].status, 'completed');
			assert.ok(agents[0].endTime);
		});

		test('getActiveAgents returns only running agents', () => {
			provider.startAgent('agent-1', 'Explore');
			provider.startAgent('agent-2', 'Plan');
			provider.endAgent('agent-1', 'completed');

			const active = provider.getActiveAgents();
			assert.equal(active.length, 1);
			assert.equal(active[0].id, 'agent-2');
		});

		test('uses Builder pattern for creating agents', () => {
			const agents: AgentEntry[] = [
				new AgentBuilder().withId('builder-agent').withType('Test').running().build(),
			];
			assert.equal(agents[0].id, 'builder-agent');
			assert.equal(agents[0].type, 'Test');
			assert.equal(agents[0].status, 'running');
		});
	});

	describe('todo management', () => {
		test('updateTodos sets todos', () => {
			const todos: TodoItem[] = [
				{ content: 'Task 1', status: 'in_progress' },
				{ content: 'Task 2', status: 'pending' },
			];
			provider.updateTodos(todos);

			assert.deepStrictEqual(provider.getTodos(), todos);
		});

		test('getInProgressTodos returns only in-progress items', () => {
			const todos: TodoItem[] = [
				{ content: 'Task 1', status: 'completed' },
				{ content: 'Task 2', status: 'in_progress' },
			];
			provider.updateTodos(todos);

			const inProgress = provider.getInProgressTodos();
			assert.equal(inProgress.length, 1);
			assert.equal(inProgress[0].content, 'Task 2');
		});

		test('getCompletedTodoCount returns correct counts', () => {
			const todos: TodoItem[] = [
				{ content: 'Task 1', status: 'completed' },
				{ content: 'Task 2', status: 'in_progress' },
				{ content: 'Task 3', status: 'completed' },
			];
			provider.updateTodos(todos);

			const counts = provider.getCompletedTodoCount();
			assert.equal(counts.completed, 2);
			assert.equal(counts.total, 3);
		});

		test('handles empty todo list', () => {
			provider.updateTodos([]);
			const counts = provider.getCompletedTodoCount();
			assert.equal(counts.completed, 0);
			assert.equal(counts.total, 0);
		});
	});

	describe('git management', () => {
		test('updateGit sets git status', () => {
			provider.updateGit({
				branch: 'main',
				isDirty: true,
				ahead: 2,
			});

			const git = provider.getGit();
			assert.ok(git);
			assert.equal(git?.branch, 'main');
			assert.equal(git?.isDirty, true);
			assert.equal(git?.ahead, 2);
		});

		test('updateGit provides defaults for missing fields', () => {
			provider.updateGit({ branch: 'develop' });

			const git = provider.getGit();
			assert.equal(git?.branch, 'develop');
			assert.equal(git?.isDirty, false);
			assert.equal(git?.ahead, 0);
			assert.equal(git?.behind, 0);
		});

		test('getGit returns null initially', () => {
			assert.equal(provider.getGit(), null);
		});
	});

	describe('session management', () => {
		test('setSessionStart sets session start time', () => {
			const now = Date.now();
			provider.setSessionStart(now, 'Test Session');

			const session = provider.getSession();
			assert.ok(session);
			assert.equal(session?.startTime, now);
			assert.equal(session?.name, 'Test Session');
		});

		test('updateSession merges session info', () => {
			provider.setSessionStart(Date.now());
			provider.updateSession({ model: 'claude-sonnet', provider: 'anthropic' });

			const session = provider.getSession();
			assert.ok(session);
			assert.equal(session?.model, 'claude-sonnet');
			assert.equal(session?.provider, 'anthropic');
		});

		test('updateSessionDuration calculates duration', () => {
			const startTime = Date.now() - 60000;
			provider.setSessionStart(startTime);
			provider.updateSessionDuration();

			const session = provider.getSession();
			assert.ok(session);
			assert.ok(session!.duration >= 60000);
		});

		test('getSession returns null initially', () => {
			assert.equal(provider.getSession(), null);
		});

		test('handles session with all fields', () => {
			provider.setSessionStart(Date.now(), 'Full Test');
			provider.updateSession({
				model: 'claude-sonnet',
				provider: 'anthropic',
				thinkingLevel: 'medium',
				outputSpeed: 50,
			});
			const session = provider.getSession();
			assert.ok(session);
			assert.equal(session?.name, 'Full Test');
			assert.equal(session?.model, 'claude-sonnet');
			assert.equal(session?.thinkingLevel, 'medium');
			assert.equal(session?.outputSpeed, 50);
		});
	});

	describe('usage management', () => {
		test('updateUsage sets usage data', () => {
			const usage = {
				fiveHour: { usedPercentage: 50 },
				sevenDay: { usedPercentage: 20 },
			};
			provider.updateUsage(usage);

			assert.deepStrictEqual(provider.getState().usage, usage);
		});

		test('handles usage with reset times', () => {
			const now = Date.now();
			const usage = {
				fiveHour: { usedPercentage: 75, resetTime: now + 300000 },
				sevenDay: { usedPercentage: 30, resetTime: now + 3600000 },
			};
			provider.updateUsage(usage);
			const state = provider.getState();
			assert.equal(state.usage?.fiveHour?.resetTime, now + 300000);
			assert.equal(state.usage?.sevenDay?.resetTime, now + 3600000);
		});
	});

	describe('config management', () => {
		test('updateConfig merges new config', () => {
			provider.updateConfig({ enabled: false });

			assert.equal(provider.getConfig().enabled, false);
			// Other settings should remain
			assert.equal(provider.getConfig().layout, 'compact');
		});

		test('setEnabled toggles enabled state', () => {
			provider.setEnabled(false);
			assert.equal(provider.getConfig().enabled, false);

			provider.setEnabled(true);
			assert.equal(provider.getConfig().enabled, true);
		});

		test('deep merges nested config', () => {
			provider.updateConfig({
				elements: {
					context: { enabled: false },
				},
			} as any);
			assert.equal(provider.getConfig().elements.context.enabled, false);
			// Other elements should retain defaults
			assert.equal(provider.getConfig().elements.tools.enabled, true);
		});
	});

	describe('subscription', () => {
		test('subscribe adds listener', async () => {
			let called = false;
			const unsubscribe = provider.subscribe(() => {
				called = true;
			});

			// Trigger an update
			provider.startTool('tool-1', 'Read');

			// Wait for async notification with setTimeout for debounced subscriptions
			await waitMs(150);

			assert.ok(called, 'Listener should have been called');
			unsubscribe();
		});

		test('unsubscribe removes listener', async () => {
			let called = false;
			const unsubscribe = provider.subscribe(() => {
				called = true;
			});

			unsubscribe();

			// Trigger an update
			provider.startTool('tool-1', 'Read');

			// Wait for async notification
			await waitMs(150);

			assert.ok(!called, 'Listener should not have been called after unsubscribe');
		});

		test('multiple listeners receive notifications', async () => {
			let callCount = 0;
			const unsubscribe1 = provider.subscribe(() => { callCount++; });
			const unsubscribe2 = provider.subscribe(() => { callCount++; });

			provider.startTool('tool-1', 'Read');

			await waitMs(150);

			assert.equal(callCount, 2, 'Both listeners should have been called');
			unsubscribe1();
			unsubscribe2();
		});
	});

	describe('reset and dispose', () => {
		test('reset clears state but keeps config', () => {
			provider.startTool('tool-1', 'Read');
			provider.updateContext({ inputTokens: 1000, contextWindowSize: 10000, usedPercentage: 10 });

			provider.reset();

			assert.deepStrictEqual(provider.getTools(), []);
			assert.equal(provider.getContext(), null);
			// Config should be preserved
			assert.ok(provider.getConfig());
		});

		test('dispose clears listeners', async () => {
			let called = false;
			provider.subscribe(() => {
				called = true;
			});

			provider.dispose();

			// Trigger an update
			provider.startTool('tool-1', 'Read');

			await waitMs(150);

			assert.ok(!called, 'Listener should not be called after dispose');
		});

		test('dispose prevents new subscriptions', () => {
			provider.dispose();
			
			// Attempt to subscribe after dispose
			const unsubscribe = provider.subscribe(() => {});
			
			// Should return a no-op unsubscribe function
			assert.equal(typeof unsubscribe, 'function');
			// Calling it should not throw
			assert.doesNotThrow(() => unsubscribe());
		});
	});
});

describe('getHudDataProvider', () => {
	test('returns singleton instance', () => {
		resetHudDataProvider();
		const p1 = getHudDataProvider();
		const p2 = getHudDataProvider();
		assert.strictEqual(p1, p2);
	});

	test('resetHudDataProvider clears instance', () => {
		resetHudDataProvider();
		const p1 = getHudDataProvider();
		resetHudDataProvider();
		const p2 = getHudDataProvider();
		assert.notStrictEqual(p1, p2);
	});
});

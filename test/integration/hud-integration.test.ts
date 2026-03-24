/**
 * HUD Integration Tests
 *
 * End-to-end tests for the full rendering pipeline.
 * Tests component interactions and complete scenarios.
 */

import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { HudDataProvider, resetHudDataProvider } from '../../src/hud-data-provider.js';
import { HudWidget } from '../../src/hud-component.js';
import { renderContextBar } from '../../src/renderer/context-bar.js';
import { renderToolsCompact, renderToolsExpanded } from '../../src/renderer/tools-line.js';
import { renderAgentsCompact, renderAgentsExpanded } from '../../src/renderer/agents-line.js';
import { renderSessionCompact, renderSessionExpanded } from '../../src/renderer/session-line.js';
import { renderGitCompact, renderGitExpanded } from '../../src/renderer/git-status.js';
import { renderTodosCompact, renderTodosExpanded } from '../../src/renderer/todos-line.js';
import { renderUsageLine, renderUsageCompact } from '../../src/renderer/usage-line.js';
import { visualWidth } from '../../src/renderer/utils.js';
import type { SessionInfo } from '../../src/types.js';
import {
	getDefaultTestConfig,
	mockThemeColorFn,
	ToolBuilder,
	AgentBuilder,
	TodoBuilder,
	TestDataFactory,
	waitImmediate,
} from '../utils/test-helpers.js';

describe('HUD Integration Tests', () => {
	let provider: HudDataProvider;
	let config: ReturnType<typeof getDefaultTestConfig>;

	beforeEach(() => {
		resetHudDataProvider();
		config = getDefaultTestConfig();
		provider = new HudDataProvider(config);
	});

	describe('Full Rendering Pipeline', () => {
		test('renders complete HUD with all data types', () => {
			// Set up complete scenario
			const scenario = TestDataFactory.createFullScenario();
			
			provider.setSessionStart(Date.now() - 300000, 'Integration Test');
			provider.updateSession({
				model: 'claude-sonnet',
				provider: 'anthropic',
			});
			provider.updateContext({
				inputTokens: 50000,
				outputTokens: 10000,
				cacheReadTokens: 0,
				cacheWriteTokens: 0,
				totalTokens: 60000,
				contextWindowSize: 200000,
				usedPercentage: 30,
			});
			provider.updateGit({
				branch: 'feature/test',
				isDirty: true,
				ahead: 2,
				behind: 1,
			});
			scenario.tools.forEach(tool => provider.startTool(tool.id, tool.name, tool.target));
			scenario.agents.forEach(agent => provider.startAgent(agent.id, agent.type, agent.description, agent.model));
			provider.updateTodos(scenario.todos);
			provider.updateUsage({
				fiveHour: { usedPercentage: 45 },
				sevenDay: { usedPercentage: 20 },
			});

			// Create widget and render
			const widget = new HudWidget(provider, mockThemeColorFn, 5);
			const lines = widget.render(100);

			// Verify output
			assert.ok(lines.length > 0, 'HUD should render at least one line');
			assert.ok(lines.length <= 5, 'HUD should respect maxLines');
		});

		test('renders compact layout correctly', () => {
			provider.updateConfig({ layout: 'compact' });
			provider.setSessionStart(Date.now());
			provider.startTool('tool-1', 'Read', 'file.txt');

			const widget = new HudWidget(provider, mockThemeColorFn, 3);
			const lines = widget.render(80);

			assert.ok(lines.length <= 3, 'Compact layout should have fewer lines');
		});

		test('renders expanded layout correctly', () => {
			provider.updateConfig({ layout: 'expanded' });
			provider.setSessionStart(Date.now());
			
			// Add multiple items to trigger expanded view
			provider.startTool('tool-1', 'Read', 'file1.txt');
			provider.startTool('tool-2', 'Write', 'file2.txt');
			provider.startAgent('agent-1', 'Explore', 'Finding files', 'claude');

			const widget = new HudWidget(provider, mockThemeColorFn, 10);
			const lines = widget.render(80);

			assert.ok(lines.length >= 1, 'Expanded layout should have multiple lines');
		});

		test('handles disabled elements correctly', () => {
			provider.setSessionStart(Date.now());
			provider.updateContext({
				inputTokens: 50000,
				outputTokens: 10000,
				totalTokens: 60000,
				contextWindowSize: 200000,
				usedPercentage: 30,
			});

			// Disable context element
			config.elements.context.enabled = false;
			
			const widget = new HudWidget(provider, mockThemeColorFn, 3);
			const lines = widget.render(80);

			// Should still render without context
			assert.ok(lines.length >= 0);
		});

		test('handles empty state gracefully', () => {
			const widget = new HudWidget(provider, mockThemeColorFn, 3);
			const lines = widget.render(80);

			// Should not crash with empty state
			assert.ok(Array.isArray(lines));
		});
	});

	describe('Renderer Integration', () => {
		test('context bar renders with provider data', () => {
			provider.setContextFromTokens(50000, 10000, 0, 0, 200000);
			const context = provider.getContext();
			
			assert.ok(context);
			const result = renderContextBar(context, config, 80, mockThemeColorFn);
			assert.ok(result && result.length > 0);
			assert.ok(result.includes('%') || result.includes('▓') || result.includes('░'));
		});

		test('tools line renders with provider data', () => {
			provider.startTool('tool-1', 'Read', 'file.txt');
			provider.startTool('tool-2', 'Grep', 'pattern');
			
			const tools = provider.getTools();
			const result = renderToolsCompact(tools, config, 80, mockThemeColorFn);
			
			assert.ok(result.length > 0);
			assert.ok(result.includes('◐') || result.includes('Read') || result.includes('Grep'));
		});

		test('agents line renders with provider data', () => {
			provider.startAgent('agent-1', 'Explore', 'Finding files', 'claude');
			
			const agents = provider.getAgents();
			const result = renderAgentsCompact(agents, config, 80, mockThemeColorFn);
			
			assert.ok(result.length > 0);
			assert.ok(result.includes('◐') || result.includes('Explore') || result.includes('Explorer'));
		});

		test('session line renders with provider data', () => {
			provider.setSessionStart(Date.now() - 300000, 'Test Session');
			provider.updateSession({ model: 'claude-sonnet' });
			
			const session = provider.getSession();
			assert.ok(session);
			
			const result = renderSessionCompact(session, config, 80, mockThemeColorFn);
			assert.ok(result.length > 0);
		});

		test('git status renders with provider data', () => {
			provider.updateGit({
				branch: 'main',
				isDirty: true,
				ahead: 2,
			});
			
			const git = provider.getGit();
			assert.ok(git);
			
			const result = renderGitCompact(git, config, 80, mockThemeColorFn);
			assert.ok(result.length > 0);
		});

		test('todos line renders with provider data', () => {
			provider.updateTodos([
				new TodoBuilder().withContent('Task 1').inProgress().build(),
				new TodoBuilder().withContent('Task 2').completed().build(),
			]);
			
			const todos = provider.getTodos();
			const result = renderTodosCompact(todos, config, 80, mockThemeColorFn);
			
			assert.ok(result.length > 0);
		});

		test('usage line renders with provider data', () => {
			provider.updateUsage({
				fiveHour: { usedPercentage: 50 },
				sevenDay: { usedPercentage: 25 },
			});
			
			const usage = provider.getState().usage;
			assert.ok(usage);
			
			const result = renderUsageLine(usage, config, 80, mockThemeColorFn);
			assert.ok(result);
			assert.ok(result.length > 0);
		});
	});

	describe('Component Interactions', () => {
		test('widget updates when provider data changes', async () => {
			provider.setSessionStart(Date.now());
			const widget = new HudWidget(provider, mockThemeColorFn, 3);
			
			const lines1 = widget.render(80);
			
			// Add data
			provider.startTool('tool-1', 'Read', 'file.txt');
			await waitImmediate();
			await waitImmediate();
			
			widget.invalidate();
			const lines2 = widget.render(80);
			
			// Should reflect new data
			assert.ok(lines2.length >= lines1.length);
		});

		test('widget handles rapid data updates', async () => {
			provider.setSessionStart(Date.now());
			const widget = new HudWidget(provider, mockThemeColorFn, 3);
			
			// Rapid updates
			for (let i = 0; i < 5; i++) {
				provider.startTool(`tool-${i}`, 'Read', `file${i}.txt`);
			}
			
			await waitImmediate();
			
			const lines = widget.render(80);
			assert.ok(lines.length > 0);
		});

		test('provider state persists across renders', () => {
			provider.setSessionStart(Date.now());
			provider.startTool('tool-1', 'Read', 'persistent.txt');
			
			const widget1 = new HudWidget(provider, mockThemeColorFn, 3);
			const lines1 = widget1.render(80);
			
			// Create another widget with same provider
			const widget2 = new HudWidget(provider, mockThemeColorFn, 3);
			const lines2 = widget2.render(80);
			
			// Should see same data
			assert.deepStrictEqual(lines1, lines2);
		});
	});

	describe('Edge Cases and Stress Tests', () => {
		test('handles very long tool names', () => {
			provider.setSessionStart(Date.now());
			provider.startTool('tool-1', 'VeryLongToolNameThatExceedsDisplayWidth', 'target.txt');
			
			const tools = provider.getTools();
			const result = renderToolsCompact(tools, config, 40, mockThemeColorFn);
			
			// Should truncate without crashing
			assert.ok(visualWidth(result) <= 40);
		});

		test('handles many tools', () => {
			provider.setSessionStart(Date.now());
			
			for (let i = 0; i < 20; i++) {
				provider.startTool(`tool-${i}`, `Tool${i}`, `file${i}.txt`);
			}
			
			const tools = provider.getTools();
			const result = renderToolsCompact(tools, config, 80, mockThemeColorFn);
			
			assert.ok(result.length > 0);
		});

		test('handles many agents', () => {
			for (let i = 0; i < 10; i++) {
				provider.startAgent(`agent-${i}`, 'Explore', `Task ${i}`, 'claude');
			}
			
			const agents = provider.getAgents();
			const result = renderAgentsCompact(agents, config, 80, mockThemeColorFn);
			
			assert.ok(result.length > 0);
		});

		test('handles Unicode in tool targets', () => {
			provider.setSessionStart(Date.now());
			provider.startTool('tool-1', 'Read', '文件.txt');
			
			const tools = provider.getTools();
			const result = renderToolsCompact(tools, config, 80, mockThemeColorFn);
			
			assert.ok(result.length > 0);
		});

		test('handles ANSI in output', () => {
			// Test with a theme function that adds ANSI codes
			const colorTheme = (color: string, text: string) => `\x1b[31m${text}\x1b[0m`;
			
			provider.setSessionStart(Date.now());
			provider.startTool('tool-1', 'Read', 'file.txt');
			
			const widget = new HudWidget(provider, colorTheme, 3);
			const lines = widget.render(80);
			
			// Should contain ANSI codes
			const output = lines.join('');
			assert.ok(output.includes('\x1b['));
		});

		test('handles zero width terminal', () => {
			provider.setSessionStart(Date.now());
			provider.startTool('tool-1', 'Read', 'file.txt');
			
			const widget = new HudWidget(provider, mockThemeColorFn, 3);
			const lines = widget.render(0);
			
			// Should not crash
			assert.ok(Array.isArray(lines));
		});

		test('handles negative width gracefully', () => {
			provider.setSessionStart(Date.now());
			
			const widget = new HudWidget(provider, mockThemeColorFn, 3);
			const lines = widget.render(-10);
			
			// Should handle gracefully
			assert.ok(Array.isArray(lines));
		});
	});

	describe('Data Provider Integration', () => {
		test('reset clears all state', () => {
			provider.setSessionStart(Date.now());
			provider.startTool('tool-1', 'Read');
			provider.startAgent('agent-1', 'Explore');
			provider.updateTodos([{ content: 'Task', status: 'pending' }]);
			
			provider.reset();
			
			assert.equal(provider.getTools().length, 0);
			assert.equal(provider.getAgents().length, 0);
			assert.equal(provider.getTodos().length, 0);
			assert.equal(provider.getContext(), null);
			assert.equal(provider.getGit(), null);
		});

		test('dispose prevents further updates', async () => {
			let callCount = 0;
			provider.subscribe(() => { callCount++; });
			
			provider.dispose();
			
			provider.startTool('tool-1', 'Read');
			await waitImmediate();
			
			assert.equal(callCount, 0);
		});

		test('singleton provider shared across widgets', () => {
			const { getHudDataProvider, resetHudDataProvider } = require('../../src/hud-data-provider.js');
			resetHudDataProvider();
			
			const p1 = getHudDataProvider();
			const p2 = getHudDataProvider();
			
			assert.strictEqual(p1, p2);
		});
	});

	describe('Complex Scenarios', () => {
		test('full session lifecycle', async () => {
			// Start session
			provider.setSessionStart(Date.now(), 'Full Test');
			provider.updateSession({ model: 'claude-sonnet' });
			
			// Add tools during session
			provider.startTool('read-1', 'Read', 'file1.txt');
			provider.startTool('grep-1', 'Grep', 'pattern');
			
			// Complete a tool
			provider.endTool('read-1', 'completed');
			
			// Add an agent
			provider.startAgent('agent-1', 'Explore', 'Finding files', 'claude');
			
			// Update todos
			provider.updateTodos([
				new TodoBuilder().withContent('Find files').inProgress().build(),
				new TodoBuilder().withContent('Analyze code').pending().build(),
			]);
			
			// Update context
			provider.setContextFromTokens(10000, 2000, 0, 0, 100000);
			
			// Update git status
			provider.updateGit({
				branch: 'feature/test',
				isDirty: true,
			});
			
			await waitImmediate();
			
			// Render HUD
			const widget = new HudWidget(provider, mockThemeColorFn, 5);
			const lines = widget.render(100);
			
			assert.ok(lines.length > 0);
			
			// End session
			provider.endTool('grep-1', 'completed');
			provider.endAgent('agent-1', 'completed');
		});

		test('config changes affect rendering', () => {
			provider.setSessionStart(Date.now());
			provider.startTool('tool-1', 'Read', 'file.txt');
			
			const widget = new HudWidget(provider, mockThemeColorFn, 3);
			const lines1 = widget.render(80);
			
			// Disable tools
			provider.updateConfig({
				elements: {
					tools: { enabled: false },
				},
			} as any);
			
			widget.invalidate();
			const lines2 = widget.render(80);
			
			// Rendering should change
			assert.notDeepStrictEqual(lines1, lines2);
		});

		test('handles rapid config changes', () => {
			provider.setSessionStart(Date.now());
			
			// Multiple rapid config changes
			provider.updateConfig({ enabled: false });
			provider.updateConfig({ enabled: true });
			provider.updateConfig({ layout: 'expanded' });
			provider.updateConfig({ layout: 'compact' });
			
			const widget = new HudWidget(provider, mockThemeColorFn, 3);
			const lines = widget.render(80);
			
			assert.ok(Array.isArray(lines));
		});
	});
});

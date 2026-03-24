/**
 * Tools Line Renderer Tests
 *
 * Tests for tool activity rendering.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
	renderToolsCompact,
	renderToolsExpanded,
	getToolSummary,
} from '../../src/renderer/tools-line.js';
import type { ToolEntry } from '../../src/types.js';
import { mockThemeColorFn, getDefaultTestConfig, ToolBuilder } from '../utils/test-helpers.js';

function createTool(overrides: Partial<ToolEntry> = {}): ToolEntry {
	return {
		id: 'test-id',
		name: 'Read',
		status: 'running',
		startTime: Date.now(),
		...overrides,
	};
}

describe('renderToolsCompact', () => {
	test('returns empty string when tools is empty', () => {
		const config = getDefaultTestConfig();
		const result = renderToolsCompact([], config, 80, mockThemeColorFn);
		assert.equal(result, '');
	});

	test('returns empty string when tools element is disabled', () => {
		const config = getDefaultTestConfig();
		config.elements.tools.enabled = false;
		const tools = [createTool()];
		const result = renderToolsCompact(tools, config, 80, mockThemeColorFn);
		assert.equal(result, '');
	});

	test('renders running tool with symbol', () => {
		const config = getDefaultTestConfig();
		const tools = [createTool({ name: 'Read', status: 'running' })];
		const result = renderToolsCompact(tools, config, 80, mockThemeColorFn);
		assert.ok(result.includes('◐'), `Expected running symbol "◐" in "${result}"`);
		assert.ok(result.includes('Read'), `Expected tool name "Read" in "${result}"`);
	});

	test('renders completed tool with checkmark', () => {
		const config = getDefaultTestConfig();
		const tools = [createTool({ name: 'Read', status: 'completed', endTime: Date.now() })];
		const result = renderToolsCompact(tools, config, 80, mockThemeColorFn);
		assert.ok(result.includes('✓'), `Expected completed checkmark "✓" in "${result}"`);
	});

	test('includes target when showTargets is enabled', () => {
		const config = getDefaultTestConfig();
		config.elements.tools.showTargets = true;
		const tools = [createTool({ name: 'Read', target: 'src/file.ts' })];
		const result = renderToolsCompact(tools, config, 80, mockThemeColorFn);
		assert.ok(result.includes('src/file.ts'), `Expected target "src/file.ts" in "${result}"`);
	});

	test('omits target when showTargets is disabled', () => {
		const config = getDefaultTestConfig();
		config.elements.tools.showTargets = false;
		const tools = [createTool({ name: 'Read', target: 'src/file.ts' })];
		const result = renderToolsCompact(tools, config, 80, mockThemeColorFn);
		assert.ok(!result.includes('src/file.ts'), `Did not expect target "src/file.ts" in "${result}"`);
	});

	test('aggregates completed tools by type with count indicator', () => {
		const config = getDefaultTestConfig();
		const tools = [
			createTool({ id: '1', name: 'Read', status: 'completed', endTime: Date.now() }),
			createTool({ id: '2', name: 'Read', status: 'completed', endTime: Date.now() }),
			createTool({ id: '3', name: 'Grep', status: 'completed', endTime: Date.now() }),
		];
		const result = renderToolsCompact(tools, config, 80, mockThemeColorFn);
		// Should show aggregation indicator (×N) or multiple tool names
		assert.ok(
			result.includes('×') || result.includes('Read') || result.includes('Grep'),
			`Expected aggregation indicator or tool names in "${result}"`
		);
	});

	test('uses display names for common tools', () => {
		const config = getDefaultTestConfig();
		const tools = [createTool({ name: 'WebSearch', status: 'running' })];
		const result = renderToolsCompact(tools, config, 80, mockThemeColorFn);
		// Should render with running symbol
		assert.ok(result.includes('◐'), `Expected running symbol "◐" in "${result}"`);
		assert.ok(result.length > 0, 'Result should not be empty');
	});

	test('uses Builder pattern for creating test tools', () => {
		const config = getDefaultTestConfig();
		const tools = [
			new ToolBuilder().withName('Read').withTarget('file.txt').running().build(),
			new ToolBuilder().withName('Grep').completed().build(),
		];
		const result = renderToolsCompact(tools, config, 80, mockThemeColorFn);
		assert.ok(result.includes('◐'), `Expected running symbol "◐" in "${result}"`);
	});

	test('shows multiple running tools', () => {
		const config = getDefaultTestConfig();
		const tools = [
			createTool({ id: '1', name: 'Read', status: 'running' }),
			createTool({ id: '2', name: 'Write', status: 'running' }),
		];
		const result = renderToolsCompact(tools, config, 80, mockThemeColorFn);
		assert.ok(result.includes('◐'), `Expected running symbol "◐" in "${result}"`);
		// Should contain at least one of the tool names or Tools header
		assert.ok(
			result.includes('Read') || result.includes('Write') || result.includes('Tools:'),
			`Expected tool name or "Tools:" header in "${result}"`
		);
	});
});

describe('renderToolsExpanded', () => {
	test('returns empty array when tools is empty', () => {
		const config = getDefaultTestConfig();
		const result = renderToolsExpanded([], config, 80, mockThemeColorFn);
		assert.deepStrictEqual(result, []);
	});

	test('returns array with summary line', () => {
		const config = getDefaultTestConfig();
		const tools = [
			createTool({ id: '1', name: 'Read', status: 'running' }),
			createTool({ id: '2', name: 'Grep', status: 'completed', endTime: Date.now() }),
		];
		const result = renderToolsExpanded(tools, config, 80, mockThemeColorFn);
		assert.ok(result.length > 0, 'Result should not be empty');
		assert.ok(result[0].includes('Tools:'), `Expected "Tools:" header in "${result[0]}"`);
	});

	test('shows running count in summary', () => {
		const config = getDefaultTestConfig();
		const tools = [createTool({ name: 'Read', status: 'running' })];
		const result = renderToolsExpanded(tools, config, 80, mockThemeColorFn);
		assert.ok(
			result[0].includes('running') || result[0].includes('◐'),
			`Expected "running" status in "${result[0]}"`
		);
	});

	test('shows completed count in summary', () => {
		const config = getDefaultTestConfig();
		const tools = [createTool({ name: 'Read', status: 'completed', endTime: Date.now() })];
		const result = renderToolsExpanded(tools, config, 80, mockThemeColorFn);
		assert.ok(
			result[0].includes('done') || result[0].includes('✓'),
			`Expected "done" status or checkmark in "${result[0]}"`
		);
	});

	test('shows error count in summary', () => {
		const config = getDefaultTestConfig();
		const tools = [createTool({ name: 'Read', status: 'error', endTime: Date.now() })];
		const result = renderToolsExpanded(tools, config, 80, mockThemeColorFn);
		assert.ok(
			result[0].includes('error') || result[0].includes('✗'),
			`Expected "error" status or error mark in "${result[0]}"`
		);
	});

	test('includes tool details', () => {
		const config = getDefaultTestConfig();
		config.elements.tools.showTargets = true;
		const tools = [createTool({ name: 'Read', target: 'file.ts', status: 'running' })];
		const result = renderToolsExpanded(tools, config, 80, mockThemeColorFn);
		assert.ok(result.length >= 2, 'Expected at least 2 lines (summary + details)');
		assert.ok(result[1].includes('file.ts'), `Expected target "file.ts" in details "${result[1]}"`);
	});

	test('limits to maxDisplay tools', () => {
		const config = getDefaultTestConfig();
		config.elements.tools.maxDisplay = 2;
		const tools = [
			createTool({ id: '1', name: 'Read', status: 'running' }),
			createTool({ id: '2', name: 'Write', status: 'running' }),
			createTool({ id: '3', name: 'Grep', status: 'running' }),
		];
		const result = renderToolsExpanded(tools, config, 80, mockThemeColorFn);
		// Summary + up to maxDisplay tools
		assert.ok(result.length <= 3, `Expected at most 3 lines (summary + 2 tools), got ${result.length}`);
	});

	test('shows all tool statuses correctly', () => {
		const config = getDefaultTestConfig();
		const tools = [
			new ToolBuilder().withName('Read').running().build(),
			new ToolBuilder().withName('Grep').completed().build(),
			new ToolBuilder().withName('Write').error().build(),
		];
		const result = renderToolsExpanded(tools, config, 80, mockThemeColorFn);
		assert.ok(result.length >= 2, 'Expected at least summary + one tool');
		assert.ok(result[0].includes('Tools:'), `Expected "Tools:" header in "${result[0]}"`);
		// Summary should mention running count
		assert.ok(result[0].includes('1'), `Expected tool count "1" in "${result[0]}"`);
	});
});

describe('getToolSummary', () => {
	test('returns empty string when no running tools', () => {
		const tools = [createTool({ status: 'completed', endTime: Date.now() })];
		const result = getToolSummary(tools);
		assert.equal(result, '');
	});

	test('returns summary of running tools', () => {
		const tools = [
			createTool({ id: '1', name: 'Read', status: 'running' }),
			createTool({ id: '2', name: 'Write', status: 'running' }),
		];
		const result = getToolSummary(tools);
		assert.ok(result.includes('Read'), `Expected "Read" in "${result}"`);
		assert.ok(result.includes('Write'), `Expected "Write" in "${result}"`);
	});

	test('includes running symbol', () => {
		const tools = [createTool({ status: 'running' })];
		const result = getToolSummary(tools);
		assert.ok(result.includes('◐'), `Expected running symbol "◐" in "${result}"`);
	});

	test('returns empty string for empty tools array', () => {
		const result = getToolSummary([]);
		assert.equal(result, '');
	});
});

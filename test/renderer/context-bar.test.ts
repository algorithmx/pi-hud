/**
 * Context Bar Renderer Tests
 *
 * Tests for context usage bar rendering.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
	renderContextBar,
	renderContextCompact,
	renderContextExpanded,
} from '../../src/renderer/context-bar.js';
import { mockThemeColorFn, getDefaultTestConfig, getTestContextUsage } from '../utils/test-helpers.js';
import type { ContextDisplayMode } from '../../src/types.js';

describe('renderContextBar', () => {
	test('returns empty string when context is null', () => {
		const config = getDefaultTestConfig();
		const result = renderContextBar(null, config, 80, mockThemeColorFn);
		assert.equal(result, '');
	});

	test('returns empty string when context element is disabled', () => {
		const config = getDefaultTestConfig();
		config.elements.context.enabled = false;
		const context = getTestContextUsage();
		const result = renderContextBar(context, config, 80, mockThemeColorFn);
		assert.equal(result, '');
	});

	test('renders percentage by default', () => {
		const config = getDefaultTestConfig();
		const context = getTestContextUsage({ usedPercentage: 45 });
		const result = renderContextBar(context, config, 80, mockThemeColorFn);
		assert.ok(result.includes('45%'));
	});

	test('renders tokens in tokens mode', () => {
		const config = getDefaultTestConfig();
		(config.elements.context.displayMode as ContextDisplayMode) = 'tokens';
		const context = getTestContextUsage({ inputTokens: 50000, contextWindowSize: 200000 });
		const result = renderContextBar(context, config, 80, mockThemeColorFn);
		assert.ok(result.includes('50.0K') || result.includes('200.0K'));
	});

	test('renders remaining in remaining mode', () => {
		const config = getDefaultTestConfig();
		(config.elements.context.displayMode as ContextDisplayMode) = 'remaining';
		const context = getTestContextUsage({ usedPercentage: 60 });
		const result = renderContextBar(context, config, 80, mockThemeColorFn);
		assert.ok(result.includes('40% remaining'));
	});

	test('renders both in both mode', () => {
		const config = getDefaultTestConfig();
		(config.elements.context.displayMode as ContextDisplayMode) = 'both';
		const context = getTestContextUsage({ usedPercentage: 50, inputTokens: 100000, contextWindowSize: 200000 });
		const result = renderContextBar(context, config, 80, mockThemeColorFn);
		assert.ok(result.includes('50%'));
		assert.ok(result.includes('100.0K'));
	});

	test('includes bar when showBar is enabled', () => {
		const config = getDefaultTestConfig();
		config.elements.context.showBar = true;
		const context = getTestContextUsage();
		const result = renderContextBar(context, config, 80, mockThemeColorFn);
		// Should contain block characters
		assert.ok(result.includes('█') || result.includes('░'));
	});

	test('omits bar when showBar is disabled', () => {
		const config = getDefaultTestConfig();
		config.elements.context.showBar = false;
		const context = getTestContextUsage();
		const result = renderContextBar(context, config, 80, mockThemeColorFn);
		assert.ok(!result.includes('█'));
		assert.ok(!result.includes('░'));
	});

	test('adds token breakdown at high context (>=85%)', () => {
		const config = getDefaultTestConfig();
		const context = getTestContextUsage({
			usedPercentage: 90,
			inputTokens: 180000,
			cacheReadTokens: 5000,
			cacheWriteTokens: 3000,
		});
		const result = renderContextBar(context, config, 100, mockThemeColorFn);
		assert.ok(result.includes('in:') || result.includes('cache:'));
	});

	test('omits token breakdown below 85%', () => {
		const config = getDefaultTestConfig();
		const context = getTestContextUsage({ usedPercentage: 80 });
		const result = renderContextBar(context, config, 100, mockThemeColorFn);
		assert.ok(!result.includes('in:'));
		assert.ok(!result.includes('cache:'));
	});
});

describe('renderContextCompact', () => {
	test('returns empty string when context is null', () => {
		const config = getDefaultTestConfig();
		const result = renderContextCompact(null, config, 80, mockThemeColorFn);
		assert.equal(result, '');
	});

	test('truncates to width', () => {
		const config = getDefaultTestConfig();
		(config.elements.context.displayMode as ContextDisplayMode) = 'both';
		const context = getTestContextUsage({
			usedPercentage: 50,
			inputTokens: 100000,
			contextWindowSize: 200000,
		});
		const result = renderContextCompact(context, config, 20, mockThemeColorFn);
		// Result should fit within width (allowing for ANSI codes)
		assert.ok(result.length <= 50); // Conservative check
	});
});

describe('renderContextExpanded', () => {
	test('returns empty array when context is null', () => {
		const config = getDefaultTestConfig();
		const result = renderContextExpanded(null, config, 80, mockThemeColorFn);
		assert.deepStrictEqual(result, []);
	});

	test('returns array with context line', () => {
		const config = getDefaultTestConfig();
		const context = getTestContextUsage({ usedPercentage: 45 });
		const result = renderContextExpanded(context, config, 80, mockThemeColorFn);
		assert.ok(Array.isArray(result));
		assert.ok(result.length > 0);
		assert.ok(result[0].includes('Context:'));
	});

	test('includes details in both mode', () => {
		const config = getDefaultTestConfig();
		(config.elements.context.displayMode as ContextDisplayMode) = 'both';
		const context = getTestContextUsage();
		const result = renderContextExpanded(context, config, 80, mockThemeColorFn);
		assert.ok(result.length >= 2);
		// Second line should have details
		assert.ok(result[1].includes('Input:') || result[1].includes('Output:'));
	});

	test('includes cache details when cache is used', () => {
		const config = getDefaultTestConfig();
		(config.elements.context.displayMode as ContextDisplayMode) = 'tokens';
		const context = getTestContextUsage({
			cacheReadTokens: 10000,
			cacheWriteTokens: 5000,
		});
		const result = renderContextExpanded(context, config, 80, mockThemeColorFn);
		const combined = result.join(' ');
		assert.ok(combined.includes('Cache read:') || combined.includes('cache:'));
	});
});

/**
 * Usage Line Renderer Tests
 *
 * Tests for rate limit usage rendering.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
	renderUsageLine,
	renderUsageCompact,
	isLimitReached,
} from '../../src/renderer/usage-line.js';
import type { UsageData } from '../../src/types.js';
import { mockThemeColorFn, getDefaultTestConfig } from '../utils/test-helpers.js';

function createUsage(overrides: Partial<UsageData> = {}): UsageData {
	return {
		fiveHour: { usedPercentage: 30 },
		sevenDay: { usedPercentage: 10 },
		...overrides,
	};
}

describe('isLimitReached', () => {
	test('returns false when no limit is reached', () => {
		const usage = createUsage();
		assert.equal(isLimitReached(usage), false);
	});

	test('returns true when five hour limit is 100%', () => {
		const usage = createUsage({ fiveHour: { usedPercentage: 100 } });
		assert.equal(isLimitReached(usage), true);
	});

	test('returns true when seven day limit is 100%', () => {
		const usage = createUsage({ sevenDay: { usedPercentage: 100 } });
		assert.equal(isLimitReached(usage), true);
	});

	test('returns true when both limits are 100%', () => {
		const usage = createUsage({
			fiveHour: { usedPercentage: 100 },
			sevenDay: { usedPercentage: 100 },
		});
		assert.equal(isLimitReached(usage), true);
	});
});

describe('renderUsageLine', () => {
	test('returns null when usage element is disabled', () => {
		const config = getDefaultTestConfig();
		config.elements.usage.enabled = false;
		const usage = createUsage();
		const result = renderUsageLine(usage, config, 80, mockThemeColorFn);
		assert.equal(result, null);
	});

	test('returns null when usage is null', () => {
		const config = getDefaultTestConfig();
		const result = renderUsageLine(null, config, 80, mockThemeColorFn);
		assert.equal(result, null);
	});

	test('returns null when no usage data', () => {
		const config = getDefaultTestConfig();
		const usage = {} as UsageData;
		const result = renderUsageLine(usage, config, 80, mockThemeColorFn);
		assert.equal(result, null);
	});

	test('returns null when below threshold', () => {
		const config = getDefaultTestConfig();
		config.elements.usage.threshold = 50;
		const usage = createUsage({ fiveHour: { usedPercentage: 30 } });
		const result = renderUsageLine(usage, config, 80, mockThemeColorFn);
		assert.equal(result, null);
	});

	test('renders warning when limit is reached', () => {
		const config = getDefaultTestConfig();
		const usage = createUsage({ fiveHour: { usedPercentage: 100 } });
		const result = renderUsageLine(usage, config, 80, mockThemeColorFn);
		assert.ok(result);
		assert.ok(result.includes('Limit reached'));
	});

	test('renders five hour usage when above threshold', () => {
		const config = getDefaultTestConfig();
		config.elements.usage.threshold = 0;
		const usage = createUsage({ fiveHour: { usedPercentage: 65 } });
		const result = renderUsageLine(usage, config, 80, mockThemeColorFn);
		assert.ok(result);
		assert.ok(result.includes('5h'));
	});

	test('renders seven day usage when high enough', () => {
		const config = getDefaultTestConfig();
		const usage = createUsage({
			fiveHour: { usedPercentage: 30 },
			sevenDay: { usedPercentage: 85 },
		});
		const result = renderUsageLine(usage, config, 80, mockThemeColorFn);
		assert.ok(result);
		assert.ok(result.includes('7d'));
	});

	test('includes bar when showBars is enabled', () => {
		const config = getDefaultTestConfig();
		config.elements.usage.showBars = true;
		const usage = createUsage({ fiveHour: { usedPercentage: 50 } });
		const result = renderUsageLine(usage, config, 80, mockThemeColorFn);
		assert.ok(result);
		assert.ok(result.includes('█') || result.includes('░'));
	});

	test('includes reset time when enabled and available', () => {
		const config = getDefaultTestConfig();
		config.elements.usage.showResetTime = true;
		const future = Date.now() + 2 * 60 * 60 * 1000; // 2 hours from now
		const usage = createUsage({
			fiveHour: { usedPercentage: 50, resetTime: future },
		});
		const result = renderUsageLine(usage, config, 80, mockThemeColorFn);
		assert.ok(result);
		assert.ok(result.includes('resets'));
	});
});

describe('renderUsageCompact', () => {
	test('returns null when usage element is disabled', () => {
		const config = getDefaultTestConfig();
		config.elements.usage.enabled = false;
		const usage = createUsage();
		const result = renderUsageCompact(usage, config, 80, mockThemeColorFn);
		assert.equal(result, null);
	});

	test('returns null when usage is null', () => {
		const config = getDefaultTestConfig();
		const result = renderUsageCompact(null, config, 80, mockThemeColorFn);
		assert.equal(result, null);
	});

	test('returns null when below threshold', () => {
		const config = getDefaultTestConfig();
		config.elements.usage.threshold = 50;
		const usage = createUsage({ fiveHour: { usedPercentage: 30 } });
		const result = renderUsageCompact(usage, config, 80, mockThemeColorFn);
		assert.equal(result, null);
	});

	test('renders compact warning when limit is reached', () => {
		const config = getDefaultTestConfig();
		const usage = createUsage({ fiveHour: { usedPercentage: 100 } });
		const result = renderUsageCompact(usage, config, 80, mockThemeColorFn);
		assert.ok(result);
		assert.ok(result.includes('Limit'));
	});

	test('renders max percentage', () => {
		const config = getDefaultTestConfig();
		const usage = createUsage({
			fiveHour: { usedPercentage: 65 },
			sevenDay: { usedPercentage: 45 },
		});
		const result = renderUsageCompact(usage, config, 80, mockThemeColorFn);
		assert.ok(result);
		assert.ok(result.includes('65%'));
	});
});

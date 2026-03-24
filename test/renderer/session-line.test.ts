/**
 * Session Line Renderer Tests
 *
 * Tests for session info rendering.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
	renderSessionCompact,
	renderSessionExpanded,
	getSessionSummary,
} from '../../src/renderer/session-line.js';
import type { SessionInfo } from '../../src/types.js';
import { mockThemeColorFn, getDefaultTestConfig } from '../utils/test-helpers.js';

function createSession(overrides: Partial<SessionInfo> = {}): SessionInfo {
	return {
		startTime: Date.now() - 60000, // 1 minute ago
		duration: 60000,
		...overrides,
	};
}

describe('renderSessionCompact', () => {
	test('returns empty string when session is null', () => {
		const config = getDefaultTestConfig();
		const result = renderSessionCompact(null, config, 80, mockThemeColorFn);
		assert.equal(result, '');
	});

	test('returns empty string when session element is disabled', () => {
		const config = getDefaultTestConfig();
		config.elements.session.enabled = false;
		const session = createSession();
		const result = renderSessionCompact(session, config, 80, mockThemeColorFn);
		assert.equal(result, '');
	});

	test('renders model name', () => {
		const config = getDefaultTestConfig();
		const session = createSession({ model: 'claude-sonnet-4-6' });
		const result = renderSessionCompact(session, config, 80, mockThemeColorFn);
		assert.ok(result.includes('Sonnet') || result.includes('claude'));
	});

	test('renders duration when enabled', () => {
		const config = getDefaultTestConfig();
		config.elements.session.showDuration = true;
		const session = createSession({ duration: 5 * 60 * 1000 }); // 5 minutes
		const result = renderSessionCompact(session, config, 80, mockThemeColorFn);
		assert.ok(result.includes('5m'));
	});

	test('omits duration when disabled', () => {
		const config = getDefaultTestConfig();
		config.elements.session.showDuration = false;
		const session = createSession({ duration: 5 * 60 * 1000 });
		const result = renderSessionCompact(session, config, 80, mockThemeColorFn);
		assert.ok(!result.includes('5m'));
	});

	test('renders output speed when enabled', () => {
		const config = getDefaultTestConfig();
		config.elements.session.showSpeed = true;
		const session = createSession({ outputSpeed: 45 });
		const result = renderSessionCompact(session, config, 80, mockThemeColorFn);
		assert.ok(result.includes('tok/s'));
	});

	test('omits speed when disabled', () => {
		const config = getDefaultTestConfig();
		config.elements.session.showSpeed = false;
		const session = createSession({ outputSpeed: 45 });
		const result = renderSessionCompact(session, config, 80, mockThemeColorFn);
		assert.ok(!result.includes('tok/s'));
	});

	test('renders session name when provided', () => {
		const config = getDefaultTestConfig();
		const session = createSession({ name: 'My Session' });
		const result = renderSessionCompact(session, config, 80, mockThemeColorFn);
		assert.ok(result.includes('My Session'));
	});

	test('truncates long session names', () => {
		const config = getDefaultTestConfig();
		const session = createSession({ name: 'A very long session name that exceeds limits' });
		const result = renderSessionCompact(session, config, 40, mockThemeColorFn);
		assert.ok(!result.includes('A very long session name that exceeds limits'));
	});

	test('includes provider prefix for non-anthropic providers', () => {
		const config = getDefaultTestConfig();
		const session = createSession({ model: 'gpt-4', provider: 'openai' });
		const result = renderSessionCompact(session, config, 80, mockThemeColorFn);
		assert.ok(result.includes('O:') || result.includes('GPT'));
	});
});

describe('renderSessionExpanded', () => {
	test('returns empty array when session is null', () => {
		const config = getDefaultTestConfig();
		const result = renderSessionExpanded(null, config, 80, mockThemeColorFn);
		assert.deepStrictEqual(result, []);
	});

	test('returns array with session line', () => {
		const config = getDefaultTestConfig();
		const session = createSession();
		const result = renderSessionExpanded(session, config, 80, mockThemeColorFn);
		assert.ok(result.length > 0);
		assert.ok(result[0].includes('Session'));
	});

	test('includes session name when provided', () => {
		const config = getDefaultTestConfig();
		const session = createSession({ name: 'Test Session' });
		const result = renderSessionExpanded(session, config, 80, mockThemeColorFn);
		assert.ok(result[0].includes('Test Session'));
	});

	test('includes duration when enabled', () => {
		const config = getDefaultTestConfig();
		config.elements.session.showDuration = true;
		const session = createSession({ duration: 10 * 60 * 1000 });
		const result = renderSessionExpanded(session, config, 80, mockThemeColorFn);
		assert.ok(result[0].includes('10m'));
	});

	test('includes model info', () => {
		const config = getDefaultTestConfig();
		const session = createSession({ model: 'claude-opus-4-6' });
		const result = renderSessionExpanded(session, config, 80, mockThemeColorFn);
		// Should have model line
		const modelLine = result.find(line => line.includes('Model:'));
		assert.ok(modelLine);
		assert.ok(modelLine.includes('Opus') || modelLine.includes('claude'));
	});

	test('includes thinking level when provided', () => {
		const config = getDefaultTestConfig();
		const session = createSession({ model: 'claude-opus', thinkingLevel: 'extended' });
		const result = renderSessionExpanded(session, config, 80, mockThemeColorFn);
		const modelLine = result.find(line => line.includes('Model:'));
		assert.ok(modelLine?.includes('extended'));
	});

	test('includes output speed when enabled', () => {
		const config = getDefaultTestConfig();
		config.elements.session.showSpeed = true;
		const session = createSession({ outputSpeed: 50 });
		const result = renderSessionExpanded(session, config, 80, mockThemeColorFn);
		const speedLine = result.find(line => line.includes('Speed:'));
		assert.ok(speedLine);
		assert.ok(speedLine.includes('50'));
	});
});

describe('getSessionSummary', () => {
	test('returns empty string when session is null', () => {
		const result = getSessionSummary(null);
		assert.equal(result, '');
	});

	test('returns duration only when no model', () => {
		const session = createSession({ model: undefined, duration: 5 * 60 * 1000 });
		const result = getSessionSummary(session);
		assert.equal(result, '5m');
	});

	test('includes model and duration', () => {
		const session = createSession({ model: 'claude-sonnet', duration: 5 * 60 * 1000 });
		const result = getSessionSummary(session);
		assert.ok(result.includes('5m'));
	});
});

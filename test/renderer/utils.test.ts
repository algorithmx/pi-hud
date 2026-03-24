/**
 * Renderer Utilities Tests
 *
 * Tests for ANSI handling, Unicode width calculation, and formatting utilities.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
	visualWidth,
	truncateToWidth,
	renderBar,
	formatDuration,
	formatElapsed,
	formatNumber,
	formatTokens,
	colorize,
	ANSI,
	SYMBOLS,
} from '../../src/renderer/utils.js';
import { UnicodeTestStrings } from '../utils/test-helpers.js';

describe('visualWidth', () => {
	test('returns 0 for empty string', () => {
		assert.equal(visualWidth(''), 0);
	});

	test('calculates width for ASCII characters', () => {
		assert.equal(visualWidth('hello'), 5);
		assert.equal(visualWidth('Hello, World!'), 13);
	});

	test('calculates width for CJK characters (width 2)', () => {
		assert.equal(visualWidth('你好'), 4);
		assert.equal(visualWidth('日本語'), 6);
	});

	test('calculates width for emoji (width 2)', () => {
		assert.equal(visualWidth('🙂'), 2);
		assert.equal(visualWidth('👍'), 2);
		assert.equal(visualWidth('🎉'), 2);
	});

	test('ignores ANSI escape codes in width calculation', () => {
		assert.equal(visualWidth('\x1b[31mhello\x1b[0m'), 5);
		assert.equal(visualWidth('\x1b[1;31;40mtest\x1b[0m'), 4);
	});

	test('handles mixed ASCII and CJK', () => {
		assert.equal(visualWidth('Hello世界'), 9); // 5 + 4
	});

	test('handles mixed content with ANSI codes', () => {
		assert.equal(visualWidth('\x1b[32mHello\x1b[0m世界'), 9);
	});

	test('handles complex emoji (ZWJ sequences)', () => {
		// Family emoji are typically width 2
		assert.equal(visualWidth('👨‍👩‍👧‍👦'), 2);
	});

	test('handles combining characters', () => {
		// café as single codepoint vs combining
		assert.equal(visualWidth('café'), 4);
		assert.equal(visualWidth('cafe\u0301'), 4); // é as e + combining acute
	});

	test('handles various ZWJ emoji sequences', () => {
		// Couple with heart
		assert.equal(visualWidth('👩‍❤️‍👨'), 2);
		// Person with laptop
		assert.equal(visualWidth('👨‍💻'), 2);
		// Flag (regional indicators)
		assert.equal(visualWidth('🇺🇸'), 2);
	});

	test('handles emoji with skin tone modifiers', () => {
		// Emoji with skin tone modifier ( Fitzpatrick scale)
		assert.equal(visualWidth('👍🏽'), 2);
		assert.equal(visualWidth('👋🏿'), 2);
	});

	test('handles RTL text', () => {
		// Arabic text
		assert.equal(visualWidth('مرحبا'), 5);
	});

	test('handles mixed complex content', () => {
		// Mixed: ASCII + emoji + CJK + ANSI
		const mixed = UnicodeTestStrings.mixed;
		// Hello (5) + space (1) + emoji (2) + space (1) + CJK (4) = 13
		assert.equal(visualWidth(mixed), 13);
	});

	test('handles ANSI + Unicode mixed', () => {
		const str = UnicodeTestStrings.ansiUnicode;
		// ANSI codes should be ignored: Hello (5) + space (1) + CJK (4) = 10
		assert.equal(visualWidth(str), 10);
	});

	test('handles ANSI + Emoji mixed', () => {
		const str = UnicodeTestStrings.ansiEmoji;
		// ANSI codes ignored: emoji (2) + space (1) + Party (5) = 8
		assert.equal(visualWidth(str), 8);
	});

	test('handles control characters', () => {
		// Control characters should have width 0
		assert.equal(visualWidth('hello\x00world'), 10);
		assert.equal(visualWidth('test\x1F'), 4);
	});

	test('handles tab characters', () => {
		// Tab is typically width 1 in our implementation
		assert.equal(visualWidth('hello\tworld'), 11);
	});

	test('handles newline characters', () => {
		// Newline is typically width 1 in our implementation
		assert.equal(visualWidth('hello\nworld'), 11);
	});

	test('handles string with only ANSI codes', () => {
		assert.equal(visualWidth('\x1b[31m\x1b[0m'), 0);
		assert.equal(visualWidth('\x1b[1;32;40m'), 0);
	});

	test('handles deeply nested ANSI codes', () => {
		const str = UnicodeTestStrings.ansiNested;
		// outer (5) + space (1) + nested (6) + space (1) + outer (5) = 18
		assert.equal(visualWidth(str), 18);
	});
});

describe('truncateToWidth', () => {
	test('returns original string if it fits', () => {
		const result = truncateToWidth('hello', 10);
		assert.equal(result, 'hello');
	});

	test('truncates string that exceeds width', () => {
		const result = truncateToWidth('hello world', 8);
		assert.equal(stripAnsi(result), 'hello w…');
	});

	test('handles truncation of CJK characters', () => {
		const result = truncateToWidth('你好世界', 6);
		assert.equal(stripAnsi(result), '你好…');
	});

	test('preserves ANSI codes when truncating', () => {
		const text = '\x1b[31mhello world\x1b[0m';
		const result = truncateToWidth(text, 8);
		assert.ok(result.includes('\x1b[31m'));
		assert.ok(result.includes('\x1b[0m'));
	});

	test('uses custom suffix when provided', () => {
		const result = truncateToWidth('hello world', 8, '...');
		assert.equal(stripAnsi(result), 'hello...');
	});

	test('handles very narrow widths gracefully', () => {
		const result = truncateToWidth('hello', 1);
		assert.ok(visualWidth(result) <= 1);
	});

	test('handles width of 2 with wide ellipsis', () => {
		const result = truncateToWidth('abcdef', 2, '🙂');
		// Should either be empty or just the ellipsis
		assert.ok(visualWidth(result) <= 2);
	});

	test('returns empty string for width 0', () => {
		const result = truncateToWidth('hello', 0);
		assert.equal(result, '');
	});

	test('handles truncation in the middle of ANSI codes', () => {
		const text = '\x1b[31mhello\x1b[32m world\x1b[0m';
		const result = truncateToWidth(text, 8);
		// Should preserve opening ANSI code and add reset at end
		assert.ok(result.includes('\x1b[31m'));
		assert.ok(result.endsWith('\x1b[0m'));
	});

	test('handles truncation of emoji', () => {
		const result = truncateToWidth('Hello 🙂 World', 8);
		// Should handle the wide emoji properly
		assert.ok(visualWidth(result) <= 8);
	});

	test('handles truncation of CJK at width boundary', () => {
		// CJK char at position 5-6, truncating at width 5
		const result = truncateToWidth('Hello世界', 5);
		// Should truncate before the CJK character since it's width 2
		const width = visualWidth(stripAnsi(result));
		assert.ok(width <= 5, `Expected width <= 5, got ${width}`);
	});

	test('handles complex emoji with ZWJ', () => {
		const result = truncateToWidth('👨‍👩‍👧‍👦 family', 5);
		// Should handle the ZWJ sequence as a single unit
		assert.ok(visualWidth(result) <= 5);
	});

	test('handles multiple ANSI codes', () => {
		const text = '\x1b[31mred\x1b[0m\x1b[32mgreen\x1b[0m\x1b[34mblue\x1b[0m';
		const result = truncateToWidth(text, 10);
		assert.ok(visualWidth(stripAnsi(result)) <= 10);
		assert.ok(result.endsWith('\x1b[0m'));
	});
});

describe('renderBar', () => {
	test('renders full bar at 100%', () => {
		const result = renderBar(100, 10);
		assert.equal(result, '██████████');
	});

	test('renders empty bar at 0%', () => {
		const result = renderBar(0, 10);
		assert.equal(result, '░░░░░░░░░░');
	});

	test('renders partial bar correctly', () => {
		const result = renderBar(50, 10);
		assert.equal(result, '█████░░░░░');
	});

	test('uses custom characters when provided', () => {
		const result = renderBar(50, 10, '=', '-');
		assert.equal(result, '=====-----');
	});

	test('handles width of 1', () => {
		assert.equal(renderBar(0, 1), '░');
		assert.equal(renderBar(50, 1), '█');
		assert.equal(renderBar(100, 1), '█');
	});

	test('handles percentage rounding', () => {
		// 25% of 10 = 2.5, should round to 3
		const result = renderBar(25, 10);
		const filled = result.replace(/░/g, '').length;
		assert.equal(filled, 3);
	});

	test('handles edge percentages', () => {
		assert.equal(renderBar(1, 10), '░░░░░░░░░░'); // Rounds to 0
		assert.equal(renderBar(99, 10), '██████████'); // Rounds to 10
	});
});

describe('formatDuration', () => {
	test('formats < 1 minute as "<1m"', () => {
		assert.equal(formatDuration(0), '<1m');
		assert.equal(formatDuration(30 * 1000), '<1m');
		assert.equal(formatDuration(59 * 1000), '<1m');
	});

	test('formats minutes correctly', () => {
		assert.equal(formatDuration(60 * 1000), '1m');
		assert.equal(formatDuration(5 * 60 * 1000), '5m');
		assert.equal(formatDuration(59 * 60 * 1000), '59m');
	});

	test('formats hours correctly', () => {
		assert.equal(formatDuration(60 * 60 * 1000), '1h');
		assert.equal(formatDuration(2 * 60 * 60 * 1000), '2h');
	});

	test('formats hours with remaining minutes', () => {
		assert.equal(formatDuration(90 * 60 * 1000), '1h 30m');
		assert.equal(formatDuration(150 * 60 * 1000), '2h 30m');
	});

	test('formats exactly 1 hour', () => {
		assert.equal(formatDuration(60 * 60 * 1000), '1h');
	});

	test('formats exactly 24 hours', () => {
		assert.equal(formatDuration(24 * 60 * 60 * 1000), '24h');
	});
});

describe('formatElapsed', () => {
	test('formats < 1 second as "<1s"', () => {
		assert.equal(formatElapsed(0), '<1s');
		assert.equal(formatElapsed(500), '<1s');
	});

	test('formats seconds correctly', () => {
		assert.equal(formatElapsed(30 * 1000), '30s');
		assert.equal(formatElapsed(59 * 1000), '59s');
	});

	test('formats minutes with remaining seconds', () => {
		assert.equal(formatElapsed(90 * 1000), '1m 30s');
		assert.equal(formatElapsed(5 * 60 * 1000), '5m');
	});

	test('formats hours correctly', () => {
		assert.equal(formatElapsed(60 * 60 * 1000), '1h');
		assert.equal(formatElapsed(90 * 60 * 1000), '1h 30m');
	});

	test('formats exactly 1 minute', () => {
		assert.equal(formatElapsed(60 * 1000), '1m');
	});

	test('formats exactly 1 hour', () => {
		assert.equal(formatElapsed(60 * 60 * 1000), '1h');
	});
});

describe('formatNumber', () => {
	test('formats small numbers as-is', () => {
		assert.equal(formatNumber(0), '0');
		assert.equal(formatNumber(42), '42');
		assert.equal(formatNumber(999), '999');
	});

	test('formats thousands with K suffix', () => {
		assert.equal(formatNumber(1000), '1.0K');
		assert.equal(formatNumber(1500), '1.5K');
		assert.equal(formatNumber(999999), '1000.0K');
	});

	test('formats millions with M suffix', () => {
		assert.equal(formatNumber(1000000), '1.0M');
		assert.equal(formatNumber(2500000), '2.5M');
	});

	test('formats billions with M suffix (no B suffix)', () => {
		assert.equal(formatNumber(1000000000), '1000.0M');
	});
});

describe('formatTokens', () => {
	test('delegates to formatNumber', () => {
		assert.equal(formatTokens(500), '500');
		assert.equal(formatTokens(5000), '5.0K');
		assert.equal(formatTokens(5000000), '5.0M');
	});
});

describe('colorize', () => {
	test('applies ANSI color code', () => {
		const result = colorize('hello', ANSI.red);
		assert.equal(result, '\x1b[31mhello\x1b[0m');
	});

	test('always ends with reset code', () => {
		const result = colorize('test', ANSI.green);
		assert.ok(result.endsWith('\x1b[0m'));
	});

	test('handles empty string', () => {
		const result = colorize('', ANSI.blue);
		assert.equal(result, '\x1b[34m\x1b[0m');
	});

	test('handles string with existing ANSI codes', () => {
		const result = colorize('\x1b[31mred\x1b[0m', ANSI.green);
		assert.ok(result.endsWith('\x1b[0m'));
	});
});

describe('SYMBOLS', () => {
	test('has expected status symbols', () => {
		assert.equal(SYMBOLS.running, '◐');
		assert.equal(SYMBOLS.completed, '✓');
		assert.equal(SYMBOLS.error, '✗');
		assert.equal(SYMBOLS.pending, '○');
	});

	test('has expected git symbols', () => {
		assert.equal(SYMBOLS.branch, '⑂');
		assert.equal(SYMBOLS.dirty, '*');
		assert.equal(SYMBOLS.ahead, '↑');
		assert.equal(SYMBOLS.behind, '↓');
	});

	test('has expected separator symbols', () => {
		assert.equal(SYMBOLS.bullet, '•');
		assert.equal(SYMBOLS.separator, '│');
		assert.equal(SYMBOLS.arrow, '→');
	});

	test('status symbols have correct width', () => {
		assert.equal(visualWidth(SYMBOLS.running), 1);
		assert.equal(visualWidth(SYMBOLS.completed), 1);
		assert.equal(visualWidth(SYMBOLS.error), 1);
		assert.equal(visualWidth(SYMBOLS.pending), 1);
	});
});

// ============================================================================
// Edge Case Tests for Complex Scenarios
// ============================================================================

describe('edge cases - combined ANSI and Unicode', () => {
	test('handles ANSI colored CJK text', () => {
		const text = '\x1b[31m你好\x1b[0m世界';
		assert.equal(visualWidth(text), 6); // 4 (CJK) + 2 (CJK)
	});

	test('truncates ANSI colored CJK correctly', () => {
		const text = '\x1b[31m你好世界\x1b[0m';
		const result = truncateToWidth(text, 4);
		assert.equal(visualWidth(stripAnsi(result)), 3); // One CJK char + ellipsis
	});

	test('handles multiple consecutive ANSI codes', () => {
		const text = '\x1b[1m\x1b[31m\x1b[40mbold red bg\x1b[0m';
		assert.equal(visualWidth(text), 11);
	});

	test('handles ANSI 256 color codes', () => {
		const text = '\x1b[38;5;196mred\x1b[0m';
		assert.equal(visualWidth(text), 3);
	});

	test('handles ANSI true color codes', () => {
		const text = '\x1b[38;2;255;0;0mred\x1b[0m';
		assert.equal(visualWidth(text), 3);
	});

	test('handles cursor movement ANSI codes', () => {
		// Cursor movement codes should be ignored
		const text = '\x1b[2Chello';
		assert.equal(visualWidth(text), 5);
	});

	test('handles OSC hyperlink codes', () => {
		// Hyperlink ANSI codes (OSC 8)
		const text = '\x1b]8;;https://example.com\x1b\\link\x1b]8;;\x1b\\';
		// The text content is just "link"
		assert.ok(visualWidth(text) >= 4);
	});
});

function stripAnsi(str: string): string {
	// eslint-disable-next-line no-control-regex
	return str.replace(/\x1b\[[0-9;]*m/g, '');
}

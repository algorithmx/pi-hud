"use strict";
/**
 * Renderer Utilities Tests
 *
 * Tests for ANSI handling, Unicode width calculation, and formatting utilities.
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const utils_js_1 = require("../../src/renderer/utils.js");
(0, node_test_1.describe)('visualWidth', () => {
    (0, node_test_1.test)('returns 0 for empty string', () => {
        strict_1.default.equal((0, utils_js_1.visualWidth)(''), 0);
    });
    (0, node_test_1.test)('calculates width for ASCII characters', () => {
        strict_1.default.equal((0, utils_js_1.visualWidth)('hello'), 5);
        strict_1.default.equal((0, utils_js_1.visualWidth)('Hello, World!'), 13);
    });
    (0, node_test_1.test)('calculates width for CJK characters (width 2)', () => {
        strict_1.default.equal((0, utils_js_1.visualWidth)('你好'), 4);
        strict_1.default.equal((0, utils_js_1.visualWidth)('日本語'), 6);
    });
    (0, node_test_1.test)('calculates width for emoji (width 2)', () => {
        strict_1.default.equal((0, utils_js_1.visualWidth)('🙂'), 2);
        strict_1.default.equal((0, utils_js_1.visualWidth)('👍'), 2);
        strict_1.default.equal((0, utils_js_1.visualWidth)('🎉'), 2);
    });
    (0, node_test_1.test)('ignores ANSI escape codes in width calculation', () => {
        strict_1.default.equal((0, utils_js_1.visualWidth)('\x1b[31mhello\x1b[0m'), 5);
        strict_1.default.equal((0, utils_js_1.visualWidth)('\x1b[1;31;40mtest\x1b[0m'), 4);
    });
    (0, node_test_1.test)('handles mixed ASCII and CJK', () => {
        strict_1.default.equal((0, utils_js_1.visualWidth)('Hello世界'), 9); // 5 + 4
    });
    (0, node_test_1.test)('handles mixed content with ANSI codes', () => {
        strict_1.default.equal((0, utils_js_1.visualWidth)('\x1b[32mHello\x1b[0m世界'), 9);
    });
    (0, node_test_1.test)('handles complex emoji (ZWJ sequences)', () => {
        // Family emoji are typically width 2
        strict_1.default.equal((0, utils_js_1.visualWidth)('👨‍👩‍👧‍👦'), 2);
    });
});
(0, node_test_1.describe)('truncateToWidth', () => {
    (0, node_test_1.test)('returns original string if it fits', () => {
        const result = (0, utils_js_1.truncateToWidth)('hello', 10);
        strict_1.default.equal(result, 'hello');
    });
    (0, node_test_1.test)('truncates string that exceeds width', () => {
        const result = (0, utils_js_1.truncateToWidth)('hello world', 8);
        strict_1.default.equal(stripAnsi(result), 'hello w…');
    });
    (0, node_test_1.test)('handles truncation of CJK characters', () => {
        const result = (0, utils_js_1.truncateToWidth)('你好世界', 6);
        strict_1.default.equal(stripAnsi(result), '你好…');
    });
    (0, node_test_1.test)('preserves ANSI codes when truncating', () => {
        const text = '\x1b[31mhello world\x1b[0m';
        const result = (0, utils_js_1.truncateToWidth)(text, 8);
        strict_1.default.ok(result.includes('\x1b[31m'));
        strict_1.default.ok(result.includes('\x1b[0m'));
    });
    (0, node_test_1.test)('uses custom suffix when provided', () => {
        const result = (0, utils_js_1.truncateToWidth)('hello world', 8, '...');
        strict_1.default.equal(stripAnsi(result), 'hello...');
    });
    (0, node_test_1.test)('handles very narrow widths gracefully', () => {
        const result = (0, utils_js_1.truncateToWidth)('hello', 1);
        strict_1.default.ok((0, utils_js_1.visualWidth)(result) <= 1);
    });
    (0, node_test_1.test)('handles width of 2 with wide ellipsis', () => {
        const result = (0, utils_js_1.truncateToWidth)('abcdef', 2, '🙂');
        // Should either be empty or just the ellipsis
        strict_1.default.ok((0, utils_js_1.visualWidth)(result) <= 2);
    });
    (0, node_test_1.test)('returns empty string for width 0', () => {
        const result = (0, utils_js_1.truncateToWidth)('hello', 0);
        strict_1.default.equal(result, '');
    });
});
(0, node_test_1.describe)('renderBar', () => {
    (0, node_test_1.test)('renders full bar at 100%', () => {
        const result = (0, utils_js_1.renderBar)(100, 10);
        strict_1.default.equal(result, '██████████');
    });
    (0, node_test_1.test)('renders empty bar at 0%', () => {
        const result = (0, utils_js_1.renderBar)(0, 10);
        strict_1.default.equal(result, '░░░░░░░░░░');
    });
    (0, node_test_1.test)('renders partial bar correctly', () => {
        const result = (0, utils_js_1.renderBar)(50, 10);
        strict_1.default.equal(result, '█████░░░░░');
    });
    (0, node_test_1.test)('uses custom characters when provided', () => {
        const result = (0, utils_js_1.renderBar)(50, 10, '=', '-');
        strict_1.default.equal(result, '=====-----');
    });
    (0, node_test_1.test)('handles width of 1', () => {
        strict_1.default.equal((0, utils_js_1.renderBar)(0, 1), '░');
        strict_1.default.equal((0, utils_js_1.renderBar)(50, 1), '█');
        strict_1.default.equal((0, utils_js_1.renderBar)(100, 1), '█');
    });
});
(0, node_test_1.describe)('formatDuration', () => {
    (0, node_test_1.test)('formats < 1 minute as "<1m"', () => {
        strict_1.default.equal((0, utils_js_1.formatDuration)(0), '<1m');
        strict_1.default.equal((0, utils_js_1.formatDuration)(30 * 1000), '<1m');
        strict_1.default.equal((0, utils_js_1.formatDuration)(59 * 1000), '<1m');
    });
    (0, node_test_1.test)('formats minutes correctly', () => {
        strict_1.default.equal((0, utils_js_1.formatDuration)(60 * 1000), '1m');
        strict_1.default.equal((0, utils_js_1.formatDuration)(5 * 60 * 1000), '5m');
        strict_1.default.equal((0, utils_js_1.formatDuration)(59 * 60 * 1000), '59m');
    });
    (0, node_test_1.test)('formats hours correctly', () => {
        strict_1.default.equal((0, utils_js_1.formatDuration)(60 * 60 * 1000), '1h');
        strict_1.default.equal((0, utils_js_1.formatDuration)(2 * 60 * 60 * 1000), '2h');
    });
    (0, node_test_1.test)('formats hours with remaining minutes', () => {
        strict_1.default.equal((0, utils_js_1.formatDuration)(90 * 60 * 1000), '1h 30m');
        strict_1.default.equal((0, utils_js_1.formatDuration)(150 * 60 * 1000), '2h 30m');
    });
});
(0, node_test_1.describe)('formatElapsed', () => {
    (0, node_test_1.test)('formats < 1 second as "<1s"', () => {
        strict_1.default.equal((0, utils_js_1.formatElapsed)(0), '<1s');
        strict_1.default.equal((0, utils_js_1.formatElapsed)(500), '<1s');
    });
    (0, node_test_1.test)('formats seconds correctly', () => {
        strict_1.default.equal((0, utils_js_1.formatElapsed)(30 * 1000), '30s');
        strict_1.default.equal((0, utils_js_1.formatElapsed)(59 * 1000), '59s');
    });
    (0, node_test_1.test)('formats minutes with remaining seconds', () => {
        strict_1.default.equal((0, utils_js_1.formatElapsed)(90 * 1000), '1m 30s');
        strict_1.default.equal((0, utils_js_1.formatElapsed)(5 * 60 * 1000), '5m');
    });
    (0, node_test_1.test)('formats hours correctly', () => {
        strict_1.default.equal((0, utils_js_1.formatElapsed)(60 * 60 * 1000), '1h');
        strict_1.default.equal((0, utils_js_1.formatElapsed)(90 * 60 * 1000), '1h 30m');
    });
});
(0, node_test_1.describe)('formatNumber', () => {
    (0, node_test_1.test)('formats small numbers as-is', () => {
        strict_1.default.equal((0, utils_js_1.formatNumber)(0), '0');
        strict_1.default.equal((0, utils_js_1.formatNumber)(42), '42');
        strict_1.default.equal((0, utils_js_1.formatNumber)(999), '999');
    });
    (0, node_test_1.test)('formats thousands with K suffix', () => {
        strict_1.default.equal((0, utils_js_1.formatNumber)(1000), '1.0K');
        strict_1.default.equal((0, utils_js_1.formatNumber)(1500), '1.5K');
        strict_1.default.equal((0, utils_js_1.formatNumber)(999999), '1000.0K');
    });
    (0, node_test_1.test)('formats millions with M suffix', () => {
        strict_1.default.equal((0, utils_js_1.formatNumber)(1000000), '1.0M');
        strict_1.default.equal((0, utils_js_1.formatNumber)(2500000), '2.5M');
    });
});
(0, node_test_1.describe)('formatTokens', () => {
    (0, node_test_1.test)('delegates to formatNumber', () => {
        strict_1.default.equal((0, utils_js_1.formatTokens)(500), '500');
        strict_1.default.equal((0, utils_js_1.formatTokens)(5000), '5.0K');
        strict_1.default.equal((0, utils_js_1.formatTokens)(5000000), '5.0M');
    });
});
(0, node_test_1.describe)('colorize', () => {
    (0, node_test_1.test)('applies ANSI color code', () => {
        const result = (0, utils_js_1.colorize)('hello', utils_js_1.ANSI.red);
        strict_1.default.equal(result, '\x1b[31mhello\x1b[0m');
    });
    (0, node_test_1.test)('always ends with reset code', () => {
        const result = (0, utils_js_1.colorize)('test', utils_js_1.ANSI.green);
        strict_1.default.ok(result.endsWith('\x1b[0m'));
    });
});
(0, node_test_1.describe)('SYMBOLS', () => {
    (0, node_test_1.test)('has expected status symbols', () => {
        strict_1.default.equal(utils_js_1.SYMBOLS.running, '◐');
        strict_1.default.equal(utils_js_1.SYMBOLS.completed, '✓');
        strict_1.default.equal(utils_js_1.SYMBOLS.error, '✗');
        strict_1.default.equal(utils_js_1.SYMBOLS.pending, '○');
    });
    (0, node_test_1.test)('has expected git symbols', () => {
        strict_1.default.equal(utils_js_1.SYMBOLS.branch, '⑂');
        strict_1.default.equal(utils_js_1.SYMBOLS.dirty, '*');
        strict_1.default.equal(utils_js_1.SYMBOLS.ahead, '↑');
        strict_1.default.equal(utils_js_1.SYMBOLS.behind, '↓');
    });
    (0, node_test_1.test)('has expected separator symbols', () => {
        strict_1.default.equal(utils_js_1.SYMBOLS.bullet, '•');
        strict_1.default.equal(utils_js_1.SYMBOLS.separator, '│');
        strict_1.default.equal(utils_js_1.SYMBOLS.arrow, '→');
    });
});
// Helper function
define('stripAnsi', () => {
    return (str) => str.replace(/\x1b\[[0-9;]*m/g, '');
});
function stripAnsi(str) {
    // eslint-disable-next-line no-control-regex
    return str.replace(/\x1b\[[0-9;]*m/g, '');
}
//# sourceMappingURL=utils.test.js.map
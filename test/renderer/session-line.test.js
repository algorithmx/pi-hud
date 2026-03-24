"use strict";
/**
 * Session Line Renderer Tests
 *
 * Tests for session info rendering.
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const session_line_js_1 = require("../../src/renderer/session-line.js");
const test_helpers_js_1 = require("../utils/test-helpers.js");
function createSession(overrides = {}) {
    return {
        startTime: Date.now() - 60000, // 1 minute ago
        duration: 60000,
        ...overrides,
    };
}
(0, node_test_1.describe)('renderSessionCompact', () => {
    (0, node_test_1.test)('returns empty string when session is null', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const result = (0, session_line_js_1.renderSessionCompact)(null, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.equal(result, '');
    });
    (0, node_test_1.test)('returns empty string when session element is disabled', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.session.enabled = false;
        const session = createSession();
        const result = (0, session_line_js_1.renderSessionCompact)(session, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.equal(result, '');
    });
    (0, node_test_1.test)('renders model name', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const session = createSession({ model: 'claude-sonnet-4-6' });
        const result = (0, session_line_js_1.renderSessionCompact)(session, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.includes('Sonnet') || result.includes('claude'));
    });
    (0, node_test_1.test)('renders duration when enabled', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.session.showDuration = true;
        const session = createSession({ duration: 5 * 60 * 1000 }); // 5 minutes
        const result = (0, session_line_js_1.renderSessionCompact)(session, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.includes('5m'));
    });
    (0, node_test_1.test)('omits duration when disabled', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.session.showDuration = false;
        const session = createSession({ duration: 5 * 60 * 1000 });
        const result = (0, session_line_js_1.renderSessionCompact)(session, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(!result.includes('5m'));
    });
    (0, node_test_1.test)('renders output speed when enabled', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.session.showSpeed = true;
        const session = createSession({ outputSpeed: 45 });
        const result = (0, session_line_js_1.renderSessionCompact)(session, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.includes('tok/s'));
    });
    (0, node_test_1.test)('omits speed when disabled', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.session.showSpeed = false;
        const session = createSession({ outputSpeed: 45 });
        const result = (0, session_line_js_1.renderSessionCompact)(session, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(!result.includes('tok/s'));
    });
    (0, node_test_1.test)('renders session name when provided', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const session = createSession({ name: 'My Session' });
        const result = (0, session_line_js_1.renderSessionCompact)(session, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.includes('My Session'));
    });
    (0, node_test_1.test)('truncates long session names', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const session = createSession({ name: 'A very long session name that exceeds limits' });
        const result = (0, session_line_js_1.renderSessionCompact)(session, config, 40, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(!result.includes('A very long session name that exceeds limits'));
    });
    (0, node_test_1.test)('includes provider prefix for non-anthropic providers', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const session = createSession({ model: 'gpt-4', provider: 'openai' });
        const result = (0, session_line_js_1.renderSessionCompact)(session, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.includes('O:') || result.includes('GPT'));
    });
});
(0, node_test_1.describe)('renderSessionExpanded', () => {
    (0, node_test_1.test)('returns empty array when session is null', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const result = (0, session_line_js_1.renderSessionExpanded)(null, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.deepStrictEqual(result, []);
    });
    (0, node_test_1.test)('returns array with session line', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const session = createSession();
        const result = (0, session_line_js_1.renderSessionExpanded)(session, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.length > 0);
        strict_1.default.ok(result[0].includes('Session'));
    });
    (0, node_test_1.test)('includes session name when provided', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const session = createSession({ name: 'Test Session' });
        const result = (0, session_line_js_1.renderSessionExpanded)(session, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result[0].includes('Test Session'));
    });
    (0, node_test_1.test)('includes duration when enabled', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.session.showDuration = true;
        const session = createSession({ duration: 10 * 60 * 1000 });
        const result = (0, session_line_js_1.renderSessionExpanded)(session, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result[0].includes('10m'));
    });
    (0, node_test_1.test)('includes model info', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const session = createSession({ model: 'claude-opus-4-6' });
        const result = (0, session_line_js_1.renderSessionExpanded)(session, config, 80, test_helpers_js_1.mockThemeColorFn);
        // Should have model line
        const modelLine = result.find(line => line.includes('Model:'));
        strict_1.default.ok(modelLine);
        strict_1.default.ok(modelLine.includes('Opus') || modelLine.includes('claude'));
    });
    (0, node_test_1.test)('includes thinking level when provided', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const session = createSession({ model: 'claude-opus', thinkingLevel: 'extended' });
        const result = (0, session_line_js_1.renderSessionExpanded)(session, config, 80, test_helpers_js_1.mockThemeColorFn);
        const modelLine = result.find(line => line.includes('Model:'));
        strict_1.default.ok(modelLine?.includes('extended'));
    });
    (0, node_test_1.test)('includes output speed when enabled', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.session.showSpeed = true;
        const session = createSession({ outputSpeed: 50 });
        const result = (0, session_line_js_1.renderSessionExpanded)(session, config, 80, test_helpers_js_1.mockThemeColorFn);
        const speedLine = result.find(line => line.includes('Speed:'));
        strict_1.default.ok(speedLine);
        strict_1.default.ok(speedLine.includes('50'));
    });
});
(0, node_test_1.describe)('getSessionSummary', () => {
    (0, node_test_1.test)('returns empty string when session is null', () => {
        const result = (0, session_line_js_1.getSessionSummary)(null);
        strict_1.default.equal(result, '');
    });
    (0, node_test_1.test)('returns duration only when no model', () => {
        const session = createSession({ model: undefined, duration: 5 * 60 * 1000 });
        const result = (0, session_line_js_1.getSessionSummary)(session);
        strict_1.default.equal(result, '5m');
    });
    (0, node_test_1.test)('includes model and duration', () => {
        const session = createSession({ model: 'claude-sonnet', duration: 5 * 60 * 1000 });
        const result = (0, session_line_js_1.getSessionSummary)(session);
        strict_1.default.ok(result.includes('5m'));
    });
});
//# sourceMappingURL=session-line.test.js.map
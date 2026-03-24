"use strict";
/**
 * Context Bar Renderer Tests
 *
 * Tests for context usage bar rendering.
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const context_bar_js_1 = require("../../src/renderer/context-bar.js");
const test_helpers_js_1 = require("../utils/test-helpers.js");
(0, node_test_1.describe)('renderContextBar', () => {
    (0, node_test_1.test)('returns empty string when context is null', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const result = (0, context_bar_js_1.renderContextBar)(null, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.equal(result, '');
    });
    (0, node_test_1.test)('returns empty string when context element is disabled', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.context.enabled = false;
        const context = (0, test_helpers_js_1.getTestContextUsage)();
        const result = (0, context_bar_js_1.renderContextBar)(context, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.equal(result, '');
    });
    (0, node_test_1.test)('renders percentage by default', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const context = (0, test_helpers_js_1.getTestContextUsage)({ usedPercentage: 45 });
        const result = (0, context_bar_js_1.renderContextBar)(context, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.includes('45%'));
    });
    (0, node_test_1.test)('renders tokens in tokens mode', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.context.displayMode = 'tokens';
        const context = (0, test_helpers_js_1.getTestContextUsage)({ inputTokens: 50000, contextWindowSize: 200000 });
        const result = (0, context_bar_js_1.renderContextBar)(context, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.includes('50.0K') || result.includes('200.0K'));
    });
    (0, node_test_1.test)('renders remaining in remaining mode', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.context.displayMode = 'remaining';
        const context = (0, test_helpers_js_1.getTestContextUsage)({ usedPercentage: 60 });
        const result = (0, context_bar_js_1.renderContextBar)(context, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.includes('40% remaining'));
    });
    (0, node_test_1.test)('renders both in both mode', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.context.displayMode = 'both';
        const context = (0, test_helpers_js_1.getTestContextUsage)({ usedPercentage: 50, inputTokens: 100000, contextWindowSize: 200000 });
        const result = (0, context_bar_js_1.renderContextBar)(context, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.includes('50%'));
        strict_1.default.ok(result.includes('100.0K'));
    });
    (0, node_test_1.test)('includes bar when showBar is enabled', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.context.showBar = true;
        const context = (0, test_helpers_js_1.getTestContextUsage)();
        const result = (0, context_bar_js_1.renderContextBar)(context, config, 80, test_helpers_js_1.mockThemeColorFn);
        // Should contain block characters
        strict_1.default.ok(result.includes('█') || result.includes('░'));
    });
    (0, node_test_1.test)('omits bar when showBar is disabled', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.context.showBar = false;
        const context = (0, test_helpers_js_1.getTestContextUsage)();
        const result = (0, context_bar_js_1.renderContextBar)(context, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(!result.includes('█'));
        strict_1.default.ok(!result.includes('░'));
    });
    (0, node_test_1.test)('adds token breakdown at high context (>=85%)', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const context = (0, test_helpers_js_1.getTestContextUsage)({
            usedPercentage: 90,
            inputTokens: 180000,
            cacheReadTokens: 5000,
            cacheWriteTokens: 3000,
        });
        const result = (0, context_bar_js_1.renderContextBar)(context, config, 100, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.includes('in:') || result.includes('cache:'));
    });
    (0, node_test_1.test)('omits token breakdown below 85%', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const context = (0, test_helpers_js_1.getTestContextUsage)({ usedPercentage: 80 });
        const result = (0, context_bar_js_1.renderContextBar)(context, config, 100, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(!result.includes('in:'));
        strict_1.default.ok(!result.includes('cache:'));
    });
});
(0, node_test_1.describe)('renderContextCompact', () => {
    (0, node_test_1.test)('returns empty string when context is null', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const result = (0, context_bar_js_1.renderContextCompact)(null, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.equal(result, '');
    });
    (0, node_test_1.test)('truncates to width', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.context.displayMode = 'both';
        const context = (0, test_helpers_js_1.getTestContextUsage)({
            usedPercentage: 50,
            inputTokens: 100000,
            contextWindowSize: 200000,
        });
        const result = (0, context_bar_js_1.renderContextCompact)(context, config, 20, test_helpers_js_1.mockThemeColorFn);
        // Result should fit within width (allowing for ANSI codes)
        strict_1.default.ok(result.length <= 50); // Conservative check
    });
});
(0, node_test_1.describe)('renderContextExpanded', () => {
    (0, node_test_1.test)('returns empty array when context is null', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const result = (0, context_bar_js_1.renderContextExpanded)(null, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.deepStrictEqual(result, []);
    });
    (0, node_test_1.test)('returns array with context line', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const context = (0, test_helpers_js_1.getTestContextUsage)({ usedPercentage: 45 });
        const result = (0, context_bar_js_1.renderContextExpanded)(context, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(Array.isArray(result));
        strict_1.default.ok(result.length > 0);
        strict_1.default.ok(result[0].includes('Context:'));
    });
    (0, node_test_1.test)('includes details in both mode', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.context.displayMode = 'both';
        const context = (0, test_helpers_js_1.getTestContextUsage)();
        const result = (0, context_bar_js_1.renderContextExpanded)(context, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.length >= 2);
        // Second line should have details
        strict_1.default.ok(result[1].includes('Input:') || result[1].includes('Output:'));
    });
    (0, node_test_1.test)('includes cache details when cache is used', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.context.displayMode = 'tokens';
        const context = (0, test_helpers_js_1.getTestContextUsage)({
            cacheReadTokens: 10000,
            cacheWriteTokens: 5000,
        });
        const result = (0, context_bar_js_1.renderContextExpanded)(context, config, 80, test_helpers_js_1.mockThemeColorFn);
        const combined = result.join(' ');
        strict_1.default.ok(combined.includes('Cache read:') || combined.includes('cache:'));
    });
});
//# sourceMappingURL=context-bar.test.js.map
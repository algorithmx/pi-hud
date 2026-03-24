"use strict";
/**
 * Usage Line Renderer Tests
 *
 * Tests for rate limit usage rendering.
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const usage_line_js_1 = require("../../src/renderer/usage-line.js");
const test_helpers_js_1 = require("../utils/test-helpers.js");
function createUsage(overrides = {}) {
    return {
        fiveHour: { usedPercentage: 30 },
        sevenDay: { usedPercentage: 10 },
        ...overrides,
    };
}
(0, node_test_1.describe)('isLimitReached', () => {
    (0, node_test_1.test)('returns false when no limit is reached', () => {
        const usage = createUsage();
        strict_1.default.equal((0, usage_line_js_1.isLimitReached)(usage), false);
    });
    (0, node_test_1.test)('returns true when five hour limit is 100%', () => {
        const usage = createUsage({ fiveHour: { usedPercentage: 100 } });
        strict_1.default.equal((0, usage_line_js_1.isLimitReached)(usage), true);
    });
    (0, node_test_1.test)('returns true when seven day limit is 100%', () => {
        const usage = createUsage({ sevenDay: { usedPercentage: 100 } });
        strict_1.default.equal((0, usage_line_js_1.isLimitReached)(usage), true);
    });
    (0, node_test_1.test)('returns true when both limits are 100%', () => {
        const usage = createUsage({
            fiveHour: { usedPercentage: 100 },
            sevenDay: { usedPercentage: 100 },
        });
        strict_1.default.equal((0, usage_line_js_1.isLimitReached)(usage), true);
    });
});
(0, node_test_1.describe)('renderUsageLine', () => {
    (0, node_test_1.test)('returns null when usage element is disabled', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.usage.enabled = false;
        const usage = createUsage();
        const result = (0, usage_line_js_1.renderUsageLine)(usage, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.equal(result, null);
    });
    (0, node_test_1.test)('returns null when usage is null', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const result = (0, usage_line_js_1.renderUsageLine)(null, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.equal(result, null);
    });
    (0, node_test_1.test)('returns null when no usage data', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const usage = {};
        const result = (0, usage_line_js_1.renderUsageLine)(usage, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.equal(result, null);
    });
    (0, node_test_1.test)('returns null when below threshold', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.usage.threshold = 50;
        const usage = createUsage({ fiveHour: { usedPercentage: 30 } });
        const result = (0, usage_line_js_1.renderUsageLine)(usage, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.equal(result, null);
    });
    (0, node_test_1.test)('renders warning when limit is reached', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const usage = createUsage({ fiveHour: { usedPercentage: 100 } });
        const result = (0, usage_line_js_1.renderUsageLine)(usage, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result);
        strict_1.default.ok(result.includes('Limit reached'));
    });
    (0, node_test_1.test)('renders five hour usage when above threshold', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.usage.threshold = 0;
        const usage = createUsage({ fiveHour: { usedPercentage: 65 } });
        const result = (0, usage_line_js_1.renderUsageLine)(usage, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result);
        strict_1.default.ok(result.includes('5h'));
    });
    (0, node_test_1.test)('renders seven day usage when high enough', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const usage = createUsage({
            fiveHour: { usedPercentage: 30 },
            sevenDay: { usedPercentage: 85 },
        });
        const result = (0, usage_line_js_1.renderUsageLine)(usage, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result);
        strict_1.default.ok(result.includes('7d'));
    });
    (0, node_test_1.test)('includes bar when showBars is enabled', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.usage.showBars = true;
        const usage = createUsage({ fiveHour: { usedPercentage: 50 } });
        const result = (0, usage_line_js_1.renderUsageLine)(usage, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result);
        strict_1.default.ok(result.includes('█') || result.includes('░'));
    });
    (0, node_test_1.test)('includes reset time when enabled and available', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.usage.showResetTime = true;
        const future = Date.now() + 2 * 60 * 60 * 1000; // 2 hours from now
        const usage = createUsage({
            fiveHour: { usedPercentage: 50, resetTime: future },
        });
        const result = (0, usage_line_js_1.renderUsageLine)(usage, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result);
        strict_1.default.ok(result.includes('resets'));
    });
});
(0, node_test_1.describe)('renderUsageCompact', () => {
    (0, node_test_1.test)('returns null when usage element is disabled', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.usage.enabled = false;
        const usage = createUsage();
        const result = (0, usage_line_js_1.renderUsageCompact)(usage, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.equal(result, null);
    });
    (0, node_test_1.test)('returns null when usage is null', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const result = (0, usage_line_js_1.renderUsageCompact)(null, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.equal(result, null);
    });
    (0, node_test_1.test)('returns null when below threshold', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.usage.threshold = 50;
        const usage = createUsage({ fiveHour: { usedPercentage: 30 } });
        const result = (0, usage_line_js_1.renderUsageCompact)(usage, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.equal(result, null);
    });
    (0, node_test_1.test)('renders compact warning when limit is reached', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const usage = createUsage({ fiveHour: { usedPercentage: 100 } });
        const result = (0, usage_line_js_1.renderUsageCompact)(usage, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result);
        strict_1.default.ok(result.includes('Limit'));
    });
    (0, node_test_1.test)('renders max percentage', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const usage = createUsage({
            fiveHour: { usedPercentage: 65 },
            sevenDay: { usedPercentage: 45 },
        });
        const result = (0, usage_line_js_1.renderUsageCompact)(usage, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result);
        strict_1.default.ok(result.includes('65%'));
    });
});
//# sourceMappingURL=usage-line.test.js.map
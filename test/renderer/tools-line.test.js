"use strict";
/**
 * Tools Line Renderer Tests
 *
 * Tests for tool activity rendering.
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const tools_line_js_1 = require("../../src/renderer/tools-line.js");
const test_helpers_js_1 = require("../utils/test-helpers.js");
function createTool(overrides = {}) {
    return {
        id: 'test-id',
        name: 'Read',
        status: 'running',
        startTime: Date.now(),
        ...overrides,
    };
}
(0, node_test_1.describe)('renderToolsCompact', () => {
    (0, node_test_1.test)('returns empty string when tools is empty', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const result = (0, tools_line_js_1.renderToolsCompact)([], config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.equal(result, '');
    });
    (0, node_test_1.test)('returns empty string when tools element is disabled', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.tools.enabled = false;
        const tools = [createTool()];
        const result = (0, tools_line_js_1.renderToolsCompact)(tools, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.equal(result, '');
    });
    (0, node_test_1.test)('renders running tool with symbol', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const tools = [createTool({ name: 'Read', status: 'running' })];
        const result = (0, tools_line_js_1.renderToolsCompact)(tools, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.includes('◐'));
        strict_1.default.ok(result.includes('Read'));
    });
    (0, node_test_1.test)('renders completed tool with checkmark', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const tools = [createTool({ name: 'Read', status: 'completed', endTime: Date.now() })];
        const result = (0, tools_line_js_1.renderToolsCompact)(tools, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.includes('✓'));
    });
    (0, node_test_1.test)('includes target when showTargets is enabled', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.tools.showTargets = true;
        const tools = [createTool({ name: 'Read', target: 'src/file.ts' })];
        const result = (0, tools_line_js_1.renderToolsCompact)(tools, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.includes('src/file.ts'));
    });
    (0, node_test_1.test)('omits target when showTargets is disabled', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.tools.showTargets = false;
        const tools = [createTool({ name: 'Read', target: 'src/file.ts' })];
        const result = (0, tools_line_js_1.renderToolsCompact)(tools, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(!result.includes('src/file.ts'));
    });
    (0, node_test_1.test)('aggregates completed tools by type', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const tools = [
            createTool({ id: '1', name: 'Read', status: 'completed', endTime: Date.now() }),
            createTool({ id: '2', name: 'Read', status: 'completed', endTime: Date.now() }),
            createTool({ id: '3', name: 'Grep', status: 'completed', endTime: Date.now() }),
        ];
        const result = (0, tools_line_js_1.renderToolsCompact)(tools, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.includes('×2') || result.includes('×'));
    });
    (0, node_test_1.test)('uses display names for common tools', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const tools = [createTool({ name: 'WebSearch', status: 'running' })];
        const result = (0, tools_line_js_1.renderToolsCompact)(tools, config, 80, test_helpers_js_1.mockThemeColorFn);
        // Just verify it renders without error
        strict_1.default.ok(result.length > 0);
    });
});
(0, node_test_1.describe)('renderToolsExpanded', () => {
    (0, node_test_1.test)('returns empty array when tools is empty', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const result = (0, tools_line_js_1.renderToolsExpanded)([], config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.deepStrictEqual(result, []);
    });
    (0, node_test_1.test)('returns array with summary line', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const tools = [
            createTool({ id: '1', name: 'Read', status: 'running' }),
            createTool({ id: '2', name: 'Grep', status: 'completed', endTime: Date.now() }),
        ];
        const result = (0, tools_line_js_1.renderToolsExpanded)(tools, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.length > 0);
        strict_1.default.ok(result[0].includes('Tools:'));
    });
    (0, node_test_1.test)('shows running count in summary', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const tools = [createTool({ name: 'Read', status: 'running' })];
        const result = (0, tools_line_js_1.renderToolsExpanded)(tools, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result[0].includes('running'));
    });
    (0, node_test_1.test)('shows completed count in summary', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const tools = [createTool({ name: 'Read', status: 'completed', endTime: Date.now() })];
        const result = (0, tools_line_js_1.renderToolsExpanded)(tools, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result[0].includes('done'));
    });
    (0, node_test_1.test)('shows error count in summary', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const tools = [createTool({ name: 'Read', status: 'error', endTime: Date.now() })];
        const result = (0, tools_line_js_1.renderToolsExpanded)(tools, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result[0].includes('error'));
    });
    (0, node_test_1.test)('includes tool details', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.tools.showTargets = true;
        const tools = [createTool({ name: 'Read', target: 'file.ts', status: 'running' })];
        const result = (0, tools_line_js_1.renderToolsExpanded)(tools, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.length >= 2);
        strict_1.default.ok(result[1].includes('file.ts'));
    });
    (0, node_test_1.test)('limits to maxDisplay tools', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.tools.maxDisplay = 2;
        const tools = [
            createTool({ id: '1', name: 'Read', status: 'running' }),
            createTool({ id: '2', name: 'Write', status: 'running' }),
            createTool({ id: '3', name: 'Grep', status: 'running' }),
        ];
        const result = (0, tools_line_js_1.renderToolsExpanded)(tools, config, 80, test_helpers_js_1.mockThemeColorFn);
        // Summary + up to maxDisplay tools
        strict_1.default.ok(result.length <= 3);
    });
});
(0, node_test_1.describe)('getToolSummary', () => {
    (0, node_test_1.test)('returns empty string when no running tools', () => {
        const tools = [createTool({ status: 'completed', endTime: Date.now() })];
        const result = (0, tools_line_js_1.getToolSummary)(tools);
        strict_1.default.equal(result, '');
    });
    (0, node_test_1.test)('returns summary of running tools', () => {
        const tools = [
            createTool({ id: '1', name: 'Read', status: 'running' }),
            createTool({ id: '2', name: 'Write', status: 'running' }),
        ];
        const result = (0, tools_line_js_1.getToolSummary)(tools);
        strict_1.default.ok(result.includes('Read'));
        strict_1.default.ok(result.includes('Write'));
    });
    (0, node_test_1.test)('includes running symbol', () => {
        const tools = [createTool({ status: 'running' })];
        const result = (0, tools_line_js_1.getToolSummary)(tools);
        strict_1.default.ok(result.includes('◐'));
    });
});
//# sourceMappingURL=tools-line.test.js.map
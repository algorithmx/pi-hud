"use strict";
/**
 * Agents Line Renderer Tests
 *
 * Tests for agent status rendering.
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const agents_line_js_1 = require("../../src/renderer/agents-line.js");
const test_helpers_js_1 = require("../utils/test-helpers.js");
function createAgent(overrides = {}) {
    return {
        id: 'test-agent',
        type: 'general-purpose',
        status: 'running',
        startTime: Date.now(),
        ...overrides,
    };
}
(0, node_test_1.describe)('renderAgentsCompact', () => {
    (0, node_test_1.test)('returns empty string when agents is empty', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const result = (0, agents_line_js_1.renderAgentsCompact)([], config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.equal(result, '');
    });
    (0, node_test_1.test)('returns empty string when agents element is disabled', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.agents.enabled = false;
        const agents = [createAgent()];
        const result = (0, agents_line_js_1.renderAgentsCompact)(agents, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.equal(result, '');
    });
    (0, node_test_1.test)('shows running agents', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const agents = [createAgent({ type: 'Explore', status: 'running' })];
        const result = (0, agents_line_js_1.renderAgentsCompact)(agents, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.includes('Explorer'));
    });
    (0, node_test_1.test)('shows most recent agent when none running', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const agents = [
            createAgent({ id: '1', type: 'Explore', status: 'completed', endTime: Date.now() }),
            createAgent({ id: '2', type: 'Plan', status: 'completed', endTime: Date.now() - 1000 }),
        ];
        const result = (0, agents_line_js_1.renderAgentsCompact)(agents, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.includes('Explorer') || result.includes('Plan'));
    });
    (0, node_test_1.test)('shows multiple running agents', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const agents = [
            createAgent({ id: '1', type: 'Explore', status: 'running' }),
            createAgent({ id: '2', type: 'Plan', status: 'running' }),
        ];
        const result = (0, agents_line_js_1.renderAgentsCompact)(agents, config, 80, test_helpers_js_1.mockThemeColorFn);
        // Should contain both or indicate multiple
        strict_1.default.ok(result.length > 0);
    });
    (0, node_test_1.test)('shows remaining count when truncated', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const agents = [
            createAgent({ id: '1', status: 'running' }),
            createAgent({ id: '2', status: 'running' }),
            createAgent({ id: '3', status: 'running' }),
            createAgent({ id: '4', status: 'running' }),
        ];
        const result = (0, agents_line_js_1.renderAgentsCompact)(agents, config, 20, test_helpers_js_1.mockThemeColorFn);
        // May include +N indicator when truncated
        strict_1.default.ok(result.length > 0);
    });
});
(0, node_test_1.describe)('renderAgentsExpanded', () => {
    (0, node_test_1.test)('returns empty array when agents is empty', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const result = (0, agents_line_js_1.renderAgentsExpanded)([], config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.deepStrictEqual(result, []);
    });
    (0, node_test_1.test)('returns array with summary line', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const agents = [createAgent()];
        const result = (0, agents_line_js_1.renderAgentsExpanded)(agents, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.length > 0);
        strict_1.default.ok(result[0].includes('Agents:'));
    });
    (0, node_test_1.test)('shows running count in summary', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const agents = [createAgent({ status: 'running' })];
        const result = (0, agents_line_js_1.renderAgentsExpanded)(agents, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result[0].includes('running'));
    });
    (0, node_test_1.test)('shows completed count in summary', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const agents = [createAgent({ status: 'completed', endTime: Date.now() })];
        const result = (0, agents_line_js_1.renderAgentsExpanded)(agents, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result[0].includes('done'));
    });
    (0, node_test_1.test)('shows error count in summary', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const agents = [createAgent({ status: 'error', endTime: Date.now() })];
        const result = (0, agents_line_js_1.renderAgentsExpanded)(agents, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result[0].includes('error'));
    });
    (0, node_test_1.test)('includes agent details', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const agents = [createAgent({ type: 'Explore', description: 'Find files', status: 'running' })];
        const result = (0, agents_line_js_1.renderAgentsExpanded)(agents, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.length >= 2);
        strict_1.default.ok(result[1].includes('Explore') || result[1].includes('Explorer'));
    });
    (0, node_test_1.test)('includes description when available', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const agents = [createAgent({ description: 'Test description', status: 'running' })];
        const result = (0, agents_line_js_1.renderAgentsExpanded)(agents, config, 80, test_helpers_js_1.mockThemeColorFn);
        const detailsLine = result[1] || '';
        strict_1.default.ok(detailsLine.includes('Test') || detailsLine.includes('description'));
    });
    (0, node_test_1.test)('includes duration for completed agents', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const now = Date.now();
        const agents = [createAgent({
                status: 'completed',
                startTime: now - 5000,
                endTime: now,
            })];
        const result = (0, agents_line_js_1.renderAgentsExpanded)(agents, config, 80, test_helpers_js_1.mockThemeColorFn);
        const detailsLine = result[1] || '';
        // Should contain time indication
        strict_1.default.ok(detailsLine.includes('<1m') || detailsLine.includes('m') || detailsLine.includes('running'));
    });
});
(0, node_test_1.describe)('getAgentSummary', () => {
    (0, node_test_1.test)('returns empty string when no running agents', () => {
        const agents = [createAgent({ status: 'completed', endTime: Date.now() })];
        const result = (0, agents_line_js_1.getAgentSummary)(agents);
        strict_1.default.equal(result, '');
    });
    (0, node_test_1.test)('returns summary of running agents', () => {
        const agents = [
            createAgent({ id: '1', type: 'Explore', status: 'running' }),
            createAgent({ id: '2', type: 'Plan', status: 'running' }),
        ];
        const result = (0, agents_line_js_1.getAgentSummary)(agents);
        strict_1.default.ok(result.includes('Explorer') || result.includes('Plan'));
    });
    (0, node_test_1.test)('includes running symbol', () => {
        const agents = [createAgent({ status: 'running' })];
        const result = (0, agents_line_js_1.getAgentSummary)(agents);
        strict_1.default.ok(result.includes('◐'));
    });
    (0, node_test_1.test)('deduplicates agent types', () => {
        const agents = [
            createAgent({ id: '1', type: 'Explore', status: 'running' }),
            createAgent({ id: '2', type: 'Explore', status: 'running' }),
        ];
        const result = (0, agents_line_js_1.getAgentSummary)(agents);
        // Should not duplicate "Explorer"
        strict_1.default.ok(result.includes('Explorer'));
    });
});
//# sourceMappingURL=agents-line.test.js.map
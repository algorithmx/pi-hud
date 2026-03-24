"use strict";
/**
 * Todos Line Renderer Tests
 *
 * Tests for todo progress rendering.
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const todos_line_js_1 = require("../../src/renderer/todos-line.js");
const test_helpers_js_1 = require("../utils/test-helpers.js");
function createTodo(content, status = 'pending') {
    return { content, status };
}
(0, node_test_1.describe)('renderTodosCompact', () => {
    (0, node_test_1.test)('returns empty string when todos is empty', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const result = (0, todos_line_js_1.renderTodosCompact)([], config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.equal(result, '');
    });
    (0, node_test_1.test)('returns empty string when todos element is disabled', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.todos.enabled = false;
        const todos = [createTodo('Test task')];
        const result = (0, todos_line_js_1.renderTodosCompact)(todos, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.equal(result, '');
    });
    (0, node_test_1.test)('shows all complete message when all done', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const todos = [
            createTodo('Task 1', 'completed'),
            createTodo('Task 2', 'completed'),
        ];
        const result = (0, todos_line_js_1.renderTodosCompact)(todos, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.includes('All todos complete'));
        strict_1.default.ok(result.includes('2/2'));
    });
    (0, node_test_1.test)('shows in-progress task with progress', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const todos = [
            createTodo('Task 1', 'completed'),
            createTodo('Current task', 'in_progress'),
        ];
        const result = (0, todos_line_js_1.renderTodosCompact)(todos, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.includes('Current task'));
        strict_1.default.ok(result.includes('1/2'));
    });
    (0, node_test_1.test)('shows progress when no in-progress task', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.todos.showProgress = true;
        const todos = [
            createTodo('Task 1', 'pending'),
            createTodo('Task 2', 'pending'),
        ];
        const result = (0, todos_line_js_1.renderTodosCompact)(todos, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.includes('0/2') || result.includes('Tasks'));
    });
    (0, node_test_1.test)('truncates long content', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const todos = [createTodo('A very long task name that needs truncation', 'in_progress')];
        const result = (0, todos_line_js_1.renderTodosCompact)(todos, config, 40, test_helpers_js_1.mockThemeColorFn);
        // Result should be reasonably short
        strict_1.default.ok(result.length < 100);
    });
});
(0, node_test_1.describe)('renderTodosExpanded', () => {
    (0, node_test_1.test)('returns empty array when todos is empty', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const result = (0, todos_line_js_1.renderTodosExpanded)([], config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.deepStrictEqual(result, []);
    });
    (0, node_test_1.test)('returns all complete message when all done', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const todos = [
            createTodo('Task 1', 'completed'),
            createTodo('Task 2', 'completed'),
        ];
        const result = (0, todos_line_js_1.renderTodosExpanded)(todos, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.length > 0);
        strict_1.default.ok(result[0].includes('All todos complete'));
    });
    (0, node_test_1.test)('shows in-progress task first', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const todos = [
            createTodo('Done task', 'completed'),
            createTodo('Current task', 'in_progress'),
        ];
        const result = (0, todos_line_js_1.renderTodosExpanded)(todos, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result[0].includes('Current task'));
    });
    (0, node_test_1.test)('includes all todo items with status icons', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const todos = [
            createTodo('Pending task', 'pending'),
            createTodo('In progress task', 'in_progress'),
            createTodo('Completed task', 'completed'),
        ];
        const result = (0, todos_line_js_1.renderTodosExpanded)(todos, config, 80, test_helpers_js_1.mockThemeColorFn);
        // Should have summary line + todo items
        strict_1.default.ok(result.length >= 3);
    });
    (0, node_test_1.test)('shows "and X more" when many todos', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const todos = Array(12).fill(null).map((_, i) => createTodo(`Task ${i}`, 'pending'));
        const result = (0, todos_line_js_1.renderTodosExpanded)(todos, config, 80, test_helpers_js_1.mockThemeColorFn);
        const lastLine = result[result.length - 1];
        strict_1.default.ok(lastLine.includes('more'));
    });
});
(0, node_test_1.describe)('getTodoSummary', () => {
    (0, node_test_1.test)('returns empty string when todos is empty', () => {
        const result = (0, todos_line_js_1.getTodoSummary)([]);
        strict_1.default.equal(result, '');
    });
    (0, node_test_1.test)('returns "all complete" when all done', () => {
        const todos = [
            createTodo('Task 1', 'completed'),
            createTodo('Task 2', 'completed'),
        ];
        const result = (0, todos_line_js_1.getTodoSummary)(todos);
        strict_1.default.ok(result.includes('All complete') || result.includes('2/2'));
    });
    (0, node_test_1.test)('shows in-progress indicator when task in progress', () => {
        const todos = [
            createTodo('Task 1', 'completed'),
            createTodo('Task 2', 'in_progress'),
        ];
        const result = (0, todos_line_js_1.getTodoSummary)(todos);
        strict_1.default.ok(result.includes('▸') || result.includes('1/2'));
    });
    (0, node_test_1.test)('returns progress when pending only', () => {
        const todos = [
            createTodo('Task 1', 'pending'),
            createTodo('Task 2', 'pending'),
        ];
        const result = (0, todos_line_js_1.getTodoSummary)(todos);
        strict_1.default.ok(result.includes('0/2'));
    });
});
(0, node_test_1.describe)('getCompletionPercentage', () => {
    (0, node_test_1.test)('returns 0 for empty todos', () => {
        const result = (0, todos_line_js_1.getCompletionPercentage)([]);
        strict_1.default.equal(result, 0);
    });
    (0, node_test_1.test)('returns 0 when none complete', () => {
        const todos = [
            createTodo('Task 1', 'pending'),
            createTodo('Task 2', 'in_progress'),
        ];
        const result = (0, todos_line_js_1.getCompletionPercentage)(todos);
        strict_1.default.equal(result, 0);
    });
    (0, node_test_1.test)('returns 100 when all complete', () => {
        const todos = [
            createTodo('Task 1', 'completed'),
            createTodo('Task 2', 'completed'),
        ];
        const result = (0, todos_line_js_1.getCompletionPercentage)(todos);
        strict_1.default.equal(result, 100);
    });
    (0, node_test_1.test)('returns correct percentage for partial completion', () => {
        const todos = [
            createTodo('Task 1', 'completed'),
            createTodo('Task 2', 'completed'),
            createTodo('Task 3', 'pending'),
            createTodo('Task 4', 'pending'),
        ];
        const result = (0, todos_line_js_1.getCompletionPercentage)(todos);
        strict_1.default.equal(result, 50);
    });
});
//# sourceMappingURL=todos-line.test.js.map
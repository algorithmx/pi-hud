/**
 * Todos Line Renderer Tests
 *
 * Tests for todo progress rendering.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
	renderTodosCompact,
	renderTodosExpanded,
	getTodoSummary,
	getCompletionPercentage,
} from '../../src/renderer/todos-line.js';
import type { TodoItem } from '../../src/types.js';
import { mockThemeColorFn, getDefaultTestConfig } from '../utils/test-helpers.js';

function createTodo(content: string, status: TodoItem['status'] = 'pending'): TodoItem {
	return { content, status };
}

describe('renderTodosCompact', () => {
	test('returns empty string when todos is empty', () => {
		const config = getDefaultTestConfig();
		const result = renderTodosCompact([], config, 80, mockThemeColorFn);
		assert.equal(result, '');
	});

	test('returns empty string when todos element is disabled', () => {
		const config = getDefaultTestConfig();
		config.elements.todos.enabled = false;
		const todos = [createTodo('Test task')];
		const result = renderTodosCompact(todos, config, 80, mockThemeColorFn);
		assert.equal(result, '');
	});

	test('shows all complete message when all done', () => {
		const config = getDefaultTestConfig();
		const todos = [
			createTodo('Task 1', 'completed'),
			createTodo('Task 2', 'completed'),
		];
		const result = renderTodosCompact(todos, config, 80, mockThemeColorFn);
		assert.ok(result.includes('All todos complete'));
		assert.ok(result.includes('2/2'));
	});

	test('shows in-progress task with progress', () => {
		const config = getDefaultTestConfig();
		const todos = [
			createTodo('Task 1', 'completed'),
			createTodo('Current task', 'in_progress'),
		];
		const result = renderTodosCompact(todos, config, 80, mockThemeColorFn);
		assert.ok(result.includes('Current task'));
		assert.ok(result.includes('1/2'));
	});

	test('shows progress when no in-progress task', () => {
		const config = getDefaultTestConfig();
		config.elements.todos.showProgress = true;
		const todos = [
			createTodo('Task 1', 'pending'),
			createTodo('Task 2', 'pending'),
		];
		const result = renderTodosCompact(todos, config, 80, mockThemeColorFn);
		assert.ok(result.includes('0/2') || result.includes('Tasks'));
	});

	test('truncates long content', () => {
		const config = getDefaultTestConfig();
		const todos = [createTodo('A very long task name that needs truncation', 'in_progress')];
		const result = renderTodosCompact(todos, config, 40, mockThemeColorFn);
		// Result should be reasonably short
		assert.ok(result.length < 100);
	});
});

describe('renderTodosExpanded', () => {
	test('returns empty array when todos is empty', () => {
		const config = getDefaultTestConfig();
		const result = renderTodosExpanded([], config, 80, mockThemeColorFn);
		assert.deepStrictEqual(result, []);
	});

	test('returns all complete message when all done', () => {
		const config = getDefaultTestConfig();
		const todos = [
			createTodo('Task 1', 'completed'),
			createTodo('Task 2', 'completed'),
		];
		const result = renderTodosExpanded(todos, config, 80, mockThemeColorFn);
		assert.ok(result.length > 0);
		assert.ok(result[0].includes('All todos complete'));
	});

	test('shows in-progress task first', () => {
		const config = getDefaultTestConfig();
		const todos = [
			createTodo('Done task', 'completed'),
			createTodo('Current task', 'in_progress'),
		];
		const result = renderTodosExpanded(todos, config, 80, mockThemeColorFn);
		assert.ok(result[0].includes('Current task'));
	});

	test('includes all todo items with status icons', () => {
		const config = getDefaultTestConfig();
		const todos = [
			createTodo('Pending task', 'pending'),
			createTodo('In progress task', 'in_progress'),
			createTodo('Completed task', 'completed'),
		];
		const result = renderTodosExpanded(todos, config, 80, mockThemeColorFn);
		// Should have summary line + todo items
		assert.ok(result.length >= 3);
	});

	test('shows "and X more" when many todos', () => {
		const config = getDefaultTestConfig();
		const todos = Array(12).fill(null).map((_, i) => createTodo(`Task ${i}`, 'pending'));
		const result = renderTodosExpanded(todos, config, 80, mockThemeColorFn);
		const lastLine = result[result.length - 1];
		assert.ok(lastLine.includes('more'));
	});
});

describe('getTodoSummary', () => {
	test('returns empty string when todos is empty', () => {
		const result = getTodoSummary([]);
		assert.equal(result, '');
	});

	test('returns "all complete" when all done', () => {
		const todos = [
			createTodo('Task 1', 'completed'),
			createTodo('Task 2', 'completed'),
		];
		const result = getTodoSummary(todos);
		assert.ok(result.includes('All complete') || result.includes('2/2'));
	});

	test('shows in-progress indicator when task in progress', () => {
		const todos = [
			createTodo('Task 1', 'completed'),
			createTodo('Task 2', 'in_progress'),
		];
		const result = getTodoSummary(todos);
		assert.ok(result.includes('▸') || result.includes('1/2'));
	});

	test('returns progress when pending only', () => {
		const todos = [
			createTodo('Task 1', 'pending'),
			createTodo('Task 2', 'pending'),
		];
		const result = getTodoSummary(todos);
		assert.ok(result.includes('0/2'));
	});
});

describe('getCompletionPercentage', () => {
	test('returns 0 for empty todos', () => {
		const result = getCompletionPercentage([]);
		assert.equal(result, 0);
	});

	test('returns 0 when none complete', () => {
		const todos = [
			createTodo('Task 1', 'pending'),
			createTodo('Task 2', 'in_progress'),
		];
		const result = getCompletionPercentage(todos);
		assert.equal(result, 0);
	});

	test('returns 100 when all complete', () => {
		const todos = [
			createTodo('Task 1', 'completed'),
			createTodo('Task 2', 'completed'),
		];
		const result = getCompletionPercentage(todos);
		assert.equal(result, 100);
	});

	test('returns correct percentage for partial completion', () => {
		const todos = [
			createTodo('Task 1', 'completed'),
			createTodo('Task 2', 'completed'),
			createTodo('Task 3', 'pending'),
			createTodo('Task 4', 'pending'),
		];
		const result = getCompletionPercentage(todos);
		assert.equal(result, 50);
	});
});

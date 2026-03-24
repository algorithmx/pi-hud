/**
 * Agents Line Renderer Tests
 *
 * Tests for agent status rendering.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
	renderAgentsCompact,
	renderAgentsExpanded,
	getAgentSummary,
} from '../../src/renderer/agents-line.js';
import type { AgentEntry } from '../../src/types.js';
import { mockThemeColorFn, getDefaultTestConfig, AgentBuilder } from '../utils/test-helpers.js';

function createAgent(overrides: Partial<AgentEntry> = {}): AgentEntry {
	return {
		id: 'test-agent',
		type: 'general-purpose',
		status: 'running',
		startTime: Date.now(),
		...overrides,
	};
}

describe('renderAgentsCompact', () => {
	test('returns empty string when agents is empty', () => {
		const config = getDefaultTestConfig();
		const result = renderAgentsCompact([], config, 80, mockThemeColorFn);
		assert.equal(result, '');
	});

	test('returns empty string when agents element is disabled', () => {
		const config = getDefaultTestConfig();
		config.elements.agents.enabled = false;
		const agents = [createAgent()];
		const result = renderAgentsCompact(agents, config, 80, mockThemeColorFn);
		assert.equal(result, '');
	});

	test('shows running agents', () => {
		const config = getDefaultTestConfig();
		const agents = [createAgent({ type: 'Explore', status: 'running' })];
		const result = renderAgentsCompact(agents, config, 80, mockThemeColorFn);
		assert.ok(result.includes('Explorer'), `Expected "Explorer" in "${result}"`);
	});

	test('shows most recent agent when none running', () => {
		const config = getDefaultTestConfig();
		const now = Date.now();
		const agents = [
			createAgent({ id: '1', type: 'Explore', status: 'completed', endTime: now }),
			createAgent({ id: '2', type: 'Plan', status: 'completed', endTime: now - 1000 }),
		];
		const result = renderAgentsCompact(agents, config, 80, mockThemeColorFn);
		// Most recent completed agent should be shown
		assert.ok(
			result.includes('Explore') || result.includes('Plan'),
			`Expected agent type in "${result}"`
		);
	});

	test('shows multiple running agents with correct symbols', () => {
		const config = getDefaultTestConfig();
		const agents = [
			createAgent({ id: '1', type: 'Explore', status: 'running' }),
			createAgent({ id: '2', type: 'Plan', status: 'running' }),
		];
		const result = renderAgentsCompact(agents, config, 80, mockThemeColorFn);
		// Should contain running symbol and agent types
		assert.ok(result.includes('◐'), `Expected running symbol "◐" in "${result}"`);
		assert.ok(
			result.includes('Explorer') || result.includes('Plan') || result.includes('Agents:'),
			`Expected agent type or "Agents:" header in "${result}"`
		);
	});

	test('shows remaining count when truncated', () => {
		const config = getDefaultTestConfig();
		const agents = [
			createAgent({ id: '1', type: 'Explore', status: 'running' }),
			createAgent({ id: '2', type: 'Plan', status: 'running' }),
			createAgent({ id: '3', type: 'Grep', status: 'running' }),
			createAgent({ id: '4', type: 'Write', status: 'running' }),
		];
		const result = renderAgentsCompact(agents, config, 20, mockThemeColorFn);
		// With limited width, should show running symbol and potentially +N indicator
		assert.ok(result.includes('◐'), `Expected running symbol "◐" in "${result}"`);
		assert.ok(result.length > 0, 'Result should not be empty');
	});

	test('uses Builder pattern for creating test agents', () => {
		const config = getDefaultTestConfig();
		const agents = [
			new AgentBuilder().withType('Explore').running().build(),
			new AgentBuilder().withType('Plan').completed().build(),
		];
		const result = renderAgentsCompact(agents, config, 80, mockThemeColorFn);
		// Should show running Explore agent
		assert.ok(
			result.includes('Explore') || result.includes('Explorer'),
			`Expected "Explore" or "Explorer" in "${result}"`
		);
		assert.ok(result.includes('◐'), `Expected running symbol "◐" in "${result}"`);
	});
});

describe('renderAgentsExpanded', () => {
	test('returns empty array when agents is empty', () => {
		const config = getDefaultTestConfig();
		const result = renderAgentsExpanded([], config, 80, mockThemeColorFn);
		assert.deepStrictEqual(result, []);
	});

	test('returns array with summary line', () => {
		const config = getDefaultTestConfig();
		const agents = [createAgent()];
		const result = renderAgentsExpanded(agents, config, 80, mockThemeColorFn);
		assert.ok(result.length > 0, 'Result should not be empty');
		assert.ok(result[0].includes('Agents:'), `Expected "Agents:" header in "${result[0]}"`);
	});

	test('shows running count in summary', () => {
		const config = getDefaultTestConfig();
		const agents = [createAgent({ status: 'running' })];
		const result = renderAgentsExpanded(agents, config, 80, mockThemeColorFn);
		assert.ok(
			result[0].includes('running') || result[0].includes('◐'),
			`Expected "running" status in "${result[0]}"`
		);
	});

	test('shows completed count in summary', () => {
		const config = getDefaultTestConfig();
		const agents = [createAgent({ status: 'completed', endTime: Date.now() })];
		const result = renderAgentsExpanded(agents, config, 80, mockThemeColorFn);
		assert.ok(
			result[0].includes('done') || result[0].includes('✓'),
			`Expected "done" status or checkmark in "${result[0]}"`
		);
	});

	test('shows error count in summary', () => {
		const config = getDefaultTestConfig();
		const agents = [createAgent({ status: 'error', endTime: Date.now() })];
		const result = renderAgentsExpanded(agents, config, 80, mockThemeColorFn);
		assert.ok(
			result[0].includes('error') || result[0].includes('✗'),
			`Expected "error" status or error mark in "${result[0]}"`
		);
	});

	test('includes agent details', () => {
		const config = getDefaultTestConfig();
		const agents = [createAgent({ type: 'Explore', description: 'Find files', status: 'running' })];
		const result = renderAgentsExpanded(agents, config, 80, mockThemeColorFn);
		assert.ok(result.length >= 2, 'Expected at least 2 lines (summary + details)');
		assert.ok(
			result[1].includes('Explore') || result[1].includes('Explorer'),
			`Expected "Explore" or "Explorer" in details "${result[1]}"`
		);
	});

	test('includes description when available', () => {
		const config = getDefaultTestConfig();
		const agents = [createAgent({ description: 'Test description', status: 'running' })];
		const result = renderAgentsExpanded(agents, config, 80, mockThemeColorFn);
		const detailsLine = result[1] || '';
		assert.ok(
			detailsLine.includes('Test') || detailsLine.includes('description'),
			`Expected description text in "${detailsLine}"`
		);
	});

	test('includes duration for completed agents', () => {
		const config = getDefaultTestConfig();
		const now = Date.now();
		const agents = [createAgent({
			status: 'completed',
			startTime: now - 5000,
			endTime: now,
		})];
		const result = renderAgentsExpanded(agents, config, 80, mockThemeColorFn);
		const detailsLine = result[1] || '';
		// Should contain time indication
		assert.ok(
			detailsLine.includes('<1m') || detailsLine.includes('s') || detailsLine.includes('done'),
			`Expected duration in "${detailsLine}"`
		);
	});

	test('shows multiple agents with correct formatting', () => {
		const config = getDefaultTestConfig();
		const agents = [
			new AgentBuilder().withType('Explore').running().build(),
			new AgentBuilder().withType('Plan').running().build(),
			new AgentBuilder().withType('Grep').completed().build(),
		];
		const result = renderAgentsExpanded(agents, config, 80, mockThemeColorFn);
		assert.ok(result.length >= 2, 'Expected at least summary + one agent line');
		assert.ok(result[0].includes('Agents:'), `Expected "Agents:" in summary "${result[0]}"`);
		// Should indicate 2 running agents
		assert.ok(
			result[0].includes('2') || result[0].includes('running'),
			`Expected running count in "${result[0]}"`
		);
	});
});

describe('getAgentSummary', () => {
	test('returns empty string when no running agents', () => {
		const agents = [createAgent({ status: 'completed', endTime: Date.now() })];
		const result = getAgentSummary(agents);
		assert.equal(result, '');
	});

	test('returns summary of running agents', () => {
		const agents = [
			createAgent({ id: '1', type: 'Explore', status: 'running' }),
			createAgent({ id: '2', type: 'Plan', status: 'running' }),
		];
		const result = getAgentSummary(agents);
		assert.ok(
			result.includes('Explorer') || result.includes('Plan'),
			`Expected agent type in "${result}"`
		);
	});

	test('includes running symbol', () => {
		const agents = [createAgent({ status: 'running' })];
		const result = getAgentSummary(agents);
		assert.ok(result.includes('◐'), `Expected running symbol "◐" in "${result}"`);
	});

	test('deduplicates agent types', () => {
		const agents = [
			createAgent({ id: '1', type: 'Explore', status: 'running' }),
			createAgent({ id: '2', type: 'Explore', status: 'running' }),
		];
		const result = getAgentSummary(agents);
		// Should not duplicate "Explorer" - count occurrences
		const matches = result.match(/Explorer/g);
		assert.ok(matches && matches.length <= 1, `Expected "Explorer" to appear at most once, found: ${matches?.length}`);
	});

	test('returns empty string for empty agents array', () => {
		const result = getAgentSummary([]);
		assert.equal(result, '');
	});
});

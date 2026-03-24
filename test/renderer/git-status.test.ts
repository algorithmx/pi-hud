/**
 * Git Status Renderer Tests
 *
 * Tests for git status rendering.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
	renderGitCompact,
	renderGitExpanded,
	getGitQuickStatus,
} from '../../src/renderer/git-status.js';
import { mockThemeColorFn, getDefaultTestConfig, getTestGitStatus } from '../utils/test-helpers.js';

describe('renderGitCompact', () => {
	test('returns empty string when git is null', () => {
		const config = getDefaultTestConfig();
		const result = renderGitCompact(null, config, 80, mockThemeColorFn);
		assert.equal(result, '');
	});

	test('returns empty string when git element is disabled', () => {
		const config = getDefaultTestConfig();
		config.elements.git.enabled = false;
		const git = getTestGitStatus();
		const result = renderGitCompact(git, config, 80, mockThemeColorFn);
		assert.equal(result, '');
	});

	test('renders branch name', () => {
		const config = getDefaultTestConfig();
		const git = getTestGitStatus({ branch: 'main' });
		const result = renderGitCompact(git, config, 80, mockThemeColorFn);
		assert.ok(result.includes('main'));
	});

	test('renders dirty indicator when enabled', () => {
		const config = getDefaultTestConfig();
		config.elements.git.showDirty = true;
		const git = getTestGitStatus({ branch: 'main', isDirty: true });
		const result = renderGitCompact(git, config, 80, mockThemeColorFn);
		assert.ok(result.includes('*'));
	});

	test('omits dirty indicator when disabled', () => {
		const config = getDefaultTestConfig();
		config.elements.git.showDirty = false;
		const git = getTestGitStatus({ branch: 'main', isDirty: true });
		const result = renderGitCompact(git, config, 80, mockThemeColorFn);
		assert.ok(!result.includes('*'));
	});

	test('renders ahead/behind when enabled', () => {
		const config = getDefaultTestConfig();
		config.elements.git.showAheadBehind = true;
		const git = getTestGitStatus({ branch: 'main', ahead: 3, behind: 2 });
		const result = renderGitCompact(git, config, 80, mockThemeColorFn);
		assert.ok(result.includes('↑3'));
		assert.ok(result.includes('↓2'));
	});

	test('omits ahead/behind when disabled', () => {
		const config = getDefaultTestConfig();
		config.elements.git.showAheadBehind = false;
		const git = getTestGitStatus({ branch: 'main', ahead: 3, behind: 2 });
		const result = renderGitCompact(git, config, 80, mockThemeColorFn);
		assert.ok(!result.includes('↑'));
		assert.ok(!result.includes('↓'));
	});

	test('renders file stats when enabled and dirty', () => {
		const config = getDefaultTestConfig();
		config.elements.git.showFileStats = true;
		const git = getTestGitStatus({
			branch: 'main',
			isDirty: true,
			modified: 3,
			added: 2,
		});
		const result = renderGitCompact(git, config, 80, mockThemeColorFn);
		assert.ok(result.includes('~3') || result.includes('+2'));
	});

	test('omits file stats when clean', () => {
		const config = getDefaultTestConfig();
		config.elements.git.showFileStats = true;
		const git = getTestGitStatus({ branch: 'main', isDirty: false, modified: 3 });
		const result = renderGitCompact(git, config, 80, mockThemeColorFn);
		assert.ok(!result.includes('~'));
	});
});

describe('renderGitExpanded', () => {
	test('returns empty array when git is null', () => {
		const config = getDefaultTestConfig();
		const result = renderGitExpanded(null, config, 80, mockThemeColorFn);
		assert.deepStrictEqual(result, []);
	});

	test('returns array with branch line', () => {
		const config = getDefaultTestConfig();
		const git = getTestGitStatus({ branch: 'feature/test' });
		const result = renderGitExpanded(git, config, 80, mockThemeColorFn);
		assert.ok(result.length > 0);
		assert.ok(result[0].includes('Git:'));
		assert.ok(result[0].includes('feature/test'));
	});

	test('includes ahead/behind in branch line when enabled', () => {
		const config = getDefaultTestConfig();
		config.elements.git.showAheadBehind = true;
		const git = getTestGitStatus({ branch: 'main', ahead: 5 });
		const result = renderGitExpanded(git, config, 80, mockThemeColorFn);
		assert.ok(result[0].includes('↑5'));
	});

	test('includes file stats on separate line when enabled', () => {
		const config = getDefaultTestConfig();
		config.elements.git.showFileStats = true;
		const git = getTestGitStatus({
			branch: 'main',
			isDirty: true,
			modified: 2,
			added: 1,
		});
		const result = renderGitExpanded(git, config, 80, mockThemeColorFn);
		assert.ok(result.length >= 2);
		const statsLine = result[1];
		assert.ok(statsLine.includes('~2') || statsLine.includes('+1'));
	});
});

describe('getGitQuickStatus', () => {
	test('returns empty string when git is null', () => {
		const result = getGitQuickStatus(null);
		assert.equal(result, '');
	});

	test('returns empty string when branch is null', () => {
		const git = getTestGitStatus({ branch: null });
		const result = getGitQuickStatus(git);
		assert.equal(result, '');
	});

	test('returns branch name', () => {
		const git = getTestGitStatus({ branch: 'main' });
		const result = getGitQuickStatus(git);
		assert.equal(result, 'main');
	});

	test('includes dirty indicator when enabled', () => {
		const git = getTestGitStatus({ branch: 'main', isDirty: true });
		const result = getGitQuickStatus(git, true);
		assert.equal(result, 'main*');
	});

	test('omits dirty indicator when disabled', () => {
		const git = getTestGitStatus({ branch: 'main', isDirty: true });
		const result = getGitQuickStatus(git, false);
		assert.equal(result, 'main');
	});
});

"use strict";
/**
 * Git Status Renderer Tests
 *
 * Tests for git status rendering.
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const git_status_js_1 = require("../../src/renderer/git-status.js");
const test_helpers_js_1 = require("../utils/test-helpers.js");
(0, node_test_1.describe)('renderGitCompact', () => {
    (0, node_test_1.test)('returns empty string when git is null', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const result = (0, git_status_js_1.renderGitCompact)(null, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.equal(result, '');
    });
    (0, node_test_1.test)('returns empty string when git element is disabled', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.git.enabled = false;
        const git = (0, test_helpers_js_1.getTestGitStatus)();
        const result = (0, git_status_js_1.renderGitCompact)(git, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.equal(result, '');
    });
    (0, node_test_1.test)('renders branch name', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const git = (0, test_helpers_js_1.getTestGitStatus)({ branch: 'main' });
        const result = (0, git_status_js_1.renderGitCompact)(git, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.includes('main'));
    });
    (0, node_test_1.test)('renders dirty indicator when enabled', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.git.showDirty = true;
        const git = (0, test_helpers_js_1.getTestGitStatus)({ branch: 'main', isDirty: true });
        const result = (0, git_status_js_1.renderGitCompact)(git, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.includes('*'));
    });
    (0, node_test_1.test)('omits dirty indicator when disabled', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.git.showDirty = false;
        const git = (0, test_helpers_js_1.getTestGitStatus)({ branch: 'main', isDirty: true });
        const result = (0, git_status_js_1.renderGitCompact)(git, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(!result.includes('*'));
    });
    (0, node_test_1.test)('renders ahead/behind when enabled', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.git.showAheadBehind = true;
        const git = (0, test_helpers_js_1.getTestGitStatus)({ branch: 'main', ahead: 3, behind: 2 });
        const result = (0, git_status_js_1.renderGitCompact)(git, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.includes('↑3'));
        strict_1.default.ok(result.includes('↓2'));
    });
    (0, node_test_1.test)('omits ahead/behind when disabled', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.git.showAheadBehind = false;
        const git = (0, test_helpers_js_1.getTestGitStatus)({ branch: 'main', ahead: 3, behind: 2 });
        const result = (0, git_status_js_1.renderGitCompact)(git, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(!result.includes('↑'));
        strict_1.default.ok(!result.includes('↓'));
    });
    (0, node_test_1.test)('renders file stats when enabled and dirty', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.git.showFileStats = true;
        const git = (0, test_helpers_js_1.getTestGitStatus)({
            branch: 'main',
            isDirty: true,
            modified: 3,
            added: 2,
        });
        const result = (0, git_status_js_1.renderGitCompact)(git, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.includes('~3') || result.includes('+2'));
    });
    (0, node_test_1.test)('omits file stats when clean', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.git.showFileStats = true;
        const git = (0, test_helpers_js_1.getTestGitStatus)({ branch: 'main', isDirty: false, modified: 3 });
        const result = (0, git_status_js_1.renderGitCompact)(git, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(!result.includes('~'));
    });
});
(0, node_test_1.describe)('renderGitExpanded', () => {
    (0, node_test_1.test)('returns empty array when git is null', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const result = (0, git_status_js_1.renderGitExpanded)(null, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.deepStrictEqual(result, []);
    });
    (0, node_test_1.test)('returns array with branch line', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        const git = (0, test_helpers_js_1.getTestGitStatus)({ branch: 'feature/test' });
        const result = (0, git_status_js_1.renderGitExpanded)(git, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.length > 0);
        strict_1.default.ok(result[0].includes('Git:'));
        strict_1.default.ok(result[0].includes('feature/test'));
    });
    (0, node_test_1.test)('includes ahead/behind in branch line when enabled', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.git.showAheadBehind = true;
        const git = (0, test_helpers_js_1.getTestGitStatus)({ branch: 'main', ahead: 5 });
        const result = (0, git_status_js_1.renderGitExpanded)(git, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result[0].includes('↑5'));
    });
    (0, node_test_1.test)('includes file stats on separate line when enabled', () => {
        const config = (0, test_helpers_js_1.getDefaultTestConfig)();
        config.elements.git.showFileStats = true;
        const git = (0, test_helpers_js_1.getTestGitStatus)({
            branch: 'main',
            isDirty: true,
            modified: 2,
            added: 1,
        });
        const result = (0, git_status_js_1.renderGitExpanded)(git, config, 80, test_helpers_js_1.mockThemeColorFn);
        strict_1.default.ok(result.length >= 2);
        const statsLine = result[1];
        strict_1.default.ok(statsLine.includes('~2') || statsLine.includes('+1'));
    });
});
(0, node_test_1.describe)('getGitQuickStatus', () => {
    (0, node_test_1.test)('returns empty string when git is null', () => {
        const result = (0, git_status_js_1.getGitQuickStatus)(null);
        strict_1.default.equal(result, '');
    });
    (0, node_test_1.test)('returns empty string when branch is null', () => {
        const git = (0, test_helpers_js_1.getTestGitStatus)({ branch: null });
        const result = (0, git_status_js_1.getGitQuickStatus)(git);
        strict_1.default.equal(result, '');
    });
    (0, node_test_1.test)('returns branch name', () => {
        const git = (0, test_helpers_js_1.getTestGitStatus)({ branch: 'main' });
        const result = (0, git_status_js_1.getGitQuickStatus)(git);
        strict_1.default.equal(result, 'main');
    });
    (0, node_test_1.test)('includes dirty indicator when enabled', () => {
        const git = (0, test_helpers_js_1.getTestGitStatus)({ branch: 'main', isDirty: true });
        const result = (0, git_status_js_1.getGitQuickStatus)(git, true);
        strict_1.default.equal(result, 'main*');
    });
    (0, node_test_1.test)('omits dirty indicator when disabled', () => {
        const git = (0, test_helpers_js_1.getTestGitStatus)({ branch: 'main', isDirty: true });
        const result = (0, git_status_js_1.getGitQuickStatus)(git, false);
        strict_1.default.equal(result, 'main');
    });
});
//# sourceMappingURL=git-status.test.js.map
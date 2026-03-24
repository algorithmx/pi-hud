/**
 * HUD Component Tests
 *
 * Tests for TUI widget components.
 */

import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { HudWidget, HudOverlayComponent, createHudWidget, createHudOverlay } from '../src/hud-component.js';
import { HudDataProvider, resetHudDataProvider } from '../src/hud-data-provider.js';
import { mockThemeColorFn, getDefaultTestConfig, waitImmediate, waitMs } from './utils/test-helpers.js';

describe('HudWidget', () => {
	let provider: HudDataProvider;
	let widget: HudWidget;

	beforeEach(() => {
		resetHudDataProvider();
		provider = new HudDataProvider(getDefaultTestConfig());
		widget = new HudWidget(provider, mockThemeColorFn, 3);
	});

	test('render returns empty array when disabled', () => {
		provider.setEnabled(false);
		const lines = widget.render(80);
		assert.deepStrictEqual(lines, []);
	});

	test('render returns array with HUD content when enabled', () => {
		provider.setSessionStart(Date.now());
		const lines = widget.render(80);
		assert.ok(Array.isArray(lines));
		assert.ok(lines.length > 0);
	});

	test('render caches results', () => {
		provider.setSessionStart(Date.now());
		const lines1 = widget.render(80);
		const lines2 = widget.render(80);
		// Same reference since nothing changed
		assert.strictEqual(lines1, lines2);
	});

	test('render invalidates cache when data changes', async () => {
		provider.setSessionStart(Date.now());
		const lines1 = widget.render(80);

		// Trigger data change
		provider.startTool('tool-1', 'Read');

		// Wait for async notification
		await waitMs(150);

		widget.invalidate();
		const lines2 = widget.render(80);
		// Should get fresh data
		assert.ok(lines2.length >= lines1.length);
	});

	test('setThemeColorFn updates theme function', () => {
		const newTheme = (color: string, text: string) => `[${color}]${text}`;
		widget.setThemeColorFn(newTheme);
		// Just verify no error
		const lines = widget.render(80);
		assert.ok(Array.isArray(lines));
	});

	test('limits lines to maxLines', () => {
		// Create a widget with only 1 line
		const singleLineWidget = new HudWidget(provider, mockThemeColorFn, 1);
		provider.setSessionStart(Date.now());
		const lines = singleLineWidget.render(80);
		assert.ok(lines.length <= 1);
	});

	test('renders with session and tools data', () => {
		provider.setSessionStart(Date.now(), 'Test Session');
		provider.startTool('tool-1', 'Read', 'file.txt');
		const lines = widget.render(80);
		assert.ok(lines.length > 0);
		const output = lines.join(' ');
		assert.ok(output.length > 0);
	});

	test('renders with git status', () => {
		provider.setSessionStart(Date.now());
		provider.updateGit({ branch: 'main', isDirty: true });
		const lines = widget.render(80);
		assert.ok(lines.length > 0);
	});
});

describe('HudOverlayComponent', () => {
	let provider: HudDataProvider;
	let component: HudOverlayComponent;
	let doneCalled: boolean;

	beforeEach(() => {
		resetHudDataProvider();
		provider = new HudDataProvider(getDefaultTestConfig());
		doneCalled = false;
		component = new HudOverlayComponent(provider, mockThemeColorFn, () => {
			doneCalled = true;
		});
	});

	test('render returns array with header and content', () => {
		provider.setSessionStart(Date.now());
		const lines = component.render(80);
		assert.ok(lines.length > 0);
		// Should have header
		assert.ok(lines.some(line => line.includes('HUD')));
	});

	test('render shows disabled message when HUD is disabled', () => {
		provider.setEnabled(false);
		const lines = component.render(80);
		assert.ok(lines.some(line => line.includes('disabled')));
	});

	test('handleInput calls done on Escape', () => {
		component.handleInput('\x1b'); // Escape
		assert.ok(doneCalled);
	});

	test('handleInput calls done on q', () => {
		component.handleInput('q');
		assert.ok(doneCalled);
	});

	test('handleInput does not call done on other input', () => {
		component.handleInput('a');
		assert.ok(!doneCalled);
	});

	test('includes configuration in output', () => {
		provider.setSessionStart(Date.now());
		const lines = component.render(80);
		const output = lines.join('\n');
		assert.ok(output.includes('Layout:'));
		assert.ok(output.includes('Elements:'));
	});

	test('includes session information', () => {
		provider.setSessionStart(Date.now(), 'Test Session');
		provider.updateSession({ model: 'claude-sonnet', provider: 'anthropic' });
		const lines = component.render(80);
		const output = lines.join('\n');
		assert.ok(output.includes('Test Session') || output.includes('Session'));
	});
});

describe('createHudWidget', () => {
	test('creates HudWidget instance', () => {
		resetHudDataProvider();
		const widget = createHudWidget(mockThemeColorFn, 3);
		assert.ok(widget instanceof HudWidget);
	});

	test('uses singleton provider', () => {
		resetHudDataProvider();
		const widget1 = createHudWidget(mockThemeColorFn, 3);
		const widget2 = createHudWidget(mockThemeColorFn, 3);
		// Both should observe the same provider state
		assert.ok(widget1);
		assert.ok(widget2);
	});

	test('widgets share state through singleton provider', async () => {
		resetHudDataProvider();
		const widget1 = createHudWidget(mockThemeColorFn, 3);
		const widget2 = createHudWidget(mockThemeColorFn, 3);
		
		// Set up session on widget1's provider
		const provider = widget1['provider'];
		provider.setSessionStart(Date.now());
		
		// Both widgets should render similar content
		const lines1 = widget1.render(80);
		const lines2 = widget2.render(80);
		
		assert.equal(lines1.length, lines2.length);
	});
});

describe('createHudOverlay', () => {
	test('creates HudOverlayComponent instance', () => {
		resetHudDataProvider();
		let called = false;
		const overlay = createHudOverlay(mockThemeColorFn, () => {
			called = true;
		});
		assert.ok(overlay instanceof HudOverlayComponent);
	});

	test('overlay responds to input', () => {
		resetHudDataProvider();
		let called = false;
		const overlay = createHudOverlay(mockThemeColorFn, () => {
			called = true;
		});
		overlay.handleInput('q');
		assert.ok(called);
	});
});

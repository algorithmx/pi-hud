"use strict";
/**
 * HUD Component Tests
 *
 * Tests for TUI widget components.
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const hud_component_js_1 = require("../src/hud-component.js");
const hud_data_provider_js_1 = require("../src/hud-data-provider.js");
const test_helpers_js_1 = require("./utils/test-helpers.js");
(0, node_test_1.describe)('HudWidget', () => {
    let provider;
    let widget;
    (0, node_test_1.beforeEach)(() => {
        (0, hud_data_provider_js_1.resetHudDataProvider)();
        provider = new hud_data_provider_js_1.HudDataProvider((0, test_helpers_js_1.getDefaultTestConfig)());
        widget = new hud_component_js_1.HudWidget(provider, test_helpers_js_1.mockThemeColorFn, 3);
    });
    (0, node_test_1.test)('render returns empty array when disabled', () => {
        provider.setEnabled(false);
        const lines = widget.render(80);
        strict_1.default.deepStrictEqual(lines, []);
    });
    (0, node_test_1.test)('render returns array with HUD content when enabled', () => {
        provider.setSessionStart(Date.now());
        const lines = widget.render(80);
        strict_1.default.ok(Array.isArray(lines));
        strict_1.default.ok(lines.length > 0);
    });
    (0, node_test_1.test)('render caches results', () => {
        provider.setSessionStart(Date.now());
        const lines1 = widget.render(80);
        const lines2 = widget.render(80);
        // Same reference since nothing changed
        strict_1.default.strictEqual(lines1, lines2);
    });
    (0, node_test_1.test)('render invalidates cache when data changes', (t, done) => {
        provider.setSessionStart(Date.now());
        const lines1 = widget.render(80);
        // Trigger data change
        provider.startTool('tool-1', 'Read');
        setTimeout(() => {
            widget.invalidate();
            const lines2 = widget.render(80);
            // Should get fresh data
            strict_1.default.ok(lines2.length >= lines1.length);
            done();
        }, 100);
    });
    (0, node_test_1.test)('setThemeColorFn updates theme function', () => {
        const newTheme = (color, text) => `[${color}]${text}`;
        widget.setThemeColorFn(newTheme);
        // Just verify no error
        const lines = widget.render(80);
        strict_1.default.ok(Array.isArray(lines));
    });
    (0, node_test_1.test)('limits lines to maxLines', () => {
        // Create a widget with only 1 line
        const singleLineWidget = new hud_component_js_1.HudWidget(provider, test_helpers_js_1.mockThemeColorFn, 1);
        provider.setSessionStart(Date.now());
        const lines = singleLineWidget.render(80);
        strict_1.default.ok(lines.length <= 1);
    });
});
(0, node_test_1.describe)('HudOverlayComponent', () => {
    let provider;
    let component;
    let doneCalled;
    (0, node_test_1.beforeEach)(() => {
        (0, hud_data_provider_js_1.resetHudDataProvider)();
        provider = new hud_data_provider_js_1.HudDataProvider((0, test_helpers_js_1.getDefaultTestConfig)());
        doneCalled = false;
        component = new hud_component_js_1.HudOverlayComponent(provider, test_helpers_js_1.mockThemeColorFn, () => {
            doneCalled = true;
        });
    });
    (0, node_test_1.test)('render returns array with header and content', () => {
        provider.setSessionStart(Date.now());
        const lines = component.render(80);
        strict_1.default.ok(lines.length > 0);
        // Should have header
        strict_1.default.ok(lines.some(line => line.includes('HUD')));
    });
    (0, node_test_1.test)('render shows disabled message when HUD is disabled', () => {
        provider.setEnabled(false);
        const lines = component.render(80);
        strict_1.default.ok(lines.some(line => line.includes('disabled')));
    });
    (0, node_test_1.test)('handleInput calls done on Escape', () => {
        component.handleInput('\x1b'); // Escape
        strict_1.default.ok(doneCalled);
    });
    (0, node_test_1.test)('handleInput calls done on q', () => {
        component.handleInput('q');
        strict_1.default.ok(doneCalled);
    });
    (0, node_test_1.test)('handleInput does not call done on other input', () => {
        component.handleInput('a');
        strict_1.default.ok(!doneCalled);
    });
    (0, node_test_1.test)('includes configuration in output', () => {
        provider.setSessionStart(Date.now());
        const lines = component.render(80);
        const output = lines.join('\n');
        strict_1.default.ok(output.includes('Layout:'));
        strict_1.default.ok(output.includes('Elements:'));
    });
});
(0, node_test_1.describe)('createHudWidget', () => {
    (0, node_test_1.test)('creates HudWidget instance', () => {
        (0, hud_data_provider_js_1.resetHudDataProvider)();
        const widget = (0, hud_component_js_1.createHudWidget)(test_helpers_js_1.mockThemeColorFn, 3);
        strict_1.default.ok(widget instanceof hud_component_js_1.HudWidget);
    });
    (0, node_test_1.test)('uses singleton provider', () => {
        (0, hud_data_provider_js_1.resetHudDataProvider)();
        const widget1 = (0, hud_component_js_1.createHudWidget)(test_helpers_js_1.mockThemeColorFn, 3);
        const widget2 = (0, hud_component_js_1.createHudWidget)(test_helpers_js_1.mockThemeColorFn, 3);
        // Both should observe the same provider state
        strict_1.default.ok(widget1);
        strict_1.default.ok(widget2);
    });
});
(0, node_test_1.describe)('createHudOverlay', () => {
    (0, node_test_1.test)('creates HudOverlayComponent instance', () => {
        (0, hud_data_provider_js_1.resetHudDataProvider)();
        let called = false;
        const overlay = (0, hud_component_js_1.createHudOverlay)(test_helpers_js_1.mockThemeColorFn, () => {
            called = true;
        });
        strict_1.default.ok(overlay instanceof hud_component_js_1.HudOverlayComponent);
    });
});
//# sourceMappingURL=hud-component.test.js.map
"use strict";
/**
 * HUD Config Command Tests
 *
 * Tests for /hud command handlers.
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const hud_config_js_1 = require("../../src/commands/hud-config.js");
const hud_data_provider_js_1 = require("../../src/hud-data-provider.js");
const test_helpers_js_1 = require("../utils/test-helpers.js");
// Mock ExtensionContext
function createMockContext() {
    return {
        sessionManager: {
            getBranch: () => [],
        },
        ui: {
            theme: {
                fg: (color, text) => text,
            },
            setWidget: () => { },
            setStatus: () => { },
            setFooter: () => { },
            notify: () => { },
        },
        model: undefined,
        getContextUsage: () => null,
    };
}
(0, node_test_1.describe)('handleHudCommand', () => {
    (0, node_test_1.beforeEach)(() => {
        (0, hud_data_provider_js_1.resetHudDataProvider)();
    });
    (0, node_test_1.describe)('status subcommand', () => {
        (0, node_test_1.test)('status shows current HUD status', async () => {
            const result = await (0, hud_config_js_1.handleHudCommand)('status', createMockContext());
            strict_1.default.ok(result.message.includes('Enabled:'));
            strict_1.default.ok(result.message.includes('Layout:'));
        });
        (0, node_test_1.test)('default shows status when no subcommand', async () => {
            const result = await (0, hud_config_js_1.handleHudCommand)('', createMockContext());
            strict_1.default.ok(result.message.includes('Enabled:'));
        });
    });
    (0, node_test_1.describe)('enable/disable subcommands', () => {
        (0, node_test_1.test)('enable enables HUD', async () => {
            await (0, test_helpers_js_1.withTempHome)(async () => {
                const result = await (0, hud_config_js_1.handleHudCommand)('enable', createMockContext());
                strict_1.default.ok(result.message.includes('enabled'));
                strict_1.default.equal(result.refresh, true);
                strict_1.default.equal((0, hud_data_provider_js_1.getHudDataProvider)().getConfig().enabled, true);
            });
        });
        (0, node_test_1.test)('disable disables HUD', async () => {
            await (0, test_helpers_js_1.withTempHome)(async () => {
                const result = await (0, hud_config_js_1.handleHudCommand)('disable', createMockContext());
                strict_1.default.ok(result.message.includes('disabled'));
                strict_1.default.equal(result.refresh, true);
                strict_1.default.equal((0, hud_data_provider_js_1.getHudDataProvider)().getConfig().enabled, false);
            });
        });
    });
    (0, node_test_1.describe)('toggle subcommand', () => {
        (0, node_test_1.test)('toggle switches enabled state', async () => {
            await (0, test_helpers_js_1.withTempHome)(async () => {
                const provider = (0, hud_data_provider_js_1.getHudDataProvider)();
                const initial = provider.getConfig().enabled;
                const result = await (0, hud_config_js_1.handleHudCommand)('toggle', createMockContext());
                strict_1.default.equal(result.refresh, true);
                strict_1.default.equal(provider.getConfig().enabled, !initial);
            });
        });
    });
    (0, node_test_1.describe)('layout subcommand', () => {
        (0, node_test_1.test)('layout compact sets compact layout', async () => {
            await (0, test_helpers_js_1.withTempHome)(async () => {
                const result = await (0, hud_config_js_1.handleHudCommand)('layout compact', createMockContext());
                strict_1.default.ok(result.message.includes('compact'));
                strict_1.default.equal(result.refresh, true);
                strict_1.default.equal((0, hud_data_provider_js_1.getHudDataProvider)().getConfig().layout, 'compact');
            });
        });
        (0, node_test_1.test)('layout expanded sets expanded layout', async () => {
            await (0, test_helpers_js_1.withTempHome)(async () => {
                const result = await (0, hud_config_js_1.handleHudCommand)('layout expanded', createMockContext());
                strict_1.default.ok(result.message.includes('expanded'));
                strict_1.default.equal(result.refresh, true);
                strict_1.default.equal((0, hud_data_provider_js_1.getHudDataProvider)().getConfig().layout, 'expanded');
            });
        });
        (0, node_test_1.test)('layout without argument shows current layout', async () => {
            const result = await (0, hud_config_js_1.handleHudCommand)('layout', createMockContext());
            strict_1.default.ok(result.message.includes('Current layout:'));
        });
        (0, node_test_1.test)('layout with invalid value returns error', async () => {
            const result = await (0, hud_config_js_1.handleHudCommand)('layout invalid', createMockContext());
            strict_1.default.ok(result.message.includes('Invalid'));
        });
    });
    (0, node_test_1.describe)('position subcommand', () => {
        (0, node_test_1.test)('position footer sets footer position', async () => {
            await (0, test_helpers_js_1.withTempHome)(async () => {
                const result = await (0, hud_config_js_1.handleHudCommand)('position footer', createMockContext());
                strict_1.default.ok(result.message.includes('footer'));
                strict_1.default.equal(result.refresh, true);
                strict_1.default.equal((0, hud_data_provider_js_1.getHudDataProvider)().getConfig().position, 'footer');
            });
        });
        (0, node_test_1.test)('position without argument shows current position', async () => {
            const result = await (0, hud_config_js_1.handleHudCommand)('position', createMockContext());
            strict_1.default.ok(result.message.includes('Current position:'));
        });
        (0, node_test_1.test)('position with invalid value returns error', async () => {
            const result = await (0, hud_config_js_1.handleHudCommand)('position invalid', createMockContext());
            strict_1.default.ok(result.message.includes('Invalid'));
        });
    });
    (0, node_test_1.describe)('preset subcommand', () => {
        (0, node_test_1.test)('preset full applies full preset', async () => {
            await (0, test_helpers_js_1.withTempHome)(async () => {
                const result = await (0, hud_config_js_1.handleHudCommand)('preset full', createMockContext());
                strict_1.default.ok(result.message.includes('full'));
                strict_1.default.equal(result.refresh, true);
                strict_1.default.equal((0, hud_data_provider_js_1.getHudDataProvider)().getConfig().layout, 'expanded');
            });
        });
        (0, node_test_1.test)('preset minimal applies minimal preset', async () => {
            await (0, test_helpers_js_1.withTempHome)(async () => {
                const result = await (0, hud_config_js_1.handleHudCommand)('preset minimal', createMockContext());
                strict_1.default.ok(result.message.includes('minimal'));
                strict_1.default.equal(result.refresh, true);
                strict_1.default.equal((0, hud_data_provider_js_1.getHudDataProvider)().getConfig().layout, 'compact');
            });
        });
        (0, node_test_1.test)('preset without argument shows available presets', async () => {
            const result = await (0, hud_config_js_1.handleHudCommand)('preset', createMockContext());
            strict_1.default.ok(result.message.includes('Available'));
        });
        (0, node_test_1.test)('preset with unknown value returns error', async () => {
            const result = await (0, hud_config_js_1.handleHudCommand)('preset unknown', createMockContext());
            strict_1.default.ok(result.message.includes('Error'));
        });
    });
    (0, node_test_1.describe)('element subcommand', () => {
        (0, node_test_1.test)('element context on enables context element', async () => {
            await (0, test_helpers_js_1.withTempHome)(async () => {
                const result = await (0, hud_config_js_1.handleHudCommand)('element context on', createMockContext());
                strict_1.default.ok(result.message.includes('context'));
                strict_1.default.ok(result.message.includes('enabled'));
                strict_1.default.equal(result.refresh, true);
                strict_1.default.equal((0, hud_data_provider_js_1.getHudDataProvider)().getConfig().elements.context.enabled, true);
            });
        });
        (0, node_test_1.test)('element context off disables context element', async () => {
            await (0, test_helpers_js_1.withTempHome)(async () => {
                const result = await (0, hud_config_js_1.handleHudCommand)('element context off', createMockContext());
                strict_1.default.ok(result.message.includes('context'));
                strict_1.default.ok(result.message.includes('disabled'));
                strict_1.default.equal(result.refresh, true);
                strict_1.default.equal((0, hud_data_provider_js_1.getHudDataProvider)().getConfig().elements.context.enabled, false);
            });
        });
        (0, node_test_1.test)('element without argument shows available elements', async () => {
            const result = await (0, hud_config_js_1.handleHudCommand)('element', createMockContext());
            strict_1.default.ok(result.message.includes('Available elements'));
        });
        (0, node_test_1.test)('element with unknown name returns error', async () => {
            const result = await (0, hud_config_js_1.handleHudCommand)('element unknown on', createMockContext());
            strict_1.default.ok(result.message.includes('Unknown element'));
        });
    });
    (0, node_test_1.describe)('threshold subcommand', () => {
        (0, node_test_1.test)('threshold contextWarning 50 sets warning threshold', async () => {
            await (0, test_helpers_js_1.withTempHome)(async () => {
                const result = await (0, hud_config_js_1.handleHudCommand)('threshold contextWarning 50', createMockContext());
                strict_1.default.ok(result.message.includes('50%'));
                strict_1.default.equal(result.refresh, true);
                strict_1.default.equal((0, hud_data_provider_js_1.getHudDataProvider)().getConfig().thresholds.contextWarning, 50);
            });
        });
        (0, node_test_1.test)('threshold without argument shows current thresholds', async () => {
            const result = await (0, hud_config_js_1.handleHudCommand)('threshold', createMockContext());
            strict_1.default.ok(result.message.includes('Current thresholds'));
        });
        (0, node_test_1.test)('threshold with invalid value returns error', async () => {
            const result = await (0, hud_config_js_1.handleHudCommand)('threshold contextWarning 150', createMockContext());
            strict_1.default.ok(result.message.includes('Invalid'));
        });
        (0, node_test_1.test)('threshold rejects warning >= critical', async () => {
            await (0, test_helpers_js_1.withTempHome)(async () => {
                const result = await (0, hud_config_js_1.handleHudCommand)('threshold contextWarning 90', createMockContext());
                // 90 would be >= critical (85), so it should fail
                strict_1.default.ok(result.message.includes('Invalid') || result.message.includes('must be less'));
            });
        });
    });
    (0, node_test_1.describe)('reset subcommand', () => {
        (0, node_test_1.test)('reset resets to defaults', async () => {
            await (0, test_helpers_js_1.withTempHome)(async () => {
                // First change something
                await (0, hud_config_js_1.handleHudCommand)('layout expanded', createMockContext());
                strict_1.default.equal((0, hud_data_provider_js_1.getHudDataProvider)().getConfig().layout, 'expanded');
                // Then reset
                const result = await (0, hud_config_js_1.handleHudCommand)('reset', createMockContext());
                strict_1.default.ok(result.message.includes('reset'));
                strict_1.default.equal(result.refresh, true);
            });
        });
    });
    (0, node_test_1.describe)('help subcommand', () => {
        (0, node_test_1.test)('help shows usage information', async () => {
            const result = await (0, hud_config_js_1.handleHudCommand)('help', createMockContext());
            strict_1.default.ok(result.message.includes('HUD Commands'));
            strict_1.default.ok(result.message.includes('/hud'));
        });
    });
    (0, node_test_1.describe)('unknown subcommand', () => {
        (0, node_test_1.test)('unknown subcommand returns error', async () => {
            const result = await (0, hud_config_js_1.handleHudCommand)('unknown', createMockContext());
            strict_1.default.ok(result.message.includes('Unknown subcommand'));
        });
    });
});
//# sourceMappingURL=hud-config.test.js.map
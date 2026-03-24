"use strict";
/**
 * Configuration Tests
 *
 * Tests for configuration loading, validation, presets, and persistence.
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const node_fs_1 = require("node:fs");
const path = __importStar(require("node:path"));
const config_js_1 = require("../src/config.js");
const test_helpers_js_1 = require("./utils/test-helpers.js");
(0, node_test_1.describe)('DEFAULT_CONFIG', () => {
    (0, node_test_1.test)('has all required top-level properties', () => {
        strict_1.default.equal(typeof config_js_1.DEFAULT_CONFIG.enabled, 'boolean');
        strict_1.default.ok(['footer', 'above-editor', 'below-editor'].includes(config_js_1.DEFAULT_CONFIG.position));
        strict_1.default.ok(['compact', 'expanded'].includes(config_js_1.DEFAULT_CONFIG.layout));
        strict_1.default.equal(typeof config_js_1.DEFAULT_CONFIG.elements, 'object');
        strict_1.default.equal(typeof config_js_1.DEFAULT_CONFIG.thresholds, 'object');
        strict_1.default.equal(typeof config_js_1.DEFAULT_CONFIG.colors, 'object');
    });
    (0, node_test_1.test)('has all required element configurations', () => {
        const elements = config_js_1.DEFAULT_CONFIG.elements;
        strict_1.default.ok('context' in elements);
        strict_1.default.ok('tools' in elements);
        strict_1.default.ok('git' in elements);
        strict_1.default.ok('agents' in elements);
        strict_1.default.ok('todos' in elements);
        strict_1.default.ok('session' in elements);
        strict_1.default.ok('usage' in elements);
    });
    (0, node_test_1.test)('has valid threshold values', () => {
        strict_1.default.ok(config_js_1.DEFAULT_CONFIG.thresholds.contextWarning >= 0);
        strict_1.default.ok(config_js_1.DEFAULT_CONFIG.thresholds.contextWarning <= 100);
        strict_1.default.ok(config_js_1.DEFAULT_CONFIG.thresholds.contextCritical >= 0);
        strict_1.default.ok(config_js_1.DEFAULT_CONFIG.thresholds.contextCritical <= 100);
        strict_1.default.ok(config_js_1.DEFAULT_CONFIG.thresholds.contextWarning < config_js_1.DEFAULT_CONFIG.thresholds.contextCritical);
    });
});
(0, node_test_1.describe)('PRESETS', () => {
    (0, node_test_1.test)('has expected presets', () => {
        strict_1.default.ok('full' in config_js_1.PRESETS);
        strict_1.default.ok('essential' in config_js_1.PRESETS);
        strict_1.default.ok('minimal' in config_js_1.PRESETS);
    });
    (0, node_test_1.test)('full preset enables all elements', () => {
        const preset = config_js_1.PRESETS.full;
        strict_1.default.equal(preset.layout, 'expanded');
        strict_1.default.ok(preset.elements);
    });
    (0, node_test_1.test)('minimal preset disables most elements', () => {
        const preset = config_js_1.PRESETS.minimal;
        strict_1.default.equal(preset.layout, 'compact');
        // Minimal should have fewer elements enabled
        const elements = preset.elements;
        strict_1.default.equal(elements.agents?.enabled, false);
        strict_1.default.equal(elements.todos?.enabled, false);
    });
});
(0, node_test_1.describe)('loadConfig', () => {
    (0, node_test_1.test)('returns default config when no user config provided', () => {
        const config = (0, config_js_1.loadConfig)();
        strict_1.default.deepStrictEqual(config.enabled, config_js_1.DEFAULT_CONFIG.enabled);
        strict_1.default.deepStrictEqual(config.layout, config_js_1.DEFAULT_CONFIG.layout);
    });
    (0, node_test_1.test)('merges user config with defaults', () => {
        const userConfig = { enabled: false, layout: 'expanded' };
        const config = (0, config_js_1.loadConfig)(userConfig);
        strict_1.default.equal(config.enabled, false);
        strict_1.default.equal(config.layout, 'expanded');
        // Other values should still be defaults
        strict_1.default.equal(config.position, config_js_1.DEFAULT_CONFIG.position);
    });
    (0, node_test_1.test)('deep merges nested element config', () => {
        const userConfig = {
            elements: {
                context: { enabled: false },
            },
        };
        const config = (0, config_js_1.loadConfig)(userConfig);
        strict_1.default.equal(config.elements.context.enabled, false);
        strict_1.default.equal(config.elements.context.showBar, config_js_1.DEFAULT_CONFIG.elements.context.showBar);
        strict_1.default.equal(config.elements.tools.enabled, config_js_1.DEFAULT_CONFIG.elements.tools.enabled);
    });
});
(0, node_test_1.describe)('applyPreset', () => {
    (0, node_test_1.test)('applies full preset correctly', () => {
        const config = (0, config_js_1.applyPreset)('full');
        strict_1.default.equal(config.layout, 'expanded');
    });
    (0, node_test_1.test)('applies minimal preset correctly', () => {
        const config = (0, config_js_1.applyPreset)('minimal');
        strict_1.default.equal(config.layout, 'compact');
    });
    (0, node_test_1.test)('throws error for unknown preset', () => {
        strict_1.default.throws(() => (0, config_js_1.applyPreset)('unknown'), /Unknown preset/);
    });
    (0, node_test_1.test)('merges preset with user config', () => {
        const userConfig = { enabled: false };
        const config = (0, config_js_1.applyPreset)('essential', userConfig);
        strict_1.default.equal(config.enabled, false); // User config takes precedence
        strict_1.default.equal(config.layout, 'compact'); // From preset
    });
});
(0, node_test_1.describe)('validateConfig', () => {
    (0, node_test_1.test)('returns empty array for valid default config', () => {
        const errors = (0, config_js_1.validateConfig)(config_js_1.DEFAULT_CONFIG);
        strict_1.default.deepStrictEqual(errors, []);
    });
    (0, node_test_1.test)('detects invalid layout', () => {
        const config = (0, config_js_1.loadConfig)({ layout: 'invalid' });
        const errors = (0, config_js_1.validateConfig)(config);
        strict_1.default.ok(errors.some(e => e.includes('layout')));
    });
    (0, node_test_1.test)('detects invalid position', () => {
        const config = (0, config_js_1.loadConfig)({ position: 'invalid' });
        const errors = (0, config_js_1.validateConfig)(config);
        strict_1.default.ok(errors.some(e => e.includes('position')));
    });
    (0, node_test_1.test)('detects warning >= critical threshold', () => {
        const config = (0, config_js_1.loadConfig)({
            thresholds: {
                ...config_js_1.DEFAULT_CONFIG.thresholds,
                contextWarning: 90,
                contextCritical: 90,
            },
        });
        const errors = (0, config_js_1.validateConfig)(config);
        strict_1.default.ok(errors.some(e => e.includes('contextWarning') && e.includes('contextCritical')));
    });
    (0, node_test_1.test)('detects out of range threshold values', () => {
        const config = (0, config_js_1.loadConfig)({
            thresholds: {
                ...config_js_1.DEFAULT_CONFIG.thresholds,
                contextWarning: 150,
            },
        });
        const errors = (0, config_js_1.validateConfig)(config);
        strict_1.default.ok(errors.some(e => e.includes('contextWarning')));
    });
    (0, node_test_1.test)('detects invalid maxDisplay', () => {
        const config = (0, config_js_1.loadConfig)({
            elements: {
                ...config_js_1.DEFAULT_CONFIG.elements,
                tools: { ...config_js_1.DEFAULT_CONFIG.elements.tools, maxDisplay: 0 },
            },
        });
        const errors = (0, config_js_1.validateConfig)(config);
        strict_1.default.ok(errors.some(e => e.includes('maxDisplay')));
    });
});
(0, node_test_1.describe)('getConfigSummary', () => {
    (0, node_test_1.test)('returns string with key information', () => {
        const summary = (0, config_js_1.getConfigSummary)(config_js_1.DEFAULT_CONFIG);
        strict_1.default.ok(summary.includes('Layout:'));
        strict_1.default.ok(summary.includes('Position:'));
        strict_1.default.ok(summary.includes('Enabled elements:'));
    });
    (0, node_test_1.test)('lists enabled elements', () => {
        const config = (0, config_js_1.loadConfig)({
            elements: {
                ...config_js_1.DEFAULT_CONFIG.elements,
                context: { ...config_js_1.DEFAULT_CONFIG.elements.context, enabled: true },
                tools: { ...config_js_1.DEFAULT_CONFIG.elements.tools, enabled: false },
            },
        });
        const summary = (0, config_js_1.getConfigSummary)(config);
        strict_1.default.ok(summary.includes('context'));
    });
});
(0, node_test_1.describe)('saveConfig and loadSavedConfig', () => {
    (0, node_test_1.test)('saveConfig writes to file', async () => {
        await (0, test_helpers_js_1.withTempHome)(async (homeDir) => {
            const saved = (0, config_js_1.saveConfig)(config_js_1.DEFAULT_CONFIG);
            strict_1.default.ok(saved, 'saveConfig should return true');
            const configPath = path.join(homeDir, '.pi', 'pi-hud.json');
            strict_1.default.ok((0, node_fs_1.existsSync)(configPath), 'Config file should exist');
        });
    });
    (0, node_test_1.test)('loadSavedConfig returns null when no file exists', async () => {
        await (0, test_helpers_js_1.withTempHome)(async () => {
            const config = (0, config_js_1.loadSavedConfig)();
            strict_1.default.equal(config, null);
        });
    });
    (0, node_test_1.test)('loadSavedConfig returns parsed config when file exists', async () => {
        await (0, test_helpers_js_1.withTempHome)(async (homeDir) => {
            // Create config file manually
            const piDir = path.join(homeDir, '.pi');
            (0, node_fs_1.mkdirSync)(piDir, { recursive: true });
            const savedConfig = { enabled: false, layout: 'expanded' };
            (0, node_fs_1.writeFileSync)(path.join(piDir, 'pi-hud.json'), JSON.stringify(savedConfig), 'utf8');
            const loaded = (0, config_js_1.loadSavedConfig)();
            strict_1.default.ok(loaded);
            strict_1.default.equal(loaded?.enabled, false);
            strict_1.default.equal(loaded?.layout, 'expanded');
        });
    });
    (0, node_test_1.test)('loadSavedConfig returns null for invalid JSON', async () => {
        await (0, test_helpers_js_1.withTempHome)(async (homeDir) => {
            const piDir = path.join(homeDir, '.pi');
            (0, node_fs_1.mkdirSync)(piDir, { recursive: true });
            (0, node_fs_1.writeFileSync)(path.join(piDir, 'pi-hud.json'), 'not valid json', 'utf8');
            const loaded = (0, config_js_1.loadSavedConfig)();
            strict_1.default.equal(loaded, null);
        });
    });
});
(0, node_test_1.describe)('loadConfigWithPersistence', () => {
    (0, node_test_1.test)('returns saved config when available', async () => {
        await (0, test_helpers_js_1.withTempHome)(async (homeDir) => {
            const piDir = path.join(homeDir, '.pi');
            (0, node_fs_1.mkdirSync)(piDir, { recursive: true });
            const savedConfig = { enabled: false };
            (0, node_fs_1.writeFileSync)(path.join(piDir, 'pi-hud.json'), JSON.stringify(savedConfig), 'utf8');
            const config = (0, config_js_1.loadConfigWithPersistence)();
            strict_1.default.equal(config.enabled, false);
        });
    });
    (0, node_test_1.test)('returns defaults when no saved config', async () => {
        await (0, test_helpers_js_1.withTempHome)(async () => {
            const config = (0, config_js_1.loadConfigWithPersistence)();
            strict_1.default.deepStrictEqual(config.enabled, config_js_1.DEFAULT_CONFIG.enabled);
        });
    });
});
//# sourceMappingURL=config.test.js.map
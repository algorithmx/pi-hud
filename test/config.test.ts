/**
 * Configuration Tests
 *
 * Tests for configuration loading, validation, presets, and persistence.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import * as path from 'node:path';
import {
	DEFAULT_CONFIG,
	PRESETS,
	loadConfig,
	applyPreset,
	validateConfig,
	getConfigSummary,
	saveConfig,
	loadSavedConfig,
	loadConfigWithPersistence,
} from '../src/config.js';
import { withTempHome } from './utils/test-helpers.js';

describe('DEFAULT_CONFIG', () => {
	test('has all required top-level properties', () => {
		assert.equal(typeof DEFAULT_CONFIG.enabled, 'boolean');
		assert.ok(['footer', 'above-editor', 'below-editor'].includes(DEFAULT_CONFIG.position));
		assert.ok(['compact', 'expanded'].includes(DEFAULT_CONFIG.layout));
		assert.equal(typeof DEFAULT_CONFIG.elements, 'object');
		assert.equal(typeof DEFAULT_CONFIG.thresholds, 'object');
		assert.equal(typeof DEFAULT_CONFIG.colors, 'object');
	});

	test('has all required element configurations', () => {
		const elements = DEFAULT_CONFIG.elements;
		assert.ok('context' in elements);
		assert.ok('tools' in elements);
		assert.ok('git' in elements);
		assert.ok('agents' in elements);
		assert.ok('todos' in elements);
		assert.ok('session' in elements);
		assert.ok('usage' in elements);
	});

	test('has valid threshold values', () => {
		assert.ok(DEFAULT_CONFIG.thresholds.contextWarning >= 0);
		assert.ok(DEFAULT_CONFIG.thresholds.contextWarning <= 100);
		assert.ok(DEFAULT_CONFIG.thresholds.contextCritical >= 0);
		assert.ok(DEFAULT_CONFIG.thresholds.contextCritical <= 100);
		assert.ok(DEFAULT_CONFIG.thresholds.contextWarning < DEFAULT_CONFIG.thresholds.contextCritical);
	});
});

describe('PRESETS', () => {
	test('has expected presets', () => {
		assert.ok('full' in PRESETS);
		assert.ok('essential' in PRESETS);
		assert.ok('minimal' in PRESETS);
	});

	test('full preset enables all elements', () => {
		const preset = PRESETS.full;
		assert.equal(preset.layout, 'expanded');
		assert.ok(preset.elements);
	});

	test('minimal preset disables most elements', () => {
		const preset = PRESETS.minimal;
		assert.equal(preset.layout, 'compact');
		// Minimal should have fewer elements enabled
		const elements = preset.elements as unknown as Record<string, { enabled: boolean }>;
		assert.equal(elements.agents?.enabled, false);
		assert.equal(elements.todos?.enabled, false);
	});
});

describe('loadConfig', () => {
	test('returns default config when no user config provided', () => {
		const config = loadConfig();
		assert.deepStrictEqual(config.enabled, DEFAULT_CONFIG.enabled);
		assert.deepStrictEqual(config.layout, DEFAULT_CONFIG.layout);
	});

	test('merges user config with defaults', () => {
		const userConfig = { enabled: false, layout: 'expanded' as const };
		const config = loadConfig(userConfig);
		
		assert.equal(config.enabled, false);
		assert.equal(config.layout, 'expanded');
		// Other values should still be defaults
		assert.equal(config.position, DEFAULT_CONFIG.position);
	});

	test('deep merges nested element config', () => {
		const userConfig = {
			elements: {
				context: { enabled: false },
			},
		} as unknown as import('../src/types.js').HudConfig;
		const config = loadConfig(userConfig as Partial<import('../src/types.js').HudConfig>);
		
		assert.equal(config.elements.context.enabled, false);
		assert.equal(config.elements.context.showBar, DEFAULT_CONFIG.elements.context.showBar);
		assert.equal(config.elements.tools.enabled, DEFAULT_CONFIG.elements.tools.enabled);
	});
});

describe('applyPreset', () => {
	test('applies full preset correctly', () => {
		const config = applyPreset('full');
		assert.equal(config.layout, 'expanded');
	});

	test('applies minimal preset correctly', () => {
		const config = applyPreset('minimal');
		assert.equal(config.layout, 'compact');
	});

	test('throws error for unknown preset', () => {
		assert.throws(() => applyPreset('unknown'), /Unknown preset/);
	});

	test('merges preset with user config', () => {
		const userConfig = { enabled: false };
		const config = applyPreset('essential', userConfig);
		
		assert.equal(config.enabled, false); // User config takes precedence
		assert.equal(config.layout, 'compact'); // From preset
	});
});

describe('validateConfig', () => {
	test('returns empty array for valid default config', () => {
		const errors = validateConfig(DEFAULT_CONFIG);
		assert.deepStrictEqual(errors, []);
	});

	test('detects invalid layout', () => {
		const config = loadConfig({ layout: 'invalid' as any });
		const errors = validateConfig(config);
		assert.ok(errors.some(e => e.includes('layout')));
	});

	test('detects invalid position', () => {
		const config = loadConfig({ position: 'invalid' as any });
		const errors = validateConfig(config);
		assert.ok(errors.some(e => e.includes('position')));
	});

	test('detects warning >= critical threshold', () => {
		const config = loadConfig({
			thresholds: {
				...DEFAULT_CONFIG.thresholds,
				contextWarning: 90,
				contextCritical: 90,
			},
		});
		const errors = validateConfig(config);
		assert.ok(errors.some(e => e.includes('contextWarning') && e.includes('contextCritical')));
	});

	test('detects out of range threshold values', () => {
		const config = loadConfig({
			thresholds: {
				...DEFAULT_CONFIG.thresholds,
				contextWarning: 150,
			},
		});
		const errors = validateConfig(config);
		assert.ok(errors.some(e => e.includes('contextWarning')));
	});

	test('detects invalid maxDisplay', () => {
		const config = loadConfig({
			elements: {
				...DEFAULT_CONFIG.elements,
				tools: { ...DEFAULT_CONFIG.elements.tools, maxDisplay: 0 },
			},
		});
		const errors = validateConfig(config);
		assert.ok(errors.some(e => e.includes('maxDisplay')));
	});
});

describe('getConfigSummary', () => {
	test('returns string with key information', () => {
		const summary = getConfigSummary(DEFAULT_CONFIG);
		assert.ok(summary.includes('Layout:'));
		assert.ok(summary.includes('Position:'));
		assert.ok(summary.includes('Enabled elements:'));
	});

	test('lists enabled elements', () => {
		const config = loadConfig({
			elements: {
				...DEFAULT_CONFIG.elements,
				context: { ...DEFAULT_CONFIG.elements.context, enabled: true },
				tools: { ...DEFAULT_CONFIG.elements.tools, enabled: false },
			},
		});
		const summary = getConfigSummary(config);
		assert.ok(summary.includes('context'));
	});
});

describe('saveConfig and loadSavedConfig', () => {
	test('saveConfig writes to file', async () => {
		await withTempHome(async (homeDir) => {
			const saved = saveConfig(DEFAULT_CONFIG);
			assert.ok(saved, 'saveConfig should return true');
			
			const configPath = path.join(homeDir, '.pi', 'pi-hud.json');
			assert.ok(existsSync(configPath), 'Config file should exist');
		});
	});

	test('loadSavedConfig returns null when no file exists', async () => {
		await withTempHome(async () => {
			const config = loadSavedConfig();
			assert.equal(config, null);
		});
	});

	test('loadSavedConfig returns parsed config when file exists', async () => {
		await withTempHome(async (homeDir) => {
			// Create config file manually
			const piDir = path.join(homeDir, '.pi');
			mkdirSync(piDir, { recursive: true });
			
			const savedConfig = { enabled: false, layout: 'expanded' as const };
			writeFileSync(
				path.join(piDir, 'pi-hud.json'),
				JSON.stringify(savedConfig),
				'utf8'
			);
			
			const loaded = loadSavedConfig();
			assert.ok(loaded);
			assert.equal(loaded?.enabled, false);
			assert.equal(loaded?.layout, 'expanded');
		});
	});

	test('loadSavedConfig returns null for invalid JSON', async () => {
		await withTempHome(async (homeDir) => {
			const piDir = path.join(homeDir, '.pi');
			mkdirSync(piDir, { recursive: true });
			
			writeFileSync(
				path.join(piDir, 'pi-hud.json'),
				'not valid json',
				'utf8'
			);
			
			const loaded = loadSavedConfig();
			assert.equal(loaded, null);
		});
	});
});

describe('loadConfigWithPersistence', () => {
	test('returns saved config when available', async () => {
		await withTempHome(async (homeDir) => {
			const piDir = path.join(homeDir, '.pi');
			mkdirSync(piDir, { recursive: true });
			
			const savedConfig = { enabled: false };
			writeFileSync(
				path.join(piDir, 'pi-hud.json'),
				JSON.stringify(savedConfig),
				'utf8'
			);
			
			const config = loadConfigWithPersistence();
			assert.equal(config.enabled, false);
		});
	});

	test('returns defaults when no saved config', async () => {
		await withTempHome(async () => {
			const config = loadConfigWithPersistence();
			assert.deepStrictEqual(config.enabled, DEFAULT_CONFIG.enabled);
		});
	});
});

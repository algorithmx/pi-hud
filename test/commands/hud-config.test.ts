/**
 * HUD Config Command Tests
 *
 * Tests for /hud command handlers.
 */

import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { handleHudCommand } from '../../src/commands/hud-config.js';
import { getHudDataProvider, resetHudDataProvider } from '../../src/hud-data-provider.js';
import type { ExtensionContext } from '@mariozechner/pi-coding-agent';
import { withTempHome } from '../utils/test-helpers.js';

// Mock ExtensionContext
function createMockContext(): ExtensionContext {
	return {
		sessionManager: {
			getBranch: () => [],
		} as any,
		ui: {
			theme: {
				fg: (color: string, text: string) => text,
			} as any,
			setWidget: () => {},
			setStatus: () => {},
			setFooter: () => {},
			notify: () => {},
		} as any,
		model: undefined,
		getContextUsage: () => null,
		hasUI: true,
		cwd: '/test',
		modelRegistry: {} as any,
		isIdle: true,
	} as unknown as ExtensionContext;
}

describe('handleHudCommand', () => {
	beforeEach(() => {
		resetHudDataProvider();
	});

	describe('status subcommand', () => {
		test('status shows current HUD status', async () => {
			const result = await handleHudCommand('status', createMockContext());
			assert.ok(result.message.includes('Enabled:'));
			assert.ok(result.message.includes('Layout:'));
		});

		test('default shows status when no subcommand', async () => {
			const result = await handleHudCommand('', createMockContext());
			assert.ok(result.message.includes('Enabled:'));
		});
	});

	describe('enable/disable subcommands', () => {
		test('enable enables HUD', async () => {
			await withTempHome(async () => {
				const result = await handleHudCommand('enable', createMockContext());
				assert.ok(result.message.includes('enabled'));
				assert.equal(result.refresh, true);
				assert.equal(getHudDataProvider().getConfig().enabled, true);
			});
		});

		test('disable disables HUD', async () => {
			await withTempHome(async () => {
				const result = await handleHudCommand('disable', createMockContext());
				assert.ok(result.message.includes('disabled'));
				assert.equal(result.refresh, true);
				assert.equal(getHudDataProvider().getConfig().enabled, false);
			});
		});
	});

	describe('toggle subcommand', () => {
		test('toggle switches enabled state', async () => {
			await withTempHome(async () => {
				const provider = getHudDataProvider();
				const initial = provider.getConfig().enabled;

				const result = await handleHudCommand('toggle', createMockContext());
				assert.equal(result.refresh, true);
				assert.equal(provider.getConfig().enabled, !initial);
			});
		});
	});

	describe('layout subcommand', () => {
		test('layout compact sets compact layout', async () => {
			await withTempHome(async () => {
				const result = await handleHudCommand('layout compact', createMockContext());
				assert.ok(result.message.includes('compact'));
				assert.equal(result.refresh, true);
				assert.equal(getHudDataProvider().getConfig().layout, 'compact');
			});
		});

		test('layout expanded sets expanded layout', async () => {
			await withTempHome(async () => {
				const result = await handleHudCommand('layout expanded', createMockContext());
				assert.ok(result.message.includes('expanded'));
				assert.equal(result.refresh, true);
				assert.equal(getHudDataProvider().getConfig().layout, 'expanded');
			});
		});

		test('layout without argument shows current layout', async () => {
			const result = await handleHudCommand('layout', createMockContext());
			assert.ok(result.message.includes('Current layout:'));
		});

		test('layout with invalid value returns error', async () => {
			const result = await handleHudCommand('layout invalid', createMockContext());
			assert.ok(result.message.includes('Invalid'));
		});
	});

	describe('position subcommand', () => {
		test('position footer sets footer position', async () => {
			await withTempHome(async () => {
				const result = await handleHudCommand('position footer', createMockContext());
				assert.ok(result.message.includes('footer'));
				assert.equal(result.refresh, true);
				assert.equal(getHudDataProvider().getConfig().position, 'footer');
			});
		});

		test('position without argument shows current position', async () => {
			const result = await handleHudCommand('position', createMockContext());
			assert.ok(result.message.includes('Current position:'));
		});

		test('position with invalid value returns error', async () => {
			const result = await handleHudCommand('position invalid', createMockContext());
			assert.ok(result.message.includes('Invalid'));
		});
	});

	describe('preset subcommand', () => {
		test('preset full applies full preset', async () => {
			await withTempHome(async () => {
				const result = await handleHudCommand('preset full', createMockContext());
				assert.ok(result.message.includes('full'));
				assert.equal(result.refresh, true);
				assert.equal(getHudDataProvider().getConfig().layout, 'expanded');
			});
		});

		test('preset minimal applies minimal preset', async () => {
			await withTempHome(async () => {
				const result = await handleHudCommand('preset minimal', createMockContext());
				assert.ok(result.message.includes('minimal'));
				assert.equal(result.refresh, true);
				assert.equal(getHudDataProvider().getConfig().layout, 'compact');
			});
		});

		test('preset without argument shows available presets', async () => {
			const result = await handleHudCommand('preset', createMockContext());
			assert.ok(result.message.includes('Available'));
		});

		test('preset with unknown value returns error', async () => {
			const result = await handleHudCommand('preset unknown', createMockContext());
			assert.ok(result.message.includes('Error'));
		});
	});

	describe('element subcommand', () => {
		test('element context on enables context element', async () => {
			await withTempHome(async () => {
				const result = await handleHudCommand('element context on', createMockContext());
				assert.ok(result.message.includes('context'));
				assert.ok(result.message.includes('enabled'));
				assert.equal(result.refresh, true);
				assert.equal(getHudDataProvider().getConfig().elements.context.enabled, true);
			});
		});

		test('element context off disables context element', async () => {
			await withTempHome(async () => {
				const result = await handleHudCommand('element context off', createMockContext());
				assert.ok(result.message.includes('context'));
				assert.ok(result.message.includes('disabled'));
				assert.equal(result.refresh, true);
				assert.equal(getHudDataProvider().getConfig().elements.context.enabled, false);
			});
		});

		test('element without argument shows available elements', async () => {
			const result = await handleHudCommand('element', createMockContext());
			assert.ok(result.message.includes('Available elements'));
		});

		test('element with unknown name returns error', async () => {
			const result = await handleHudCommand('element unknown on', createMockContext());
			assert.ok(result.message.includes('Unknown element'));
		});
	});

	describe('threshold subcommand', () => {
		test('threshold contextWarning 50 sets warning threshold', async () => {
			await withTempHome(async () => {
				const result = await handleHudCommand('threshold contextWarning 50', createMockContext());
				assert.ok(result.message.includes('50%'));
				assert.equal(result.refresh, true);
				assert.equal(getHudDataProvider().getConfig().thresholds.contextWarning, 50);
			});
		});

		test('threshold without argument shows current thresholds', async () => {
			const result = await handleHudCommand('threshold', createMockContext());
			assert.ok(result.message.includes('Current thresholds'));
		});

		test('threshold with invalid value returns error', async () => {
			const result = await handleHudCommand('threshold contextWarning 150', createMockContext());
			assert.ok(result.message.includes('Invalid'));
		});

		test('threshold rejects warning >= critical', async () => {
			await withTempHome(async () => {
				const result = await handleHudCommand('threshold contextWarning 90', createMockContext());
				// 90 would be >= critical (85), so it should fail
				assert.ok(result.message.includes('Invalid') || result.message.includes('must be less'));
			});
		});
	});

	describe('reset subcommand', () => {
		test('reset resets to defaults', async () => {
			await withTempHome(async () => {
				// First change something
				await handleHudCommand('layout expanded', createMockContext());
				assert.equal(getHudDataProvider().getConfig().layout, 'expanded');

				// Then reset
				const result = await handleHudCommand('reset', createMockContext());
				assert.ok(result.message.includes('reset'));
				assert.equal(result.refresh, true);
			});
		});
	});

	describe('help subcommand', () => {
		test('help shows usage information', async () => {
			const result = await handleHudCommand('help', createMockContext());
			assert.ok(result.message.includes('HUD Commands'));
			assert.ok(result.message.includes('/hud'));
		});
	});

	describe('unknown subcommand', () => {
		test('unknown subcommand returns error', async () => {
			const result = await handleHudCommand('unknown', createMockContext());
			assert.ok(result.message.includes('Unknown subcommand'));
		});
	});
});

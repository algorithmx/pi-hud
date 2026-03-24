/**
 * HUD Configuration Command
 *
 * Implements the /hud command and its subcommands for configuring the HUD.
 * Includes persistence support for saving configuration changes.
 */

import type { ExtensionContext } from '@mariozechner/pi-coding-agent';
import type { HudConfig, HudLayout, HudPosition, ContextDisplayMode } from '../types.js';
import { getHudDataProvider } from '../hud-data-provider.js';
import { PRESETS, getConfigSummary, applyPreset, saveConfig } from '../config.js';

// ============================================================================
// Command Types
// ============================================================================

interface CommandResult {
  message: string;
  refresh?: boolean;
}

// ============================================================================
// Persistence Helper
// ============================================================================

/**
 * Update configuration and persist to disk.
 */
function updateAndSaveConfig(provider: ReturnType<typeof getHudDataProvider>, updates: Partial<HudConfig>): void {
  provider.updateConfig(updates);
  const saved = saveConfig(provider.getConfig());
  if (!saved) {
    console.warn('[pi-hud] Failed to save configuration to disk');
  }
}

// ============================================================================
// Command Handlers
// ============================================================================

/**
 * Handle the /hud command (main entry point).
 */
export async function handleHudCommand(
  args: string,
  ctx: ExtensionContext
): Promise<CommandResult> {
  const parts = args.trim().split(/\s+/);
  const subcommand = parts[0]?.toLowerCase() || 'status';

  switch (subcommand) {
    case 'status':
      return handleStatus(ctx);

    case 'enable':
      return handleEnable(true);

    case 'disable':
      return handleEnable(false);

    case 'toggle':
      return handleToggle();

    case 'layout':
      return handleLayout(parts[1] as HudLayout | undefined);

    case 'position':
      return handlePosition(parts[1] as HudPosition | undefined);

    case 'preset':
      return handlePreset(parts[1]);

    case 'configure':
      return handleConfigure(parts.slice(1), ctx);

    case 'element':
      return handleElement(parts[1], parts[2]);

    case 'threshold':
      return handleThreshold(parts[1], parts[2], parts[3]);

    case 'reset':
      return handleReset();

    case 'help':
      return handleHelp();

    default:
      return {
        message: `Unknown subcommand: ${subcommand}. Use /hud help for usage.`,
      };
  }
}

/**
 * Show current HUD status.
 */
function handleStatus(ctx: ExtensionContext): CommandResult {
  const provider = getHudDataProvider();
  const config = provider.getConfig();
  const state = provider.getState();

  const lines: string[] = ['HUD Status:', ''];

  // Enabled status
  lines.push(`  Enabled: ${config.enabled ? 'Yes' : 'No'}`);
  lines.push(`  Layout: ${config.layout}`);
  lines.push(`  Position: ${config.position}`);
  lines.push('');

  // Elements
  lines.push('  Elements:');
  for (const [name, cfg] of Object.entries(config.elements)) {
    const status = cfg.enabled ? '✓' : '✗';
    lines.push(`    ${status} ${name}`);
  }
  lines.push('');

  // Thresholds
  lines.push('  Thresholds:');
  lines.push(`    Context warning: ${config.thresholds.contextWarning}%`);
  lines.push(`    Context critical: ${config.thresholds.contextCritical}%`);
  lines.push('');

  // Current state
  if (state.context) {
    lines.push('  Current Context:');
    lines.push(`    Used: ${state.context.usedPercentage.toFixed(1)}%`);
    lines.push(`    Tokens: ${state.context.inputTokens.toLocaleString()} / ${state.context.contextWindowSize.toLocaleString()}`);
  }

  if (state.git?.branch) {
    lines.push('  Git:');
    lines.push(`    Branch: ${state.git.branch}${state.git.isDirty ? ' (dirty)' : ''}`);
  }

  return { message: lines.join('\n') };
}

/**
 * Enable or disable the HUD.
 */
function handleEnable(enabled: boolean): CommandResult {
  const provider = getHudDataProvider();
  updateAndSaveConfig(provider, { enabled });
  return {
    message: `HUD ${enabled ? 'enabled' : 'disabled'}`,
    refresh: true,
  };
}

/**
 * Toggle HUD enabled state.
 */
function handleToggle(): CommandResult {
  const provider = getHudDataProvider();
  const current = provider.getConfig().enabled;
  updateAndSaveConfig(provider, { enabled: !current });
  return {
    message: `HUD ${!current ? 'enabled' : 'disabled'}`,
    refresh: true,
  };
}

/**
 * Set the HUD layout mode.
 */
function handleLayout(layout?: HudLayout): CommandResult {
  const provider = getHudDataProvider();
  const config = provider.getConfig();

  if (!layout) {
    return {
      message: `Current layout: ${config.layout}\nAvailable: compact, expanded`,
    };
  }

  if (!['compact', 'expanded'].includes(layout)) {
    return {
      message: `Invalid layout: ${layout}. Use 'compact' or 'expanded'.`,
    };
  }

  updateAndSaveConfig(provider, { layout } as Partial<HudConfig>);
  return {
    message: `Layout set to: ${layout}`,
    refresh: true,
  };
}

/**
 * Set the HUD position.
 */
function handlePosition(position?: HudPosition): CommandResult {
  const provider = getHudDataProvider();
  const config = provider.getConfig();

  if (!position) {
    return {
      message: `Current position: ${config.position}\nAvailable: footer, above-editor, below-editor`,
    };
  }

  if (!['footer', 'above-editor', 'below-editor'].includes(position)) {
    return {
      message: `Invalid position: ${position}. Use 'footer', 'above-editor', or 'below-editor'.`,
    };
  }

  updateAndSaveConfig(provider, { position } as Partial<HudConfig>);
  return {
    message: `Position set to: ${position}`,
    refresh: true,
  };
}

/**
 * Apply a preset configuration.
 */
function handlePreset(preset?: string): CommandResult {
  if (!preset) {
    return {
      message: `Available presets: ${Object.keys(PRESETS).join(', ')}`,
    };
  }

  try {
    const provider = getHudDataProvider();
    const newConfig = applyPreset(preset);
    updateAndSaveConfig(provider, newConfig);
    return {
      message: `Applied preset: ${preset}\n${getConfigSummary(newConfig)}`,
      refresh: true,
    };
  } catch (error) {
    return {
      message: `Error applying preset: ${(error as Error).message}`,
    };
  }
}

/**
 * Configure a specific element.
 */
function handleElement(element?: string, action?: string): CommandResult {
  const provider = getHudDataProvider();
  const config = provider.getConfig();

  if (!element) {
    const elements = Object.keys(config.elements);
    return {
      message: `Available elements: ${elements.join(', ')}\nUsage: /hud element <name> [on|off]`,
    };
  }

  // Type-safe element key validation
  const elementKey = element as keyof typeof config.elements;
  if (!(elementKey in config.elements)) {
    const elements = Object.keys(config.elements);
    return {
      message: `Unknown element: ${element}. Available: ${elements.join(', ')}`,
    };
  }

  // Get current element config
  const elementConfig = config.elements[elementKey];

  if (!action) {
    const current = elementConfig.enabled;
    return {
      message: `Element '${element}' is currently ${current ? 'enabled' : 'disabled'}`,
    };
  }

  const enabled = action === 'on' || action === 'enable' || action === 'true';
  
  // Create new elements config with type safety
  const newElements = { 
    ...config.elements, 
    [elementKey]: { ...elementConfig, enabled } 
  };
  
  updateAndSaveConfig(provider, { elements: newElements });

  return {
    message: `Element '${element}' ${enabled ? 'enabled' : 'disabled'}`,
    refresh: true,
  };
}

/**
 * Configure thresholds.
 */
function handleThreshold(
  type?: string,
  value?: string,
  value2?: string
): CommandResult {
  const provider = getHudDataProvider();
  const config = provider.getConfig();

  if (!type) {
    return {
      message: [
        'Current thresholds:',
        `  Context warning: ${config.thresholds.contextWarning}%`,
        `  Context critical: ${config.thresholds.contextCritical}%`,
        `  Usage warning: ${config.thresholds.usageWarning}%`,
        '',
        'Usage: /hud threshold <type> <value>',
        'Types: contextWarning, contextCritical, usageWarning',
      ].join('\n'),
    };
  }

  if (!value) {
    return {
      message: `Usage: /hud threshold ${type} <0-100>`,
    };
  }

  const numValue = parseInt(value, 10);
  if (isNaN(numValue) || numValue < 0 || numValue > 100) {
    return {
      message: `Invalid value: ${value}. Must be a number between 0 and 100.`,
    };
  }

  const newThresholds = { ...config.thresholds, [type]: numValue };

  // Validate that contextWarning < contextCritical
  if (newThresholds.contextWarning >= newThresholds.contextCritical) {
    return {
      message: `Invalid thresholds: contextWarning (${newThresholds.contextWarning}%) must be less than contextCritical (${newThresholds.contextCritical}%)`,
    };
  }

  updateAndSaveConfig(provider, { thresholds: newThresholds } as Partial<HudConfig>);

  return {
    message: `Threshold '${type}' set to ${numValue}%`,
    refresh: true,
  };
}

/**
 * Reset HUD to default configuration.
 */
function handleReset(): CommandResult {
  const provider = getHudDataProvider();
  provider.updateConfig({});
  return {
    message: 'HUD configuration reset to defaults',
    refresh: true,
  };
}

/**
 * Show help information.
 */
function handleHelp(): CommandResult {
  return {
    message: [
      'HUD Commands:',
      '',
      '  /hud              Show current status',
      '  /hud status       Show detailed status',
      '  /hud enable       Enable HUD',
      '  /hud disable      Disable HUD',
      '  /hud toggle       Toggle HUD on/off',
      '',
      '  /hud layout [compact|expanded]   Set layout mode',
      '  /hud position [footer|above-editor|below-editor]  Set position',
      '  /hud preset [full|essential|minimal]  Apply preset',
      '',
      '  /hud element <name> [on|off]    Enable/disable element',
      '  /hud threshold <type> <value>   Set threshold',
      '',
      '  /hud reset        Reset to defaults',
      '  /hud save         Save current config to disk',
      '  /hud help         Show this help',
      '',
      'Note: Configuration changes are automatically saved to ~/.pi/pi-hud.json',
      '',
      'Elements: context, tools, git, agents, todos, session, usage',
      'Thresholds: contextWarning, contextCritical, usageWarning',
    ].join('\n'),
  };
}

/**
 * Handle interactive configuration.
 */
function handleConfigure(args: string[], ctx: ExtensionContext): CommandResult {
  return {
    message: [
      'HUD Configuration',
      '',
      'Configuration is automatically saved to ~/.pi/pi-hud.json',
      '',
      'Quick commands:',
      '  /hud preset <name>    - Apply a preset (full, essential, minimal)',
      '  /hud layout <mode>    - Set layout (compact, expanded)',
      '  /hud element <name> on|off  - Toggle elements',
      '  /hud threshold <type> <value>  - Set threshold',
      '',
      'Run /hud help for all options.',
    ].join('\n'),
  };
}

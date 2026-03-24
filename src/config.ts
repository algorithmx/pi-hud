/**
 * pi-hud Configuration Management
 *
 * Handles loading, validation, and default configuration for the HUD.
 * Includes persistence support for saving/loading configuration.
 */

import type { HudConfig, HudLayout, ContextDisplayMode, HudPosition } from './types.js';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';

// ============================================================================
// Default Configuration
// ============================================================================

export const DEFAULT_CONFIG: HudConfig = {
  enabled: true,
  position: 'above-editor',
  layout: 'compact',
  elements: {
    context: {
      enabled: true,
      showBar: true,
      displayMode: 'percent',
    },
    tools: {
      enabled: true,
      maxDisplay: 5,
      showTargets: true,
    },
    git: {
      enabled: true,
      showDirty: true,
      showAheadBehind: false,
      showFileStats: false,
    },
    agents: {
      enabled: true,
    },
    todos: {
      enabled: true,
      showProgress: true,
    },
    session: {
      enabled: true,
      showDuration: true,
      showTokens: false,
      showCost: false,
      showSpeed: true,
    },
    usage: {
      enabled: true,
      showBars: true,
      threshold: 0,
      showResetTime: true,
    },
  },
  thresholds: {
    contextWarning: 70,
    contextCritical: 85,  // Match claude-hud
    usageWarning: 75,      // Match claude-hud
  },
  colors: {
    contextGood: 'success',
    contextWarning: 'warning',
    contextCritical: 'error',
    tools: 'accent',
    git: 'muted',
    agents: 'accent',
    todos: 'text',
    error: 'error',
  },
};

// ============================================================================
// Configuration Presets
// ============================================================================

export const PRESETS: Record<string, Partial<HudConfig>> = {
  full: {
    layout: 'expanded',
    elements: {
      context: { enabled: true, showBar: true, displayMode: 'both' },
      tools: { enabled: true, maxDisplay: 10, showTargets: true },
      git: { enabled: true, showDirty: true, showAheadBehind: true, showFileStats: true },
      agents: { enabled: true },
      todos: { enabled: true, showProgress: true },
      session: { enabled: true, showDuration: true, showTokens: true, showCost: true, showSpeed: true },
      usage: { enabled: true, showBars: true },
    },
  },
  essential: {
    layout: 'compact',
    elements: {
      context: { enabled: true, showBar: true, displayMode: 'percent' },
      tools: { enabled: true, maxDisplay: 3, showTargets: true },
      git: { enabled: true, showDirty: true, showAheadBehind: false, showFileStats: false },
      agents: { enabled: false },
      todos: { enabled: true, showProgress: true },
      session: { enabled: false, showDuration: false, showTokens: false, showCost: false, showSpeed: false },
      usage: { enabled: false, showBars: false },
    },
  },
  minimal: {
    layout: 'compact',
    elements: {
      context: { enabled: true, showBar: true, displayMode: 'percent' },
      tools: { enabled: false, maxDisplay: 3, showTargets: false },
      git: { enabled: true, showDirty: true, showAheadBehind: false, showFileStats: false },
      agents: { enabled: false },
      todos: { enabled: false, showProgress: false },
      session: { enabled: false, showDuration: false, showTokens: false, showCost: false, showSpeed: false },
      usage: { enabled: false, showBars: false },
    },
  },
};

// ============================================================================
// Configuration Validation and Merging
// ============================================================================

/**
 * Deep merge two objects, with override taking precedence.
 * Specialized for HudConfig to maintain type safety.
 */
function deepMerge(base: HudConfig, override: Partial<HudConfig>): HudConfig {
  const result: HudConfig = { ...base };
  
  // Handle top-level primitive properties
  if (override.enabled !== undefined) result.enabled = override.enabled;
  if (override.position !== undefined) result.position = override.position;
  if (override.layout !== undefined) result.layout = override.layout;
  
  // Handle nested elements configuration (deep merge each element config)
  if (override.elements !== undefined) {
    result.elements = {
      context: { ...base.elements.context, ...override.elements.context },
      tools: { ...base.elements.tools, ...override.elements.tools },
      git: { ...base.elements.git, ...override.elements.git },
      agents: { ...base.elements.agents, ...override.elements.agents },
      todos: { ...base.elements.todos, ...override.elements.todos },
      session: { ...base.elements.session, ...override.elements.session },
      usage: { ...base.elements.usage, ...override.elements.usage },
    };
  }
  
  // Handle nested thresholds configuration
  if (override.thresholds !== undefined) {
    result.thresholds = { ...base.thresholds, ...override.thresholds };
  }
  
  // Handle nested colors configuration
  if (override.colors !== undefined) {
    result.colors = { ...base.colors, ...override.colors };
  }
  
  return result;
}

/**
 * Validate and merge user configuration with defaults.
 */
export function loadConfig(userConfig?: Partial<HudConfig>): HudConfig {
  if (!userConfig) {
    return { ...DEFAULT_CONFIG };
  }
  return deepMerge(DEFAULT_CONFIG, userConfig);
}

/**
 * Apply a preset configuration.
 */
export function applyPreset(presetName: string, userConfig?: Partial<HudConfig>): HudConfig {
  const preset = PRESETS[presetName.toLowerCase()];
  if (!preset) {
    throw new Error(`Unknown preset: ${presetName}. Available: ${Object.keys(PRESETS).join(', ')}`);
  }
  const merged = deepMerge(DEFAULT_CONFIG, preset);
  if (userConfig) {
    return deepMerge(merged, userConfig);
  }
  return merged;
}

/**
 * Validate configuration values.
 */
export function validateConfig(config: HudConfig): string[] {
  const errors: string[] = [];

  // Validate layout
  if (!['compact', 'expanded'].includes(config.layout)) {
    errors.push(`Invalid layout: ${config.layout}`);
  }

  // Validate position
  if (!['footer', 'above-editor', 'below-editor'].includes(config.position)) {
    errors.push(`Invalid position: ${config.position}`);
  }

  // Validate thresholds
  const { thresholds } = config;
  if (thresholds.contextWarning < 0 || thresholds.contextWarning > 100) {
    errors.push(`contextWarning threshold must be 0-100, got ${thresholds.contextWarning}`);
  }
  if (thresholds.contextCritical < 0 || thresholds.contextCritical > 100) {
    errors.push(`contextCritical threshold must be 0-100, got ${thresholds.contextCritical}`);
  }
  if (thresholds.contextWarning >= thresholds.contextCritical) {
    errors.push(`contextWarning (${thresholds.contextWarning}) should be less than contextCritical (${thresholds.contextCritical})`);
  }

  // Validate maxDisplay
  const { tools } = config.elements;
  if (tools.maxDisplay < 1 || tools.maxDisplay > 20) {
    errors.push(`tools.maxDisplay must be 1-20, got ${tools.maxDisplay}`);
  }

  return errors;
}

/**
 * Get a display-friendly description of the current configuration.
 */
export function getConfigSummary(config: HudConfig): string {
  const enabledElements = Object.entries(config.elements)
    .filter(([, cfg]) => cfg.enabled)
    .map(([name]) => name);

  return [
    `Layout: ${config.layout}`,
    `Position: ${config.position}`,
    `Enabled elements: ${enabledElements.join(', ') || 'none'}`,
    `Context thresholds: warning ${config.thresholds.contextWarning}%, critical ${config.thresholds.contextCritical}%`,
  ].join('\n');
}

// ============================================================================
// Configuration Persistence
// ============================================================================

/**
 * Get the configuration directory path.
 * Uses process.env.HOME for testability.
 */
function getConfigDir(): string {
  const home = process.env.HOME || process.env.USERPROFILE || homedir();
  return join(home, '.pi');
}

/**
 * Get the path to the configuration file.
 */
export function getConfigPath(): string {
  return join(getConfigDir(), 'pi-hud.json');
}

/**
 * Save configuration to disk.
 * Returns true if successful, false otherwise.
 */
export function saveConfig(config: HudConfig): boolean {
  try {
    const configDir = getConfigDir();
    const configFile = getConfigPath();
    
    // Ensure config directory exists
    if (!existsSync(configDir)) {
      mkdirSync(configDir, { recursive: true });
    }

    // Write config to file
    writeFileSync(configFile, JSON.stringify(config, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error('[pi-hud] Failed to save configuration:', error);
    return false;
  }
}

/**
 * Load configuration from disk.
 * Returns the saved config or null if not found/invalid.
 */
export function loadSavedConfig(): Partial<HudConfig> | null {
  try {
    const configFile = getConfigPath();
    
    if (!existsSync(configFile)) {
      return null;
    }

    const content = readFileSync(configFile, 'utf8');
    const saved = JSON.parse(content) as Partial<HudConfig>;

    // Validate loaded config
    const errors = validateConfig(loadConfig(saved));
    if (errors.length > 0) {
      console.warn('[pi-hud] Invalid saved configuration, using defaults:', errors);
      return null;
    }

    return saved;
  } catch (error) {
    console.error('[pi-hud] Failed to load saved configuration:', error);
    return null;
  }
}

/**
 * Load configuration with persistence support.
 * First tries to load saved config, then falls back to defaults.
 */
export function loadConfigWithPersistence(): HudConfig {
  const saved = loadSavedConfig();
  if (saved) {
    return loadConfig(saved);
  }
  return { ...DEFAULT_CONFIG };
}

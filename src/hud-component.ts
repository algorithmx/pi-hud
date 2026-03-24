/**
 * HUD TUI Component
 *
 * A TUI component that displays the HUD information in the pi interface.
 */

import type { HudState, HudConfig } from './types.js';
import { getHudDataProvider, HudDataProvider } from './hud-data-provider.js';
import { renderHud, renderHudWidget, type ThemeColorFn } from './renderer/index.js';

// ============================================================================
// Component Interface (matching pi-tui Component)
// ============================================================================

/**
 * Interface for a renderable component.
 * Matches pi-tui's Component interface.
 */
export interface Component {
  render(width: number): string[];
  invalidate(): void;
  handleInput?(data: string): void;
}

/**
 * Interface for a focusable component.
 */
export interface Focusable {
  focused: boolean;
}

// ============================================================================
// HUD Widget Component
// ============================================================================

/**
 * A lightweight component for displaying HUD above/below the editor.
 */
export class HudWidget implements Component {
  private cachedLines: string[] = [];
  private lastWidth: number = 0;
  private invalidated: boolean = true;

  constructor(
    private provider: HudDataProvider,
    private themeColorFn: ThemeColorFn,
    private maxLines: number = 3
  ) {
    // Subscribe to data changes
    this.provider.subscribe(() => {
      this.invalidated = true;
    });
  }

  render(width: number): string[] {
    if (!this.invalidated && this.lastWidth === width) {
      return this.cachedLines;
    }

    const state = this.provider.getState();
    if (!state.config.enabled) {
      this.cachedLines = [];
      return this.cachedLines;
    }

    // Get rendered lines
    const lines = renderHudWidget(state, width, this.themeColorFn);

    // Limit to max lines
    this.cachedLines = lines.slice(0, this.maxLines);
    this.lastWidth = width;
    this.invalidated = false;

    return this.cachedLines;
  }

  invalidate(): void {
    this.invalidated = true;
  }

  /**
   * Update the theme function.
   */
  setThemeColorFn(fn: ThemeColorFn): void {
    this.themeColorFn = fn;
    this.invalidated = true;
  }
}

// ============================================================================
// HUD Full Component (for overlay display)
// ============================================================================

/**
 * A full HUD component that can be displayed as an overlay.
 */
export class HudOverlayComponent implements Component, Focusable {
  focused: boolean = false;
  private cachedLines: string[] = [];
  private lastWidth: number = 0;
  private invalidated: boolean = true;

  constructor(
    private provider: HudDataProvider,
    private themeColorFn: ThemeColorFn,
    private done: (result?: unknown) => void
  ) {
    this.provider.subscribe(() => {
      this.invalidated = true;
    });
  }

  render(width: number): string[] {
    if (!this.invalidated && this.lastWidth === width) {
      return this.cachedLines;
    }

    const state = this.provider.getState();
    const lines: string[] = [];

    // Header
    lines.push(this.themeColorFn('accent', '═'.repeat(width)));
    lines.push(this.themeColorFn('accent', '  HUD Status'));
    lines.push(this.themeColorFn('accent', '═'.repeat(width)));
    lines.push('');

    // Main HUD content
    if (state.config.enabled) {
      const hudLines = renderHud(state, {
        width: width - 4, // Padding
        layout: 'expanded',
        themeColorFn: this.themeColorFn,
      });

      for (const line of hudLines) {
        lines.push('  ' + line);
      }
    } else {
      lines.push('  ' + this.themeColorFn('dim', 'HUD is disabled'));
    }

    lines.push('');

    // Configuration summary
    lines.push(this.themeColorFn('accent', '─'.repeat(width)));
    lines.push('  Configuration:');
    lines.push(`    Layout: ${state.config.layout}`);
    lines.push(`    Position: ${state.config.position}`);
    lines.push(`    Elements: ${this.getEnabledElements(state.config)}`);
    lines.push('');

    // Help
    lines.push(this.themeColorFn('dim', '  Press Escape to close, /hud configure for settings'));

    this.cachedLines = lines;
    this.lastWidth = width;
    this.invalidated = false;

    return this.cachedLines;
  }

  private getEnabledElements(config: HudConfig): string {
    const enabled = Object.entries(config.elements)
      .filter(([, cfg]) => cfg.enabled)
      .map(([name]) => name);
    return enabled.length > 0 ? enabled.join(', ') : 'none';
  }

  invalidate(): void {
    this.invalidated = true;
  }

  handleInput(data: string): void {
    // Handle keyboard input
    if (data === '\x1b' || data === 'q') { // Escape or 'q'
      this.done();
    }
  }
}

// ============================================================================
// Factory Functions
// ============================================================================

/**
 * Create a HUD widget for placement above/below the editor.
 */
export function createHudWidget(
  themeColorFn: ThemeColorFn,
  maxLines: number = 3
): HudWidget {
  const provider = getHudDataProvider();
  return new HudWidget(provider, themeColorFn, maxLines);
}

/**
 * Create a HUD overlay component for display in a modal.
 */
export function createHudOverlay(
  themeColorFn: ThemeColorFn,
  done: (result?: unknown) => void
): HudOverlayComponent {
  const provider = getHudDataProvider();
  return new HudOverlayComponent(provider, themeColorFn, done);
}

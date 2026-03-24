/**
 * Output Speed Tracker
 *
 * Calculates tokens/second output rate by caching the last known
 * output token count and comparing with current values.
 *
 * Cache is stored in ~/.pi/pi-hud-speed-cache.json
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { homedir } from 'node:os';

const SPEED_WINDOW_MS = 2000; // 2 second window for speed calculation
const CACHE_FILE = 'pi-hud-speed-cache.json';
const CACHE_DIR = path.join(homedir(), '.pi');
const CACHE_PATH = path.join(CACHE_DIR, CACHE_FILE);

interface SpeedCache {
  outputTokens: number;
  timestamp: number;
}

/**
 * Read the speed cache from disk.
 */
function readCache(): SpeedCache | null {
  try {
    if (!fs.existsSync(CACHE_PATH)) return null;
    const content = fs.readFileSync(CACHE_PATH, 'utf8');
    const parsed = JSON.parse(content) as SpeedCache;
    if (
      typeof parsed.outputTokens !== 'number' ||
      typeof parsed.timestamp !== 'number' ||
      !Number.isFinite(parsed.outputTokens) ||
      !Number.isFinite(parsed.timestamp)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Write the speed cache to disk.
 */
function writeCache(cache: SpeedCache): void {
  try {
    if (!fs.existsSync(CACHE_DIR)) {
      fs.mkdirSync(CACHE_DIR, { recursive: true });
    }
    fs.writeFileSync(CACHE_PATH, JSON.stringify(cache), 'utf8');
  } catch {
    // Ignore cache write failures
  }
}

/**
 * Calculate the current output speed in tokens/second.
 *
 * @param outputTokens - Current output token count
 * @returns Speed in tokens/second, or null if not enough data
 */
export function getOutputSpeed(outputTokens: number): number | null {
  if (!Number.isFinite(outputTokens) || outputTokens < 0) {
    return null;
  }

  const now = Date.now();
  const previous = readCache();

  let speed: number | null = null;

  if (previous && outputTokens >= previous.outputTokens) {
    const deltaTokens = outputTokens - previous.outputTokens;
    const deltaMs = now - previous.timestamp;

    // Only calculate speed if:
    // - There are new tokens (deltaTokens > 0)
    // - Time has passed (deltaMs > 0)
    // - Within the time window (deltaMs <= SPEED_WINDOW_MS)
    if (deltaTokens > 0 && deltaMs > 0 && deltaMs <= SPEED_WINDOW_MS) {
      speed = deltaTokens / (deltaMs / 1000);
    }
  }

  writeCache({ outputTokens, timestamp: now });
  return speed;
}

/**
 * Format a speed value for display.
 *
 * @param speed - Speed in tokens/second
 * @returns Formatted string (e.g., "45 tok/s" or "<1 tok/s")
 */
export function formatSpeed(speed: number | null | undefined): string {
  if (speed === null || speed === undefined) return '';
  if (speed < 1) return '<1 tok/s';
  if (speed < 100) return `${Math.round(speed)} tok/s`;
  return `${Math.round(speed / 10) * 10} tok/s`;
}

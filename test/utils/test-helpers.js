"use strict";
/**
 * Test Utilities and Helpers
 *
 * Shared utilities for testing pi-hud.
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.mockThemeColorFn = mockThemeColorFn;
exports.mockThemeColorFnWithMarkers = mockThemeColorFnWithMarkers;
exports.withTempHome = withTempHome;
exports.withTempHomeSync = withTempHomeSync;
exports.stripAnsi = stripAnsi;
exports.hasAnsi = hasAnsi;
exports.getDefaultTestConfig = getDefaultTestConfig;
exports.getTestContextUsage = getTestContextUsage;
exports.getTestGitStatus = getTestGitStatus;
const promises_1 = require("node:fs/promises");
const node_os_1 = require("node:os");
const path = __importStar(require("node:path"));
/**
 * Mock theme color function that just returns the text (no coloring).
 */
function mockThemeColorFn(color, text) {
    return text;
}
/**
 * Mock theme color function that wraps text with color markers for testing.
 */
function mockThemeColorFnWithMarkers(color, text) {
    return `[${color}]${text}[/${color}]`;
}
/**
 * Execute a function with a temporary HOME directory.
 * Used for isolating file-based tests (speed-tracker, config persistence).
 */
async function withTempHome(fn) {
    const tmpDir = await (0, promises_1.mkdtemp)(path.join((0, node_os_1.tmpdir)(), 'pi-hud-test-'));
    const originalHome = process.env.HOME;
    const originalUserProfile = process.env.USERPROFILE;
    process.env.HOME = tmpDir;
    process.env.USERPROFILE = tmpDir;
    try {
        await fn(tmpDir);
    }
    finally {
        if (originalHome !== undefined) {
            process.env.HOME = originalHome;
        }
        else {
            delete process.env.HOME;
        }
        if (originalUserProfile !== undefined) {
            process.env.USERPROFILE = originalUserProfile;
        }
        else {
            delete process.env.USERPROFILE;
        }
        await (0, promises_1.rm)(tmpDir, { recursive: true, force: true });
    }
}
/**
 * Execute a function with a temporary HOME directory (sync version).
 */
function withTempHomeSync(fn) {
    const fs = require('node:fs');
    const os = require('node:os');
    const path = require('node:path');
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pi-hud-test-'));
    const originalHome = process.env.HOME;
    const originalUserProfile = process.env.USERPROFILE;
    process.env.HOME = tmpDir;
    process.env.USERPROFILE = tmpDir;
    try {
        return fn(tmpDir);
    }
    finally {
        if (originalHome !== undefined) {
            process.env.HOME = originalHome;
        }
        else {
            delete process.env.HOME;
        }
        if (originalUserProfile !== undefined) {
            process.env.USERPROFILE = originalUserProfile;
        }
        else {
            delete process.env.USERPROFILE;
        }
        fs.rmSync(tmpDir, { recursive: true, force: true });
    }
}
/**
 * Strip ANSI escape codes from a string.
 */
function stripAnsi(str) {
    // eslint-disable-next-line no-control-regex
    return str.replace(/\x1b\[[0-9;]*m/g, '');
}
/**
 * Check if a string contains ANSI escape codes.
 */
function hasAnsi(str) {
    // eslint-disable-next-line no-control-regex
    return /\x1b\[[0-9;]*m/.test(str);
}
/**
 * Default HUD config for testing.
 */
function getDefaultTestConfig() {
    return {
        enabled: true,
        position: 'above-editor',
        layout: 'compact',
        elements: {
            context: { enabled: true, showBar: true, displayMode: 'percent' },
            tools: { enabled: true, maxDisplay: 5, showTargets: true },
            git: { enabled: true, showDirty: true, showAheadBehind: false, showFileStats: false },
            agents: { enabled: true },
            todos: { enabled: true, showProgress: true },
            session: { enabled: true, showDuration: true, showTokens: false, showCost: false, showSpeed: true },
            usage: { enabled: true, showBars: true, threshold: 0, showResetTime: true },
        },
        thresholds: {
            contextWarning: 70,
            contextCritical: 85,
            usageWarning: 75,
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
}
/**
 * Default test context usage.
 */
function getTestContextUsage(overrides = {}) {
    return {
        inputTokens: 50000,
        outputTokens: 10000,
        cacheReadTokens: 0,
        cacheWriteTokens: 0,
        totalTokens: 60000,
        contextWindowSize: 200000,
        usedPercentage: 25,
        ...overrides,
    };
}
/**
 * Default test git status.
 */
function getTestGitStatus(overrides = {}) {
    return {
        branch: 'main',
        isDirty: false,
        ahead: 0,
        behind: 0,
        modified: 0,
        added: 0,
        deleted: 0,
        untracked: 0,
        ...overrides,
    };
}
//# sourceMappingURL=test-helpers.js.map
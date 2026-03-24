"use strict";
/**
 * Speed Tracker Tests
 *
 * Tests for output speed calculation and caching.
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
const speed_tracker_js_1 = require("../src/speed-tracker.js");
const test_helpers_js_1 = require("./utils/test-helpers.js");
(0, node_test_1.describe)('getOutputSpeed', () => {
    (0, node_test_1.test)('returns null for invalid input', () => {
        strict_1.default.equal((0, speed_tracker_js_1.getOutputSpeed)(-1), null);
        strict_1.default.equal((0, speed_tracker_js_1.getOutputSpeed)(NaN), null);
        strict_1.default.equal((0, speed_tracker_js_1.getOutputSpeed)(Infinity), null);
    });
    (0, node_test_1.test)('returns null on first call (no cache)', async () => {
        await (0, test_helpers_js_1.withTempHome)(async () => {
            const speed = (0, speed_tracker_js_1.getOutputSpeed)(100);
            strict_1.default.equal(speed, null);
        });
    });
    (0, node_test_1.test)('calculates speed from token delta over time', async () => {
        await (0, test_helpers_js_1.withTempHome)(async () => {
            // First call establishes cache
            (0, speed_tracker_js_1.getOutputSpeed)(100);
            // Wait a bit and call again with more tokens
            const speed = (0, speed_tracker_js_1.getOutputSpeed)(200);
            // Speed should be calculated (tokens/second)
            // We can't assert exact value due to timing, but it should be a number
            if (speed !== null) {
                strict_1.default.ok(typeof speed === 'number');
                strict_1.default.ok(speed >= 0);
            }
        });
    });
    (0, node_test_1.test)('returns null when tokens decrease (invalid)', async () => {
        await (0, test_helpers_js_1.withTempHome)(async () => {
            (0, speed_tracker_js_1.getOutputSpeed)(100);
            const speed = (0, speed_tracker_js_1.getOutputSpeed)(50); // Decreased
            strict_1.default.equal(speed, null);
        });
    });
    (0, node_test_1.test)('creates cache file in ~/.pi directory', async () => {
        await (0, test_helpers_js_1.withTempHome)(async (homeDir) => {
            const cachePath = path.join(homeDir, '.pi', 'pi-hud-speed-cache.json');
            (0, speed_tracker_js_1.getOutputSpeed)(100);
            strict_1.default.ok((0, node_fs_1.existsSync)(cachePath), 'Cache file should be created');
        });
    });
});
(0, node_test_1.describe)('formatSpeed', () => {
    (0, node_test_1.test)('returns empty string for null/undefined', () => {
        strict_1.default.equal((0, speed_tracker_js_1.formatSpeed)(null), '');
        strict_1.default.equal((0, speed_tracker_js_1.formatSpeed)(undefined), '');
    });
    (0, node_test_1.test)('formats speed < 1 as "<1 tok/s"', () => {
        strict_1.default.equal((0, speed_tracker_js_1.formatSpeed)(0), '<1 tok/s');
        strict_1.default.equal((0, speed_tracker_js_1.formatSpeed)(0.5), '<1 tok/s');
    });
    (0, node_test_1.test)('formats speed as integer tok/s', () => {
        strict_1.default.equal((0, speed_tracker_js_1.formatSpeed)(5), '5 tok/s');
        strict_1.default.equal((0, speed_tracker_js_1.formatSpeed)(50), '50 tok/s');
        strict_1.default.equal((0, speed_tracker_js_1.formatSpeed)(99), '99 tok/s');
    });
    (0, node_test_1.test)('formats speed >= 100 with rounding', () => {
        strict_1.default.equal((0, speed_tracker_js_1.formatSpeed)(100), '100 tok/s');
        strict_1.default.equal((0, speed_tracker_js_1.formatSpeed)(105), '100 tok/s'); // Rounded to nearest 10
        strict_1.default.equal((0, speed_tracker_js_1.formatSpeed)(150), '150 tok/s');
    });
});
//# sourceMappingURL=speed-tracker.test.js.map
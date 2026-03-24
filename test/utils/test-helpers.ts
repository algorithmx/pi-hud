/**
 * Test Utilities and Helpers
 *
 * Shared utilities for testing pi-hud.
 */

import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import * as path from 'node:path';

/**
 * Mock theme color function that just returns the text (no coloring).
 */
export function mockThemeColorFn(color: string, text: string): string {
	return text;
}

/**
 * Mock theme color function that wraps text with color markers for testing.
 */
export function mockThemeColorFnWithMarkers(color: string, text: string): string {
	return `[${color}]${text}[/${color}]`;
}

/**
 * Execute a function with a temporary HOME directory.
 * Used for isolating file-based tests (speed-tracker, config persistence).
 */
export async function withTempHome(fn: (homeDir: string) => Promise<void>): Promise<void> {
	const tmpDir = await mkdtemp(path.join(tmpdir(), 'pi-hud-test-'));
	const originalHome = process.env.HOME;
	const originalUserProfile = process.env.USERPROFILE;
	
	process.env.HOME = tmpDir;
	process.env.USERPROFILE = tmpDir;
	
	try {
		await fn(tmpDir);
	} finally {
		if (originalHome !== undefined) {
			process.env.HOME = originalHome;
		} else {
			delete process.env.HOME;
		}
		if (originalUserProfile !== undefined) {
			process.env.USERPROFILE = originalUserProfile;
		} else {
			delete process.env.USERPROFILE;
		}
		await rm(tmpDir, { recursive: true, force: true });
	}
}

/**
 * Execute a function with a temporary HOME directory (sync version).
 */
export function withTempHomeSync<T>(fn: (homeDir: string) => T): T {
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
	} finally {
		if (originalHome !== undefined) {
			process.env.HOME = originalHome;
		} else {
			delete process.env.HOME;
		}
		if (originalUserProfile !== undefined) {
			process.env.USERPROFILE = originalUserProfile;
		} else {
			delete process.env.USERPROFILE;
		}
		fs.rmSync(tmpDir, { recursive: true, force: true });
	}
}

/**
 * Strip ANSI escape codes from a string.
 */
export function stripAnsi(str: string): string {
	// eslint-disable-next-line no-control-regex
	return str.replace(/\x1b\[[0-9;]*m/g, '');
}

/**
 * Check if a string contains ANSI escape codes.
 */
export function hasAnsi(str: string): boolean {
	// eslint-disable-next-line no-control-regex
	return /\x1b\[[0-9;]*m/.test(str);
}

/**
 * Default HUD config for testing.
 */
export function getDefaultTestConfig() {
	return {
		enabled: true,
		position: 'above-editor' as const,
		layout: 'compact' as const,
		elements: {
			context: { enabled: true, showBar: true, displayMode: 'percent' as const },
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
export function getTestContextUsage(overrides: Partial<{
	inputTokens: number;
	outputTokens: number;
	cacheReadTokens: number;
	cacheWriteTokens: number;
	totalTokens: number;
	contextWindowSize: number;
	usedPercentage: number;
}> = {}) {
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
export function getTestGitStatus(overrides: Partial<{
	branch: string | null;
	isDirty: boolean;
	ahead: number;
	behind: number;
	modified: number;
	added: number;
	deleted: number;
	untracked: number;
}> = {}) {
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

// ============================================================================
// Test Data Builders
// ============================================================================

import type { ToolEntry, AgentEntry, TodoItem, SessionInfo, UsageData } from '../../src/types.js';

/**
 * Builder for creating ToolEntry test objects.
 * Provides a fluent API for constructing tool entries with sensible defaults.
 * 
 * @example
 * const tool = new ToolBuilder().withName('Read').withTarget('file.txt').build();
 * const runningTool = new ToolBuilder().running().build();
 * const completedTool = new ToolBuilder().completed().build();
 */
export class ToolBuilder {
	private data: Partial<ToolEntry> = {};

	constructor() {
		this.withDefaults();
	}

	private withDefaults(): this {
		this.data = {
			id: `tool-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
			name: 'Read',
			status: 'running',
			startTime: Date.now(),
		};
		return this;
	}

	withId(id: string): this {
		this.data.id = id;
		return this;
	}

	withName(name: string): this {
		this.data.name = name;
		return this;
	}

	withTarget(target: string): this {
		this.data.target = target;
		return this;
	}

	withStatus(status: ToolEntry['status']): this {
		this.data.status = status;
		return this;
	}

	withStartTime(time: number): this {
		this.data.startTime = time;
		return this;
	}

	withEndTime(time: number): this {
		this.data.endTime = time;
		return this;
	}

	running(): this {
		this.data.status = 'running';
		return this;
	}

	completed(): this {
		this.data.status = 'completed';
		this.data.endTime = Date.now();
		return this;
	}

	error(): this {
		this.data.status = 'error';
		this.data.endTime = Date.now();
		return this;
	}

	build(): ToolEntry {
		return this.data as ToolEntry;
	}

	static createMany(count: number, overrides: Partial<ToolEntry> = {}): ToolEntry[] {
		return Array.from({ length: count }, (_, i) => 
			new ToolBuilder()
				.withId(`tool-${i}`)
				.withName(`Tool-${i}`)
				.withStatus(i % 2 === 0 ? 'running' : 'completed')
				.build()
		);
	}
}

/**
 * Builder for creating AgentEntry test objects.
 * Provides a fluent API for constructing agent entries with sensible defaults.
 * 
 * @example
 * const agent = new AgentBuilder().withType('Explore').withDescription('Find files').build();
 * const runningAgent = new AgentBuilder().running().build();
 */
export class AgentBuilder {
	private data: Partial<AgentEntry> = {};

	constructor() {
		this.withDefaults();
	}

	private withDefaults(): this {
		this.data = {
			id: `agent-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
			type: 'general-purpose',
			status: 'running',
			startTime: Date.now(),
		};
		return this;
	}

	withId(id: string): this {
		this.data.id = id;
		return this;
	}

	withType(type: string): this {
		this.data.type = type;
		return this;
	}

	withDescription(description: string): this {
		this.data.description = description;
		return this;
	}

	withModel(model: string): this {
		this.data.model = model;
		return this;
	}

	withStatus(status: AgentEntry['status']): this {
		this.data.status = status;
		return this;
	}

	withStartTime(time: number): this {
		this.data.startTime = time;
		return this;
	}

	withEndTime(time: number): this {
		this.data.endTime = time;
		return this;
	}

	running(): this {
		this.data.status = 'running';
		return this;
	}

	completed(): this {
		this.data.status = 'completed';
		this.data.endTime = Date.now();
		return this;
	}

	error(): this {
		this.data.status = 'error';
		this.data.endTime = Date.now();
		return this;
	}

	build(): AgentEntry {
		return this.data as AgentEntry;
	}

	static createMany(count: number, overrides: Partial<AgentEntry> = {}): AgentEntry[] {
		return Array.from({ length: count }, (_, i) => 
			new AgentBuilder()
				.withId(`agent-${i}`)
				.withType(i % 2 === 0 ? 'Explore' : 'Plan')
				.withStatus(i % 3 === 0 ? 'running' : 'completed')
				.build()
		);
	}
}

/**
 * Builder for creating TodoItem test objects.
 */
export class TodoBuilder {
	private data: Partial<TodoItem> = {};

	constructor() {
		this.withDefaults();
	}

	private withDefaults(): this {
		this.data = {
			content: 'Test task',
			status: 'pending',
		};
		return this;
	}

	withContent(content: string): this {
		this.data.content = content;
		return this;
	}

	withStatus(status: TodoItem['status']): this {
		this.data.status = status;
		return this;
	}

	pending(): this {
		this.data.status = 'pending';
		return this;
	}

	inProgress(): this {
		this.data.status = 'in_progress';
		return this;
	}

	completed(): this {
		this.data.status = 'completed';
		return this;
	}

	build(): TodoItem {
		return this.data as TodoItem;
	}

	static createMany(count: number): TodoItem[] {
		return Array.from({ length: count }, (_, i) => 
			new TodoBuilder()
				.withContent(`Task ${i + 1}`)
				.withStatus(i === 0 ? 'in_progress' : i === count - 1 ? 'completed' : 'pending')
				.build()
		);
	}
}

/**
 * Builder for creating SessionInfo test objects.
 */
export class SessionBuilder {
	private data: Partial<SessionInfo> = {};

	constructor() {
		this.withDefaults();
	}

	private withDefaults(): this {
		this.data = {
			startTime: Date.now() - 60000,
			name: 'Test Session',
			duration: 60000,
		};
		return this;
	}

	withStartTime(time: number): this {
		this.data.startTime = time;
		return this;
	}

	withName(name: string): this {
		this.data.name = name;
		return this;
	}

	withModel(model: string): this {
		this.data.model = model;
		return this;
	}

	withProvider(provider: string): this {
		this.data.provider = provider;
		return this;
	}

	build(): SessionInfo {
		return this.data as SessionInfo;
	}
}

/**
 * Test data factory for common scenarios.
 */
export const TestDataFactory = {
	/**
	 * Create a complete test scenario with all data types.
	 */
	createFullScenario(): {
		tools: ToolEntry[];
		agents: AgentEntry[];
		todos: TodoItem[];
		session: SessionInfo;
	} {
		return {
			tools: [
				new ToolBuilder().withName('Read').withTarget('file.txt').running().build(),
				new ToolBuilder().withName('Grep').withTarget('pattern').completed().build(),
			],
			agents: [
				new AgentBuilder().withType('Explore').withDescription('Finding files').running().build(),
			],
			todos: [
				new TodoBuilder().withContent('First task').inProgress().build(),
				new TodoBuilder().withContent('Second task').pending().build(),
				new TodoBuilder().withContent('Third task').completed().build(),
			],
			session: new SessionBuilder().withName('Test Session').build(),
		};
	},

	/**
	 * Create an empty test scenario.
	 */
	createEmptyScenario(): {
		tools: ToolEntry[];
		agents: AgentEntry[];
		todos: TodoItem[];
		session: SessionInfo | null;
	} {
		return {
			tools: [],
			agents: [],
			todos: [],
			session: null,
		};
	},

	/**
	 * Create a high-load test scenario.
	 */
	createHighLoadScenario(): {
		tools: ToolEntry[];
		agents: AgentEntry[];
	} {
		return {
			tools: ToolBuilder.createMany(10),
			agents: AgentBuilder.createMany(5),
		};
	},
};

/**
 * Unicode and emoji test strings for edge case testing.
 */
export const UnicodeTestStrings = {
	// Basic ASCII
	ascii: 'Hello World',
	
	// CJK characters (width 2)
	cjk: '你好世界',
	cjkMixed: 'Hello世界',
	
	// Single emoji (width 2)
	emoji: '🙂',
	emojiMultiple: '🎉🎊🎁',
	
	// Emoji with ZWJ (Zero Width Joiner) sequences (width 2)
	emojiZwjFamily: '👨‍👩‍👧‍👦',
	emojiZwjCouple: '👩‍❤️‍👨',
	emojiZwjProfession: '👨‍💻',
	
	// Skin tone modifiers
	emojiSkinTone: '👍🏽',
	
	// Combining characters (width 1)
	combining: 'café',
	combiningExplicit: 'cafe\u0301',
	
	// RTL (Right-to-Left) text
	rtl: 'مرحبا',
	
	// Mixed content
	mixed: 'Hello 👨‍👩‍👧‍👦 世界',
	
	// ANSI escape codes
	ansiRed: '\x1b[31mred text\x1b[0m',
	ansiGreen: '\x1b[32mgreen text\x1b[0m',
	ansiBold: '\x1b[1mbold text\x1b[0m',
	ansiComplex: '\x1b[1;31;40mcomplex\x1b[0m',
	ansiNested: '\x1b[31mouter\x1b[32m nested\x1b[0m outer\x1b[0m',
	
	// ANSI + Unicode mixed
	ansiUnicode: '\x1b[32mHello\x1b[0m 世界',
	ansiEmoji: '\x1b[31m🎉\x1b[0m Party',
};

/**
 * Helper to wait for async operations using setImmediate instead of setTimeout.
 * This makes tests faster and more reliable.
 */
export function waitImmediate(): Promise<void> {
	return new Promise(resolve => setImmediate(resolve));
}

/**
 * Helper to wait for the next microtask.
 */
export function waitMicrotask(): Promise<void> {
	return new Promise(resolve => queueMicrotask(resolve));
}

/**
 * Helper to wait for a specified duration (for cases where timing matters).
 * Prefer waitImmediate() or waitMicrotask() when possible.
 */
export function waitMs(ms: number): Promise<void> {
	return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Mock Date.now() for deterministic time-based tests.
 */
export function mockDateNow(timestamp: number): () => void {
	const original = Date.now;
	Date.now = () => timestamp;
	return () => { Date.now = original; };
}

/**
 * Create a predictable timestamp for testing.
 */
export function getTestTimestamp(): number {
	return 1700000000000; // Fixed timestamp for tests
}

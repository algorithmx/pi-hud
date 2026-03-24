# pi-hud

A Heads-Up Display (HUD) extension for [pi-coding-agent](https://github.com/marioslab/pi-coding-agent) that shows real-time session information including context usage, tool activity, git status, and more.

## Features

- **Context Usage Bar**: Visual progress bar showing context window utilization
- **Tool Tracking**: Real-time display of running and recent tool calls
- **Git Status**: Branch name, dirty indicator, and file change statistics
- **Agent Tracking**: Status of sub-agents and their activities
- **Todo Progress**: Track task completion and current in-progress items
- **Session Info**: Duration, model name, and token statistics

## Installation

```bash
pi install npm:pi-hud
```

Or for development:

```bash
pi install ./path/to/pi-hud
```

## Usage

### Basic Commands

| Command | Description |
|---------|-------------|
| `/hud` | Show current HUD status |
| `/hud enable` | Enable HUD display |
| `/hud disable` | Disable HUD display |
| `/hud toggle` | Toggle HUD on/off |
| `/hud status` | Show detailed status |
| `/hud help` | Show all available commands |

### Configuration

| Command | Description |
|---------|-------------|
| `/hud layout [compact\|expanded]` | Set layout mode |
| `/hud position [footer\|above-editor\|below-editor]` | Set HUD position |
| `/hud preset [full\|essential\|minimal]` | Apply configuration preset |
| `/hud element <name> [on\|off]` | Enable/disable elements |
| `/hud threshold <type> <value>` | Set thresholds |
| `/hud reset` | Reset to defaults |

### Layout Modes

- **Compact**: Single-line display with essential information
- **Expanded**: Multi-line display with detailed information

### Configuration Presets

- **full**: All elements enabled with maximum detail
- **essential**: Core elements only (context, tools, git, todos)
- **minimal**: Just context bar and git branch

### HUD Elements

| Element | Description |
|---------|-------------|
| `context` | Context window usage bar and percentage |
| `tools` | Active and recent tool calls |
| `git` | Branch name and repository status |
| `agents` | Sub-agent activity tracking |
| `todos` | Task progress and current task |
| `session` | Session duration and model info |
| `usage` | Rate limit usage (provider-dependent) |

### Thresholds

Configure color thresholds for the context bar:

```bash
/hud threshold contextWarning 70   # Yellow at 70%
/hud threshold contextCritical 90  # Red at 90%
```

## Configuration File

You can also configure HUD in your `.pi/settings.json`:

```json
{
  "hud": {
    "enabled": true,
    "position": "above-editor",
    "layout": "compact",
    "elements": {
      "context": {
        "enabled": true,
        "showBar": true,
        "displayMode": "percent"
      },
      "tools": {
        "enabled": true,
        "maxDisplay": 5,
        "showTargets": true
      },
      "git": {
        "enabled": true,
        "showDirty": true,
        "showAheadBehind": false,
        "showFileStats": false
      },
      "agents": {
        "enabled": true
      },
      "todos": {
        "enabled": true,
        "showProgress": true
      },
      "session": {
        "enabled": true,
        "showDuration": true,
        "showTokens": false,
        "showCost": false
      }
    },
    "thresholds": {
      "contextWarning": 70,
      "contextCritical": 90,
      "usageWarning": 80
    }
  }
}
```

## Display Modes

### Context Bar Display Modes

- `percent`: Show percentage only (e.g., "45%")
- `tokens`: Show token counts (e.g., "45K / 200K tokens")
- `remaining`: Show remaining percentage (e.g., "55% remaining")
- `both`: Show both (e.g., "45% (45K/200K)")

## Architecture

```
pi-hud/
├── src/
│   ├── index.ts              # Extension entry point
│   ├── hud-component.ts      # TUI component for HUD display
│   ├── hud-data-provider.ts  # Aggregates HUD state from events
│   ├── types.ts              # Type definitions
│   ├── config.ts             # Configuration management
│   ├── renderer/
│   │   ├── index.ts          # Main renderer coordinator
│   │   ├── utils.ts          # Rendering utilities
│   │   ├── context-bar.ts    # Context usage bar renderer
│   │   ├── tools-line.ts     # Active tools display
│   │   ├── agents-line.ts    # Agent status display
│   │   ├── todos-line.ts     # Todo progress display
│   │   ├── git-status.ts     # Git branch/status display
│   │   └── session-line.ts   # Session info display
│   └── commands/
│       └── hud-config.ts     # /hud command handlers
├── package.json
├── tsconfig.json
└── README.md
```

## Development

### Building

```bash
npm run build
```

### Watching

```bash
npm run watch
```

### Cleaning

```bash
npm run clean
```

## License

MIT

# AutoYes

**AutoYes** is a VS Code extension that automatically confirms AI agent permission prompts in the terminal — so you never have to manually type `y` or `yes` again.

## What it does

When AI agents like Claude Code, GitHub Copilot, or other CLI tools pause to ask for permission (e.g. "Do you want to proceed? (y/n)"), AutoYes detects the prompt and sends your configured response automatically after a short delay.

## Features

- **Automatic confirmation** — detects common `(y/n)`, `[Y/n]`, "Are you sure?", and similar prompts and responds instantly
- **Configurable patterns** — add your own regex patterns to match any prompt your tools produce
- **Toggle on/off** — enable or disable from the status bar or command palette without reloading
- **Adjustable delay** — set a delay (in ms) before the response is sent, giving you a window to intervene
- **Status bar indicator** — always know whether AutoYes is active at a glance

## Commands

| Command | Description |
|---|---|
| `AutoYes: Enable Auto-Confirm` | Turn AutoYes on |
| `AutoYes: Disable Auto-Confirm` | Turn AutoYes off |
| `AutoYes: Toggle Auto-Confirm` | Toggle the current state (also bound to the status bar item) |

## Settings

| Setting | Default | Description |
|---|---|---|
| `autoyes.enabled` | `true` | Enable/disable auto-confirm globally |
| `autoyes.patterns` | *(see below)* | Array of regex patterns that trigger a response |
| `autoyes.response` | `"y"` | The text sent when a prompt is matched (`y`, `Y`, `yes`, `Yes`, `YES`) |
| `autoyes.delayMs` | `200` | Milliseconds to wait before sending the response |
| `autoyes.showNotifications` | `true` | Flash the status bar icon when AutoYes fires |

### Default patterns

```json
[
  "Do you want to proceed",
  "Allow this action",
  "Do you want to allow",
  "Press Enter to confirm",
  "Confirm? \\(y/n\\)",
  "\\(Y/n\\)",
  "\\(y/N\\)",
  "Continue\\? \\[Y/n\\]",
  "Are you sure",
  "Do you trust"
]
```

### Adding custom patterns

Open your VS Code settings (`Ctrl+,`) and search for `autoyes.patterns`. Add any regex string that matches the prompts your tools produce:

```json
"autoyes.patterns": [
  "Do you want to proceed",
  "\\(Y/n\\)",
  "Overwrite\\?"
]
```

## How to temporarily intervene

If AutoYes is about to confirm something you want to cancel, you can:

1. Click the **AutoYes** status bar item to disable it instantly before the delay fires
2. Increase `autoyes.delayMs` to give yourself more reaction time
3. Use the command palette (`Ctrl+Shift+P`) → **AutoYes: Disable**

## Requirements

- VS Code `^1.93.0`

## Extension Settings

All settings are under the `autoyes` namespace and can be set in user or workspace settings.

## Release Notes

### 0.0.1

Initial release of AutoYes.

# AutoYes

**AutoYes** is a VS Code extension that watches every terminal for Claude Code
permission prompts and automatically confirms them — so you can stay in flow
instead of switching windows to type `y`.

<!-- Replace with an actual screen recording once you have one -->
> 📹 _Demo GIF coming soon_

---

## How it works

1. Claude Code pauses and prints a numbered permission menu in the terminal
2. AutoYes detects the prompt (pattern-matched against real Claude Code output)
3. A **countdown notification** appears — *"Confirming in 3s… (click Cancel to abort)"*
4. If you don't cancel, AutoYes sends `1` (Yes) automatically after the delay
5. Claude Code proceeds without you ever touching the keyboard

The countdown window gives you time to intervene for anything you want to
review manually — click **Cancel** and AutoYes backs off immediately.

---

## Install

### From VSIX (local build)

```bash
git clone https://github.com/logiclord67/autoyes.git
cd autoyes
npm install
npm run compile
npx @vscode/vsce package
code --install-extension autoyes-0.0.1.vsix
```

Then reload VS Code (`Ctrl+Shift+P` → **Reload Window**).

### From the Marketplace

> Not yet published — local VSIX install only for now.

---

## Usage

Once installed the extension activates automatically on VS Code startup.
Look for **`✓ AutoYes ON`** in the bottom-right status bar.

| Action | How |
|---|---|
| Toggle on/off | Click the status bar item **or** `Ctrl+Shift+Y` |
| Enable explicitly | `Ctrl+Shift+P` → **AutoYes: Enable Auto-Confirm** |
| Disable explicitly | `Ctrl+Shift+P` → **AutoYes: Disable Auto-Confirm** |
| Test detection | `Ctrl+Shift+P` → **AutoYes: Test Prompt Detection** |

---

## Settings

Open **File → Preferences → Settings** and search `autoyes`.

| Setting | Type | Default | Description |
|---|---|---|---|
| `autoyes.enabled` | boolean | `true` | Master on/off toggle |
| `autoyes.delayMs` | number | `3000` | Milliseconds before auto-confirming. Increase this for more reaction time. |
| `autoyes.showNotifications` | boolean | `true` | Show a toast after auto-confirming |
| `autoyes.logToOutput` | boolean | `false` | Log every detection event to the **AutoYes** Output Channel (useful for debugging) |

### Example `settings.json`

```json
{
  "autoyes.delayMs": 5000,
  "autoyes.showNotifications": false,
  "autoyes.logToOutput": true
}
```

---

## Detected patterns

AutoYes matches the following patterns (case-insensitive, ANSI codes stripped first):

| Pattern | Matches |
|---|---|
| `do you want to proceed` | Claude Code shell command prompts |
| `do you want to continue` | Multi-step operation prompts |
| `1. Yes` / `1) Yes` | Numbered permission menus |
| `Proceed?` | Short confirmation prompts |
| `[Y/n]` at end of line | Standard yes/no prompts |
| `(yes/no)` at end of line | Alternate yes/no style |

---

## Keyboard shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+Shift+Y` | Toggle AutoYes on/off |
| `Cmd+Shift+Y` (Mac) | Toggle AutoYes on/off |

---

## Commands

All commands are available via `Ctrl+Shift+P` under the **AutoYes** category:

- **AutoYes: Toggle Auto-Confirm** — flip the current on/off state
- **AutoYes: Enable Auto-Confirm** — explicitly enable
- **AutoYes: Disable Auto-Confirm** — explicitly disable
- **AutoYes: Test Prompt Detection** — open a test terminal and print a fake
  Claude Code prompt to verify the full detection → countdown → confirm pipeline

---

## Requirements

- VS Code `^1.93.0`
- Node.js `20.x` (for building from source)

---

## Contributing

Pull requests are welcome.

```bash
# 1. Fork and clone
git clone https://github.com/logiclord67/autoyes.git
cd autoyes

# 2. Install dependencies
npm install

# 3. Open in VS Code
code .

# 4. Press F5 to launch the Extension Development Host
#    Changes in src/ are picked up after Ctrl+Shift+F5 (restart host)

# 5. Run tests
npm run pretest

# 6. Lint
npm run lint
```

### Adding a new detection pattern

Edit the `CLAUDE_PATTERNS` array in [src/extension.ts](src/extension.ts).
Each entry is a `RegExp` tested against ANSI-stripped terminal output.
Add a corresponding row to the **Detected patterns** table in this README.

### Coding conventions

- TypeScript strict mode is on — no `any` except where the proposed API cast
  requires it
- No comments explaining *what* the code does — only *why* (hidden constraints,
  workarounds)
- `cfg()` is the single call site for `getConfiguration("autoyes")`

---

## License

[MIT](LICENSE)

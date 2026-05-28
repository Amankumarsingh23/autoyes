# Changelog

All notable changes to AutoYes are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).
Versioning follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [0.1.0] — 2025-05-29

### Added

- **Terminal prompt detection** — watches all VS Code terminals for Claude Code
  permission prompts using six regex patterns (numbered menus, `[Y/n]`,
  `(yes/no)`, `Proceed?`, and natural-language variants)
- **Countdown safety notification** — `vscode.window.withProgress` progress bar
  shows *"Confirming in Ns…"* with a Cancel button before any input is sent
- **Cancellation** — clicking Cancel or closing the terminal during the countdown
  aborts the auto-confirm and shows *"AutoYes: Cancelled — waiting for your
  manual input"*
- **Per-terminal debounce** — a `CancellationTokenSource` per terminal prevents
  duplicate countdowns when the same prompt arrives in multiple data chunks
- **Status bar item** — `✓ AutoYes ON` / `✗ AutoYes OFF` in the bottom-right
  corner; click to toggle
- **Commands** — `autoyes.toggle`, `autoyes.enable`, `autoyes.disable`,
  `autoyes.testPrompt` all registered in the Command Palette under the
  **AutoYes** category
- **Keyboard shortcut** — `Ctrl+Shift+Y` / `Cmd+Shift+Y` bound to toggle
- **Settings** — `autoyes.enabled`, `autoyes.delayMs` (default 3000 ms),
  `autoyes.showNotifications`, `autoyes.logToOutput`
- **Output Channel logging** — timestamped log lines when `logToOutput` is `true`
- **Test command** — `autoyes.testPrompt` opens a PowerShell terminal and prints
  a realistic fake Claude Code permission menu for end-to-end testing
- **ANSI stripping** — escape codes are removed before pattern matching so colour
  formatting in Claude Code output doesn't interfere with detection

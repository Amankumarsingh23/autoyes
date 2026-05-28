# AutoYes — Manual Test Checklist

Work through each test in order. Each section tells you exactly what to do,
what to expect if it works, and what the likely cause is if it doesn't.

---

## Before you start

Open a **new VS Code window** (not the project folder — any window will do).
The extension is already installed from the VSIX. If you just ran
`code --install-extension`, restart VS Code first so the new install is picked up.

---

## 1 — Extension activates on startup

**What to do**  
Open VS Code. Wait ~2 seconds for startup to finish.

**Expected**  
Bottom-right status bar shows either `✓ AutoYes ON` or `✗ AutoYes OFF`.

**If not showing**  
- Open the Command Palette (`Ctrl+Shift+P`) and run **Developer: Show Running Extensions**.
- Look for `autoyes` in the list. If it's absent, the VSIX wasn't installed correctly.
  Re-run: `code --install-extension autoyes-0.0.1.vsix`
- If listed but showing an error icon, click it to read the activation error. The most
  common cause is a Node/VS Code version mismatch — check the "Output" channel
  `Extension Host` for the stack trace.

**Status:** [ ] Pass  [ ] Fail

---

## 2 — Status bar item is visible and correct

**What to do**  
Look at the bottom-right corner of the VS Code window.

**Expected**  
- Icon + text reads `✓ AutoYes ON` (green check) when enabled.
- Hovering shows tooltip: *"AutoYes is active — click to disable"*.
- Clicking the item toggles it (see test 3).

**If not showing**  
Right-click the status bar → make sure the AutoYes entry isn't hidden.

**Status:** [ ] Pass  [ ] Fail

---

## 3 — Toggle command (Command Palette + keyboard shortcut)

### 3a — via Command Palette

**What to do**  
1. Press `Ctrl+Shift+P`.
2. Type `AutoYes` — you should see four entries:
   - AutoYes: Toggle Auto-Confirm
   - AutoYes: Enable Auto-Confirm
   - AutoYes: Disable Auto-Confirm
   - AutoYes: Test Prompt Detection
3. Run **AutoYes: Toggle Auto-Confirm**.

**Expected**  
- Status bar flips between `✓ AutoYes ON` and `✗ AutoYes OFF`.
- A toast appears: *"AutoYes: Auto-confirm enabled."* or *"…disabled."*

**If commands are missing**  
The `contributes.commands` section in `package.json` may not have been picked up.
Re-install from VSIX and restart VS Code.

### 3b — via keyboard shortcut

**What to do**  
Press `Ctrl+Shift+Y`.

**Expected**  
Same toggle behaviour as 3a — status bar changes and toast appears.

**If shortcut doesn't fire**  
Open **File → Preferences → Keyboard Shortcuts**, search `autoyes.toggle`.
Check that no other extension has claimed `Ctrl+Shift+Y`.

### 3c — via status bar click

**What to do**  
Click the `AutoYes ON/OFF` item in the status bar.

**Expected**  
Same toggle behaviour.

**Status:** [ ] Pass  [ ] Fail

---

## 4 — Enable / Disable commands work independently

**What to do**  
1. Run **AutoYes: Disable Auto-Confirm** from the Command Palette.
   → Status bar shows `✗ AutoYes OFF`.
2. Run **AutoYes: Enable Auto-Confirm**.
   → Status bar shows `✓ AutoYes ON`.
3. Open **File → Preferences → Settings**, search `autoyes.enabled`.
   Verify the checkbox matches the current state.

**Expected**  
The setting persists — if you close and reopen VS Code, `enabled` retains
whatever value you last set.

**Status:** [ ] Pass  [ ] Fail

---

## 5 — testPrompt command triggers the countdown and auto-confirm

> ⚠️ **Important limitation — read this first.**
>
> `onDidWriteTerminalData` is listed as a proposed API in several VS Code builds.
> If the event listener is not firing, the countdown will never appear even though
> every other part of the extension works.  
> You can confirm this is the problem by enabling `autoyes.logToOutput` (see test 7)
> and watching whether any log lines appear when the test prompt is printed.
>
> **On Windows**, the `testPrompt` command uses `cmd.exe echo` to print the fake
> prompt. `cmd.exe echo` does not interpret ANSI escape codes, so the output
> arrives as raw `\x1b[...` escape sequences. The pattern matching strips ANSI
> first, so detection still works — but the terminal won't look colourful.

**What to do**  
1. Make sure AutoYes is **enabled** (status bar shows ON).
2. Open the Command Palette and run **AutoYes: Test Prompt Detection**.

**Expected sequence**  
1. A new terminal named **"AutoYes Test"** opens.
2. After ~0.8 s, text appears that includes `1. Yes` and
   `Do you want to proceed? [Y/n]`.
3. Within 1–2 s of the text appearing, a **progress notification** pops up
   in the bottom-right corner:  
   *"AutoYes — Confirming in 3s… (click Cancel to abort)"*  
   The progress bar fills left-to-right over 3 seconds.
4. After 3 s, the notification closes and `1` is sent to the terminal
   (you'll see it echoed in the terminal output).
5. A second toast appears: *"AutoYes: Auto-confirmed a Claude Code prompt"*
   (only if `autoyes.showNotifications` is `true`).

**If the progress notification never appears**  
`onDidWriteTerminalData` is not firing. Likely causes:
- VS Code version < 1.56 (upgrade VS Code).
- The API is gated behind `enabledApiProposals` in this build.
  Workaround for local development only: add to `package.json`:
  ```json
  "enabledApiProposals": ["terminalDataWriteEvent"]
  ```
  Then recompile and re-package. This flag is not allowed for marketplace
  submissions but works for locally-installed VSIX files.
- Check the **AutoYes** output channel (View → Output → AutoYes) — if
  `logToOutput` is enabled you'll see whether patterns matched.

**If the terminal opens but nothing is printed**  
The 800 ms shell-init delay may not be enough on a slow machine.
Recompile with a longer delay in `runTestPrompt` (`setTimeout(..., 1500)`).

**Status:** [ ] Pass  [ ] Fail

---

## 6 — Cancellation within the delay window

**What to do**  
1. Run **AutoYes: Test Prompt Detection**.
2. Wait for the progress notification to appear.
3. Click the **Cancel** button on the notification before the 3 s timer expires.

**Expected**  
- Progress notification closes immediately.
- Toast appears: *"AutoYes: Cancelled — waiting for your manual input"*
- **No** `1` is sent to the terminal (nothing echoed in terminal output).

**Edge case — terminal closed during countdown**  
1. Run **AutoYes: Test Prompt Detection**.
2. When the progress notification appears, close the "AutoYes Test" terminal
   (click the bin icon in the terminal tab).

**Expected**  
- Progress notification closes.
- Cancellation toast appears.
- No crash / no unhandled rejection in the developer console
  (`Help → Toggle Developer Tools → Console`).

**Status:** [ ] Pass  [ ] Fail

---

## 7 — logToOutput setting (Output Channel logging)

**What to do**  
1. Open Settings (`Ctrl+,`), search `autoyes.logToOutput`, enable it.
2. Open **View → Output**, select **AutoYes** from the dropdown.
3. Run **AutoYes: Test Prompt Detection**.

**Expected lines in the Output Channel**  
```
[<timestamp>] AutoYes activated.
[<timestamp>] Pattern matched: /\b1[\.\)]\s*yes\b/i — snippet: ...
[<timestamp>] Starting 3000ms countdown.
[<timestamp>] Sent auto-confirm response: 1\r
```
Or, if you cancelled:
```
[<timestamp>] Auto-confirm cancelled.
```

**If no log lines appear at all**  
The `logToOutput` setting change isn't being picked up. Because this setting is
read fresh on every detection event (not cached), it should take effect without
a reload. If it still doesn't log, verify the Output panel is showing the correct
channel ("AutoYes", not "Extension Host").

**Status:** [ ] Pass  [ ] Fail

---

## 8 — showNotifications setting

**What to do**  
1. Open Settings, search `autoyes.showNotifications`, set it to `false`.
2. Run **AutoYes: Test Prompt Detection** and let it auto-confirm (don't cancel).

**Expected**  
- Progress countdown notification still appears (this always shows — it's the
  cancel mechanism, not a notification).
- **No** *"AutoYes: Auto-confirmed a Claude Code prompt"* toast after confirmation.

**What to do (re-enable)**  
Set `autoyes.showNotifications` back to `true` and confirm the toast reappears
on the next test run.

**Status:** [ ] Pass  [ ] Fail

---

## 9 — delayMs setting is respected

**What to do**  
1. Open Settings, search `autoyes.delayMs`, change it to `8000` (8 seconds).
2. Run **AutoYes: Test Prompt Detection**.

**Expected**  
The countdown notification reads *"Confirming in 8s…"* and takes 8 full seconds
before sending `1`.

**What to do (restore)**  
Set `autoyes.delayMs` back to `3000`.

**Status:** [ ] Pass  [ ] Fail

---

## 10 — Debounce: same terminal doesn't fire twice

**What to do**  
1. Enable `autoyes.logToOutput`.
2. Run **AutoYes: Test Prompt Detection**.
3. While the countdown is running, switch to the AutoYes Output Channel.

**Expected**  
Only **one** *"Pattern matched"* log line and **one** *"Starting countdown"* line,
even though the terminal may print the same text in multiple chunks.

**What to look for in the log**  
If debounce fires correctly you'll see:
```
[...] Pattern matched: ...
[...] Starting 3000ms countdown.
[...] Debounce active for this terminal — skipping duplicate match.  ← optional, may appear
```

**Status:** [ ] Pass  [ ] Fail

---

## 11 — Extension disabled state blocks all detection

**What to do**  
1. Run **AutoYes: Disable Auto-Confirm** (status bar shows OFF).
2. Run **AutoYes: Test Prompt Detection**.

**Expected**  
- The "AutoYes Test" terminal opens and prints the fake prompt.
- **No** countdown notification appears.
- **No** `1` is sent.

**Status:** [ ] Pass  [ ] Fail

---

## Summary table

| # | Test | Status |
|---|---|---|
| 1 | Extension activates on startup | |
| 2 | Status bar item visible and correct | |
| 3 | Toggle (palette / keyboard / status bar click) | |
| 4 | Enable / Disable commands persist setting | |
| 5 | testPrompt triggers countdown → auto-confirm | |
| 6 | Cancel button aborts, terminal-close aborts | |
| 7 | logToOutput populates Output Channel | |
| 8 | showNotifications=false suppresses success toast | |
| 9 | delayMs change is respected | |
| 10 | Debounce prevents double-fire | |
| 11 | Disabled state blocks all detection | |

---

## Known limitations and likely failure points

| Issue | Root cause | Workaround |
|---|---|---|
| Countdown never appears | `onDidWriteTerminalData` may be a proposed API in your VS Code build | Add `"enabledApiProposals": ["terminalDataWriteEvent"]` to `package.json`, recompile and re-package |
| ANSI colours missing in test terminal on Windows | `cmd.exe echo` doesn't render ANSI | Cosmetic only; detection still works |
| Test prompt text garbled on Windows | Shell escaping of ANSI bytes in `echo` | Switch `shellPath` to `powershell.exe` and use `Write-Host` in `runTestPrompt` |
| Setting change requires reload | Some settings only re-read on next detection event, not immediately | Fire another test prompt to see the new value take effect |

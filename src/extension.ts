import * as vscode from "vscode";

// Matches Claude Code's numbered-menu and yes/no confirmation prompts.
const CLAUDE_PATTERNS: RegExp[] = [
  /do you want to proceed/i,
  /do you want to continue/i,
  /\b1[\.\)]\s*yes\b/i,
  /proceed\?/i,
  /\[Y\/n\]\s*$/,
  /\(yes\/no\)\s*$/i,
];

// Strip ANSI escape codes before pattern matching.
const ANSI_RE = /\x1b\[[0-9;]*[mGKHFABCDJsuhl]/g;

let statusBarItem: vscode.StatusBarItem;
let outputChannel: vscode.OutputChannel;
let terminalDataListener: vscode.Disposable | undefined;
let enabled: boolean;

// Per-terminal debounce. Stores one CancellationTokenSource per active
// countdown so that terminal-close and deactivate() can abort in-flight ones.
const pendingByTerminal = new Map<vscode.Terminal, vscode.CancellationTokenSource>();

function cfg() {
  return vscode.workspace.getConfiguration("autoyes");
}

function log(message: string) {
  if (cfg().get<boolean>("logToOutput", false)) {
    outputChannel.appendLine(`[${new Date().toISOString()}] ${message}`);
  }
}

export function activate(context: vscode.ExtensionContext) {
  outputChannel = vscode.window.createOutputChannel("AutoYes");
  context.subscriptions.push(outputChannel);

  statusBarItem = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Right,
    100
  );
  statusBarItem.command = "autoyes.toggle";
  context.subscriptions.push(statusBarItem);

  enabled = cfg().get<boolean>("enabled", true);
  updateStatusBar();

  context.subscriptions.push(
    vscode.commands.registerCommand("autoyes.enable", () => setEnabled(true)),
    vscode.commands.registerCommand("autoyes.disable", () => setEnabled(false)),
    vscode.commands.registerCommand("autoyes.toggle", () => setEnabled(!enabled)),
    vscode.commands.registerCommand("autoyes.testPrompt", () => runTestPrompt()),

    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration("autoyes.enabled")) {
        enabled = cfg().get<boolean>("enabled", true);
        updateStatusBar();
        refreshListener(context);
        log(`Master toggle changed → ${enabled ? "ON" : "OFF"}`);
      }
    }),

    // When a terminal is closed, cancel any countdown that's waiting on it.
    vscode.window.onDidCloseTerminal((t) => {
      const cts = pendingByTerminal.get(t);
      if (cts) {
        cts.cancel();
        cts.dispose();
        pendingByTerminal.delete(t);
      }
    })
  );

  refreshListener(context);
  log("AutoYes activated.");
}

function setEnabled(value: boolean) {
  enabled = value;
  cfg().update("enabled", value, vscode.ConfigurationTarget.Global);
  updateStatusBar();
  vscode.window.showInformationMessage(
    `AutoYes: Auto-confirm ${value ? "enabled" : "disabled"}.`
  );
  log(`Auto-confirm ${value ? "enabled" : "disabled"} via command.`);
}

function updateStatusBar() {
  statusBarItem.text = enabled ? "$(check) AutoYes ON" : "$(x) AutoYes OFF";
  statusBarItem.tooltip = enabled
    ? "AutoYes is active — click to disable"
    : "AutoYes is paused — click to enable";
  statusBarItem.backgroundColor = undefined;
  statusBarItem.show();
}

function refreshListener(context: vscode.ExtensionContext) {
  terminalDataListener?.dispose();
  terminalDataListener = undefined;

  if (!enabled) {
    return;
  }

  // onDidWriteTerminalData is a proposed API not yet in the stable typings.
  type TerminalDataEvent = { terminal: vscode.Terminal; data: string };
  const windowWithData = vscode.window as unknown as {
    onDidWriteTerminalData: (handler: (e: TerminalDataEvent) => void) => vscode.Disposable;
  };

  terminalDataListener = windowWithData.onDidWriteTerminalData((e) => {
    if (!enabled) {
      return;
    }
    handleTerminalOutput(e.terminal, e.data);
  });

  context.subscriptions.push(terminalDataListener!);
}

function handleTerminalOutput(terminal: vscode.Terminal, data: string) {
  const clean = data.replace(ANSI_RE, "");

  const matchedPattern = CLAUDE_PATTERNS.find((re) => re.test(clean));
  if (!matchedPattern) {
    return;
  }

  log(`Pattern matched: ${matchedPattern} — snippet: ${clean.trim().slice(0, 120)}`);

  // Debounce: one countdown per terminal at a time.
  if (pendingByTerminal.has(terminal)) {
    log("Debounce active for this terminal — skipping duplicate match.");
    return;
  }

  const config = cfg();
  const delayMs = config.get<number>("delayMs", 3000);
  const showNotifications = config.get<boolean>("showNotifications", true);

  log(`Starting ${delayMs}ms countdown.`);

  const cts = new vscode.CancellationTokenSource();
  pendingByTerminal.set(terminal, cts);

  // Fire-and-forget. startCountdown owns cleanup of the map entry and cts.
  startCountdown(terminal, delayMs, showNotifications, cts).catch((err) => {
    log(`Countdown error: ${err}`);
  });
}

async function startCountdown(
  terminal: vscode.Terminal,
  delayMs: number,
  showNotifications: boolean,
  cts: vscode.CancellationTokenSource
): Promise<void> {
  // Resolved to true only when the full delay elapses without cancellation.
  let confirmed = false;

  try {
    await vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title: "AutoYes",
        cancellable: true,
      },
      (progress, userToken) =>
        new Promise<void>((resolve) => {
          const tickMs = 100;
          const totalTicks = Math.max(1, Math.ceil(delayMs / tickMs));
          let tick = 0;

          // Prime the notification with the initial message before any tick fires.
          progress.report({
            increment: 0,
            message: `Confirming in ${Math.ceil(delayMs / 1000)}s… (click Cancel to abort)`,
          });

          const interval = setInterval(() => {
            // userToken  = the Cancel button on the notification
            // cts.token  = external cancel (terminal closed, deactivate)
            if (userToken.isCancellationRequested || cts.token.isCancellationRequested) {
              clearInterval(interval);
              resolve();
              return;
            }

            tick++;
            const remainingSecs = Math.ceil(
              Math.max(0, delayMs - tick * tickMs) / 1000
            );

            progress.report({
              increment: 100 / totalTicks,
              message: `Confirming in ${remainingSecs}s… (click Cancel to abort)`,
            });

            if (tick >= totalTicks) {
              clearInterval(interval);
              confirmed = true;
              resolve();
            }
          }, tickMs);
        })
    );
  } finally {
    // Always clean up regardless of how the countdown ends.
    pendingByTerminal.delete(terminal);
    cts.dispose();
  }

  if (confirmed) {
    terminal.sendText("1\r", false);
    log("Sent auto-confirm response: 1\\r");

    if (showNotifications) {
      vscode.window.showInformationMessage(
        "AutoYes: Auto-confirmed a Claude Code prompt"
      );
    }

    statusBarItem.text = "$(zap) AutoYes";
    setTimeout(() => updateStatusBar(), 2000);
  } else {
    log("Auto-confirm cancelled.");
    // Always show the cancellation message — the user needs to know they must
    // respond manually.
    vscode.window.showInformationMessage(
      "AutoYes: Cancelled — waiting for your manual input"
    );
  }
}

function runTestPrompt() {
  // The fake prompt is printed line by line so it looks like real Claude Code
  // output, with the numbered-menu line that CLAUDE_PATTERNS matches.
  const lines = [
    "",
    "  \x1b[1mClaude Code\x1b[0m wants to run a shell command:",
    "  \x1b[33m$ echo hello\x1b[0m",
    "",
    "  \x1b[36m1. Yes\x1b[0m",
    "  2. No",
    "  3. Always allow",
    "",
    "  \x1b[2mDo you want to proceed? [Y/n]\x1b[0m ",
  ].join("\r\n");

  const terminal = vscode.window.createTerminal({
    name: "AutoYes Test",
    shellPath: process.platform === "win32" ? "cmd.exe" : "/bin/sh",
  });
  terminal.show();

  // Give the shell a moment to initialise before printing the fake prompt,
  // otherwise the output races with the shell's own startup text.
  setTimeout(() => {
    if (process.platform === "win32") {
      terminal.sendText(`echo ${lines}`, true);
    } else {
      terminal.sendText(`printf '%b' '${lines}'`, true);
    }
    log("Test prompt sent to terminal.");
  }, 800);
}

export function deactivate() {
  terminalDataListener?.dispose();
  for (const cts of pendingByTerminal.values()) {
    cts.cancel();
    cts.dispose();
  }
  pendingByTerminal.clear();
}

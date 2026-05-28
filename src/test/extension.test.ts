import * as assert from "assert";
import * as vscode from "vscode";

suite("AutoYes Extension Test Suite", () => {
  vscode.window.showInformationMessage("Starting AutoYes tests.");

  test("Extension should be present", () => {
    assert.ok(vscode.extensions.getExtension("logiclord67.autoyes"));
  });

  test("Commands should be registered", async () => {
    const commands = await vscode.commands.getCommands(true);
    assert.ok(commands.includes("autoyes.enable"), "enable command missing");
    assert.ok(commands.includes("autoyes.disable"), "disable command missing");
    assert.ok(commands.includes("autoyes.toggle"), "toggle command missing");
  });

  test("Default configuration values are correct", () => {
    const config = vscode.workspace.getConfiguration("autoyes");
    assert.strictEqual(config.get<boolean>("enabled"), true);
    assert.strictEqual(config.get<string>("response"), "y");
    assert.strictEqual(config.get<number>("delayMs"), 200);
    assert.strictEqual(config.get<boolean>("showNotifications"), true);
    assert.ok(Array.isArray(config.get<string[]>("patterns")));
  });
});

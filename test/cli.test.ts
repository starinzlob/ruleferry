import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import test from "node:test";

const cli = fileURLToPath(new URL("../src/cli.js", import.meta.url));

function execute(root: string, ...args: string[]) {
  return spawnSync(process.execPath, [cli, ...args, "--root", root], {
    encoding: "utf8",
  });
}

test("CLI completes init, diff, sync, and check end to end", () => {
  const root = mkdtempSync(path.join(tmpdir(), "agentrules-cli-"));
  try {
    writeFileSync(path.join(root, "AGENTS.md"), "# Rules\n\n- Always run tests.\n", "utf8");

    const missing = execute(root, "check");
    assert.equal(missing.status, 1);
    assert.match(missing.stdout, /missing-source/);

    const init = execute(root, "init", "--from", "agents");
    assert.equal(init.status, 0, init.stderr);

    const diff = execute(root, "diff", "--target", "claude");
    assert.equal(diff.status, 0, diff.stderr);
    assert.match(diff.stdout, /CLAUDE\.md/);

    const sync = execute(root, "sync");
    assert.equal(sync.status, 0, sync.stderr);
    assert.match(sync.stdout, /Synchronized 6 target file/);

    const secondSync = execute(root, "sync");
    assert.equal(secondSync.status, 0, secondSync.stderr);
    assert.match(secondSync.stdout, /already in sync/);

    const check = execute(root, "check", "--strict");
    assert.equal(check.status, 0, check.stdout + check.stderr);
    assert.match(check.stdout, /No issues found/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

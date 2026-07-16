import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { applySync, checkProject, initializeProject, planSync } from "../src/project.js";

test("init imports an existing rules file and sync preserves unmanaged content", () => {
  const root = mkdtempSync(path.join(tmpdir(), "agentrules-"));
  try {
    writeFileSync(path.join(root, "AGENTS.md"), "# Local notes\n\n- Always run tests.\n", "utf8");
    const initialized = initializeProject(root, "agents");
    assert.equal(initialized.importedFrom, "AGENTS.md");

    const firstPlan = planSync(root, ["claude", "agents", "cursor"]);
    assert.equal(firstPlan.every((write) => write.changed), true);
    assert.equal(applySync(root, firstPlan), 3);

    const agents = readFileSync(path.join(root, "AGENTS.md"), "utf8");
    assert.match(agents, /# Local notes/);
    assert.match(agents, /<!-- agentrules:start -->/);

    const secondPlan = planSync(root, ["claude", "agents", "cursor"]);
    assert.equal(secondPlan.every((write) => !write.changed), true);
    assert.deepEqual(checkProject(root).issues, []);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

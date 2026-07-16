import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { applySync, checkProject, initializeProject, loadConfig, planSync } from "../src/project.js";

test("init imports an existing rules file and sync preserves unmanaged content", () => {
  const root = mkdtempSync(path.join(tmpdir(), "ruleferry-"));
  try {
    writeFileSync(path.join(root, "AGENTS.md"), "# Local notes\n\n- Always run tests.\n", "utf8");
    const initialized = initializeProject(root, "agents");
    assert.equal(initialized.importedFrom, "AGENTS.md");

    const firstPlan = planSync(root, ["claude", "agents", "cursor"]);
    assert.equal(firstPlan.every((write) => write.changed), true);
    assert.equal(applySync(root, firstPlan), 3);

    const agents = readFileSync(path.join(root, "AGENTS.md"), "utf8");
    assert.match(agents, /# Local notes/);
    assert.match(agents, /<!-- ruleferry:start -->/);

    const secondPlan = planSync(root, ["claude", "agents", "cursor"]);
    assert.equal(secondPlan.every((write) => !write.changed), true);
    assert.deepEqual(checkProject(root).issues, []);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("legacy AgentRules projects remain readable and migrate managed markers safely", () => {
  const root = mkdtempSync(path.join(tmpdir(), "ruleferry-legacy-"));
  try {
    mkdirSync(path.join(root, ".agentrules"), { recursive: true });
    mkdirSync(path.join(root, ".cursor/rules"), { recursive: true });
    writeFileSync(path.join(root, ".agentrules.json"), JSON.stringify({
      version: 1,
      source: ".agentrules/rules.md",
      targets: ["agents", "cursor"],
    }), "utf8");
    writeFileSync(path.join(root, ".agentrules/rules.md"), "- Updated shared rule.\n", "utf8");
    writeFileSync(path.join(root, "AGENTS.md"), "# Local\n\n<!-- agentrules:start -->\n- Old shared rule.\n<!-- agentrules:end -->\n", "utf8");
    writeFileSync(path.join(root, ".cursor/rules/agentrules.mdc"), "---\nalwaysApply: true\n---\n\n<!-- agentrules:start -->\n- Old shared rule.\n<!-- agentrules:end -->\n", "utf8");

    assert.equal(loadConfig(root).source, ".agentrules/rules.md");
    const writes = planSync(root);
    assert.equal(writes.find((write) => write.adapter === "cursor")?.path, ".cursor/rules/agentrules.mdc");
    assert.equal(applySync(root, writes), 2);
    const agents = readFileSync(path.join(root, "AGENTS.md"), "utf8");
    assert.match(agents, /<!-- ruleferry:start -->/);
    assert.doesNotMatch(agents, /<!-- agentrules:start -->/);
    assert.match(agents, /# Local/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

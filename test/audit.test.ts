import assert from "node:assert/strict";
import test from "node:test";
import { auditDocuments } from "../src/audit.js";

test("audit finds duplicates, conflicts, secrets, and user-specific paths", () => {
  const report = auditDocuments("/tmp/project", [
    {
      adapter: "agents",
      path: "AGENTS.md",
      content: "- Always use npm for package installation.\n- Run npm test before completion.",
    },
    {
      adapter: "claude",
      path: "CLAUDE.md",
      content: "- Never use npm for package installation.\n- Run npm test before completion.\n- token=abcdefghijklmnop\n- Read /Users/alice/private/config.json",
    },
  ], true);

  const kinds = new Set(report.issues.map((issue) => issue.kind));
  assert.equal(kinds.has("duplicate"), true);
  assert.equal(kinds.has("conflict"), true);
  assert.equal(kinds.has("secret"), true);
  assert.equal(kinds.has("portability"), true);
});

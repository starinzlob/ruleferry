import assert from "node:assert/strict";
import test from "node:test";
import { extractRules, normalizeRule } from "../src/parser.js";

test("extractRules ignores headings, frontmatter, and code blocks", () => {
  const rules = extractRules({
    adapter: "cursor",
    path: ".cursor/rules/example.mdc",
    content: `---
alwaysApply: true
---
# Rules
- Always run tests before reporting completion.

\`\`\`sh
npm test
\`\`\`

Keep changes focused on the requested scope.`,
  });

  assert.deepEqual(rules.map((rule) => rule.text), [
    "Always run tests before reporting completion.",
    "Keep changes focused on the requested scope.",
  ]);
  assert.equal(normalizeRule("**Always** run the tests!"), "always run tests");
});

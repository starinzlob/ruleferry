import type { CheckReport, InstructionDocument, Issue, Rule } from "./types.js";
import { extractRules } from "./parser.js";

const directiveWords = new Set([
  "always", "must", "required", "require", "use", "enable", "allow", "prefer",
  "never", "not", "do", "dont", "disable", "avoid", "forbid", "should",
]);

function tokens(rule: Rule): Set<string> {
  return new Set(
    rule.normalized
      .split(" ")
      .map((token) => token.replace(/[^\p{L}\p{N}/._-]/gu, ""))
      .filter((token) => token.length > 2 && !directiveWords.has(token)),
  );
}

function polarity(text: string): "positive" | "negative" | undefined {
  if (/\b(?:never|must not|do not|don['’]?t|disable|avoid|forbid)\b/i.test(text)) {
    return "negative";
  }
  if (/\b(?:always|must|required|use|enable|allow|prefer)\b/i.test(text)) {
    return "positive";
  }
  return undefined;
}

function jaccard(left: Set<string>, right: Set<string>): number {
  const intersection = [...left].filter((token) => right.has(token)).length;
  const union = new Set([...left, ...right]).size;
  return union === 0 ? 0 : intersection / union;
}

function location(rule: Rule): { path: string; line: number } {
  return { path: rule.path, line: rule.line };
}

export function auditDocuments(
  root: string,
  documents: InstructionDocument[],
  sourceExists: boolean,
): CheckReport {
  const rules = documents.flatMap(extractRules);
  const issues: Issue[] = [];

  if (!sourceExists) {
    issues.push({
      kind: "missing-source",
      severity: "error",
      message: "Canonical source is missing. Run `agentrules init` first.",
      locations: [],
    });
  }

  const duplicateGroups = new Map<string, Rule[]>();
  for (const rule of rules) {
    const group = duplicateGroups.get(rule.normalized) ?? [];
    group.push(rule);
    duplicateGroups.set(rule.normalized, group);
  }
  for (const group of duplicateGroups.values()) {
    const distinctFiles = new Set(group.map((rule) => rule.path));
    if (group.length > 1 && distinctFiles.size > 1) {
      issues.push({
        kind: "duplicate",
        severity: "warning",
        message: `Duplicate rule: “${group[0]?.text ?? ""}”`,
        locations: group.map(location),
      });
    }
  }

  for (let leftIndex = 0; leftIndex < rules.length; leftIndex += 1) {
    const left = rules[leftIndex];
    if (!left) continue;
    const leftPolarity = polarity(left.text);
    if (!leftPolarity) continue;
    for (let rightIndex = leftIndex + 1; rightIndex < rules.length; rightIndex += 1) {
      const right = rules[rightIndex];
      if (!right || left.path === right.path) continue;
      const rightPolarity = polarity(right.text);
      if (!rightPolarity || leftPolarity === rightPolarity) continue;
      const leftTokens = tokens(left);
      const rightTokens = tokens(right);
      const shared = [...leftTokens].filter((token) => rightTokens.has(token)).length;
      if (shared >= 2 && jaccard(leftTokens, rightTokens) >= 0.45) {
        issues.push({
          kind: "conflict",
          severity: "warning",
          message: `Possible conflict: “${left.text}” ↔ “${right.text}”`,
          locations: [location(left), location(right)],
        });
      }
    }
  }

  const seenSensitive = new Set<string>();
  for (const document of documents) {
    const lines = document.content.split(/\r?\n/);
    lines.forEach((text, index) => {
      const secret = /(?:sk-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|(?:api[_ -]?key|token|secret)\s*[:=]\s*["']?[A-Za-z0-9_./+-]{12,})/i.test(text);
      if (secret) {
        const key = `${document.path}:${index + 1}`;
        if (!seenSensitive.has(key)) {
          seenSensitive.add(key);
          issues.push({
            kind: "secret",
            severity: "error",
            message: "Possible secret embedded in an instruction file.",
            locations: [{ path: document.path, line: index + 1 }],
          });
        }
      }
      if (/\/(?:Users|home)\/[A-Za-z0-9._-]+\//.test(text)) {
        issues.push({
          kind: "portability",
          severity: "warning",
          message: "User-specific absolute path may not work for collaborators.",
          locations: [{ path: document.path, line: index + 1 }],
        });
      }
    });
  }

  return { root, documents: documents.length, rules: rules.length, issues };
}

import type { InstructionDocument, Rule } from "./types.js";

function stripFrontmatter(lines: string[]): string[] {
  if (lines[0]?.trim() !== "---") return lines;
  const end = lines.slice(1).findIndex((line) => line.trim() === "---");
  return end === -1 ? lines : lines.slice(end + 2);
}

export function normalizeRule(text: string): string {
  return text
    .toLowerCase()
    .replace(/[`*_~#[\](){}<>]/g, " ")
    .replace(/\b(?:the|a|an|please|project|repository|repo)\b/g, " ")
    .replace(/[^\p{L}\p{N}/._-]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractRules(document: InstructionDocument): Rule[] {
  const sourceLines = document.content.replace(/\r\n/g, "\n").split("\n");
  const lines = stripFrontmatter(sourceLines);
  const offset = sourceLines.length - lines.length;
  const rules: Rule[] = [];
  let inFence = false;
  let paragraph: string[] = [];
  let paragraphStart = 0;

  const flushParagraph = () => {
    const text = paragraph.join(" ").trim();
    if (text.length >= 12) {
      rules.push({
        adapter: document.adapter,
        path: document.path,
        line: paragraphStart + offset + 1,
        text,
        normalized: normalizeRule(text),
      });
    }
    paragraph = [];
  };

  lines.forEach((raw, index) => {
    const trimmed = raw.trim();
    if (trimmed.startsWith("```")) {
      flushParagraph();
      inFence = !inFence;
      return;
    }
    if (inFence || /^<!-- (?:ruleferry|agentrules):/.test(trimmed)) return;
    if (!trimmed || trimmed.startsWith("#")) {
      flushParagraph();
      return;
    }

    const listMatch = trimmed.match(/^(?:[-*+] |\d+[.)] )(.*)$/);
    if (listMatch?.[1]) {
      flushParagraph();
      const text = listMatch[1].trim();
      if (text.length >= 4) {
        rules.push({
          adapter: document.adapter,
          path: document.path,
          line: index + offset + 1,
          text,
          normalized: normalizeRule(text),
        });
      }
      return;
    }

    if (paragraph.length === 0) paragraphStart = index;
    paragraph.push(trimmed);
  });
  flushParagraph();
  return rules.filter((rule) => rule.normalized.length > 0);
}

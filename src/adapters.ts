import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import type { AdapterId } from "./types.js";

export const MANAGED_START = "<!-- agentrules:start -->";
export const MANAGED_END = "<!-- agentrules:end -->";

export interface Adapter {
  id: AdapterId;
  label: string;
  primaryPath: string;
  discover(root: string): string[];
  render(content: string): string;
}

const singleFile = (relativePath: string) => (root: string): string[] => {
  const absolute = path.join(root, relativePath);
  return existsSync(absolute) ? [absolute] : [];
};

function renderMarkdown(content: string): string {
  return `${MANAGED_START}\n${content.trim()}\n${MANAGED_END}`;
}

export const adapters: Record<AdapterId, Adapter> = {
  agents: {
    id: "agents",
    label: "Codex / AGENTS.md",
    primaryPath: "AGENTS.md",
    discover: singleFile("AGENTS.md"),
    render: renderMarkdown,
  },
  claude: {
    id: "claude",
    label: "Claude Code",
    primaryPath: "CLAUDE.md",
    discover: singleFile("CLAUDE.md"),
    render: renderMarkdown,
  },
  cursor: {
    id: "cursor",
    label: "Cursor",
    primaryPath: ".cursor/rules/agentrules.mdc",
    discover(root) {
      const directory = path.join(root, ".cursor/rules");
      if (!existsSync(directory)) return [];
      return readdirSync(directory, { withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name.endsWith(".mdc"))
        .map((entry) => path.join(directory, entry.name));
    },
    render(content) {
      return `---\ndescription: Shared project rules managed by AgentRules\nalwaysApply: true\n---\n\n${renderMarkdown(content)}`;
    },
  },
  copilot: {
    id: "copilot",
    label: "GitHub Copilot",
    primaryPath: ".github/copilot-instructions.md",
    discover: singleFile(".github/copilot-instructions.md"),
    render: renderMarkdown,
  },
  gemini: {
    id: "gemini",
    label: "Gemini CLI",
    primaryPath: "GEMINI.md",
    discover: singleFile("GEMINI.md"),
    render: renderMarkdown,
  },
  opencode: {
    id: "opencode",
    label: "OpenCode",
    primaryPath: ".opencode/rules.md",
    discover: singleFile(".opencode/rules.md"),
    render: renderMarkdown,
  },
};

export function stripManagedBlock(content: string): string {
  const start = content.indexOf(MANAGED_START);
  const end = content.indexOf(MANAGED_END);
  if (start === -1 || end === -1 || end < start) return content.trim();

  return `${content.slice(0, start)}${content.slice(end + MANAGED_END.length)}`.trim();
}

export function mergeManagedBlock(existing: string, rendered: string): string {
  const start = existing.indexOf(MANAGED_START);
  const end = existing.indexOf(MANAGED_END);

  if (start !== -1 && end !== -1 && end >= start) {
    const prefix = existing.slice(0, start).trimEnd();
    const suffix = existing.slice(end + MANAGED_END.length).trimStart();
    const renderedEnd = rendered.startsWith("---\n")
      ? rendered.indexOf("\n---\n", 4)
      : -1;
    const replacement = prefix.startsWith("---\n") && renderedEnd !== -1
      ? rendered.slice(renderedEnd + 5).trimStart()
      : rendered;
    return [prefix, replacement, suffix].filter(Boolean).join("\n\n").trimEnd() + "\n";
  }

  const unmanaged = existing.trim();
  if (!unmanaged) return rendered.trimEnd() + "\n";

  // Cursor frontmatter must remain at the beginning of the file.
  if (rendered.startsWith("---\n") && unmanaged.startsWith("---\n")) {
    const renderedEnd = rendered.indexOf("\n---\n", 4);
    const withoutGeneratedFrontmatter = renderedEnd === -1
      ? rendered
      : rendered.slice(renderedEnd + 5).trimStart();
    return `${unmanaged}\n\n${withoutGeneratedFrontmatter}`.trimEnd() + "\n";
  }

  return `${unmanaged}\n\n${rendered}`.trimEnd() + "\n";
}

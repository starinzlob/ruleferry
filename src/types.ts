export const adapterIds = [
  "agents",
  "claude",
  "cursor",
  "copilot",
  "gemini",
  "opencode",
] as const;

export type AdapterId = (typeof adapterIds)[number];

export interface RuleFerryConfig {
  version: 1;
  source: string;
  targets: AdapterId[];
}

/** @deprecated Use RuleFerryConfig. Kept for source compatibility with 0.1.0. */
export type AgentRulesConfig = RuleFerryConfig;

export interface InstructionDocument {
  adapter: AdapterId;
  path: string;
  content: string;
}

export interface Rule {
  adapter: AdapterId;
  path: string;
  line: number;
  text: string;
  normalized: string;
}

export type IssueKind =
  | "missing-source"
  | "duplicate"
  | "conflict"
  | "secret"
  | "portability";

export interface Issue {
  kind: IssueKind;
  severity: "error" | "warning";
  message: string;
  locations: Array<{ path: string; line?: number }>;
}

export interface CheckReport {
  root: string;
  documents: number;
  rules: number;
  issues: Issue[];
}

export interface PlannedWrite {
  adapter: AdapterId;
  path: string;
  before: string;
  after: string;
  changed: boolean;
}

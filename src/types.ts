export const adapterIds = [
  "agents",
  "claude",
  "cursor",
  "copilot",
  "gemini",
  "opencode",
] as const;

export type AdapterId = (typeof adapterIds)[number];

export interface AgentRulesConfig {
  version: 1;
  source: string;
  targets: AdapterId[];
}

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

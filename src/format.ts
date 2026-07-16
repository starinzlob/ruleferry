import type { CheckReport, PlannedWrite } from "./types.js";

function marker(severity: "error" | "warning"): string {
  return severity === "error" ? "✖" : "⚠";
}

export function formatReport(report: CheckReport): string {
  const lines = [
    `AgentRules checked ${report.documents} document(s) and ${report.rules} rule(s).`,
  ];
  if (report.issues.length === 0) {
    lines.push("✓ No issues found.");
    return lines.join("\n");
  }
  for (const issue of report.issues) {
    lines.push(`${marker(issue.severity)} [${issue.kind}] ${issue.message}`);
    for (const location of issue.locations) {
      lines.push(`  ${location.path}${location.line ? `:${location.line}` : ""}`);
    }
  }
  const errors = report.issues.filter((issue) => issue.severity === "error").length;
  const warnings = report.issues.length - errors;
  lines.push(`${errors} error(s), ${warnings} warning(s).`);
  return lines.join("\n");
}

export function formatGithub(report: CheckReport): string {
  if (report.issues.length === 0) return "AgentRules found no issues.";
  return report.issues.flatMap((issue) => {
    const level = issue.severity === "error" ? "error" : "warning";
    if (issue.locations.length === 0) return [`::${level}::${issue.message}`];
    return issue.locations.map((location) =>
      `::${level} file=${location.path}${location.line ? `,line=${location.line}` : ""}::${issue.message}`,
    );
  }).join("\n");
}

export function formatDiff(writes: PlannedWrite[]): string {
  const changed = writes.filter((write) => write.changed);
  if (changed.length === 0) return "✓ All target files are already in sync.";
  return changed.map((write) => {
    const state = write.before ? "update" : "create";
    const preview = write.after
      .split("\n")
      .slice(0, 8)
      .map((line) => `+ ${line}`)
      .join("\n");
    const truncated = write.after.split("\n").length > 8 ? "\n+ …" : "";
    return `--- ${write.path} (${state})\n+++ ${write.path}\n${preview}${truncated}`;
  }).join("\n\n");
}

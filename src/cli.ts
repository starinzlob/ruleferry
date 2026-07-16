#!/usr/bin/env node
import path from "node:path";
import { adapterIds, type AdapterId } from "./types.js";
import { applySync, checkProject, initializeProject, planSync } from "./project.js";
import { formatDiff, formatGithub, formatReport } from "./format.js";

interface Options {
  command: string;
  root: string;
  format: "text" | "json" | "github";
  from?: AdapterId;
  targets: AdapterId[];
  strict: boolean;
}

function help(): string {
  return `RuleFerry — safe rule sync for coding agents

Usage:
  ruleferry init [--from agents|claude|cursor|copilot|gemini|opencode]
  ruleferry check [--format text|json|github] [--strict]
  ruleferry diff [--target <adapter>]
  ruleferry sync [--target <adapter>]

Options:
  --root <path>       Project directory (default: current directory)
  --target <adapter>  Limit diff/sync to one adapter; repeatable
  --format <format>   text, json, or github
  --strict            Treat warnings as a failing check
  --help              Show this help
`;
}

function takeValue(args: string[], index: number, flag: string): string {
  const value = args[index + 1];
  if (!value || value.startsWith("--")) throw new Error(`${flag} requires a value.`);
  return value;
}

function adapter(value: string): AdapterId {
  if (!adapterIds.includes(value as AdapterId)) {
    throw new Error(`Unknown adapter: ${value}. Expected one of: ${adapterIds.join(", ")}.`);
  }
  return value as AdapterId;
}

function parseArgs(argv: string[]): Options {
  const command = argv[0] ?? "help";
  let root = process.cwd();
  let format: Options["format"] = "text";
  let from: AdapterId | undefined;
  const targets: AdapterId[] = [];
  let strict = false;

  for (let index = 1; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") return { command: "help", root, format, targets, strict };
    if (arg === "--strict") {
      strict = true;
      continue;
    }
    if (arg === "--root") {
      root = path.resolve(takeValue(argv, index, arg));
      index += 1;
      continue;
    }
    if (arg === "--format") {
      const value = takeValue(argv, index, arg);
      if (!(["text", "json", "github"] as string[]).includes(value)) {
        throw new Error(`Unknown format: ${value}.`);
      }
      format = value as Options["format"];
      index += 1;
      continue;
    }
    if (arg === "--from") {
      from = adapter(takeValue(argv, index, arg));
      index += 1;
      continue;
    }
    if (arg === "--target") {
      targets.push(adapter(takeValue(argv, index, arg)));
      index += 1;
      continue;
    }
    throw new Error(`Unknown option: ${arg}.`);
  }
  return { command, root, format, ...(from ? { from } : {}), targets, strict };
}

export function run(argv = process.argv.slice(2)): number {
  const options = parseArgs(argv);
  if (options.command === "help" || options.command === "--help") {
    console.log(help());
    return 0;
  }
  if (options.command === "init") {
    const result = initializeProject(options.root, options.from);
    console.log(`✓ Initialized ${result.source}${result.importedFrom ? ` from ${result.importedFrom}` : ""}.`);
    console.log("Run `ruleferry diff` to preview generated files.");
    return 0;
  }
  if (options.command === "check") {
    const report = checkProject(options.root);
    if (options.format === "json") console.log(JSON.stringify(report, null, 2));
    else if (options.format === "github") console.log(formatGithub(report));
    else console.log(formatReport(report));
    const hasError = report.issues.some((issue) => issue.severity === "error");
    return hasError || (options.strict && report.issues.length > 0) ? 1 : 0;
  }
  if (options.command === "diff" || options.command === "sync") {
    const writes = planSync(options.root, options.targets);
    if (options.command === "diff") {
      console.log(formatDiff(writes));
      return 0;
    }
    const changed = applySync(options.root, writes);
    console.log(changed === 0 ? "✓ All target files are already in sync." : `✓ Synchronized ${changed} target file(s).`);
    return 0;
  }
  throw new Error(`Unknown command: ${options.command}.\n\n${help()}`);
}

try {
  process.exitCode = run();
} catch (error) {
  console.error(`RuleFerry error: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}

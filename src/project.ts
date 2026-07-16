import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { adapters, mergeManagedBlock, stripManagedBlock } from "./adapters.js";
import { auditDocuments } from "./audit.js";
import { adapterIds, type AdapterId, type RuleFerryConfig, type InstructionDocument, type PlannedWrite } from "./types.js";

export const CONFIG_FILE = ".ruleferry.json";
export const DEFAULT_SOURCE = ".ruleferry/rules.md";
export const LEGACY_CONFIG_FILE = ".agentrules.json";
export const LEGACY_DEFAULT_SOURCE = ".agentrules/rules.md";

export const defaultConfig: RuleFerryConfig = {
  version: 1,
  source: DEFAULT_SOURCE,
  targets: [...adapterIds],
};

function relative(root: string, absolute: string): string {
  return path.relative(root, absolute).split(path.sep).join("/");
}

export function loadConfig(root: string): RuleFerryConfig {
  const currentConfigPath = path.join(root, CONFIG_FILE);
  const legacyConfigPath = path.join(root, LEGACY_CONFIG_FILE);
  const configPath = existsSync(currentConfigPath) ? currentConfigPath : legacyConfigPath;
  if (!existsSync(configPath)) return defaultConfig;
  const parsed = JSON.parse(readFileSync(configPath, "utf8")) as Partial<RuleFerryConfig>;
  const targets = (parsed.targets ?? defaultConfig.targets).filter(
    (target): target is AdapterId => adapterIds.includes(target as AdapterId),
  );
  return {
    version: 1,
    source: parsed.source ?? DEFAULT_SOURCE,
    targets,
  };
}

export function discoverDocuments(root: string, includeCanonical = true): InstructionDocument[] {
  const documents: InstructionDocument[] = [];
  for (const id of adapterIds) {
    for (const absolute of adapters[id].discover(root)) {
      documents.push({
        adapter: id,
        path: relative(root, absolute),
        content: stripManagedBlock(readFileSync(absolute, "utf8")),
      });
    }
  }

  if (includeCanonical) {
    const config = loadConfig(root);
    const sourcePath = path.join(root, config.source);
    if (existsSync(sourcePath)) {
      documents.push({
        adapter: "agents",
        path: config.source,
        content: readFileSync(sourcePath, "utf8"),
      });
    }
  }
  return documents;
}

export function initializeProject(root: string, from?: AdapterId): { source: string; importedFrom?: string } {
  const configPath = path.join(root, CONFIG_FILE);
  const sourcePath = path.join(root, DEFAULT_SOURCE);
  const legacyConfigPath = path.join(root, LEGACY_CONFIG_FILE);
  const legacySourcePath = path.join(root, LEGACY_DEFAULT_SOURCE);
  if (existsSync(configPath) || existsSync(sourcePath) || existsSync(legacyConfigPath) || existsSync(legacySourcePath)) {
    throw new Error("RuleFerry is already initialized in this directory.");
  }

  const candidates = discoverDocuments(root, false)
    .filter((document) => !from || document.adapter === from)
    .sort((left, right) => right.content.length - left.content.length);
  const selected = candidates[0];
  const sourceContent = selected
    ? selected.content.trim()
    : "# Shared Agent Rules\n\n- Keep changes focused and verify the result before reporting completion.";

  mkdirSync(path.dirname(sourcePath), { recursive: true });
  writeFileSync(configPath, JSON.stringify(defaultConfig, null, 2) + "\n", "utf8");
  writeFileSync(sourcePath, sourceContent.trimEnd() + "\n", "utf8");
  return {
    source: DEFAULT_SOURCE,
    ...(selected ? { importedFrom: selected.path } : {}),
  };
}

export function planSync(root: string, onlyTargets?: AdapterId[]): PlannedWrite[] {
  const config = loadConfig(root);
  const sourcePath = path.join(root, config.source);
  if (!existsSync(sourcePath)) {
    throw new Error(`Canonical source not found: ${config.source}. Run \`ruleferry init\`.`);
  }
  const source = readFileSync(sourcePath, "utf8").trim();
  const targets = onlyTargets?.length ? onlyTargets : config.targets;

  return targets.map((id) => {
    const adapter = adapters[id];
    const legacyPath = adapter.legacyPrimaryPaths?.find((candidate) => existsSync(path.join(root, candidate)));
    const relativePath = existsSync(path.join(root, adapter.primaryPath)) || !legacyPath
      ? adapter.primaryPath
      : legacyPath;
    const absolutePath = path.join(root, relativePath);
    const before = existsSync(absolutePath) ? readFileSync(absolutePath, "utf8") : "";
    const rendered = adapter.render(source);
    const after = before.trim() === source
      ? rendered.trimEnd() + "\n"
      : mergeManagedBlock(before, rendered);
    return { adapter: id, path: relativePath, before, after, changed: before !== after };
  });
}

export function applySync(root: string, writes: PlannedWrite[]): number {
  let changed = 0;
  for (const write of writes) {
    if (!write.changed) continue;
    const absolute = path.join(root, write.path);
    mkdirSync(path.dirname(absolute), { recursive: true });
    writeFileSync(absolute, write.after, "utf8");
    changed += 1;
  }
  return changed;
}

export function checkProject(root: string) {
  const config = loadConfig(root);
  const sourceExists = existsSync(path.join(root, config.source));
  return auditDocuments(root, discoverDocuments(root), sourceExists);
}

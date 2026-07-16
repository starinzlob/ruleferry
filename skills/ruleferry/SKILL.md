---
name: ruleferry
description: Audit and synchronize coding-agent instruction files across AGENTS.md, CLAUDE.md, Cursor rules, GitHub Copilot instructions, GEMINI.md, and OpenCode. Use when a user wants to consolidate project rules, find conflicting or duplicate agent instructions, detect embedded secrets or non-portable paths, migrate rules between coding agents, or keep multiple agent configurations aligned without erasing platform-specific content.
---

# RuleFerry

Use the repository CLI to inspect existing instructions, establish one canonical rule source, and update managed blocks safely.

## Workflow

1. Run `npx --yes github:starinzlob/ruleferry check --root <project>` before changing files. Report errors and plausible conflicts with their locations.
2. If the project is not initialized, run `npx --yes github:starinzlob/ruleferry init --root <project>`. Use `--from <adapter>` only when the user identifies the authoritative existing file.
3. Review `.ruleferry/rules.md`. For a legacy AgentRules project, respect the source path declared in `.agentrules.json`. Keep only instructions that should apply across agents; leave platform-only instructions outside managed blocks.
4. Run `npx --yes github:starinzlob/ruleferry diff --root <project>` and inspect every target before writing.
5. Run `npx --yes github:starinzlob/ruleferry sync --root <project>` only when the preview preserves existing unmanaged content.
6. Run `npx --yes github:starinzlob/ruleferry check --root <project>` again. Use `--strict` for CI or when warnings must block completion.

## Commands

- `init`: Create `.ruleferry.json` and `.ruleferry/rules.md`; never overwrite an existing or legacy setup.
- `check`: Detect duplicates, likely conflicts, possible secrets, absolute user paths, and a missing source.
- `diff`: Preview which platform files would be created or updated.
- `sync`: Replace only content between `<!-- ruleferry:start -->` and `<!-- ruleferry:end -->`; upgrade legacy AgentRules markers safely when encountered.

Limit `diff` or `sync` with a repeatable `--target agents|claude|cursor|copilot|gemini|opencode` option.

## Guardrails

- Never copy secrets from one instruction file into the canonical source.
- Use the GitHub-qualified command above until an official registry package is published; do not substitute an unrelated package name.
- Treat conflict detection as a review signal; do not automatically rewrite semantics.
- Preserve text outside managed blocks.
- Show the diff before synchronizing a repository that already contains agent instructions.
- Do not initialize or synchronize outside the project requested by the user.

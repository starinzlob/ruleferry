# RuleFerry

One set of project rules, synchronized across Codex, Claude Code, Cursor, GitHub Copilot, Gemini CLI, and OpenCode.

RuleFerry keeps a canonical `.ruleferry/rules.md`, audits instruction files for conflicts and sensitive data, and ferries shared rules into clearly marked managed blocks. Existing hand-written platform-specific instructions stay intact.

## Quick start

```bash
npx --yes github:starinzlob/ruleferry init
npx --yes github:starinzlob/ruleferry check
npx --yes github:starinzlob/ruleferry diff
npx --yes github:starinzlob/ruleferry sync
```

`init` imports the largest existing instruction file, preferring the adapter selected with `--from`. It never overwrites an existing RuleFerry or legacy AgentRules setup.

```bash
npx --yes github:starinzlob/ruleferry init --from agents
```

Review `.ruleferry/rules.md`, preview the exact target files with `diff`, then run `sync`.

## Supported files

| Adapter | Managed target |
| --- | --- |
| Codex | `AGENTS.md` |
| Claude Code | `CLAUDE.md` |
| Cursor | `.cursor/rules/ruleferry.mdc` |
| GitHub Copilot | `.github/copilot-instructions.md` |
| Gemini CLI | `GEMINI.md` |
| OpenCode | `.opencode/rules.md` |

Configure enabled targets in `.ruleferry.json`:

```json
{
  "version": 1,
  "source": ".ruleferry/rules.md",
  "targets": ["agents", "claude", "cursor", "copilot", "gemini", "opencode"]
}
```

## Audit checks

```bash
npx --yes github:starinzlob/ruleferry check --strict
npx --yes github:starinzlob/ruleferry check --format json
npx --yes github:starinzlob/ruleferry check --format github
```

The MVP detects:

- exact rules duplicated across instruction files;
- likely positive/negative conflicts about the same subject;
- embedded API keys, tokens, and private keys;
- user-specific absolute paths that make rules non-portable;
- a missing canonical source.

Conflict detection is intentionally advisory. Review warnings instead of applying automatic semantic rewrites.

## Safe synchronization

Generated rules live between markers:

```md
<!-- ruleferry:start -->
Shared rules appear here.
<!-- ruleferry:end -->
```

RuleFerry replaces only this block on subsequent runs. Use `--target cursor` to preview or synchronize a single adapter. Projects created with AgentRules 0.1.0 remain readable; the next sync upgrades legacy markers while preserving unmanaged content.

## GitHub Actions

Copy [`examples/github-workflow.yml`](examples/github-workflow.yml) into your repository. The workflow installs RuleFerry directly from this GitHub repository and `--format github` emits native annotations.

## Agent Skill

The repository includes an installable Skill at [`skills/ruleferry`](skills/ruleferry). It teaches an agent to audit first, review the diff, and synchronize without erasing platform-specific instructions.

## Development

```bash
npm install
npm test
```

Requires Node.js 20 or newer.

## License

MIT

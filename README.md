# AgentRules Bridge

One set of project rules, synchronized across Codex, Claude Code, Cursor, GitHub Copilot, Gemini CLI, and OpenCode.

AgentRules keeps a canonical `.agentrules/rules.md`, audits instruction files for conflicts and sensitive data, and updates only clearly marked managed blocks. Existing hand-written platform-specific instructions stay intact.

## Quick start

```bash
npx --yes github:starinzlob/agentrules init
npx --yes github:starinzlob/agentrules check
npx --yes github:starinzlob/agentrules diff
npx --yes github:starinzlob/agentrules sync
```

`init` imports the largest existing instruction file, preferring the adapter selected with `--from`. It never overwrites an existing AgentRules setup.

```bash
npx --yes github:starinzlob/agentrules init --from agents
```

Review `.agentrules/rules.md`, preview the exact target files with `diff`, then run `sync`.

## Supported files

| Adapter | Managed target |
| --- | --- |
| Codex | `AGENTS.md` |
| Claude Code | `CLAUDE.md` |
| Cursor | `.cursor/rules/agentrules.mdc` |
| GitHub Copilot | `.github/copilot-instructions.md` |
| Gemini CLI | `GEMINI.md` |
| OpenCode | `.opencode/rules.md` |

Configure enabled targets in `.agentrules.json`:

```json
{
  "version": 1,
  "source": ".agentrules/rules.md",
  "targets": ["agents", "claude", "cursor", "copilot", "gemini", "opencode"]
}
```

## Audit checks

```bash
npx --yes github:starinzlob/agentrules check --strict
npx --yes github:starinzlob/agentrules check --format json
npx --yes github:starinzlob/agentrules check --format github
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
<!-- agentrules:start -->
Shared rules appear here.
<!-- agentrules:end -->
```

AgentRules replaces only this block on subsequent runs. Use `--target cursor` to preview or synchronize a single adapter.

## GitHub Actions

Copy [`examples/github-workflow.yml`](examples/github-workflow.yml) into your repository. The workflow installs AgentRules directly from this GitHub repository and `--format github` emits native annotations.

## Agent Skill

The repository includes an installable Skill at [`skills/agentrules`](skills/agentrules). It teaches an agent to audit first, review the diff, and synchronize without erasing platform-specific instructions.

## Development

```bash
npm install
npm test
```

Requires Node.js 20 or newer.

## License

MIT

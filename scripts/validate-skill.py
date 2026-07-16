#!/usr/bin/env python3
"""Minimal CI validation for the bundled RuleFerry skill."""

from pathlib import Path


skill = Path(__file__).parent.parent / "skills" / "ruleferry" / "SKILL.md"
text = skill.read_text(encoding="utf-8")

assert text.startswith("---\n"), "SKILL.md must start with YAML frontmatter"
assert "name: ruleferry" in text, "SKILL.md must declare the ruleferry name"
assert "description:" in text, "SKILL.md must declare a description"
assert "TODO" not in text, "SKILL.md still contains TODO placeholders"
print(f"Validated {skill}")

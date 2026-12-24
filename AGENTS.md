# Shared working agreement

Read [current status](docs/STATUS.md) first. Use the [scope](README.md) and [roadmap](docs/ROADMAP.md) only as needed. Communicate in Korean. Claude Code normally implements and tests. Codex plans, reviews and verifies, or takes over when needed. One writer per checkout. No additional paid usage.

## Start and handoff

- Inspect branch, upstream, working tree, index and pending commits. Verify owner, authentication and author are hwtheowl with a GitHub noreply address. Never rely on the default account or change global settings. On a new machine set the repository identity locally. If personal access is unavailable, skip network writes and report it.
- With verified personal credentials fetch origin and fast-forward a clean, behind branch only. Preserve existing work, including untracked files. Stop conflicting work on divergence. No stash, reset, force push or automatic conflict resolution.
- Reuse valid checks. Verify affected behavior and review the final diff. Replace stale status with changes, evidence, gaps, decisions and next action. Record important rationale where the decision lives. Hand off only after the other writer stops.

## Public history

- Keep private drafts outside the repository. Build exclusions and draft flags do not protect Git history. Never include secrets, personal details, internal material, local paths, reference designs or private originals.
- Obtain explicit approval for first publication of content, biography, assets and deployment. Design approval alone is insufficient. Keep unapproved material out of commits, previews shared externally and deployment artifacts.
- Only commit and push within explicit authorization. Stage individual paths you created or changed for this task. Never include pre-existing work without permission. Check the entire index, binary files, metadata and every outgoing commit before pushing. No bulk staging. Recheck remote HEAD afterward.

# How it works

## Two ways to search

The picker opens in **metadata mode**: typing fuzzy-matches each conversation's
title, directory, tool, date, *and* its first prompt (so a phrase you remember
typing finds the session). When you type, results are ranked by match quality;
an empty query keeps recent-first order.

Press `ctrl-f` for **content mode**: every keystroke runs a full-text search
*inside* the transcripts (messages **and** tool calls), ranked by relevance,
with a matching snippet shown on each row. It's backed by a SQLite FTS5 index so
it stays sub-second even over hundreds of conversations. Press `ctrl-g` to go
back. Any active filter (`--tool`, `--dir`, `--since`, …) narrows both modes.

## Codex sessions

Codex CLI and Desktop share the same `~/.codex` rollout store. `convos` indexes
their interactive sessions, including archived transcripts, while omitting
non-interactive exec runs and subagent rollouts.

## Internals

- **Sources** (`sources/`) each implement a small interface (`available` /
  `files` / `parse` / `resume` / optional `transcript`). Each tool's storage
  format is read by its own source file.
- **Index cache** (`~/.cache/convos/index.json`) is keyed on each session's
  mtime + size, so only changed sessions are re-parsed — the picker stays fast
  even with hundreds of conversations.
- **Content index** (`~/.cache/convos/search.db`) is a SQLite FTS5 full-text
  index over conversation turns, built lazily the first time you press `ctrl-f`
  and refreshed incrementally (same mtime/size check) — so searching *inside*
  conversations stays sub-second.
- **Resume** runs the tool's own resume command in the session's original
  working directory.

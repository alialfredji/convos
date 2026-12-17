# convos

Search and resume your AI coding conversations across every tool, from one place.

- For people who use several AI coding tools (Claude Code, Codex, Cursor, Copilot and more).
- Your sessions are spread across folders and tools. convos puts them in one searchable list.
- Pick one and you are back in it, in the right folder, with one keystroke.

```
$ convos

  convos ▸ databricks
 ┌─────────────────────────────────────────────────────────────────────┐
 │ today 14:32  claude   ~/dev/my-app        Query databricks using CLI│
 │ Mon   18:40  claude   ~/dev          Agent skill to query databricks│
 └─────────────────────────────────────────────────────────────────────┘
  enter: resume, ctrl-y: copy, ctrl-f: search inside, ctrl-/: preview
```

## Quick start

```sh
brew install alialfredji/tap/convos
convos
```

Homebrew pulls in `fzf` and builds convos into a single binary.
Resuming a session uses that tool's own CLI, for example your existing `claude` command.

To install from source instead, see [docs/development.md](docs/development.md).

## Usage

```
convos                 open the interactive picker (default)
convos list            print a plain table (scriptable)
convos show <id>       print one session (metadata + optional transcript)
convos export          dump many sessions as JSON (for agent review)
convos search <text>   full-text search inside conversations (JSON, for launchers)
convos resume <id>     resume one session by id (useful for testing)
convos --all           include headless runs (claude -p, SDK, evals); hidden by default
convos --origin desktop  only sessions started in: terminal, orca, desktop, vscode, automation
convos --today         only today's conversations
convos --week          conversations from the last 7 days
convos --since <time>  e.g. 7d, 24h, or 2026-06-21
convos --dir <substr>  only conversations from matching directories
convos --tool <name>   only one tool (e.g. claude)
convos --help          full help
```

### Picker keys

| key      | action                                                            |
|----------|-------------------------------------------------------------------|
| *type*   | fuzzy-search title, directory, tool, date, first prompt, month    |
| `ctrl-f` | search inside conversations (full text over every transcript)     |
| `ctrl-g` | return to metadata search                                         |
| `enter`  | `cd` into the directory and resume the conversation               |
| `ctrl-y` | copy the resume command to the clipboard (don't launch)           |
| `ctrl-/` | toggle the transcript preview                                     |

### Review your week with an AI agent

convos can export sessions in small formats an agent can read:

```sh
convos export --week --format digest --transcript
```

Install the agent skill that teaches any coding agent this workflow:

```sh
npx skills add alialfredji/convos@convos -g -y
```

More in [docs/agent-review.md](docs/agent-review.md).

## Supported tools

| tool                         | resumes with                     |
|------------------------------|----------------------------------|
| **Claude Code**              | `claude --resume <id>`           |
| **OpenCode**                 | `opencode --session <id>`        |
| **oh-my-pi** (`omp`)         | `omp --resume <id>`              |
| **GitHub Copilot CLI**       | `copilot --resume=<id>`          |
| **GitHub Copilot** (VS Code) | opens the workspace in VS Code   |
| **Cursor**                   | `cursor agent --resume <id>`     |
| **Codex** (CLI + Desktop)    | `codex resume <id>`              |

VS Code chats have no per-session resume command.
convos opens the workspace folder, and the chat is in the tool's history.

## How it works

- Each tool has its own reader in `sources/`.
- An index in `~/.cache/convos/` is rebuilt only for sessions that changed, so the picker stays fast.
- Search inside conversations uses a local SQLite full-text index.
- Resume runs the tool's own resume command in the session's original folder.

Details in [docs/how-it-works.md](docs/how-it-works.md).

## Docs

- [Review sessions with an AI agent](docs/agent-review.md)
- [How it works](docs/how-it-works.md)
- [Development and adding a tool](docs/development.md)
- [Releasing and Homebrew](RELEASING.md)

## License

MIT, see [LICENSE](LICENSE).

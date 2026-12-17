# Working on convos

## From source

You need [Bun](https://bun.sh) and [fzf](https://github.com/junegunn/fzf):

```sh
brew install oven-sh/bun/bun fzf
```

Then clone and link it into your PATH:

```sh
git clone https://github.com/alialfredji/convos.git
cd convos
./install.sh
```

> If it says `command not found`, add `~/.local/bin` to your PATH (the installer
> prints the exact line to copy), then restart your terminal.

## Running and testing

Install dependencies:

```sh
npm install
```

Run from source without reinstalling the Homebrew tool:

```sh
npm run dev
```

List sessions for one provider:

```sh
npm run dev -- list --tool cursor
```

Print the exact resume command without launching it:

```sh
npm run dev -- resume <session-id> --print-cmd
```

Actually test that a session resumes:

```sh
npm run dev -- resume <session-id>
```

Run the test suite:

```sh
npm test
```

## Adding a tool

Create `sources/<tool>.ts` implementing `Source`, then register it in
`sources/index.ts`.

Each source should:

- Implement `available()` so missing tools/data do not break indexing.
- Use `files()` + `parse()` for file-backed transcripts, or `scan()` for
  database/bulk sources.
- Return normalized `Session` objects with the provider `tool`, resumable `id`,
  original `dir`, title, timestamps, message count, and backing `file`.
- Implement `resume()` with the exact CLI command needed to reopen the session.
- Add `transcript()` when the picker preview can show useful conversation turns.
- Add or update tests for parsing, transcript preview, and resume command shape.

Validation before pushing:

```sh
npm test
npm run dev -- list --tool <tool>
npm run dev -- resume <session-id> --print-cmd
npm run dev -- resume <session-id>
```

For Cursor specifically, `--print-cmd` should show a command shaped like:

```sh
cursor agent --resume <session-id> --workspace <project-dir>
```

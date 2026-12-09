import { describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { assignOrigins, loadDesktopSessions, originOf } from "./origin.ts";
import type { Session } from "./sources/types.ts";

function session(over: Partial<Session>): Session {
  return {
    tool: "claude",
    id: "11111111-1111-1111-1111-111111111111",
    dir: "/tmp/x",
    title: "t",
    firstPrompt: "p",
    start: 0,
    end: 0,
    msgCount: 2,
    file: "/tmp/x.jsonl",
    ...over,
  };
}

function desktopFixture(): string {
  const root = mkdtempSync(join(tmpdir(), "convos-desk-"));
  const org = join(root, "acct", "org");
  mkdirSync(org, { recursive: true });
  writeFileSync(
    join(org, "local_aaaa.json"),
    JSON.stringify({
      sessionId: "local_aaaa",
      cliSessionId: "cli-first",
      lastAssistantCliSessionId: "cli-latest",
      title: "Desktop title",
      bridgeSessionIds: ["session_01AbC"],
      isArchived: true,
    })
  );
  writeFileSync(join(org, "local_broken.json"), "{not json");
  writeFileSync(join(org, "scheduled-tasks.json"), "{}");
  return root;
}

describe("origin", () => {
  test("maps claude entrypoints", () => {
    const none = new Map();
    expect(originOf(session({ entrypoint: "cli" }), none)).toBe("terminal");
    expect(originOf(session({}), none)).toBe("terminal");
    expect(originOf(session({ entrypoint: "orca" }), none)).toBe("orca");
    expect(originOf(session({ entrypoint: "claude-vscode" }), none)).toBe("vscode");
    expect(originOf(session({ entrypoint: "claude-desktop" }), none)).toBe("desktop");
    expect(originOf(session({ entrypoint: "sdk-cli" }), none)).toBe("automation");
  });

  test("other tools", () => {
    const none = new Map();
    expect(originOf(session({ tool: "copilot-vscode" }), none)).toBe("vscode");
    expect(originOf(session({ tool: "omp" }), none)).toBe("terminal");
    expect(originOf(session({ tool: "cursor" }), none)).toBe("terminal");
  });

  test("desktop app sessions win over sdk-cli and get the app id", () => {
    const desk = loadDesktopSessions(desktopFixture());
    expect(desk.size).toBe(2); // first + latest cli ids, broken file skipped
    const [a, b] = assignOrigins(
      [
        session({ id: "cli-latest", entrypoint: "sdk-cli", title: "(untitled session)" }),
        session({ id: "cli-other", entrypoint: "sdk-cli" }),
      ],
      desk
    );
    expect(a.origin).toBe("desktop");
    expect(a.appSessionId).toBe("local_aaaa");
    expect(a.title).toBe("Desktop title");
    expect(a.appLink).toBe("claude://code/session_01AbC");
    expect(b.origin).toBe("automation");
    expect(b.appLink).toBe("claude://resume?session=cli-other");
  });

  test("missing desktop folder is fine", () => {
    expect(loadDesktopSessions("/nonexistent/convos").size).toBe(0);
  });
});

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { Origin, Session } from "./sources/types.ts";

// Where the Claude desktop app keeps its Code-tab sessions:
// <root>/<account>/<org>/local_<id>.json, each naming the Claude Code session
// (cliSessionId) whose transcript lives in ~/.claude/projects.
export function desktopRoot(): string {
  return (
    process.env.CONVOS_DESKTOP_SESSIONS ||
    join(homedir(), "Library", "Application Support", "Claude", "claude-code-sessions")
  );
}

export interface DesktopSession {
  localId: string; // "local_<uuid>", the desktop app's own id
  bridgeId?: string; // "session_…", the id claude://code/<id> links resolve
  title?: string;
  archived?: boolean;
}

// Map Claude Code session id → desktop app session. Both the first and the
// latest CLI session id point at the same desktop session.
export function loadDesktopSessions(root = desktopRoot()): Map<string, DesktopSession> {
  const map = new Map<string, DesktopSession>();
  if (!existsSync(root)) return map;
  const dirsIn = (p: string): string[] => {
    try {
      return readdirSync(p, { withFileTypes: true })
        .filter((e) => e.isDirectory())
        .map((e) => join(p, e.name));
    } catch {
      return [];
    }
  };
  for (const account of dirsIn(root)) {
    for (const org of dirsIn(account)) {
      let files: string[];
      try {
        files = readdirSync(org).filter((f) => f.startsWith("local_") && f.endsWith(".json"));
      } catch {
        continue;
      }
      for (const f of files) {
        try {
          const d = JSON.parse(readFileSync(join(org, f), "utf8"));
          const info: DesktopSession = {
            localId: typeof d.sessionId === "string" ? d.sessionId : f.replace(/\.json$/, ""),
            bridgeId: Array.isArray(d.bridgeSessionIds)
              ? d.bridgeSessionIds.find((x: unknown) => typeof x === "string" && /^(session|cse)_[A-Za-z0-9_-]+$/.test(x))
              : undefined,
            title: typeof d.title === "string" ? d.title : undefined,
            archived: d.isArchived === true,
          };
          for (const id of [d.cliSessionId, d.lastAssistantCliSessionId]) {
            if (typeof id === "string" && id) map.set(id, info);
          }
        } catch {
          // unreadable or half-written file: skip
        }
      }
    }
  }
  return map;
}

// Decide where a session was started, so a launcher can reopen it there.
export function originOf(s: Session, desktop: Map<string, DesktopSession>): Origin {
  if (s.tool === "copilot-vscode") return "vscode";
  if (s.tool !== "claude") return "terminal";
  if (desktop.has(s.id)) return "desktop";
  switch (s.entrypoint) {
    case "orca":
      return "orca";
    case "claude-vscode":
      return "vscode";
    case "claude-desktop":
    case "claude-desktop-3p":
      return "desktop";
    // `claude -p` and SDK runs: evals, scripts, other tools calling Claude.
    case "sdk-cli":
    case "sdk-ts":
    case "sdk-py":
      return "automation";
    default:
      return "terminal";
  }
}

// Link that opens a Claude Code session in the Claude desktop app.
// claude://code/<session_…> opens the app's own copy; claude://resume imports a
// terminal session into the app's Code tab. Both are what the app itself uses
// (checked in app 18.57950), not a documented API.
export function desktopLink(s: Session, d?: DesktopSession): string | undefined {
  if (s.tool !== "claude") return undefined;
  if (d?.bridgeId) return `claude://code/${d.bridgeId}`;
  return `claude://resume?session=${encodeURIComponent(s.id)}`;
}

// Fill in origin (and the desktop app id) for every session, in place.
export function assignOrigins(sessions: Session[], desktop = loadDesktopSessions()): Session[] {
  for (const s of sessions) {
    s.origin = originOf(s, desktop);
    const d = desktop.get(s.id);
    const link = desktopLink(s, d);
    if (link) s.appLink = link;
    if (d) {
      s.appSessionId = d.localId;
      if (d.title && (s.title === "(untitled session)" || s.title === s.firstPrompt.slice(0, 70))) {
        s.title = d.title;
      }
    }
  }
  return sessions;
}

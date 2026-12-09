import { CornerDownLeft, TerminalSquare } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { profile } from "../../content/profile";
import { runnableApps } from "../../registry/apps";
import { launchFrom } from "../../windows/WorkspaceWindows";
import { completeCommand, runCommand, type Reply } from "./commands";
import "./terminal.css";

interface Entry {
  line: string;
  reply: Reply;
}

export default function TerminalApp() {
  const [draft, setDraft] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [cursor, setCursor] = useState<number | null>(null);
  const savedDraft = useRef("");
  const input = useRef<HTMLInputElement>(null);
  const output = useRef<HTMLDivElement>(null);
  const suggestion = completeCommand(draft, runnableApps);

  useEffect(() => {
    if (output.current) output.current.scrollTop = output.current.scrollHeight;
  }, [entries]);

  function edit(value: string) {
    setCursor(null);
    setDraft(value);
  }
  function submit() {
    const line = draft.trim();
    if (!line) return;
    const reply = runCommand(line, { apps: runnableApps, history });
    setHistory((previous) => [...previous, line]);
    setEntries((previous) =>
      reply.clear ? [] : [...previous, { line, reply }],
    );
    edit("");
    if (reply.launch) launchFrom(reply.launch);
    else input.current?.focus();
  }
  function navigate(event: KeyboardEvent<HTMLInputElement>) {
    if (
      event.nativeEvent.isComposing ||
      event.altKey ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey
    )
      return;
    if (
      event.key === "ArrowRight" &&
      suggestion &&
      input.current?.selectionStart === draft.length
    ) {
      event.preventDefault();
      edit(suggestion);
      return;
    }
    if (!history.length || !["ArrowUp", "ArrowDown"].includes(event.key))
      return;
    if (cursor === null && event.key === "ArrowDown") return;
    event.preventDefault();
    if (cursor === null) savedDraft.current = draft;
    const index =
      event.key === "ArrowUp"
        ? Math.max(0, (cursor ?? history.length) - 1)
        : Math.min(history.length, (cursor ?? history.length) + 1);
    setCursor(index === history.length ? null : index);
    setDraft(index === history.length ? savedDraft.current : history[index]);
  }
  return (
    <div className="terminal-app">
      <div className="terminal-session">
        <TerminalSquare size={15} aria-hidden="true" />
        portfolio / local session
      </div>
      <div
        className="terminal-output"
        role="log"
        aria-label="Terminal output"
        aria-live="polite"
        aria-relevant="additions"
        tabIndex={0}
        ref={output}
      >
        {!history.length && (
          <p className="terminal-hint">
            Type <strong>help</strong> for commands or <strong>ls</strong> for
            available apps.
          </p>
        )}
        {entries.map(({ line, reply }, index) => (
          <div className="terminal-entry" key={index}>
            <p>
              <span className="terminal-prompt" aria-hidden="true">
                ›{" "}
              </span>
              {line}
            </p>
            <div className="terminal-reply">
              {reply.text}
              {reply.profileLink && (
                <>
                  <br />
                  <a href={profile.github} target="_blank" rel="noreferrer">
                    {profile.github}
                  </a>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
      {suggestion && (
        <button
          className="terminal-suggestion"
          type="button"
          onClick={() => {
            edit(suggestion);
            input.current?.focus();
          }}
        >
          Complete <strong>{suggestion}</strong> →
        </button>
      )}
      <form
        className="terminal-input"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <span className="terminal-prompt" aria-hidden="true">
          ~/ ›
        </span>
        <input
          ref={input}
          aria-label="Command"
          value={draft}
          placeholder="Enter command"
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          onChange={(event) => edit(event.currentTarget.value)}
          onKeyDown={navigate}
        />
        <button type="submit" aria-label="Run command" title="Run command">
          <CornerDownLeft size={18} aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}

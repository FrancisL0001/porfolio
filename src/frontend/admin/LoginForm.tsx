import { useId, useRef, useState, type FormEvent } from "react";
import { ApiError } from "../data/client";
import { signIn } from "./session";

function loginError(error: unknown): string {
  const status = error instanceof ApiError ? error.status : undefined;
  switch (status) {
    case 401:
      return "Wrong password.";
    case 429:
      return "Too many attempts. Try again in a few minutes.";
    case 503:
      return "Admin login isn't set up on the server.";
    case null:
      return "Couldn't reach the server.";
    default:
      return "Something went wrong. Try again.";
  }
}

export function LoginForm({ onSignedIn, notice = null }: { onSignedIn: () => void; notice?: string | null }) {
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const errorId = useId();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await signIn(password);
      onSignedIn();
    } catch (err) {
      setError(loginError(err));
      setPassword("");
      setPending(false);
      inputRef.current?.focus();
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center px-6">
      <form
        aria-label="Sign in"
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl border border-line bg-surface p-8"
      >
        <h1 className="font-display text-2xl font-semibold">Admin</h1>
        {notice && !error && (
          <p role="status" className="mt-3 text-sm text-muted">
            {notice}
          </p>
        )}
        <label htmlFor="lfs-password" className="mt-6 block font-mono text-xs text-muted">
          Password
        </label>
        <input
          ref={inputRef}
          id="lfs-password"
          type="password"
          autoComplete="current-password"
          required
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="mt-2 w-full rounded-lg border border-line bg-bg px-3 py-2.5 outline-none aria-[invalid=true]:border-agent-coral focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/40"
        />
        {error && (
          <p id={errorId} role="alert" className="mt-3 text-sm text-agent-coral">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="mt-6 w-full cursor-pointer rounded-lg bg-primary shadow-glow px-4 py-2.5 font-medium text-primary-fg transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-wait disabled:opacity-60"
        >
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}

import { useEffect, useState } from "react";
import { ApiError } from "../data/client";
import { Dashboard } from "./Dashboard";
import { LoginForm } from "./LoginForm";
import { checkSession, signOut } from "./session";

type Status = "checking" | "signed-out" | "signed-in" | "unreachable";

/** Entry point of the lazily loaded /lfs chunk: resolves the session, then shows login or dashboard. */
export function AdminApp() {
  const [status, setStatus] = useState<Status>("checking");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    checkSession(controller.signal).then(
      () => setStatus("signed-in"),
      (err: unknown) => {
        if (controller.signal.aborted) return;
        setStatus(err instanceof ApiError && err.status === 401 ? "signed-out" : "unreachable");
      },
    );
    return () => controller.abort();
  }, [attempt]);

  async function handleSignOut() {
    // The UI never stays "signed in" on a failed request; the cookie expires on its own regardless.
    await signOut().catch(() => undefined);
    setStatus("signed-out");
  }

  return (
    <>
      <title>Admin</title>
      <meta name="robots" content="noindex, nofollow" />
      {status === "checking" && (
        <p role="status" className="grid min-h-dvh place-items-center font-mono text-sm text-muted">
          Checking session…
        </p>
      )}
      {status === "unreachable" && (
        <main className="grid min-h-dvh place-items-center px-6 text-center">
          <div>
            <p role="alert">Couldn't reach the server.</p>
            <button
              type="button"
              onClick={() => {
                setStatus("checking");
                setAttempt((n) => n + 1);
              }}
              className="mt-4 cursor-pointer rounded-lg border border-line px-3 py-2 text-sm hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Retry
            </button>
          </div>
        </main>
      )}
      {status === "signed-out" && <LoginForm onSignedIn={() => setStatus("signed-in")} />}
      {status === "signed-in" && <Dashboard onSignOut={handleSignOut} />}
    </>
  );
}

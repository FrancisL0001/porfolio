import { useCallback, useEffect, useState } from "react";
import { useFailure } from "./failure";

/**
 * A server list the admin edits in place. `load` must be stable. Items stay on screen
 * while reloading, so saves refresh the list without flashing a loading state.
 */
export function useAdminList<T>(load: (signal: AbortSignal) => Promise<T[]>) {
  const fail = useFailure();
  const [items, setItems] = useState<T[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setError(null);
    load(controller.signal).then(setItems, (err: unknown) => {
      if (!controller.signal.aborted) setError(fail(err, "Couldn't load this list."));
    });
    return () => controller.abort();
  }, [load, attempt, fail]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { items, setItems, error, reload };
}

export type AdminList<T> = ReturnType<typeof useAdminList<T>>;

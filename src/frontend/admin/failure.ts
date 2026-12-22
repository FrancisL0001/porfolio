import { createContext, useCallback, useContext } from "react";
import { ApiError } from "../data/client";

/** Provided by AdminApp: ends the session in the UI (back to login with a notice). */
export const ExpireContext = createContext<() => void>(() => undefined);

/**
 * Turn a failed admin request into a message for the user. A 401 means the session
 * ended (idle or absolute timeout): that signs out instead, and returns null.
 */
export function useFailure() {
  const expire = useContext(ExpireContext);
  return useCallback(
    (error: unknown, fallback: string): string | null => {
      if (!(error instanceof ApiError)) return fallback;
      if (error.status === 401) {
        expire();
        return null;
      }
      return error.status === null ? "Couldn't reach the server." : fallback;
    },
    [expire],
  );
}

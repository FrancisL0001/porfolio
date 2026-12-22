import { apiRequest } from "../data/client";

/** The session endpoints answer 204 with no body; anything else arrives as an ApiError. */
const noContent = (): void => undefined;

/** Resolves while signed in; rejects with ApiError 401 otherwise. */
export function checkSession(signal?: AbortSignal): Promise<void> {
  return apiRequest("/lfs/session", noContent, { signal });
}

export function signIn(password: string): Promise<void> {
  return apiRequest("/lfs/session", noContent, { method: "POST", body: { password } });
}

export function signOut(): Promise<void> {
  return apiRequest("/lfs/session", noContent, { method: "DELETE" });
}

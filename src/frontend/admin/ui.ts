/** Class strings shared by the admin screens: plain and functional, on the site's tokens. */
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export const buttonClass = `cursor-pointer rounded-lg border border-line px-3 py-2 text-sm transition-colors hover:border-accent disabled:cursor-wait disabled:opacity-60 ${focus}`;
export const primaryButtonClass = `cursor-pointer rounded-lg bg-primary shadow-glow px-4 py-2 text-sm font-medium text-primary-fg transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-60 ${focus}`;
export const inputClass =
  "mt-1.5 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm outline-none aria-[invalid=true]:border-agent-coral focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/40";
export const badgeClass = "shrink-0 rounded-full border px-2 py-0.5 font-mono text-[11px]";

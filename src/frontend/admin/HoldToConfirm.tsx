import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";

export const HOLD_MS = 1000;

const isActivationKey = (event: KeyboardEvent) => event.key === "Enter" || event.key === " ";

/**
 * A destructive button that only fires after being held for HOLD_MS (pointer, Enter or
 * Space). A click, a short press or releasing early does nothing, so a slip can't delete.
 */
export function HoldToConfirm({ target, onConfirm }: { target: string; onConfirm: () => void }) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancel = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  }, []);
  useEffect(() => cancel, [cancel]);

  const start = () => {
    if (timer.current) return;
    setHolding(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setHolding(false);
      onConfirm();
    }, HOLD_MS);
  };

  return (
    <button
      type="button"
      aria-label={`Hold to delete ${target}`}
      onPointerDown={(e) => e.button === 0 && start()}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onKeyDown={(e) => {
        if (!isActivationKey(e)) return;
        e.preventDefault(); // no synthetic click
        if (!e.repeat) start();
      }}
      onKeyUp={(e) => isActivationKey(e) && cancel()}
      onBlur={cancel}
      onContextMenu={(e) => e.preventDefault()} // long-press menu on touch devices
      className="relative cursor-pointer touch-none select-none overflow-hidden rounded-lg border border-line px-3 py-2 text-sm transition-colors hover:border-agent-coral focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-agent-coral"
    >
      <span
        aria-hidden
        data-testid="hold-fill"
        className="absolute inset-0 origin-left bg-agent-coral/30"
        style={{
          transform: `scaleX(${holding ? 1 : 0})`,
          transition: `transform ${holding ? HOLD_MS : 150}ms linear`,
        }}
      />
      <span className="relative">{holding ? "Keep holding…" : "Hold to delete"}</span>
    </button>
  );
}

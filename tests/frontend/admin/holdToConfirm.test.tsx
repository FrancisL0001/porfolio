import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { HOLD_MS, HoldToConfirm } from "../../../src/frontend/admin/HoldToConfirm";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function setup() {
  const onConfirm = vi.fn();
  render(<HoldToConfirm target="Widget" onConfirm={onConfirm} />);
  return { onConfirm, button: screen.getByRole("button", { name: "Hold to delete Widget" }) };
}

const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

describe("hold to confirm", () => {
  it("ignores a plain click", () => {
    const { onConfirm, button } = setup();
    fireEvent.click(button);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("confirms once after a full pointer hold", async () => {
    const { onConfirm, button } = setup();
    fireEvent.pointerDown(button, { button: 0 });
    expect(button.textContent).toBe("Keep holding…");
    await wait(HOLD_MS - 1);
    expect(onConfirm).not.toHaveBeenCalled();
    await wait(1);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    fireEvent.pointerUp(button);
    await wait(HOLD_MS);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it.each(["pointerUp", "pointerLeave", "blur"] as const)("cancels when released early (%s)", async (event) => {
    const { onConfirm, button } = setup();
    fireEvent.pointerDown(button, { button: 0 });
    await wait(HOLD_MS / 2);
    fireEvent[event](button);
    await wait(HOLD_MS);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(button.textContent).toBe("Hold to delete");
  });

  it("ignores right-clicks", async () => {
    const { onConfirm, button } = setup();
    fireEvent.pointerDown(button, { button: 2 });
    await wait(HOLD_MS);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it.each(["Enter", " "])("works by holding %j, ignoring key auto-repeat", async (key) => {
    const { onConfirm, button } = setup();
    fireEvent.keyDown(button, { key });
    await wait(HOLD_MS / 2);
    fireEvent.keyDown(button, { key, repeat: true }); // must not restart the timer
    await wait(HOLD_MS / 2);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("cancels when the key is released early", async () => {
    const { onConfirm, button } = setup();
    fireEvent.keyDown(button, { key: "Enter" });
    await wait(HOLD_MS / 2);
    fireEvent.keyUp(button, { key: "Enter" });
    await wait(HOLD_MS);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});

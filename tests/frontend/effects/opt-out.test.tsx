import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Magnetic } from "../../../src/frontend/effects/Magnetic";
import { VelocityTilt } from "../../../src/frontend/effects/VelocityTilt";
import { FINE_POINTER, REDUCED_MOTION } from "../../../src/frontend/effects/useMediaQuery";
import { setMediaQueries } from "../media";

function renderEffects() {
  render(
    <>
      <Magnetic>
        <a href="#x">magnet</a>
      </Magnetic>
      <VelocityTilt>
        <span>tilt</span>
      </VelocityTilt>
    </>,
  );
  const magnet = screen.getByText("magnet").parentElement!;
  const tilt = screen.getByText("tilt").parentElement!;
  fireEvent.pointerMove(magnet, { clientX: 500, clientY: 500 });
  fireEvent.pointerMove(tilt, { clientX: 0, clientY: 0 });
  fireEvent.pointerMove(tilt, { clientX: 400, clientY: 400 });
  return { magnet, tilt };
}

describe("pointer effects opt-out", () => {
  it.each([
    ["reduced motion", [FINE_POINTER, REDUCED_MOTION]],
    ["touch (coarse pointer)", []],
  ])("apply no transform with %s", (_label, queries) => {
    setMediaQueries(queries);
    const { magnet, tilt } = renderEffects();
    expect(magnet.style.transform).toBe("");
    expect(tilt.style.transform).toBe("");
  });

  it("magnetic pulls toward the pointer when enabled", async () => {
    setMediaQueries([FINE_POINTER]);
    render(
      <Magnetic>
        <a href="#x">magnet</a>
      </Magnetic>,
    );
    const magnet = screen.getByText("magnet").parentElement!;
    magnet.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 40 }) as DOMRect;
    fireEvent.pointerMove(magnet, { clientX: 100, clientY: 40 }); // bottom-right corner
    await waitFor(() => expect(magnet.style.transform).toMatch(/translateX\([1-9]/));
  });

  it("a disabled magnet ignores the pointer", async () => {
    setMediaQueries([FINE_POINTER]);
    render(
      <Magnetic disabled>
        <a href="#x">magnet</a>
      </Magnetic>,
    );
    const magnet = screen.getByText("magnet").parentElement!;
    magnet.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 40 }) as DOMRect;
    fireEvent.pointerMove(magnet, { clientX: 100, clientY: 40 });
    await new Promise((r) => setTimeout(r, 100));
    expect(magnet.style.transform).not.toMatch(/translateX\([1-9]/);
  });

  it("still render their children when enabled", () => {
    setMediaQueries([FINE_POINTER]);
    renderEffects();
    expect(screen.getByRole("link", { name: "magnet" })).toBeTruthy();
    expect(screen.getByText("tilt")).toBeTruthy();
  });
});

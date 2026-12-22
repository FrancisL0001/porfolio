import { useEffect, useState } from "react";
import { activeSectionId, nextNavVisibility, type NavVisibility } from "./navScroll";

const READING_LINE = 0.4; // fraction of the viewport height

/** Active section id and navbar visibility, updated at most once per frame while scrolling. */
export function useNavScroll(sectionIds: readonly string[]) {
  const [active, setActive] = useState<string | null>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let state: NavVisibility = { visible: true, anchor: window.scrollY };
    let frame = 0;

    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const sections = sectionIds.flatMap((id) => {
        const el = document.getElementById(id);
        return el ? [{ id, top: el.getBoundingClientRect().top }] : [];
      });
      const root = document.documentElement;
      const atBottom = y > 0 && y + window.innerHeight >= root.scrollHeight - 2;
      setActive(activeSectionId(sections, window.innerHeight * READING_LINE, atBottom));
      state = nextNavVisibility(state, y);
      setVisible(state.visible);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [sectionIds]);

  return { active, visible };
}

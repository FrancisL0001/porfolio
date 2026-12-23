import { useRef, useState } from "react";
import { nextTabIndex } from "../sections/skills/tabs";
import { ContentPanel } from "./ContentPanel";
import { EDUCATION, EXPERIENCES, PROJECTS } from "./content";
import { listMessages } from "./messages";
import { MessagesPanel } from "./MessagesPanel";
import { buttonClass } from "./ui";
import { useAdminList } from "./useAdminList";

const TABS = [
  { id: "messages", label: "Messages" },
  { id: "projects", label: "Projects" },
  { id: "experiences", label: "Experiences" },
  { id: "education", label: "Education" },
] as const;

export function Dashboard({ onSignOut }: { onSignOut: () => void }) {
  const [selected, setSelected] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  // Owned here, not by the panel, so the tab can show the unread count from any tab.
  const messages = useAdminList(listMessages);
  const unread = messages.items?.filter((m) => !m.read).length ?? 0;

  const select = (index: number) => {
    setSelected(index);
    tabRefs.current[index]?.focus();
  };

  const current = TABS[selected] ?? TABS[0];

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <header className="flex items-center justify-between gap-4 border-b border-line pb-6">
        <h1 className="font-display text-2xl font-semibold">Admin</h1>
        <button type="button" onClick={onSignOut} className={buttonClass}>
          Sign out
        </button>
      </header>
      <main className="py-8">
        <div role="tablist" aria-label="Content" className="flex gap-1 border-b border-line">
          {TABS.map((tab, index) => {
            const active = index === selected;
            const count = tab.id === "messages" && unread > 0 ? unread : null;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                id={`tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`panel-${tab.id}`}
                aria-label={count ? `${tab.label} (${count} unread)` : undefined}
                tabIndex={active ? 0 : -1}
                onClick={() => setSelected(index)}
                onKeyDown={(e) => {
                  const next = nextTabIndex(index, e.key, TABS.length);
                  if (next === null) return;
                  e.preventDefault();
                  select(next);
                }}
                className={`-mb-px flex cursor-pointer items-center gap-2 border-b-2 px-4 py-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                  active ? "border-accent text-fg" : "border-transparent text-muted hover:text-fg"
                }`}
              >
                {tab.label}
                {count && (
                  <span aria-hidden className="rounded-full bg-primary px-1.5 font-mono text-[11px] text-primary-fg">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div role="tabpanel" id={`panel-${current.id}`} aria-labelledby={`tab-${current.id}`} className="pt-6">
          {current.id === "messages" && <MessagesPanel list={messages} />}
          {current.id === "projects" && <ContentPanel kind={PROJECTS} />}
          {current.id === "experiences" && <ContentPanel kind={EXPERIENCES} />}
          {current.id === "education" && <ContentPanel kind={EDUCATION} />}
        </div>
      </main>
    </div>
  );
}

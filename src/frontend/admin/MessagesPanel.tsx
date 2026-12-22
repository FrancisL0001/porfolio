import { useState } from "react";
import { useFailure } from "./failure";
import { HoldToConfirm } from "./HoldToConfirm";
import { deleteMessage, setMessageRead, type AdminMessage } from "./messages";
import { badgeClass, buttonClass } from "./ui";
import type { AdminList } from "./useAdminList";

const formatWhen = (iso: string) =>
  new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });

/** Inbox. The list is owned by the dashboard so its tab can show the unread count. */
export function MessagesPanel({ list }: { list: AdminList<AdminMessage> }) {
  const { items, setItems, error, reload } = list;
  const fail = useFailure();
  const [openId, setOpenId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const patch = (id: number, change: Partial<AdminMessage>) =>
    setItems((messages) => messages?.map((m) => (m.id === id ? { ...m, ...change } : m)) ?? null);

  const markRead = (message: AdminMessage, read: boolean) => {
    setNotice(null);
    patch(message.id, { read }); // optimistic; reverted on failure
    setMessageRead(message.id, read).catch((err: unknown) => {
      patch(message.id, { read: message.read });
      setNotice(fail(err, "Couldn't update the message."));
    });
  };

  const toggle = (message: AdminMessage) => {
    const opening = openId !== message.id;
    setOpenId(opening ? message.id : null);
    if (opening && !message.read) markRead(message, true);
  };

  const remove = (message: AdminMessage) => {
    setNotice(null);
    deleteMessage(message.id).then(
      () => setItems((messages) => messages?.filter((m) => m.id !== message.id) ?? null),
      (err: unknown) => setNotice(fail(err, "Couldn't delete the message.")),
    );
  };

  return (
    <section aria-label="Messages">
      {notice && (
        <p role="alert" className="mb-4 text-sm text-agent-coral">
          {notice}
        </p>
      )}
      {error && (
        <div>
          <p role="alert">{error}</p>
          <button type="button" onClick={reload} className={`mt-3 ${buttonClass}`}>
            Retry
          </button>
        </div>
      )}
      {!items && !error && (
        <p role="status" className="text-sm text-muted">
          Loading…
        </p>
      )}
      {items?.length === 0 && <p className="text-sm text-muted">No messages yet.</p>}
      {items && items.length > 0 && (
        <ul className="space-y-2">
          {items.map((message) => {
            const open = openId === message.id;
            const panelId = `message-${message.id}`;
            return (
              <li key={message.id} className="rounded-xl border border-line bg-surface">
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={panelId}
                  onClick={() => toggle(message)}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-xl p-4 text-left focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate ${message.read ? "" : "font-semibold"}`}>{message.name}</span>
                    <span className="block truncate text-sm text-muted">{message.body}</span>
                  </span>
                  {!message.read && <span className={`${badgeClass} border-accent text-accent`}>New</span>}
                  <span className="shrink-0 font-mono text-xs text-muted">{formatWhen(message.createdAt)}</span>
                </button>
                {open && (
                  <div id={panelId} className="border-t border-line p-4">
                    <a
                      href={`mailto:${encodeURIComponent(message.email)}`}
                      className="font-mono text-sm text-accent underline-offset-4 hover:underline"
                    >
                      Reply to {message.email}
                    </a>
                    <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed">{message.body}</p>
                    <div className="mt-4 flex justify-end gap-3">
                      <button type="button" onClick={() => markRead(message, !message.read)} className={buttonClass}>
                        {message.read ? "Mark unread" : "Mark read"}
                      </button>
                      <HoldToConfirm target={`message from ${message.name}`} onConfirm={() => remove(message)} />
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

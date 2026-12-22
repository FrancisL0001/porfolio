import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { GripVertical } from "lucide-react";
import { Reorder, useDragControls } from "motion/react";
import { deleteItem, listItems, saveProjectOrder, type ContentKind } from "./content";
import { EditorDialog } from "./EditorDialog";
import { useFailure } from "./failure";
import type { AdminItem } from "./fields";
import { HoldToConfirm } from "./HoldToConfirm";
import { move } from "./order";
import { badgeClass, buttonClass, primaryButtonClass } from "./ui";
import { useAdminList } from "./useAdminList";

/** List + editor for one content type. Reorderable kinds get drag handles (arrow keys work too). */
export function ContentPanel({ kind }: { kind: ContentKind }) {
  const load = useCallback((signal: AbortSignal) => listItems(kind, signal), [kind]);
  const { items, setItems, error, reload } = useAdminList(load);
  const fail = useFailure();
  const [editing, setEditing] = useState<AdminItem | "new" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // Latest items for drag/keyboard handlers, which run after render.
  const itemsRef = useRef(items);
  useLayoutEffect(() => {
    itemsRef.current = items;
  });
  const dragStart = useRef<AdminItem[] | null>(null);

  const remove = (item: AdminItem) => {
    setNotice(null);
    deleteItem(kind, item.id).then(
      () => setItems((list) => list?.filter((i) => i.id !== item.id) ?? null),
      (err: unknown) => setNotice(fail(err, `Couldn't delete ${kind.title(item)}.`)),
    );
  };

  const commitOrder = (before: AdminItem[], after: AdminItem[]) => {
    if (before.map((i) => i.id).join() === after.map((i) => i.id).join()) return;
    setNotice(null);
    setItems(after);
    saveProjectOrder(after.map((i) => i.id)).catch((err: unknown) => {
      setItems(before);
      setNotice(fail(err, "Couldn't save the new order, so it was put back."));
    });
  };

  const moveBy = (index: number, delta: number) => {
    const before = itemsRef.current;
    const after = before && move(before, index, delta);
    if (before && after) commitOrder(before, after);
  };

  const heading = `${kind.noun[0]?.toUpperCase()}${kind.noun.slice(1)}s`;

  return (
    <section aria-label={heading}>
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-muted">
          {items ? `${items.length} total` : ""}
          {kind.reorderable && items && items.length > 1 && " · drag to reorder"}
        </p>
        <button type="button" onClick={() => setEditing("new")} className={primaryButtonClass}>
          New {kind.noun}
        </button>
      </div>

      {notice && (
        <p role="alert" className="mt-4 text-sm text-agent-coral">
          {notice}
        </p>
      )}
      {error && (
        <div className="mt-6">
          <p role="alert">{error}</p>
          <button type="button" onClick={reload} className={`mt-3 ${buttonClass}`}>
            Retry
          </button>
        </div>
      )}
      {!items && !error && (
        <p role="status" className="mt-6 text-sm text-muted">
          Loading…
        </p>
      )}
      {items?.length === 0 && <p className="mt-6 text-sm text-muted">Nothing here yet.</p>}

      {items && items.length > 0 && kind.reorderable && (
        <Reorder.Group axis="y" values={items} onReorder={setItems} className="mt-6 space-y-2">
          {items.map((item, index) => (
            <ReorderRow
              key={item.id}
              item={item}
              label={kind.title(item)}
              onDragStart={() => (dragStart.current = itemsRef.current)}
              onDragEnd={() => dragStart.current && itemsRef.current && commitOrder(dragStart.current, itemsRef.current)}
              onMove={(delta) => moveBy(index, delta)}
            >
              <RowBody kind={kind} item={item} onEdit={() => setEditing(item)} onDelete={() => remove(item)} />
            </ReorderRow>
          ))}
        </Reorder.Group>
      )}
      {items && items.length > 0 && !kind.reorderable && (
        <ul className="mt-6 space-y-2">
          {items.map((item) => (
            <li key={item.id} className={rowClass}>
              <RowBody kind={kind} item={item} onEdit={() => setEditing(item)} onDelete={() => remove(item)} />
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <EditorDialog
          kind={kind}
          item={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
    </section>
  );
}

const rowClass = "flex items-center gap-3 rounded-xl border border-line bg-surface p-3";

interface ReorderRowProps {
  item: AdminItem;
  label: string;
  onDragStart: () => void;
  onDragEnd: () => void;
  onMove: (delta: -1 | 1) => void;
  children: ReactNode;
}

function ReorderRow({ item, label, onDragStart, onDragEnd, onMove, children }: ReorderRowProps) {
  const controls = useDragControls();
  return (
    <Reorder.Item
      value={item}
      dragListener={false}
      dragControls={controls}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className={rowClass}
    >
      <button
        type="button"
        aria-label={`Reorder ${label}`}
        title="Drag, or use the arrow keys"
        onPointerDown={(e) => controls.start(e)}
        onKeyDown={(e) => {
          if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
          e.preventDefault();
          onMove(e.key === "ArrowUp" ? -1 : 1);
        }}
        className="grid size-9 shrink-0 cursor-grab touch-none place-items-center rounded-md text-muted hover:text-fg active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-accent"
      >
        <GripVertical aria-hidden size={18} />
      </button>
      {children}
    </Reorder.Item>
  );
}

interface RowBodyProps {
  kind: ContentKind;
  item: AdminItem;
  onEdit: () => void;
  onDelete: () => void;
}

function RowBody({ kind, item, onEdit, onDelete }: RowBodyProps) {
  const title = kind.title(item);
  return (
    <>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{title}</p>
        <p className="truncate text-sm text-muted">{kind.subtitle(item)}</p>
      </div>
      {!item.published && <span className={`${badgeClass} border-line text-muted`}>Draft</span>}
      <button type="button" onClick={onEdit} aria-label={`Edit ${title}`} className={buttonClass}>
        Edit
      </button>
      <HoldToConfirm target={title} onConfirm={onDelete} />
    </>
  );
}

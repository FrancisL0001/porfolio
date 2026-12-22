import { useEffect, useRef, useState, type FormEvent } from "react";
import { ApiError } from "../data/client";
import { saveItem, type ContentKind } from "./content";
import { useFailure } from "./failure";
import { emptyValues, formErrors, toBody, toValues, type AdminItem, type FieldSpec, type FormErrors, type FormValues } from "./fields";
import { buttonClass, inputClass, primaryButtonClass } from "./ui";

interface EditorDialogProps {
  kind: ContentKind;
  /** null creates a new item. */
  item: AdminItem | null;
  onClose: () => void;
  onSaved: () => void;
}

const NO_ERRORS: FormErrors = { fields: {}, form: null };

/** Side panel editor in a native modal <dialog>: focus is trapped, Escape closes, focus returns to the opener. */
export function EditorDialog({ kind, item, onClose, onSaved }: EditorDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fail = useFailure();
  const [values, setValues] = useState<FormValues>(() => (item ? toValues(kind.fields, item) : emptyValues(kind.fields)));
  const [errors, setErrors] = useState<FormErrors>(NO_ERRORS);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setErrors(NO_ERRORS);
    try {
      await saveItem(kind, item?.id ?? null, toBody(kind.fields, values));
      onSaved();
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) setErrors(formErrors(err));
      else {
        const message = fail(err, "Couldn't save. Try again.");
        if (message) setErrors({ fields: {}, form: message });
      }
      setSaving(false);
    }
  }

  const heading = item ? `Edit ${kind.title(item)}` : `New ${kind.noun}`;
  const set = (name: string, value: string | boolean) => setValues((v) => ({ ...v, [name]: value }));

  return (
    <dialog
      ref={dialogRef}
      aria-label={heading}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="ml-auto mr-0 h-dvh max-h-none w-[min(100vw,34rem)] border-l border-line bg-surface p-0 text-fg backdrop:bg-black/50"
    >
      <form onSubmit={handleSubmit} className="flex h-full flex-col">
        <h2 className="border-b border-line px-6 py-5 font-display text-xl font-semibold">{heading}</h2>
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6">
          {errors.form && (
            <p role="alert" className="text-sm text-agent-coral">
              {errors.form}
            </p>
          )}
          {kind.fields.map((field) => (
            <Field
              key={field.name}
              id={`${kind.noun}-${field.name}`}
              field={field}
              value={values[field.name] ?? ""}
              error={errors.fields[field.name]}
              onChange={(value) => set(field.name, value)}
            />
          ))}
        </div>
        <div className="flex justify-end gap-3 border-t border-line px-6 py-4">
          <button type="button" onClick={onClose} className={buttonClass}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className={primaryButtonClass}>
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

interface FieldProps {
  id: string;
  field: FieldSpec;
  value: string | boolean;
  error: string | undefined;
  onChange: (value: string | boolean) => void;
}

function Field({ id, field, value, error, onChange }: FieldProps) {
  const describedBy = [field.hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  const notes = (
    <>
      {field.hint && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-muted">
          {field.hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-agent-coral">
          {error}
        </p>
      )}
    </>
  );

  if (field.kind === "checkbox") {
    return (
      <div>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={value === true}
            onChange={(e) => onChange(e.target.checked)}
            aria-describedby={describedBy}
            className="size-4 accent-[var(--accent)]"
          />
          {field.label}
        </label>
        {notes}
      </div>
    );
  }

  const common = {
    id,
    value: typeof value === "string" ? value : "",
    required: field.required,
    maxLength: field.maxLength,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
    className: inputClass,
  };
  const multiline = field.kind === "textarea" || field.kind === "lines";

  return (
    <div>
      <label htmlFor={id} className="block font-mono text-xs text-muted">
        {field.label}
        {field.required && <span aria-hidden> *</span>}
      </label>
      {multiline ? (
        <textarea {...common} rows={field.kind === "lines" ? 5 : 3} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input
          {...common}
          type={field.kind === "url" ? "url" : "text"}
          inputMode={field.kind === "month" ? "numeric" : undefined}
          placeholder={field.kind === "month" ? "YYYY-MM" : undefined}
          pattern={field.kind === "month" ? "\\d{4}-(0[1-9]|1[0-2])" : undefined}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {notes}
    </div>
  );
}

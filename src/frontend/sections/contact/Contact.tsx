import { useRef, useState, type FormEvent } from "react";
import { ArrowUpRight, Send } from "lucide-react";
import { ApiError } from "../../data/client";
import { CONTACT_LIMITS, fieldErrors, sendContact, type ContactField } from "../../data/contact";
import { PROGRESS_MIN_MS, ProgressButton, type ProgressState } from "../../effects/ProgressButton";
import { usePrefersReducedMotion } from "../../effects/useMediaQuery";
import { Magnetic } from "../../effects/Magnetic";
import { profile } from "../../content/profile";

/** How long the completed progress bar shows before the confirmation replaces the form. */
export const DONE_HOLD_MS = 600;

type Status = "idle" | "submitting" | "done" | "sent";

const EMPTY = { name: "", email: "", message: "", website: "" };

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 429) return "That's a lot of messages. Please try again in a while.";
    if (error.status === 422) return "Some fields need another look.";
  }
  return "Couldn't send your message. Check your connection and try again.";
}

const inputClass =
  "mt-2 block w-full rounded-xl border border-line bg-bg px-4 py-3 text-base transition-colors duration-200 placeholder:text-muted/70 hover:border-muted focus:border-accent focus:outline-none aria-[invalid=true]:border-agent-coral";

export function Contact() {
  const [values, setValues] = useState(EMPTY);
  const [status, setStatus] = useState<Status>("idle");
  const [formError, setFormError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Partial<Record<ContactField, string>>>({});
  const reducedMotion = usePrefersReducedMotion();
  const confirmationRef = useRef<HTMLDivElement>(null);

  const update = (field: keyof typeof EMPTY) => (event: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [field]: event.target.value }));
    if (field !== "website") setErrors(({ [field]: _cleared, ...rest }) => rest);
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (status !== "idle") return;
    setStatus("submitting");
    setFormError(null);
    setErrors({});
    // The progress bar always runs its full fill, even if the server answers instantly.
    const minimumProgress = sleep(reducedMotion ? 0 : PROGRESS_MIN_MS);
    try {
      await sendContact(values);
      await minimumProgress;
      setStatus("done");
      window.setTimeout(
        () => {
          setStatus("sent");
          setValues(EMPTY);
          requestAnimationFrame(() => confirmationRef.current?.focus());
        },
        reducedMotion ? 0 : DONE_HOLD_MS,
      );
    } catch (error) {
      setStatus("idle"); // keep what they typed
      setFormError(errorMessage(error));
      if (error instanceof ApiError) setErrors(fieldErrors(error));
    }
  };

  const buttonState: ProgressState = status === "submitting" ? "loading" : status === "done" ? "done" : "idle";

  const field = (name: ContactField, label: string) => ({
    id: `contact-${name}`,
    name,
    value: values[name],
    onChange: update(name),
    required: true,
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `contact-${name}-error` : undefined,
    label,
  });

  const fieldError = (name: ContactField) =>
    errors[name] && (
      <p id={`contact-${name}-error`} className="mt-1.5 text-sm text-agent-coral">
        {errors[name]}
      </p>
    );

  const { label: nameLabel, ...nameProps } = field("name", "Name");
  const { label: emailLabel, ...emailProps } = field("email", "Email");
  const { label: messageLabel, ...messageProps } = field("message", "Message");

  return (
    <div className="grid gap-12 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div>
        <p data-build className="max-w-sm text-lg leading-relaxed">
          Have a question, an opportunity, or a project in mind? Send a message and I'll get back to you.
        </p>
        <ul data-build aria-label="Profiles" className="mt-8 w-fit space-y-3">
          {profile.links.map(({ label, href }) => (
            <li key={label}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${label} (opens in a new tab)`}
                className="group inline-flex min-h-11 items-center gap-1 font-mono text-sm text-muted transition-colors duration-200 hover:text-fg"
              >
                {label.toLowerCase()}
                <ArrowUpRight aria-hidden size={14} className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>
            </li>
          ))}
        </ul>
      </div>

      {status === "sent" ? (
        <div
          ref={confirmationRef}
          tabIndex={-1}
          role="status"
          className="rounded-2xl border border-line bg-surface p-8 focus:outline-none"
        >
          <p className="font-mono text-sm text-accent">$ message --send ✓</p>
          <p className="mt-3 font-display text-2xl font-semibold">Thanks, your message is on its way.</p>
          <p className="mt-2 text-muted">I'll reply to the email you gave.</p>
          <Magnetic>
            <button
              type="button"
              onClick={() => setStatus("idle")}
              className="mt-6 min-h-11 cursor-pointer rounded-full border border-line px-5 text-sm transition-colors duration-200 hover:border-fg"
            >
              Send another
            </button>
          </Magnetic>
        </div>
      ) : (
        <form onSubmit={onSubmit} aria-label="Contact form" className="space-y-5">
          <div data-build className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor={nameProps.id} className="font-mono text-xs uppercase tracking-wider text-muted">
                {nameLabel}
              </label>
              <input {...nameProps} type="text" autoComplete="name" maxLength={CONTACT_LIMITS.nameMax} className={inputClass} />
              {fieldError("name")}
            </div>
            <div>
              <label htmlFor={emailProps.id} className="font-mono text-xs uppercase tracking-wider text-muted">
                {emailLabel}
              </label>
              <input {...emailProps} type="email" autoComplete="email" maxLength={CONTACT_LIMITS.emailMax} className={inputClass} />
              {fieldError("email")}
            </div>
          </div>

          <div data-build>
            <label htmlFor={messageProps.id} className="font-mono text-xs uppercase tracking-wider text-muted">
              {messageLabel}
            </label>
            <textarea
              {...messageProps}
              rows={6}
              minLength={CONTACT_LIMITS.messageMin}
              maxLength={CONTACT_LIMITS.messageMax}
              className={`${inputClass} resize-y`}
            />
            {fieldError("message")}
          </div>

          {/* Honeypot: off-screen, unlabeled for AT, out of the tab order. People never fill it. */}
          <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label htmlFor="contact-website">Website</label>
            <input
              id="contact-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={values.website}
              onChange={update("website")}
            />
          </div>

          {formError && (
            <p role="alert" className="font-mono text-sm text-agent-coral">
              error: {formError}
            </p>
          )}

          <div data-build className="w-fit">
            <Magnetic disabled={buttonState !== "idle"}>
              <ProgressButton state={buttonState} loadingLabel="Sending message">
                Send message
                <Send aria-hidden size={16} />
              </ProgressButton>
            </Magnetic>
          </div>
        </form>
      )}
    </div>
  );
}

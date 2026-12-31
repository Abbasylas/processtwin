"use client";
import {
  Children,
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Box, X } from "lucide-react";
import { shortDate } from "@/lib/format";
import { Button } from "./ui/button";

export function Brand() {
  return (
    <span className="brand" translate="no">
      <span className="brand-mark">
        <Box size={18} aria-hidden="true" />
      </span>
      <span>
        Process<span className="brand-accent">Twin</span>
      </span>
    </span>
  );
}
export function PageTitle({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="page-title">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children && <div className="page-actions">{children}</div>}
    </div>
  );
}
export function Dialog({
  title,
  description,
  children,
  close,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      className="dialog"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="dialog-inner">
        <div className="dialog-head">
          <div>
            <h2 id={id}>{title}</h2>
            {description && <p>{description}</p>}
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Close dialog"
            onClick={close}
          >
            <X size={19} />
          </Button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
/** Asks before something is deleted for good. */
export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  busy,
  confirm,
  close,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  busy?: boolean;
  confirm: () => void;
  close: () => void;
}) {
  return (
    <Dialog title={title} description={description} close={close}>
      <div className="form-actions">
        <Button variant="outline" onClick={close}>
          {cancelLabel}
        </Button>
        <Button variant="destructive" disabled={busy} onClick={confirm}>
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
const noChanges = () => () => {};
/** The server does not know the reader's time zone, so it renders UTC first. */
export function LocalDate({ value }: { value: string }) {
  const text = useSyncExternalStore(
    noChanges,
    () =>
      shortDate(value, Intl.DateTimeFormat().resolvedOptions().timeZone),
    () => shortDate(value),
  );
  return <time dateTime={value}>{text}</time>;
}
/** A number field that can be emptied while typing; only valid values count. */
export function NumberInput({
  value,
  onValue,
  onClear,
  min = 0,
  max = Infinity,
  step,
  ...props
}: {
  value: number | undefined;
  onValue: (value: number) => void;
  /** Makes the number optional. */
  onClear?: () => void;
  min?: number;
  max?: number;
  step?: number | "any";
} & Pick<
  React.ComponentProps<"input">,
  "id" | "className" | "aria-label" | "aria-describedby"
>) {
  const [draft, setDraft] = useState<string>();
  return (
    <input
      {...props}
      type="number"
      min={min}
      max={Number.isFinite(max) ? max : undefined}
      step={step}
      value={draft ?? value ?? ""}
      onChange={(event) => {
        const text = event.target.value;
        const next = Number(text);
        setDraft(text);
        // A half-typed number also reads as empty, so check that it is.
        if (!text && !event.target.validity.badInput) onClear?.();
        else if (
          text &&
          next >= min &&
          next <= max &&
          (step !== 1 || Number.isInteger(next))
        )
          onValue(next);
      }}
      onBlur={() => setDraft(undefined)}
    />
  );
}
export function Status({ children }: { children: string }) {
  const style = ["Active", "Completed", "Enabled"].includes(children)
    ? "positive"
    : children === "Failed"
      ? "negative"
      : "neutral";
  return (
    <span className={"status " + style}>
      <i />
      {children}
    </span>
  );
}
export function Empty({
  title,
  text,
}: {
  title: string;
  text: string;
}) {
  return (
    <div className="empty">
      <h2>{title}</h2>
      <p>{text}</p>
    </div>
  );
}
export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {Children.map(children, (child) => {
        if (
          isValidElement<{ id?: string; "aria-describedby"?: string }>(child) &&
          (child.type === NumberInput ||
            ["input", "select", "textarea"].includes(String(child.type)))
        ) {
          return cloneElement(child, {
            id,
            "aria-describedby": hint ? id + "-hint" : undefined,
          });
        }
        return child;
      })}
      {hint && (
        <small id={id + "-hint"} className="muted">
          {hint}
        </small>
      )}
    </div>
  );
}

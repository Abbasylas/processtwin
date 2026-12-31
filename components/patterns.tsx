"use client";
import {
  Children,
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useRef,
} from "react";
import { Box, X, type LucideIcon } from "lucide-react";
import { Button } from "./ui/button";

export function Brand() {
  return (
    <span className="brand">
      <span className="brand-mark">
        <Box size={21} strokeWidth={2.2} />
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
  icon: Icon = Box,
}: {
  title: string;
  text: string;
  icon?: LucideIcon;
}) {
  return (
    <div className="empty">
      <span className="tile lavender">
        <Icon size={22} />
      </span>
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}
export function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {Children.map(children, (child) => {
        if (
          isValidElement<{ id?: string }>(child) &&
          ["input", "select", "textarea"].includes(String(child.type))
        ) {
          return cloneElement(child, { id });
        }
        return child;
      })}
    </div>
  );
}

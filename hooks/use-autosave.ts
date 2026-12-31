"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ActionResult } from "@/lib/actions";

const pending = new Set<() => Promise<boolean>>();
/** Finishes every unsaved edit on the page. False if one could not be saved. */
export async function flushPendingSaves() {
  const results = await Promise.all([...pending].map((flush) => flush()));
  return results.every(Boolean);
}

/**
 * Holds an edited value and saves it shortly after the last change. Saves run
 * one at a time, each based on the version the previous one returned.
 */
export function useAutosave<T>(
  initial: T,
  initialVersion: number,
  save: (value: T, version: number) => Promise<ActionResult<number>>,
) {
  const [value, setValue] = useState(initial);
  const [status, setStatus] = useState<"saved" | "saving" | "error">("saved");
  const [error, setError] = useState("");
  const latest = useRef(initial);
  const version = useRef(initialVersion);
  const dirty = useRef(false);
  const running = useRef<Promise<boolean> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const saver = useRef(save);
  useEffect(() => {
    saver.current = save;
  });

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    running.current ??= (async () => {
      while (dirty.current) {
        dirty.current = false;
        const result = await saver
          .current(latest.current, version.current)
          .catch(() => ({
            ok: false as const,
            error: "Could not reach the server. Your last edit is not saved.",
          }));
        if (!result.ok) {
          dirty.current = true;
          setError(result.error);
          setStatus("error");
          return false;
        }
        version.current = result.data;
      }
      setStatus("saved");
      return true;
    })().finally(() => {
      running.current = null;
    });
    return running.current;
  }, []);

  const change = useCallback(
    (next: T) => {
      latest.current = next;
      dirty.current = true;
      setValue(next);
      setStatus("saving");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), 700);
    },
    [flush],
  );

  useEffect(() => {
    pending.add(flush);
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty.current || running.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      pending.delete(flush);
      window.removeEventListener("beforeunload", warn);
      void flush();
    };
  }, [flush]);

  return { value, change, status, error };
}

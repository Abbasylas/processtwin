"use client";
import { useState } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/actions";

/** Runs a server action, tracks progress and shows any error as a toast. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  async function run<T>(
    work: () => Promise<ActionResult<T>>,
    onSuccess?: (data: T) => void,
  ) {
    setBusy(true);
    try {
      const result = await work();
      if (result.ok) onSuccess?.(result.data);
      else toast.error(result.error);
    } catch {
      toast.error("Could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return { busy, run };
}

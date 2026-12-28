"use client";

import { unstable_rethrow } from "next/navigation";
import { toast } from "sonner";

import type { ActionResult } from "./action-result";

/**
 * Runs a Server Action from a button (not a form) and reports the result as a
 * toast. Returns the result, or null if the server couldn't be reached.
 */
export async function runAction<TData>(
  action: () => Promise<ActionResult<TData>>,
): Promise<ActionResult<TData> | null> {
  try {
    const result = await action();
    if (result.ok) {
      if (result.message) toast.success(result.message);
    } else {
      toast.error(result.message);
    }
    return result;
  } catch (error) {
    // A redirect from the action is how Next navigates: let it through.
    unstable_rethrow(error);
    console.error(error);
    toast.error("Couldn't reach the server. Check your connection and try again.");
    return null;
  }
}

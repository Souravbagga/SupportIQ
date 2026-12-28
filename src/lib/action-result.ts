import type { z } from "zod";

/**
 * What a Server Action returns to its form. Field errors line up with the
 * form's field names, so the form can show them next to the right input.
 * Actions that hand something back (like an invite link) put it in `data`.
 */
export type ActionResult<TData = undefined> =
  | ({ ok: true; message?: string } & (TData extends undefined
      ? { data?: undefined }
      : { data: TData }))
  | { ok: false; message: string; fieldErrors?: Record<string, string[]> };

export function invalidInput(error: z.ZodError): {
  ok: false;
  message: string;
  fieldErrors: Record<string, string[]>;
} {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return { ok: false, message: "Check the highlighted fields.", fieldErrors };
}

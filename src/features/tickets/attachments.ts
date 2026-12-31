import { z } from "zod";

// Rules for files attached to replies and notes. Used by the composer (instant
// feedback) and by the server (the real check). The storage bucket enforces
// the same size and type limits a third time (see the support_core migration).

export const ATTACHMENTS_BUCKET = "attachments";
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const MAX_ATTACHMENTS = 5;

/**
 * Allowed files, by extension. The type is decided from the extension, not
 * from what the browser reports: browsers disagree (Windows often calls a
 * .csv "application/vnd.ms-excel"), and the bucket only accepts these types.
 */
const TYPES_BY_EXTENSION: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  pdf: "application/pdf",
  txt: "text/plain",
  csv: "text/csv",
  zip: "application/zip",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

export const ALLOWED_CONTENT_TYPES = new Set(Object.values(TYPES_BY_EXTENSION));

/** For the file picker's `accept`, so it offers only allowed files. */
export const ACCEPT_ATTRIBUTE = Object.keys(TYPES_BY_EXTENSION)
  .map((extension) => `.${extension}`)
  .join(",");

export const ALLOWED_FILES_HINT = "Images, PDF, text, CSV, ZIP, Word or Excel files, up to 10 MB.";

/** The content type for a file name, or null if that kind of file isn't allowed. */
export function contentTypeFor(fileName: string): string | null {
  const dot = fileName.lastIndexOf(".");
  if (dot < 0) return null;
  return TYPES_BY_EXTENSION[fileName.slice(dot + 1).toLowerCase()] ?? null;
}

/** Why a file can't be attached, or null if it can. */
export function fileProblem(file: { name: string; size: number }): string | null {
  if (!contentTypeFor(file.name)) return `${file.name}: this kind of file can't be attached.`;
  if (file.size === 0) return `${file.name} is empty.`;
  if (file.size > MAX_ATTACHMENT_BYTES) return `${file.name} is larger than 10 MB.`;
  return null;
}

/**
 * A storage-safe version of a file name: letters, digits, dot, dash and
 * underscore only (storage paths reject many characters), at most 80 long,
 * keeping the extension. The original name is stored separately for display.
 */
export function storageFileName(fileName: string): string {
  const clean = (text: string) =>
    text
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z0-9._-]+/g, "_")
      .replace(/_+/g, "_");
  const dot = fileName.lastIndexOf(".");
  const extension =
    dot >= 0
      ? clean(fileName.slice(dot + 1))
          .replace(/\./g, "")
          .slice(0, 10)
      : "";
  const suffix = extension ? `.${extension}` : "";
  const stem = clean(dot >= 0 ? fileName.slice(0, dot) : fileName)
    .replace(/^[._]+/, "")
    .slice(0, 80 - suffix.length);
  return (stem || "file") + suffix;
}

/** Where a file is stored: <workspace>/<message>/<random>-<safe name>. */
export function attachmentPath(
  workspaceId: string,
  messageId: string,
  fileName: string,
  randomId: string,
): string {
  return `${workspaceId}/${messageId}/${randomId}-${storageFileName(fileName)}`;
}

const SAFE_SEGMENT = /^[A-Za-z0-9._-]{1,140}$/;

/** True if `path` is a file directly inside this message's folder. */
export function isAttachmentPathFor(path: string, workspaceId: string, messageId: string) {
  const prefix = `${workspaceId}/${messageId}/`;
  return path.startsWith(prefix) && SAFE_SEGMENT.test(path.slice(prefix.length));
}

/** Display name: control characters removed, trimmed, at most 200 characters. */
const displayName = z
  .string()
  .transform((name) =>
    name
      .replace(/[\u0000-\u001f\u007f]/g, "")
      .trim()
      .slice(0, 200),
  )
  .pipe(z.string().min(1));

/** What the browser sends after uploading: where each file went and its name. */
export const uploadedFilesSchema = z
  .array(z.object({ path: z.string().max(400), name: displayName }))
  .min(1)
  .max(MAX_ATTACHMENTS);

export type UploadedFile = z.input<typeof uploadedFilesSchema>[number];

/** "512 B", "14 KB", "2.4 MB". */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, "")} MB`;
}

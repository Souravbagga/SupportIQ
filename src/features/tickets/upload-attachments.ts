import { unstable_rethrow } from "next/navigation";

import { createClient } from "@/lib/supabase/client";

import { recordAttachments } from "./actions";
import {
  ATTACHMENTS_BUCKET,
  attachmentPath,
  contentTypeFor,
  type UploadedFile,
} from "./attachments";

/** Files still to finish for a message: some to upload, some uploaded but not yet saved. */
export type PendingAttachments = {
  workspaceId: string;
  messageId: string;
  toUpload: File[];
  toRecord: UploadedFile[];
};

/**
 * Uploads files straight from the browser to the private storage bucket (the
 * bucket's own rules check the user is in the workspace), then asks the server
 * to save them on the message. Files go to storage directly because Server
 * Actions accept only small request bodies (1 MB by default).
 *
 * Returns what's left to do (nothing when it all worked) and why it stopped,
 * so the composer can offer to try again without sending the message twice.
 */
export async function finishAttachments(
  pending: PendingAttachments,
): Promise<{ left: PendingAttachments | null; error: string | null }> {
  const storage = createClient().storage.from(ATTACHMENTS_BUCKET);
  const failed: File[] = [];
  const uploaded: UploadedFile[] = [...pending.toRecord];

  await Promise.all(
    pending.toUpload.map(async (file) => {
      const path = attachmentPath(
        pending.workspaceId,
        pending.messageId,
        file.name,
        crypto.randomUUID(),
      );
      const { error } = await storage.upload(path, file, {
        contentType: contentTypeFor(file.name) ?? "application/octet-stream",
        upsert: false,
      });
      if (error) {
        console.error(`[storage] upload of ${file.name} failed: ${error.message}`);
        failed.push(file);
      } else {
        uploaded.push({ path, name: file.name });
      }
    }),
  );

  let recordError: string | null = null;
  if (uploaded.length > 0) {
    try {
      const result = await recordAttachments(pending.messageId, uploaded);
      if (!result.ok) recordError = result.message;
    } catch (error) {
      unstable_rethrow(error);
      console.error(error);
      recordError = "Couldn't reach the server. Check your connection and try again.";
    }
  }

  const toRecord = recordError ? uploaded : [];
  if (failed.length === 0 && toRecord.length === 0) return { left: null, error: null };

  const names = [...failed.map((file) => file.name), ...toRecord.map((file) => file.name)];
  const which = names.length === 1 ? names[0] : `${names.length} files`;
  return {
    left: { ...pending, toUpload: failed, toRecord },
    error: recordError
      ? `Your message was saved, but ${which} couldn't be attached. ${recordError}`
      : `Your message was saved, but ${which} didn't upload.`,
  };
}

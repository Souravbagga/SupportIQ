import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { ATTACHMENTS_BUCKET } from "@/features/tickets/attachments";
import { createClient } from "@/lib/supabase/server";

// How long the storage link this route hands out keeps working. It's created
// fresh on every click, so it only has to last until the download starts.
const LINK_SECONDS = 60;

/**
 * Downloads an attached file. The file sits in a private bucket, so this
 * route checks the visitor can see the attachment (Row Level Security: only
 * members of its workspace can) and then redirects to a short-lived link.
 * Copying that link to someone else stops working after a minute; copying
 * this route's address works only for members of the workspace.
 */
export async function GET(_request: NextRequest, ctx: RouteContext<"/w/[slug]/attachments/[id]">) {
  const { slug, id } = await ctx.params;
  const notFound = () =>
    new NextResponse("This file wasn't found, or you don't have access to it.", {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  if (!z.uuid().safeParse(id).success) return notFound();

  const supabase = await createClient();
  const { data: attachment, error } = await supabase
    .from("attachments")
    .select("storage_path, file_name, workspace:workspaces!inner(slug)")
    .eq("id", id)
    .eq("workspace.slug", slug)
    .maybeSingle();
  if (error) {
    console.error(`[db] attachments.download failed: ${error.code} ${error.message}`);
    return new NextResponse("Something went wrong. Try again in a moment.", {
      status: 500,
      headers: { "Cache-Control": "no-store" },
    });
  }
  if (!attachment) return notFound();

  const { data: link, error: linkError } = await supabase.storage
    .from(ATTACHMENTS_BUCKET)
    .createSignedUrl(attachment.storage_path, LINK_SECONDS, { download: attachment.file_name });
  if (linkError || !link) {
    console.error(`[storage] attachments.download failed: ${linkError?.message}`);
    return notFound();
  }

  const response = NextResponse.redirect(link.signedUrl, 303);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

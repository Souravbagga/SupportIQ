import "server-only";

import type { DbErrorLike } from "@/lib/db-errors";
import type { createClient } from "@/lib/supabase/server";

import { escapeLike } from "./inbox";

type Client = Awaited<ReturnType<typeof createClient>>;

/**
 * The workspace's tag with this name (any capitalisation), created if it's new.
 * Tags are shared by tickets and customers. If a teammate creates the same tag
 * at the same moment, the unique index refuses the second one and we use theirs.
 */
export async function findOrCreateTag(
  supabase: Client,
  workspaceId: string,
  name: string,
): Promise<{ tagId: string | null; error: DbErrorLike | null }> {
  const find = () =>
    supabase
      .from("tags")
      .select("id")
      .eq("workspace_id", workspaceId)
      .ilike("name", escapeLike(name))
      .maybeSingle();

  const found = await find();
  if (found.error) return { tagId: null, error: found.error };
  if (found.data) return { tagId: found.data.id, error: null };

  const created = await supabase
    .from("tags")
    .insert({ workspace_id: workspaceId, name })
    .select("id")
    .single();
  if (created.error?.code === "23505") {
    const again = await find();
    return { tagId: again.data?.id ?? null, error: again.error };
  }
  if (created.error) return { tagId: null, error: created.error };
  return { tagId: created.data.id, error: null };
}

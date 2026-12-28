"use client";

import { Link2, X } from "lucide-react";
import { useState, useTransition } from "react";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { runAction } from "@/lib/run-action";

import { inviteMember, revokeInvitation } from "../actions";
import { ROLE_LABELS, type WorkspaceRole } from "../roles";
import { InviteLink } from "./invite-link";

export type InvitationRow = { id: string; email: string; role: WorkspaceRole; expires: string };

type PendingInvitationsProps = { workspaceId: string; invitations: InvitationRow[] };

/** Invites not yet used. Links aren't stored, so "New link" replaces the old one. */
export function PendingInvitations({ workspaceId, invitations }: PendingInvitationsProps) {
  const [newLink, setNewLink] = useState<{ email: string; url: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function regenerate(invitation: InvitationRow) {
    setNewLink(null);
    startTransition(async () => {
      if (invitation.role === "owner") return;
      const result = await runAction(() =>
        inviteMember(workspaceId, { email: invitation.email, role: invitation.role }),
      );
      if (result?.ok) setNewLink({ email: result.data.email, url: result.data.inviteUrl });
    });
  }

  return (
    <div className="grid gap-4">
      {newLink ? <InviteLink email={newLink.email} url={newLink.url} /> : null}
      <ul className="divide-y rounded-xl border bg-card">
        {invitations.map((invitation) => (
          <li key={invitation.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">{invitation.email}</p>
              <p className="text-xs text-muted-foreground">Expires {invitation.expires}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">{ROLE_LABELS[invitation.role]}</Badge>
              <Button
                variant="ghost"
                size="sm"
                disabled={pending}
                onClick={() => regenerate(invitation)}
              >
                <Link2 data-icon="inline-start" aria-hidden="true" />
                New link
              </Button>
              <ConfirmDialog
                trigger={
                  <Button variant="ghost" size="sm" className="text-destructive">
                    <X data-icon="inline-start" aria-hidden="true" />
                    Revoke
                  </Button>
                }
                title={`Revoke the invite for ${invitation.email}?`}
                description="The link stops working. You can invite them again later."
                confirmLabel="Revoke"
                destructive
                onConfirm={async () => {
                  await runAction(() => revokeInvitation(workspaceId, invitation.id));
                }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

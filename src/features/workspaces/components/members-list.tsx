"use client";

import { Crown, LogOut, UserMinus } from "lucide-react";
import { useTransition } from "react";

import { getInitials } from "@/components/layout/user-menu";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { runAction } from "@/lib/run-action";

import { changeMemberRole, leaveWorkspace, removeMember, transferOwnership } from "../actions";
import {
  ASSIGNABLE_ROLES,
  type AssignableRole,
  canManageMember,
  canTransferOwnership,
  ROLE_LABELS,
  type WorkspaceRole,
} from "../roles";

export type MemberRow = {
  userId: string;
  name: string;
  email: string;
  role: WorkspaceRole;
  joined: string;
};

type MembersListProps = {
  workspaceId: string;
  workspaceName: string;
  members: MemberRow[];
  currentUserId: string;
  myRole: WorkspaceRole;
};

export function MembersList({
  workspaceId,
  workspaceName,
  members,
  currentUserId,
  myRole,
}: MembersListProps) {
  const ownerCount = members.filter((member) => member.role === "owner").length;

  return (
    <ul className="divide-y rounded-xl border bg-card">
      {members.map((member) => (
        <MemberItem
          key={member.userId}
          member={member}
          workspaceId={workspaceId}
          workspaceName={workspaceName}
          isMe={member.userId === currentUserId}
          myRole={myRole}
          soleOwner={member.role === "owner" && ownerCount === 1}
        />
      ))}
    </ul>
  );
}

type MemberItemProps = {
  member: MemberRow;
  workspaceId: string;
  workspaceName: string;
  isMe: boolean;
  myRole: WorkspaceRole;
  soleOwner: boolean;
};

function MemberItem({
  member,
  workspaceId,
  workspaceName,
  isMe,
  myRole,
  soleOwner,
}: MemberItemProps) {
  const [pending, startTransition] = useTransition();
  const manageable = !isMe && canManageMember(myRole, member.role);
  const label = member.name || member.email;

  function changeRole(role: AssignableRole) {
    startTransition(async () => {
      await runAction(() => changeMemberRole(workspaceId, { userId: member.userId, role }));
    });
  }

  return (
    <li className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar className="size-8">
          <AvatarFallback className="text-xs">{getInitials(label)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">
            {label}
            {isMe ? <span className="font-normal text-muted-foreground"> (you)</span> : null}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {member.email} · Joined {member.joined}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {manageable ? (
          <NativeSelect
            aria-label={`Role for ${label}`}
            value={member.role}
            disabled={pending}
            onChange={(event) => changeRole(event.target.value as AssignableRole)}
            className="w-28"
          >
            {ASSIGNABLE_ROLES.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
            ))}
          </NativeSelect>
        ) : (
          <Badge variant={member.role === "owner" ? "default" : "secondary"}>
            {ROLE_LABELS[member.role]}
          </Badge>
        )}

        {!isMe && canTransferOwnership(myRole) ? (
          <ConfirmDialog
            trigger={
              <Button variant="ghost" size="sm">
                <Crown data-icon="inline-start" aria-hidden="true" />
                Make owner
              </Button>
            }
            title={`Make ${label} the owner?`}
            description={`${label} gets full control of ${workspaceName}, and you become an admin. Only the new owner can undo this.`}
            confirmLabel="Transfer ownership"
            onConfirm={async () => {
              await runAction(() => transferOwnership(workspaceId, member.userId));
            }}
          />
        ) : null}

        {manageable ? (
          <ConfirmDialog
            trigger={
              <Button variant="ghost" size="sm" className="text-destructive">
                <UserMinus data-icon="inline-start" aria-hidden="true" />
                Remove
              </Button>
            }
            title={`Remove ${label}?`}
            description={`They lose access to ${workspaceName} straight away. You can invite them again later.`}
            confirmLabel="Remove"
            destructive
            onConfirm={async () => {
              await runAction(() => removeMember(workspaceId, member.userId));
            }}
          />
        ) : null}

        {isMe ? (
          soleOwner ? (
            <p className="text-xs text-muted-foreground">
              Make someone else owner before you can leave.
            </p>
          ) : (
            <ConfirmDialog
              trigger={
                <Button variant="ghost" size="sm" className="text-destructive">
                  <LogOut data-icon="inline-start" aria-hidden="true" />
                  Leave
                </Button>
              }
              title={`Leave ${workspaceName}?`}
              description="You lose access straight away. Someone will need to invite you again to come back."
              confirmLabel="Leave workspace"
              destructive
              onConfirm={async () => {
                await runAction(() => leaveWorkspace(workspaceId));
              }}
            />
          )
        ) : null}
      </div>
    </li>
  );
}

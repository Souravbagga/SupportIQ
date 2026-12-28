"use client";

import { useState, useTransition } from "react";

import { FormAlert } from "@/components/shared/form-alert";
import { SubmitButton } from "@/components/shared/submit-button";
import { runAction } from "@/lib/run-action";

import { acceptInvitation } from "../actions";

/** Joins the workspace; the action then opens it. */
export function AcceptInvitationButton({
  token,
  workspaceName,
}: {
  token: string;
  workspaceName: string;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      method="post"
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        setError(null);
        startTransition(async () => {
          const result = await runAction(() => acceptInvitation(token));
          if (result && !result.ok) setError(result.message);
        });
      }}
    >
      {error ? <FormAlert>{error}</FormAlert> : null}
      <SubmitButton pending={pending} pendingLabel="Joining…" className="w-full">
        Join {workspaceName}
      </SubmitButton>
    </form>
  );
}

"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

import { FormAlert } from "@/components/shared/form-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** A freshly created invite link, with a copy button. It's shown only once. */
export function InviteLink({ email, url }: { email: string; url: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked (permissions, http): the field is selectable instead.
      setCopied(false);
    }
  }

  return (
    <FormAlert variant="success">
      <div className="grid gap-2">
        <p>
          Send this link to <span className="font-medium">{email}</span>. It works once, for that
          email address only, and expires in 7 days. You won&apos;t see it again, but you can create
          a new one.
        </p>
        <div className="flex gap-2">
          <Input
            readOnly
            value={url}
            aria-label={`Invite link for ${email}`}
            onFocus={(event) => event.currentTarget.select()}
            className="bg-background font-mono text-xs text-foreground"
          />
          <Button type="button" variant="outline" onClick={copy}>
            {copied ? (
              <Check data-icon="inline-start" aria-hidden="true" />
            ) : (
              <Copy data-icon="inline-start" aria-hidden="true" />
            )}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
      </div>
    </FormAlert>
  );
}

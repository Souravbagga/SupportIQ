"use client";

import { Trash2 } from "lucide-react";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { runAction } from "@/lib/run-action";

import { deleteCustomer } from "../actions";

/** Owners and admins: deletes the customer and everything about them. */
export function DeleteCustomerButton({
  customerId,
  label,
  ticketCount,
}: {
  customerId: string;
  label: string;
  ticketCount: number;
}) {
  const tickets =
    ticketCount === 0
      ? "They have no tickets."
      : `Their ${ticketCount === 1 ? "ticket" : `${ticketCount} tickets`}, with every message and file, will be deleted too.`;
  return (
    <ConfirmDialog
      trigger={
        <Button variant="outline" className="text-destructive">
          <Trash2 data-icon="inline-start" aria-hidden="true" />
          Delete customer
        </Button>
      }
      title={`Delete ${label}?`}
      description={`${tickets} This can't be undone.`}
      confirmLabel="Delete customer"
      destructive
      onConfirm={async () => {
        await runAction(() => deleteCustomer(customerId));
      }}
    />
  );
}

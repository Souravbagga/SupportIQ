"use client";

import { RotateCcw } from "lucide-react";
import { useId, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { runAction } from "@/lib/run-action";

import { updateTicket } from "../actions";
import {
  DONE_STATUSES,
  PRIORITY_LABELS,
  STATUS_LABELS,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  type TicketPriority,
  type TicketStatus,
} from "../constants";
import type { TicketChange } from "../schemas";

type Option = { id: string; name: string };

type Values = {
  status: TicketStatus;
  priority: TicketPriority;
  categoryId: string;
  assigneeId: string;
};

/**
 * Status, priority, category and assignee. Each change saves at once. The
 * page passes the ticket's version; a change based on an old version is
 * refused and the agent is asked to refresh.
 */
export function TicketProperties({
  ticketId,
  version,
  initial,
  members,
  categories,
}: {
  ticketId: string;
  version: number;
  initial: Values;
  members: Option[];
  categories: Option[];
}) {
  const [values, setValues] = useState(initial);
  const [pending, startTransition] = useTransition();
  const id = useId();

  function save(change: TicketChange, next: Values) {
    const previous = values;
    setValues(next);
    startTransition(async () => {
      const result = await runAction(() => updateTicket(ticketId, version, change));
      if (!result?.ok) setValues(previous);
    });
  }

  const done = DONE_STATUSES.includes(values.status);

  return (
    <div className="grid gap-3" aria-busy={pending}>
      <Field id={`${id}-status`} label="Status">
        <NativeSelect
          id={`${id}-status`}
          value={values.status}
          disabled={pending}
          onChange={(event) => {
            const status = event.target.value as TicketStatus;
            save({ field: "status", value: status }, { ...values, status });
          }}
        >
          {TICKET_STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field id={`${id}-priority`} label="Priority">
        <NativeSelect
          id={`${id}-priority`}
          value={values.priority}
          disabled={pending}
          onChange={(event) => {
            const priority = event.target.value as TicketPriority;
            save({ field: "priority", value: priority }, { ...values, priority });
          }}
        >
          {TICKET_PRIORITIES.map((priority) => (
            <option key={priority} value={priority}>
              {PRIORITY_LABELS[priority]}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field id={`${id}-assignee`} label="Assignee">
        <NativeSelect
          id={`${id}-assignee`}
          value={values.assigneeId}
          disabled={pending}
          onChange={(event) => {
            const assigneeId = event.target.value;
            save({ field: "assigneeId", value: assigneeId }, { ...values, assigneeId });
          }}
        >
          <option value="">Unassigned</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field id={`${id}-category`} label="Category">
        <NativeSelect
          id={`${id}-category`}
          value={values.categoryId}
          disabled={pending}
          onChange={(event) => {
            const categoryId = event.target.value;
            save({ field: "categoryId", value: categoryId }, { ...values, categoryId });
          }}
        >
          <option value="">None</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      {done ? (
        <Button
          variant="outline"
          disabled={pending}
          onClick={() => save({ field: "status", value: "open" }, { ...values, status: "open" })}
        >
          <RotateCcw data-icon="inline-start" aria-hidden="true" />
          Reopen ticket
        </Button>
      ) : null}
    </div>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

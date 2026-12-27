"use client";

import { type ReactNode, useId } from "react";

import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** Props FormField passes to its input so label, hint and error are wired up for screen readers. */
export type FormFieldControlProps = {
  id: string;
  "aria-invalid": boolean;
  "aria-describedby"?: string;
};

type FormFieldProps = {
  label: string;
  /** Helper text under the input. */
  description?: ReactNode;
  /** Validation message (e.g. from React Hook Form + Zod). Replaces nothing; shown below the hint. */
  error?: string;
  required?: boolean;
  className?: string;
  children: (control: FormFieldControlProps) => ReactNode;
};

/**
 * Label + input + hint + error, laid out and connected consistently.
 *
 * Usage with React Hook Form:
 *   <FormField label="Email" error={errors.email?.message}>
 *     {(control) => <Input type="email" {...control} {...register("email")} />}
 *   </FormField>
 */
export function FormField({
  label,
  description,
  error,
  required,
  className,
  children,
}: FormFieldProps) {
  const id = useId();
  const descriptionId = description ? `${id}-description` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [descriptionId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("grid gap-1.5", className)}>
      <Label htmlFor={id}>
        {label}
        {required ? (
          <span className="text-destructive" aria-hidden="true">
            *
          </span>
        ) : null}
      </Label>
      {children({ id, "aria-invalid": Boolean(error), "aria-describedby": describedBy })}
      {description ? (
        <p id={descriptionId} className="text-xs text-muted-foreground">
          {description}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

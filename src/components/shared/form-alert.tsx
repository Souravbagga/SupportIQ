import { CircleAlert, CircleCheck, Info } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

const styles = {
  error: {
    icon: CircleAlert,
    className: "border-destructive/25 bg-destructive/5 text-destructive",
  },
  success: { icon: CircleCheck, className: "border-success/25 bg-success/5 text-success" },
  info: { icon: Info, className: "border-info/20 bg-info/5 text-info" },
} as const;

type FormAlertProps = {
  variant?: keyof typeof styles;
  children: ReactNode;
  className?: string;
};

/**
 * A message above or below a form: a server error, a success note, or a hint.
 * Errors use role="alert" so screen readers announce them when they appear.
 */
export function FormAlert({ variant = "error", children, className }: FormAlertProps) {
  const { icon: Icon, className: variantClass } = styles[variant];
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 rounded-lg border px-3 py-2 text-sm",
        variantClass,
        className,
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

import { cn } from "@/lib/utils";

type WorkspaceBadgeProps = {
  name: string;
  className?: string;
};

/** Square initial + workspace name, shown at the top of the sidebar. */
export function WorkspaceBadge({ name, className }: WorkspaceBadgeProps) {
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  return (
    <div className={cn("flex min-w-0 items-center gap-2", className)}>
      <span
        aria-hidden="true"
        className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-xs font-semibold text-primary-foreground"
      >
        {initial}
      </span>
      <span className="truncate text-sm font-semibold text-foreground">{name}</span>
    </div>
  );
}

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type ListSkeletonProps = {
  rows?: number;
  /** Show a round avatar placeholder on each row (inbox, customers, members). */
  withAvatar?: boolean;
  className?: string;
};

/** Loading placeholder for lists and tables, shaped like the real rows. */
export function ListSkeleton({ rows = 5, withAvatar = false, className }: ListSkeletonProps) {
  return (
    <div
      className={cn("divide-y rounded-xl border", className)}
      aria-busy="true"
      aria-live="polite"
    >
      <span className="sr-only">Loading…</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-3">
          {withAvatar ? <Skeleton className="size-8 shrink-0 rounded-full" /> : null}
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-3 w-3/5" />
          </div>
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
      ))}
    </div>
  );
}

import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type ChecklistItem = {
  label: string;
  done: boolean;
  /** Where to do it; omitted for items not built yet. */
  href?: string;
  comingSoon?: boolean;
};

/** Getting-started checklist. Every tick comes from real data, never assumed. */
export function GettingStarted({ items }: { items: ChecklistItem[] }) {
  const available = items.filter((item) => !item.comingSoon);
  const doneCount = available.filter((item) => item.done).length;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Getting started</h2>
        </CardTitle>
        <CardDescription>
          {doneCount} of {available.length} done
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="divide-y">
          {items.map((item) => (
            <li key={item.label} className="flex items-center gap-3 py-2.5">
              <span
                className={cn(
                  "flex size-5 shrink-0 items-center justify-center rounded-full border",
                  item.done ? "border-primary bg-primary text-primary-foreground" : "border-border",
                )}
                aria-hidden="true"
              >
                {item.done ? <Check className="size-3" /> : null}
              </span>
              <span
                className={cn(
                  "flex-1 text-sm",
                  item.done ? "text-muted-foreground line-through" : "text-foreground",
                  item.comingSoon && "text-muted-foreground",
                )}
              >
                {item.label}
                <span className="sr-only">
                  {item.done ? " (done)" : item.comingSoon ? "" : " (to do)"}
                </span>
              </span>
              {item.comingSoon ? (
                <Badge variant="secondary">Coming soon</Badge>
              ) : !item.done && item.href ? (
                <Button asChild variant="ghost" size="sm">
                  <Link href={item.href}>
                    Start
                    <span className="sr-only">: {item.label}</span>
                    <ArrowRight data-icon="inline-end" aria-hidden="true" />
                  </Link>
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

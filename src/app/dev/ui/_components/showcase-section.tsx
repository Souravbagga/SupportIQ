import type { ReactNode } from "react";

type ShowcaseSectionProps = {
  id: string;
  title: string;
  description?: string;
  children: ReactNode;
};

export function ShowcaseSection({ id, title, description, children }: ShowcaseSectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-6 space-y-4">
      <div className="space-y-1">
        <h2 id={`${id}-title`} className="text-base font-semibold tracking-tight">
          {title}
        </h2>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </div>
      <div className="rounded-xl border bg-card p-5 shadow-xs">{children}</div>
    </section>
  );
}

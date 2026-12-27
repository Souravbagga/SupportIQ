const colorGroups: { title: string; tokens: { name: string; note?: string }[] }[] = [
  {
    title: "Brand",
    tokens: [{ name: "primary", note: "Buttons, links, focus" }, { name: "primary-foreground" }],
  },
  {
    title: "Neutrals",
    tokens: [
      { name: "background" },
      { name: "canvas", note: "App background" },
      { name: "foreground", note: "Main text" },
      { name: "muted-foreground", note: "Secondary text" },
      { name: "muted" },
      { name: "accent", note: "Hover" },
      { name: "border" },
      { name: "input" },
    ],
  },
  {
    title: "Status",
    tokens: [{ name: "success" }, { name: "warning" }, { name: "destructive" }, { name: "info" }],
  },
  {
    title: "Charts",
    tokens: [
      { name: "chart-1" },
      { name: "chart-2" },
      { name: "chart-3" },
      { name: "chart-4" },
      { name: "chart-5" },
    ],
  },
];

export function ColorPalette() {
  return (
    <div className="space-y-6">
      {colorGroups.map((group) => (
        <div key={group.title} className="space-y-2">
          <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {group.title}
          </h3>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {group.tokens.map((token) => (
              <li key={token.name} className="space-y-1.5">
                <div
                  className="h-12 rounded-lg border"
                  style={{ background: `var(--${token.name})` }}
                />
                <div>
                  <p className="font-mono text-xs">{token.name}</p>
                  {token.note ? (
                    <p className="text-xs text-muted-foreground">{token.note}</p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

const typeScale = [
  { label: "Page title", className: "text-xl font-semibold tracking-tight", sample: "Inbox" },
  {
    label: "Section title",
    className: "text-base font-semibold tracking-tight",
    sample: "Assigned to me",
  },
  {
    label: "Body",
    className: "text-sm",
    sample: "My order arrived damaged. Can I get a replacement?",
  },
  {
    label: "Secondary",
    className: "text-sm text-muted-foreground",
    sample: "Last reply 12 minutes ago",
  },
  { label: "Small", className: "text-xs text-muted-foreground", sample: "Ticket #1042 · Billing" },
  { label: "Mono", className: "font-mono text-xs", sample: "ws_7f3a9c" },
];

export function TypeScale() {
  return (
    <dl className="divide-y">
      {typeScale.map((row) => (
        <div
          key={row.label}
          className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[140px_1fr] sm:items-baseline"
        >
          <dt className="text-xs text-muted-foreground">{row.label}</dt>
          <dd className={row.className}>{row.sample}</dd>
        </div>
      ))}
    </dl>
  );
}

const spacingSteps = [1, 2, 3, 4, 6, 8, 12];

export function SpacingAndRadius() {
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div className="space-y-2">
        <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Spacing (4px steps)
        </h3>
        <ul className="space-y-2">
          {spacingSteps.map((step) => (
            <li key={step} className="flex items-center gap-3">
              <span className="w-16 font-mono text-xs text-muted-foreground">
                {step} · {step * 4}px
              </span>
              <span className="h-2.5 rounded-sm bg-primary/70" style={{ width: step * 4 }} />
            </li>
          ))}
        </ul>
      </div>
      <div className="space-y-2">
        <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Radius and shadow
        </h3>
        <div className="flex flex-wrap gap-4">
          {[
            ["rounded-md", "shadow-xs"],
            ["rounded-lg", "shadow-sm"],
            ["rounded-xl", "shadow-md"],
            ["rounded-2xl", "shadow-lg"],
          ].map(([radius, shadow]) => (
            <div key={radius} className="space-y-1.5 text-center">
              <div className={`size-16 border bg-card ${radius} ${shadow}`} />
              <p className="font-mono text-[11px] text-muted-foreground">{radius}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

import { ONBOARDING_STEPS, type OnboardingStep } from "../onboarding";

/** "Step 2 of 3" with the step names, above each onboarding card. */
export function OnboardingSteps({ current }: { current: OnboardingStep }) {
  const currentIndex = ONBOARDING_STEPS.findIndex((step) => step.id === current);

  return (
    <nav aria-label="Setup progress" className="mb-6">
      <p className="mb-3 text-xs font-medium text-muted-foreground">
        Step {currentIndex + 1} of {ONBOARDING_STEPS.length}
      </p>
      <ol className="flex gap-2">
        {ONBOARDING_STEPS.map((step, index) => {
          const done = index < currentIndex;
          const active = index === currentIndex;
          return (
            <li
              key={step.id}
              aria-current={active ? "step" : undefined}
              className="flex flex-1 flex-col gap-1.5"
            >
              <span
                className={cn("h-1 rounded-full", done || active ? "bg-primary" : "bg-border")}
                aria-hidden="true"
              />
              <span
                className={cn(
                  "flex items-center gap-1 text-xs",
                  active ? "font-medium text-foreground" : "text-muted-foreground",
                )}
              >
                {done ? <Check className="size-3" aria-hidden="true" /> : null}
                {step.label}
                {done ? <span className="sr-only"> (done)</span> : null}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

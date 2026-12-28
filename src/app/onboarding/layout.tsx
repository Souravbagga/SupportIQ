import { SiteHeader } from "@/components/layout/site-header";

/** Signed-in pages outside a workspace: creating one. */
export default function OnboardingLayout({ children }: LayoutProps<"/onboarding">) {
  return (
    <div className="flex flex-1 flex-col bg-canvas">
      <SiteHeader />
      {children}
    </div>
  );
}

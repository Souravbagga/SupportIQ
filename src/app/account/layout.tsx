import { SiteHeader } from "@/components/layout/site-header";

/**
 * Signed-in pages that don't belong to a workspace. Until workspaces exist
 * (Module 1.4), this is where people land after logging in.
 */
export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <div className="flex flex-1 flex-col bg-canvas">
      <SiteHeader />
      {children}
    </div>
  );
}

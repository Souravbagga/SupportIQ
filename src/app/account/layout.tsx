import { SiteHeader } from "@/components/layout/site-header";

/** Signed-in pages that don't belong to one workspace: the user's own account. */
export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <div className="flex flex-1 flex-col bg-canvas">
      <SiteHeader />
      {children}
    </div>
  );
}

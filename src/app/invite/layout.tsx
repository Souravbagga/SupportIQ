import { SiteHeader } from "@/components/layout/site-header";

/** Invite links: open to everyone, signed in or not. */
export default function InviteLayout({ children }: LayoutProps<"/invite">) {
  return (
    <div className="flex flex-1 flex-col bg-canvas">
      <SiteHeader />
      {children}
    </div>
  );
}

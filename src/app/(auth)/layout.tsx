import { SiteHeader } from "@/components/layout/site-header";

/** Layout for public account pages: login, sign-up, and (from Module 1.3) password reset. */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col bg-canvas">
      <SiteHeader />
      {children}
    </div>
  );
}

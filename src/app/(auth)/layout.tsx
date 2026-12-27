import { SiteHeader } from "@/components/layout/site-header";

/** Layout for public account pages: log in, sign up, forgot and reset password. */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col bg-canvas">
      <SiteHeader />
      {children}
    </div>
  );
}

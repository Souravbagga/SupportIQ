import { notFound } from "next/navigation";

/**
 * /dev/* holds internal design previews. They exist in development (and in CI,
 * via ENABLE_DEV_UI=1, for accessibility tests) but return 404 in production.
 */
export default function DevLayout({ children }: LayoutProps<"/dev">) {
  const enabled = process.env.NODE_ENV !== "production" || process.env.ENABLE_DEV_UI === "1";
  if (!enabled) notFound();
  return children;
}

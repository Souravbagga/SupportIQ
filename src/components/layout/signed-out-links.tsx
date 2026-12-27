import Link from "next/link";

import { Button } from "@/components/ui/button";

export function SignedOutLinks() {
  return (
    <>
      <Button asChild variant="ghost">
        <Link href="/login">Log in</Link>
      </Button>
      <Button asChild>
        <Link href="/signup">Sign up</Link>
      </Button>
    </>
  );
}

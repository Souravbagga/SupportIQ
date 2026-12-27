"use client";

import { LogOut } from "lucide-react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";

import { logOut } from "../actions";

function LogOutSubmit({ variant }: { variant: "ghost" | "outline" }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={variant} disabled={pending}>
      <LogOut data-icon="inline-start" aria-hidden="true" />
      {pending ? "Logging out…" : "Log out"}
    </Button>
  );
}

/** A real form posting to the logOut Server Action (works before JavaScript loads). */
export function LogOutButton({ variant = "ghost" }: { variant?: "ghost" | "outline" }) {
  return (
    <form action={logOut}>
      <LogOutSubmit variant={variant} />
    </form>
  );
}

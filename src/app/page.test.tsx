import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SignedOutLinks } from "@/components/layout/signed-out-links";

import HomePage from "./page";

// The real header actions read the session on the server; a visitor here is signed out.
vi.mock("@/components/layout/header-actions", () => ({ HeaderActions: () => <SignedOutLinks /> }));

describe("HomePage", () => {
  it("has a main heading and an honest in-development note", () => {
    render(<HomePage />);
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(screen.getByText(/in development/i)).toBeInTheDocument();
  });

  it("links to log in and sign up", () => {
    render(<HomePage />);
    for (const link of screen.getAllByRole("link", { name: "Log in" })) {
      expect(link).toHaveAttribute("href", "/login");
    }
    expect(screen.getByRole("link", { name: "Sign up" })).toHaveAttribute("href", "/signup");
    expect(screen.getByRole("link", { name: "Get started" })).toHaveAttribute("href", "/signup");
  });
});

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import HomePage from "./page";

describe("HomePage", () => {
  it("shows the product name and honest in-development status", () => {
    render(<HomePage />);
    expect(screen.getByRole("heading", { level: 1, name: "SupportIQ" })).toBeInTheDocument();
    expect(screen.getByText(/in development/i)).toBeInTheDocument();
  });
});

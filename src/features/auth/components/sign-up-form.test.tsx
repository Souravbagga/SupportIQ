import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { signUp } from "../actions";
import { SignUpForm } from "./sign-up-form";

vi.mock("../actions", () => ({ signUp: vi.fn() }));

const signUpMock = vi.mocked(signUp);

async function fillAndSubmit() {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Full name"), "Ada Lovelace");
  await user.type(screen.getByLabelText("Work email"), "ada@example.com");
  await user.type(screen.getByLabelText("Password"), "long-enough");
  await user.click(screen.getByRole("button", { name: "Create account" }));
}

describe("SignUpForm", () => {
  beforeEach(() => {
    signUpMock.mockReset();
  });

  it("shows validation errors without calling the server", async () => {
    render(<SignUpForm />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByText("Enter your name.")).toBeInTheDocument();
    expect(screen.getByLabelText("Work email")).toHaveAttribute("aria-invalid", "true");
    expect(signUpMock).not.toHaveBeenCalled();
  });

  it("asks the user to check their email after signing up", async () => {
    signUpMock.mockResolvedValue({ ok: true });
    render(<SignUpForm />);
    await fillAndSubmit();

    expect(await screen.findByText("Check your email")).toBeInTheDocument();
    expect(screen.getByText("ada@example.com")).toBeInTheDocument();
    expect(signUpMock).toHaveBeenCalledWith(
      { fullName: "Ada Lovelace", email: "ada@example.com", password: "long-enough" },
      undefined,
    );
  });

  it("passes the page to return to (e.g. an invite) to the server", async () => {
    signUpMock.mockResolvedValue({ ok: true });
    render(<SignUpForm next="/invite/abc" />);
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login?next=%2Finvite%2Fabc",
    );
    await fillAndSubmit();

    expect(await screen.findByText("Check your email")).toBeInTheDocument();
    expect(signUpMock).toHaveBeenCalledWith(expect.any(Object), "/invite/abc");
  });

  it("shows the server's message when sign-up fails", async () => {
    signUpMock.mockResolvedValue({ ok: false, message: "Too many attempts." });
    render(<SignUpForm />);
    await fillAndSubmit();

    expect(await screen.findByRole("alert")).toHaveTextContent("Too many attempts.");
  });

  it("explains a lost connection instead of crashing", async () => {
    signUpMock.mockImplementation(async () => {
      throw new TypeError("Failed to fetch");
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<SignUpForm />);
    await fillAndSubmit();

    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't reach the server");
  });
});

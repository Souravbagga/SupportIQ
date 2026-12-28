import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { changePassword } from "../actions";
import { ChangePasswordForm } from "./change-password-form";

vi.mock("../actions", () => ({ changePassword: vi.fn() }));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

const changePasswordMock = vi.mocked(changePassword);

describe("ChangePasswordForm", () => {
  beforeEach(() => {
    changePasswordMock.mockReset();
  });

  it("renders and asks for the current password", async () => {
    render(<ChangePasswordForm />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Change password" }));
    expect(await screen.findByText("Enter your current password.")).toBeInTheDocument();
    expect(changePasswordMock).not.toHaveBeenCalled();
  });

  it("shows a wrong current password next to that field", async () => {
    changePasswordMock.mockResolvedValue({
      ok: false,
      message: "Your current password is incorrect.",
      fieldErrors: { currentPassword: ["Your current password is incorrect."] },
    });
    const user = userEvent.setup();
    render(<ChangePasswordForm />);
    await user.type(screen.getByLabelText("Current password"), "old-password");
    await user.type(screen.getByLabelText("New password"), "brand-new-password");
    await user.type(screen.getByLabelText("Repeat new password"), "brand-new-password");
    await user.click(screen.getByRole("button", { name: "Change password" }));
    expect(await screen.findByText("Your current password is incorrect.")).toBeInTheDocument();
    expect(screen.getByLabelText("Current password")).toHaveAttribute("aria-invalid", "true");
  });
});

import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ConfirmDialog } from "./confirm-dialog";

function setup(onConfirm: () => void | Promise<void>) {
  render(
    <ConfirmDialog
      trigger={<button>Remove</button>}
      title="Remove member?"
      description="They lose access immediately."
      confirmLabel="Remove member"
      destructive
      onConfirm={onConfirm}
    />,
  );
  return userEvent.setup();
}

describe("ConfirmDialog", () => {
  it("opens from its trigger with the title and description", async () => {
    const user = setup(vi.fn());
    await user.click(screen.getByRole("button", { name: "Remove" }));
    const dialog = await screen.findByRole("dialog", { name: "Remove member?" });
    expect(dialog).toHaveTextContent("They lose access immediately.");
  });

  it("calls onConfirm and closes when confirmed", async () => {
    const onConfirm = vi.fn();
    const user = setup(onConfirm);
    await user.click(screen.getByRole("button", { name: "Remove" }));
    await user.click(await screen.findByRole("button", { name: "Remove member" }));
    expect(onConfirm).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("does nothing when cancelled", async () => {
    const onConfirm = vi.fn();
    const user = setup(onConfirm);
    await user.click(screen.getByRole("button", { name: "Remove" }));
    await user.click(await screen.findByRole("button", { name: "Cancel" }));
    expect(onConfirm).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("stays open with buttons disabled while an async confirm runs", async () => {
    let finish: () => void = () => {};
    const onConfirm = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const user = setup(onConfirm);
    await user.click(screen.getByRole("button", { name: "Remove" }));
    const confirm = await screen.findByRole("button", { name: "Remove member" });
    await user.click(confirm);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(confirm).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    finish();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});

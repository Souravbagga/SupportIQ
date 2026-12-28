import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { completeOnboarding } from "../actions";
import { DEFAULT_BUSINESS_HOURS } from "../business-hours";
import { SupportBasicsForm } from "./support-basics-form";

vi.mock("../actions", () => ({ completeOnboarding: vi.fn() }));
const completeMock = vi.mocked(completeOnboarding);

const WORKSPACE_ID = "11111111-1111-4111-8111-111111111111";

function renderForm() {
  render(
    <SupportBasicsForm
      workspaceId={WORKSPACE_ID}
      timezone="Europe/London"
      defaults={{ businessHours: DEFAULT_BUSINESS_HOURS, brandColor: "#4f46e5", websiteUrl: "" }}
    />,
  );
}

describe("SupportBasicsForm", () => {
  beforeEach(() => {
    completeMock.mockReset();
  });

  it("opens and closes days", async () => {
    const user = userEvent.setup();
    renderForm();
    expect(screen.getByLabelText("Monday opens")).toHaveValue("09:00");
    expect(screen.queryByLabelText("Saturday opens")).toBeNull();

    await user.click(screen.getByLabelText("Saturday"));
    expect(screen.getByLabelText("Saturday opens")).toBeInTheDocument();
    await user.click(screen.getByLabelText("Monday"));
    expect(screen.queryByLabelText("Monday opens")).toBeNull();
  });

  it("checks the times before sending", async () => {
    const user = userEvent.setup();
    renderForm();
    const closes = screen.getByLabelText("Monday closes");
    await user.clear(closes);
    await user.type(closes, "08:00");
    await user.click(screen.getByRole("button", { name: "Finish setup" }));

    expect(await screen.findByText("Closing time must be after opening time.")).toBeInTheDocument();
    expect(completeMock).not.toHaveBeenCalled();
  });

  it("sends the hours, colour and website", async () => {
    completeMock.mockResolvedValue({ ok: true });
    const user = userEvent.setup();
    renderForm();
    await user.type(screen.getByLabelText("Website"), "https://acme.example");
    await user.click(screen.getByRole("button", { name: "Finish setup" }));

    await vi.waitFor(() => expect(completeMock).toHaveBeenCalledOnce());
    expect(completeMock).toHaveBeenCalledWith(
      WORKSPACE_ID,
      expect.objectContaining({
        brandColor: "#4f46e5",
        websiteUrl: "https://acme.example",
        businessHours: expect.objectContaining({
          sat: expect.objectContaining({ enabled: false }),
        }),
      }),
    );
  });
});

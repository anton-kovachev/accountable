import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ApiError } from "@/application/errors";
import { ContactForm } from "@/presentation/contacts/contact-form";
import { OrganizationForm } from "@/presentation/organizations/organization-form";

import { contact, fakeGateways, renderScreen } from "./render";

const box = (label: string) => screen.getByRole("textbox", { name: label });

async function fillNewContact(user: ReturnType<typeof userEvent.setup>) {
  await user.type(box("First name"), "Zelda");
  await user.type(box("Last name"), "Quorn");
  await user.type(box("Email"), "zelda@northwind.example");
  await screen.findByRole("option", { name: "Northwind Traders" });
  await user.selectOptions(screen.getByRole("combobox", { name: "Organization" }), "1");
}

describe("FE-01: forms", () => {
  it("does not send a contact with required fields missing", async () => {
    const user = userEvent.setup();
    const gateways = fakeGateways();
    renderScreen(<ContactForm onDone={vi.fn()} />, gateways);

    await user.click(screen.getByRole("button", { name: "Add contact" }));

    expect(box("First name")).toHaveAccessibleDescription("Enter a first name.");
    expect(box("Last name")).toHaveAccessibleDescription("Enter a last name.");
    expect(box("Email")).toHaveAccessibleDescription("Enter an email address.");
    expect(screen.getByRole("combobox", { name: "Organization" })).toHaveAccessibleDescription(
      "Choose an organization.",
    );
    expect(gateways.contacts.create).not.toHaveBeenCalled();
  });

  it("does not send an organization without a name", async () => {
    const user = userEvent.setup();
    const gateways = fakeGateways();
    renderScreen(<OrganizationForm onDone={vi.fn()} />, gateways);

    await user.click(screen.getByRole("button", { name: "Add organization" }));

    expect(box("Name")).toHaveAccessibleDescription("Enter a name.");
    expect(gateways.organizations.create).not.toHaveBeenCalled();
  });

  it("shows the server's error beside the field and keeps what was typed", async () => {
    const user = userEvent.setup();
    const gateways = fakeGateways();
    const taken = "Another contact already uses this email address.";
    gateways.contacts.create.mockRejectedValue(
      new ApiError("Check the highlighted fields.", 400, { email: taken }),
    );
    const onDone = vi.fn();
    renderScreen(<ContactForm onDone={onDone} />, gateways);
    await fillNewContact(user);

    await user.click(screen.getByRole("button", { name: "Add contact" }));

    await waitFor(() => expect(box("Email")).toHaveAccessibleDescription(taken));
    expect(box("Email")).toHaveValue("zelda@northwind.example");
    expect(box("First name")).toHaveValue("Zelda");
    expect(screen.getByRole("combobox", { name: "Organization" })).toHaveValue("1");
    expect(onDone).not.toHaveBeenCalled();
  });

  it("sends a new contact with their organization", async () => {
    const user = userEvent.setup();
    const gateways = fakeGateways();
    gateways.contacts.create.mockResolvedValue(contact());
    const onDone = vi.fn();
    renderScreen(<ContactForm onDone={onDone} />, gateways);
    await fillNewContact(user);

    await user.click(screen.getByRole("button", { name: "Add contact" }));

    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(gateways.contacts.create).toHaveBeenCalledWith(
      expect.objectContaining({ organizationId: 1, status: "lead", phone: null }),
    );
    expect(screen.getByText("Contact added.")).toBeInTheDocument();
  });

  it("shows the organization on an edit without offering to change it", async () => {
    const user = userEvent.setup();
    const gateways = fakeGateways();
    gateways.contacts.update.mockResolvedValue(contact());
    const onDone = vi.fn();
    renderScreen(<ContactForm contact={contact()} onDone={onDone} />, gateways);

    expect(screen.getByText("Organization: Northwind Traders")).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Organization" })).not.toBeInTheDocument();

    await user.clear(box("First name"));
    await user.type(box("First name"), "Zed");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(onDone).toHaveBeenCalled());
    const [id, values] = gateways.contacts.update.mock.calls[0]!;
    expect(id).toBe(1);
    expect(values).toMatchObject({ firstName: "Zed" });
    expect(values).not.toHaveProperty("organizationId");
  });
});

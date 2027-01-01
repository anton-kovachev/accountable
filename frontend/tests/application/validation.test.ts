import { describe, expect, it } from "vitest";

import { contactSchema, newContactSchema } from "@/application/validation/contact";
import { dealEditSchema, dealSchema } from "@/application/validation/deal";
import { organizationSchema } from "@/application/validation/organization";

const WON_DEAL = {
  saleName: "Fleet renewal",
  organizationId: "3",
  mainContactId: "7",
  stage: "won" as const,
  forecastValueCents: "1500",
  probability: "100",
  expectedCloseDate: "2026-06-17",
  actualCloseDate: "2026-06-10",
  actualValueCents: "1500",
};

const CONTACT = {
  firstName: "Zelda",
  lastName: "Quorn",
  email: "zelda@northwind.example",
  phone: "",
  occupation: "",
  status: "lead",
  organizationId: "3",
};

const ORGANIZATION = {
  name: "Northwind",
  address: "",
  businessType: "",
  website: "",
  industry: "",
  notes: "",
  averageRevenue5yCents: "",
  averageEmployeeCount5y: "",
};

function problems(result: { error?: { issues: { path: PropertyKey[] }[] } }) {
  return result.error?.issues.map((issue) => issue.path.join(".")) ?? [];
}

describe("FE-01: form checks", () => {
  it.each(["firstName", "lastName", "email", "organizationId"])("requires %s", (field) => {
    const result = newContactSchema.safeParse({ ...CONTACT, [field]: "" });

    expect(problems(result)).toContain(field);
  });

  it.each(["zelda", "zelda@", "zelda@northwind", "ze lda@northwind.example"])(
    "refuses the email %s",
    (email) => {
      expect(problems(contactSchema.safeParse({ ...CONTACT, email }))).toContain("email");
    },
  );

  it("turns the form text into values, with empty boxes as no value", () => {
    const result = newContactSchema.parse({ ...CONTACT, email: " zelda@northwind.example " });

    expect(result).toEqual({
      firstName: "Zelda",
      lastName: "Quorn",
      email: "zelda@northwind.example",
      phone: null,
      occupation: null,
      status: "lead",
      organizationId: 3,
    });
  });

  it("leaves the organization out of an edit", () => {
    expect(contactSchema.parse(CONTACT)).not.toHaveProperty("organizationId");
  });

  it("requires an organization name", () => {
    expect(problems(organizationSchema.safeParse({ ...ORGANIZATION, name: "  " }))).toEqual([
      "name",
    ]);
  });

  it("requires the close date of a closed deal that is being edited", () => {
    const cleared = { ...WON_DEAL, actualCloseDate: "" };

    expect(problems(dealEditSchema.safeParse(cleared))).toEqual(["actualCloseDate"]);
    // A new closed deal without one is saved with today's date.
    expect(dealSchema.safeParse(cleared).success).toBe(true);
    expect(dealEditSchema.safeParse(WON_DEAL).success).toBe(true);
    expect(dealEditSchema.safeParse({ ...cleared, stage: "proposal" }).success).toBe(true);
  });

  it.each([
    ["1,250.5", 125050],
    ["$2000000", 200000000],
    ["", null],
  ])("reads the revenue %j as cents", (text, cents) => {
    const result = organizationSchema.parse({ ...ORGANIZATION, averageRevenue5yCents: text });

    expect(result.averageRevenue5yCents).toBe(cents);
  });

  it.each([
    ["averageRevenue5yCents", "-5"],
    ["averageRevenue5yCents", "lots"],
    ["averageEmployeeCount5y", "4.5"],
    ["averageEmployeeCount5y", "-1"],
    ["averageEmployeeCount5y", "1,5"],
  ])("refuses %s of %s", (field, text) => {
    expect(problems(organizationSchema.safeParse({ ...ORGANIZATION, [field]: text }))).toEqual([
      field,
    ]);
  });

  it("reads a grouped employee count", () => {
    const result = organizationSchema.parse({ ...ORGANIZATION, averageEmployeeCount5y: "1,250" });

    expect(result.averageEmployeeCount5y).toBe(1250);
  });
});

import { describe, expect, it } from "vitest";

import { customerLabel, customersHref, parseCustomerFilters } from "./directory";

const TAG = "11111111-1111-4111-8111-111111111111";

describe("parseCustomerFilters", () => {
  it("reads search, tag and page from the address", () => {
    expect(parseCustomerFilters({ q: " pat ", tag: TAG, page: "2" })).toEqual({
      q: "pat",
      tag: TAG,
      page: 2,
    });
  });

  it("falls back to defaults for anything malformed", () => {
    expect(parseCustomerFilters({ q: ["a", "b"], tag: "nope", page: "-3" })).toEqual({
      q: "a",
      tag: undefined,
      page: 1,
    });
    expect(parseCustomerFilters({})).toEqual({ q: "", tag: undefined, page: 1 });
  });
});

describe("customersHref", () => {
  const base = "/w/acme/customers";

  it("leaves defaults out of the address", () => {
    expect(customersHref(base, { q: "", page: 1 })).toBe(base);
  });

  it("goes back to page 1 when a filter changes, but keeps an asked-for page", () => {
    const filters = { q: "pat", page: 3 };
    expect(customersHref(base, filters, { tag: TAG })).toBe(`${base}?q=pat&tag=${TAG}`);
    expect(customersHref(base, filters, { page: 4 })).toBe(`${base}?q=pat&page=4`);
  });
});

describe("customerLabel", () => {
  it("uses the name, then the email", () => {
    expect(customerLabel({ name: "Pat", email: "pat@x.test" })).toBe("Pat");
    expect(customerLabel({ name: null, email: "pat@x.test" })).toBe("pat@x.test");
    expect(customerLabel({ name: null, email: null })).toBe("Unnamed customer");
  });
});

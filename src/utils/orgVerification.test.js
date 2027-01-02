import {
  asOrganizationList,
  organisationDashboardStatus,
  organisationVerificationComplete,
} from "./orgVerification";

describe("organisationVerificationComplete", () => {
  const complete = {
    org: { name: "Lagos Food Bank" },
    documents: [
      { document_type: "cac_certificate" },
      { document_type: "letterhead" },
    ],
    representatives: [
      { verification_status: "verified" },
      { verification_status: "verified" },
    ],
  };

  test("requires every Verification Centre check", () => {
    expect(organisationVerificationComplete(complete)).toBe(true);
    expect(
      organisationVerificationComplete({
        ...complete,
        documents: [{ document_type: "cac_certificate" }],
      })
    ).toBe(false);
    expect(
      organisationVerificationComplete({
        ...complete,
        representatives: [{ verification_status: "verified" }],
      })
    ).toBe(false);
  });
});

describe("asOrganizationList", () => {
  test("reads a bare list, a paged list, and a single organisation", () => {
    const org = { id: "org-1", name: "Lagos Food Bank" };
    expect(asOrganizationList([org])).toEqual([org]);
    expect(asOrganizationList({ results: [org] })).toEqual([org]);
    expect(asOrganizationList(org)).toEqual([org]);
    expect(asOrganizationList({ results: [] })).toEqual([]);
  });
});

describe("organisationDashboardStatus", () => {
  test("shows one status and one action for each verification stage", () => {
    expect(organisationDashboardStatus({ loading: true }).label).toBe("Checking verification");
    expect(organisationDashboardStatus({ org: { id: "org-1", tier: "tier_3" } })).toMatchObject({
      label: "Self-declared",
      action: "Continue verification",
    });
    expect(organisationDashboardStatus({ org: { id: "org-1", tier: "tier_1" } }).action).toBe(
      "View Verification Centre"
    );
    const missing = organisationDashboardStatus({});
    expect(missing.label).toBe("Verification not started");
    expect(missing.action).toBe("Start verification");
    expect(missing.nextStep).not.toBe(missing.action);
  });
});

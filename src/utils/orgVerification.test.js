import { organisationVerificationComplete } from "./orgVerification";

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

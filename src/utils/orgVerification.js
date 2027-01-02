export function asOrganizationList(payload) {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload.filter((item) => item && (item.id || item.name));
  if (Array.isArray(payload.results)) return payload.results;
  if (Array.isArray(payload.organizations)) return payload.organizations;
  if (payload.id) return [payload];
  if (payload.organization?.id) return [payload.organization];
  return [];
}

function asList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
}

export async function loadCurrentOrganisation(organizationApi) {
  const payload = await organizationApi.mine();
  return asOrganizationList(payload)[0] || null;
}

function organisationCreateBody(profile) {
  const name = String(profile?.name || "").trim();
  const country = String(profile?.base_details?.country || "").trim();
  if (!name || !country) return null;
  const bio = String(profile?.base_details?.bio || "").trim();
  const location = [profile?.base_details?.address, profile?.base_details?.state, country]
    .map((part) => String(part || "").trim())
    .filter(Boolean)
    .join(", ");
  const website = String(profile?.base_details?.website || "").trim();
  const body = {
    name,
    organization_type: "other",
    country,
  };
  if (bio) body.description = bio;
  if (location) body.location = location;
  if (website) body.website = website;
  return body;
}

export async function ensureCurrentOrganisation(organizationApi, profile) {
  const existing = await loadCurrentOrganisation(organizationApi);
  if (existing?.id) return existing;
  const body = organisationCreateBody(profile);
  if (!body) return null;
  const created = await organizationApi.create(body);
  if (created?.id) return created;
  return loadCurrentOrganisation(organizationApi);
}

export function organisationDashboardStatus({ loading, orgLoadFailed, org } = {}) {
  if (loading) {
    return {
      label: "Checking verification",
      detail: "Verification status appears after your organisation profile loads.",
      nextStep: "Please wait",
      nextDetail: "",
      action: null,
    };
  }
  if (orgLoadFailed) {
    return {
      label: "Organisation profile unavailable",
      detail: "Your organisation could not be loaded, so the verification status is hidden.",
      nextStep: "Try loading the overview again",
      nextDetail: "Verification status stays hidden until the organisation profile loads.",
      action: null,
    };
  }
  if (org?.tier === "tier_1") {
    return {
      label: "Registered and verified",
      detail: "Your formal registration and representative identity have been verified.",
      nextStep: "Verification complete",
      nextDetail: "Your organisation is at the highest trust tier.",
      action: "View Verification Centre",
    };
  }
  if (org?.tier === "tier_2") {
    return {
      label: "Community-referenced",
      detail: "Your activity evidence has been accepted. Add formal registration documents to progress to Tier 1.",
      nextStep: "Submit registration evidence",
      nextDetail: "This can unlock Registered and verified status.",
      action: "Continue verification",
    };
  }
  if (org?.id) {
    return {
      label: "Self-declared",
      detail: "Your organisation is registered on AfriVate. Submit activity evidence or formal documents to raise the trust tier.",
      nextStep: "Complete the verification checklist",
      nextDetail: "Upload documents and add representatives in the Verification Centre.",
      action: "Continue verification",
    };
  }
  return {
    label: "Verification not started",
    detail: "Open the Verification Centre to see which requirements are still outstanding.",
    nextStep: "Open the verification checklist",
    nextDetail: "Upload documents and add representatives there.",
    action: "Start verification",
  };
}

function documentKind(document) {
  return String(document?.document_type || "").toLowerCase();
}

/**
 * Same six checks as the Verification Centre.
 * Public posting waits until every item is present.
 */
export function organisationVerificationComplete({
  org,
  documents = [],
  representatives = [],
  enablerName = "",
} = {}) {
  const hasProfile = Boolean((org?.name || "").trim() || (enablerName || "").trim());
  const hasRep = representatives.length > 0;
  const hasEvidence = documents.some((document) => {
    const kind = documentKind(document);
    return kind && !kind.includes("cac");
  });
  const verifiedCount = representatives.filter(
    (representative) => representative.verification_status === "verified"
  ).length;
  const hasCacDoc = documents.some((document) => documentKind(document).includes("cac"));
  return Boolean(
    hasProfile && hasRep && hasEvidence && verifiedCount >= 2 && hasCacDoc
  );
}

export const PUBLISH_BLOCKED_MESSAGE =
  "Complete organisation verification before publishing. You can still save a draft.";

export async function loadOrganisationPublishStatus(organizationApi, profileApi) {
  const [orgsRes, enablerRes] = await Promise.allSettled([
    organizationApi.mine(),
    profileApi.enablerGet(),
  ]);
  const orgs = orgsRes.status === "fulfilled" ? asOrganizationList(orgsRes.value) : [];
  const org = orgs[0] || null;
  const enablerName =
    enablerRes.status === "fulfilled" ? enablerRes.value?.name || "" : "";

  let documents = [];
  let representatives = [];
  if (org?.id) {
    const [docsRes, repsRes] = await Promise.allSettled([
      organizationApi.documents.list(org.id),
      organizationApi.representatives.list(org.id),
    ]);
    if (docsRes.status === "fulfilled") documents = asList(docsRes.value);
    if (repsRes.status === "fulfilled") representatives = asList(repsRes.value);
  }

  return {
    org,
    canPublish: organisationVerificationComplete({
      org,
      documents,
      representatives,
      enablerName,
    }),
  };
}

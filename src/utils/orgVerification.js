function asList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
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
  const orgs = orgsRes.status === "fulfilled" ? asList(orgsRes.value) : [];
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

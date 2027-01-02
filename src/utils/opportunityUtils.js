/** Shown when an opportunity has no usable organisation name. */
export const ORG_NAME_UNKNOWN = "Organisation not named";

/** Shown when a person or account has no usable name. */
export const NAME_UNKNOWN = "Name not recorded";

const OPPORTUNITY_TYPE_LABELS = {
  volunteering: "Volunteering",
  internship: "Internship",
  mentorship: "Mentorship",
  fellowship: "Fellowship",
  contract: "Contract",
  full_time: "Full-time",
  part_time: "Part-time",
  job: "Job",
  micro_tasks: "Micro-tasks",
  "micro-tasks": "Micro-tasks",
  leadership: "Leadership",
  scholarship: "Scholarship",
  grant: "Grant",
  accelerator: "Accelerator",
  competition: "Competition",
  training: "Training",
  impact_loan: "Impact loan",
  remote: "Remote work",
};

/** Visible category name. API values stay lowercase with underscores. */
export function opportunityTypeLabel(value) {
  const raw = String(value || "").trim();
  if (!raw || raw === "—" || raw === "Type not recorded") return raw || "Type not recorded";
  if (OPPORTUNITY_TYPE_LABELS[raw]) return OPPORTUNITY_TYPE_LABELS[raw];
  return raw.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

/** First letter of a real name. Placeholders stay a dash so they are not initials. */
export function avatarMark(name) {
  const trimmed = typeof name === "string" ? name.trim() : "";
  if (!trimmed || trimmed === NAME_UNKNOWN || trimmed === ORG_NAME_UNKNOWN) return "—";
  return trimmed.charAt(0).toUpperCase();
}

/**
 * Returns a display-safe organisation name. Never shows URLs (e.g. https://afrivate.com/Magodo) as the org name.
 */
export function getOrgName(item) {
  const n = item?.created_by_name;
  if (!n || typeof n !== "string") return ORG_NAME_UNKNOWN;
  const trimmed = n.trim();
  if (!trimmed) return ORG_NAME_UNKNOWN;
  // Only hide URL-shaped names, not legitimate org names that happen to contain ".com".
  if (/^https?:\/\//i.test(trimmed) || /^www\./i.test(trimmed) || /^\S+\.\S+\/\S*/.test(trimmed)) {
    return ORG_NAME_UNKNOWN;
  }
  if (trimmed === "seed_enabler_org") return "AfriVate Seed Organisation";
  return trimmed;
}

const EXTERNAL_SOURCE_LABELS = {
  myjobmag: "MyJobMag",
  reliefweb: "ReliefWeb",
  telegram: "Telegram",
  bizgrowthafrica: "BizGrowth Africa",
};

/** Display name of the site a scraped (external) opportunity was found on. */
export function getExternalSourceLabel(source) {
  return EXTERNAL_SOURCE_LABELS[source] || source || "the original site";
}

// A scraped link is untrusted input: only ever render http(s) addresses
// (a `javascript:` URL in an href would run script in our origin).
export function getSafeExternalUrl(url) {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  // Same-origin relative paths (uploads) are fine; reject protocol-relative //.
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  if (!/^https?:\/\//i.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.href;
  } catch {
    return null;
  }
}

/** Safe mailto: only plain emails (no javascript: tricks). */
export function getSafeMailto(email) {
  if (typeof email !== "string") return null;
  const trimmed = email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return null;
  return `mailto:${trimmed}`;
}

/** Safe tel: digits and common phone punctuation only. */
export function getSafeTel(phone) {
  if (typeof phone !== "string") return null;
  const trimmed = phone.trim();
  if (!/^[\d\s+().-]{5,30}$/.test(trimmed)) return null;
  return `tel:${trimmed.replace(/[^\d+]/g, "")}`;
}

// Always use this instead of navigate("/volunteer-details", { state: { job } }) directly.
// Direct navigation passed the abbreviated preview object which stripped the `description`
// field, breaking custom question parsing in ApplyApplication.
export async function navigateToVolunteerDetails(navigate, opportunityId, options = {}) {
  const { existingApplication = null } = options;

  const safeJob = (data) => ({
    id: String(data.id),
    title: (data.title || "").trim() || "Untitled role",
    company: getOrgName(data),
    type: data.opportunity_type || "—",
    location: data.location || "",
    description: data.description,
    created_by: data.created_by,
    link: data.link,
    // _raw carries the full API response; ApplyApplication reads _raw.description
    // to access the [CUSTOM_QUESTIONS] marker that may be absent from the preview string.
    _raw: data,
  });

  const detailsPath = (id) =>
    id != null && String(id).trim() !== ""
      ? `/volunteer-details?id=${encodeURIComponent(String(id))}`
      : "/volunteer-details";

  try {
    const data = await (await import("../services/api")).opportunities.get(opportunityId);
    navigate(detailsPath(data.id), {
      state: {
        job: safeJob(data),
        existingApplication,
      },
    });
  } catch (err) {
    console.error("Error loading opportunity:", err);
    navigate(detailsPath(opportunityId), {
      state: { existingApplication },
    });
  }
}

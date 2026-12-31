import { NAME_UNKNOWN } from "./opportunityUtils";

function clean(value) {
  return typeof value === "string" ? value.trim() : "";
}

function nameFromProfile(profile) {
  if (!profile || typeof profile !== "object") return "";
  return [profile.first_name, profile.last_name].map(clean).filter(Boolean).join(" ");
}

function nameFromCoverLetter(coverLetter) {
  if (!coverLetter || typeof coverLetter !== "string") return "";
  const lines = coverLetter.split("\n");
  let inContact = false;
  for (const line of lines) {
    const text = line.trim();
    if (text.toLowerCase().startsWith("contact details:")) {
      inContact = true;
      continue;
    }
    if (inContact && text.toLowerCase().endsWith(":") && !text.includes("@")) break;
    if (inContact && text.toLowerCase().startsWith("full name:")) {
      return text.replace(/^full name:\s*/i, "").trim();
    }
  }
  return "";
}

/**
 * Display name for a volunteer on organisation screens.
 * Prefer the profile name, then any name already on the record, then the
 * application contact block, then the username.
 */
export function volunteerDisplayName(record) {
  if (!record || typeof record !== "object") return "";

  const fromProfile =
    nameFromProfile(record.pathfinder_profile) ||
    nameFromProfile(record.pathfinder) ||
    nameFromProfile(record);
  if (fromProfile) return fromProfile;

  const named = [
    record.pathfinder_name,
    record.volunteer_name,
    record.applicant_name,
    record.name,
  ].map(clean).find(Boolean);
  if (named && named !== NAME_UNKNOWN) return named;

  const fromLetter = nameFromCoverLetter(record.cover_letter);
  if (fromLetter) return fromLetter;

  return clean(record.username) || clean(record.user_name);
}

export function volunteerDisplayNameOrUnknown(record) {
  return volunteerDisplayName(record) || NAME_UNKNOWN;
}

const TONES = {
  emerald: {
    statusCls: "bg-emerald-50 text-emerald-700 border-emerald-200/60",
    dotCls: "bg-emerald-500",
  },
  amber: {
    statusCls: "bg-amber-50 text-amber-700 border-amber-200/60",
    dotCls: "bg-amber-500",
  },
  rose: {
    statusCls: "bg-rose-50 text-rose-700 border-rose-200/60",
    dotCls: "bg-rose-500",
  },
  blue: {
    statusCls: "bg-blue-50 text-blue-700 border-blue-200/60",
    dotCls: "bg-blue-500",
  },
  gray: {
    statusCls: "bg-gray-100 text-gray-600 border-gray-200/60",
    dotCls: "bg-gray-400",
  },
};

function humanize(raw) {
  return raw
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

/**
 * Map a stored engagement status to the words and colour the UI should show.
 * Unknown values keep their own words. They are not labelled Confirmed.
 */
export function describeEngagementStatus(status, certificateId) {
  const raw = String(status || "").trim().toLowerCase();
  if (certificateId || raw === "attested" || raw === "certified") {
    return { text: "Credential issued", tone: "blue", filterGroup: "issued", ...TONES.blue };
  }
  if (!raw) {
    return { text: "Status not recorded", tone: "gray", filterGroup: "all", ...TONES.gray };
  }
  if (raw === "pending_attestation" || raw.includes("pending") || raw.includes("review")) {
    return { text: "Awaiting review", tone: "amber", filterGroup: "attention", ...TONES.amber };
  }
  if (raw === "disputed") {
    return { text: "Disputed", tone: "rose", filterGroup: "attention", ...TONES.rose };
  }
  if (raw.includes("change") || raw.includes("request")) {
    return { text: "Changes requested", tone: "rose", filterGroup: "attention", ...TONES.rose };
  }
  if (raw === "in_progress" || raw === "active") {
    return { text: "In progress", tone: "emerald", filterGroup: "in_progress", ...TONES.emerald };
  }
  if (raw === "draft") {
    return { text: "Draft", tone: "gray", filterGroup: "all", ...TONES.gray };
  }
  if (raw === "confirmed") {
    return { text: "Confirmed", tone: "emerald", filterGroup: "in_progress", ...TONES.emerald };
  }
  return { text: humanize(raw), tone: "gray", filterGroup: "all", ...TONES.gray };
}

/** Map an application status without turning every other value into Confirmed. */
export function describeApplicationStatus(status) {
  const raw = String(status || "").trim().toLowerCase();
  if (raw === "accepted") return { text: "Accepted", tone: "emerald", ...TONES.emerald };
  if (raw === "pending" || raw === "submitted") return { text: "Awaiting review", tone: "amber", ...TONES.amber };
  if (raw === "rejected" || raw === "declined") return { text: "Declined", tone: "rose", ...TONES.rose };
  if (!raw) return { text: "Status not recorded", tone: "gray", ...TONES.gray };
  return { text: humanize(raw), tone: "gray", ...TONES.gray };
}

/**
 * AfriVate Backend API client. Paths use the /api prefix (e.g. /api/auth/register/).
 * Override base URL with REACT_APP_API_BASE_URL; prefix with REACT_APP_API_PREFIX.
 *
 * Auth and profile endpoints follow the product specs (Bearer JWT, JSON bodies unless multipart).
 *
 * Tokens stay in browser storage while the site and the API are on different hosts.
 * A cookie set by the API would be a third-party cookie on the Vercel site, and
 * browsers drop those. Move to HttpOnly cookies once both sit on afrivate.africa.
 */

const BASE_URL = (
  process.env.REACT_APP_API_BASE_URL || "https://afrivate-backend-0z4m.onrender.com"
).replace(/\/$/, "");

const API_PREFIX = process.env.REACT_APP_API_PREFIX ?? "/api";

export function getApiBaseUrl() {
  return BASE_URL;
}

/** Flatten nested validation errors (e.g. { base_details: { contact_email: ["Required."] } }) into one string. */
function flattenValidationErrors(obj, prefix = "") {
  const parts = [];
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (Array.isArray(v)) parts.push(`${key}: ${v.join(", ")}`);
    else if (typeof v === "string") parts.push(`${key}: ${v}`);
    else if (v && typeof v === "object" && !Array.isArray(v)) parts.push(...flattenValidationErrors(v, key));
  }
  return parts;
}

/** Turn error response into a single user-facing message (no technical jargon). */
export function getApiErrorMessage(err) {
  if (!err) return "Something went wrong.";
  if (err.message && err.message !== "Request failed") return err.message;
  const b = err.body;
  if (b && typeof b === "object") {
    if (typeof b.detail === "string") return b.detail;
    if (typeof b.message === "string") return b.message;
    if (typeof b.error === "string") return b.error;
    if (Array.isArray(b.detail)) return b.detail.join(". ");
    if (b.non_field_errors && Array.isArray(b.non_field_errors)) return b.non_field_errors.join(". ");
    const flat = flattenValidationErrors(b);
    if (flat.length) return flat.join(". ");
  }
  if (err.status) return "Something went wrong. Please check your connection and try again.";
  return "We couldn't connect. Please check your connection and try again.";
}

const ACCESS_KEY = "afrivate_access";
const REFRESH_KEY = "afrivate_refresh";
export const ROLE_KEY = "afrivate_role"; // "enabler" | "pathfinder"

// Tokens live in localStorage when "Remember me" is on, otherwise in sessionStorage
// (cleared when the browser tab closes).
export function getAccessToken() {
  return localStorage.getItem(ACCESS_KEY) || sessionStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_KEY) || sessionStorage.getItem(REFRESH_KEY);
}

/**
 * Store a token pair. Pass `remember` (true/false) on sign-in and sign-up.
 * When omitted (e.g. a silent token refresh), the pair stays where it already is.
 */
export function setTokens(access, refresh, remember) {
  let store;
  if (remember === true) store = localStorage;
  else if (remember === false) store = sessionStorage;
  else if (sessionStorage.getItem(REFRESH_KEY) !== null) store = sessionStorage;
  else store = localStorage;
  const other = store === localStorage ? sessionStorage : localStorage;
  if (access) {
    store.setItem(ACCESS_KEY, access);
    other.removeItem(ACCESS_KEY);
  }
  if (refresh) {
    store.setItem(REFRESH_KEY, refresh);
    other.removeItem(REFRESH_KEY);
  }
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
  sessionStorage.removeItem(ACCESS_KEY);
  sessionStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(ROLE_KEY);
  sessionStorage.removeItem(ROLE_KEY);
}

/** Keep role in the same storage as the refresh token (Remember me vs session). */
export function setRole(role) {
  if (!role) return;
  const store =
    sessionStorage.getItem(REFRESH_KEY) !== null ? sessionStorage : localStorage;
  const other = store === localStorage ? sessionStorage : localStorage;
  store.setItem(ROLE_KEY, role);
  other.removeItem(ROLE_KEY);
}

export function getRole() {
  return localStorage.getItem(ROLE_KEY) || sessionStorage.getItem(ROLE_KEY);
}

// Module-level flag — a closure variable inside the retry block would reset on each call,
// so this must live at module scope to survive across the two separate request() invocations.
let isRetryingAfter401 = false;

async function request(method, path, options = {}) {
  const url = path.startsWith("http") ? path : BASE_URL + API_PREFIX + path;
  const access = getAccessToken();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  if (access && !headers["Authorization"] && !options.public) {
    headers["Authorization"] = `Bearer ${access}`;
  }

  const config = {
    method,
    headers,
  };

  if (options.body !== undefined) {
    config.body = options.body instanceof FormData ? options.body : JSON.stringify(options.body);
  } else if (options.data !== undefined) {
    config.body = options.data instanceof FormData ? options.data : JSON.stringify(options.data);
  }

  // Browser must set Content-Type itself for FormData so it can include the multipart boundary.
  if (config.body instanceof FormData) {
    delete headers["Content-Type"];
  }

  let res;
  try {
    res = await fetch(url, config);
  } catch (networkError) {
    const err = new Error("Request failed");
    err.status = null;
    throw err;
  }

  let data = null;
  const isJson = res.headers.get("content-type")?.includes("application/json");
  if (isJson) {
    try {
      data = await res.json();
    } catch (_) {}
  }

  // Retry once on 401: refresh the access token, then replay the original request.
  // isRetryingAfter401 prevents a refresh failure from triggering another refresh attempt.
  if (res.status === 401 && !isRetryingAfter401) {
    const refresh = getRefreshToken();
    if (refresh) {
      try {
        isRetryingAfter401 = true;
        const tokens = await auth.tokenRefresh(refresh);
        if (tokens && tokens.access) {
          setTokens(tokens.access, tokens.refresh || refresh);
          return request(method, path, options);
        }
      } catch (refreshErr) {
        clearTokens();
        const err = new Error("Session expired. Please sign in again.");
        err.status = 401;
        err.body = data;
        throw err;
      } finally {
        isRetryingAfter401 = false;
      }
    } else if (!options.public) {
      // Stale access token with no refresh — drop it so the UI stops looking signed in.
      clearTokens();
    }
  }

  if (!res.ok) {
    const err = new Error(data?.detail || "Request failed");
    err.status = res.status;
    err.body = data;
    throw err;
  }

  return data;
}

// --- Auth (POST /api/auth/... JSON unless noted; Bearer on protected routes) ---

export const auth = {
  register(body) {
    return request("POST", "/auth/register/", { data: body, public: true });
  },

  verifyOtp(body) {
    return request("POST", "/auth/verify-otp/", { data: body, public: true });
  },

  resendOtp(body) {
    return request("POST", "/auth/resend-otp/", { data: body, public: true });
  },

  login(body) {
    return request("POST", "/auth/login/", { data: body, public: true });
  },

  requestLoginOtp(body) {
    return request("POST", "/auth/login-otp/", { data: body, public: true });
  },

  verifyLoginOtp(body) {
    return request("POST", "/auth/verify-login-otp/", { data: body, public: true });
  },

  forgotPassword(body) {
    return request("POST", "/auth/forgot-password/", { data: body, public: true });
  },

  verifyPasswordResetOtp(body) {
    return request("POST", "/auth/verify-password-reset-otp/", { data: body, public: true });
  },

  resetPassword(body) {
    return request("POST", "/auth/reset-password/", { data: body, public: true });
  },

  changePassword(body) {
    return request("POST", "/auth/change-password/", { data: body });
  },

  logout() {
    const refresh = getRefreshToken();
    const data = refresh ? { refresh } : {};
    return request("POST", "/auth/logout/", { data });
  },

  tokenRefresh(refresh) {
    return request("POST", "/auth/token/refresh/", { data: { refresh } });
  },

  googlePathfinder(body) {
    return request("POST", "/auth/google/pathfinder/", { data: body, public: true });
  },

  googleEnabler(body) {
    return request("POST", "/auth/google/enabler/", { data: body, public: true });
  },

  setPassword(body) {
    return request("POST", "/auth/set-password/", { data: body });
  },

  deleteAccount() {
    return request("DELETE", "/auth/delete-account/");
  },

  exportData() {
    return request("GET", "/auth/export-data/");
  },
};

export async function downloadAccountData() {
  const data = await auth.exportData();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "afrivate-account-data.json";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/**
 * Google: send `{ token: "<google_id_token>" }` from the SDK. Signup uses role-specific routes;
 * login tries both role endpoints and keeps the first success (avoids enabler-only fail after pathfinder 400).
 */
export async function googleAuthWithRole({ idToken, mode, role, dateOfBirth, remember }) {
  const data = { token: idToken, remember: Boolean(remember) };
  if (dateOfBirth) data.date_of_birth = dateOfBirth;
  if (mode === "signup") {
    if (role === "enabler") {
      return auth.googleEnabler(data);
    }
    return auth.googlePathfinder(data);
  }
  const preferred = role === "enabler" ? "enabler" : "pathfinder";
  const order =
    preferred === "enabler"
      ? [() => auth.googleEnabler(data), () => auth.googlePathfinder(data)]
      : [() => auth.googlePathfinder(data), () => auth.googleEnabler(data)];
  let lastErr;
  for (const call of order) {
    try {
      return await call();
    } catch (err) {
      lastErr = err;
      // A missing birthday means this Google email has no account yet. Trying the
      // other role would only repeat the same 400.
      if (err.body && err.body.date_of_birth) throw err;
      if (err.status !== 400 && err.status !== 404) throw err;
    }
  }
  throw lastErr || new Error("Google sign-in failed");
}

// --- Bookmarks ---

export const bookmark = {
  opportunitiesSavedList(params = {}) {
    const query = new URLSearchParams(params).toString();
    return request("GET", `/bookmark/opportunities/saved/${query ? `?${query}` : ""}`);
  },

  opportunitiesSavedCreate(body) {
    // Backend requires the write-only field `opportunity_id`. Accept either
    // an explicit opportunity_id, a numeric `opportunity`, or an object.
    const oid = body.opportunity_id
      ?? (typeof body.opportunity === "object" ? body.opportunity?.id : body.opportunity);
    return request("POST", "/bookmark/opportunities/saved/", {
      data: oid != null ? { opportunity_id: Number(oid) } : {},
    });
  },

  /** Pathfinder: remove a saved opportunity by opportunity id. */
  opportunitiesSavedDelete(opportunityId) {
    return request("DELETE", `/bookmark/opportunities/saved/${opportunityId}/`);
  },

  /** Enabler: list saved pathfinder bookmarks. GET /api/bookmark/applicants/saved/ */
  applicantsSavedList(params = {}) {
    const query = new URLSearchParams(params).toString();
    return request("GET", `/bookmark/applicants/saved/${query ? `?${query}` : ""}`);
  },

  /** Enabler: bookmark a pathfinder (e.g. applicant). POST /api/bookmark/applicants/saved/ */
  applicantsSavedCreate(body) {
    // Backend requires the write-only `pathfinder_id` (the pathfinder's USER id).
    const pid = body.pathfinder_id ?? body.pathfinder;
    return request("POST", "/bookmark/applicants/saved/", {
      data: pid != null ? { pathfinder_id: Number(pid) } : {},
    });
  },

  /** Enabler: remove saved bookmark by pathfinder id. DELETE /api/bookmark/applicants/saved/{pathfinder_id}/ */
  applicantsSavedDelete(pathfinderId) {
    return request("DELETE", `/bookmark/applicants/saved/${pathfinderId}/`);
  },

  /** Pathfinder: bookmark an enabler. POST /api/bookmark/enablers/saved/ */
  enablersSavedCreate(body) {
    // Backend requires the write-only `enabler_id` (the enabler's USER id).
    const eid = body.enabler_id ?? body.enabler;
    return request("POST", "/bookmark/enablers/saved/", {
      data: eid != null ? { enabler_id: Number(eid) } : {},
    });
  },

  /** Pathfinder: list bookmarked enablers. GET /api/bookmark/enablers/saved/ */
  enablersSavedList(params = {}) {
    const query = new URLSearchParams(params).toString();
    return request("GET", `/bookmark/enablers/saved/${query ? `?${query}` : ""}`);
  },

  /** Pathfinder: remove an enabler bookmark. DELETE /api/bookmark/enablers/saved/{enabler_id}/ */
  enablersSavedDelete(enablerId) {
    return request("DELETE", `/bookmark/enablers/saved/${enablerId}/`);
  },
};

/** Alias for backward compatibility: use bookmark (singular) or bookmarks. */
export const bookmarks = bookmark;

// --- Notifications ---

export async function collectPaged(fetchPage, maxPages = 10) {
  const rows = [];
  for (let page = 1; page <= maxPages; page += 1) {
    const data = await fetchPage(page);
    const batch = Array.isArray(data) ? data : (data?.results || []);
    rows.push(...batch);
    if (Array.isArray(data) || !data?.next || batch.length === 0) break;
  }
  return rows;
}

export const notifications = {
  list(params = {}) {
    const query = new URLSearchParams(params).toString();
    return request("GET", `/notify/notifications/${query ? `?${query}` : ""}`);
  },

  unreadCount() {
    return request("GET", "/notify/notifications/unread-count/");
  },

  create(body) {
    return request("POST", "/notify/notifications/", { data: body });
  },

  markRead(notificationId) {
    return request("POST", `/notify/notifications/${notificationId}/mark-read/`);
  },

  markAllRead() {
    return request("POST", "/notify/notifications/mark-all-read/");
  },
};

// --- Profile ---

export const profile = {
  enablerGet() {
    return request("GET", "/profile/enablerprofile/");
  },

  /**
   * Fetch enabler profile by user ID (for public org/profile view).
   *
   * Pathfinders use this when viewing an organization; API now exposes
   * `/profile/enablerprofile/user/{user_id}/` which looks up the enabler
   * record associated with the given user identifier.
   */
  enablerGetById(userId) {
    return request("GET", `/profile/enablerprofile/user/${userId}/`);
  },


  enablerCreate(body) {
    return request("PATCH", "/profile/enablerprofile/", { data: body });
  },

  enablerUpdate(body) {
    return request("PUT", "/profile/enablerprofile/", { data: body });
  },

  enablerPatch(body) {
    return request("PATCH", "/profile/enablerprofile/", { data: body });
  },

  pathfinderGet() {
    return request("GET", "/profile/pathfinderprofile/");
  },

  /** Public pathfinder by Django user id: GET /profile/pathfinderprofile/user/<user_id>/ */
  pathfinderGetById(userId) {
    return request("GET", `/profile/pathfinderprofile/user/${userId}/`);
  },

  /**
   * Volunteer list for a verified enabler. Contact details are not included.
   * GET /profile/pathfinderprofile/directory/
   */
  pathfinderDirectory(params = {}) {
    const query = new URLSearchParams(params).toString();
    return request("GET", `/profile/pathfinderprofile/directory/${query ? `?${query}` : ""}`);
  },

  pathfinderCreate(body) {
    return request("PATCH", "/profile/pathfinderprofile/", { data: body });
  },

  pathfinderUpdate(body) {
    return request("PUT", "/profile/pathfinderprofile/", { data: body });
  },

  pathfinderPatch(body) {
    return request("PATCH", "/profile/pathfinderprofile/", { data: body });
  },

  pictureGet() {
    return request("GET", "/profile/profile/picture/");
  },

  picturePatch(formData) {
    return request("PATCH", "/profile/profile/picture/", {
      body: formData,
      headers: {},
    });
  },

  /** Government Credentials / Documents: GET list, POST upload (multipart: document_name, document). */
  credentialsList(params = {}) {
    const query = new URLSearchParams(params).toString();
    return request("GET", `/profile/credentials/${query ? `?${query}` : ""}`);
  },

  credentialsListAll() {
    return collectPaged((page) =>
      request("GET", `/profile/credentials/?page=${page}&page_size=50`)
    );
  },

  credentialsCreate(formData) {
    return request("POST", "/profile/credentials/", {
      body: formData,
      headers: {},
    });
  },

  credentialsGet(id) {
    return request("GET", `/profile/credentials/${id}/`);
  },

  credentialsPut(id, body) {
    return request("PUT", `/profile/credentials/${id}/`, { data: body });
  },

  credentialsPatch(id, body) {
    if (body instanceof FormData) {
      return request("PATCH", `/profile/credentials/${id}/`, { body, headers: {} });
    }
    return request("PATCH", `/profile/credentials/${id}/`, { data: body });
  },

  credentialsDelete(id) {
    return request("DELETE", `/profile/credentials/${id}/`);
  },

  socialLinksList() {
    return request("GET", "/profile/social-links/");
  },

  socialLinksCreate(body) {
    return request("POST", "/profile/social-links/", { data: body });
  },

  socialLinksGet(id) {
    return request("GET", `/profile/social-links/${id}/`);
  },

  socialLinksPut(id, body) {
    return request("PUT", `/profile/social-links/${id}/`, { data: body });
  },

  socialLinksPatch(id, body) {
    return request("PATCH", `/profile/social-links/${id}/`, { data: body });
  },

  socialLinksDelete(id) {
    return request("DELETE", `/profile/social-links/${id}/`);
  },
};

// --- Waitlist ---

export const waitlist = {
  create(body) {
    return request("POST", "/waitlist/", { data: { email: body.email, name: body.name || "" } });
  },

  stats() {
    return request("GET", "/waitlist/stats/");
  },
};

// --- Applications ---
// Spec: POST /api/applications/ supports two options:
//   Option A — JSON with existing credential: { opportunity, cover_letter, profile_resume }
//   Option B — multipart/form-data with file: form-data with opportunity, cover_letter, resume (File)

export const applications = {
  /**
   * List my applications.
   * Pathfinder: returns all applications they submitted
   * Enabler: returns all applications received for their opportunities
   */
  list(params = {}) {
    const query = new URLSearchParams(params).toString();
    return request("GET", `/applications/${query ? `?${query}` : ""}`);
  },

  /**
   * Submit an application (Pathfinder only).
   *
   * Supports two options:
   * Option A — Existing credential as resume:
   *   { opportunity: 1, cover_letter: "...", profile_resume: 3 }
   *
   * Option B — File upload (multipart/form-data):
   *   FormData with: opportunity, cover_letter, resume (File object)
   */
  create(body) {
    // If body is FormData (file upload), pass directly
    if (body instanceof FormData) {
      return request("POST", "/applications/", {
        body: body,
        headers: {},
      });
    }

    // Otherwise, JSON with optional profile_resume or cover_letter
    const data = {};
    if (body.opportunity != null) data.opportunity = body.opportunity;
    if (body.cover_letter) data.cover_letter = body.cover_letter;
    if (body.profile_resume != null) data.profile_resume = body.profile_resume;

    return request("POST", "/applications/", { data });
  },

  get(id) {
    return request("GET", `/applications/${id}/`);
  },

  update(id, body) {
    return request("PUT", `/applications/${id}/`, { data: body });
  },

  patch(id, body) {
    return request("PATCH", `/applications/${id}/`, { data: body });
  },

  /**
   * Withdraw an application (Pathfinder only).
   * Only possible if status is still "pending".
   * DELETE /api/applications/<id>/
   */
  withdraw(id) {
    return request("DELETE", `/applications/${id}/`);
  },

  /**
   * Accept or reject an application (Enabler only).
   * PATCH /api/applications/<id>/change_status/ with { status: "accepted" | "rejected" }
   */
  updateStatus(id, body) {
    return request("PATCH", `/applications/${id}/change_status/`, { data: body });
  },

  /**
   * @deprecated Use opportunities.getApplicant — same endpoint, kept for imports that still use applications.
   */
  getApplicantProfile(opportunityId, applicantId) {
    return request(
      "GET",
      `/opportunities/${opportunityId}/applicants/${applicantId}/`
    );
  },
};

// --- Opportunities ---
// Spec endpoints:
// 1. GET /api/opportunities/?opportunity_type=...&is_open=...&search=...&page=...&page_size=... — Browse all (public)
// 2. GET /api/opportunities/<id>/ — View single opportunity (public)
// 3. POST /api/opportunities/ — Post opportunity (Enabler only)
// 4. PATCH /api/opportunities/<id>/ — Edit opportunity (Enabler only, within 12 hours)
// 5. DELETE /api/opportunities/<id>/ — Delete opportunity (Enabler only)
// 6. GET /api/opportunities/mine/ — My posted opportunities (Enabler only)
// 7. GET /api/opportunities/<id>/applicants/ — List applicants for opportunity (Enabler only)
// 8. GET /api/opportunities/<id>/applicants/<applicant_id>/ — View applicant's full profile (Enabler only)

export const opportunities = {
  /**
   * Browse all opportunities (public endpoint, no auth required).
   * Supports query params:
   *   - opportunity_type: 'job', 'internship', 'volunteering'
   *   - is_open: true/false
   *   - search: search title and description
   *   - page: page number
   *   - page_size: items per page (max 100)
   */
  list(params = {}) {
    const query = new URLSearchParams(params).toString();
    // Public browse endpoint — guests can list opportunities without a token.
    return request("GET", `/opportunities/${query ? `?${query}` : ""}`, { public: true });
  },

  /**
   * Post an opportunity (Enabler only).
   * Required fields in body: title, opportunity_type, description, link
   * link must start with https://
   */
  create(body) {
    return request("POST", "/opportunities/", { data: body });
  },

  /**
   * Get my posted opportunities (Enabler only).
   * GET /api/opportunities/mine/
   */
  mine(params = {}) {
    const query = new URLSearchParams(params).toString();
    return request("GET", `/opportunities/mine/${query ? `?${query}` : ""}`);
  },

  /**
   * View single opportunity (public endpoint, no auth required).
   */
  get(id) {
    return request("GET", `/opportunities/${id}/`, { public: true });
  },

  /**
   * Update opportunity (Enabler only, within 12 hours of posting).
   */
  update(id, body) {
    return request("PUT", `/opportunities/${id}/`, { data: body });
  },

  /**
   * Patch opportunity (Enabler only, within 12 hours of posting).
   * Include only fields to update.
   */
  patch(id, body) {
    return request("PATCH", `/opportunities/${id}/`, { data: body });
  },

  /**
   * Delete opportunity (Enabler only).
   * If no applicants: response 204 No Content
   * If has applicants: response 200 with message, opportunity closed instead
   */
  delete(id) {
    return request("DELETE", `/opportunities/${id}/`);
  },

  /**
   * List all applicants for an opportunity (Enabler only, must be creator).
   * GET /api/opportunities/<id>/applicants/
   * Returns array of applicant objects with status, cover_letter, applied_at, resume
   */
  applicantsList(opportunityId, params = {}) {
    const query = new URLSearchParams(params).toString();
    return request("GET", `/opportunities/${opportunityId}/applicants/${query ? `?${query}` : ""}`);
  },

  /**
   * View an applicant's full profile (Enabler only, must be opportunity creator).
   * GET /api/opportunities/<id>/applicants/<applicant_id>/
   * Returns full pathfinder profile including skills, education, certifications, credentials
   */
  getApplicant(opportunityId, applicantId) {
    return request("GET", `/opportunities/${opportunityId}/applicants/${applicantId}/`);
  },
};

// --- Engagements & Credentials ---

export const engagements = {
  // Common
  list(params = {}) {
    const query = new URLSearchParams(params).toString();
    return request("GET", `/engagements/engagements/${query ? `?${query}` : ""}`);
  },
  get(id) {
    return request("GET", `/engagements/engagements/${id}/`);
  },

  // Pathfinder specific
  requestAttestation(id) {
    return request("POST", `/engagements/engagements/${id}/request_attestation/`);
  },
  generateCertificate(id) {
    return request("POST", `/engagements/engagements/${id}/generate_certificate/`);
  },

  // Enabler specific
  pendingAttestations() {
    return request("GET", "/engagements/engagements/pending_attestations/");
  },
  record(body) {
    return request("POST", "/engagements/engagements/record/", { data: body });
  },
  attest(id, notes = "") {
    return request("POST", `/engagements/engagements/${id}/attest/`, { data: { attestation_notes: notes } });
  },
  dispute(id, reason) {
    return request("POST", `/engagements/engagements/${id}/dispute/`, { data: { dispute_reason: reason } });
  },

  // Tasks
  listTasks(engagementId) {
    return request("GET", `/engagements/engagements/${engagementId}/tasks/`);
  },
  createTask(engagementId, body) {
    return request("POST", `/engagements/engagements/${engagementId}/tasks/`, { data: body });
  },
  deleteTask(engagementId, taskId) {
    return request("DELETE", `/engagements/engagements/${engagementId}/tasks/${taskId}/`);
  },

  // Public Verify
  verifyCertificate(certificateId) {
    return request("GET", `/engagements/verify/${certificateId}/`, { public: true });
  },
  getCertificatePdfUrl(certificateId) {
    return request("GET", `/engagements/verify/${certificateId}/pdf/`, { public: true });
  }
};

// --- Organizations (Tiered Trust / Verification Layer) ---

export const organization = {
  /** Create a new organization — starts at tier_3 / active immediately. */
  create(body) {
    return request("POST", "/organizations/", { data: body });
  },

  /** Every organization the current user created or represents. */
  mine() {
    return request("GET", "/organizations/mine/");
  },

  get(id) {
    return request("GET", `/organizations/${id}/`);
  },

  /**
   * Owner only. Core profile fields (name/description/location/country/website),
   * plus `scuml_id` — server-restricted to organization_type: "ngo" (400 otherwise).
   * Tier and registry_type/registry_id still aren't editable here.
   */
  update(id, body) {
    return request("PATCH", `/organizations/${id}/`, { data: body });
  },

  documents: {
    list(orgId) {
      return request("GET", `/organizations/${orgId}/documents/`);
    },

    /** multipart/form-data: document_type + file */
    create(orgId, documentType, file) {
      const fd = new FormData();
      fd.append("document_type", documentType);
      fd.append("file", file);
      return request("POST", `/organizations/${orgId}/documents/`, { body: fd, headers: {} });
    },

    /** Owner only, and only while the document is still pending review. */
    delete(docId) {
      return request("DELETE", `/organizations/documents/${docId}/`);
    },
  },

  socialLinks: {
    list(orgId) {
      return request("GET", `/organizations/${orgId}/social-links/`);
    },

    create(orgId, body) {
      return request("POST", `/organizations/${orgId}/social-links/`, { data: body });
    },

    /** Editing the URL resets activity_verified server-side — intentional, not a bug. */
    update(linkId, body) {
      return request("PATCH", `/organizations/social-links/${linkId}/`, { data: body });
    },

    delete(linkId) {
      return request("DELETE", `/organizations/social-links/${linkId}/`);
    },
  },

  representatives: {
    list(orgId) {
      return request("GET", `/organizations/${orgId}/representatives/`);
    },

    /** Provide work_email or an appointment_letter file (at least one). */
    create(orgId, body) {
      if (body.appointment_letter instanceof File) {
        const fd = new FormData();
        Object.entries(body).forEach(([k, v]) => {
          if (v != null) fd.append(k, v);
        });
        return request("POST", `/organizations/${orgId}/representatives/`, { body: fd, headers: {} });
      }
      return request("POST", `/organizations/${orgId}/representatives/`, { data: body });
    },

    /** The current user's own representative applications, across every organization. */
    mine() {
      return request("GET", "/organizations/representatives/me/");
    },

    /** Org owner only — revokes a representative's attestation rights. */
    delete(orgId, repId) {
      return request("DELETE", `/organizations/${orgId}/representatives/${repId}/`);
    },
  },

  vouches: {
    /** orgId is the applicant being vouched for; fromOrganizationId is the voucher (must be Tier 1, or admin-approved Tier 2). */
    create(orgId, fromOrganizationId, vouchText) {
      return request("POST", `/organizations/${orgId}/vouches/`, {
        data: { from_organization: fromOrganizationId, vouch_text: vouchText },
      });
    },
  },
};

// --- Support & Feedback ---

export const support = {
  feedbackCreate(body) {
    if (body instanceof FormData) {
      return request("POST", "/support/feedback/", { body, headers: {} });
    }
    return request("POST", "/support/feedback/", { data: body });
  },

  feedbackList() {
    return request("GET", "/support/feedback/");
  },

  chatSessionCreate() {
    return request("POST", "/support/chat/sessions/", { data: {} });
  },

  chatSessionGet(id) {
    return request("GET", `/support/chat/sessions/${id}/`);
  },

  chatMessageCreate(sessionId, body) {
    if (body instanceof FormData) {
      return request("POST", `/support/chat/sessions/${sessionId}/messages/`, { body, headers: {} });
    }
    return request("POST", `/support/chat/sessions/${sessionId}/messages/`, { data: body });
  }
};

const apiClient = {
  BASE_URL,
  getAccessToken,
  getRefreshToken,
  setTokens,
  clearTokens,
  setRole,
  getRole,
  request,
  googleAuthWithRole,
  auth,
  bookmark,
  bookmarks: bookmark, // Alias for backward compatibility
  notifications,
  profile,
  waitlist,
  applications,
  opportunities,
  engagements,
  organization,
  support,
};

export default apiClient;

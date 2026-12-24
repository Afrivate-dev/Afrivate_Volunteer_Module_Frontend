export function pathfinderProfileComplete(data) {
  return Boolean(data && String(data.first_name || "").trim() && String(data.last_name || "").trim());
}

export function enablerProfileComplete(data) {
  return Boolean(data && String(data.role || "").trim() && String(data.name || "").trim());
}

export const PROFILE_SETUP_PATHS = [
  "/pathfinder/profile-setup",
  "/enabler/profile-setup",
  "/enabler/registration",
  "/enabler/cac",
  "/enabler/upgrade",
  "/enabler/online-presence",
  "/enabler/online",
  "/enabler/show-work",
  "/enabler/work",
  "/enabler/congratulations",
  "/enabler/submitted",
  "/enabler/verification-status",
  "/org/registration",
  "/org/cac",
  "/org/online-presence",
  "/org/online",
  "/org/show-work",
  "/org/work",
  "/org/congratulations",
  "/org/registration-success",
  "/kyc",
  "/support",
  "/contact-support",
  "/notifications",
  "/set-password",
];

export function isProfileSetupPath(pathname) {
  return PROFILE_SETUP_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

import api, { getApiErrorMessage } from "../../services/api";

/** Same-origin paths we may restore after RequireAuth → login. */
export const RETURN_PATH_ALLOW =
  /^\/(pathf|pathfinder|enabler|volunteer|profile|bookmarks|my-applications|available-opportunities|volunteer-details|opportunity|apply|organization|organisation|verify-otp|set-password|support)(\/|$|\?)/;

/**
 * Store tokens from a successful login response, resolve role from the API,
 * then send the person to their dashboard or an allowed return path.
 */
export async function finishLoginSession({
  data,
  remember,
  refetchUser,
  navigate,
  from,
}) {
  if (!data?.access) {
    return { ok: false, error: "Login failed" };
  }

  api.setTokens(data.access, data.refresh, Boolean(remember));

  // Never trust the Freelancer/Enabler toggle for role — only API or profile probes.
  const normalizedRole = (data.user?.role || data.role || "").toLowerCase();
  if (normalizedRole === "enabler" || normalizedRole === "pathfinder") {
    api.setRole(normalizedRole);
  }

  let role =
    normalizedRole === "enabler" || normalizedRole === "pathfinder"
      ? normalizedRole
      : null;

  if (!role) {
    try {
      const enabler = await api.profile.enablerGet();
      if (enabler && enabler.id != null) {
        api.setRole("enabler");
        role = "enabler";
      }
    } catch (enablerErr) {
      if (enablerErr.status !== 403 && enablerErr.status !== 404) {
        return { ok: false, error: getApiErrorMessage(enablerErr) || "Login failed" };
      }
    }
  }

  if (!role) {
    try {
      const pathfinder = await api.profile.pathfinderGet();
      if (pathfinder && pathfinder.id != null) {
        api.setRole("pathfinder");
        role = "pathfinder";
      }
    } catch (pathfinderErr) {
      const msg = getApiErrorMessage(pathfinderErr) || "Could not load your profile.";
      return {
        ok: false,
        error:
          pathfinderErr.status === 403
            ? msg || "Access denied. This account does not have pathfinder access."
            : msg,
      };
    }
  }

  if (!role) {
    return {
      ok: false,
      error:
        "Signed in, but we could not tell if this account is Volunteer or Organisation. Try again or contact support.",
    };
  }

  await refetchUser();
  const defaultPath = role === "enabler" ? "/enabler/dashboard" : "/pathf";
  const candidate =
    from && typeof from.pathname === "string" && from.pathname.startsWith("/") && !from.pathname.startsWith("//")
      ? `${from.pathname}${from.search || ""}`
      : null;
  const returnPath = candidate && RETURN_PATH_ALLOW.test(from.pathname) ? candidate : null;
  navigate(returnPath || defaultPath, { replace: true });
  return { ok: true };
}

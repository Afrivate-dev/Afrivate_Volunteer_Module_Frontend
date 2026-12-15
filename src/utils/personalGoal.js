const STORAGE_KEY = "afrivate_personal_goal";

export function loadPersonalGoal() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    const target = Number(parsed?.target);
    if (!parsed || typeof parsed.title !== "string" || !parsed.title.trim()) return null;
    if (!Number.isFinite(target) || target <= 0) return null;
    return {
      title: parsed.title.trim(),
      period: typeof parsed.period === "string" ? parsed.period.trim() : "",
      target,
      public: parsed.public === true,
    };
  } catch {
    return null;
  }
}

export function goalFromProfile(profile) {
  const goal = profile?.personal_goal;
  const target = Number(goal?.target);
  if (!goal || typeof goal.title !== "string" || !goal.title.trim()) return loadPersonalGoal();
  if (!Number.isFinite(target) || target <= 0) return loadPersonalGoal();
  return {
    title: goal.title.trim(),
    period: typeof goal.period === "string" ? goal.period.trim() : "",
    target,
    public: goal.public === true,
  };
}

export async function savePersonalGoal(goal) {
  const payload = {
    title: goal.title,
    period: goal.period,
    target: goal.target,
    public: goal.public === true,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  try {
    const { profile } = await import("../services/api");
    await profile.pathfinderPatch({ personal_goal: payload });
    return true;
  } catch (error) {
    console.warn("Could not save the personal goal on the account", error);
    return false;
  }
}

export function describeGoal(goal, verifiedCount) {
  if (!goal) return null;
  const current = Math.min(goal.target, Number(verifiedCount) || 0);
  const remaining = Math.max(0, goal.target - current);
  return {
    ...goal,
    current,
    progress: Math.min(100, Math.round((current / goal.target) * 100)),
    progressText: current >= goal.target
      ? "Milestone completed."
      : `${remaining} more attested engagement${remaining === 1 ? "" : "s"} will complete this goal.`,
  };
}

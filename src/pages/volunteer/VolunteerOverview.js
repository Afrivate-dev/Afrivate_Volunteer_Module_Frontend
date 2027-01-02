import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  Award,
  Clock,
  TrendingUp,
  ArrowRight,
  Check,
} from "lucide-react";
import VolunteerLayout from "../../components/layout/VolunteerLayout";
import { useUser } from "../../context/UserContext";
import { engagements as engagementsApi, profile as profileApi, opportunities as opportunitiesApi, applications as applicationsApi } from "../../services/api";
import { getOrgName, navigateToVolunteerDetails } from "../../utils/opportunityUtils";
import { opportunityMatchText, skillMatchesText } from "../../utils/skillMatch";
import { describeGoal, goalFromProfile, loadPersonalGoal } from "../../utils/personalGoal";
import { collectPaged } from "../../services/api";
import ListSkeleton from "../../components/common/ListSkeleton";

export default function VolunteerOverview() {
  const navigate = useNavigate();
  const { user } = useUser();

  const [stats, setStats] = useState({
    verifiedEngagements: 0,
    credentialsEarned: 0,
    verifiedHours: 0,
    pendingConfirmations: 0,
  });
  const [skillsList, setSkillsList] = useState([]);
  const [timelineItems, setTimelineItems] = useState([]);
  const [pendingItem, setPendingItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [matches, setMatches] = useState([]);
  const [matchesNote, setMatchesNote] = useState("");
  const [loadNote, setLoadNote] = useState("");
  const [storedGoal, setStoredGoal] = useState(() => loadPersonalGoal());
  const [profileReady, setProfileReady] = useState(false);
  const [hasApplied, setHasApplied] = useState(false);

  const firstName =
    user?.first_name ||
    (user?.name ? user.name.split(" ")[0] : "");

  useEffect(() => {
    document.title = "Overview - Volunteer - AfriVate";

    const loadData = async () => {
      setLoading(true);
      try {
        const [engRes, pfRes] = await Promise.allSettled([
          collectPaged((page) => engagementsApi.list({ page, page_size: 50 })),
          profileApi.pathfinderGet(),
        ]);

        const engagementsFailed = engRes.status !== "fulfilled";
        const profileFailed = pfRes.status !== "fulfilled";
        const notes = [];
        if (engagementsFailed) notes.push("Your engagements could not be loaded.");
        if (profileFailed) notes.push("Your profile could not be loaded.");
        setLoadNote(notes.join(" "));

        const engList =
          !engagementsFailed && Array.isArray(engRes.value)
            ? engRes.value
            : [];
        const pfData =
          !profileFailed && pfRes.value ? pfRes.value : null;
        setStoredGoal(goalFromProfile(pfData));
        setProfileReady(Boolean(pfData && (pfData.first_name || pfData.last_name || pfData.title || pfData.about)));

        const verified = engList.filter(
          (e) =>
            e.status?.toLowerCase() === "attested" ||
            e.status?.toLowerCase() === "certified" ||
            e.certificate_id
        );
        const pending = engList.filter(
          (e) =>
            e.status?.toLowerCase().includes("pending") ||
            e.status?.toLowerCase().includes("review") ||
            e.status?.toLowerCase() === "submitted"
        );
        const hoursRecorded = verified.every((e) => {
          const raw = e.hours_contributed;
          return raw != null && raw !== "" && Number.isFinite(Number(raw));
        });
        const hours = hoursRecorded
          ? verified.reduce((sum, e) => sum + Number(e.hours_contributed), 0)
          : null;

        setStats({
          verifiedEngagements: engagementsFailed ? null : verified.length,
          credentialsEarned: engagementsFailed ? null : verified.length,
          verifiedHours: engagementsFailed ? null : hours,
          pendingConfirmations: engagementsFailed ? null : pending.length,
        });

        // Derive real skills from verified engagements and pathfinder profile
        const skillCounts = {};
        verified.forEach((e) => {
          const list = Array.isArray(e.skills) ? e.skills : [];
          list.forEach((s) => {
            const name = typeof s === "string" ? s : s?.name;
            if (name) skillCounts[name] = (skillCounts[name] || 0) + 1;
          });
        });
        if (pfData && Array.isArray(pfData.skills)) {
          pfData.skills.forEach((s) => {
            const name = typeof s === "string" ? s : s?.name;
            if (name && skillCounts[name] == null) skillCounts[name] = 0;
          });
        }
        const derivedSkills = Object.entries(skillCounts).map(([name, count]) => ({
          name,
          count,
          percentage: count === 0 ? 0 : Math.min(100, count * 25),
          attested: count > 0,
        }));
        setSkillsList(derivedSkills.slice(0, 5));

        // Derive chronological timeline items
        const sortedVerified = [...verified].sort((a, b) => {
          const da = new Date(a.end_date || a.created_at || 0);
          const db = new Date(b.end_date || b.created_at || 0);
          return db - da;
        });
        setTimelineItems(sortedVerified);

        // Pending item if any
        if (pending.length > 0) {
          setPendingItem(pending[0]);
        } else {
          setPendingItem(null);
        }

        try {
          const rows = [];
          for (let page = 1; page <= 10; page += 1) {
            const apps = await applicationsApi.list({ page, page_size: 100 });
            const batch = Array.isArray(apps) ? apps : (apps?.results || []);
            rows.push(...batch);
            if (Array.isArray(apps) || !apps?.next || batch.length === 0) break;
          }
          setHasApplied(rows.length > 0);
        } catch (applicationError) {
          console.warn("Could not load applications for the journey checklist", applicationError);
        }

        const skillNames = [];
        if (pfData && Array.isArray(pfData.skills)) {
          pfData.skills.forEach((skill) => {
            const name = typeof skill === "string" ? skill : skill?.name;
            if (name && name.trim().length >= 3) skillNames.push(name.trim());
          });
        }
        if (skillNames.length === 0) {
          setMatches([]);
          setMatchesNote("Add skills to your profile to see opportunities that fit.");
        } else {
          const open = [];
          for (let page = 1; page <= 4; page += 1) {
            const data = await opportunitiesApi.list({ is_open: true, page, page_size: 50 });
            const batch = Array.isArray(data) ? data : (data?.results || []);
            open.push(...batch);
            if (Array.isArray(data) || !data?.next || batch.length === 0) break;
          }
          let appliedIds = new Set();
          let applicationsFailed = false;
          try {
            const rows = [];
            for (let page = 1; page <= 10; page += 1) {
              const apps = await applicationsApi.list({ page, page_size: 100 });
              const batch = Array.isArray(apps) ? apps : (apps?.results || []);
              rows.push(...batch);
              if (Array.isArray(apps) || !apps?.next || batch.length === 0) break;
            }
            appliedIds = new Set(rows.map((row) => String(row.opportunity ?? row.opportunity_id)));
            setHasApplied(rows.length > 0);
          } catch (applicationError) {
            console.warn("Could not load applications for recommendations", applicationError);
            applicationsFailed = true;
          }
          if (applicationsFailed) {
            setMatches([]);
            setMatchesNote("Recommendations are hidden because your applications could not be loaded.");
          } else {
          const ranked = open
            .map((opp) => {
              const text = opportunityMatchText(opp);
              const score = skillNames.reduce((sum, skill) => sum + (skillMatchesText(skill, text) ? 5 : 0), 0);
              return { opp, score };
            })
            .filter((row) => row.score > 0 && !appliedIds.has(String(row.opp.id)))
            .sort((a, b) => b.score - a.score)
            .slice(0, 4);
          setMatches(ranked);
          setMatchesNote(ranked.length ? "" : "None of the open opportunities match your skills yet.");
          }
        }
      } catch (e) {
        console.warn("Failed to load volunteer data", e);
        setMatches([]);
        setMatchesNote("Recommendations could not be loaded.");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const goal = describeGoal(storedGoal, stats.verifiedEngagements);

  return (
    <VolunteerLayout activeItem="Over View">
      {/* ══════════════════════════════════════════════════════
          PAGE HEADER
      ══════════════════════════════════════════════════════ */}
      <div className="mb-6">
        <span className="text-xs font-semibold text-gray-500 block mb-1">
          Overview
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
          {`${new Date().getHours() < 12 ? "Good morning" : new Date().getHours() < 17 ? "Good afternoon" : "Good evening"}${firstName ? `, ${firstName}` : ""}`}
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Track your progress, verified hours, and next steps. Use Home to browse open roles.
        </p>
        {loadNote && (
          <p className="text-sm text-amber-900 bg-amber-50 border border-amber-100 rounded-xl px-4 py-3 mt-4">{loadNote}</p>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm mb-6">
        <h2 className="text-base font-bold text-gray-900 mb-3">Your volunteering journey</h2>
        {loading ? (
          <ListSkeleton rows={2} />
        ) : (
          <ul className="space-y-2 text-sm">
            {(() => {
              const steps = [
                { done: profileReady, label: "Complete your volunteer profile", to: "/pathfinder/profile-setup" },
                { done: hasApplied, label: "Apply to an opportunity", to: "/volunteer/home" },
                { done: (stats.verifiedEngagements || 0) > 0 || (stats.pendingConfirmations || 0) > 0, label: "Complete an engagement", to: "/volunteer/engagements" },
                { done: (stats.verifiedEngagements || 0) > 0, label: "Get an organisation attestation", to: "/volunteer/credentials" },
              ];
              const nextIndex = steps.findIndex((item) => !item.done);
              return steps.map((item, index) => (
              <li key={item.label} className="flex items-center justify-between gap-3">
                <span className={item.done ? "text-gray-500" : "text-gray-900 font-medium"}>
                  {item.done ? "Done: " : index === nextIndex ? "Next: " : ""}{item.label}
                </span>
                {!item.done ? (
                  <button type="button" onClick={() => navigate(item.to)} className="text-xs font-semibold text-[#843A7F] hover:underline">
                    Open
                  </button>
                ) : null}
              </li>
              ));
            })()}
          </ul>
        )}
      </div>

      {/* ══════════════════════════════════════════════════════
          4 STAT METRIC CARDS (2x2 on Mobile, 4 Cols on Desktop)
      ══════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-7">
        {/* Card 1: Verified engagements */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-gray-500">
              Verified engagements
            </span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-[#843A7F] flex items-center justify-center">
              <Users size={16} />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-gray-900">
            {loading || stats.verifiedEngagements == null ? "—" : stats.verifiedEngagements}
          </p>
          <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 mt-2">
            <TrendingUp size={13} />
            <span>Active contributions</span>
          </div>
        </div>

        {/* Card 2: Credentials earned */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-gray-500">
              Credentials earned
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Award size={16} />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-gray-900">
            {loading || stats.credentialsEarned == null ? "—" : stats.credentialsEarned}
          </p>
          <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 mt-2">
            <TrendingUp size={13} />
            <span>Verified credentials</span>
          </div>
        </div>

        {/* Card 3: Verified hours */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-gray-500">
              Verified hours
            </span>
            <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
              <Clock size={16} />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-gray-900">
            {loading || stats.verifiedHours == null ? "—" : stats.verifiedHours}
          </p>
          <div className="flex items-center gap-1 text-[11px] font-semibold text-teal-600 mt-2">
            <span>Organisation attested</span>
          </div>
        </div>

        {/* Card 4: Pending Confirmations */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-gray-500">
              Pending confirmations
            </span>
            <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
              <Clock size={16} />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-gray-900">
            {loading || stats.pendingConfirmations == null ? "—" : stats.pendingConfirmations}
          </p>
          <div className="flex items-center gap-1 text-[11px] font-semibold text-amber-600 mt-2">
            <span>Awaiting organisation review</span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm mb-6">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-base font-bold text-gray-900 tracking-tight">Opportunities for you</h2>
          <button
            type="button"
            onClick={() => navigate("/volunteer/home")}
            className="text-xs font-semibold text-[#843A7F] hover:underline"
          >
            Browse all
          </button>
        </div>
        <p className="text-xs text-gray-400 mb-4">Matched from the skills on your profile and open opportunities.</p>
        {loading ? (
          <ListSkeleton rows={2} />
        ) : matches.length === 0 ? (
          <p className="text-xs text-gray-500">{matchesNote}</p>
        ) : (
          <div className="space-y-3">
            {matches.map(({ opp, score }) => (
              <div key={opp.id} className="flex items-center justify-between gap-3 border border-gray-100 rounded-xl p-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{opp.title}</p>
                  <p className="text-[11px] text-gray-400 truncate">{getOrgName(opp)} · Score {score}</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigateToVolunteerDetails(navigate, opp.id)}
                  className="shrink-0 text-xs font-semibold text-white bg-[#843A7F] px-3 py-2 rounded-lg"
                >
                  View
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════════════════════
          MAIN CONTENT GRID (2 COLUMNS: LEFT 7, RIGHT 5)
      ══════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Skills Profile & Personal Goal */}
        <div className="lg:col-span-7 space-y-6">
          {/* Card: Your skills profile */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-base font-bold text-gray-900 tracking-tight">
                Your skills profile
              </h2>
              <button
                onClick={() => navigate("/volunteer/skills-portfolio")}
                className="text-xs font-semibold text-teal-700 hover:text-teal-800 flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>Open portfolio</span>
                <ArrowRight size={13} />
              </button>
            </div>
            <p className="text-xs text-gray-400 mb-6">
              Supported by attested engagements
            </p>

            {loading ? (
              <ListSkeleton rows={2} />
            ) : skillsList.length === 0 ? (
              <div className="py-8 text-center bg-gray-50/50 rounded-xl border border-dashed border-gray-200">
                <p className="text-xs font-semibold text-gray-700">
                  No skills documented yet
                </p>
                <p className="text-[11px] text-gray-400 mt-1 max-w-xs mx-auto">
                  Skills will appear here as organisations attest your contributions.
                </p>
                <button
                  onClick={() => navigate("/volunteer/home")}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#843A7F] hover:underline"
                >
                  <span>Explore opportunities</span>
                  <ArrowRight size={12} />
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {skillsList.map((skill, idx) => (
                  <div key={idx}>
                    <div className="flex justify-between text-xs font-medium text-gray-700 mb-1.5">
                      <span className="w-36 truncate">{skill.name}</span>
                      <div className="flex-1 mx-4 flex items-center">
                        <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-[#0B7B69] h-full rounded-full transition-all duration-300"
                            style={{ width: `${skill.percentage}%` }}
                          />
                        </div>
                      </div>
                      <span className="text-gray-400 text-[11px] shrink-0">
                        {skill.count === 0 ? "Not yet attested" : `${skill.count} ${skill.count === 1 ? "engagement" : "engagements"}`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Mobile Open Portfolio Button */}
            <button
              onClick={() => navigate("/volunteer/skills-portfolio")}
              className="w-full mt-5 py-2.5 border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-50 flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <span>Open portfolio</span>
              <ArrowRight size={13} />
            </button>
          </div>

          {/* Card: Personal goal */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-base font-bold text-gray-900 tracking-tight">
                Personal goal
              </h2>
              {goal && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200/60">
                ● {goal.current} of {goal.target}
              </span>
              )}
            </div>
            <p className="text-xs text-gray-400 mb-4">
              {goal
                ? `Private · ${goal.period || "Period not recorded"}`
                : "Private until you choose to share a goal."}
            </p>

            {goal ? (
            <div className="bg-white border border-gray-100 rounded-xl p-4 mb-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0 mt-0.5">
                  <Award size={18} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-xs sm:text-sm font-bold text-gray-900 leading-snug">
                    {goal.title}
                  </h3>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    {goal.progressText}
                  </p>

                  <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden mt-3 mb-2">
                    <div
                      className="bg-[#0B7B69] h-full rounded-full transition-all duration-300"
                      style={{ width: `${goal.progress}%` }}
                    />
                  </div>

                  <button
                    onClick={() => navigate("/volunteer/achievements")}
                    className="w-full mt-3 py-2 border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-50 flex items-center justify-center transition cursor-pointer"
                  >
                    View goals and achievements
                  </button>
                </div>
              </div>
            </div>
            ) : (
              <button
                type="button"
                onClick={() => navigate("/volunteer/achievements")}
                className="w-full mb-4 py-2.5 border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-50 transition cursor-pointer"
              >
                Set a personal goal
              </button>
            )}

            {/* Disclaimer yellow box */}
            <div className="bg-[#FFFBEB] rounded-xl p-3 border border-amber-200/50 text-[11px] text-amber-800 leading-relaxed font-medium">
              <span className="font-bold">Goals are private by default.</span>
              <br />
              Goals never affect credential validity or verification status.
            </div>
          </div>

          {/* Pending notification item (only rendered when there is a real pending engagement) */}
          {pendingItem && (
            <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-amber-50 text-amber-800 font-bold text-xs flex items-center justify-center shrink-0">
                  {pendingItem.organization_name
                    ? pendingItem.organization_name.slice(0, 2).toUpperCase()
                    : "—"}
                </div>
                <div className="truncate">
                  <p className="text-xs font-semibold text-gray-900 truncate">
                    {pendingItem.title || pendingItem.role || "Untitled engagement"} is awaiting confirmation
                  </p>
                  <p className="text-[11px] text-gray-400 truncate mt-0.5">
                    {pendingItem.organization_name || "Organisation not named"} · {pendingItem.hours_contributed == null || pendingItem.hours_contributed === "" ? "Hours not recorded" : `${pendingItem.hours_contributed} recorded hours`}
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200/60 shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                Not verified experience
              </span>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Verified experience timeline */}
        <div className="lg:col-span-5">
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-base font-bold text-gray-900 tracking-tight">
                Verified experience timeline
              </h2>
              <button
                onClick={() => navigate("/volunteer/engagements")}
                className="text-xs font-semibold text-teal-700 hover:text-teal-800 flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>View all</span>
                <ArrowRight size={13} />
              </button>
            </div>
            <p className="text-xs text-gray-400 mb-6">
              Chronological record of organisation-attested contributions
            </p>

            {loading ? (
              <ListSkeleton rows={2} />
            ) : timelineItems.length === 0 ? (
              <div className="py-10 text-center bg-gray-50/50 rounded-xl border border-dashed border-gray-200">
                <p className="text-xs font-semibold text-gray-700">
                  No verified experience yet
                </p>
                <p className="text-[11px] text-gray-400 mt-1 max-w-xs mx-auto">
                  Once an organisation attests your completed engagement, your timeline will appear here.
                </p>
                <button
                  onClick={() => navigate("/volunteer/home")}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#843A7F] hover:underline"
                >
                  <span>Find an opportunity</span>
                  <ArrowRight size={12} />
                </button>
              </div>
            ) : (
              /* Timeline wrapper with line */
              <div className="relative pl-7 space-y-7 before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-gray-100">
                {timelineItems.slice(0, 3).map((item, idx) => {
                  const rawDate = item.end_date || item.created_at;
                  const formattedDate = rawDate
                    ? new Date(rawDate).toLocaleDateString("en-GB", {
                        month: "short",
                        year: "numeric",
                      }).toUpperCase()
                    : "DATE NOT RECORDED";

                  return (
                    <div key={item.id || idx} className="relative">
                      {/* Dot */}
                      <div className="absolute -left-7 top-0.5 w-6 h-6 rounded-full bg-teal-50 text-teal-600 flex items-center justify-center shadow-xs border border-teal-100">
                        <Check size={13} strokeWidth={3} />
                      </div>

                      <div>
                        <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                            {formattedDate}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                            <span className="w-1 h-1 rounded-full bg-emerald-500" />
                            Verified experience
                          </span>
                        </div>

                        <h3 className="text-sm font-bold text-gray-900 leading-tight">
                          {item.title || item.role || "Untitled engagement"}
                        </h3>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {item.role || "Role not recorded"} · {item.organization_name || "Organisation not named"}
                        </p>

                        <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                          {Array.isArray(item.skills) &&
                            item.skills.slice(0, 2).map((sk, sIdx) => (
                              <span
                                key={sIdx}
                                className="px-2 py-0.5 rounded-md text-[10px] bg-gray-50 text-gray-600 border border-gray-200/60 font-medium"
                              >
                                {typeof sk === "string" ? sk : sk?.name}
                              </span>
                            ))}
                          {item.hours_contributed && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] bg-gray-50 text-gray-600 border border-gray-200/60 font-medium">
                              {item.hours_contributed} verified hours
                            </span>
                          )}
                        </div>

                        <div className="mt-3">
                          <button
                            onClick={() => navigate(item.certificate_id ? `/verify/${item.certificate_id}` : "/volunteer/credentials")}
                            className="border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-semibold px-3 py-1.5 rounded-xl transition shadow-2xs cursor-pointer"
                          >
                            View credential
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </VolunteerLayout>
  );
}

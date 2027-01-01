import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Users,
  Package,
  Clock,
  Shield,
  FileCheck,
  CheckCircle2,
  Bell,
} from "lucide-react";
import OrganizationLayout from "../../components/layout/OrganizationLayout";
import { useUser } from "../../context/UserContext";
import {
  organization,
  opportunities,
  applications,
  engagements,
  notifications,
  collectPaged,
} from "../../services/api";
import CreateEngagementModal from "../../components/enabler/CreateEngagementModal";
import { describeApplicationStatus, describeEngagementStatus } from "../../utils/engagementStatus";
import { volunteerDisplayName, volunteerDisplayNameOrUnknown } from "../../utils/volunteerName";
import ListSkeleton from "../../components/common/ListSkeleton";

const BRAND_PURPLE = "#843A7F";

function activityWhen(value) {
  if (!value) return "—";
  const then = new Date(value);
  if (Number.isNaN(then.getTime())) return "—";
  return then.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export default function EnablerDashboard() {
  const navigate = useNavigate();
  const openActivity = (row) => {
    if (row.kind === "engagement" && row.id != null) {
      navigate(`/enabler/engagement/${row.id}`);
      return;
    }
    if (row.kind === "application" && row.opportunityId != null) {
      navigate(`/enabler/applicants/${row.opportunityId}`);
    }
  };
  const { user } = useUser();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadNote, setLoadNote] = useState("");
  const [engagementsNote, setEngagementsNote] = useState("");
  const [activityNote, setActivityNote] = useState("");
  const [orgLoadFailed, setOrgLoadFailed] = useState(false);

  // Real backend states
  const [org, setOrg] = useState(null);
  const [metrics, setMetrics] = useState({
    totalEngagements: null,
    activeVolunteers: null,
    credentialsIssued: null,
    pendingConfirmations: null,
  });
  const [refreshKey, setRefreshKey] = useState(0);
  const [recentEngagements, setRecentEngagements] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);

  useEffect(() => {
    document.title = "Overview - Organisation - AfriVate";
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadDashboardData = async () => {
      setLoading(true);
      try {
        const [orgsRes, oppsRes, appsRes, engsRes, pendingAttsRes, notifsRes] =
          await Promise.allSettled([
            organization.mine(),
            collectPaged((page) => opportunities.mine({ page, page_size: 50 })),
            collectPaged((page) => applications.list({ page, page_size: 50 })),
            collectPaged((page) => engagements.list({ page, page_size: 50 })),
            engagements.pendingAttestations(),
            collectPaged((page) => notifications.list({ page, page_size: 50 })),
          ]);

        if (!isMounted) return;

        const orgFailed = orgsRes.status !== "fulfilled";
        const oppsFailed = oppsRes.status !== "fulfilled";
        const appsFailed = appsRes.status !== "fulfilled";
        const engsFailed = engsRes.status !== "fulfilled";
        const pendingFailed = pendingAttsRes.status !== "fulfilled";
        const notifsFailed = notifsRes.status !== "fulfilled";

        // 1. Organisation
        const orgList = !orgFailed && Array.isArray(orgsRes.value) ? orgsRes.value : [];
        const currentOrg = orgList[0] || null;
        setOrg(currentOrg);
        setOrgLoadFailed(orgFailed);

        // 2. Counts & collections
        const apps = !appsFailed && Array.isArray(appsRes.value) ? appsRes.value : [];
        const engs = !engsFailed && Array.isArray(engsRes.value) ? engsRes.value : [];
        const pendingAtts = !pendingFailed && Array.isArray(pendingAttsRes.value) ? pendingAttsRes.value : [];
        const notifs = !notifsFailed && Array.isArray(notifsRes.value)
          ? notifsRes.value
          : !notifsFailed && Array.isArray(notifsRes.value?.results)
          ? notifsRes.value.results
          : [];

        const notes = [];
        if (orgFailed) notes.push("Your organisation could not be loaded.");
        if (oppsFailed || engsFailed) notes.push("Engagement counts could not be loaded.");
        if (appsFailed) notes.push("Volunteer applications could not be loaded.");
        if (pendingFailed) notes.push("Pending confirmations could not be loaded.");
        if (notifsFailed) notes.push("Recent activity could not be loaded.");
        setLoadNote(notes.join(" "));

        // Compute metrics from unique engagement records, not posted roles.
        const uniqueEngagements = [];
        const seenEngagementIds = new Set();
        engs.forEach((engagement) => {
          const key = String(engagement.id);
          if (seenEngagementIds.has(key)) return;
          seenEngagementIds.add(key);
          uniqueEngagements.push(engagement);
        });
        const totalEngagementsCount = uniqueEngagements.length;
        const volunteerIds = new Set(
          [
            ...uniqueEngagements.map((engagement) => engagement.volunteer || engagement.pathfinder),
            ...apps
              .filter((application) => application.status === "accepted")
              .map((application) => application.user || application.applicant_id),
          ]
            .filter(Boolean)
            .map(String)
        );
        const activeVolunteersCount = volunteerIds.size;
        const credentialsIssuedCount = uniqueEngagements.filter(
          (e) => e.status === "attested" || e.certificate_id
        ).length;
        const pendingConfirmationsCount =
          pendingAtts.length +
          apps.filter((a) => a.status === "pending" || a.status === "submitted").length;

        setMetrics({
          totalEngagements: oppsFailed || engsFailed ? null : totalEngagementsCount,
          activeVolunteers: appsFailed || engsFailed ? null : activeVolunteersCount,
          credentialsIssued: engsFailed ? null : credentialsIssuedCount,
          pendingConfirmations: pendingFailed || appsFailed ? null : pendingConfirmationsCount,
        });

        // 3. Format recent engagements list
        const formattedList = [];

        // Add pending attestations first (highest priority)
        pendingAtts.forEach((record) => {
          const named = volunteerDisplayName(record);
          const vName = volunteerDisplayNameOrUnknown(record);
          const initials = named
            ? named.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase() || "—"
            : "—";
          formattedList.push({
            id: record.id,
            kind: "engagement",
            name: vName,
            initials,
            email: record.volunteer_email || "",
            avatarBg: "bg-teal-100 text-teal-800",
            engagement: record.role_title || "Untitled engagement",
            status: "Awaiting review",
            statusCls: "bg-amber-50 text-amber-700 border-amber-200/60",
            dotCls: "bg-amber-500",
            updated: "Requires review",
            timeAgo: record.updated_at || record.created_at || "",
          });
        });

        // Add other engagements
        uniqueEngagements.forEach((e) => {
          if (formattedList.some((item) => String(item.id) === String(e.id))) return;
          const named = volunteerDisplayName(e);
          const vName = volunteerDisplayNameOrUnknown(e);
          const initials = named
            ? named.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase() || "—"
            : "—";

          const described = describeEngagementStatus(e.status, e.certificate_id);
          formattedList.push({
            id: e.id,
            kind: "engagement",
            name: vName,
            initials,
            email: e.volunteer_email || "",
            avatarBg: described.tone === "blue" ? "bg-amber-100 text-amber-800" : "bg-purple-100 text-purple-800",
            engagement: e.role_title || "Untitled engagement",
            status: described.text,
            statusCls: described.statusCls,
            dotCls: described.dotCls,
            updated: e.updated_at || e.created_at || "",
            timeAgo: e.updated_at || e.created_at || "",
          });
        });

        // Add applicant activities if list has few items. Skip accepted
        // applications that already have an engagement row.
        apps.slice(0, 5).forEach((app) => {
          if (formattedList.length >= 5) return;
          const alreadyEngaged = uniqueEngagements.some(
            (engagement) =>
              String(engagement.volunteer) === String(app.user || app.applicant_id) &&
              String(engagement.opportunity) === String(app.opportunity)
          );
          if (app.status === "accepted" && alreadyEngaged) return;
          const named = volunteerDisplayName(app);
          const vName = volunteerDisplayNameOrUnknown(app);
          const initials = named
            ? named
            .split(" ")
            .map((n) => n[0])
            .join("")
            .slice(0, 2)
            .toUpperCase() || "—"
            : "—";
          const appStatus = describeApplicationStatus(app.status);
          formattedList.push({
            id: app.id,
            kind: "application",
            opportunityId: app.opportunity,
            name: vName,
            initials,
            email: app.email || app.applicant_email || "",
            avatarBg: "bg-teal-100 text-teal-800",
            engagement: app.opportunity_title || "Untitled application",
            status: appStatus.text,
            statusCls: appStatus.statusCls,
            dotCls: appStatus.dotCls,
            updated: app.applied_at || "",
            timeAgo: app.applied_at || "",
          });
        });

        const recentRows = formattedList.slice(0, 6);
        setRecentEngagements(recentRows);
        const recentSourcesFailed = engsFailed || pendingFailed || appsFailed;
        setEngagementsNote(
          recentSourcesFailed && recentRows.length === 0
            ? "Recent engagements could not be loaded."
            : ""
        );

        // 4. Format recent activity
        const activities = [];
        if (!notifsFailed && notifs.length > 0) {
          notifs.slice(0, 4).forEach((n) => {
            activities.push({
              title: n.title || n.verb || "Notification",
              subtitle: n.description || n.message || "",
              icon: "bell",
            });
          });
        }

        setRecentActivities(activities);
        setActivityNote(notifsFailed ? "Recent activity could not be loaded." : "");
      } catch (err) {
        console.error("Error loading dashboard data:", err);
        if (isMounted) {
          setLoadNote("The overview could not be loaded.");
          setOrgLoadFailed(true);
          setMetrics({
            totalEngagements: null,
            activeVolunteers: null,
            credentialsIssued: null,
            pendingConfirmations: null,
          });
          setRecentEngagements([]);
          setRecentActivities([]);
          setEngagementsNote("Recent engagements could not be loaded.");
          setActivityNote("Recent activity could not be loaded.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadDashboardData();

    return () => {
      isMounted = false;
    };
  }, [refreshKey]);

  const organizationName =
    org?.name ||
    user?.organization_name ||
    user?.raw?.name ||
    user?.name ||
    "";

  // Tier representation mapping
  const tier = org?.tier || null;
  const tierConfig = {
    tier_1: {
      tierNumber: "Tier 1",
      title: "Registered & Verified",
      desc: "Your formal registration and representative identity have been verified.",
      nextStepTitle: "Verification complete",
      nextStepSub: "Your organisation is at the highest trust tier.",
    },
    tier_2: {
      tierNumber: "Tier 2",
      title: "Community-Referenced",
      desc: "Your activity evidence has been accepted. Add formal registration documents to progress to Tier 1.",
      nextStepTitle: "Submit registration evidence",
      nextStepSub: "This can unlock Registered & Verified status.",
    },
    tier_3: {
      tierNumber: "Tier 3",
      title: "Self-Declared / Pending",
      desc: "Organisation registered on AfriVate. Submit activity evidence or formal documents to advance trust tier.",
      nextStepTitle: "Complete your verification profile",
      nextStepSub: "Upload documents to unlock community verification.",
    },
  }[tier] || {
    tierNumber: loading ? "Loading" : "Not started",
    title: loading ? "Checking verification" : "Verification not started",
    desc: loading
      ? "Verification status appears after your organisation profile loads."
      : "Open the Verification Centre to see which requirements are still outstanding.",
    nextStepTitle: loading ? "Please wait" : "Start verification",
    nextStepSub: "Upload documents to complete your verification checklist.",
  };

  // Values for display (strictly from backend)
  const formatCount = (value) => (loading || value == null ? "—" : value.toLocaleString());
  const totalEngagementsDisplay = formatCount(metrics.totalEngagements);
  const activeVolunteersDisplay = formatCount(metrics.activeVolunteers);
  const credentialsIssuedDisplay = formatCount(metrics.credentialsIssued);
  const pendingConfirmationsDisplay = formatCount(metrics.pendingConfirmations);

  return (
    <OrganizationLayout activeItem="Over View">
      {/* ══════════════════════════════════════════════════════
          CREATE VOLUNTEER ENGAGEMENT MODAL (Image 1)
      ══════════════════════════════════════════════════════ */}
      <CreateEngagementModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreated={() => setRefreshKey((current) => current + 1)}
      />

      {/* ══════════════════════════════════════════════════════
          PAGE HEADER
      ══════════════════════════════════════════════════════ */}
      <div className="mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold text-gray-500 block mb-1">
              Overview
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
              {organizationName
                ? `${new Date().getHours() < 12 ? "Good morning" : new Date().getHours() < 17 ? "Good afternoon" : "Good evening"}, ${organizationName}`
                : (new Date().getHours() < 12 ? "Good morning" : new Date().getHours() < 17 ? "Good afternoon" : "Good evening")}
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Here's how your organisation's trust profile and volunteer programme are doing
            </p>
            {loadNote && (
              <p className="text-sm text-amber-900 bg-amber-50 border border-amber-100 rounded-xl px-4 py-3 mt-4">{loadNote}</p>
            )}
          </div>

          <button
            onClick={() => navigate("/create-opportunity")}
            className="hidden sm:flex bg-[#0B7B69] hover:bg-[#096657] active:scale-[0.98] text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl items-center justify-center gap-2 shadow-sm transition-all shrink-0"
          >
            <Plus size={16} strokeWidth={2.5} />
            <span>Post an opportunity</span>
          </button>
        </div>

        {/* Full-width button on mobile (Matches Screenshot 1) */}
        <div className="mt-4 sm:hidden">
          <button
            onClick={() => navigate("/create-opportunity")}
            className="w-full bg-[#0B7B69] hover:bg-[#096657] active:scale-[0.98] text-white text-sm font-semibold py-3 px-4 rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all"
          >
            <Plus size={18} strokeWidth={2.5} />
            <span>Post an opportunity</span>
          </button>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════
          VERIFICATION STATUS BANNER (Dynamic Tier from Backend)
      ══════════════════════════════════════════════════════ */}
      <div
        className="rounded-2xl p-5 sm:p-7 text-white shadow-sm relative overflow-hidden mb-6 sm:mb-7"
        style={{ backgroundColor: BRAND_PURPLE }}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          {/* Left section */}
          <div className="flex-1">
            <p className="text-[10px] sm:text-[11px] font-bold tracking-wider text-white/70 uppercase mb-3">
              YOUR VERIFICATION STATUS
            </p>

            <div className="flex items-center gap-3.5 mb-2">
              <div className="w-10 h-10 rounded-xl border border-white/40 flex items-center justify-center bg-white/10 shrink-0">
                <Shield size={20} className="text-white" />
              </div>
              <div>
                <p className="text-xs text-white/80 font-medium">
                  {orgLoadFailed ? "Unavailable" : tierConfig.tierNumber}
                </p>
                <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  {orgLoadFailed ? "Organisation profile unavailable" : tierConfig.title}
                </h3>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-white/90 max-w-xl leading-relaxed mb-5">
              {orgLoadFailed ? "Your organisation could not be loaded, so the verification status is hidden." : tierConfig.desc}
            </p>

            {/* Progress bar */}
            <p className="text-[11px] text-white/80 mt-1.5 font-medium">
              <button type="button" onClick={() => navigate("/enabler/verification-status")} className="underline">
                See your live checklist in the Verification Centre
              </button>
            </p>
          </div>

          {/* Right Recommended Step box */}
          <div className="flex flex-col items-start lg:items-end justify-between border-t lg:border-t-0 border-white/20 pt-4 lg:pt-0">
            <span className="text-[10px] font-bold text-rose-300 uppercase tracking-wider mb-1">
              RECOMMENDED NEXT STEP
            </span>
            <p className="text-sm sm:text-base font-bold text-white text-left lg:text-right">
              {orgLoadFailed ? "Try loading the overview again" : tierConfig.nextStepTitle}
            </p>
            <p className="text-xs text-white/70 mb-3 text-left lg:text-right">
              {orgLoadFailed ? "Verification status stays hidden until the organisation profile loads." : tierConfig.nextStepSub}
            </p>
            {!loading && (
            <button
              onClick={() => navigate("/enabler/verification-status")}
              className="w-full sm:w-auto border border-white/40 hover:bg-white/15 active:scale-95 text-white text-xs font-semibold px-4 py-2 rounded-xl transition-all flex items-center justify-center gap-1.5 shadow-sm"
            >
              <span>{tier === "tier_1" ? "View Verification Centre" : tier ? "Continue verification" : "Start verification"}</span>
              <span>→</span>
            </button>
            )}
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════
          KEY METRICS ROW (2x2 Grid on Mobile, 4 Cols on Desktop)
      ══════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 mb-6 sm:mb-7">
        {/* Metric 1 */}
        <div className="bg-white rounded-2xl border border-gray-100 p-3.5 sm:p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] sm:text-xs text-gray-500 font-medium">
              Total engagements
            </span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-purple-50 text-[#843A7F] flex items-center justify-center shrink-0">
              <Users size={15} />
            </div>
          </div>
          <div>
            <p className="text-xl sm:text-3xl font-bold text-gray-900 tracking-tight">
              {totalEngagementsDisplay}
            </p>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-white rounded-2xl border border-gray-100 p-3.5 sm:p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] sm:text-xs text-gray-500 font-medium">
              Active volunteers
            </span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Package size={15} />
            </div>
          </div>
          <div>
            <p className="text-xl sm:text-3xl font-bold text-gray-900 tracking-tight">
              {activeVolunteersDisplay}
            </p>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-white rounded-2xl border border-gray-100 p-3.5 sm:p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] sm:text-xs text-gray-500 font-medium">
              Credentials issued
            </span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <FileCheck size={15} />
            </div>
          </div>
          <div>
            <p className="text-xl sm:text-3xl font-bold text-gray-900 tracking-tight">
              {credentialsIssuedDisplay}
            </p>
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-white rounded-2xl border border-gray-100 p-3.5 sm:p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] sm:text-xs text-gray-500 font-medium">
              Pending confirmations
            </span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <Clock size={15} />
            </div>
          </div>
          <div>
            <p className="text-xl sm:text-3xl font-bold text-gray-900 tracking-tight">
              {pendingConfirmationsDisplay}
            </p>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════
          BOTTOM SPLIT GRID: RECENT ENGAGEMENTS & ACTIVITY
      ══════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Recent Engagements Table / Cards */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-gray-100 p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-gray-900">Recent engagements</h2>
              <p className="text-[11px] sm:text-xs text-gray-500">Volunteer activity requiring attention</p>
            </div>
            <button
              onClick={() => navigate("/enabler/opportunities-posted")}
              className="text-xs font-bold text-[#0B7B69] hover:underline"
            >
              View all →
            </button>
          </div>

          {loading ? (
            <ListSkeleton rows={3} />
          ) : recentEngagements.length === 0 ? (
            <div className="py-12 text-center">
              <p className={`text-xs sm:text-sm ${engagementsNote ? "text-amber-800" : "text-gray-400"}`}>
                {engagementsNote || "No volunteer activity recorded yet."}
              </p>
              {!engagementsNote && (
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#843A7F] hover:underline"
              >
                <Plus size={14} />
                <span>Create an engagement</span>
              </button>
              )}
            </div>
          ) : (
            <>
              {/* Mobile View: Stacked Engagement Cards (Screenshot 1) */}
              <div className="lg:hidden divide-y divide-gray-100">
                {recentEngagements.slice(0, 4).map((row) => (
                  <div
                    key={`${row.kind}-${row.id}`}
                    onClick={() => openActivity(row)}
                    className="py-3.5 first:pt-0 last:pb-0 cursor-pointer active:bg-gray-50/70 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${row.avatarBg}`}
                        >
                          {row.initials}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-gray-900 truncate">
                            {row.name}
                          </p>
                          {row.email && (
                            <p className="text-[10px] text-gray-400 truncate">
                              {row.email}
                            </p>
                          )}
                        </div>
                      </div>
                      <span className="text-[10px] text-gray-400 shrink-0 font-medium">
                        {activityWhen(row.timeAgo)}
                      </span>
                    </div>

                    <div className="pl-10.5 flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-gray-700 truncate">
                        {row.engagement}
                      </p>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${row.statusCls} shrink-0`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${row.dotCls}`} />
                        {row.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop View: Full Table */}
              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-100 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                      <th className="pb-3 font-semibold">VOLUNTEER</th>
                      <th className="pb-3 font-semibold">ENGAGEMENT</th>
                      <th className="pb-3 font-semibold">STATUS</th>
                      <th className="pb-3 font-semibold">UPDATED</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {recentEngagements.map((row) => (
                      <tr
                        key={`${row.kind}-${row.id}`}
                        onClick={() => openActivity(row)}
                        className="hover:bg-gray-50/70 transition-colors cursor-pointer"
                      >
                        <td className="py-3.5 pr-3">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${row.avatarBg}`}
                            >
                              {row.initials}
                            </div>
                            <div className="overflow-hidden">
                              <p className="font-semibold text-gray-900 leading-tight">
                                {row.name}
                              </p>
                              {row.email && (
                                <p className="text-[11px] text-gray-400 truncate">
                                  {row.email}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 pr-3 text-gray-700 font-medium">
                          {row.engagement}
                        </td>

                        <td className="py-3.5 pr-3">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${row.statusCls}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${row.dotCls}`} />
                            {row.status}
                          </span>
                        </td>

                        <td className="py-3.5 text-gray-500 font-medium">
                          {activityWhen(row.updated)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Right: Recent Activity Timeline */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-gray-100 p-5 sm:p-6 shadow-sm flex flex-col">
          <div className="mb-5">
            <h2 className="text-sm sm:text-base font-bold text-gray-900">Recent activity</h2>
            <p className="text-[11px] sm:text-xs text-gray-500">Updates from your workspace</p>
          </div>

          <div className="flex flex-col gap-4">
            {activityNote ? (
              <p className="text-xs text-amber-800 py-6 text-center">
                {activityNote}
              </p>
            ) : recentActivities.length === 0 ? (
              <p className="text-xs text-gray-400 py-6 text-center">
                No recent activity recorded yet.
              </p>
            ) : (
              recentActivities.map((item, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                      item.icon === "check"
                        ? "bg-emerald-50 text-emerald-600"
                        : item.icon === "file"
                        ? "bg-blue-50 text-blue-600"
                        : item.icon === "clock"
                        ? "bg-amber-50 text-amber-600"
                        : "bg-teal-50 text-teal-600"
                    }`}
                  >
                    {item.icon === "bell" ? (
                      <Bell size={14} />
                    ) : item.icon === "clock" ? (
                      <Clock size={14} />
                    ) : item.icon === "file" ? (
                      <FileCheck size={14} />
                    ) : (
                      <CheckCircle2 size={14} />
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-900 leading-snug">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-0.5 leading-snug">
                      {item.subtitle}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </OrganizationLayout>
  );
}

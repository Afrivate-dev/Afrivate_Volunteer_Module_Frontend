import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Toast from "../../components/common/Toast";
import { bookmarks } from "../../services/api";
import { getOrgName, navigateToVolunteerDetails } from "../../utils/opportunityUtils";
import { descriptionExcerpt } from "../../utils/descriptionUtils";
import ListSkeleton from "../../components/common/ListSkeleton";

function mapSavedToJob(s) {
  const opp = s.opportunity && typeof s.opportunity === "object" ? s.opportunity : {};
  const opportunityId =
    s.opportunity_id ??
    (typeof s.opportunity === "number" || typeof s.opportunity === "string" ? s.opportunity : null) ??
    opp.id ?? s.id;
  return {
    id: opportunityId,
    bookmarkId: s.id,
    title: opp.title || s.title || "Untitled role",
    company: getOrgName(opp),
    type: opp.opportunity_type || s.opportunity_type || "Type not recorded",
    location: opp.location || s.location || "",
    workMode: opp.work_mode || "",
    description: descriptionExcerpt(opp.description || ""),
    _raw: Object.keys(opp).length ? opp : s,
  };
}

const typeChip = (t = "") => {
  const lower = t.toLowerCase();
  if (lower.includes("mentor")) return "bg-blue-100 text-blue-700";
  if (lower.includes("intern")) return "bg-purple-100 text-purple-700";
  if (lower.includes("volunteer")) return "bg-green-100 text-green-700";
  return "bg-gray-100 text-gray-600";
};

const typeIcon = (type = "") => {
  const t = type.toLowerCase();
  if (t.includes("mentor")) return "M";
  if (t.includes("intern")) return "I";
  if (t.includes("volunteer")) return "V";
  return "O";
};

const Bookmarks = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("Opportunities");
  const [bookmarkedJobs, setBookmarkedJobs] = useState([]);
  const [bookmarkedOrgs, setBookmarkedOrgs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [orgsLoading, setOrgsLoading] = useState(true);
  const [removingId, setRemovingId] = useState(null);
  const [jobsError, setJobsError] = useState("");
  const [orgsError, setOrgsError] = useState("");
  const [toast, setToast] = useState({ isOpen: false, message: "", type: "error" });

  const loadBookmarks = useCallback(async () => {
    setLoading(true);
    try {
      const raw = [];
      for (let page = 1; page <= 10; page += 1) {
        const data = await bookmarks.opportunitiesSavedList({ page, page_size: 50 });
        const batch = Array.isArray(data) ? data : data?.results || [];
        raw.push(...batch);
        if (Array.isArray(data) || !data?.next || batch.length === 0) break;
      }
      setBookmarkedJobs(raw.map(mapSavedToJob).filter((j) => j.id != null));
      setJobsError("");
    } catch (err) {
      console.error("Error loading bookmarks:", err);
      setBookmarkedJobs([]);
      setJobsError("Saved opportunities could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadOrgBookmarks = useCallback(async () => {
    setOrgsLoading(true);
    try {
      const raw = [];
      for (let page = 1; page <= 10; page += 1) {
        const data = await bookmarks.enablersSavedList({ page, page_size: 50 });
        const batch = Array.isArray(data) ? data : data?.results || [];
        raw.push(...batch);
        if (Array.isArray(data) || !data?.next || batch.length === 0) break;
      }
      setBookmarkedOrgs(raw.map((row) => {
        const details = row.enabler_details || {};
        const baseDetails = details.base_details || {};
        const name = details.name || details.organization_name || "Organisation not named";
        const location = [baseDetails.state, baseDetails.country].filter(Boolean).join(", ");
        const enablerUserId = row.enabler_user_id ?? row.enabler_id ?? row.enabler ?? null;
        return { enablerUserId, bookmarkId: row.id, name, location };
      }).filter((o) => o.enablerUserId != null));
      setOrgsError("");
    } catch (err) {
      console.error("Error loading org bookmarks:", err);
      setBookmarkedOrgs([]);
      setOrgsError("Saved organisations could not be loaded.");
    } finally {
      setOrgsLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = "Saved - AfriVate";
    loadBookmarks();
    loadOrgBookmarks();
  }, [loadBookmarks, loadOrgBookmarks]);

  const handleRemoveOpportunity = async (job) => {
    setRemovingId(job.id);
    try {
      await bookmarks.opportunitiesSavedDelete(Number(job.id));
      setBookmarkedJobs((prev) => prev.filter((j) => j.id !== job.id));
    } catch (err) {
      console.error("Error removing bookmark:", err);
      setToast({ isOpen: true, message: "Could not remove this bookmark.", type: "error" });
    } finally {
      setRemovingId(null);
    }
  };

  const handleRemoveOrg = async (org) => {
    setRemovingId(org.enablerUserId);
    try {
      await bookmarks.enablersSavedDelete(org.enablerUserId);
      setBookmarkedOrgs((prev) => prev.filter((o) => o.enablerUserId !== org.enablerUserId));
    } catch (err) {
      console.error("Error removing org bookmark:", err);
      setToast({ isOpen: true, message: "Could not remove this bookmark.", type: "error" });
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] font-sans">
      <div>
        {/* Purple Header */}
        <div style={{ background: "linear-gradient(104.04deg, #8D4087 0%, #651F5F 100%)" }} className="px-4 sm:px-8 py-6 sm:py-8">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-3xl sm:text-4xl font-bold text-white mb-1">Saved</h1>
            <p className="text-purple-200 text-sm mb-5">Manage your bookmarked opportunities and organisations.</p>
            {/* Tabs */}
            <div className="flex items-center gap-0">
              {["Opportunities", "Organisations"].map((tab) => (
                <button key={tab} onClick={() => setActiveTab(tab)}
                  className={`px-5 py-2 text-sm font-semibold rounded-lg transition-colors ${
                    activeTab === tab ? "bg-white text-[#651F5F]" : "text-purple-200 hover:text-white"
                  }`}>
                  {tab}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6">
          {/* Opportunities Tab */}
          {activeTab === "Opportunities" && (
            loading ? (
              <ListSkeleton rows={4} />
            ) : jobsError ? (
              <div className="bg-white rounded-2xl border border-amber-100 p-10 text-center">
                <p className="font-bold text-gray-800 mb-1">{jobsError}</p>
                <button onClick={loadBookmarks} className="mt-4 bg-[#8D4087] text-white px-6 py-2.5 rounded-xl text-sm font-semibold">Try again</button>
              </div>
            ) : bookmarkedJobs.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center">
                <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-3">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.5"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
                </div>
                <p className="font-bold text-gray-800 mb-1">No saved opportunities yet</p>
                <p className="text-sm text-gray-400 mb-4">Save opportunities to find them easily later.</p>
                <button onClick={() => navigate("/available-opportunities")}
                  className="bg-[#8D4087] text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-[#651F5F] transition-colors">
                  Browse opportunities
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {bookmarkedJobs.map((job) => (
                  <div key={job.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center text-xl shrink-0">
                          {typeIcon(job.type)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-bold text-gray-900 mb-0.5 cursor-pointer hover:text-[#8D4087]"
                            onClick={() => navigateToVolunteerDetails(navigate, job.id, { job, _raw: job._raw })}>
                            {job.title}
                          </h3>
                          <p className="text-xs text-gray-500 mb-2">
                            {job.company}{job.location && ` • ${job.location}`}
                          </p>
                          <div className="flex items-center gap-2 flex-wrap mb-2">
                            {job.type && (
                              <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${typeChip(job.type)}`}>
                                {job.type.charAt(0).toUpperCase() + job.type.slice(1).replace(/_/g, " ")}
                              </span>
                            )}
                            {job.workMode && (
                              <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-0.5 rounded-full">{job.workMode}</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <button onClick={() => handleRemoveOpportunity(job)}
                        disabled={removingId === job.id}
                        className="text-gray-600 hover:text-red-600 transition-colors shrink-0 disabled:opacity-50 p-2 rounded-lg border border-gray-200"
                        aria-label="Remove bookmark">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
                      </button>
                    </div>
                    {job.description && (
                      <p className="text-sm text-gray-500 line-clamp-2 leading-relaxed mt-3">{job.description}</p>
                    )}
                  </div>
                ))}
              </div>
            )
          )}

          {/* Organisations Tab */}
          {activeTab === "Organisations" && (
            orgsLoading ? (
              <ListSkeleton rows={3} />
            ) : orgsError ? (
              <div className="bg-white rounded-2xl border border-amber-100 p-10 text-center">
                <p className="font-bold text-gray-800 mb-1">{orgsError}</p>
                <button onClick={loadOrgBookmarks} className="mt-4 bg-[#8D4087] text-white px-6 py-2.5 rounded-xl text-sm font-semibold">Try again</button>
              </div>
            ) : bookmarkedOrgs.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center">
                <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-3">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.5"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-4h6v4"/></svg>
                </div>
                <p className="font-bold text-gray-800 mb-1">No saved organisations yet</p>
                <p className="text-sm text-gray-400">Follow organisations to stay updated on their opportunities.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {bookmarkedOrgs.map((org) => (
                  <div key={org.enablerUserId}
                    className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center shrink-0">
                          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#8D4087" strokeWidth="1.5"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-4h6v4"/></svg>
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-bold text-gray-900 cursor-pointer hover:text-[#8D4087]"
                            onClick={() => navigate(`/enabler-profile/${org.enablerUserId}`)}>
                            {org.name}
                          </h3>
                          {org.location && <p className="text-xs text-gray-400">{org.location}</p>}
                        </div>
                      </div>
                      <button onClick={() => handleRemoveOrg(org)}
                        disabled={removingId === org.enablerUserId}
                        className="text-gray-600 hover:text-red-600 transition-colors shrink-0 disabled:opacity-50 p-2 rounded-lg border border-gray-200"
                        aria-label="Remove bookmark">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      </div>
      <Toast isOpen={toast.isOpen} message={toast.message} type={toast.type} onClose={() => setToast((current) => ({ ...current, isOpen: false }))} />
    </div>
  );
};

export default Bookmarks;

import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import OrganizationLayout from "../../components/layout/OrganizationLayout";
import Pagination from "../../components/common/Pagination";
import { applications, profile, opportunities, bookmarks } from "../../services/api";
import { opportunityMatchText, skillMatchesText } from "../../utils/skillMatch";

const PAGE_SIZE = 6;

function textList(items, pick) {
  if (!Array.isArray(items)) return [];
  return items.map((item) => (typeof item === "string" ? item : pick(item))).map((value) => (value || "").trim()).filter((value) => value.length >= 3);
}

function calculateMatchScore(pathfinder, opportunity) {
  let score = 0;
  const opportunityText = opportunityMatchText(opportunity);
  textList(pathfinder.skills, (skill) => skill?.name || skill?.skill || "").forEach((skill) => {
    if (skillMatchesText(skill, opportunityText)) score += 5;
  });
  const pathfinderExperience = (pathfinder.work_experience || "").toLowerCase();
  ["volunteer", "experience", "project", "work", "lead", "develop", "manage"].forEach((keyword) => {
    if (pathfinderExperience.includes(keyword) && opportunityText.toLowerCase().includes(keyword)) score += 2;
  });
  textList(pathfinder.educations, (education) => education?.name || education?.institution || education?.degree || "").forEach((education) => {
    if (skillMatchesText(education, opportunityText)) score += 3;
  });
  return score;
}

async function collectPages(fetchPage) {
  const rows = [];
  for (let page = 1; page <= 10; page += 1) {
    const data = await fetchPage(page);
    const batch = Array.isArray(data) ? data : (data?.results || []);
    rows.push(...batch);
    if (Array.isArray(data) || !data?.next || batch.length === 0) break;
  }
  return rows;
}

async function loadVolunteerDirectory() {
  const people = [];
  for (let page = 1; page <= 5; page += 1) {
    const data = await profile.pathfinderDirectory({ page, page_size: 50 });
    const batch = Array.isArray(data) ? data : (data?.results || []);
    people.push(...batch);
    if (!data?.next || batch.length === 0) break;
  }
  return people;
}

const avatarBg = (name = "") => {
  const colors = ["bg-purple-100 text-purple-700", "bg-blue-100 text-blue-700", "bg-green-100 text-green-700", "bg-orange-100 text-orange-700"];
  return colors[name.charCodeAt(0) % colors.length] || "bg-purple-100 text-purple-700";
};

const Recommendations = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [allMatches, setAllMatches] = useState([]);
  const [hasOpenOpportunity, setHasOpenOpportunity] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [bookmarkNote, setBookmarkNote] = useState("");
  const [directoryNote, setDirectoryNote] = useState("");

  useEffect(() => { document.title = "Recommended volunteers - AfriVate"; }, []);

  useEffect(() => {
    const loadRecommendations = async () => {
      setLoading(true);
      setLoadError("");
      setBookmarkNote("");
      setDirectoryNote("");
      try {
        const enablerOpportunities = await collectPages((page) => opportunities.mine(page === 1 ? {} : { page }));
        const openOpportunities = enablerOpportunities.filter((opp) => opp.is_open);
        setHasOpenOpportunity(openOpportunities.length > 0);
        const applicationsArray = await collectPages((page) => applications.list({ page, page_size: 50 }));
        let bookmarkedPathfinders = [];
        try {
          bookmarkedPathfinders = await collectPages((page) => bookmarks.applicantsSavedList({ page, page_size: 50 }));
        } catch (e) {
          console.error("Error loading bookmarks:", e);
          setBookmarkNote("Saved volunteers could not be loaded, so some saved people may be missing.");
        }

        const pinnedIds = new Set();
        applicationsArray.forEach((application) => {
          const uid = application.applicant_id ?? (typeof application.user === "object" ? application.user?.id : application.user);
          if (uid != null) pinnedIds.add(uid);
        });
        bookmarkedPathfinders.forEach((bookmark) => {
          const uid = bookmark.pathfinder_user_id;
          if (uid != null) pinnedIds.add(uid);
        });

        const byId = new Map();
        if (openOpportunities.length > 0) {
          try {
            const directory = await loadVolunteerDirectory();
            directory.forEach((person) => { if (person?.user_id != null) byId.set(person.user_id, person); });
          } catch (e) {
            console.error("Error loading volunteer directory:", e);
            setDirectoryNote("The volunteer list could not be loaded.");
          }
        }
        const missingIds = [...pinnedIds].filter((uid) => !byId.has(uid));
        if (missingIds.length > 0) {
          const profiles = await Promise.allSettled(missingIds.map((uid) => profile.pathfinderGetById(uid)));
          profiles.forEach((result, index) => {
            if (result.status === "fulfilled" && result.value) byId.set(missingIds[index], { ...result.value, user_id: missingIds[index] });
          });
        }

        const listWithScores = [...byId.entries()].map(([uid, data]) => {
          const base = data.base_details || {};
          const name = [data.first_name, data.last_name].filter(Boolean).join(" ") || data.name || "Name not recorded";
          const skillsArr = Array.isArray(data.skills) ? data.skills.map((skill) => (typeof skill === "string" ? skill : skill?.name || skill?.skill || "")).filter(Boolean) : [];
          const educationsArr = Array.isArray(data.educations) ? data.educations.map((education) => (typeof education === "string" ? education : education?.name || education?.institution || education?.degree || "")).filter(Boolean) : [];
          const locationParts = [base.state, base.country].filter(Boolean);
          const profileForScore = { ...data, skills: skillsArr, educations: educationsArr, work_experience: data.work_experience || data.about || "" };
          const totalScore = openOpportunities.reduce((sum, opp) => sum + calculateMatchScore(profileForScore, opp), 0);
          const matchingSkills = skillsArr.filter((skill) => openOpportunities.some((opp) => skillMatchesText(skill, opportunityMatchText(opp))));
          const matchPercent = skillsArr.length ? Math.min(100, Math.round((matchingSkills.length / skillsArr.length) * 100)) : 0;
          const pinned = pinnedIds.has(uid);
          if (!pinned && totalScore < 1) return null;
          return { id: uid, name, role: data.title || "—", experience: data.work_experience || data.about || "", skills: skillsArr, matchingSkills, matchPercent, educations: educationsArr, location: locationParts.join(", "), email: base.contact_email || data.gmail || "", matchScore: Math.max(totalScore, pinned ? 1 : 0) };
        }).filter(Boolean);
        listWithScores.sort((a, b) => b.matchScore - a.matchScore);
        setAllMatches(listWithScores);
      } catch (err) {
        console.error("Error loading recommendations:", err);
        setAllMatches([]);
        setLoadError("Recommendations could not be loaded.");
      } finally { setLoading(false); }
    };
    loadRecommendations();
  }, []);

  useEffect(() => { setPage(1); }, [search]);

  const filteredAll = search.trim() ? allMatches.filter((p) => {
    const q = search.toLowerCase();
    return p.name.toLowerCase().includes(q) || p.role.toLowerCase().includes(q) || p.skills.join(" ").toLowerCase().includes(q);
  }) : allMatches;

  const totalPages = Math.ceil(filteredAll.length / PAGE_SIZE);
  const pagedAll = filteredAll.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <OrganizationLayout activeItem="Recommendations" fullWidth>
      <div>
        <div className="max-w-4xl mx-auto px-4 sm:px-8 pt-6 mb-2">
          <span className="text-xs font-semibold text-gray-500 block mb-1">Recommendations</span>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Recommended volunteers</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">Volunteers matched from the opportunities you have published and the skills on their profiles.</p>
          <div className="relative mt-5">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            </span>
            <input type="text" placeholder="Search volunteers by name, skills, or role..."
              className="w-full pl-11 pr-4 py-3 rounded-xl text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#8D4087] bg-white border border-gray-200"
              value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {(bookmarkNote || directoryNote) && !loadError && (
            <div className="bg-amber-50 border border-amber-100 text-amber-900 rounded-2xl px-4 py-3 mb-4 text-sm">
              {[bookmarkNote, directoryNote].filter(Boolean).join(" ")}
            </div>
          )}
          {loading ? (
            <div className="flex justify-center py-16">
              <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#8D4087] border-t-transparent" />
            </div>
          ) : loadError ? (
            <div className="bg-white rounded-2xl border border-amber-100 p-12 text-center">
              <p className="font-bold text-gray-800 mb-1">{loadError}</p>
            </div>
          ) : pagedAll.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
              <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.5"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              </div>
              <p className="font-bold text-gray-800 mb-1">No volunteers found</p>
              <p className="text-sm text-gray-400">
                {search.trim()
                  ? "Try a different search term."
                  : hasOpenOpportunity
                    ? "No volunteers match your open opportunities yet. Applications and saved volunteers will appear here."
                    : "Publish an opportunity to see volunteer recommendations."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {pagedAll.map((pf) => (
                <div key={pf.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col sm:flex-row items-start gap-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg shrink-0 ${avatarBg(pf.name)}`}>
                    {pf.name === "Name not recorded" ? "—" : pf.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-1 flex-wrap">
                      <h3 className="font-bold text-gray-900">{pf.name}</h3>
                      <span className="text-xs bg-purple-100 text-[#8D4087] px-2.5 py-0.5 rounded-full font-semibold">
                        {pf.matchPercent}% match
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mb-2">{pf.role}{pf.location && ` • ${pf.location}`}</p>
                    <p className="text-xs text-gray-600 mb-2">
                      {pf.matchingSkills?.length > 0
                        ? `Matching skills: ${pf.matchingSkills.join(", ")}`
                        : "Matching skills: none listed for your open roles"}
                    </p>
                    {pf.skills.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {pf.skills.slice(0, 5).map((s, i) => (
                          <span key={i} className={`text-xs px-2.5 py-0.5 rounded-full ${
                            pf.matchingSkills?.includes(s)
                              ? "bg-purple-100 text-[#8D4087] font-semibold"
                              : "bg-gray-100 text-gray-600"
                          }`}>{s}</span>
                        ))}
                        {pf.skills.length > 5 && <span className="text-xs text-gray-400">+{pf.skills.length - 5}</span>}
                      </div>
                    )}
                    {pf.experience && (
                      <p className="text-xs text-gray-400 line-clamp-1">{pf.experience.slice(0, 120)}</p>
                    )}
                  </div>
                  <div className="flex flex-row sm:flex-col gap-2 shrink-0 w-full sm:w-auto">
                    <button onClick={() => navigate(`/enabler/pathfinder/${pf.id}`)}
                      className="bg-[#651F5F] text-white px-4 py-2 rounded-xl text-xs font-semibold hover:bg-[#4a1647] transition-colors">
                      View Profile
                    </button>
                    {pf.email && (
                      <a href={`mailto:${pf.email}`}
                        className="border border-gray-200 text-gray-600 px-4 py-2 rounded-xl text-xs font-semibold hover:bg-gray-50 transition-colors text-center">
                        Contact
                      </a>
                    )}
                  </div>
                </div>
              ))}
              <Pagination page={page} totalPages={totalPages} onPrev={() => setPage((p) => p - 1)} onNext={() => setPage((p) => p + 1)} />
            </div>
          )}
        </div>
      </div>
    </OrganizationLayout>
  );
};

export default Recommendations;

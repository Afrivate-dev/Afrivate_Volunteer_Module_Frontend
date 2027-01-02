import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  ChevronRight,
  FolderOpen,
  ArrowRight,
} from "lucide-react";
import VolunteerLayout from "../../components/layout/VolunteerLayout";
import { collectPaged, engagements as engagementsApi } from "../../services/api";
import { describeEngagementStatus } from "../../utils/engagementStatus";

export default function VolunteerEngagements() {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [engagements, setEngagements] = useState([]);

  useEffect(() => {
    document.title = "Engagements - Volunteer - AfriVate";
    loadEngagements();
  }, []);

  const loadEngagements = async () => {
    try {
      setLoading(true);
      const data = await collectPaged((page) => engagementsApi.list({ page, page_size: 50 }));
      if (Array.isArray(data) && data.length > 0) {
        const mapped = data.map((item) => {
          const named = item.organization_name || "";
          const volName = named || "Organisation not named";
          const initials = named
            ? named
            .split(" ")
            .map((w) => w[0])
            .join("")
            .toUpperCase()
            .slice(0, 2) || "—"
            : "—";

          const described = describeEngagementStatus(item.status, item.certificate_id);

          const rawDate = item.end_date || item.created_at;
          const parsedDate = rawDate ? new Date(rawDate) : null;
          const formattedDate = parsedDate && !Number.isNaN(parsedDate.getTime())
            ? parsedDate.toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            : "—";

          return {
            id: String(item.id),
            initials,
            avatarBg: "bg-teal-100 text-teal-800",
            volunteer: volName,
            role: item.role_title || item.role || "Role not recorded",
            engagement: item.opportunity_title || item.title || item.role_title || "Untitled engagement",
            certificateId: item.certificate_id || "",
            hours: item.hours_contributed ? `${item.hours_contributed} hrs` : "—",
            status: described.text,
            statusCls: described.statusCls,
            dotCls: described.dotCls,
            endDate: formattedDate,
            filterGroup: described.filterGroup,
          };
        });
        setEngagements(mapped);
      } else {
        setEngagements([]);
      }
      setLoadError("");
    } catch (err) {
      console.warn("Could not load backend engagements", err);
      setEngagements([]);
      setLoadError("Engagements could not be loaded.");
    } finally {
      setLoading(false);
    }
  };

  const filtered = engagements.filter((item) => {
    if (activeFilter === "attention" && item.filterGroup !== "attention") return false;
    if (activeFilter === "in_progress" && item.filterGroup !== "in_progress") return false;
    if (activeFilter === "issued" && item.filterGroup !== "issued") return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        item.volunteer.toLowerCase().includes(q) ||
        item.engagement.toLowerCase().includes(q) ||
        item.role.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const countAttention = engagements.filter((e) => e.filterGroup === "attention").length;

  return (
    <VolunteerLayout activeItem="Engagements">
      {/* ══════════════════════════════════════════════════════
          PAGE HEADER
      ══════════════════════════════════════════════════════ */}
      <div className="mb-6">
        <span className="text-xs font-semibold text-gray-500 block mb-1">
          Engagements
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
          Engagements
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Track volunteer contributions and the status recorded for each one.
        </p>
      </div>

      {/* ══════════════════════════════════════════════════════
          SEARCH AND FILTER BAR
      ══════════════════════════════════════════════════════ */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        {/* Search input */}
        <div className="relative w-full max-w-md">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            placeholder="Search your engagements"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white text-xs sm:text-sm text-gray-800 placeholder-gray-400 outline-none focus:border-[#843A7F] focus:ring-1 focus:ring-[#843A7F]/15 transition shadow-sm"
          />
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-xl text-xs font-semibold self-start md:self-auto overflow-x-auto max-w-full">
          <button
            onClick={() => setActiveFilter("all")}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              activeFilter === "all"
                ? "bg-[#8D4087] text-white shadow-sm font-bold"
                : "text-gray-500 hover:text-gray-800"
            }`}
          >
            <span>All</span>
            <span className="px-1.5 py-0.2 bg-white/20 rounded-full text-[10px]">
              {engagements.length}
            </span>
          </button>
          <button
            onClick={() => setActiveFilter("attention")}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              activeFilter === "attention"
                ? "bg-[#8D4087] text-white shadow-sm font-bold"
                : "text-gray-500 hover:text-gray-800"
            }`}
          >
            <span>Needs attention</span>
            <span className="px-1.5 py-0.2 bg-white/20 rounded-full text-[10px]">
              {countAttention}
            </span>
          </button>
          <button
            onClick={() => setActiveFilter("in_progress")}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeFilter === "in_progress"
                ? "bg-[#8D4087] text-white shadow-sm font-bold"
                : "text-gray-500 hover:text-gray-800"
            }`}
          >
            In progress
          </button>
          <button
            onClick={() => setActiveFilter("issued")}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeFilter === "issued"
                ? "bg-[#8D4087] text-white shadow-sm font-bold"
                : "text-gray-500 hover:text-gray-800"
            }`}
          >
            Credentials issued
          </button>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════
          ENGAGEMENTS TABLE CARD
      ══════════════════════════════════════════════════════ */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 flex justify-center items-center">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#843A7F] border-t-transparent" />
          </div>
        ) : loadError ? (
          <div className="py-16 px-6 text-center">
            <h3 className="text-sm font-bold text-gray-900">{loadError}</h3>
            <button
              type="button"
              onClick={loadEngagements}
              className="mt-4 inline-flex items-center bg-[#843A7F] hover:bg-[#6e2e6a] text-white text-xs font-semibold px-4 py-2 rounded-xl transition"
            >
              Try again
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <div className="w-12 h-12 rounded-full bg-purple-50 text-[#843A7F] flex items-center justify-center mx-auto mb-3">
              <FolderOpen size={24} />
            </div>
            <h3 className="text-sm font-bold text-gray-900">
              No volunteer engagements found
            </h3>
            <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
              {searchQuery
                ? `No engagements matched "${searchQuery}".`
                : "You don't have any volunteer engagements in this filter."}
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Cards Stack (Matching Mobile Design) */}
            <div className="md:hidden divide-y divide-gray-100">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  onClick={() => item.certificateId && navigate(`/verify/${item.certificateId}`)}
                  className={`p-5 hover:bg-gray-50/60 transition-colors ${item.certificateId ? "cursor-pointer" : ""}`}
                >
                  <span className="text-xs font-semibold text-gray-500 block mb-1">
                    {item.volunteer}
                  </span>
                  <h3 className="text-base font-bold text-gray-900 tracking-tight leading-snug">
                    {item.engagement}
                  </h3>
                  {item.role && item.role !== item.engagement ? (
                  <p className="text-xs text-gray-400 mt-0.5 mb-3">
                    {item.role}
                  </p>
                  ) : (
                  <div className="mb-3" />
                  )}

                  <div className="flex items-center gap-2 text-xs text-gray-500 mb-3">
                    <span>{item.hours}</span>
                    <span>•</span>
                    <span>End date: {item.endDate}</span>
                  </div>

                  <div className="mb-4">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold border ${item.statusCls}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${item.dotCls}`} />
                      {item.status}
                    </span>
                  </div>

                  {item.certificateId ? (
                  <div className="pt-3 border-t border-gray-100 flex items-center gap-1.5 text-xs font-semibold text-[#0B7B69]">
                    <span>View credential</span>
                    <ArrowRight size={13} />
                  </div>
                  ) : null}
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-100 text-[11px] font-bold text-gray-400 uppercase tracking-wider bg-gray-50/40">
                    <th className="py-3.5 px-6 font-semibold">ORGANISATION</th>
                    <th className="py-3.5 px-4 font-semibold">ENGAGEMENT</th>
                    <th className="py-3.5 px-4 font-semibold">HOURS</th>
                    <th className="py-3.5 px-4 font-semibold">STATUS</th>
                    <th className="py-3.5 px-4 font-semibold">END DATE</th>
                    <th className="py-3.5 px-6 font-semibold text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filtered.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => item.certificateId && navigate(`/verify/${item.certificateId}`)}
                      className={`hover:bg-gray-50/80 transition-colors group ${item.certificateId ? "cursor-pointer" : ""}`}
                    >
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3.5">
                          <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${item.avatarBg}`}
                          >
                            {item.initials}
                          </div>
                          <div className="overflow-hidden">
                            <p className="font-semibold text-gray-900 text-xs sm:text-sm leading-tight">
                              {item.volunteer}
                            </p>
                            {item.role && item.role !== item.engagement ? (
                            <p className="text-[11px] text-gray-400 truncate mt-0.5">
                              {item.role}
                            </p>
                            ) : null}
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <p className="text-gray-900 font-semibold text-xs sm:text-sm">
                          {item.engagement}
                        </p>
                        {item.role && item.role !== item.engagement ? (
                        <p className="text-[11px] text-gray-400 truncate mt-0.5">
                          {item.role}
                        </p>
                        ) : null}
                      </td>

                      <td className="py-4 px-4 text-gray-500 font-medium text-xs">
                        {item.hours}
                      </td>

                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold border ${item.statusCls}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${item.dotCls}`} />
                          {item.status}
                        </span>
                      </td>

                      <td className="py-4 px-4 text-gray-500 font-medium text-xs">
                        {item.endDate}
                      </td>

                      <td className="py-4 px-6 text-right">
                        {item.certificateId ? (
                        <ChevronRight
                          size={18}
                          className="text-gray-300 group-hover:text-gray-600 transition-colors inline-block"
                        />
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </VolunteerLayout>
  );
}


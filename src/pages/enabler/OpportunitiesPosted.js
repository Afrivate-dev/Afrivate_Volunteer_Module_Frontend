import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Plus,
  ChevronRight,
  FolderOpen,
} from "lucide-react";
import OrganizationLayout from "../../components/layout/OrganizationLayout";
import { opportunities as opportunitiesApi, organization, profile as profileApi, getApiErrorMessage } from "../../services/api";
import {
  loadOrganisationPublishStatus,
  PUBLISH_BLOCKED_MESSAGE,
} from "../../utils/orgVerification";
import ListSkeleton from "../../components/common/ListSkeleton";

function rawDateValue(value) {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function openLabel(openState) {
  if (openState === "open") return "Open";
  if (openState === "hidden") return "Hidden";
  return "Status not recorded";
}

export default function OpportunitiesPosted() {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [updateNote, setUpdateNote] = useState("");
  const [items, setItems] = useState([]);
  const [canPublish, setCanPublish] = useState(false);

  useEffect(() => {
    document.title = "Posted Opportunities - AfriVate";
    loadData();
    loadOrganisationPublishStatus(organization, profileApi)
      .then((status) => setCanPublish(status.canPublish))
      .catch(() => setCanPublish(false));
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await opportunitiesApi.mine();
      const list = Array.isArray(data) ? data : Array.isArray(data?.results) ? data.results : [];
      setLoadError("");
      setItems(
        list.map((opp) => {
          const initials = opp.title
            ? opp.title.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2) || "—"
            : "—";
          const parsedDate = rawDateValue(opp.posted_at || opp.created_at || opp.deadline);
          const formattedDate = parsedDate
            ? parsedDate.toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            : "—";
          const openState = opp.is_open === true ? "open" : opp.is_open === false ? "hidden" : "unknown";
          return {
            id: String(opp.id),
            initials,
            title: opp.title || "Untitled opportunity",
            type: opp.opportunity_type || "Type not recorded",
            openState,
            date: formattedDate,
          };
        })
      );
    } catch (err) {
      console.error("Error loading posted opportunities", err);
      setItems([]);
      setLoadError("Posted opportunities could not be loaded.");
    } finally {
      setLoading(false);
    }
  };

  const filtered = items.filter((item) => {
    if (activeFilter === "open" && item.openState !== "open") return false;
    if (activeFilter === "closed" && item.openState !== "hidden") return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const openCount = items.filter((i) => i.openState === "open").length;

  const setVisibility = async (event, item, nextOpen) => {
    event.stopPropagation();
    if (nextOpen && !canPublish) {
      setUpdateNote(PUBLISH_BLOCKED_MESSAGE);
      return;
    }
    if (nextOpen && !window.confirm(`Publish "${item.title}" so volunteers can see and apply?`)) {
      return;
    }
    try {
      setUpdateNote("");
      await opportunitiesApi.patch(item.id, { is_open: nextOpen });
      setItems((current) => current.map((row) => (
        row.id === item.id ? { ...row, openState: nextOpen ? "open" : "hidden" } : row
      )));
    } catch (err) {
      console.error("Could not update opportunity visibility", err);
      const body = err?.body;
      const serverNote =
        (typeof body?.is_open === "string" && body.is_open) ||
        (Array.isArray(body?.is_open) && body.is_open[0]) ||
        (typeof body?.detail === "string" && body.detail) ||
        "";
      setUpdateNote(serverNote || "This opportunity could not be updated.");
    }
  };

  const deleteListing = async (event, item) => {
    event.stopPropagation();
    if (!window.confirm(`Delete "${item.title}"? If volunteers have already applied, the listing will be closed instead so engagement records stay.`)) {
      return;
    }
    try {
      setUpdateNote("");
      const result = await opportunitiesApi.delete(item.id);
      const closedInstead = typeof result?.message === "string" && /closed instead/i.test(result.message);
      if (closedInstead) {
        setItems((current) => current.map((row) => (
          row.id === item.id ? { ...row, openState: "hidden" } : row
        )));
        setUpdateNote(result.message);
        return;
      }
      setItems((current) => current.filter((row) => row.id !== item.id));
    } catch (err) {
      console.error("Could not delete opportunity", err);
      setUpdateNote(getApiErrorMessage(err) || "This opportunity could not be deleted.");
    }
  };

  return (
    <OrganizationLayout activeItem="Posted Opportunities">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 sm:mb-6">
        <div>
          <span className="text-xs font-semibold text-gray-500 block mb-1">
            Opportunities
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
            Posted Opportunities
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Create and manage opportunities that volunteers can discover and apply to.
          </p>
        </div>

        <button
          onClick={() => navigate("/create-opportunity")}
          className="hidden sm:flex bg-[#843A7F] hover:bg-[#6e2e6a] active:scale-[0.98] text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl items-center justify-center gap-2 shadow-sm transition-all shrink-0"
        >
          <Plus size={16} strokeWidth={2.5} />
          <span>Post an opportunity</span>
        </button>
      </div>

      <div className="sm:hidden mb-6">
        <button
          onClick={() => navigate("/create-opportunity")}
          className="w-full bg-[#843A7F] hover:bg-[#6e2e6a] active:scale-[0.98] text-white text-sm font-semibold py-3 px-4 rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all"
        >
          <Plus size={18} strokeWidth={2.5} />
          <span>Post an opportunity</span>
        </button>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="relative w-full max-w-md">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            placeholder="Search posted opportunities"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white text-xs sm:text-sm text-gray-800 placeholder-gray-400 outline-none focus:border-[#843A7F] focus:ring-1 focus:ring-[#843A7F]/15 transition shadow-sm"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-xl text-xs font-semibold self-start md:self-auto overflow-x-auto max-w-full">
          {[
            { key: "all", label: loading ? "All" : `All ${items.length}` },
            { key: "open", label: loading ? "Open" : `Open ${openCount}` },
            { key: "closed", label: "Hidden" },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveFilter(tab.key)}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeFilter === tab.key
                  ? "bg-gray-900 text-white shadow-sm font-bold"
                  : "text-gray-500 hover:text-gray-800"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {updateNote && (
        <p className="text-sm text-amber-900 bg-amber-50 border border-amber-100 rounded-xl px-4 py-3 mb-4">{updateNote}</p>
      )}

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-4">
            <ListSkeleton rows={4} />
          </div>
        ) : loadError ? (
          <div className="py-16 px-6 text-center">
            <h3 className="text-sm font-bold text-gray-900">{loadError}</h3>
            <button
              type="button"
              onClick={loadData}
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
              {activeFilter === "closed" && items.length > 0
                ? "No hidden opportunities"
                : searchQuery
                ? "No matching opportunities"
                : "No opportunities posted yet"}
            </h3>
            <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
              {activeFilter === "closed" && items.length > 0
                ? "Opportunities you have already posted stay under Open until you hide one."
                : searchQuery
                ? `No opportunities matched "${searchQuery}". Try a different keyword.`
                : "Post your first opportunity so volunteers can discover and apply."}
            </p>
            {!(activeFilter === "closed" && items.length > 0) && (
              <p className="mt-3 text-xs text-gray-500">Use Post an opportunity above to add a role.</p>
            )}
          </div>
        ) : (
          <>
            <div className="lg:hidden divide-y divide-gray-100">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  onClick={() => navigate(`/enabler/opportunity/${item.id}`)}
                  className="p-4 cursor-pointer hover:bg-gray-50/80 active:bg-gray-100 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0 bg-purple-100 text-[#843A7F]">
                        {item.initials}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-gray-900 text-xs sm:text-sm truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-gray-400 truncate">{item.type}</p>
                      </div>
                    </div>
                    <ChevronRight size={16} className="text-gray-300 shrink-0 mt-1" />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    <span
                      className={`px-2 py-0.5 rounded-full border font-semibold ${
                        item.openState === "open"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200/60"
                          : "bg-gray-100 text-gray-600 border-gray-200/60"
                      }`}
                    >
                      {openLabel(item.openState)}
                    </span>
                    <span className="text-gray-400">{item.date}</span>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        navigate(`/enabler/applicants/${item.id}`);
                      }}
                      className="text-[#843A7F] font-semibold"
                    >
                      View applicants
                    </button>
                    <button
                      type="button"
                      onClick={(event) => setVisibility(event, item, item.openState !== "open")}
                      className="text-[#843A7F] font-semibold"
                    >
                      {item.openState === "open" ? "Close" : "Publish"}
                    </button>
                    <button
                      type="button"
                      onClick={(event) => deleteListing(event, item)}
                      className="text-red-600 font-semibold"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-100 text-xs text-gray-500">
                    <th className="px-5 py-3 font-semibold">Opportunity</th>
                    <th className="px-5 py-3 font-semibold">Type</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold">Posted</th>
                    <th className="px-5 py-3 font-semibold" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => navigate(`/enabler/opportunity/${item.id}`)}
                      className="hover:bg-gray-50/80 cursor-pointer transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0 bg-purple-100 text-[#843A7F]">
                            {item.initials}
                          </div>
                          <span className="font-semibold text-gray-900">{item.title}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-gray-600 capitalize">{item.type}</td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full border text-xs font-semibold ${
                            item.openState === "open"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200/60"
                              : "bg-gray-100 text-gray-600 border-gray-200/60"
                          }`}
                        >
                          {openLabel(item.openState)}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-gray-500">{item.date}</td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            navigate(`/enabler/applicants/${item.id}`);
                          }}
                          className="text-xs font-semibold text-[#843A7F] hover:underline mr-3"
                        >
                          View applicants
                        </button>
                        <button
                          type="button"
                          onClick={(event) => setVisibility(event, item, item.openState !== "open")}
                          className="text-xs font-semibold text-[#843A7F] hover:underline mr-3"
                        >
                          {item.openState === "open" ? "Close" : "Publish"}
                        </button>
                        <button
                          type="button"
                          onClick={(event) => deleteListing(event, item)}
                          className="text-xs font-semibold text-red-600 hover:underline mr-3"
                        >
                          Delete
                        </button>
                        <ChevronRight size={16} className="inline text-gray-300" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </OrganizationLayout>
  );
}

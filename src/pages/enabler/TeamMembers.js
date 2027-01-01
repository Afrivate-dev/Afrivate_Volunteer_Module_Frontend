import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Settings as SettingsIcon,
  Users,
  Plus,
  Mail,
  X,
  CheckCircle2,
  AlertCircle,
  UserPlus,
} from "lucide-react";
import OrganizationLayout from "../../components/layout/OrganizationLayout";
import { organization, profile, getApiErrorMessage } from "../../services/api";

const emptyForm = {
  full_name: "",
  role_title: "",
  work_email: "",
  phone_number: "",
  social_media_url: "",
  appointment_letter: null,
};

export default function TeamMembers() {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState("members");
  const [loading, setLoading] = useState(true);
  const [org, setOrg] = useState(null);
  const [teamList, setTeamList] = useState([]);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [inviting, setInviting] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [loadNote, setLoadNote] = useState("");

  useEffect(() => {
    document.title = "Team Members - Organisation - AfriVate";
    loadTeamData();
  }, []);

  const loadTeamData = async () => {
    try {
      setLoading(true);
      const [orgsRes, userProfileRes] = await Promise.allSettled([
        organization.mine(),
        profile.enablerGet(),
      ]);

      const orgFailed = orgsRes.status !== "fulfilled";
      const profileFailed = userProfileRes.status !== "fulfilled";
      const orgPayload = !orgFailed ? orgsRes.value : [];
      const orgs = Array.isArray(orgPayload) ? orgPayload : Array.isArray(orgPayload?.results) ? orgPayload.results : [];
      const userProfile = !profileFailed ? userProfileRes.value : null;

      const currentOrg = orgs.length > 0 ? orgs[0] : null;
      setOrg(currentOrg);

      const notes = [];
      if (orgFailed) notes.push("Your organisation could not be loaded.");
      if (profileFailed) notes.push("Your profile could not be loaded.");

      let members = [];

      const ownerEmail =
        userProfile?.base_details?.contact_email ||
        userProfile?.user?.email ||
        currentOrg?.email ||
        "";
      const personName = [userProfile?.user?.first_name, userProfile?.user?.last_name].filter(Boolean).join(" ").trim();
      const ownerName = personName || userProfile?.name || currentOrg?.name || "";

      if (ownerName || ownerEmail) {
        members.push({
          id: "owner",
          name: ownerName || "Name not recorded",
          role: "Account owner",
          email: ownerEmail,
          photo: null,
        });
      }

      if (currentOrg && currentOrg.id) {
        try {
          const reps = await organization.representatives.list(currentOrg.id);
          if (Array.isArray(reps) && reps.length > 0) {
            reps.forEach((rep) => {
              const repEmail = rep.work_email || rep.user?.email || "";
              const repName =
                rep.full_name ||
                rep.name ||
                (rep.user ? `${rep.user.first_name || ""} ${rep.user.last_name || ""}`.trim() : "") ||
                "";

              members.push({
                id: String(rep.id),
                name: repName || "Name not recorded",
                role: rep.role_title || rep.role || "Role not recorded",
                email: repEmail,
                photo: null,
              });
            });
          }
        } catch (e) {
          console.warn("Could not fetch representatives", e);
          notes.push("Other team members could not be loaded.");
        }
      }

      setLoadNote(notes.join(" "));
      setTeamList(members);
    } catch (err) {
      console.error("Failed to load team data", err);
      setTeamList([]);
      setLoadNote("Team members could not be loaded.");
    } finally {
      setLoading(false);
    }
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!form.full_name.trim()) {
      setErrorMessage("Enter the representative's full name.");
      return;
    }
    if (!form.role_title.trim()) {
      setErrorMessage("Enter the representative's role.");
      return;
    }
    if (!form.phone_number.trim()) {
      setErrorMessage("Enter a phone number.");
      return;
    }
    if (!form.social_media_url.trim()) {
      setErrorMessage("Enter a social media URL.");
      return;
    }
    if (!form.work_email.trim() && !form.appointment_letter) {
      setErrorMessage("Provide a work email or an appointment letter.");
      return;
    }
    if (form.work_email.trim() && !/\S+@\S+\.\S+/.test(form.work_email.trim())) {
      setErrorMessage("Enter a valid work email address.");
      return;
    }
    if (!org?.id) {
      setErrorMessage("Your organisation could not be loaded, so the representative was not registered.");
      return;
    }

    try {
      setInviting(true);
      setErrorMessage(null);

      await organization.representatives.create(org.id, {
        full_name: form.full_name.trim(),
        role_title: form.role_title.trim(),
        work_email: form.work_email.trim() || undefined,
        phone_number: form.phone_number.trim(),
        social_media_url: form.social_media_url.trim(),
        appointment_letter: form.appointment_letter || undefined,
      });

      setToastMessage("Representative registration submitted for review.");
      setTimeout(() => setToastMessage(null), 5000);
      setIsInviteModalOpen(false);
      setForm(emptyForm);

      await loadTeamData();
    } catch (err) {
      console.error("Failed to register representative", err);
      setErrorMessage(getApiErrorMessage(err) || "Could not register this representative.");
    } finally {
      setInviting(false);
    }
  };

  return (
    <OrganizationLayout activeItem="Team Members">
      {isInviteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 sm:p-7 shadow-2xl relative border border-gray-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900 tracking-tight">
                Register representative
              </h3>
              <button
                onClick={() => setIsInviteModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg transition"
              >
                <X size={20} />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-gray-500 mb-6 leading-relaxed">
              This registers the signed-in account as a representative of {org?.name || "your organisation"}. AfriVate does not send email invitations from this page.
            </p>

            {errorMessage && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertCircle size={14} className="shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleInvite} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Full name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={(e) => setForm((prev) => ({ ...prev, full_name: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-xs sm:text-sm text-gray-800 placeholder-gray-400 outline-none focus:border-[#843A7F] focus:ring-1 focus:ring-[#843A7F]/20 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Role title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Programme Manager"
                  value={form.role_title}
                  onChange={(e) => setForm((prev) => ({ ...prev, role_title: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-xs sm:text-sm text-gray-800 placeholder-gray-400 outline-none focus:border-[#843A7F] focus:ring-1 focus:ring-[#843A7F]/20 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Work email
                </label>
                <input
                  type="email"
                  placeholder="name@example.com"
                  value={form.work_email}
                  onChange={(e) => setForm((prev) => ({ ...prev, work_email: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-xs sm:text-sm text-gray-800 placeholder-gray-400 outline-none focus:border-[#843A7F] focus:ring-1 focus:ring-[#843A7F]/20 transition"
                />
                <p className="text-[11px] text-gray-400 mt-1.5">Provide a work email or an appointment letter.</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Phone number <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={form.phone_number}
                  onChange={(e) => setForm((prev) => ({ ...prev, phone_number: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-xs sm:text-sm text-gray-800 placeholder-gray-400 outline-none focus:border-[#843A7F] focus:ring-1 focus:ring-[#843A7F]/20 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Social media URL <span className="text-red-500">*</span>
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://"
                  value={form.social_media_url}
                  onChange={(e) => setForm((prev) => ({ ...prev, social_media_url: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-xs sm:text-sm text-gray-800 placeholder-gray-400 outline-none focus:border-[#843A7F] focus:ring-1 focus:ring-[#843A7F]/20 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Appointment letter
                </label>
                <input
                  type="file"
                  accept=".pdf,.png,.jpeg,.jpg"
                  onChange={(e) => setForm((prev) => ({ ...prev, appointment_letter: e.target.files?.[0] || null }))}
                  className="w-full text-xs text-gray-600"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsInviteModalOpen(false)}
                  className="border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={inviting}
                  className="bg-[#843A7F] hover:bg-[#6e2e6a] text-white text-xs sm:text-sm font-semibold px-5 py-2.5 rounded-xl transition shadow-sm disabled:opacity-50"
                >
                  {inviting ? "Submitting..." : "Submit registration"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toastMessage && (
        <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-emerald-800 text-xs sm:text-sm shadow-xs">
          <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <span className="text-xs font-semibold text-gray-500 block mb-1">
            Team Members
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
            Team Members
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 mt-1">
            Directory lists the owner and registered representatives. Workspace is a shortcut to Settings for profile and account preferences.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
          <div className="bg-gray-100 p-1 rounded-xl flex items-center text-xs font-semibold w-full sm:w-auto">
            <button
              onClick={() => setViewMode("members")}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                viewMode === "members"
                  ? "bg-white text-gray-900 shadow-xs"
                  : "text-gray-500 hover:text-gray-800"
              }`}
            >
              <Users size={14} />
              <span>Directory</span>
            </button>
            <button
              onClick={() => setViewMode("workspace")}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                viewMode === "workspace"
                  ? "bg-white text-gray-900 shadow-xs"
                  : "text-gray-500 hover:text-gray-800"
              }`}
            >
              <SettingsIcon size={14} />
              <span>Workspace</span>
            </button>
          </div>

          <button
            onClick={() => setIsInviteModalOpen(true)}
            className="bg-[#843A7F] hover:bg-[#6e2e6a] text-white text-xs sm:text-sm font-semibold px-4 py-2 rounded-xl flex items-center justify-center gap-1.5 transition shadow-sm w-full sm:w-auto"
          >
            <Plus size={15} />
            <span>Register representative</span>
          </button>
        </div>
      </div>

      {viewMode === "members" ? (
        loading ? (
          <div className="py-20 flex justify-center items-center">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#843A7F] border-t-transparent" />
          </div>
        ) : (
          <div>
          {loadNote && (
            <p className="text-sm text-amber-900 bg-amber-50 border border-amber-100 rounded-xl px-4 py-3 mb-4">{loadNote}</p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {teamList.map((member, idx) => (
              <div
                key={`${member.id}-${idx}`}
                className="bg-white rounded-2xl border border-gray-100 shadow-2xs hover:shadow-md transition-all p-4 sm:p-6 flex flex-row sm:flex-col items-center sm:text-center text-left gap-4 sm:gap-0 relative overflow-hidden group"
              >
                <div className="hidden sm:block absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-purple-200/40 via-purple-300/30 to-teal-200/40 opacity-0 group-hover:opacity-100 transition-opacity" />

                <div className="relative shrink-0 sm:mb-3.5">
                  {member.photo ? (
                    <img
                      src={member.photo}
                      alt={member.name}
                      className="w-14 h-14 sm:w-20 sm:h-20 rounded-full object-cover shadow-sm ring-2 sm:ring-4 ring-gray-50 group-hover:ring-purple-50 transition-all"
                    />
                  ) : (
                    <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-full bg-purple-100 text-[#843A7F] font-bold text-base sm:text-xl flex items-center justify-center shadow-sm ring-2 sm:ring-4 ring-gray-50 group-hover:ring-purple-50 transition-all">
                      {member.name && member.name !== "Name not recorded"
                        ? member.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "—"
                        : "—"}
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-gray-900 text-sm sm:text-base leading-tight truncate">
                    {member.name}
                  </h3>

                  <p className="text-xs text-gray-600 font-medium capitalize mt-0.5 sm:mt-1">
                    {member.role}
                  </p>

                  {member.email ? (
                  <a
                    href={`mailto:${member.email}`}
                    className="text-xs text-gray-600 hover:text-[#843A7F] transition-colors truncate block sm:inline-flex items-center gap-1 mt-0.5 sm:mt-1.5 group/email"
                  >
                    <Mail
                      size={12}
                      className="hidden sm:inline-block shrink-0 text-gray-500 group-hover/email:text-[#843A7F]"
                    />
                    <span className="truncate">{member.email}</span>
                  </a>
                  ) : (
                    <p className="text-xs text-gray-600 mt-0.5 sm:mt-1.5">Email not added</p>
                  )}
                </div>
              </div>
            ))}

            <div
              onClick={() => setIsInviteModalOpen(true)}
              className="bg-gray-50/60 hover:bg-purple-50/40 border-2 border-dashed border-gray-200 hover:border-[#843A7F]/40 rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all min-h-[220px] group"
            >
              <div className="w-12 h-12 rounded-full bg-white text-gray-400 group-hover:text-[#843A7F] flex items-center justify-center shadow-2xs mb-3 transition-colors">
                <UserPlus size={20} />
              </div>
              <p className="font-bold text-xs sm:text-sm text-gray-800 group-hover:text-[#843A7F] transition-colors">
                Register representative
              </p>
              <p className="text-xs text-gray-600 mt-1 max-w-[180px]">
                Add this signed-in account as a representative of the organisation
              </p>
            </div>
          </div>
          </div>
        )
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-10 sm:p-16 min-h-[540px] flex flex-col items-center justify-center text-center">
          <div className="w-14 h-14 rounded-full bg-purple-50 text-[#843A7F] flex items-center justify-center mb-4 shadow-sm">
            <SettingsIcon size={26} strokeWidth={2} />
          </div>

          <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-1.5">
            Team Members workspace
          </h3>

          <p className="text-xs sm:text-sm text-gray-600 mb-6 max-w-md leading-relaxed">
            Use Directory to see people. Use Settings to edit the organisation profile, password, and documents.
          </p>

          <button
            onClick={() => navigate("/enabler/settings")}
            className="border border-gray-300 hover:bg-gray-50 active:scale-95 text-gray-700 text-xs sm:text-sm font-semibold px-6 py-2.5 rounded-xl transition shadow-sm"
          >
            Explore settings
          </button>
        </div>
      )}
    </OrganizationLayout>
  );
}

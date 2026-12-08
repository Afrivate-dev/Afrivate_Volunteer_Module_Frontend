import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Settings as SettingsIcon, Building2, Mail, Globe, MapPin, Phone } from "lucide-react";
import OrganizationLayout from "../../components/layout/OrganizationLayout";
import { profile } from "../../services/api";

export default function EnablerProfile() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [photoUrl, setPhotoUrl] = useState("");

  useEffect(() => {
    document.title = "Organizational Profile - AfriVate";
    let mounted = true;
    (async () => {
      setLoading(true);
      try {
        const [enabler, pic] = await Promise.allSettled([
          profile.enablerGet(),
          profile.pictureGet(),
        ]);
        if (!mounted) return;
        if (enabler.status === "fulfilled") setData(enabler.value || null);
        if (pic.status === "fulfilled" && pic.value?.profile_pic) {
          setPhotoUrl(pic.value.profile_pic);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const base = data?.base_details || {};
  const name = data?.name || "Your organisation";

  return (
    <OrganizationLayout activeItem="Organizational Profile">
      <div className="mb-6">
        <span className="text-xs font-semibold text-gray-500 block mb-1">
          Organizational Profile
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
          Organizational Profile
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Your AfriVate workspace information. Edit details in Settings.
        </p>
      </div>

      {loading ? (
        <div className="py-20 flex justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#843A7F] border-t-transparent" />
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row gap-5 sm:items-center mb-6">
            <div className="w-20 h-20 rounded-2xl bg-gray-100 overflow-hidden flex items-center justify-center shrink-0">
              {photoUrl ? (
                <img src={photoUrl} alt={name} className="w-full h-full object-cover" />
              ) : (
                <Building2 className="text-gray-400" size={32} />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-bold text-gray-900 truncate">{name}</h2>
              {data?.role ? (
                <p className="text-sm text-gray-500 mt-0.5">{data.role}</p>
              ) : null}
              {data?.employees != null && data.employees !== "" ? (
                <p className="text-xs text-gray-400 mt-1">{data.employees} employees</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => navigate("/enabler/settings")}
              className="inline-flex items-center gap-2 border border-gray-300 hover:bg-gray-50 text-gray-700 text-sm font-semibold px-5 py-2.5 rounded-xl transition shadow-sm self-start"
            >
              <SettingsIcon size={16} /> Edit in Settings
            </button>
          </div>

          {base.bio ? (
            <p className="text-sm text-gray-700 leading-relaxed mb-6 whitespace-pre-wrap">{base.bio}</p>
          ) : (
            <p className="text-sm text-gray-400 mb-6">No biography yet. Add one in Settings.</p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-gray-700">
            {base.contact_email ? (
              <div className="flex items-center gap-2"><Mail size={16} className="text-[#843A7F] shrink-0" />{base.contact_email}</div>
            ) : null}
            {base.phone_number ? (
              <div className="flex items-center gap-2"><Phone size={16} className="text-[#843A7F] shrink-0" />{base.phone_number}</div>
            ) : null}
            {base.website ? (
              <div className="flex items-center gap-2 min-w-0"><Globe size={16} className="text-[#843A7F] shrink-0" /><span className="truncate">{base.website}</span></div>
            ) : null}
            {(base.address || base.state || base.country) ? (
              <div className="flex items-start gap-2"><MapPin size={16} className="text-[#843A7F] shrink-0 mt-0.5" />{[base.address, base.state, base.country].filter(Boolean).join(", ")}</div>
            ) : null}
          </div>
        </div>
      )}
    </OrganizationLayout>
  );
}

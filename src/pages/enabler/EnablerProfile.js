import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import OrganizationLayout from "../../components/layout/OrganizationLayout";
import { profile } from "../../services/api";

export default function EnablerProfile() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    document.title = "Organizational Profile - AfriVate";
    let cancelled = false;
    profile
      .enablerGet()
      .then((res) => {
        if (!cancelled) setData(res || null);
      })
      .catch(() => {
        if (!cancelled) setError("We could not load this profile.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const base = data?.base_details || {};
  const rows = [
    ["Organization", data?.name],
    ["Industry", data?.industry],
    ["Contact person", data?.contact_name],
    ["Role", data?.role],
    ["Email", base.contact_email],
    ["Phone", base.phone_number],
    ["Website", base.website],
    ["Country", base.country],
    ["State", base.state],
    ["Address", base.address],
  ].filter(([, value]) => value);

  return (
    <OrganizationLayout activeItem="Organizational Profile">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <span className="text-xs font-semibold text-gray-500 block mb-1">Organizational Profile</span>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Organizational Profile</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">The details volunteers see about your organization.</p>
        </div>
        <Link
          to="/enabler/edit-profile"
          className="inline-flex items-center justify-center border border-gray-300 hover:bg-gray-50 text-gray-700 text-sm font-semibold px-5 py-2.5 rounded-xl"
        >
          Edit profile
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-8">
        {loading ? (
          <div className="space-y-3">
            <div className="h-6 w-48 bg-gray-100 rounded animate-pulse" />
            <div className="h-4 w-full bg-gray-100 rounded animate-pulse" />
            <div className="h-4 w-2/3 bg-gray-100 rounded animate-pulse" />
          </div>
        ) : error ? (
          <p className="text-sm text-red-600">{error}</p>
        ) : (
          <>
            {base.bio ? <p className="text-sm text-gray-700 leading-relaxed mb-6">{base.bio}</p> : null}
            {rows.length === 0 ? (
              <p className="text-sm text-gray-500">No profile details yet. Add them from Edit profile or Settings.</p>
            ) : (
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {rows.map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{label}</dt>
                    <dd className="text-sm text-gray-900 mt-1 break-words">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </>
        )}
      </div>
    </OrganizationLayout>
  );
}

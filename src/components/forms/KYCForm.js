import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { organization, profile } from "../../services/api";

function asList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
}

function readError(err) {
  const body = err?.body;
  if (body && typeof body === "object") {
    if (typeof body.detail === "string") return body.detail;
    const parts = Object.entries(body)
      .map(([key, value]) => {
        if (Array.isArray(value)) return `${key}: ${value.join(", ")}`;
        if (typeof value === "string") return `${key}: ${value}`;
        return "";
      })
      .filter(Boolean);
    if (parts.length) return parts.join(". ");
  }
  return err?.message || "The identity check could not be submitted.";
}

const fieldClass =
  "w-full px-4 py-3 rounded-xl border border-gray-300 bg-white text-gray-900 text-sm outline-none focus:border-[#8D4087] focus:ring-2 focus:ring-[#8D4087]/20";

const KYCForm = () => {
  const navigate = useNavigate();
  const [orgId, setOrgId] = useState(null);
  const [fullName, setFullName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [social, setSocial] = useState("");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    document.title = "Representative identity - AfriVate";
    let cancelled = false;
    (async () => {
      try {
        const [orgs, me] = await Promise.all([
          organization.mine().catch(() => []),
          profile.enablerGet().catch(() => null),
        ]);
        if (cancelled) return;
        const org = asList(orgs)[0];
        setOrgId(org?.id || null);
        const person = [me?.user?.first_name, me?.user?.last_name].filter(Boolean).join(" ").trim();
        if (person) setFullName(person);
        if (me?.name && !person) setFullName(me.name);
        const knownEmail = me?.user?.email || me?.base_details?.contact_email || "";
        if (knownEmail) setEmail(knownEmail);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!fullName.trim() || !roleTitle.trim() || !email.trim() || !phone.trim() || !social.trim()) {
      setError("Add your name, role, email, phone, and a website or social profile.");
      return;
    }
    if (!/\S+@\S+\.\S+/.test(email.trim())) {
      setError("Enter an email address. A Gmail address is fine.");
      return;
    }
    if (!orgId) {
      setError("Your organisation could not be loaded, so this check was not submitted.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await organization.representatives.create(orgId, {
        full_name: fullName.trim(),
        role_title: roleTitle.trim(),
        work_email: email.trim(),
        phone_number: phone.trim(),
        social_media_url: social.trim(),
        ...(file ? { appointment_letter: file } : {}),
      });
      navigate("/enabler/verification-status");
    } catch (err) {
      setError(readError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F2F0] px-4 py-10">
      <form onSubmit={handleSubmit} className="max-w-xl mx-auto bg-white border border-[#EBDCEB] rounded-2xl p-6 sm:p-8 shadow-sm">
        <p className="text-xs font-semibold tracking-wide text-[#8D4087] uppercase">Verification</p>
        <h1 className="text-2xl font-bold text-gray-900 mt-2">Representative identity</h1>
        <p className="text-sm text-gray-600 mt-2">
          This confirms the person who can attest volunteer hours for your organisation. A Gmail address is accepted.
        </p>

        {error && (
          <p className="mt-4 text-sm text-red-800 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{error}</p>
        )}

        {loading ? (
          <p className="mt-6 text-sm text-gray-500">Loading your organisation…</p>
        ) : (
          <div className="mt-6 space-y-4">
            <label className="block text-sm font-medium text-gray-800">
              Full name
              <input className={`${fieldClass} mt-1.5`} value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </label>
            <label className="block text-sm font-medium text-gray-800">
              Role in the organisation
              <input className={`${fieldClass} mt-1.5`} value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} placeholder="Coordinator" />
            </label>
            <label className="block text-sm font-medium text-gray-800">
              Email
              <input type="email" className={`${fieldClass} mt-1.5`} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@gmail.com" />
            </label>
            <label className="block text-sm font-medium text-gray-800">
              Phone
              <input className={`${fieldClass} mt-1.5`} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+234..." />
            </label>
            <label className="block text-sm font-medium text-gray-800">
              Website or social profile
              <input className={`${fieldClass} mt-1.5`} value={social} onChange={(e) => setSocial(e.target.value)} placeholder="https://" />
            </label>
            <label className="block text-sm font-medium text-gray-800">
              Appointment or introduction letter <span className="text-gray-400 font-normal">(optional if you added an email)</span>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                className="mt-1.5 block w-full text-sm text-gray-800"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
              {file && <span className="block mt-1 text-xs text-[#8D4087]">Attached: {file.name}</span>}
            </label>
            <div className="flex items-center justify-between gap-3 pt-2">
              <button type="button" onClick={() => navigate("/enabler/verification-status")} className="text-sm font-semibold text-gray-600">
                Back
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="bg-[#8D4087] hover:bg-[#651F5F] text-white text-sm font-semibold px-5 py-3 rounded-xl disabled:opacity-50"
              >
                {submitting ? "Submitting…" : "Submit identity check"}
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
};

export default KYCForm;

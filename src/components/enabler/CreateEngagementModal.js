import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { engagements, getApiErrorMessage } from "../../services/api";

const EMPTY_FORM = {
  volunteerEmail: "",
  roleTitle: "",
  endDate: "",
  hours: "",
};

export default function CreateEngagementModal({ isOpen, onClose, onCreated }) {
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formNotice, setFormNotice] = useState("");
  const [noticeType, setNoticeType] = useState("error");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen && !saving) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, saving]);

  if (!isOpen) return null;

  const updateField = (field) => (event) => {
    setFormData((current) => ({ ...current, [field]: event.target.value }));
  };

  const handleSubmit = async () => {
    const email = formData.volunteerEmail.trim();
    const role = formData.roleTitle.trim();
    if (!email || !role) {
      setNoticeType("error");
      setFormNotice("A volunteer account email and a role title are required.");
      return;
    }

    const body = { volunteer_email: email, role_title: role };
    if (formData.endDate) body.end_date = formData.endDate;
    if (formData.hours.trim()) body.total_hours = formData.hours.trim();

    setSaving(true);
    setFormNotice("");
    try {
      await engagements.record(body);
      setFormData(EMPTY_FORM);
      setNoticeType("success");
      setFormNotice("Engagement saved for that volunteer account.");
      if (onCreated) onCreated();
    } catch (err) {
      setNoticeType("error");
      setFormNotice(getApiErrorMessage(err) || "This engagement could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl relative my-8 border border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900 tracking-tight">
            Record a volunteer engagement
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg transition-colors"
            aria-label="Close dialog"
          >
            <X size={20} />
          </button>
        </div>

        <p className="text-xs text-gray-500 leading-relaxed mb-4">
          This saves a role title, optional hours, and an optional end date for a volunteer who already has an AfriVate account. The start date is the day it is saved.
        </p>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5" htmlFor="engagement-volunteer-email">
              Volunteer account email <span className="text-red-500">*</span>
            </label>
            <input
              id="engagement-volunteer-email"
              type="email"
              value={formData.volunteerEmail}
              onChange={updateField("volunteerEmail")}
              placeholder="name@email.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 outline-none focus:border-[#843A7F] focus:ring-1 focus:ring-[#843A7F]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5" htmlFor="engagement-role-title">
              Role title <span className="text-red-500">*</span>
            </label>
            <input
              id="engagement-role-title"
              type="text"
              value={formData.roleTitle}
              onChange={updateField("roleTitle")}
              placeholder="Role they carried out"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 outline-none focus:border-[#843A7F] focus:ring-1 focus:ring-[#843A7F]/20"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5" htmlFor="engagement-end-date">
                End date
              </label>
              <input
                id="engagement-end-date"
                type="date"
                value={formData.endDate}
                onChange={updateField("endDate")}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 outline-none focus:border-[#843A7F] focus:ring-1 focus:ring-[#843A7F]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5" htmlFor="engagement-hours">
                Hours
              </label>
              <input
                id="engagement-hours"
                type="number"
                min="0"
                step="0.5"
                value={formData.hours}
                onChange={updateField("hours")}
                placeholder="Optional"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 outline-none focus:border-[#843A7F] focus:ring-1 focus:ring-[#843A7F]/20"
              />
            </div>
          </div>
        </div>

        {formNotice && (
          <p className={`mt-4 text-sm rounded-xl px-4 py-3 border ${
            noticeType === "success"
              ? "text-emerald-900 bg-emerald-50 border-emerald-100"
              : "text-amber-900 bg-amber-50 border-amber-100"
          }`}>
            {formNotice}
          </p>
        )}

        <div className="mt-6 pt-5 border-t border-gray-100 flex flex-col sm:flex-row sm:justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="border border-gray-200 hover:bg-gray-50 text-gray-700 text-sm font-semibold px-5 py-2.5 rounded-xl"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            className="bg-[#843A7F] hover:bg-[#6e2e6a] text-white text-sm font-semibold px-6 py-2.5 rounded-xl disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save engagement"}
          </button>
        </div>
      </div>
    </div>
  );
}

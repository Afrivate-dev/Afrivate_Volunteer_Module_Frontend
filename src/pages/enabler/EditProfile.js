import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Camera, Trash2 } from "lucide-react";
import { useUser } from "../../context/UserContext";
import Toast from "../../components/common/Toast";
import { profile, getApiErrorMessage } from "../../services/api";
import ProfilePhotoCropper from "../../components/common/ProfilePhotoCropper";
import {
  PROFILE_PHOTO_ACCEPT,
  PROFILE_PHOTO_HINT,
  validateProfilePhoto,
} from "../../utils/profilePhoto";
import { isValidWebsite, normalizeWebsiteForStorage, WEBSITE_ERROR } from "../../utils/websiteUrl";
import { syncSocialLinksRestApi, socialLinksHaveRestIds } from "../../utils/syncSocialLinks";

const COUNTRIES = ["Nigeria","Kenya","Ghana","South Africa","Tanzania","Uganda","Ethiopia","Rwanda","Senegal","Other"];
const INDUSTRIES = [
  "Technology & Innovation","Education & Training","Healthcare","Finance & Fintech",
  "Agriculture","Creative & Media","Non-profit & NGO","Government","Other",
];

const EditProfile = () => {
  const navigate = useNavigate();
  const { refetchUser } = useUser();
  const fileInputRef = useRef(null);
  const initialSocialLinksRef = useRef([]);
  const [formData, setFormData] = useState({
    name: "", employees: "", role: "", industry: "",
    contact_email: "", address: "", state: "", country: "",
    phone_number: "", website: "", bio: "",
  });
  const [socialLinks, setSocialLinks] = useState([]);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState("");
  const [cropFile, setCropFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState({ isOpen: false, message: "", type: "success" });

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const data = await profile.enablerGet();
      if (data) {
        const base = data.base_details || {};
        setFormData({
          name: data.name || "", employees: data.employees || "", role: data.role || "",
          industry: data.industry || "",
          contact_email: base.contact_email || "", address: base.address || "",
          state: base.state || "", country: base.country || "",
          phone_number: base.phone_number || "", website: base.website || "", bio: base.bio || "",
        });
        setProfilePhotoUrl(base.profile_pic || "");
        const sl = Array.isArray(data.social_links) ? data.social_links : [];
        setSocialLinks(sl);
        initialSocialLinksRef.current = JSON.parse(JSON.stringify(sl));
      }
    } catch (err) {
      console.error("Error loading enabler profile:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = "Edit Profile - AfriVate";
    loadProfile();
  }, [loadProfile]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const photoError = validateProfilePhoto(file);
    if (photoError) {
      setToast({ isOpen: true, message: photoError, type: "error" });
      return;
    }
    setCropFile(file);
  };

  const handleCroppedPhoto = async (file) => {
    const fd = new FormData();
    fd.append("profile_pic", file);
    const res = await profile.picturePatch(fd);
    if (res?.profile_pic) setProfilePhotoUrl(res.profile_pic);
    setCropFile(null);
  };

  const addSocialLink = () => setSocialLinks((prev) => [...prev, { platform_name: "", platform_url: "" }]);
  const removeSocialLink = (i) => setSocialLinks((prev) => prev.filter((_, idx) => idx !== i));
  const updateSocialLink = (i, field, value) => setSocialLinks((prev) => {
    const next = [...prev];
    next[i] = { ...next[i], [field]: value };
    return next;
  });

  const handleSave = async () => {
    const name = (formData.name || "").trim();
    if (!name) {
      setToast({ isOpen: true, message: "An organisation name is needed before this profile can be saved.", type: "error" });
      return;
    }
    if (!isValidWebsite(formData.website)) {
      setToast({ isOpen: true, message: WEBSITE_ERROR, type: "error" });
      return;
    }
    setSaving(true);
    try {
      const filteredLinks = socialLinks
        .map((l) => ({ id: l.id, platform_name: (l.platform_name || "").trim(), platform_url: (l.platform_url || "").trim() }))
        .filter((l) => l.platform_name || l.platform_url);
      const useRest = socialLinksHaveRestIds(initialSocialLinksRef.current) || socialLinksHaveRestIds(filteredLinks);
      const payload = {
        name,
        employees: formData.employees || null,
        role: formData.role || null,
        industry: formData.industry || "",
        base_details: {
          contact_email: formData.contact_email || "",
          phone_number: formData.phone_number || "",
          address: formData.address || "",
          state: formData.state || "",
          country: formData.country || "",
          website: normalizeWebsiteForStorage(formData.website),
          bio: formData.bio || "",
        },
      };
      if (!useRest) payload.social_links = filteredLinks.map(({ platform_name, platform_url }) => ({ platform_name, platform_url }));
      await profile.enablerPatch(payload);
      if (useRest) await syncSocialLinksRestApi(initialSocialLinksRef.current, filteredLinks);
      const fresh = await profile.enablerGet();
      const newSl = Array.isArray(fresh.social_links) ? fresh.social_links : [];
      setSocialLinks(newSl);
      initialSocialLinksRef.current = JSON.parse(JSON.stringify(newSl));
      await refetchUser();
      setToast({ isOpen: true, message: "Profile updated successfully!", type: "success" });
      setTimeout(() => navigate("/enabler/profile"), 1200);
    } catch (err) {
      const rawMsg = getApiErrorMessage(err) || err.message || "";
      const msg = (rawMsg.toLowerCase().includes("website") || rawMsg.toLowerCase().includes("enter a valid url"))
        ? "Please enter a valid website URL (e.g. https://yourwebsite.com) or leave it blank"
        : rawMsg || "Failed to save profile. Please try again.";
      setToast({ isOpen: true, message: msg, type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const inputCls = "w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#8D4087] bg-white";

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA]">
        <div className="pt-4 flex justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#8D4087] border-t-transparent" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] font-sans">

      <div>
        {/* Purple Header */}
        <div style={{ background: "linear-gradient(104.04deg, #8D4087 0%, #651F5F 100%)" }}
          className="px-4 sm:px-8 py-6 sm:py-8 flex items-center gap-4">
          <button onClick={() => navigate("/enabler/profile")}
            className="text-white hover:text-purple-200 transition-colors text-xl">←</button>
          <h1 className="text-2xl font-bold text-white">Edit Profile</h1>
        </div>

        {/* Form Card */}
        <div className="max-w-2xl mx-auto px-4 py-8">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-8 space-y-6">

            {/* Logo Upload */}
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="w-20 h-20 rounded-full bg-gray-100 overflow-hidden flex items-center justify-center">
                  {profilePhotoUrl
                    ? <img src={profilePhotoUrl} alt="Logo" className="w-full h-full object-cover" />
                    : <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.5"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-4h6v4"/></svg>}
                </div>
                <button type="button" onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-0 right-0 w-7 h-7 bg-[#8D4087] rounded-full flex items-center justify-center text-white hover:bg-[#651F5F]">
                  <Camera size={13} />
                </button>
                <input type="file" accept={PROFILE_PHOTO_ACCEPT} ref={fileInputRef} onChange={handlePhotoChange} className="hidden" />
              </div>
              <div>
                <p className="font-semibold text-gray-800">Organisation logo</p>
                <p className="text-xs text-gray-400">{PROFILE_PHOTO_HINT} Suggested size: 400×400px.</p>
              </div>
            </div>

            {/* Company Name + Position */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1.5">Organisation name</label>
                <input name="name" value={formData.name} onChange={handleInputChange}
                  placeholder="Innovative Solutions Group" className={inputCls} />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1.5">Your position</label>
                <input name="role" value={formData.role} onChange={handleInputChange}
                  placeholder="Chief Executive Officer" className={inputCls} />
              </div>
            </div>

            <div>
              <label className="block text-sm text-gray-600 mb-1.5">Industry</label>
              <div className="relative">
                <select name="industry" value={formData.industry} onChange={handleInputChange}
                  className={inputCls + " appearance-none pr-8"}>
                  <option value="">Select industry</option>
                  {INDUSTRIES.map((ind) => <option key={ind} value={ind}>{ind}</option>)}
                </select>
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">▾</span>
              </div>
            </div>

            <div>
              <label className="block text-sm text-gray-600 mb-1.5">About the organisation</label>
              <textarea name="bio" value={formData.bio} onChange={handleInputChange} rows={4}
                placeholder="A concise overview of your organisation and its objectives..."
                className={inputCls + " resize-none"} />
            </div>

            {/* Email + Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1.5">Email address</label>
                <input type="email" name="contact_email" value={formData.contact_email} onChange={handleInputChange}
                  placeholder="info@company.com" className={inputCls} />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1.5">Contact number</label>
                <input type="tel" name="phone_number" value={formData.phone_number} onChange={handleInputChange}
                  placeholder="+234 …" className={inputCls} />
              </div>
            </div>

            {/* Location + Website */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1.5">Location</label>
                <div className="relative">
                  <select name="country" value={formData.country} onChange={handleInputChange}
                    className={inputCls + " appearance-none pr-8"}>
                    <option value="">Select country</option>
                    {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">▾</span>
                </div>
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1.5">Official Website</label>
                <input type="url" name="website" value={formData.website} onChange={handleInputChange}
                  placeholder="https://www.company.com" className={inputCls} />
                {!isValidWebsite(formData.website) ? (
                  <p className="text-xs text-red-600 mt-1">{WEBSITE_ERROR}</p>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1.5">State</label>
                <input name="state" value={formData.state} onChange={handleInputChange}
                  placeholder="State" className={inputCls} />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1.5">Address</label>
                <input name="address" value={formData.address} onChange={handleInputChange}
                  placeholder="Street, city" className={inputCls} />
              </div>
            </div>

            <hr className="border-gray-100" />

            {/* Social Media Links */}
            <div>
              <h3 className="font-semibold text-gray-800 mb-3">Social Media Links</h3>
              <div className="space-y-2">
                {socialLinks.map((link, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input value={link.platform_name || ""} onChange={(e) => updateSocialLink(i, "platform_name", e.target.value)}
                      placeholder="Platform (e.g. LinkedIn)"
                      className="w-36 border border-gray-200 rounded-xl px-3 py-3 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#8D4087] shrink-0" />
                    <input value={link.platform_url || ""} onChange={(e) => updateSocialLink(i, "platform_url", e.target.value)}
                      placeholder="https://linkedin.com/in/..."
                      className="flex-1 border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#8D4087]" />
                    <button type="button" onClick={() => removeSocialLink(i)}
                      className="text-red-400 hover:text-red-600 shrink-0"><Trash2 size={16} /></button>
                  </div>
                ))}
              </div>
              <button type="button" onClick={addSocialLink}
                className="mt-3 text-[#8D4087] text-sm font-semibold hover:underline flex items-center gap-1">
                + Insert link
              </button>
            </div>

            <hr className="border-gray-100" />

            {/* Actions */}
            <div className="flex items-center justify-center gap-3 pt-2">
              <button type="button" onClick={() => navigate("/enabler/profile")}
                className="px-8 py-3 rounded-xl border border-gray-200 text-gray-600 font-semibold text-sm hover:bg-gray-50 transition-colors">
                Discard changes
              </button>
              <button type="button" onClick={handleSave} disabled={saving}
                className="px-8 py-3 rounded-xl bg-[#8D4087] text-white font-semibold text-sm hover:bg-[#651F5F] transition-colors disabled:opacity-50">
                {saving ? "Saving..." : "Update profile"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <Toast isOpen={toast.isOpen} message={toast.message} type={toast.type}
        onClose={() => setToast({ isOpen: false, message: "", type: "success" })} />
      {cropFile && (
        <ProfilePhotoCropper
          file={cropFile}
          onCancel={() => setCropFile(null)}
          onConfirm={async (file) => {
            try {
              await handleCroppedPhoto(file);
            } catch (err) {
              setToast({ isOpen: true, message: getApiErrorMessage(err) || "Failed to upload photo.", type: "error" });
              throw err;
            }
          }}
        />
      )}
    </div>
  );
};

export default EditProfile;

import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Toast from "../../components/common/Toast";
import { organization, profile, getApiErrorMessage } from "../../services/api";
import { useUser } from "../../context/UserContext";
import { enablerProfileComplete } from "../../utils/profileComplete";
import { ensureCurrentOrganisation } from "../../utils/orgVerification";
import { isValidWebsite, normalizeWebsiteForStorage, WEBSITE_ERROR } from "../../utils/websiteUrl";

const BIO_MAX_LENGTH = 150;

const inputCls = "w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#8D4087] bg-white";

const EnablerProfileSetup = () => {
  const navigate = useNavigate();
  const { refetchUser } = useUser();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [existingProfile, setExistingProfile] = useState(null);
  const [toast, setToast] = useState({ isOpen: false, message: "", type: "error" });

  useEffect(() => {
    document.title = "Organisation Profile Setup - AfriVate";
  }, []);

  const [formData, setFormData] = useState({
    name: "",
    bio: "",
    contact_name: "",
    contact_email: "",
    phone_number: "",
    address: "",
    state: "",
    country: "",
    website: "",
    employees: "",
    role: "",
    social_links: [],
  });

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const data = await profile.enablerGet();
        if (data) {
          setExistingProfile(data);
          const base = data.base_details || {};
          setFormData(prev => ({
            ...prev,
            name: data.name || prev.name,
            bio: base.bio || prev.bio,
            contact_email: base.contact_email || prev.contact_email,
            contact_name: data.contact_name || prev.contact_name,
            phone_number: base.phone_number || prev.phone_number,
            address: base.address || prev.address,
            state: base.state || prev.state,
            country: base.country || prev.country,
            website: base.website || prev.website,
            employees: data.employees != null && data.employees !== "" ? String(data.employees) : prev.employees,
            role: data.role || prev.role,
            social_links: data.social_links || prev.social_links,
          }));
        }
      } catch (err) {
        console.log("No existing profile found, proceeding with setup");
      } finally {
        setInitialLoading(false);
      }
    };
    loadProfile();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleProceed = async () => {
    if (currentStep < 3) {
      setCurrentStep(currentStep + 1);
      return;
    }

    const name = (formData.name || "").trim();
    const role = (formData.role || "").trim();
    const bio = (formData.bio || "").trim();
    if (!name) {
      setCurrentStep(1);
      setToast({ isOpen: true, message: "An organisation name is needed before this profile can be saved.", type: "error" });
      return;
    }
    if (!bio) {
      setCurrentStep(1);
      setToast({ isOpen: true, message: "A short bio is needed before this profile can be saved.", type: "error" });
      return;
    }
    if (bio.length > BIO_MAX_LENGTH) {
      setCurrentStep(1);
      setToast({ isOpen: true, message: `The bio can be at most ${BIO_MAX_LENGTH} characters.`, type: "error" });
      return;
    }
    if (!role) {
      setToast({ isOpen: true, message: "Your role is needed before this profile can be saved.", type: "error" });
      return;
    }
    if (!isValidWebsite(formData.website)) {
      setToast({ isOpen: true, message: WEBSITE_ERROR, type: "error" });
      return;
    }

    setLoading(true);
    setToast(prev => ({ ...prev, isOpen: false }));
    try {
      const employeesVal = formData.employees === "" || formData.employees == null
        ? null
        : parseInt(formData.employees, 10);
      const employees = employeesVal == null || Number.isNaN(employeesVal) ? null : employeesVal;

      const baseDetails = {
        contact_email: formData.contact_email || "",
        address: formData.address || "",
        state: formData.state || "",
        country: formData.country || "",
        phone_number: formData.phone_number || "",
        website: normalizeWebsiteForStorage(formData.website),
        bio,
      };
      if (existingProfile?.base_details?.id != null) {
        baseDetails.id = existingProfile.base_details.id;
      }

      const profileData = {
        name,
        employees,
        role,
        contact_name: formData.contact_name || "",
        base_details: baseDetails,
        social_links: Array.isArray(formData.social_links) ? formData.social_links : [],
      };

      let savedProfile = null;
      if (existingProfile?.id != null) {
        try {
          savedProfile = await profile.enablerUpdate(profileData);
        } catch (updateErr) {
          try {
            savedProfile = await profile.enablerPatch(profileData);
          } catch (_) {
            throw updateErr;
          }
        }
      } else {
        try {
          savedProfile = await profile.enablerPatch(profileData);
        } catch (patchErr) {
          try {
            savedProfile = await profile.enablerUpdate(profileData);
          } catch (_) {
            throw patchErr;
          }
        }
      }

      const fresh = savedProfile?.id != null ? savedProfile : await profile.enablerGet();
      if (!enablerProfileComplete(fresh)) {
        setToast({
          isOpen: true,
          message: "The profile was sent, but the organisation name or your role is still missing. Please check those fields and try again.",
          type: "error",
        });
        return;
      }

      try {
        await ensureCurrentOrganisation(organization, fresh);
      } catch (orgErr) {
        console.error("Organisation record could not be created after profile save", orgErr);
      }

      await refetchUser();
      navigate("/enabler/dashboard");
    } catch (err) {
      console.error("Error saving profile:", err);
      const rawMsg = getApiErrorMessage(err) || "";
      const lower = rawMsg.toLowerCase();
      let msg = rawMsg || "Failed to save profile. Please try again.";
      if (lower.includes("website") || lower.includes("enter a valid url")) {
        msg = "Please enter a valid website URL (e.g. https://yourwebsite.com) or leave it blank";
      } else if (lower.includes("bio") && lower.includes("150")) {
        msg = `The bio can be at most ${BIO_MAX_LENGTH} characters.`;
      }
      setToast({ isOpen: true, message: msg, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const missingFields = () => {
    const missing = [];
    if (currentStep === 1) {
      if (!formData.name.trim()) missing.push("organisation name");
      if (!formData.bio.trim()) missing.push("bio");
      if (formData.bio.trim().length > BIO_MAX_LENGTH) missing.push(`bio under ${BIO_MAX_LENGTH} characters`);
    } else if (currentStep === 2) {
      if (!formData.contact_email.trim()) missing.push("contact email");
      if (!formData.country.trim()) missing.push("country");
      if (!formData.state.trim()) missing.push("state");
      if (!formData.address.trim()) missing.push("address");
    } else if (currentStep === 3) {
      if (!formData.employees.trim()) missing.push("number of employees");
      if (!formData.role.trim()) missing.push("your role");
    }
    return missing;
  };

  const canProceed = () => missingFields().length === 0;

  const stepLabels = ["Profile Info", "Contact", "Business"];

  if (initialLoading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] font-sans">
        <div className="flex justify-center items-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#8D4087] border-t-transparent" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] font-sans">
      <Toast
        isOpen={toast.isOpen}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, isOpen: false }))}
      />

      {/* Purple gradient header */}
      <div>
        <div style={{ background: "linear-gradient(104.04deg, #8D4087 0%, #651F5F 100%)" }} className="px-4 sm:px-8 py-6 sm:py-8">
          <div className="max-w-2xl mx-auto">
            <h1 className="text-2xl font-bold text-white mb-1">Organisation Profile Setup</h1>
            <p className="text-purple-200 text-sm">Complete your profile to connect with volunteers</p>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Step indicator */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-4">
          <div className="flex items-center justify-between">
            {[1, 2, 3].map((step, idx) => (
              <React.Fragment key={step}>
                <div className="flex flex-col items-center gap-1">
                  <button
                    onClick={() => setCurrentStep(step)}
                    className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm transition-all ${
                      currentStep === step
                        ? "text-white shadow-md"
                        : currentStep > step
                        ? "text-white"
                        : "bg-gray-100 text-gray-400"
                    }`}
                    style={currentStep >= step ? { background: "linear-gradient(104.04deg, #8D4087 0%, #651F5F 100%)" } : {}}
                  >
                    {currentStep > step ? (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
                    ) : step}
                  </button>
                  <span className={`text-xs font-medium ${currentStep === step ? "text-[#8D4087]" : "text-gray-400"}`}>
                    {stepLabels[idx]}
                  </span>
                </div>
                {idx < 2 && (
                  <div className={`flex-1 h-0.5 mx-3 rounded-full ${currentStep > step ? "bg-[#8D4087]" : "bg-gray-200"}`} />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Step 1: Profile Info */}
        {currentStep === 1 && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-gray-900 mb-0.5">Set up your profile</h2>
              <p className="text-gray-500 text-xs">Tell volunteers about your organisation</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Organisation name *</label>
              <input type="text" name="name" value={formData.name} onChange={handleInputChange}
                placeholder="Your organisation name" className={inputCls} required />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Bio *</label>
              <textarea name="bio" value={formData.bio} onChange={handleInputChange}
                placeholder="Describe your organisation and mission"
                rows="4" maxLength={BIO_MAX_LENGTH} className={inputCls + " resize-none"} required />
              <p className="text-xs text-gray-400 mt-1">{(formData.bio || "").length}/{BIO_MAX_LENGTH} characters</p>
            </div>

            {missingFields().length > 0 && (
              <p className="text-xs text-amber-700">Still needed: {missingFields().join(", ")}.</p>
            )}
            <div className="flex justify-end pt-2">
              <button onClick={handleProceed} disabled={!canProceed() || loading}
                className="px-6 py-2.5 rounded-xl font-semibold text-white text-sm transition-all disabled:cursor-not-allowed disabled:opacity-50"
                style={{ background: canProceed() && !loading ? "linear-gradient(104.04deg, #8D4087 0%, #651F5F 100%)" : undefined, backgroundColor: !canProceed() || loading ? "#d1d5db" : undefined }}>
                Next
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Contact Information */}
        {currentStep === 2 && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-gray-900 mb-0.5">Contact information</h2>
              <p className="text-gray-500 text-xs">Help volunteers reach you</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Contact email *</label>
              <input type="email" name="contact_email" value={formData.contact_email} onChange={handleInputChange}
                placeholder="contact@example.com" className={inputCls} required />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Contact person</label>
              <input type="text" name="contact_name" value={formData.contact_name} onChange={handleInputChange}
                placeholder="Name of the person volunteers should ask for" className={inputCls} />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Phone number</label>
              <input type="tel" name="phone_number" value={formData.phone_number} onChange={handleInputChange}
                placeholder="+234..." className={inputCls} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Country *</label>
                <select name="country" value={formData.country} onChange={handleInputChange}
                  className={inputCls} required>
                  <option value="">Select country</option>
                  <option value="Nigeria">Nigeria</option>
                  <option value="Kenya">Kenya</option>
                  <option value="Ghana">Ghana</option>
                  <option value="South Africa">South Africa</option>
                  <option value="Tanzania">Tanzania</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">State *</label>
                <input type="text" name="state" value={formData.state} onChange={handleInputChange}
                  placeholder="State" className={inputCls} required />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Address *</label>
              <input type="text" name="address" value={formData.address} onChange={handleInputChange}
                placeholder="Full address" className={inputCls} required />
            </div>

            {missingFields().length > 0 && (
              <p className="text-xs text-amber-700">Still needed: {missingFields().join(", ")}.</p>
            )}
            <div className="flex justify-between pt-2">
              <button onClick={() => setCurrentStep(1)}
                className="px-6 py-2.5 rounded-xl font-semibold text-[#8D4087] text-sm border border-[#8D4087] hover:bg-purple-50 transition-colors">
                Back
              </button>
              <button onClick={handleProceed} disabled={!canProceed() || loading}
                className="px-6 py-2.5 rounded-xl font-semibold text-white text-sm transition-all disabled:cursor-not-allowed disabled:opacity-50"
                style={{ background: canProceed() && !loading ? "linear-gradient(104.04deg, #8D4087 0%, #651F5F 100%)" : undefined, backgroundColor: !canProceed() || loading ? "#d1d5db" : undefined }}>
                Next
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Business Info */}
        {currentStep === 3 && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-gray-900 mb-0.5">Business Information</h2>
              <p className="text-gray-500 text-xs">Add your business details to complete your profile</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Website</label>
              <input type="url" name="website" value={formData.website} onChange={handleInputChange}
                placeholder="https://yourwebsite.com (optional)" className={inputCls} />
              {!isValidWebsite(formData.website) ? (
                <p className="text-xs text-red-600 mt-1">{WEBSITE_ERROR}</p>
              ) : (
                <p className="text-xs text-gray-400 mt-1">Include https:// or leave blank</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Number of employees *</label>
              <input type="text" name="employees" value={formData.employees} onChange={handleInputChange}
                placeholder="e.g. 50" className={inputCls} required />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Your role *</label>
              <input type="text" name="role" value={formData.role} onChange={handleInputChange}
                placeholder="e.g. CEO, Programme Manager" className={inputCls} required />
            </div>

            <div className="rounded-xl border border-purple-100 bg-purple-50 px-4 py-3">
              <p className="text-sm text-gray-700">
                CAC certificates and other verification files are uploaded in the Verification Centre after this profile is saved. They are not stored as volunteer credentials.
              </p>
            </div>

            {missingFields().length > 0 && (
              <p className="text-xs text-amber-700">Still needed: {missingFields().join(", ")}.</p>
            )}
            <div className="flex justify-between pt-2">
              <button onClick={() => setCurrentStep(2)}
                className="px-6 py-2.5 rounded-xl font-semibold text-[#8D4087] text-sm border border-[#8D4087] hover:bg-purple-50 transition-colors">
                Back
              </button>
              <button onClick={handleProceed} disabled={!canProceed() || loading}
                className="px-6 py-2.5 rounded-xl font-semibold text-white text-sm transition-all disabled:cursor-not-allowed disabled:opacity-50"
                style={{ background: canProceed() && !loading ? "linear-gradient(104.04deg, #8D4087 0%, #651F5F 100%)" : undefined, backgroundColor: !canProceed() || loading ? "#d1d5db" : undefined }}>
                {loading ? "Saving..." : "Complete Setup"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EnablerProfileSetup;

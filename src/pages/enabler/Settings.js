import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Lock, User, FileText, Trash2, Upload } from "lucide-react";
import OrganizationLayout from "../../components/layout/OrganizationLayout";
import Modal from "../../components/common/Modal";
import Toast from "../../components/common/Toast";
import PasswordRequirements, { isPasswordValid } from "../../components/common/PasswordRequirements";
import { profile, auth, organization, downloadAccountData, getApiErrorMessage } from "../../services/api";
import { PROFILE_DOCUMENT_HINT, validateMaxFileSize } from "../../utils/documentLimits";
import { ensureCurrentOrganisation, loadCurrentOrganisation } from "../../utils/orgVerification";
import { useUser } from "../../context/UserContext";

const Settings = () => {
  const navigate = useNavigate();
  const { logout } = useUser();
  const documentInputRef = useRef(null);

  useEffect(() => { document.title = "Organisation Settings - AfriVate"; }, []);

  const [formData, setFormData] = useState({
    name: "",
    currentPassword: "", newPassword: "", confirmNewPassword: "",
  });
  const [profilePhotoUrl, setProfilePhotoUrl] = useState("");
  const [credentials, setCredentials] = useState([]);
  const [orgId, setOrgId] = useState(null);
  const [documentFile, setDocumentFile] = useState(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ isOpen: false });
  const [toast, setToast] = useState({ isOpen: false, message: "", type: "success" });
  const [loading, setLoading] = useState(true);
  const [loadNote, setLoadNote] = useState("");
  const [missingOrg, setMissingOrg] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setMissingOrg(false);
    const problems = [];
    let profileData = null;
    try {
      profileData = await profile.enablerGet();
      if (profileData) {
        setFormData((prev) => ({
          ...prev,
          name: profileData.name || "",
        }));
      }
    } catch {
      problems.push("Your organisation profile could not be loaded. Open Edit organisation profile and try again.");
    }
    try {
      const picData = await profile.pictureGet();
      if (picData?.profile_pic) setProfilePhotoUrl(picData.profile_pic);
    } catch {
      problems.push("Your logo could not be loaded.");
    }
    try {
      let currentOrg = await loadCurrentOrganisation(organization);
      if (!currentOrg?.id && profileData) {
        try {
          currentOrg = await ensureCurrentOrganisation(organization, profileData);
        } catch {
          currentOrg = null;
        }
      }
      setOrgId(currentOrg?.id || null);
      if (currentOrg?.id) {
        const docs = await organization.documents.list(currentOrg.id);
        setCredentials(Array.isArray(docs) ? docs : Array.isArray(docs?.results) ? docs.results : []);
      } else {
        setCredentials([]);
        setMissingOrg(true);
      }
    } catch {
      problems.push("Your documents could not be loaded.");
    }
    setLoadNote(problems.join(" "));
    setLoading(false);
  }, []);

  useEffect(() => { loadProfile(); }, [loadProfile]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleChangePassword = async () => {
    const old_password = formData.currentPassword.trim();
    const new_password = formData.newPassword.trim();
    const confirm_password = formData.confirmNewPassword.trim();
    if (!old_password || !new_password || !confirm_password) {
      setToast({ isOpen: true, message: "All password fields are required.", type: "error" }); return;
    }
    if (!isPasswordValid(new_password)) {
      setToast({ isOpen: true, message: "New password doesn't meet all the requirements listed below the field.", type: "error" }); return;
    }
    if (new_password !== confirm_password) {
      setToast({ isOpen: true, message: "New passwords do not match.", type: "error" }); return;
    }
    try {
      await auth.changePassword({ old_password, new_password, confirm_password });
      setFormData((p) => ({ ...p, currentPassword: "", newPassword: "", confirmNewPassword: "" }));
      setToast({ isOpen: true, message: "Password updated.", type: "success" });
    } catch (err) {
      setToast({ isOpen: true, message: getApiErrorMessage(err) || "Could not change password.", type: "error" });
    }
  };

  const handleDocumentUpload = async () => {
    if (!documentFile) return;
    if (!orgId) {
      setToast({ isOpen: true, message: "Save the organisation record before uploading this document.", type: "error" });
      return;
    }
    const sizeError = validateMaxFileSize(documentFile);
    if (sizeError) {
      setToast({ isOpen: true, message: sizeError, type: "error" });
      return;
    }
    setUploadingDoc(true);
    try {
      await organization.documents.create(orgId, "other", documentFile);
      const docs = await organization.documents.list(orgId);
      setCredentials(Array.isArray(docs) ? docs : Array.isArray(docs?.results) ? docs.results : []);
      setDocumentFile(null);
      if (documentInputRef.current) documentInputRef.current.value = "";
      setToast({ isOpen: true, message: "Document uploaded.", type: "success" });
    } catch (err) {
      setToast({ isOpen: true, message: getApiErrorMessage(err) || "Failed to upload document.", type: "error" });
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleDeleteCredential = async (id) => {
    try {
      await organization.documents.delete(id);
      setCredentials((prev) => prev.filter((c) => c.id !== id));
      setToast({ isOpen: true, message: "Document removed.", type: "success" });
    } catch (err) {
      setToast({ isOpen: true, message: getApiErrorMessage(err) || "Failed to remove document.", type: "error" });
    }
  };

  const confirmDeleteAccount = async () => {
    setDeleteModal({ isOpen: false });
    try {
      await auth.deleteAccount();
      await logout();
      navigate("/login", { replace: true });
    } catch (err) {
      setToast({ isOpen: true, message: getApiErrorMessage(err) || "Could not delete account.", type: "error" });
    }
  };

  const handleDownloadData = async () => {
    try {
      await downloadAccountData();
      setToast({ isOpen: true, message: "Your data download has started.", type: "success" });
    } catch (err) {
      setToast({ isOpen: true, message: getApiErrorMessage(err) || "Could not download your data.", type: "error" });
    }
  };

  const inputCls = "w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#8D4087] bg-white";
  const cardCls = "bg-white rounded-2xl border border-gray-100 shadow-sm p-3 sm:p-6";

  if (loading) {
    return (
      <OrganizationLayout activeItem="Settings" fullWidth>
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#8D4087] border-t-transparent" />
        </div>
      </OrganizationLayout>
    );
  }

  return (
    <OrganizationLayout activeItem="Settings" fullWidth>
      <div>
        {/* Purple Header */}
        <div style={{ background: "linear-gradient(104.04deg, #8D4087 0%, #651F5F 100%)" }}
          className="px-4 sm:px-8 py-6 sm:py-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Settings</h1>
            <p className="text-purple-200 text-sm mt-1">Manage your profile, password, and account.</p>
          </div>
          <button type="button" onClick={() => navigate("/enabler/edit-profile")}
            className="border border-white text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-white hover:text-[#651F5F] transition-colors flex items-center gap-2">
            Edit organisation profile
          </button>
        </div>

        <div className="max-w-3xl mx-auto px-3 sm:px-6 py-4 sm:py-8 space-y-5">
          {loadNote && (
            <p className="text-sm text-amber-800 bg-amber-50 border border-amber-100 rounded-xl px-4 py-3">{loadNote}</p>
          )}
          {missingOrg && (
            <p className="text-sm text-amber-800 bg-amber-50 border border-amber-100 rounded-xl px-4 py-3">
              Documents can be uploaded after the organisation record is saved.{" "}
              <button type="button" onClick={() => navigate("/enabler/edit-profile")} className="font-semibold text-[#8D4087] hover:underline">
                Complete organisation profile
              </button>
              {" "}or open the{" "}
              <button type="button" onClick={() => navigate("/enabler/verification-status")} className="font-semibold text-[#8D4087] hover:underline">
                Verification Centre
              </button>
              .
            </p>
          )}

          <div className={cardCls}>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl bg-gray-100 overflow-hidden flex items-center justify-center shrink-0">
                {profilePhotoUrl
                  ? <img src={profilePhotoUrl} alt="" className="w-full h-full object-cover" />
                  : <span className="text-lg font-bold text-[#8D4087]">{(formData.name || "O").charAt(0)}</span>}
              </div>
              <div className="min-w-0">
                <h2 className="font-bold text-gray-900">{formData.name || "Organisation profile"}</h2>
                <p className="text-xs text-gray-600 mt-1">Name, logo, and organisation details are edited in one place.</p>
                <div className="flex flex-wrap gap-3 mt-2">
                  <button type="button" onClick={() => navigate("/enabler/profile")} className="text-xs font-semibold text-[#8D4087] hover:underline">
                    View organisational profile
                  </button>
                  <button type="button" onClick={() => navigate("/enabler/edit-profile")} className="text-xs font-semibold text-[#8D4087] hover:underline">
                    Edit organisation profile
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Security & Privacy */}
          <div className={cardCls}>
            <h2 className="font-bold text-gray-900 flex items-center gap-2 mb-4"><Lock size={16} className="text-[#8D4087]" /> Security and privacy</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-gray-500 mb-1.5">Current password</label>
                <input type="password" name="currentPassword" value={formData.currentPassword} onChange={handleInputChange}
                  placeholder="••••••••" className={inputCls} />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1.5">New password</label>
                <input type="password" name="newPassword" value={formData.newPassword} onChange={handleInputChange}
                  placeholder="••••••••" className={inputCls} />
                <PasswordRequirements password={formData.newPassword} />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1.5">Confirm new password</label>
                <input type="password" name="confirmNewPassword" value={formData.confirmNewPassword} onChange={handleInputChange}
                  placeholder="••••••••" className={inputCls} />
              </div>
            </div>
            <button type="button" onClick={handleChangePassword}
              className="mt-4 text-[#8D4087] text-sm font-semibold hover:underline">
              Update password →
            </button>
          </div>

          {/* Legacy Authentication */}
          <div className="border-2 border-dashed border-purple-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-purple-50/40">
            <div className="flex items-center gap-3 min-w-0">
              <User size={20} className="text-[#8D4087] shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-800">Email and password sign-in</p>
                <p className="text-xs text-gray-500">Signed in with Google? Add a password so you can also sign in with your email.</p>
              </div>
            </div>
            <button onClick={() => navigate("/set-password")}
              className="text-[#8D4087] text-sm font-semibold hover:underline whitespace-nowrap shrink-0 self-start sm:self-auto">
              Set a password
            </button>
          </div>

          {/* Organisation Documents */}
          <div className={cardCls}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-gray-900 flex items-center gap-2"><FileText size={16} className="text-[#8D4087]" /> Organisation documents</h2>
              <label className="border border-[#8D4087] text-[#8D4087] px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer hover:bg-purple-50 flex items-center gap-1.5">
                <Upload size={13} /> Upload new
                <input ref={documentInputRef} type="file" accept=".pdf,.png,.jpeg,.jpg,.webp"
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    if (f) {
                      const sizeError = validateMaxFileSize(f);
                      if (sizeError) {
                        setToast({ isOpen: true, message: sizeError, type: "error" });
                        e.target.value = "";
                        return;
                      }
                    }
                    setDocumentFile(f);
                  }} className="sr-only" />
              </label>
            </div>
            <p className="text-xs text-gray-400 mb-3">{PROFILE_DOCUMENT_HINT} These files go to organisation verification, not volunteer credentials.</p>
            {documentFile && (
              <div className="mb-4 bg-gray-50 rounded-xl p-3">
                <p className="text-xs text-gray-400 mb-2 break-all">File: {documentFile.name}</p>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <p className="flex-1 text-sm text-gray-700">Upload this file to organisation verification.</p>
                  <div className="flex items-center gap-2 shrink-0">
                    <button onClick={handleDocumentUpload} disabled={uploadingDoc}
                      className="bg-[#8D4087] text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-[#651F5F] disabled:opacity-50">
                      {uploadingDoc ? "Uploading..." : "Upload"}
                    </button>
                    <button onClick={() => { setDocumentFile(null); if (documentInputRef.current) documentInputRef.current.value = ""; }}
                      className="text-gray-400 hover:text-gray-600 text-sm px-2">✕</button>
                  </div>
                </div>
              </div>
            )}
            {credentials.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-4">No documents uploaded yet.</p>
            ) : (
              <div className="space-y-3">
                {credentials.map((cred) => {
                  return (
                    <div key={cred.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-purple-100 flex items-center justify-center shrink-0"><FileText size={18} className="text-[#8D4087]" /></div>
                        <p className="text-sm font-semibold text-gray-800 truncate">{cred.document_type || cred.document_name || "Document"}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {cred.review_status === "approved" || cred.is_verified
                          ? <span className="text-xs font-semibold bg-green-100 text-green-700 px-2.5 py-1 rounded-full">Verified</span>
                          : <span className="text-xs font-semibold bg-orange-100 text-orange-600 px-2.5 py-1 rounded-full">Pending review</span>}
                        <button onClick={() => handleDeleteCredential(cred.id)}
                          className="text-gray-400 hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className={cardCls}>
            <h2 className="font-bold text-gray-900 mb-1">Your data</h2>
            <p className="text-sm text-gray-500 mb-4">Download a copy of your account, profile, applications, and saved opportunities.</p>
            <button type="button" onClick={handleDownloadData}
              className="border border-gray-200 text-gray-800 px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-gray-50 transition-colors">
              Download my data
            </button>
          </div>

          {/* Delete Account */}
          <div className={cardCls}>
            <h2 className="font-bold text-red-600 mb-1">Delete account permanently</h2>
            <p className="text-sm text-gray-500 mb-4">Once you delete your account, there is no going back. Please be certain.</p>
            <button onClick={() => setDeleteModal({ isOpen: true })}
              className="bg-red-600 text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-red-700 transition-colors flex items-center gap-2">
              <Trash2 size={15} /> Delete account
            </button>
          </div>

        </div>
      </div>

      <Modal isOpen={deleteModal.isOpen} onClose={() => setDeleteModal({ isOpen: false })}
        onConfirm={confirmDeleteAccount} title="Delete account"
        message="Are you sure you want to delete your account? This action cannot be undone."
        confirmText="Delete account" type="danger" />

      <Toast isOpen={toast.isOpen} message={toast.message} type={toast.type}
        onClose={() => setToast({ isOpen: false, message: "", type: "success" })} />
    </OrganizationLayout>
  );
};

export default Settings;

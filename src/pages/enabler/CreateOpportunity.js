import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
// import { useUser } from "../../context/UserContext";
import Toast from "../../components/common/Toast";
import { opportunities, organization, profile as profileApi } from "../../services/api";
import { combineDescription, createOpportunityLink } from "../../utils/descriptionUtils";
import {
  loadOrganisationPublishStatus,
  PUBLISH_BLOCKED_MESSAGE,
} from "../../utils/orgVerification";

const STEPS = [
  { num: 1, label: "Basics", sub: "Title and description" },
  { num: 2, label: "Scope", sub: "Responsibilities and requirements" },
  { num: 3, label: "Schedule", sub: "Location and commitment" },
  { num: 4, label: "Review", sub: "Final summary" },
];

const OPP_TYPES = [
  { value: "volunteering", label: "Volunteering" },
  { value: "internship", label: "Internship" },
  { value: "mentorship", label: "Mentorship" },
  { value: "fellowship", label: "Fellowship" },
  { value: "contract", label: "Contract" },
  { value: "full_time", label: "Full-time" },
  { value: "part_time", label: "Part-time" },
];
const WORK_MODES = ["Remote","On-site","Hybrid"];
const TIME_COMMITMENTS = ["Part-time (20h / week)","Full-time (40h / week)","Flexible","Weekends only","Evenings only","Custom"];
const PARTS_OF_DAY = ["Morning", "Afternoon", "Evening"];

const inputCls = "w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#8D4087] bg-white";
const textareaCls = inputCls + " resize-none";

const TipBox = ({ text }) => (
  <div className="bg-purple-50 border-l-4 border-[#8D4087] rounded-r-xl p-4 mb-5 flex items-start gap-2">
    <span className="w-2 h-2 rounded-full bg-[#8D4087] mt-1.5 shrink-0 inline-block"></span>
    <p className="text-sm text-purple-900">{text}</p>
  </div>
);

const CreateOpportunity = () => {
  const navigate = useNavigate();
  // const { user } = useUser();

  const [currentStep, setCurrentStep] = useState(1);
  const [posted, setPosted] = useState(false);
  const [postedOpen, setPostedOpen] = useState(true);
  const [draftId, setDraftId] = useState(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [canPublish, setCanPublish] = useState(false);
  const [publishNote, setPublishNote] = useState("");
  const [formData, setFormData] = useState({
    title: "", description: "", keyResponsibilities: "", requirementsBenefits: "",
    aboutCompany: "", applicationInstructions: "", workModel: "", location: "",
    timeCommitment: "", opportunityType: "", targetApplicants: "",
  });
  const [customHours, setCustomHours] = useState("");
  const [partOfDay, setPartOfDay] = useState("");
  const [customQuestions, setCustomQuestions] = useState([]);
  const [newQuestion, setNewQuestion] = useState("");
  const [showAddQuestion, setShowAddQuestion] = useState(false);
  const [toast, setToast] = useState({ isOpen: false, message: "", type: "success" });
  const [posting, setPosting] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [aboutFromProfile, setAboutFromProfile] = useState("");

  useEffect(() => { document.title = "Create Opportunity - AfriVate"; }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentStep]);

  const goToStep = (step) => {
    setCurrentStep(step);
  };

  useEffect(() => {
    let cancelled = false;
    loadOrganisationPublishStatus(organization, profileApi)
      .then((status) => {
        if (cancelled) return;
        setCanPublish(status.canPublish);
        if (!status.canPublish) {
          setPublishOpen(false);
          setPublishNote(PUBLISH_BLOCKED_MESSAGE);
        } else {
          setPublishOpen(true);
          setPublishNote("");
        }
      })
      .catch(() => {
        if (cancelled) return;
        setCanPublish(false);
        setPublishOpen(false);
        setPublishNote("Verification status could not be loaded. You can still save a draft.");
      });
    profileApi.enablerGet()
      .then((data) => {
        if (cancelled) return;
        const bio = (data?.base_details?.bio || data?.bio || "").trim();
        if (!bio) return;
        setAboutFromProfile(bio);
        setFormData((prev) => (prev.aboutCompany ? prev : { ...prev, aboutCompany: bio }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const addCustomQuestion = () => {
    if (newQuestion.trim()) {
      setCustomQuestions((prev) => [...prev, { id: `q-${Date.now()}`, question: newQuestion.trim() }]);
      setNewQuestion(""); setShowAddQuestion(false);
    }
  };

  const removeCustomQuestion = (id) => setCustomQuestions((prev) => prev.filter((x) => x.id !== id));

  const readError = (err, fallback) => {
    const body = err?.body;
    let msg = err?.message || fallback;
    if (body && typeof body === "object") {
      if (typeof body.detail === "string") msg = body.detail;
      else if (Array.isArray(body.detail)) msg = body.detail.join(". ");
      else {
        const parts = Object.entries(body).map(([k, v]) => Array.isArray(v) ? `${k}: ${v.join(", ")}` : typeof v === "string" ? `${k}: ${v}` : "").filter(Boolean);
        if (parts.length) msg = parts.join(". ");
      }
    }
    return msg;
  };

  const commitmentLabel = () => {
    if (formData.timeCommitment !== "Custom") return formData.timeCommitment;
    const hours = customHours.trim();
    const pieces = [];
    if (hours) pieces.push(`${hours} hours / week`);
    if (partOfDay) pieces.push(partOfDay);
    return pieces.join(", ");
  };

  const buildPayload = (isOpen, link) => {
    const combinedDesc = combineDescription({
      description: formData.description, keyResponsibilities: formData.keyResponsibilities,
      requirementsBenefits: formData.requirementsBenefits, aboutCompany: formData.aboutCompany,
      applicationInstructions: formData.applicationInstructions, location: formData.location,
      workModel: formData.workModel, timeCommitment: commitmentLabel(), customQuestions,
    });
    const targetVal = parseInt(formData.targetApplicants, 10);
    return {
      title: formData.title.trim(), description: combinedDesc,
      opportunity_type: formData.opportunityType,
      link, is_open: isOpen,
      target_applicants: Number.isNaN(targetVal) || targetVal <= 0 ? null : targetVal,
      custom_questions: customQuestions.map((question) => question.question).filter(Boolean),
    };
  };

  const persistOpportunity = async (isOpen) => {
    if (!formData.title.trim() || !formData.description.trim()) {
      throw new Error("Add a title and a description before saving.");
    }
    if (!formData.opportunityType) {
      throw new Error("Choose a type before saving. A missing type is not saved as volunteering.");
    }
    const link = createOpportunityLink(formData.title, formData.opportunityType);
    if (!link.startsWith("https://")) throw new Error("Generated opportunity link must use HTTPS.");
    const body = buildPayload(isOpen, link);
    if (draftId) return opportunities.patch(draftId, body);
    try {
      return await opportunities.create(body);
    } catch (err) {
      const text = JSON.stringify(err?.body || "").toLowerCase();
      if (!text.includes("already exists")) throw err;
      const uniqueLink = `${link.replace(/\/$/, "")}-${Date.now().toString(36)}`.slice(0, 200);
      return opportunities.create(buildPayload(isOpen, uniqueLink));
    }
  };

  const rememberDraft = (saved) => {
    if (saved?.id != null) setDraftId(saved.id);
  };

  const handleSaveDraft = async () => {
    setSavingDraft(true);
    try {
      const saved = await persistOpportunity(false);
      rememberDraft(saved);
      setToast({ isOpen: true, message: "Draft saved. It stays hidden until you post it.", type: "success" });
    } catch (err) {
      setToast({ isOpen: true, message: readError(err, "Could not save the draft."), type: "error" });
    } finally {
      setSavingDraft(false);
    }
  };

  const handlePost = async () => {
    if (publishOpen && !canPublish) {
      setToast({ isOpen: true, message: PUBLISH_BLOCKED_MESSAGE, type: "error" });
      return;
    }
    if (publishOpen && !window.confirm("Publish this opportunity so volunteers can see and apply?")) {
      return;
    }
    setPosting(true);
    try {
      const saved = await persistOpportunity(publishOpen);
      rememberDraft(saved);
      setPostedOpen(publishOpen);
      setPosted(true);
    } catch (err) {
      setToast({ isOpen: true, message: readError(err, "Failed to post opportunity. Please try again."), type: "error" });
    } finally {
      setPosting(false);
    }
  };

  // ── Success Screen ──────────────────────────────────────────────────────────
  if (posted) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] font-sans">
        <div className="max-w-3xl mx-auto px-4 py-12">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-10 text-center mb-6">
            <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <span className="text-white text-2xl">✓</span>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-3">{postedOpen ? "Opportunity posted!" : "Draft saved"}</h1>
            <p className="text-gray-500 max-w-md mx-auto mb-8">
              {postedOpen
                ? "Your opportunity is now live and visible to volunteers. You will receive notifications as soon as candidates begin applying or expressing interest."
                : "This opportunity is hidden from volunteers. It is listed under Posted Opportunities as closed until you publish it."}
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4">
              <button onClick={() => navigate("/enabler/opportunities-posted")}
                className="border border-[#8D4087] text-[#8D4087] px-6 py-3 rounded-xl font-semibold text-sm hover:bg-purple-50 transition-colors flex items-center justify-center gap-2">
                View my opportunities →
              </button>
              <button onClick={() => navigate("/enabler/dashboard")}
                className="bg-[#8D4087] text-white px-6 py-3 rounded-xl font-semibold text-sm hover:bg-[#651F5F] transition-colors">
                Back to Dashboard
              </button>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center mb-4 text-xl">➕</div>
            <h3 className="font-bold text-gray-900 mb-1">Post Another</h3>
            <p className="text-sm text-gray-500">Create another opportunity for volunteers to find.</p>
            <button onClick={() => { setPosted(false); setPostedOpen(true); setDraftId(null); setPublishOpen(true); setCurrentStep(1); setFormData({ title:"",description:"",keyResponsibilities:"",requirementsBenefits:"",aboutCompany: aboutFromProfile,applicationInstructions:"",workModel:"",location:"",timeCommitment:"",opportunityType:"" }); setCustomQuestions([]); }}
              className="mt-3 text-[#8D4087] text-sm font-semibold hover:underline">Post now →</button>
          </div>
        </div>
      </div>
    );
  }

  // ── Sidebar ─────────────────────────────────────────────────────────────────
  const Sidebar = () => (
    <div className="w-full lg:w-60 shrink-0 bg-white rounded-2xl border border-gray-100 shadow-sm p-4 lg:p-5 self-start">
      <p className="sr-only">Opportunity form progress</p>

      {/* Horizontal stepper (mobile / tablet) */}
      <div className="flex items-start lg:hidden">
        {STEPS.map((step, i) => {
          const active = currentStep === step.num;
          const done = currentStep > step.num;
          return (
            <React.Fragment key={step.num}>
              <button
                onClick={() => done && setCurrentStep(step.num)}
                className="flex flex-col items-center gap-1 shrink-0">
                <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
                  active ? "bg-[#8D4087] text-white" : done ? "bg-purple-100 text-[#8D4087]" : "bg-gray-100 text-gray-400"
                }`}>
                  {done ? "✓" : step.num}
                </span>
                <span className={`text-[11px] font-semibold ${active ? "text-[#8D4087]" : done ? "text-gray-700" : "text-gray-400"}`}>{step.label}</span>
              </button>
              {i < STEPS.length - 1 && (
                <div className={`flex-1 h-0.5 mt-4 mx-1 rounded ${done ? "bg-[#8D4087]" : "bg-gray-200"}`} />
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Vertical stepper (desktop) */}
      <div className="hidden lg:block space-y-4">
        {STEPS.map((step, i) => {
          const active = currentStep === step.num;
          const done = currentStep > step.num;
          return (
            <div key={step.num} className="flex items-start gap-3">
              <div className="flex flex-col items-center">
                <button
                  onClick={() => done && setCurrentStep(step.num)}
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
                    active ? "bg-[#8D4087] text-white" : done ? "bg-purple-100 text-[#8D4087]" : "bg-gray-100 text-gray-400"
                  }`}>
                  {done ? "✓" : step.num}
                </button>
                {i < STEPS.length - 1 && (
                  <div className={`w-0.5 h-6 mt-1 ${done ? "bg-[#8D4087]" : "bg-gray-200"}`} />
                )}
              </div>
              <div className="pt-1">
                <p className={`text-sm font-semibold ${active ? "text-[#8D4087]" : done ? "text-gray-700" : "text-gray-400"}`}>{step.label}</p>
                <p className="text-xs text-gray-400">{step.sub}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="hidden lg:block mt-6 bg-purple-50 rounded-xl p-3">
        <p className="text-xs text-[#8D4087] italic">Tip: A specific description helps volunteers decide whether the role fits them.</p>
      </div>
    </div>
  );

  const StepHeader = ({ title, subtitle }) => (
    <div className="mb-5">
      <h2 className="text-xl font-bold text-[#8D4087]">{title}</h2>
      <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAFAFA] font-sans">
      <div>
        {/* Purple Header */}
        <div style={{ background: "linear-gradient(104.04deg, #8D4087 0%, #651F5F 100%)" }} className="px-4 sm:px-8 py-6 sm:py-8">
          <div className="max-w-5xl mx-auto">
            <h1 className="text-2xl sm:text-3xl font-bold text-white">Post an opportunity</h1>
            <p className="text-purple-200 text-sm mt-1">Connect with volunteers who are ready to contribute.</p>
          </div>
        </div>

        {/* Step Content */}
        <div className="max-w-5xl mx-auto px-4 py-5 sm:py-8 flex flex-col lg:flex-row gap-4 lg:gap-6 items-start">
          <Sidebar />

          <div className="flex-1 w-full min-w-0">
            {/* Step 1: Basics */}
            {currentStep === 1 && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6">
                <StepHeader title="Step 1: Basics" subtitle="Tell volunteers what the role is." part="Part 1 of 4" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm text-gray-600 mb-1.5">Opportunity Type</label>
                    <div className="relative">
                      <select name="opportunityType" value={formData.opportunityType} onChange={handleInputChange}
                        className={inputCls + " appearance-none pr-8 capitalize"}>
                        <option value="">Select a type</option>
                        {OPP_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                      </select>
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">▾</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 mb-1.5">Title</label>
                    <input name="title" value={formData.title} onChange={handleInputChange}
                      placeholder="Role title" className={inputCls} />
                  </div>
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1.5">Description</label>
                  <textarea name="description" value={formData.description} onChange={handleInputChange} rows={8}
                    placeholder="Describe the role"
                    className={textareaCls} />
                  <div className="flex items-center justify-between mt-1">
                    <p className="text-xs text-gray-400">Recommended: 200 - 500 words.</p>
                    <p className="text-xs text-gray-400">{formData.description.split(/\s+/).filter(Boolean).length} / 500 words</p>
                  </div>
                </div>
                <hr className="border-gray-100 my-5" />
                {(!formData.title.trim() || !formData.description.trim()) && (
                  <p className="text-xs text-amber-800 mt-3">Add a title and a description to continue.</p>
                )}
                <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-3 mt-4">
                  <button onClick={() => navigate(-1)}
                    className="text-sm text-gray-400 font-semibold hover:text-gray-600 sm:mr-auto w-full sm:w-auto">Cancel</button>
                  <button type="button" onClick={handleSaveDraft} disabled={savingDraft || posting}
                    className="text-sm text-gray-500 font-semibold hover:text-gray-700 disabled:opacity-40 w-full sm:w-auto">
                    {savingDraft ? "Saving..." : "Save as Draft"}
                  </button>
                  <button onClick={() => goToStep(2)} disabled={!formData.title.trim() || !formData.description.trim()}
                    className="bg-[#8D4087] text-white px-6 py-3 rounded-xl font-semibold text-sm hover:bg-[#651F5F] transition-colors disabled:opacity-40 flex items-center justify-center gap-2 w-full sm:w-auto">
                    Next →
                  </button>
                </div>
              </div>
            )}

            {/* Step 2: Details */}
            {currentStep === 2 && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6">
                <StepHeader title="Step 2: Scope" subtitle="Describe the work, requirements, and what the volunteer will do." part="Part 2 of 4" />
                <TipBox text="Tip: Be specific about the skills you need. Volunteers can tell when a role fits them." />
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-sm text-gray-600">Key Responsibilities</label>
                      <span className="text-xs text-gray-400">Required</span>
                    </div>
                    <textarea name="keyResponsibilities" value={formData.keyResponsibilities} onChange={handleInputChange} rows={4}
                      placeholder="List the main tasks"
                      className={textareaCls} />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-sm text-gray-600">Requirements &amp; Benefits</label>
                      <span className="text-xs text-gray-400">Required</span>
                    </div>
                    <textarea name="requirementsBenefits" value={formData.requirementsBenefits} onChange={handleInputChange} rows={4}
                      placeholder="Requirements and benefits"
                      className={textareaCls} />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 mb-1.5">About Your Organisation</label>
                    <textarea name="aboutCompany" value={formData.aboutCompany} onChange={handleInputChange} rows={3}
                      placeholder="About your organisation"
                      className={textareaCls} />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-sm text-gray-600">Application instructions (optional)</label>
                    </div>
                    <textarea name="applicationInstructions" value={formData.applicationInstructions} onChange={handleInputChange} rows={3}
                      placeholder="Optional application notes"
                      className={textareaCls} />
                  </div>
                </div>
                <hr className="border-gray-100 my-5" />
                {(!formData.keyResponsibilities.trim() || !formData.requirementsBenefits.trim()) && (
                  <p className="text-xs text-amber-800 mt-3">Add key responsibilities and requirements to continue.</p>
                )}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <button onClick={() => goToStep(1)}
                    className="border border-gray-200 text-gray-600 px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-gray-50 flex items-center justify-center gap-2 w-full sm:w-auto">
                    ← Back
                  </button>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
                    <button type="button" onClick={handleSaveDraft} disabled={savingDraft || posting}
                      className="text-sm text-gray-500 font-semibold hover:text-gray-700 disabled:opacity-40 w-full sm:w-auto">
                      {savingDraft ? "Saving..." : "Save as Draft"}
                    </button>
                    <button onClick={() => goToStep(3)} disabled={!formData.keyResponsibilities.trim() || !formData.requirementsBenefits.trim()}
                      className="bg-[#8D4087] text-white px-6 py-3 rounded-xl font-semibold text-sm hover:bg-[#651F5F] transition-colors disabled:opacity-40 flex items-center justify-center gap-2 w-full sm:w-auto">
                      Next →
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Logistics */}
            {currentStep === 3 && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6">
                <StepHeader title="Step 3: Schedule" subtitle="Set the location, time commitment, and optional screening questions." part="Part 3 of 4" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm text-gray-600 mb-1.5">Work Mode</label>
                    <div className="relative">
                      <select name="workModel" value={formData.workModel} onChange={handleInputChange}
                        className={inputCls + " appearance-none pr-8"}>
                        <option value="">Not specified</option>
                        {WORK_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
                      </select>
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">▾</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 mb-1.5">Time Commitment</label>
                    <div className="relative">
                      <select name="timeCommitment" value={formData.timeCommitment} onChange={handleInputChange}
                        className={inputCls + " appearance-none pr-8"}>
                        <option value="">Select commitment</option>
                        {TIME_COMMITMENTS.map((t) => <option key={t} value={t}>{t}</option>)}
                      </select>
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">▾</span>
                    </div>
                  </div>
                </div>
                {formData.timeCommitment === "Custom" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-sm text-gray-600 mb-1.5">Hours per week</label>
                      <input
                        type="number"
                        min="1"
                        max="80"
                        value={customHours}
                        onChange={(e) => setCustomHours(e.target.value)}
                        placeholder="e.g. 12"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-600 mb-1.5">Part of the day</label>
                      <select value={partOfDay} onChange={(e) => setPartOfDay(e.target.value)} className={inputCls}>
                        <option value="">Not specified</option>
                        {PARTS_OF_DAY.map((part) => <option key={part} value={part}>{part}</option>)}
                      </select>
                    </div>
                  </div>
                )}
                <div className="mb-4">
                  <label className="block text-sm text-gray-600 mb-1.5">Location</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">📍</span>
                    <input name="location" value={formData.location} onChange={handleInputChange}
                      placeholder="City or Remote" className={inputCls + " pl-9"} />
                  </div>
                </div>
                <div className="mb-5">
                  <label className="block text-sm text-gray-600 mb-1.5">Target Number of Applicants <span className="text-gray-400">(optional)</span></label>
                  <input name="targetApplicants" type="number" min="1" value={formData.targetApplicants} onChange={handleInputChange}
                    placeholder="e.g. 40" className={inputCls} />
                </div>

                {/* Custom Questions */}
                <div className="mb-5">
                  <label className="block text-sm text-gray-600 mb-2">Custom Application Questions (optional)</label>
                  {customQuestions.length > 0 && (
                    <div className="space-y-2 mb-3">
                      {customQuestions.map((q) => (
                        <div key={q.id} className="flex items-center justify-between bg-purple-50 rounded-xl px-4 py-3">
                          <p className="text-sm text-gray-700">{q.question}</p>
                          <button onClick={() => removeCustomQuestion(q.id)} className="text-gray-400 hover:text-red-500 ml-3">✕</button>
                        </div>
                      ))}
                    </div>
                  )}
                  {showAddQuestion ? (
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input value={newQuestion} onChange={(e) => setNewQuestion(e.target.value)}
                        placeholder="Type your question..." className={inputCls + " sm:flex-1"} autoFocus
                        onKeyDown={(e) => e.key === "Enter" && addCustomQuestion()} />
                      <div className="flex gap-2">
                        <button onClick={addCustomQuestion} className="flex-1 sm:flex-none bg-[#8D4087] text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-[#651F5F]">Add</button>
                        <button onClick={() => { setShowAddQuestion(false); setNewQuestion(""); }} className="flex-1 sm:flex-none border border-gray-200 text-gray-500 px-4 py-2 rounded-xl text-sm hover:bg-gray-50">Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setShowAddQuestion(true)} disabled={customQuestions.length >= 5}
                      className={`w-full border-2 border-dashed rounded-xl py-8 flex flex-col items-center gap-2 transition-colors ${customQuestions.length < 5 ? "border-purple-200 hover:border-[#8D4087] cursor-pointer" : "border-gray-200 cursor-not-allowed opacity-50"}`}>
                      <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center text-[#8D4087] text-xl font-bold">+</div>
                      <p className="text-sm font-semibold text-[#8D4087]">Add your first question</p>
                      <p className="text-xs text-gray-400">Ask up to 5 custom questions to screen candidates.</p>
                    </button>
                  )}
                </div>

                <TipBox text="Tip: A short question helps you see which volunteers are ready before you read a full application." />

                <hr className="border-gray-100 my-5" />
                {(!formData.location.trim() || !formData.timeCommitment.trim()) && (
                  <p className="text-xs text-amber-800 mt-3">Add a location and a time commitment to continue.</p>
                )}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <button onClick={() => goToStep(2)}
                    className="border border-gray-200 text-gray-600 px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-gray-50 flex items-center justify-center gap-2 w-full sm:w-auto">
                    ← Back
                  </button>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
                    <button type="button" onClick={handleSaveDraft} disabled={savingDraft || posting}
                      className="text-sm text-gray-500 font-semibold hover:text-gray-700 disabled:opacity-40 w-full sm:w-auto">
                      {savingDraft ? "Saving..." : "Save as Draft"}
                    </button>
                    <button onClick={() => goToStep(4)} disabled={!formData.location.trim() || !formData.timeCommitment.trim()}
                      className="bg-[#8D4087] text-white px-6 py-3 rounded-xl font-semibold text-sm hover:bg-[#651F5F] transition-colors disabled:opacity-40 flex items-center justify-center gap-2 w-full sm:w-auto">
                      Preview &amp; review →
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Step 4: Review */}
            {currentStep === 4 && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6">
                <StepHeader title="Step 4: Review" subtitle="Check everything looks good before publishing." part="Part 4 of 4" />

                {/* Summary Header */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5 pb-5 border-b border-gray-100">
                  {[
                    { label: "TYPE", val: formData.opportunityType },
                    { label: "WORK MODE", val: formData.workModel || "—" },
                    { label: "LOCATION", val: formData.location || "—" },
                    { label: "COMMITMENT", val: formData.timeCommitment || "—" },
                  ].map((item) => (
                    <div key={item.label}>
                      <p className="text-xs text-gray-400 font-semibold uppercase mb-1">{item.label}</p>
                      <p className="text-sm font-bold text-[#8D4087] capitalize">{item.val}</p>
                    </div>
                  ))}
                </div>

                {/* Editable sections */}
                {[
                  { key: "Opportunity type", val: formData.opportunityType, step: 1 },
                  { key: "Title", val: formData.title, step: 1 },
                  { key: "Description", val: formData.description, step: 1 },
                  { key: "Key Responsibilities", val: formData.keyResponsibilities, step: 2 },
                  { key: "Requirements & Benefits", val: formData.requirementsBenefits, step: 2 },
                  { key: "About Your Organisation", val: formData.aboutCompany, step: 2 },
                  { key: "Application Instructions", val: formData.applicationInstructions, step: 2 },
                  { key: "Work Mode", val: formData.workModel, step: 3 },
                  { key: "Time Commitment", val: commitmentLabel(), step: 3 },
                  { key: "Location", val: formData.location, step: 3 },
                  { key: "Target Number of Applicants", val: formData.targetApplicants, step: 3 },
                  { key: "Custom Application Questions", val: customQuestions.map((q) => q.question).join("\n"), step: 3 },
                ].map(({ key, val, step }) => (
                  <div key={key} className="mb-4">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-xs text-gray-400 font-semibold uppercase">{key}</p>
                      <button onClick={() => goToStep(step)}
                        className="text-xs text-[#8D4087] font-semibold hover:underline flex items-center gap-1">
                        Edit
                      </button>
                    </div>
                    <p className="text-sm text-gray-800 whitespace-pre-wrap">{val || <span className="text-gray-400 italic">Not provided</span>}</p>
                  </div>
                ))}

                {/* Publishing Status */}
                <div className="bg-purple-50 rounded-xl p-4 mb-5">
                  <p className="text-sm font-bold text-[#8D4087] mb-2">Publishing choice</p>
                  <p className="text-xs text-gray-600 mb-3">
                    {canPublish
                      ? "Choose whether volunteers can apply as soon as you publish."
                      : "Public posting stays off until organisation verification is complete. You can still save a draft."}
                  </p>
                  {publishNote ? (
                    <p className="text-xs text-amber-700 mb-3">{publishNote}</p>
                  ) : null}
                  <div className="flex flex-col gap-2">
                    <label className="flex items-center gap-2 text-sm text-gray-800">
                      <input
                        type="radio"
                        name="publishChoice"
                        checked={!publishOpen}
                        onChange={() => setPublishOpen(false)}
                      />
                      Save as a hidden draft
                    </label>
                    <label className={`flex items-center gap-2 text-sm ${canPublish ? "text-gray-800" : "text-gray-400"}`}>
                      <input
                        type="radio"
                        name="publishChoice"
                        checked={publishOpen}
                        disabled={!canPublish}
                        onChange={() => canPublish && setPublishOpen(true)}
                      />
                      Publish now so volunteers can apply
                    </label>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <button onClick={() => goToStep(3)}
                    className="border border-gray-200 text-gray-600 px-5 py-3 rounded-xl text-sm font-semibold hover:bg-gray-50 flex items-center justify-center gap-2 w-full sm:w-auto">
                    ← Edit details
                  </button>
                  <button onClick={handlePost} disabled={posting}
                    className="bg-[#651F5F] text-white px-8 py-3 rounded-xl font-bold text-sm hover:bg-[#4a1647] transition-colors disabled:opacity-50 flex items-center justify-center gap-2 w-full sm:w-auto">
                    {posting ? "Posting..." : publishOpen ? "Confirm and publish" : "Save draft"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <Toast isOpen={toast.isOpen} message={toast.message} type={toast.type}
        onClose={() => setToast({ isOpen: false, message: "", type: "success" })} />
    </div>
  );
};

export default CreateOpportunity;

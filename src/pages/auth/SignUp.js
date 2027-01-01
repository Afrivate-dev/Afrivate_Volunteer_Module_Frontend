import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Calendar, ChevronLeft, Eye, EyeOff, User } from "lucide-react";
import api, { getApiErrorMessage } from "../../services/api";
import { GoogleAuthButton } from "../../components/auth/GoogleAuthButton";
import PasswordRequirements, { isPasswordValid } from "../../components/common/PasswordRequirements";
import heroImage from "../../Assets/signup-hero.webp";
import globeImage from "../../Assets/signup-globe.webp";

const BRAND_PURPLE = "#843A7F";

function ageFromIsoDate(iso) {
  if (!iso) return null;
  const born = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(born.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - born.getFullYear();
  const month = today.getMonth() - born.getMonth();
  if (month < 0 || (month === 0 && today.getDate() < born.getDate())) age -= 1;
  return age;
}

/* ─────────────────────────────────────────────────────────────
    Password field 
───────────────────────────────────────────────────────────── */
const PasswordField = ({ name, placeholder, value, onChange, error }) => {
  const [show, setShow] = useState(false);
  const isFilled = Boolean(value && value.length > 0);

  return (
    <div>
      <div className="relative">
        <input
          type={show ? "text" : "password"}
          name={name}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          style={{ paddingRight: "3.5rem" }}
          className={`w-full px-5 sm:px-6 py-3 rounded-2xl text-[15px] sm:text-base outline-none transition-all duration-200 ${
            error
              ? "border border-red-400 bg-red-50/20 focus:ring-2 focus:ring-red-400/20"
              : isFilled
              ? "bg-[#EEF3FA] border border-transparent text-gray-900 focus:bg-white focus:border-[#843A7F] focus:ring-2 focus:ring-[#843A7F]/15"
              : "bg-white border border-gray-200 text-gray-800 placeholder-gray-400 focus:border-[#843A7F] focus:ring-2 focus:ring-[#843A7F]/15"
          }`}
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setShow((s) => !s)}
          className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#843A7F] transition-colors focus:outline-none cursor-pointer"
        >
          {show ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
      {error && <p className="text-red-500 text-xs mt-1.5 pl-1">{error}</p>}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════
    MAIN SIGNUP PAGE
═══════════════════════════════════════════════════════════════ */
const SignUp = () => {
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Sign up - AfriVate";
  }, []);

  const [formData, setFormData] = useState({
    userType: "pathfinder", // pathfinder = freelancer
    email: "",
    password: "",
    confirmPassword: "",
    dateOfBirth: "",
    acceptedTerms: false,
    rememberMe: false,
  });

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleRoleChange = (role) =>
    setFormData((prev) => ({ ...prev, userType: role }));

  const validateForm = () => {
    const e = {};

    if (!formData.email) {
      e.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      e.email = "Email is invalid";
    } else if (formData.email.length > 50) {
      e.email = "Email must be less than 50 characters";
    }

    if (!formData.password) {
      e.password = "Password is required";
    } else if (!isPasswordValid(formData.password)) {
      e.password = "Password doesn't meet all the requirements below";
    }

    if (!formData.confirmPassword) {
      e.confirmPassword = "Please confirm your password";
    } else if (formData.password !== formData.confirmPassword) {
      e.confirmPassword = "Passwords do not match";
    }

    const age = ageFromIsoDate(formData.dateOfBirth);
    if (!formData.dateOfBirth) {
      e.dateOfBirth = "Date of birth is required";
    } else if (age === null) {
      e.dateOfBirth = "Enter a real date of birth";
    } else if (age < 18) {
      e.dateOfBirth = "You must be 18 or older to create an account";
    }

    if (!formData.acceptedTerms) {
      e.acceptedTerms = "Accept the terms to create an account";
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    setServerError("");

    try {
      const role = formData.userType === "pathfinder" ? "pathfinder" : "enabler";

      // Username is derived from the email before the @, plus 4 random digits so two
      // people with the same email name don't collide. If the server still reports the
      // username as taken, retry once with a new suffix.
      const baseUser = (formData.email.split("@")[0] || "user").replace(/[^a-zA-Z0-9_]/g, "").slice(0, 20) || "user";
      const makeUsername = () => `${baseUser}_${Math.floor(1000 + Math.random() * 9000)}`;

      const payload = (username) => ({
        username,
        email: formData.email.trim(),
        password: formData.password,
        password2: formData.confirmPassword,
        role,
        date_of_birth: formData.dateOfBirth,
      });

      let regRes;
      try {
        regRes = await api.auth.register(payload(makeUsername()));
      } catch (firstErr) {
        if (!firstErr.body?.username) throw firstErr;
        regRes = await api.auth.register(payload(makeUsername()));
      }

      if (regRes?.access) {
        api.setTokens(regRes.access, regRes.refresh, Boolean(formData.rememberMe));
        api.setRole(role);
        navigate(
          role === "enabler"
            ? "/enabler/profile-setup"
            : "/pathfinder/profile-setup",
          { state: { mode: "edit" } }
        );
        return;
      }

      sessionStorage.removeItem("forgotPasswordEmail");
      sessionStorage.setItem("registrationEmail", formData.email.trim());
      sessionStorage.setItem("registrationRole", role);
      sessionStorage.setItem("registrationRememberMe", formData.rememberMe ? "1" : "0");
      navigate("/verify-otp?flow=registration");
    } catch (err) {
      setServerError(getApiErrorMessage(err) || "Signup failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBFBFC] flex items-center justify-center p-3 sm:p-4 lg:p-4 xl:p-6 lg:h-screen lg:overflow-hidden font-sans">
      <div className="max-w-[1260px] xl:max-w-[1340px] w-full min-h-[680px] lg:min-h-0 lg:h-[calc(100vh-2rem)] xl:h-[calc(100vh-3rem)] bg-white rounded-[36px] sm:rounded-[44px] lg:rounded-[48px] shadow-[0_25px_70px_-15px_rgba(0,0,0,0.08)] border border-gray-100 overflow-hidden flex flex-col lg:flex-row">

        {/* ══════════════════════════════════════════════════════
            LEFT HERO PANEL
        ══════════════════════════════════════════════════════ */}
        <div
          className="hidden lg:flex w-full lg:w-[46%] xl:w-[45%] lg:h-full lg:min-h-0 p-8 sm:p-10 lg:p-14 xl:p-16 flex-col justify-start relative overflow-hidden text-white rounded-t-[36px] lg:rounded-t-none lg:rounded-l-[44px] xl:rounded-l-[48px]"
          style={{ backgroundColor: BRAND_PURPLE }}
        >
          {/* Circular back button */}
          <div className="relative z-10 flex items-center justify-between">
            <button
              onClick={() => navigate(-1)}
              aria-label="Go back"
              className="w-12 h-12 rounded-full bg-white/20 hover:bg-white/30 border border-white/25 flex items-center justify-center text-white backdrop-blur-md transition-all shadow-sm active:scale-95 cursor-pointer"
            >
              <ChevronLeft size={22} strokeWidth={2.5} />
            </button>
          </div>

          {/* Heading & Image Card */}
          <div className="relative z-10 mt-6 sm:mt-8 flex flex-col lg:flex-1 lg:min-h-0">
            <h2 className="text-white text-3xl sm:text-4xl lg:text-[38px] xl:text-[42px] font-bold leading-tight mb-7 sm:mb-8">
              Your next chapter<br />starts here.
            </h2>

            {/* Photo Card */}
            <div className="w-full h-[220px] sm:h-[260px] lg:h-auto lg:flex-1 lg:min-h-[240px] rounded-[28px] sm:rounded-[34px] overflow-hidden border border-white/20 shadow-xl relative bg-white/10">
              <img
                src={heroImage}
                alt="Woman working on laptop"
                className="w-full h-full object-cover object-top"
                loading="eager"
              />
            </div>
          </div>

          {/* Globe lines overlay at bottom */}
          <div className="absolute -bottom-12 -left-12 -right-12 pointer-events-none opacity-30 mix-blend-screen z-0">
            <img
              src={globeImage}
              alt=""
              aria-hidden="true"
              className="w-full object-contain"
            />
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════
            RIGHT FORM PANEL
        ══════════════════════════════════════════════════════ */}
        <div className="w-full lg:w-[54%] xl:w-[55%] lg:h-full p-4 sm:p-6 lg:p-6 xl:p-8 flex flex-col justify-start bg-white lg:overflow-y-auto">
          <div className="w-full max-w-[460px] sm:max-w-[480px] xl:max-w-[500px] mx-auto lg:my-auto">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Go back"
              className="lg:hidden mb-4 text-sm font-semibold text-[#843A7F]"
            >
              ← Back
            </button>
            {/* Title */}
            <h1
              className="text-center font-bold text-2xl sm:text-3xl lg:text-[32px] tracking-tight mb-3"
              style={{ color: BRAND_PURPLE }}
            >
              Sign up
            </h1>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-2">
              {/* Role Toggle Pills - placed at the top */}
              <div className="flex items-center gap-2 p-1 bg-gray-50/90 rounded-2xl border border-gray-100 shadow-2xs">
                <button
                  type="button"
                  onClick={() => handleRoleChange("pathfinder")}
                  className={`flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 transition-all tracking-wide cursor-pointer ${
                    formData.userType === "pathfinder"
                      ? "bg-[#843A7F] text-white font-bold shadow-sm"
                      : "text-gray-700 hover:text-gray-900 font-semibold"
                  }`}
                >
                  <User size={15} className={formData.userType === "pathfinder" ? "stroke-[2.5]" : "stroke-[2]"} />
                  VOLUNTEER
                </button>
                <button
                  type="button"
                  onClick={() => handleRoleChange("enabler")}
                  className={`flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 transition-all tracking-wide cursor-pointer ${
                    formData.userType === "enabler"
                      ? "bg-[#843A7F] text-white font-bold shadow-sm"
                      : "text-gray-700 hover:text-gray-900 font-semibold"
                  }`}
                >
                  <User size={15} className={formData.userType === "enabler" ? "stroke-[2.5]" : "stroke-[2]"} />
                  ORGANISATION
                </button>
              </div>
              <p className="text-sm text-gray-600 leading-relaxed">
                {formData.userType === "enabler"
                  ? "Organisation accounts post opportunities and manage volunteer applications."
                  : "Volunteer accounts find roles, apply, and keep a record of completed work."}
              </p>

              {/* Email / Username field - brought down directly above password */}
              <div>
                <input
                  type="email"
                  name="email"
                  placeholder="Email address"
                  value={formData.email}
                  onChange={handleChange}
                  className={`w-full px-5 sm:px-6 py-3 rounded-2xl text-[15px] sm:text-base outline-none transition-all duration-200 ${
                    errors.email
                      ? "border border-red-400 bg-red-50/20 focus:ring-2 focus:ring-red-400/20"
                      : formData.email
                      ? "bg-[#EEF3FA] border border-transparent text-gray-900 focus:bg-white focus:border-[#843A7F] focus:ring-2 focus:ring-[#843A7F]/15"
                      : "bg-white border border-gray-200 text-gray-800 placeholder-gray-400 focus:border-[#843A7F] focus:ring-2 focus:ring-[#843A7F]/15"
                  }`}
                />
                {errors.email && <p className="text-red-500 text-xs sm:text-sm mt-1.5 pl-1">{errors.email}</p>}
              </div>

              {/* Password */}
              <PasswordField
                name="password"
                placeholder="Password"
                value={formData.password}
                onChange={handleChange}
                error={errors.password}
              />
              <PasswordRequirements password={formData.password} className="mt-1 space-y-1" />

              {/* Confirm Password */}
              <PasswordField
                name="confirmPassword"
                placeholder="Confirm Password"
                value={formData.confirmPassword}
                onChange={handleChange}
                error={errors.confirmPassword}
              />

              <div className={`rounded-2xl border px-4 py-3 transition-all ${
                errors.dateOfBirth
                  ? "border-red-300 bg-red-50/40"
                  : formData.dateOfBirth
                  ? "border-transparent bg-[#EEF3FA]"
                  : "border-gray-200 bg-[#FBFBFC]"
              }`}>
                <label htmlFor="dateOfBirth" className="flex items-center gap-2 text-xs font-semibold text-gray-600 mb-2">
                  <span className="w-7 h-7 rounded-xl bg-white border border-purple-100 text-[#843A7F] flex items-center justify-center shadow-2xs">
                    <Calendar size={14} />
                  </span>
                  Date of birth
                </label>
                <input
                  id="dateOfBirth"
                  type="date"
                  name="dateOfBirth"
                  value={formData.dateOfBirth}
                  onChange={handleChange}
                  max={new Date().toISOString().slice(0, 10)}
                  className={`w-full px-4 py-3 rounded-xl text-[15px] outline-none bg-white border transition-all ${
                    errors.dateOfBirth
                      ? "border-red-400 focus:ring-2 focus:ring-red-400/20"
                      : "border-gray-200 focus:border-[#843A7F] focus:ring-2 focus:ring-[#843A7F]/15"
                  }`}
                />
                <p className="mt-1.5 rounded-xl bg-white/80 border border-purple-100 px-3 py-1.5 text-[11px] sm:text-xs text-[#843A7F] font-medium leading-relaxed">
                  We use your date of birth to confirm you are 18 or older.
                </p>
                {errors.dateOfBirth && <p className="text-red-500 text-xs mt-1.5 pl-1">{errors.dateOfBirth}</p>}
              </div>

              <label className="flex items-start gap-2.5 cursor-pointer select-none rounded-2xl border border-gray-100 bg-white px-4 py-3">
                <input
                  type="checkbox"
                  name="acceptedTerms"
                  checked={formData.acceptedTerms}
                  onChange={handleChange}
                  className="mt-0.5 w-4 h-4 rounded border-gray-300 accent-[#843A7F]"
                />
                <span className="text-xs sm:text-sm text-gray-600">
                  I agree to the{" "}
                  <Link to="/terms" className="text-[#843A7F] font-semibold hover:underline">Terms of Use</Link>
                  {" "}and{" "}
                  <Link to="/privacy" className="text-[#843A7F] font-semibold hover:underline">Privacy Policy</Link>.
                </span>
              </label>
              {errors.acceptedTerms && <p className="text-red-500 text-xs pl-1">{errors.acceptedTerms}</p>}

              {/* Remember Me */}
              <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  name="rememberMe"
                  checked={formData.rememberMe}
                  onChange={handleChange}
                  className="w-4 h-4 rounded border-gray-300 text-[#843A7F] focus:ring-[#843A7F]/40 accent-[#843A7F]"
                />
                <span className="text-xs sm:text-sm text-gray-600 font-medium">Remember me</span>
              </label>
              <p className="text-xs text-gray-500 pl-6 leading-tight">
                Keep me signed in on this browser after it is closed.
              </p>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-2xl text-white font-bold text-base sm:text-[17px] tracking-wide shadow-[0_12px_28px_-6px_rgba(132,58,127,0.42)] transition-all duration-200 mt-1 hover:opacity-95 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                style={{
                  backgroundColor: BRAND_PURPLE,
                }}
              >
                {loading ? "Processing…" : "Proceed"}
              </button>
            </form>

            <div className="flex items-center my-5">
              <div className="flex-1 border-t border-gray-200"></div>
              <span className="px-3.5 text-xs text-gray-400 font-medium">Or continue with</span>
              <div className="flex-1 border-t border-gray-200"></div>
            </div>

            <div className="w-full rounded-2xl border border-gray-200 bg-white p-2 shadow-[0_8px_20px_-12px_rgba(132,58,127,0.28)]">
              <GoogleAuthButton
                mode="signup"
                role={formData.userType}
                dateOfBirth={formData.dateOfBirth}
                acceptedTerms={formData.acceptedTerms}
                remember={formData.rememberMe}
                buttonText="Sign up with Google"
                onError={setServerError}
                className="py-3 px-4 rounded-xl text-[15px] sm:text-[16px]"
              />
            </div>
            {serverError && (
              <p className="text-red-500 text-center text-xs sm:text-sm font-semibold mt-3">{serverError}</p>
            )}

            {/* Login Link */}
            <p className="mt-6 text-xs sm:text-sm text-center text-gray-600 font-medium">
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-bold hover:underline ml-1"
                style={{ color: BRAND_PURPLE }}
              >
                Log in
              </Link>
            </p>
          </div>
        </div>

      </div>
    </div>
  );
};

export default SignUp;

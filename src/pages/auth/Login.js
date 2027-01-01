import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { ChevronLeft, Eye, EyeOff, User } from "lucide-react";
import api, { getApiErrorMessage } from "../../services/api";
import { useUser } from "../../context/UserContext";
import { GoogleAuthButton } from "../../components/auth/GoogleAuthButton";
import { finishLoginSession } from "./finishLogin";
import heroImage from "../../Assets/login-man-new.webp";
import fallbackHeroImage from "../../Assets/login-hero.webp";
import globeImage from "../../Assets/signup-globe.webp";

const BRAND_PURPLE = "#843A7F";
const LOGIN_EMAIL_KEY = "loginOtpEmail";
const LOGIN_REMEMBER_KEY = "loginOtpRememberMe";
const LOGIN_RETURN_KEY = "loginOtpReturnPath";

/* ─────────────────────────────────────────────────────────────
    Password field with toggle eye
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
          style={{ paddingRight: "3.25rem" }}
          className={`w-full px-5 sm:px-6 py-4 sm:py-4.5 rounded-2xl text-[15px] sm:text-base outline-none transition-all duration-200 ${
            error
              ? "border border-red-400 bg-red-50/20 focus:ring-2 focus:ring-red-400/20"
              : isFilled
              ? "bg-[#EEF3FA] border border-transparent text-gray-900 focus:bg-white focus:border-[#843A7F] focus:ring-2 focus:ring-[#843A7F]/15"
              : "bg-white border border-gray-200/90 text-gray-800 placeholder-gray-400 focus:border-[#843A7F] focus:ring-2 focus:ring-[#843A7F]/15"
          }`}
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setShow((s) => !s)}
          className="absolute right-4 sm:right-5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#843A7F] transition-colors focus:outline-none"
        >
          {show ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
      {error && <p className="text-red-500 text-xs sm:text-sm mt-1.5 pl-1">{error}</p>}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════
    MAIN LOGIN COMPONENT
══════════════════════════════════════════════════════════════ */
const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { refetchUser } = useUser();

  useEffect(() => {
    document.title = "Log in - AfriVate";
  }, []);

  const [formData, setFormData] = useState({
    userType: "pathfinder",
    email: "",
    password: "",
    rememberMe: false,
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [passwordless, setPasswordless] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleRoleChange = (role) => {
    setFormData((prev) => ({ ...prev, userType: role }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {};
    if (!formData.email) newErrors.email = "Email or username is required";
    if (!formData.password) newErrors.password = "Password is required";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    setServerError("");

    try {
      const data = await api.auth.login({
        username_or_email: formData.email.trim(),
        password: formData.password,
        remember: Boolean(formData.rememberMe),
      });

      const finished = await finishLoginSession({
        data,
        remember: formData.rememberMe,
        refetchUser,
        navigate,
        from: location.state?.from,
      });
      if (!finished.ok) {
        setServerError(finished.error || "Login failed");
      }
    } catch (err) {
      const msg = getApiErrorMessage(err) || "Login failed. Please check your credentials.";
      // Account exists but was never verified: send them to the code page instead of a dead end.
      if (/not verified/i.test(msg) && !/could not send/i.test(msg)) {
        const typed = formData.email.trim();
        const emailFromApi =
          (typeof err.body?.email === "string" && err.body.email) ||
          (typeof err.body?.user?.email === "string" && err.body.user.email) ||
          "";
        const email = typed.includes("@") ? typed : emailFromApi;
        if (email.includes("@")) {
          sessionStorage.removeItem("forgotPasswordEmail");
          sessionStorage.setItem("registrationEmail", email);
          sessionStorage.setItem("registrationRole", formData.userType || "pathfinder");
          navigate("/verify-otp?flow=registration");
          return;
        }
        setServerError(
          "Your email is not verified yet. Sign in with your email address (not your username) so we can open the verification code page."
        );
        return;
      }
      setServerError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordlessRequest = async (e) => {
    e.preventDefault();
    const typed = formData.email.trim();
    if (!typed) {
      setErrors({ email: "Email is required" });
      return;
    }
    if (!typed.includes("@") || !/\S+@\S+\.\S+/.test(typed)) {
      setErrors({ email: "Enter the email address for this account" });
      return;
    }

    setLoading(true);
    setServerError("");
    try {
      await api.auth.requestLoginOtp({ username_or_email: typed });
      sessionStorage.removeItem("registrationEmail");
      sessionStorage.removeItem("forgotPasswordEmail");
      sessionStorage.setItem(LOGIN_EMAIL_KEY, typed.toLowerCase());
      sessionStorage.setItem(LOGIN_REMEMBER_KEY, formData.rememberMe ? "1" : "0");
      const from = location.state?.from;
      if (from && typeof from.pathname === "string") {
        sessionStorage.setItem(
          LOGIN_RETURN_KEY,
          JSON.stringify({ pathname: from.pathname, search: from.search || "" })
        );
      } else {
        sessionStorage.removeItem(LOGIN_RETURN_KEY);
      }
      navigate("/verify-otp?flow=login", { replace: true });
    } catch (err) {
      setServerError(getApiErrorMessage(err) || "We could not send a sign-in code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white md:bg-gray-50/40 flex items-center justify-center p-3 sm:p-6 lg:p-8 xl:p-12 font-sans">
      <div className="max-w-[1260px] xl:max-w-[1340px] w-full min-h-[680px] lg:min-h-[740px] xl:min-h-[780px] bg-white rounded-[36px] sm:rounded-[44px] lg:rounded-[48px] shadow-[0_25px_70px_-15px_rgba(0,0,0,0.08),0_0_1px_rgba(0,0,0,0.08)] border border-gray-100/90 overflow-hidden flex flex-col lg:flex-row">

        {/* ══════════════════════════════════════════════════════
            LEFT HERO PANEL
        ══════════════════════════════════════════════════════ */}
        <div
          className="hidden lg:flex w-full lg:w-[46%] xl:w-[45%] p-8 sm:p-10 lg:p-14 xl:p-16 flex-col justify-between relative overflow-hidden text-white rounded-t-[36px] lg:rounded-t-none lg:rounded-l-[44px] xl:rounded-l-[48px]"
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
          <div className="relative z-10 my-6 sm:my-8">
            <h2 className="text-white text-3xl sm:text-4xl lg:text-[38px] xl:text-[42px] font-bold leading-[1.18] mb-7 sm:mb-8">
              Your potential,<br />amplified by<br />technology.
            </h2>

            {/* Photo Card */}
            <div className="w-full h-[280px] sm:h-[320px] lg:h-[360px] xl:h-[400px] rounded-[28px] sm:rounded-[34px] overflow-hidden border-2 border-white/20 shadow-xl relative bg-white/10">
              <img
                src={heroImage || fallbackHeroImage}
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = fallbackHeroImage;
                }}
                alt="Professional using phone at desk"
                className="w-full h-full object-cover object-center"
                loading="eager"
              />
            </div>
          </div>

          {/* Globe lines overlay at bottom */}
          <div className="absolute -bottom-10 -left-10 -right-10 pointer-events-none opacity-25 mix-blend-screen z-0">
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
        <div className="w-full lg:w-[54%] xl:w-[55%] p-5 sm:p-8 lg:p-14 xl:p-16 flex flex-col justify-center bg-white">
          <div className="w-full max-w-[460px] sm:max-w-[480px] xl:max-w-[500px] mx-auto">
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
              className="text-center font-bold text-2xl sm:text-3xl lg:text-[32px] tracking-tight mb-7 sm:mb-8"
              style={{ color: BRAND_PURPLE }}
            >
              Log in
            </h1>

            {/* Google / Gmail Button */}
            <div className="w-full mb-3">
              <GoogleAuthButton
                mode="login"
                role={formData.userType}
                remember={formData.rememberMe}
                buttonText="Sign in with Google"
                onError={setServerError}
                className="py-4 px-6 rounded-2xl text-[15px] sm:text-[16px]"
              />
            </div>
            <label className="flex items-center gap-2 cursor-pointer select-none mb-1">
              <input
                type="checkbox"
                name="rememberMe"
                checked={formData.rememberMe}
                onChange={handleChange}
                className="w-4 h-4 rounded border-gray-300 text-[#843A7F] focus:ring-[#843A7F]/40 accent-[#843A7F]"
              />
              <span className="text-xs sm:text-sm text-gray-600 font-medium">Remember me</span>
            </label>
            <p className="text-xs text-gray-500 mb-3 pl-6">
              Keep me signed in on this browser after it is closed.
            </p>
            {serverError && (
              <p className="text-red-500 text-center text-xs sm:text-sm font-semibold mb-3">{serverError}</p>
            )}

            {/* Divider */}
            <div className="flex items-center my-4">
              <div className="flex-1 border-t border-gray-200/90"></div>
              <span className="px-3.5 text-xs text-gray-400 font-medium">Or</span>
              <div className="flex-1 border-t border-gray-200/90"></div>
            </div>

            {/* Form */}
            <form onSubmit={passwordless ? handlePasswordlessRequest : handleSubmit} className="space-y-4">
              {/* Role Toggle Pills - placed at the top */}
              <div className="flex items-center gap-1.5 p-1 bg-white rounded-2xl border border-gray-200/90 shadow-2xs">
                <button
                  type="button"
                  onClick={() => handleRoleChange("pathfinder")}
                  className={`flex-1 py-3 sm:py-3.5 px-3 rounded-xl text-xs sm:text-[13px] flex items-center justify-center gap-2 transition-all tracking-wide cursor-pointer ${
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
                  className={`flex-1 py-3 sm:py-3.5 px-3 rounded-xl text-xs sm:text-[13px] flex items-center justify-center gap-2 transition-all tracking-wide cursor-pointer ${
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
                  ? "Sign in as an organisation to manage opportunities and applicants."
                  : "Sign in as a volunteer to browse roles and track applications."}
              </p>

              {/* Username / Email field - brought down directly above password */}
              <div>
                <input
                  type="text"
                  name="email"
                  placeholder={passwordless ? "Email" : "Username or Email"}
                  value={formData.email}
                  onChange={handleChange}
                  className={`w-full px-5 sm:px-6 py-4 sm:py-4.5 rounded-2xl text-[15px] sm:text-base outline-none transition-all duration-200 ${
                    errors.email
                      ? "border border-red-400 bg-red-50/20 focus:ring-2 focus:ring-red-400/20"
                      : formData.email
                      ? "bg-[#EEF3FA] border border-transparent text-gray-900 focus:bg-white focus:border-[#843A7F] focus:ring-2 focus:ring-[#843A7F]/15"
                      : "bg-white border border-gray-200/90 text-gray-800 placeholder-gray-400 focus:border-[#843A7F] focus:ring-2 focus:ring-[#843A7F]/15"
                  }`}
                />
                {errors.email && <p className="text-red-500 text-xs sm:text-sm mt-1.5 pl-1">{errors.email}</p>}
              </div>

              {passwordless ? (
                <p className="text-xs sm:text-sm text-gray-500 leading-relaxed px-1">
                  We'll email a 6-digit sign-in code. Enter it on the next page. The code expires in 10 minutes and works once.
                </p>
              ) : (
                <PasswordField
                  name="password"
                  placeholder="Password"
                  value={formData.password}
                  onChange={handleChange}
                  error={errors.password}
                />
              )}

              {/* Forgot Password stays next to the password field */}
              <div className="pt-1">
                <div className="flex items-center justify-end">
                  {!passwordless && (
                    <Link
                      to="/forgot-password"
                      className="text-xs sm:text-sm font-bold hover:underline"
                      style={{ color: BRAND_PURPLE }}
                    >
                      Forgot Password?
                    </Link>
                  )}
                </div>
              </div>

              {/* Proceed Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 sm:py-4.5 rounded-2xl text-white font-bold text-[16px] tracking-wide shadow-[0_12px_24px_-4px_rgba(132,58,127,0.42)] transition-all duration-200 mt-2 hover:opacity-95 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                style={{
                  backgroundColor: BRAND_PURPLE,
                }}
              >
                {loading
                  ? passwordless
                    ? "Sending code…"
                    : "Logging in…"
                  : passwordless
                  ? "Send sign-in code"
                  : "Proceed"}
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                setPasswordless((on) => !on);
                setErrors({});
                setServerError("");
              }}
              className="w-full mt-4 text-xs sm:text-sm font-bold hover:underline"
              style={{ color: BRAND_PURPLE }}
            >
              {passwordless ? "Sign in with a password" : "Sign in without a password"}
            </button>

            {/* Sign up Link */}
            <p className="mt-7 text-xs sm:text-sm text-center text-gray-600 font-medium">
              Don't have an account?{" "}
              <Link
                to="/signup"
                className="font-bold hover:underline ml-1"
                style={{ color: BRAND_PURPLE }}
              >
                Sign up
              </Link>
            </p>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Login;

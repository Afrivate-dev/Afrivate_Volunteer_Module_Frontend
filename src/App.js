import React, { useEffect, Component, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import CookieConsent from './components/CookieConsent';
import { getConsent } from './utils/cookieConsent';
import { loadGtagScript } from './utils/gtag';
import { UserProvider, useUser } from './context/UserContext';
import RequireAuth from './components/auth/RequireAuth';
import SupportButton from './components/common/SupportButton';
import SignedInLayout from './components/layout/SignedInLayout';
import { startApiKeepAlive, stopApiKeepAlive } from './services/wakeApi';

const Login = lazy(() => import('./pages/auth/Login'));
const SignUp = lazy(() => import('./pages/auth/SignUp'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const VerifyOTP = lazy(() => import('./pages/auth/VerifyOTP'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));
const SetPassword = lazy(() => import('./pages/auth/SetPassword'));
const CreateOpportunity = lazy(() => import('./pages/enabler/CreateOpportunity'));
const Recommendations = lazy(() => import('./pages/enabler/Recommendations'));
const EnablerProfile = lazy(() => import('./pages/enabler/EnablerProfile'));
const OpportunityDetails = lazy(() => import('./pages/enabler/OpportunityDetails'));
const EditOpportunity = lazy(() => import('./pages/enabler/EditOpportunity'));
const EditProfile = lazy(() => import('./pages/enabler/EditProfile'));
const OpportunitiesPosted = lazy(() => import('./pages/enabler/OpportunitiesPosted'));
const Settings = lazy(() => import('./pages/enabler/Settings'));
const PathfinderProfile = lazy(() => import('./pages/enabler/PathfinderProfile'));
const ContactPathfinder = lazy(() => import('./pages/enabler/ContactPathfinder'));
const Applicants = lazy(() => import('./pages/enabler/Applicants'));
const EnablerProfileSetup = lazy(() => import('./pages/enabler/EnablerProfileSetup'));
const EnablerPathfinderBookmarks = lazy(() => import('./pages/enabler/EnablerPathfinderBookmarks'));
const Landing = lazy(() => import('./pages/Landing'));
const LandingPathfinder = lazy(() => import('./pages/LandingPathfinder'));
const Landingenabler = lazy(() => import('./pages/Landingenabler'));
const EnablerDashboard = lazy(() => import('./pages/enabler/EnablerDashboard'));
const VolunteerDetails = lazy(() => import('./pages/pathfinder/VolunteerDetails'));
const MyApplications = lazy(() => import('./pages/pathfinder/MyApplications'));
const OrganizationProfile = lazy(() => import('./pages/pathfinder/OrganizationProfile'));
const ApplyApplication = lazy(() => import('./pages/pathfinder/ApplyApplication'));
const Bookmarks = lazy(() => import('./pages/pathfinder/Bookmarks'));
const EditNewProfile = lazy(() => import('./pages/pathfinder/EditNewProfile'));
const AvailableOpportunities = lazy(() => import('./pages/pathfinder/AvailableOpportunities'));
const EnablerProfileView = lazy(() => import('./pages/pathfinder/EnablerProfileView'));
const KYCForm = lazy(() => import('./components/forms/KYCForm'));
const AboutUs = lazy(() => import('./pages/AboutUs'));
const ContactUs = lazy(() => import('./pages/ContactUs'));
const Support = lazy(() => import('./pages/Support'));
const Notifications = lazy(() => import('./pages/Notifications'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const Terms = lazy(() => import('./pages/Terms'));
const NotFound = lazy(() => import('./pages/NotFound'));
const PathfinderSettings = lazy(() => import('./pages/pathfinder/PathfinderSettings'));
const Registration = lazy(() => import('./pages/enabler/Registration'));
const ShowWork = lazy(() => import('./pages/enabler/ShowWork'));
const Congratulations = lazy(() => import('./pages/enabler/Congratulations'));
const OnlinePresence = lazy(() => import('./pages/enabler/OnlinePresence'));
const VerificationStatus = lazy(() => import('./pages/enabler/VerificationStatus'));
const Submitted = lazy(() => import('./pages/enabler/Submitted'));
const MyExperience = lazy(() => import('./pages/pathfinder/MyExperience'));
const Credentials = lazy(() => import('./pages/enabler/Credentials'));
const TeamMembers = lazy(() => import('./pages/enabler/TeamMembers'));
const PendingAttestations = lazy(() => import('./pages/enabler/PendingAttestations'));
const VerifyCertificate = lazy(() => import('./pages/VerifyCertificate'));
const VolunteerOverview = lazy(() => import('./pages/volunteer/VolunteerOverview'));
const VolunteerHome = lazy(() => import('./pages/volunteer/VolunteerHome'));
const VolunteerEngagements = lazy(() => import('./pages/volunteer/VolunteerEngagements'));
const VolunteerCredentials = lazy(() => import('./pages/volunteer/VolunteerCredentials'));
const VolunteerAchievements = lazy(() => import('./pages/volunteer/VolunteerAchievements'));
const VolunteerSkillsPortfolio = lazy(() => import('./pages/volunteer/VolunteerSkillsPortfolio'));

function PageFallback() {
  return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-purple-600 border-t-transparent" />
    </div>
  );
}

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error, info) {
    console.error('Uncaught error:', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-white flex flex-col items-center justify-center px-4 font-sans">
          <h1 className="text-4xl font-bold text-[#8D4087] mb-4">Something went wrong</h1>
          <p className="text-gray-500 mb-8 text-center">
            An unexpected error occurred. Please refresh the page.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="bg-[#8D4087] text-white px-6 py-2.5 rounded-lg font-semibold hover:bg-[#5A0091] transition-colors"
          >
            Refresh
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// Used on legacy routes (/dashboard, /profile without role context) to send the user
// to their role-appropriate destination after UserContext resolves.
function RoleRedirect({ pathfinder, enabler, pathfinderState }) {
  const { user, loading } = useUser();
  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-purple-600 border-t-transparent"></div>
      </div>
    );
  }
  const role = (user?.role || '').toLowerCase();
  if (role === 'pathfinder') {
    if (user?.hasProfile === false) return <Navigate to="/pathfinder/profile-setup" state={pathfinderState} replace />;
    return <Navigate to={pathfinder} state={pathfinderState} replace />;
  }
  if (role === 'enabler') {
    if (user?.hasProfile === false) return <Navigate to="/enabler/profile-setup" replace />;
    return <Navigate to={enabler} replace />;
  }
  return <Navigate to="/" replace />;
}

function Shell({ activeItem, publicPage = false, children }) {
  return (
    <SignedInLayout activeItem={activeItem} publicPage={publicPage}>
      {children}
    </SignedInLayout>
  );
}

function App() {
  const location = useLocation();

  useEffect(() => {
    startApiKeepAlive();
    const consent = getConsent();
    if (consent && consent.analytics && typeof window.gtag !== 'function') {
      loadGtagScript();
    }
    return () => stopApiKeepAlive();
  }, []);

  useEffect(() => {
    const consent = getConsent();
    if (consent && consent.analytics && typeof window.gtag === 'function') {
      window.gtag('config', 'G-XDX60DZTG4', {
        page_path: location.pathname + location.search,
      });
    }
  }, [location.pathname, location.search]);

  return (
    <ErrorBoundary>
      <UserProvider>
        <div className="min-h-screen bg-gray-50 overflow-x-hidden">
          <Suspense fallback={<PageFallback />}>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<Landing />} />
            <Route path="/landingpathfinder" element={<LandingPathfinder />} />
            <Route path="/landingenabler" element={<Landingenabler />} />
            <Route path="/dashf" element={<Navigate to="/volunteer/dashboard" replace />} />
            <Route
              path="/enabler/dashboard"
              element={
                <RequireAuth role="enabler">
                  <EnablerDashboard />
                </RequireAuth>
              }
            />
            <Route path="/emppro" element={<Navigate to="/enabler/dashboard" replace />} />
            <Route path="/dash-employer" element={<Navigate to="/enabler/dashboard" replace />} />
            <Route path="/dash-freelance" element={<Navigate to="/volunteer/dashboard" replace />} />
            <Route
              path="/opportunity"
              element={<Navigate to="/available-opportunities" replace />}
            />
            <Route path="/volunteer-details" element={<Shell publicPage activeItem="Home"><VolunteerDetails /></Shell>} />
            <Route
              path="/my-applications"
              element={
                <RequireAuth role="pathfinder">
                  <Shell activeItem="Applications"><MyApplications /></Shell>
                </RequireAuth>
              }
            />
            <Route path="/organization/:id" element={<Shell publicPage activeItem="Home"><OrganizationProfile /></Shell>} />
            <Route
              path="/apply/:opportunityId"
              element={
                <RequireAuth role="pathfinder">
                  <Shell activeItem="Applications"><ApplyApplication /></Shell>
                </RequireAuth>
              }
            />
            <Route
              path="/bookmarks"
              element={
                <RequireAuth role="pathfinder">
                  <Shell activeItem="Bookmarks"><Bookmarks /></Shell>
                </RequireAuth>
              }
            />
            {/* Listings are public; Apply / bookmark actions gate themselves. */}
            <Route path="/available-opportunities" element={<Shell publicPage activeItem="Home"><AvailableOpportunities /></Shell>} />
            <Route path="/volunteer" element={<Shell publicPage activeItem="Home"><VolunteerDetails /></Shell>} />
            <Route
              path="/enabler-profile/:id"
              element={
                <RequireAuth role="pathfinder">
                  <Shell activeItem="Home"><EnablerProfileView /></Shell>
                </RequireAuth>
              }
            />
            {/* Both /profile and /pathfinder/profile-setup render the same component; the latter is used by onboarding links. */}
            <Route
              path="/pathfinder/profile-setup"
              element={
                <RequireAuth role="pathfinder">
                  <Shell activeItem="Profile"><EditNewProfile /></Shell>
                </RequireAuth>
              }
            />
            <Route
              path="/pathf"
              element={
                <RequireAuth role="pathfinder">
                  <Navigate to="/volunteer/dashboard" replace />
                </RequireAuth>
              }
            />
            <Route path="/about" element={<AboutUs />} />
            <Route path="/contact" element={<ContactUs />} />
            <Route path="/support" element={<Support />} />
            <Route path="/contact-support" element={<Support />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<Terms />} />
            <Route
              path="/notifications"
              element={
                <RequireAuth>
                  <Shell activeItem=""><Notifications /></Shell>
                </RequireAuth>
              }
            />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<SignUp />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/verify-otp" element={<VerifyOTP />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route
              path="/set-password"
              element={
                <RequireAuth>
                  <Shell activeItem=""><SetPassword /></Shell>
                </RequireAuth>
              }
            />
            <Route
              path="/create-opportunity"
              element={
                <RequireAuth role="enabler">
                  <Shell activeItem="Posted Opportunities"><CreateOpportunity /></Shell>
                </RequireAuth>
              }
            />
            <Route
              path="/enabler/recommendations"
              element={
                <RequireAuth role="enabler">
                  <Recommendations />
                </RequireAuth>
              }
            />
            <Route
              path="/enabler/profile"
              element={
                <RequireAuth role="enabler">
                  <EnablerProfile />
                </RequireAuth>
              }
            />
            <Route
              path="/enabler/edit-profile"
              element={
                <RequireAuth role="enabler">
                  <Shell activeItem="Organisational Profile"><EditProfile /></Shell>
                </RequireAuth>
              }
            />
            <Route
              path="/enabler/opportunity/:id"
              element={
                <RequireAuth role="enabler">
                  <OpportunityDetails mode="opportunity" />
                </RequireAuth>
              }
            />
            <Route
              path="/enabler/engagement/:id"
              element={
                <RequireAuth role="enabler">
                  <OpportunityDetails mode="engagement" />
                </RequireAuth>
              }
            />
            <Route
              path="/enabler/edit-opportunity/:id"
              element={
                <RequireAuth role="enabler">
                  <EditOpportunity />
                </RequireAuth>
              }
            />
            <Route
              path="/enabler/opportunities-posted"
              element={
                <RequireAuth role="enabler">
                  <OpportunitiesPosted />
                </RequireAuth>
              }
            />
            <Route
              path="/enabler/settings"
              element={
                <RequireAuth role="enabler">
                  <Settings />
                </RequireAuth>
              }
            />
            <Route
              path="/pathfinder/settings"
              element={
                <RequireAuth role="pathfinder">
                  <Shell activeItem="Settings"><PathfinderSettings /></Shell>
                </RequireAuth>
              }
            />
            <Route
              path="/enabler/pathfinder/:id"
              element={
                <RequireAuth role="enabler">
                  <Shell activeItem="Recommendations"><PathfinderProfile /></Shell>
                </RequireAuth>
              }
            />
            <Route
              path="/enabler/contact/:id"
              element={
                <RequireAuth role="enabler">
                  <Shell activeItem="Recommendations"><ContactPathfinder /></Shell>
                </RequireAuth>
              }
            />
            <Route
              path="/enabler/bookmarked-pathfinders"
              element={
                <RequireAuth role="enabler">
                  <EnablerPathfinderBookmarks />
                </RequireAuth>
              }
            />
            <Route
              path="/enabler/applicants/:id"
              element={
                <RequireAuth role="enabler">
                  <Shell activeItem="Posted Opportunities"><Applicants /></Shell>
                </RequireAuth>
              }
            />
            <Route
              path="/enabler/profile-setup"
              element={
                <RequireAuth role="enabler">
                  <Shell activeItem="Organisational Profile"><EnablerProfileSetup /></Shell>
                </RequireAuth>
              }
            />

            <Route
              path="/enabler/registration"
              element={
                <RequireAuth role="enabler">
                  <Registration />
                </RequireAuth>
              }
            />
            <Route
              path="/enabler/cac"
              element={
                <RequireAuth role="enabler">
                  <Registration />
                </RequireAuth>
              }
            />
            <Route
              path="/enabler/upgrade"
              element={
                <RequireAuth role="enabler">
                  <Registration />
                </RequireAuth>
              }
            />
            <Route
              path="/enabler/online-presence"
              element={
                <RequireAuth role="enabler">
                  <Shell activeItem="Verification Center"><OnlinePresence /></Shell>
                </RequireAuth>
              }
            />
            <Route
              path="/enabler/online"
              element={
                <RequireAuth role="enabler">
                  <Shell activeItem="Verification Center"><OnlinePresence /></Shell>
                </RequireAuth>
              }
            />
            <Route
              path="/enabler/show-work"
              element={
                <RequireAuth role="enabler">
                  <Shell activeItem="Verification Center"><ShowWork /></Shell>
                </RequireAuth>
              }
            />
            <Route
              path="/enabler/work"
              element={
                <RequireAuth role="enabler">
                  <Shell activeItem="Verification Center"><ShowWork /></Shell>
                </RequireAuth>
              }
            />
            <Route
              path="/enabler/congratulations"
              element={
                <RequireAuth role="enabler">
                  <Shell activeItem="Verification Center"><Congratulations /></Shell>
                </RequireAuth>
              }
            />
            <Route
              path="/enabler/verification-status"
              element={
                <RequireAuth role="enabler">
                  <VerificationStatus />
                </RequireAuth>
              }
            />
            <Route
              path="/enabler/submitted"
              element={
                <RequireAuth role="enabler">
                  <Shell activeItem="Verification Center"><Submitted /></Shell>
                </RequireAuth>
              }
            />

            <Route
              path="/pathfinder/experience"
              element={
                <RequireAuth role="pathfinder">
                  <MyExperience />
                </RequireAuth>
              }
            />
            <Route
              path="/pathfinder/my-experience"
              element={
                <RequireAuth role="pathfinder">
                  <MyExperience />
                </RequireAuth>
              }
            />

            {/* Volunteer Redesigned Routes */}
            <Route
              path="/volunteer/home"
              element={
                <RequireAuth role="pathfinder">
                  <VolunteerHome />
                </RequireAuth>
              }
            />
            <Route
              path="/volunteer/opportunities"
              element={
                <RequireAuth role="pathfinder">
                  <VolunteerHome />
                </RequireAuth>
              }
            />
            <Route
              path="/volunteer/dashboard"
              element={
                <RequireAuth role="pathfinder">
                  <VolunteerOverview />
                </RequireAuth>
              }
            />
            <Route
              path="/volunteer/overview"
              element={
                <RequireAuth role="pathfinder">
                  <VolunteerOverview />
                </RequireAuth>
              }
            />
            <Route
              path="/volunteer/engagements"
              element={
                <RequireAuth role="pathfinder">
                  <VolunteerEngagements />
                </RequireAuth>
              }
            />
            <Route
              path="/volunteer/credentials"
              element={
                <RequireAuth role="pathfinder">
                  <VolunteerCredentials />
                </RequireAuth>
              }
            />
            <Route
              path="/volunteer/achievements"
              element={
                <RequireAuth role="pathfinder">
                  <VolunteerAchievements />
                </RequireAuth>
              }
            />
            <Route
              path="/volunteer/skills-portfolio"
              element={
                <RequireAuth role="pathfinder">
                  <VolunteerSkillsPortfolio />
                </RequireAuth>
              }
            />
            <Route
              path="/pathfinder/credentials"
              element={
                <RequireAuth role="pathfinder">
                  <VolunteerCredentials />
                </RequireAuth>
              }
            />
            <Route
              path="/pathfinder/achievements"
              element={
                <RequireAuth role="pathfinder">
                  <VolunteerAchievements />
                </RequireAuth>
              }
            />
            <Route
              path="/pathfinder/skills-portfolio"
              element={
                <RequireAuth role="pathfinder">
                  <VolunteerSkillsPortfolio />
                </RequireAuth>
              }
            />

            {/* Enabler Credentials */}
            <Route
              path="/enabler/credentials"
              element={
                <RequireAuth role="enabler">
                  <Credentials />
                </RequireAuth>
              }
            />
            <Route
              path="/enabler/attestations"
              element={
                <RequireAuth role="enabler">
                  <Shell activeItem="Volunteer Engagements"><PendingAttestations /></Shell>
                </RequireAuth>
              }
            />

            {/* Enabler Team Members */}
            <Route
              path="/enabler/team-members"
              element={
                <RequireAuth role="enabler">
                  <TeamMembers />
                </RequireAuth>
              }
            />
            <Route
              path="/enabler/team"
              element={
                <RequireAuth role="enabler">
                  <TeamMembers />
                </RequireAuth>
              }
            />

            {/* Public Credential Verification */}
            <Route path="/verify/:id" element={<VerifyCertificate />} />

            {/* Organization routes */}
            <Route
              path="/org/registration"
              element={
                <RequireAuth role="enabler">
                  <Registration />
                </RequireAuth>
              }
            />
            <Route
              path="/org/cac"
              element={
                <RequireAuth role="enabler">
                  <Registration />
                </RequireAuth>
              }
            />
            <Route
              path="/org/experience"
              element={
                <RequireAuth role="pathfinder">
                  <MyExperience />
                </RequireAuth>
              }
            />
            <Route
              path="/org/my-experience"
              element={
                <RequireAuth role="pathfinder">
                  <MyExperience />
                </RequireAuth>
              }
            />
            <Route
              path="/org/show-work"
              element={
                <RequireAuth role="enabler">
                  <Shell activeItem="Verification Center"><ShowWork /></Shell>
                </RequireAuth>
              }
            />
            <Route
              path="/org/work"
              element={
                <RequireAuth role="enabler">
                  <Shell activeItem="Verification Center"><ShowWork /></Shell>
                </RequireAuth>
              }
            />
            <Route
              path="/org/online-presence"
              element={
                <RequireAuth role="enabler">
                  <Shell activeItem="Verification Center"><OnlinePresence /></Shell>
                </RequireAuth>
              }
            />
            <Route
              path="/org/online"
              element={
                <RequireAuth role="enabler">
                  <Shell activeItem="Verification Center"><OnlinePresence /></Shell>
                </RequireAuth>
              }
            />
            <Route
              path="/org/congratulations"
              element={
                <RequireAuth role="enabler">
                  <Shell activeItem="Verification Center"><Congratulations /></Shell>
                </RequireAuth>
              }
            />
            <Route
              path="/org/registration-success"
              element={
                <RequireAuth role="enabler">
                  <Shell activeItem="Verification Center"><Congratulations /></Shell>
                </RequireAuth>
              }
            />

            {/* Legacy redirects */}
            <Route
              path="/dashboard"
              element={
                <RequireAuth>
                  <RoleRedirect pathfinder="/volunteer/dashboard" enabler="/enabler/dashboard" />
                </RequireAuth>
              }
            />
            <Route
              path="/profile"
              element={
                <RequireAuth>
                  <RoleRedirect pathfinder="/pathfinder/profile-setup" enabler="/enabler/profile" pathfinderState={{ mode: "edit" }} />
                </RequireAuth>
              }
            />
            <Route
              path="/kyc"
              element={
                <RequireAuth>
                  <Shell activeItem="Verification Center"><KYCForm /></Shell>
                </RequireAuth>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </Suspense>
          <SupportButton />
          <CookieConsent />
        </div>
      </UserProvider>
    </ErrorBoundary>
  );
}

export default App;

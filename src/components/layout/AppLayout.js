import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Archive,
  Award,
  Bell,
  Bookmark,
  Briefcase,
  Building2,
  ClipboardList,
  Crown,
  FileText,
  Headphones,
  Home,
  LayoutGrid,
  LogOut,
  Menu,
  MoreHorizontal,
  Settings,
  ShieldCheck,
  Sparkles,
  User,
  Users,
  X,
} from "lucide-react";
import { useUser } from "../../context/UserContext";
import { organization, profile } from "../../services/api";
import { NAME_UNKNOWN, avatarMark } from "../../utils/opportunityUtils";
import logoImg from "../../Assets/AfriVate_logo_long_white_on_navy.png";
import NotificationModal from "./NotificationModal";
import { useUnreadNotifications } from "../../hooks/useUnreadNotifications";

const BRAND_PURPLE = "#843A7F";

const VOLUNTEER_NAV = [
  { name: "Home", path: "/volunteer/home", icon: Home, match: ["/volunteer/home", "/volunteer/opportunities"] },
  { name: "Overview", path: "/volunteer/dashboard", icon: LayoutGrid, match: ["/volunteer/dashboard", "/volunteer/overview", "/pathf", "/dashf"] },
  { name: "Engagements", path: "/volunteer/engagements", icon: Archive, match: ["/volunteer/engagements", "/pathfinder/experience"] },
  { name: "Credentials", path: "/volunteer/credentials", icon: Award, match: ["/volunteer/credentials", "/pathfinder/credentials"] },
  { name: "Achievements", path: "/volunteer/achievements", icon: Crown, match: ["/volunteer/achievements"] },
  { name: "Skills Portfolio", path: "/volunteer/skills-portfolio", icon: Briefcase, match: ["/volunteer/skills-portfolio"] },
  { name: "Applications", path: "/my-applications", icon: ClipboardList, match: ["/my-applications"] },
  { name: "Bookmarks", path: "/bookmarks", icon: Bookmark, match: ["/bookmarks"] },
  { name: "Profile", path: "/pathfinder/profile-setup", icon: User, match: ["/pathfinder/profile-setup", "/profile"] },
  { name: "Settings", path: "/pathfinder/settings", icon: Settings, match: ["/pathfinder/settings"] },
];

const ORGANISATION_NAV = [
  { name: "Overview", path: "/enabler/dashboard", icon: LayoutGrid, match: ["/enabler/dashboard"] },
  { name: "Organisational Profile", path: "/enabler/profile", icon: Building2, match: ["/enabler/profile", "/enabler/edit-profile", "/enabler/profile-setup"] },
  { name: "Verification Center", path: "/enabler/verification-status", icon: ShieldCheck, match: ["/enabler/verification-status", "/enabler/registration", "/enabler/online-presence", "/enabler/show-work", "/enabler/congratulations", "/kyc"] },
  { name: "Posted Opportunities", path: "/enabler/opportunities-posted", icon: Briefcase, match: ["/enabler/opportunities-posted", "/create-opportunity", "/enabler/opportunity/", "/enabler/edit-opportunity/", "/enabler/applicants/"] },
  { name: "Volunteer Engagements", path: "/enabler/attestations", icon: Award, match: ["/enabler/attestations", "/enabler/engagement/"] },
  { name: "Credentials", path: "/enabler/credentials", icon: FileText, match: ["/enabler/credentials"] },
  { name: "Team Members", path: "/enabler/team-members", icon: Users, match: ["/enabler/team-members", "/enabler/team"] },
  { name: "Recommendations", path: "/enabler/recommendations", icon: Sparkles, match: ["/enabler/recommendations", "/enabler/pathfinder/"] },
  { name: "Bookmarks", path: "/enabler/bookmarked-pathfinders", icon: Bookmark, match: ["/enabler/bookmarked-pathfinders"] },
  { name: "Settings", path: "/enabler/settings", icon: Settings, match: ["/enabler/settings"] },
];

function pathMatches(pathname, prefixes) {
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(prefix));
}

export default function AppLayout({
  role = "pathfinder",
  activeItem = "",
  fullWidth = false,
  children,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, loading: userLoading } = useUser();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profilePic, setProfilePic] = useState(null);
  const [photoUnavailable, setPhotoUnavailable] = useState(false);
  const [orgName, setOrgName] = useState("");
  const [orgUnavailable, setOrgUnavailable] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const { count: unreadCount, unavailable: unreadUnavailable } = useUnreadNotifications();
  const isOrg = role === "enabler";
  const navItems = isOrg ? ORGANISATION_NAV : VOLUNTEER_NAV;
  const homePath = isOrg ? "/enabler/dashboard" : "/volunteer/dashboard";

  useEffect(() => {
    let isMounted = true;
    profile
      .pictureGet()
      .then((pic) => {
        if (isMounted && pic?.profile_pic) setProfilePic(pic.profile_pic);
      })
      .catch(() => {
        if (isMounted) setPhotoUnavailable(true);
      });

    if (isOrg) {
      organization
        .mine()
        .then((orgs) => {
          const list = Array.isArray(orgs) ? orgs : Array.isArray(orgs?.results) ? orgs.results : [];
          if (isMounted && list[0]?.name) setOrgName(list[0].name);
        })
        .catch(() => {
          if (isMounted) setOrgUnavailable(true);
        });
    }

    return () => {
      isMounted = false;
    };
  }, [isOrg]);

  const displayName = userLoading
    ? ""
    : isOrg
      ? orgName || user?.raw?.name || user?.name || "Organisation not named"
      : user?.name ||
        (user?.first_name ? `${user.first_name} ${user.last_name || ""}`.trim() : "") ||
        NAME_UNKNOWN;

  const displayEmail =
    user?.email ||
    user?.raw?.base_details?.contact_email ||
    user?.raw?.contact_email ||
    "";

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const isItemActive = (item) =>
    activeItem === item.name ||
    (item.name === "Organisational Profile" && activeItem === "Organizational Profile") ||
    (item.name === "Overview" && (activeItem === "Over View" || activeItem === "Home")) ||
    pathMatches(location.pathname, item.match);

  const mobileTabs = isOrg
    ? [
        { name: "Overview", path: "/enabler/dashboard", icon: LayoutGrid },
        { name: "Opportunities", path: "/enabler/opportunities-posted", icon: Briefcase },
        { name: "Verification", path: "/enabler/verification-status", icon: ShieldCheck },
      ]
    : [
        { name: "Overview", path: "/volunteer/dashboard", icon: LayoutGrid },
        { name: "Engagements", path: "/volunteer/engagements", icon: Archive },
        { name: "Credentials", path: "/volunteer/credentials", icon: Award },
      ];

  return (
    <div className="min-h-screen bg-[#F9FAFB] font-sans antialiased text-gray-900">
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 left-0 bottom-0 h-screen h-[100dvh] z-40 w-64 lg:w-72 flex flex-col justify-between py-5 px-4 text-white overflow-hidden transition-transform duration-200 ease-in-out select-none shadow-xl lg:shadow-none ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
        style={{ backgroundColor: BRAND_PURPLE }}
      >
        <div className="flex flex-col gap-4 sm:gap-5 min-h-0">
          <div className="flex items-center justify-between px-1">
            <Link
              to={homePath}
              className="bg-white rounded-2xl py-2 px-3.5 shadow-sm flex items-center justify-center w-full max-w-[155px] hover:opacity-95 transition-opacity"
            >
              <img src={logoImg} alt="AfriVate" className="h-5 sm:h-6 w-auto object-contain" />
            </Link>
            <button
              onClick={() => setMobileOpen(false)}
              className="lg:hidden text-white/80 hover:text-white p-1 rounded-lg"
              aria-label="Close sidebar"
            >
              <X size={20} />
            </button>
          </div>

          <nav className="flex flex-col gap-1 mt-1 overflow-y-auto pr-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = isItemActive(item);
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3.5 px-4 py-2.5 rounded-2xl text-xs sm:text-sm transition-all duration-150 ${
                    isActive
                      ? "bg-white font-bold shadow-sm"
                      : "text-white/85 hover:text-white hover:bg-white/10 font-medium"
                  }`}
                  style={{ color: isActive ? BRAND_PURPLE : undefined }}
                >
                  <Icon
                    size={17}
                    className={isActive ? "stroke-[2.5]" : "stroke-[2] text-white/90"}
                    style={{ color: isActive ? BRAND_PURPLE : undefined }}
                  />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-3 pt-3 border-t border-white/15 shrink-0">
          <div className="flex flex-col gap-0.5 text-xs">
            <button
              onClick={handleLogout}
              className="flex items-center gap-2.5 px-2.5 py-1.5 text-white/80 hover:text-white rounded-lg hover:bg-white/10 transition-colors text-left font-medium"
            >
              <LogOut size={15} />
              <span>Log out</span>
            </button>
            <Link
              to="/support"
              className="flex items-center gap-2.5 px-2.5 py-1.5 text-white/80 hover:text-white rounded-lg hover:bg-white/10 transition-colors font-medium"
            >
              <Headphones size={15} />
              <span>Support</span>
            </Link>
          </div>

          <div className="flex items-center gap-3 px-1 pt-1">
            <div className="relative shrink-0">
              {profilePic ? (
                <img
                  src={profilePic}
                  alt={displayName}
                  className="w-8 h-8 rounded-full object-cover border border-white/30 shadow-sm"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-white/20 border border-white/30 flex items-center justify-center font-bold text-white text-xs uppercase shadow-sm">
                  {avatarMark(displayName)}
                </div>
              )}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-semibold text-white truncate leading-tight">{displayName}</p>
              {displayEmail && (
                <p className="text-[10px] text-white/60 truncate mt-0.5">{displayEmail}</p>
              )}
              {orgUnavailable && (
                <p className="text-[10px] text-amber-200 truncate mt-0.5">
                  Your organisation could not be loaded.
                </p>
              )}
              {photoUnavailable && !profilePic && (
                <p className="text-[10px] text-amber-200 truncate mt-0.5">
                  Profile photo could not be loaded.
                </p>
              )}
            </div>
          </div>
        </div>
      </aside>

      <div className="lg:pl-72 min-h-screen flex flex-col min-w-0">
        <header
          className="h-14 flex items-center justify-between px-4 sm:px-6 lg:px-8 text-white shrink-0 sticky top-0 z-30 shadow-sm"
          style={{ backgroundColor: BRAND_PURPLE }}
        >
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden w-9 h-9 rounded-xl bg-white text-gray-800 flex items-center justify-center shadow-xs focus:outline-none active:scale-95 transition-transform"
              aria-label="Open navigation menu"
            >
              <Menu size={18} strokeWidth={2.5} />
            </button>
            <span className="text-sm font-semibold tracking-wide">
              {isOrg ? "Organisation" : "Volunteer"}
            </span>
          </div>

          <button
            type="button"
            aria-label={
              unreadUnavailable
                ? "Notifications, unread count could not be loaded"
                : unreadCount > 0
                  ? `Notifications, ${unreadCount} unread`
                  : "Notifications"
            }
            title={unreadUnavailable ? "Unread count could not be loaded" : undefined}
            onClick={() => setNotificationsOpen(true)}
            className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center text-white transition-colors relative cursor-pointer"
          >
            <Bell size={18} />
            {unreadUnavailable ? (
              <span className="w-2 h-2 rounded-full bg-amber-300 absolute top-2 right-2 border border-[#843A7F]" />
            ) : unreadCount > 0 ? (
              <span className="w-2 h-2 rounded-full bg-emerald-400 absolute top-2 right-2 border border-[#843A7F]" />
            ) : null}
          </button>
        </header>

        <main
          className={`flex-1 w-full ${
            fullWidth
              ? "p-0 max-w-none pb-36 lg:pb-9"
              : "p-4 sm:p-7 lg:p-9 max-w-[1400px] mx-auto pb-36 lg:pb-9"
          }`}
        >
          {children}
        </main>

        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/98 backdrop-blur-md border-t border-gray-200/80 shadow-lg">
          <div className="px-5 py-2 flex items-center justify-between border-b border-gray-100">
            <div className="flex items-center gap-2.5 min-w-0">
              {profilePic ? (
                <img
                  src={profilePic}
                  alt={displayName}
                  className="w-7 h-7 rounded-full object-cover border border-gray-200"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center text-gray-700 font-bold text-xs uppercase">
                  {avatarMark(displayName)}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-gray-900 truncate leading-tight">{displayName}</p>
                <p className="text-[10px] text-gray-400 truncate">{displayEmail}</p>
              </div>
            </div>
          </div>

          <div className="px-2 pt-1 pb-1 flex items-center justify-around">
            {mobileTabs.map((tab) => {
              const Icon = tab.icon;
              const active = location.pathname === tab.path || activeItem === tab.name;
              return (
                <Link
                  key={tab.name}
                  to={tab.path}
                  className={`flex flex-col items-center justify-center py-1 px-3 rounded-2xl min-w-[70px] transition-colors ${
                    active ? "bg-[#843A7F]/10 text-[#843A7F] font-bold" : "text-gray-500 hover:text-gray-900 font-medium"
                  }`}
                >
                  <Icon size={17} className={active ? "stroke-[2.5]" : "stroke-2"} />
                  <span className="text-[10px] mt-0.5">{tab.name}</span>
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex flex-col items-center justify-center py-1 px-3 rounded-2xl min-w-[70px] text-gray-500 hover:text-gray-900 font-medium"
            >
              <MoreHorizontal size={17} />
              <span className="text-[10px] mt-0.5">More</span>
            </button>
          </div>
        </div>
      </div>

      <NotificationModal isOpen={notificationsOpen} onClose={() => setNotificationsOpen(false)} />
    </div>
  );
}

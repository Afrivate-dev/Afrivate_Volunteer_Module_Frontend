import React, { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useUser } from '../../context/UserContext';
import { profile, getRole, getAccessToken, notifications, collectPaged } from '../../services/api';
import logoImg from '../../Assets/AfriVate_logo_long_white_on_navy.png';

const NavBar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const { user, logout, loading: userLoading } = useUser();
  const [profilePic, setProfilePic] = useState(null);
  const [photoUnavailable, setPhotoUnavailable] = useState(false);
  const [unreadCount, setUnreadCount] = useState(null);
  const [unreadUnavailable, setUnreadUnavailable] = useState(false);
  const signedIn = Boolean(user) || (userLoading && Boolean(getAccessToken()));

  const closeMenu = () => setIsOpen(false);

  useEffect(() => {
    if (!signedIn) {
      setProfilePic(null);
      setPhotoUnavailable(false);
      return;
    }
    const rawPic = user?.raw?.base_details?.profile_pic || user?.raw?.profile_pic;
    if (rawPic) {
      setProfilePic(rawPic);
      return;
    }
    setPhotoUnavailable(false);
    profile.pictureGet().then(picData => {
      if (picData?.profile_pic) setProfilePic(picData.profile_pic);
    }).catch(() => setPhotoUnavailable(true));
  }, [user, signedIn]);

  useEffect(() => {
    if (!signedIn) {
      setUnreadCount(null);
      setUnreadUnavailable(false);
      return;
    }
    const loadUnreadCount = async () => {
      try {
        let count = 0;
        try {
          const unread = await notifications.unreadCount();
          const parsed = Number(unread?.count);
          if (!Number.isFinite(parsed)) throw new Error("missing count");
          count = parsed;
        } catch {
          const raw = await collectPaged((page) => notifications.list({ page, page_size: 50 }));
          count = raw.filter(item => item.current_user_read === false).length;
        }
        setUnreadCount(count);
        setUnreadUnavailable(false);
      } catch (err) {
        console.error('Error loading unread notifications:', err);
        setUnreadUnavailable(true);
      }
    };
    loadUnreadCount();
  }, [signedIn]);

  const profileInfo = useMemo(() => {
    const raw = user?.raw;
    let name = userLoading ? "" : (user?.name || "Name not recorded");
    let title = '';
    if (raw) {
      if (raw.first_name || raw.last_name) {
        name = `${raw.first_name || ''} ${raw.last_name || ''}`.trim();
      } else if (raw.name) {
        name = raw.name;
      }
      if (raw.title) title = raw.title;
      else if (raw.about) title = raw.about.split('\n')[0];
    }
    return { name, title };
  }, [user, userLoading]);

  const role = getRole();

  const handleLogout = () => {
    setIsOpen(false);
    logout();
    navigate('/');
  };

  return (
    <>
      {/* Navbar */}
      <nav className="fixed font-sans bg-white top-0 z-20 px-4 py-3 h-14
                      flex items-center justify-between w-full">
        {/* Left side - Hamburger and Home */}
        <div className="flex items-center gap-4">
          <i
            className="fa-solid fa-bars text-xl font-bold cursor-pointer text-gray-800"
            onClick={() => setIsOpen(true)}
          ></i>
        </div>

        <div className="flex-1 flex justify-center mx-2 md:mx-4">
          <img src={logoImg} alt="AfriVate" className="h-8 md:h-9 w-auto object-contain" />
        </div>

        {/* Right side - Bell icon */}
        <div className="flex items-center relative min-w-[1.25rem]">
          {signedIn ? (
            <Link
              to="/notifications"
              className="text-gray-800 hover:text-[#8D4087] relative"
              aria-label={unreadUnavailable ? "Notifications, unread count could not be loaded" : "Notifications"}
              title={unreadUnavailable ? "Unread count could not be loaded" : undefined}
            >
              <i className="fa-regular fa-bell text-xl" role="img" aria-hidden="true"></i>
              {unreadUnavailable ? (
                <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-amber-400" />
              ) : unreadCount > 0 ? (
                <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              ) : null}
            </Link>
          ) : null}
        </div>
      </nav>

      {/* Sidebar */}
      <div
        className={`fixed top-0 left-0 h-full w-[270px] rounded-tr-3xl rounded-br-3xl bg-[#FAFAFA] shadow-2xl z-50 transform transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {signedIn ? (
            <div className="px-3 py-5 text-center">
              {profilePic ? (
                <img 
                  src={profilePic} 
                  alt={profileInfo.name}
                  className="w-[50px] h-[50px] mx-auto rounded-full object-cover border-2 border-[#8D4087]"
                />
              ) : userLoading ? (
                <div className="w-[50px] h-[50px] bg-gray-200 animate-pulse mx-auto rounded-full" />
              ) : (
                <div className="w-[50px] h-[50px] bg-gray-300 mx-auto rounded-full flex items-center justify-center text-[#8D4087] font-bold text-lg">
                  {profileInfo.name && profileInfo.name !== "Name not recorded" ? profileInfo.name.charAt(0).toUpperCase() : "—"}
                </div>
              )}
              <p className="font-sans text-xl text-black mt-3 font-bold truncate px-2">{userLoading ? " " : profileInfo.name}</p>
              {photoUnavailable && !profilePic && !userLoading && (
                <p className="text-xs text-amber-800 mt-1 px-2">Profile photo could not be loaded.</p>
              )}
              {!userLoading && profileInfo.title ? (
                <p className="font-sans text-sm text-[#797979] truncate px-2">{profileInfo.title}</p>
              ) : null}
            </div>
          ) : (
            <div className="px-3 py-5 text-center">
              <img src={logoImg} alt="AfriVate" className="h-8 mx-auto w-auto object-contain" />
            </div>
          )}

          {signedIn ? (
            <ul className="p-4 space-y-5 text-sm text-black font-medium font-sans">
              <Link to={role === 'pathfinder' ? '/volunteer/dashboard' : '/enabler/dashboard'} onClick={closeMenu}>
                <li className="bg-white py-2 px-3 rounded-xl hover:bg-gray-300 flex items-center gap-3 m-2">
                  <i className="fas fa-house"></i> Home
                </li>
              </Link>
              {role === 'pathfinder' ? (
                <Link to="/my-applications" onClick={closeMenu}>
                  <li className="bg-white py-2 px-3 rounded-xl hover:bg-gray-300 flex items-center gap-3 m-2">
                    <i className="fas fa-file-alt"></i> My Applications
                  </li>
                </Link>
              ) : (
                <Link to="/enabler/dashboard" onClick={closeMenu}>
                  <li className="bg-white py-2 px-3 rounded-xl hover:bg-gray-300 flex items-center gap-3 m-2">
                    <i className="fas fa-chart-line"></i> Dashboard
                  </li>
                </Link>
              )}
              {role === 'pathfinder' && (
                <Link to="/available-opportunities" onClick={closeMenu}>
                  <li className="bg-white py-2 px-3 rounded-xl hover:bg-gray-300 flex items-center gap-3 m-2">
                    <i className="fas fa-briefcase"></i> Available Opportunities
                  </li>
                </Link>
              )}
              {role === 'pathfinder' && (
                <Link to="/volunteer/home" onClick={closeMenu}>
                  <li className="bg-white py-2 px-3 rounded-xl hover:bg-gray-300 flex items-center gap-3 m-2">
                    <i className="fas fa-hands-helping"></i> Volunteer
                  </li>
                </Link>
              )}
              {role === 'pathfinder' && (
                <Link to="/pathfinder/experience" onClick={closeMenu}>
                  <li className="bg-white py-2 px-3 rounded-xl hover:bg-gray-300 flex items-center gap-3 m-2">
                    <i className="fas fa-award"></i> My Experience
                  </li>
                </Link>
              )}
              <Link to="/bookmarks" onClick={closeMenu}>
                <li className="bg-white py-2 px-3 rounded-xl hover:bg-gray-300 flex items-center gap-3 m-2">
                  <i className="fas fa-bookmark"></i> Bookmarks
                </li>
              </Link>
              <Link to={role === "enabler" ? "/enabler/profile" : "/profile"} onClick={closeMenu}>
                <li className="bg-white py-2 px-3 rounded-xl hover:bg-gray-300 flex items-center gap-3 m-2">
                  <i className="fas fa-user"></i> Profile
                </li>
              </Link>
              {role === "pathfinder" && (
                <Link to="/pathfinder/settings" onClick={closeMenu}>
                  <li className="bg-white py-2 px-3 rounded-xl hover:bg-gray-300 flex items-center gap-3 m-2">
                    <i className="fas fa-cog"></i> Settings
                  </li>
                </Link>
              )}
            </ul>
          ) : (
            <ul className="p-4 space-y-5 text-sm text-black font-medium font-sans">
              <Link to="/" onClick={closeMenu}>
                <li className="bg-white py-2 px-3 rounded-xl hover:bg-gray-300 flex items-center gap-3 m-2">
                  <i className="fas fa-house"></i> Home
                </li>
              </Link>
              <Link to="/contact" onClick={closeMenu}>
                <li className="bg-white py-2 px-3 rounded-xl hover:bg-gray-300 flex items-center gap-3 m-2">
                  <i className="fas fa-envelope"></i> Contact us
                </li>
              </Link>
              <Link to="/about" onClick={closeMenu}>
                <li className="bg-white py-2 px-3 rounded-xl hover:bg-gray-300 flex items-center gap-3 m-2">
                  <i className="fas fa-info-circle"></i> About us
                </li>
              </Link>
              <Link to="/login" onClick={closeMenu}>
                <li className="bg-white py-2 px-3 rounded-xl hover:bg-gray-300 flex items-center gap-3 m-2">
                  <i className="fas fa-sign-in-alt"></i> Log in
                </li>
              </Link>
              <Link to="/signup" onClick={closeMenu}>
                <li className="bg-white py-2 px-3 rounded-xl hover:bg-gray-300 flex items-center gap-3 m-2">
                  <i className="fas fa-user-plus"></i> Sign up
                </li>
              </Link>
            </ul>
          )}

          {signedIn && user ? (
            <div className="px-4 pb-6">
              <button
                type="button"
                onClick={handleLogout}
                className="bg-white py-2 px-3 rounded-xl hover:bg-gray-300 flex items-center gap-3 w-full m-2 text-sm font-medium text-black"
              >
                <i className="fas fa-sign-out-alt"></i>
                <span>Logout</span>
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-40 z-40 "
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
};

export default NavBar;


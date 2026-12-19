import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useUser } from '../../context/UserContext';
import { profile, notifications, collectPaged } from '../../services/api';
import logoImg from '../../Assets/AfriVate_logo_long_white_on_navy.png';

const EnablerNavbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [profilePic, setProfilePic] = useState(null);
  const [photoUnavailable, setPhotoUnavailable] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, loading: userLoading } = useUser();
  const [unreadCount, setUnreadCount] = useState(null);
  const [unreadUnavailable, setUnreadUnavailable] = useState(false);

  useEffect(() => {
    const rawPic = user?.raw?.base_details?.profile_pic || user?.raw?.profile_pic;
    if (rawPic) {
      setProfilePic(rawPic);
      return;
    }
    setPhotoUnavailable(false);
    profile.pictureGet().then(picData => {
      if (picData?.profile_pic) setProfilePic(picData.profile_pic);
    }).catch(() => setPhotoUnavailable(true));
  }, [user]);

  useEffect(() => {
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
  }, []);

  const handleLogout = () => {
    setIsOpen(false);
    logout();
    navigate('/');
  };

  const isActive = (path) => {
    return location.pathname === path;
  };

  const getDisplayName = () => {
    if (userLoading) return "";
    return user?.raw?.name || user?.name || "Name not recorded";
  };

  return (
    <>
      <nav className="fixed font-sans bg-white top-0 z-20 px-4 py-3 h-14 flex items-center justify-between w-full">
        <div className="flex items-center gap-4">
          <i
            className="fa-solid fa-bars text-xl font-bold cursor-pointer text-gray-800"
            onClick={() => setIsOpen(true)}
          ></i>
        </div>

        <div className="flex-1 flex justify-center mx-2 md:mx-4">
          <img src={logoImg} alt="AfriVate" className="h-8 md:h-9 w-auto object-contain" />
        </div>

        <div className="flex items-center">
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
        </div>
      </nav>

      <div
        className={`fixed top-0 left-0 h-full w-[270px] rounded-tr-3xl rounded-br-3xl bg-[#E5E5E5] shadow-2xl z-50 transform transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          <Link 
            to="/enabler/profile" 
            onClick={() => setIsOpen(false)}
            className="px-4 py-6 flex items-center gap-3 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer"
          >
            {profilePic ? (
              <img src={profilePic} alt="Profile" className="w-12 h-12 border-2 border-[#8D4087] rounded-full flex-shrink-0 object-cover" />
            ) : (
              <div className="w-12 h-12 border-2 border-[#8D4087] rounded-full flex-shrink-0 flex items-center justify-center bg-gray-200">
                <i className="fa-solid fa-user text-[#8D4087]"></i>
              </div>
            )}
            <div className="min-w-0">
              <p className="font-sans text-lg font-bold text-[#8D4087] truncate">{getDisplayName()}</p>
              {photoUnavailable && !profilePic && !userLoading && (
                <p className="text-xs text-amber-800">Profile photo could not be loaded.</p>
              )}
            </div>
          </Link>

          <ul className="flex-1 px-3 space-y-2">
            <Link to="/enabler/dashboard" onClick={() => setIsOpen(false)}>
              <li className={`py-3 px-4 rounded-lg flex items-center gap-3 transition-colors ${
                isActive('/enabler/dashboard')
                  ? 'bg-[#E0C6FF] text-black'
                  : 'bg-transparent text-black hover:bg-gray-200'
              }`}>
                <i className="fas fa-house"></i>
                <span className="font-medium">Home</span>
              </li>
            </Link>
            
            <Link to="/enabler/recommendations" onClick={() => setIsOpen(false)}>
              <li className={`py-3 px-4 rounded-lg flex items-center gap-3 transition-colors ${
                isActive('/enabler/recommendations')
                  ? 'bg-[#E0C6FF] text-black'
                  : 'bg-transparent text-black hover:bg-gray-200'
              }`}>
                <i className="fas fa-briefcase"></i>
                <span className="font-medium">Recommendations</span>
              </li>
            </Link>
            
            <Link to="/enabler/opportunities-posted" onClick={() => setIsOpen(false)}>
              <li className={`py-3 px-4 rounded-lg flex items-center gap-3 transition-colors ${
                isActive('/enabler/opportunities-posted')
                  ? 'bg-[#E0C6FF] text-black'
                  : 'bg-transparent text-black hover:bg-gray-200'
              }`}>
                <i className="fas fa-file-alt"></i>
                <span className="font-medium">Opportunities Posted</span>
              </li>
            </Link>
            
            <Link to="/enabler/bookmarked-pathfinders" onClick={() => setIsOpen(false)}>
              <li className={`py-3 px-4 rounded-lg flex items-center gap-3 transition-colors ${
                isActive('/enabler/bookmarked-pathfinders')
                  ? 'bg-[#E0C6FF] text-black'
                  : 'bg-transparent text-black hover:bg-gray-200'
              }`}>
                <i className="fas fa-bookmark"></i>
                <span className="font-medium">Bookmarked volunteers</span>
              </li>
            </Link>

            <Link to="/enabler/credentials" onClick={() => setIsOpen(false)}>
              <li className={`py-3 px-4 rounded-lg flex items-center gap-3 transition-colors ${
                isActive('/enabler/credentials')
                  ? 'bg-[#E0C6FF] text-black'
                  : 'bg-transparent text-black hover:bg-gray-200'
              }`}>
                <i className="fas fa-certificate"></i>
                <span className="font-medium">Credentials</span>
              </li>
            </Link>
            
            <Link to="/enabler/registration" onClick={() => setIsOpen(false)}>
              <li className={`py-3 px-4 rounded-lg flex items-center gap-3 transition-colors ${
                isActive('/enabler/registration')
                  ? 'bg-[#E0C6FF] text-black'
                  : 'bg-transparent text-black hover:bg-gray-200'
              }`}>
                <i className="fas fa-arrow-circle-up"></i>
                <span className="font-medium">Upgrade</span>
              </li>
            </Link>
            
            <Link to="/enabler/settings" onClick={() => setIsOpen(false)}>
              <li className={`py-3 px-4 rounded-lg flex items-center gap-3 transition-colors ${
                isActive('/enabler/settings')
                  ? 'bg-[#E0C6FF] text-black'
                  : 'bg-transparent text-black hover:bg-gray-200'
              }`}>
                <i className="fas fa-cog"></i>
                <span className="font-medium">Settings</span>
              </li>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full text-left py-3 px-4 rounded-lg flex items-center gap-3 transition-colors bg-transparent text-black hover:bg-gray-200"
            >
              <i className="fas fa-sign-out-alt"></i>
              <span className="font-medium">Logout</span>
            </button>
          </ul>

          <div className="px-3 pb-6">
            <Link
              to="/create-opportunity"
              onClick={() => setIsOpen(false)}
              className="block w-full bg-[#8D4087] text-white font-bold py-3 rounded-lg hover:bg-[#5A0091] transition-colors shadow-md text-center"
            >
              Post an opportunity
            </Link>
          </div>
        </div>
      </div>

      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-40 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
};

export default EnablerNavbar;


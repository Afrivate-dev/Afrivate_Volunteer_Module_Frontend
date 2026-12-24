import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { getAccessToken, getRole } from '../../services/api';
import { useUser } from '../../context/UserContext';
import { isProfileSetupPath } from '../../utils/profileComplete';

/**
 * Protects routes by requiring a valid access token.
 * Optional: pass role="enabler" or role="pathfinder" to restrict by role;
 * if the user's role doesn't match, they are redirected to their dashboard or login.
 */
export default function RequireAuth({ children, role }) {
  const location = useLocation();
  const access = getAccessToken();
  const { user, loading } = useUser();

  if (!access) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (role) {
    const currentRole = getRole();
    if (currentRole !== role) {
      if (currentRole === 'enabler') {
        return <Navigate to="/enabler/dashboard" replace />;
      }
      if (currentRole === 'pathfinder') {
        return <Navigate to="/pathf" replace />;
      }
      return <Navigate to="/login" state={{ from: location }} replace />;
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-purple-600 border-t-transparent" />
      </div>
    );
  }

  if (user?.hasProfile === false && !isProfileSetupPath(location.pathname)) {
    const currentRole = getRole();
    if (currentRole === 'enabler') {
      return <Navigate to="/enabler/profile-setup" replace />;
    }
    return <Navigate to="/pathfinder/profile-setup" state={{ mode: "edit" }} replace />;
  }

  return children;
}

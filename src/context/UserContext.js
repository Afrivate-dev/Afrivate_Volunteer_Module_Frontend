import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import * as api from '../services/api';
import { enablerProfileComplete, pathfinderProfileComplete } from '../utils/profileComplete';

const UserContext = createContext();

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};

function normalizeEnablerProfile(data) {
  if (!data) return null;
  const base = data.base_details || {};
  return {
    id: data.id,
    name: data.name || base.contact_email || 'Name not recorded',
    role: 'Enabler',
    email: base.contact_email || '',
    hasProfile: enablerProfileComplete(data),
    profileCompletion: null,
    profileViews: null,
    earningsThisMonth: null,
    activeProjects: [],
    recentEarnings: [],
    raw: data,
  };
}

function normalizePathfinderProfile(data) {
  if (!data) return null;
  const base = data.base_details || {};
  const name = [data.first_name, data.last_name].filter(Boolean).join(' ') || base.contact_email || 'Name not recorded';
  return {
    id: data.id,
    name,
    role: 'Pathfinder',
    email: base.contact_email || '',
    hasProfile: pathfinderProfileComplete(data),
    profileCompletion: null,
    profileViews: null,
    earningsThisMonth: null,
    activeProjects: [],
    recentEarnings: [],
    raw: data,
  };
}

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchUser = useCallback(async () => {
    setError(null);

    const access = api.getAccessToken();
    if (!access) {
      setUser(null);
      setLoading(false);
      return;
    }

    let role = api.getRole();
    // Role must be present before calling a profile endpoint — each role has a different URL.
    // If a token exists without a role (half-finished sign-in), try to recover once.
    if (!role) {
      try {
        const enabler = await api.profile.enablerGet();
        if (enabler && enabler.id != null) {
          api.setRole("enabler");
          role = "enabler";
        }
      } catch (_) {
        /* try pathfinder next */
      }
      if (!role) {
        try {
          const pathfinder = await api.profile.pathfinderGet();
          if (pathfinder && pathfinder.id != null) {
            api.setRole("pathfinder");
            role = "pathfinder";
          }
        } catch (_) {
          /* still unknown */
        }
      }
      if (!role) {
        api.clearTokens();
        setUser(null);
        setLoading(false);
        return;
      }
    }
    
    try {
      if (role === 'enabler') {
        const data = await api.profile.enablerGet();
        if (data && data.id != null) {
          setUser(normalizeEnablerProfile(data));
        } else {
          setUser({ id: null, name: '', role: 'Enabler', hasProfile: false, raw: null });
        }
        setLoading(false);
        return;
      }

      if (role === 'pathfinder') {
        const data = await api.profile.pathfinderGet();
        if (data && data.id != null) {
          setUser(normalizePathfinderProfile(data));
        } else {
          setUser({ id: null, name: '', role: 'Pathfinder', hasProfile: false, raw: null });
        }
        setLoading(false);
        return;
      }

      // Unknown role - don't try to fetch any profile
      setUser(null);
    } catch (err) {
      console.error("Error fetching user profile:", err);
      setError("Failed to load user data. Please refresh the page.");
      // Preserve role so RoleRedirect can still route to profile-setup instead of treating
      // the user as unauthenticated. A 404 (no profile yet) is the common case here.
      if (role === 'pathfinder') {
        setUser({ id: null, name: '', role: 'Pathfinder', hasProfile: false, raw: null });
      } else if (role === 'enabler') {
        setUser({ id: null, name: '', role: 'Enabler', hasProfile: false, raw: null });
      } else {
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  // The `storage` event only fires in OTHER tabs (not the current one), so this
  // keeps multiple open tabs in sync when the user logs in or out elsewhere.
  useEffect(() => {
    const handleStorage = (e) => {
      if (e.key === 'afrivate_access' || e.key === 'afrivate_role' || e.key === null) {
        fetchUser();
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [fetchUser]);

  const updateUser = (newData) => {
    setUser((prev) => (prev ? { ...prev, ...newData } : null));
  };

  const clearError = useCallback(() => setError(null), []);

  const logout = useCallback(async () => {
    setError(null);
    try {
      await api.auth.logout();
    } catch (err) {
      // Still clear local state on logout
    }
    api.clearTokens();
    setUser(null);
  }, []);

  return (
    // `refetchUser` is exposed so pages can trigger a re-sync after saving profile data.
    <UserContext.Provider value={{ user, loading, error, updateUser, logout, refetchUser: fetchUser, clearError }}>
      {children}
    </UserContext.Provider>
  );
};

export default UserContext;

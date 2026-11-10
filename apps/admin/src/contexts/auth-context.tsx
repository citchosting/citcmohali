'use client';
// apps/admin/src/contexts/auth-context.tsx

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api, getAccessToken, setAccessToken, clearTokens, refreshAccessToken } from '@/lib/api';

export interface SiteMembership {
  siteId: string;
  siteKey: string;
  siteName: string;
  roleName: string;
  permissions: string[];
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  isSuperAdmin: boolean;
  twoFactorEnabled: boolean;
  memberships: SiteMembership[];
}

interface LoginResponse {
  accessToken?: string;
  refreshToken?: string;
  requires2FA?: boolean;
  message?: string;
  user?: AuthUser;
}

interface AuthContextValue {
  user: AuthUser | null;
  activeSiteId: string | null;
  activeSite: SiteMembership | null;
  isLoading: boolean;
  login: (email: string, password: string, totp?: string) => Promise<LoginResponse>;
  logout: () => Promise<void>;
  setActiveSite: (siteId: string) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [activeSiteId, setActiveSiteId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const me = await api.get<AuthUser>('/admin/auth/me');
      setUser(me);
      if (me.memberships && me.memberships.length > 0) {
        const savedSite = localStorage.getItem('citc_active_site');
        if (savedSite && me.memberships.some((m) => m.siteId === savedSite)) {
          setActiveSiteId(savedSite);
        } else if (!activeSiteId && me.memberships[0]) {
          setActiveSiteId(me.memberships[0].siteId);
        }
      }
    } catch {
      // ignore
    }
  }, [activeSiteId]);

  // On mount, try to restore session from existing token or refresh cookie
  useEffect(() => {
    (async () => {
      try {
        let me: AuthUser | null = null;
        const existingToken = getAccessToken();

        // 1. If we have a stored access token, try /admin/auth/me directly
        if (existingToken) {
          try {
            me = await api.get<AuthUser>('/admin/auth/me');
          } catch {
            // Access token might be expired, fall through to refresh
          }
        }

        // 2. If access token was missing or expired, attempt silent refresh
        if (!me) {
          const newToken = await refreshAccessToken();
          if (newToken) {
            try {
              me = await api.get<AuthUser>('/admin/auth/me');
            } catch {
              // Refresh succeeded but me failed
            }
          }
        }

        // 3. If authenticated, set user and active site
        if (me) {
          setUser(me);
          const savedSite = localStorage.getItem('citc_active_site');
          const firstMembership = me.memberships?.[0];
          if (savedSite && me.memberships?.some((m) => m.siteId === savedSite)) {
            setActiveSiteId(savedSite);
          } else if (firstMembership) {
            setActiveSiteId(firstMembership.siteId);
          }
        } else {
          clearTokens();
          setUser(null);
        }
      } catch {
        clearTokens();
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const login = useCallback(
    async (email: string, password: string, totp?: string): Promise<LoginResponse> => {
      const data = await api.post<LoginResponse>('/admin/auth/login', { email, password, totp });

      if (data.requires2FA) {
        return data;
      }

      if (data.accessToken && data.user) {
        setAccessToken(data.accessToken);
        setUser(data.user);
        const firstMembership = data.user.memberships[0];
        if (firstMembership) {
          setActiveSiteId(firstMembership.siteId);
        }
      }
      return data;
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/admin/auth/logout');
    } catch {
      // best effort
    } finally {
      clearTokens();
      setUser(null);
      setActiveSiteId(null);
      window.location.href = '/login';
    }
  }, []);

  const setActiveSite = useCallback((siteId: string) => {
    setActiveSiteId(siteId);
    localStorage.setItem('citc_active_site', siteId);
  }, []);

  const activeSite = useMemo(
    () => user?.memberships.find((m) => m.siteId === activeSiteId) ?? null,
    [user, activeSiteId],
  );

  const value = useMemo(
    () => ({ user, activeSiteId, activeSite, isLoading, login, logout, setActiveSite, refreshUser }),
    [user, activeSiteId, activeSite, isLoading, login, logout, setActiveSite, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}


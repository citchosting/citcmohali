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
import { api, getAccessToken, setAccessToken, setRefreshToken, clearTokens, refreshAccessToken } from '@/lib/api';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  roleId: string | null;
  roleName: string | null;
  permissions: string[];
  twoFactorEnabled: boolean;
  isSuperAdmin?: boolean;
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
  activeSiteId: string;
  activeSite: {
    siteId: string;
    siteKey: string;
    siteName: string;
    roleName: string;
  } | null;
  isLoading: boolean;
  login: (email: string, password: string, totp?: string) => Promise<LoginResponse>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const me = await api.get<AuthUser>('/admin/auth/me');
      setUser(me);
    } catch {
      // ignore
    }
  }, []);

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

        // 3. If authenticated, set user
        if (me) {
          me.isSuperAdmin = me.roleName === 'Admin';
          setUser(me);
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
        if (data.refreshToken) {
          setRefreshToken(data.refreshToken);
        }
        data.user.isSuperAdmin = data.user.roleName === 'Admin';
        setUser(data.user);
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
      window.location.href = '/login';
    }
  }, []);

  const activeSite = useMemo(() => {
    if (!user) return null;
    return {
      siteId: 'main',
      siteKey: 'main',
      siteName: 'CITC – The Hub of IT',
      roleName: user.roleName || 'Administrator',
    };
  }, [user]);

  const activeSiteId = 'main';

  const value = useMemo(
    () => ({ user, activeSiteId, activeSite, isLoading, login, logout, refreshUser }),
    [user, activeSiteId, activeSite, isLoading, login, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

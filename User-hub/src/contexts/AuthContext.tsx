import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from 'react';
import {
  authApi,
  setAccessToken,
  clearAccessToken,
  refreshAccessToken,
  setRefreshToken,
} from '@/lib/api';
import { jwtDecode } from 'jwt-decode';

// ================= TYPES =================

interface User {
  id: number;
  username: string;
  email: string;
  role: string;
}

interface JWTPayload {
  sub: string;
  name: string;
  email: string;
  role: string;
  exp: number;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

// ================= CONTEXT =================

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
};

// ================= HELPERS =================

const parseTokenToUser = (token: string): User => {
  const decoded = jwtDecode<JWTPayload>(token);

  return {
    id: Number(decoded.sub),
    username: decoded.name,
    email: decoded.email,
    role: decoded.role,
  };
};

// ================= PROVIDER =================

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // ================= RESTORE SESSION =================
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const token = await refreshAccessToken();
        if (token) {
          setUser(parseTokenToUser(token));
        }
      } finally {
        setIsLoading(false);
      }
    };

    restoreSession();
  }, []);

  // ================= LOGIN =================
  const login = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const data = await authApi.login(email, password);

      setAccessToken(data.accessToken);
      setUser(parseTokenToUser(data.accessToken));
    } finally {
      setIsLoading(false);
    }
  }, []);

  // ================= REGISTER =================
  const register = async (
    username: string,
    email: string,
    password: string
  ) => {
    await authApi.register(username, email, password);
  };

  // ================= LOGOUT =================
  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      clearAccessToken();
      setRefreshToken(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        isAdmin: user?.role?.toLowerCase() === 'admin',
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

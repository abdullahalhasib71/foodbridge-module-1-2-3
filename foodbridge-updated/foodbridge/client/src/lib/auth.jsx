import { createContext, useContext } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, token } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const qc = useQueryClient();
  const { data: user, isLoading } = useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      if (!token.get()) return null;
      try {
        return (await api('/auth/me')).user;
      } catch (err) {
        if (err.status === 401 || err.status === 403) {
          token.clear();
          return null;
        }
        return qc.getQueryData(['me']) ?? null;
      }
    },
    staleTime: 60_000,
  });

  const signIn = async (path, body) => {
    const res = await api(path, { method: 'POST', body });
    token.set(res.token);
    qc.clear();
    qc.setQueryData(['me'], res.user);
    return res.user;
  };

  const value = {
    user: user ?? null,
    loading: isLoading,
    login: (body) => signIn('/auth/login', body),
    register: (body) => signIn('/auth/register', body),
    logout: () => {
      token.clear();
      qc.clear();
      qc.setQueryData(['me'], null);
    },
    setUser: (u) => qc.setQueryData(['me'], u),
    isVerified: user?.status === 'verified',
    is: (...roles) => Boolean(user) && roles.includes(user.role),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

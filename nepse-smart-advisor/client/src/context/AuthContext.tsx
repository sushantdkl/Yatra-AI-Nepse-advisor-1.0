import React, { createContext, useContext } from 'react';
import { AuthState, User } from '../types';

type Action = never;

// Default user for non-authenticated demo version
const defaultUser: User = {
  id: 'default-user',
  name: 'Demo User',
  email: 'demo@nepse.local',
  preferences: {
    riskTolerance: 'medium',
    preferredSectors: [],
  },
};

const initialState: AuthState = {
  user: defaultUser,
  token: 'demo-token',
  isAuthenticated: true,
  loading: false,
};

const AuthContext = createContext<{
  user: User | null;
  token: string | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
} | null>(null);

function reducer(state: AuthState): AuthState {
  return state;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state] = React.useReducer(reducer, initialState);

  const login = async () => {
    // No-op in demo mode
  };

  const register = async () => {
    // No-op in demo mode
  };

  const logout = () => {
    // No-op in demo mode
  };

  return (
    <AuthContext.Provider
      value={{
        user: state.user,
        token: state.token,
        loading: state.loading,
        isAuthenticated: !!state.token,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

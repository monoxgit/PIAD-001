import React, { createContext, useState, useContext, useEffect } from 'react';
import authService from '../services/authService';

interface User {
  username: string;
  role: string;
  id: number; // Add id property
}

interface AuthContextType {
  user: User | null;
  login: (username: string, password: string) => Promise<User | null>;
  logout: () => void;
  register: (username: string, password: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{children: React.ReactNode}> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const currentUser = authService.getCurrentUser();
    if (currentUser) {
      setUser(currentUser);
    }
  }, []);

  const login = async (username: string, password: string) => {
    await authService.login(username, password);
    const currentUser = authService.getCurrentUser();
    setUser(currentUser);
    return currentUser;
  };

  const logout = () => {
    authService.logout();
    setUser(null);
  };

  const register = async (username: string, password: string) => {
    await authService.register(username, password);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, register }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext) as AuthContextType;
};

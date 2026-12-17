/**
 * CivicEye — Auth Context
 * File: context/AuthContext.tsx
 *
 * CHANGES:
 *  - Added `isSosDept` boolean — true when logged-in staff belongs to
 *    police / fire / ambulance / disaster departments.
 *    Used by _layout.tsx to show/hide sos_dashboard tab and by
 *    staff-login.tsx to route correctly after login.
 */

import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  CivicUser,
  clearTokens,
  getAccessToken,
  getIsStaff,
  getMe,
  loginUser,
  logoutUser,
  registerUser,
  staffLoginUser,
} from '../services/api';

const DEPT_KEY = 'civiceye_department';

// Departments that use the SOS dashboard (not the regular staff dashboard)
export const SOS_DEPARTMENTS = new Set(['police', 'fire', 'ambulance', 'disaster']);

interface AuthContextType {
  user:        CivicUser | null;
  isLoading:   boolean;
  isLoggedIn:  boolean;
  isStaff:     boolean;
  isSosDept:   boolean;          // NEW: true for police/fire/ambulance/disaster staff
  department:  string | null;
  login:       (email: string, password: string) => Promise<void>;
  staffLogin:  (username: string, password: string) => Promise<void>;
  register:    (email: string, password: string, password2: string) => Promise<void>;
  logout:      () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user,       setUser]       = useState<CivicUser | null>(null);
  const [isStaff,    setIsStaff]    = useState(false);
  const [department, setDepartment] = useState<string | null>(null);
  const [isLoading,  setLoading]    = useState(true);

  // Derived: is this an SOS-type department?
  const isSosDept = isStaff && !!department && SOS_DEPARTMENTS.has(department.toLowerCase());

  // Restore session on launch
  useEffect(() => {
    (async () => {
      try {
        const token = await getAccessToken();
        if (token) {
          const [me, staff, dept] = await Promise.all([
            getMe(),
            getIsStaff(),
            AsyncStorage.getItem(DEPT_KEY),
          ]);
          setUser(me);
          setIsStaff(staff);
          setDepartment(dept);
        }
      } catch {
        await clearTokens();
        await AsyncStorage.removeItem(DEPT_KEY);
        setUser(null);
        setIsStaff(false);
        setDepartment(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // ── Citizen login ─────────────────────────────────────────────────────────
  const login = async (email: string, password: string) => {
    const res = await loginUser(email, password);
    setUser(res.user);
    setIsStaff(false);
    setDepartment(null);
    await AsyncStorage.removeItem(DEPT_KEY);
  };

  // ── Staff login ───────────────────────────────────────────────────────────
  const staffLogin = async (username: string, password: string) => {
    const res  = await staffLoginUser(username, password);
    const dept = res.department ?? null;

    const enrichedUser: CivicUser = {
      ...res.user,
      is_staff:   true,
      department: dept ?? undefined,
    };

    setUser(enrichedUser);
    setIsStaff(true);
    setDepartment(dept);

    if (dept) await AsyncStorage.setItem(DEPT_KEY, dept);
  };

  // ── Register ──────────────────────────────────────────────────────────────
  const register = async (email: string, password: string, password2: string) => {
    const res = await registerUser(email, password, password2);
    setUser(res.user);
    setIsStaff(false);
    setDepartment(null);
  };

  // ── Logout ────────────────────────────────────────────────────────────────
  const logout = async () => {
    await logoutUser();
    await AsyncStorage.removeItem(DEPT_KEY);
    setUser(null);
    setIsStaff(false);
    setDepartment(null);
  };

  return (
    <AuthContext.Provider value={{
      user,
      isLoading,
      isLoggedIn: !!user,
      isStaff,
      isSosDept,
      department,
      login,
      staffLogin,
      register,
      logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
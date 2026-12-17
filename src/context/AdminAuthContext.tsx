"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { adminFetch, getAdminToken, setAdminToken } from "@/lib/api";
import { AdminUser } from "@/types";

interface AdminAuthValue {
  admin: AdminUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AdminAuthContext = createContext<AdminAuthValue | undefined>(undefined);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  const checkMe = useCallback(async () => {
    const token = getAdminToken();
    if (!token) {
      setAdmin(null);
      setLoading(false);
      return;
    }
    try {
      const me = await adminFetch<AdminUser>("/auth/me");
      if (me.role !== "ADMIN") {
        setAdminToken(null);
        setAdmin(null);
      } else {
        setAdmin(me);
      }
    } catch {
      setAdminToken(null);
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkMe();
  }, [checkMe]);

  const login = async (email: string, password: string) => {
    const res = await adminFetch<{ token: string; user: AdminUser }>(
      "/auth/admin/login",
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
      }
    );
    setAdminToken(res.token);
    setAdmin(res.user);
  };

  const logout = () => {
    setAdminToken(null);
    setAdmin(null);
  };

  return (
    <AdminAuthContext.Provider value={{ admin, loading, login, logout }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error("useAdminAuth must be used inside AdminAuthProvider");
  return ctx;
}

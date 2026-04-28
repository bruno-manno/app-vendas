import * as SecureStore from "expo-secure-store";
import * as Sentry from "@sentry/react-native";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { api, setAuthToken, setUnauthorizedHandler } from "../services/api";
import type { User } from "../types";

const TOKEN_KEY = "auth_token";
const USER_KEY = "auth_user";

type AuthContextValue = {
  token: string | null;
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateUser: (user: User) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const signOut = useCallback(async () => {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.deleteItemAsync(USER_KEY);
    setToken(null);
    setUser(null);
    setAuthToken(null);
    Sentry.setUser(null);
  }, []);

  const updateUser = useCallback(async (nextUser: User) => {
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(nextUser));
    setUser(nextUser);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      void signOut();
    });
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const storedToken = await SecureStore.getItemAsync(TOKEN_KEY);
        const storedUser = await SecureStore.getItemAsync(USER_KEY);
        if (cancelled) return;
        if (storedToken && storedUser) {
          const parsedUser = JSON.parse(storedUser) as User;
          setToken(storedToken);
          setAuthToken(storedToken);
          setUser(parsedUser);
          Sentry.setUser({ id: String(parsedUser.id), email: parsedUser.email });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    setAuthToken(null);
    const res = await api.post<{ user: User; token: string }>("/auth/login", { email, password });
    const { user: u, token: t } = res.data;
    await SecureStore.setItemAsync(TOKEN_KEY, t);
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(u));
    setAuthToken(t);
    setToken(t);
    setUser(u);
    Sentry.setUser({ id: String(u.id), email: u.email });
  }, []);

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    setAuthToken(null);
    const res = await api.post<{ user: User; token: string }>("/auth/register", {
      name,
      email,
      password,
    });
    const { user: u, token: t } = res.data;
    await SecureStore.setItemAsync(TOKEN_KEY, t);
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(u));
    setAuthToken(t);
    setToken(t);
    setUser(u);
    Sentry.setUser({ id: String(u.id), email: u.email });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      user,
      loading,
      signIn,
      signUp,
      signOut,
      updateUser,
    }),
    [token, user, loading, signIn, signUp, signOut, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

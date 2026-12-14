// src/store/authStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@/types/user';

interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;

  setAuth: (user: User, token: string, refreshToken?: string) => void;
  setUser: (user: User) => void;
  setTokens: (token: string, refreshToken?: string) => void;
  logout: () => void;
}

/**
 * Convert the shape returned by the backend (`{ id, phone, name, ... }`)
 * into the frontend `User` type with backward-compatible aliases.
 */
export function normalizeUser(u: Partial<User> & Record<string, unknown>): User {
  const name = (u.name as string | null | undefined) ?? null;
  const phone = (u.phone as string | undefined) ?? '';

  return {
    id: (u.id as string) ?? '',
    phone,
    name,
    email: (u.email as string | null | undefined) ?? null,
    role: (u.role as User['role']) ?? 'GUEST',
    avatarUrl: (u.avatarUrl as string | null | undefined) ?? null,
    phoneVerified: Boolean(u.phoneVerified),
    idVerificationStatus:
      (u.idVerificationStatus as User['idVerificationStatus']) ?? 'UNVERIFIED',
    preferredLanguage: u.preferredLanguage as string | undefined,
    preferredCurrency: u.preferredCurrency as User['preferredCurrency'],
    preferredAiProvider: (u.preferredAiProvider as User['preferredAiProvider']) ?? 'AUTO',

    // Aliases
    fullName: name ?? '',
    phoneNumber: phone,
    verificationStatus: (u.idVerificationStatus as string | undefined) ?? 'UNVERIFIED',
  };
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,

      setAuth: (user, token, refreshToken) =>
        set({
          user,
          token,
          refreshToken: refreshToken ?? null,
          isAuthenticated: true,
        }),

      setUser: (user) => set({ user }),

      setTokens: (token, refreshToken) =>
        set({
          token,
          refreshToken: refreshToken ?? null,
          isAuthenticated: true,
        }),

      logout: () =>
        set({
          user: null,
          token: null,
          refreshToken: null,
          isAuthenticated: false,
        }),
    }),
    { name: 'nyumbalink-auth-v2' }
  )
);
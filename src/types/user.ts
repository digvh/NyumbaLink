// src/types/user.ts

export type Role = 'GUEST' | 'OWNER' | 'ADMIN' | 'SUPER_ADMIN';

export type VerificationStatus =
  | 'UNVERIFIED'
  | 'PENDING'
  | 'VERIFIED'
  | 'REJECTED';

export type Currency = 'TZS' | 'USD';

export type AiProvider = 'AUTO' | 'GEMINI' | 'OPENAI' | 'DEEPSEEK' | 'CLAUDE' | 'BUILTIN';

export interface User {
  // ---------- Backend-native fields ----------
  id: string;
  phone: string;
  name: string | null;
  email: string | null;
  role: Role;
  avatarUrl: string | null;
  phoneVerified: boolean;
  idVerificationStatus: VerificationStatus;
  preferredLanguage?: string;
  preferredCurrency?: Currency;
  preferredAiProvider?: AiProvider;

  // ---------- Backward-compatible aliases ----------
  /** Alias of `name` — kept for existing components. */
  fullName: string;
  /** Alias of `phone` — kept for existing components. */
  phoneNumber: string;
  /** Alias of `idVerificationStatus` — kept for existing components. */
  verificationStatus?: string;
}
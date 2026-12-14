// src/app/auth/callback/page.tsx
'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Sparkles, Loader2, AlertCircle } from 'lucide-react';
import { useAuthStore, normalizeUser } from '@/store/authStore';
import { apiService } from '@/lib/api';

function CallbackHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setTokens, setUser } = useAuthStore();
  const [status, setStatus] = useState<'loading' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const code = searchParams.get('code');
    const accessToken = searchParams.get('accessToken');
    const refreshToken = searchParams.get('refreshToken');
    const errParam = searchParams.get('error');

    if (errParam) {
      setStatus('error');
      setErrorMessage(
        errParam === 'google_auth_failed'
          ? 'Google sign-in was cancelled or failed.'
          : errParam
      );
      setTimeout(() => router.replace(`/login?error=${errParam}`), 2500);
      return;
    }

    const completeLogin = (token: string, refresh?: string) => {
      setTokens(token, refresh);
      apiService
        .getCurrentUser()
        .then((res) => {
          const payload = res.data as { user: Record<string, unknown> };
          setUser(normalizeUser(payload.user));
          router.replace('/dashboard');
        })
        .catch(() => {
          setStatus('error');
          setErrorMessage('Could not load your profile. Please try again.');
          setTimeout(() => router.replace('/login?error=profile_fetch'), 2500);
        });
    };

    if (code) {
      apiService
        .exchangeGoogleCode(code)
        .then((res) => {
          const d = res.data as { accessToken?: string; refreshToken?: string };
          if (!d?.accessToken) throw new Error('Missing token');
          completeLogin(d.accessToken, d.refreshToken);
        })
        .catch(() => {
          setStatus('error');
          setErrorMessage('Google login code expired. Please sign in again.');
          setTimeout(() => router.replace('/login?error=code_expired'), 2500);
        });
      return;
    }

    if (!accessToken) {
      setStatus('error');
      setErrorMessage('No token received from the server.');
      setTimeout(() => router.replace('/login?error=no_token'), 2500);
      return;
    }

    completeLogin(accessToken, refreshToken ?? undefined);
  }, [router, searchParams, setTokens, setUser]);

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden">
      <div className="blob w-96 h-96 bg-indigo-400 top-0 -left-20" />
      <div
        className="blob w-96 h-96 bg-purple-400 bottom-0 -right-20"
        style={{ animationDelay: '2s' }}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 text-center max-w-sm"
      >
        <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-lg">
          {status === 'loading' ? (
            <Loader2 className="w-8 h-8 text-white animate-spin" />
          ) : (
            <AlertCircle className="w-8 h-8 text-white" />
          )}
        </div>

        {status === 'loading' ? (
          <>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2 flex items-center justify-center gap-2">
              <Sparkles className="w-5 h-5" />
              Signing you in
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Just a moment while we finish setting things up…
            </p>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              Sign-in failed
            </h1>
            <p className="text-gray-600 dark:text-gray-400">{errorMessage}</p>
            <p className="text-sm text-gray-500 mt-4">
              Redirecting you to the login page…
            </p>
          </>
        )}
      </motion.div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
        </div>
      }
    >
      <CallbackHandler />
    </Suspense>
  );
}
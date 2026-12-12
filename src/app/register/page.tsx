// src/app/register/page.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Phone,
  KeyRound,
  Mail,
  Lock,
  User as UserIcon,
  Sparkles,
  CheckCircle2,
  ArrowLeft,
  Eye,
  EyeOff,
  ShieldCheck,
  Check,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { useAuthStore, normalizeUser } from '@/store/authStore';
import { apiService, googleAuthUrl } from '@/lib/api';
import GlassCard from '@/components/ui/GlassCard';
import GlassButton from '@/components/ui/GlassButton';
import GlassInput from '@/components/ui/GlassInput';

const registerSchema = z
  .object({
    fullName: z.string().trim().min(3, 'Full name is required'),
    phone: z
      .string()
      .trim()
      .regex(
        /^(\+?255|0)[67]\d{8}$/,
        'Enter a valid Tanzanian phone number (e.g. 0712345678)'
      ),
    email: z.string().trim().email('Enter a valid email address'),
    password: z
      .string()
      .min(8, 'At least 8 characters')
      .regex(/[a-z]/, 'Must contain a lowercase letter')
      .regex(/[A-Z]/, 'Must contain an uppercase letter')
      .regex(/[0-9]/, 'Must contain a number'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

const otpSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit code sent to your phone'),
});

type RegisterForm = z.infer<typeof registerSchema>;
type OtpForm = z.infer<typeof otpSchema>;

/** Live password strength: 0=none, 4=strong */
const strengthOf = (pw: string): number => {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[a-z]/.test(pw)) s++;
  if (/[A-Z]/.test(pw)) s++;
  if (/[0-9]/.test(pw)) s++;
  return s;
};

const STRENGTH_LABELS = ['', 'Weak', 'Fair', 'Good', 'Strong'] as const;
const STRENGTH_COLORS = [
  'bg-gray-200 dark:bg-gray-700',
  'bg-red-500',
  'bg-amber-500',
  'bg-yellow-500',
  'bg-emerald-500',
] as const;

export default function RegisterPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();

  const [step, setStep] = useState<'details' | 'otp'>('details');
  const [phone, setPhone] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const registerForm = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      phone: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const otpForm = useForm<OtpForm>({
    resolver: zodResolver(otpSchema),
    defaultValues: { code: '' },
  });

  const livePassword = registerForm.watch('password');
  const strength = strengthOf(livePassword ?? '');

  // ---------- Step 1 ----------
  const onSubmitDetails = async (data: RegisterForm) => {
    try {
      setIsLoading(true);
      const res = await apiService.registerPassword({
        name: data.fullName,
        phone: data.phone,
        email: data.email,
        password: data.password,
      });
      const payload = res.data as {
        phone: string;
        otpExpiresInMinutes: number;
        otpDeliveryNote?: string;
      };
      setPhone(payload.phone ?? data.phone);
      setStep('otp');
      toast.success(
        payload.otpDeliveryNote ?? 'Verification code sent',
        { duration: 6000 }
      );
    } catch (error: unknown) {
      const msg =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Registration failed';
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  // ---------- Step 2 ----------
  const onVerifyOtp = async (data: OtpForm) => {
    try {
      setIsLoading(true);
      const res = await apiService.verifyOtp({ phone, code: data.code });
      const payload = res.data as {
        user: Record<string, unknown>;
        accessToken: string;
        refreshToken: string;
      };
      setAuth(
        normalizeUser(payload.user),
        payload.accessToken,
        payload.refreshToken
      );
      toast.success('Welcome to NyumbaLink!');
      router.push('/dashboard');
    } catch (error: unknown) {
      const msg =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Verification failed';
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const onResend = async () => {
    try {
      setIsLoading(true);
      await apiService.resendOtp({ phone });
      toast.success('New code sent');
    } catch (error: unknown) {
      const msg =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Could not resend code';
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const onGoogle = () => {
    window.location.href = googleAuthUrl();
  };

  const benefits = [
    'Access to verified listings',
    'Direct owner contact',
    'Save favorite properties',
    'Real-time notifications',
  ];

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 relative overflow-hidden">
      <div className="blob w-96 h-96 bg-blue-400 top-0 -left-20" />
      <div className="blob w-96 h-96 bg-purple-400 bottom-0 -right-20" style={{ animationDelay: '2s' }} />
      <div className="blob w-96 h-96 bg-pink-400 top-1/3 right-1/3" style={{ animationDelay: '4s' }} />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-5xl relative z-10"
      >
        <div className="grid md:grid-cols-2 gap-6">
          {/* Benefits panel */}
          <GlassCard padding="lg" className="hidden md:flex flex-col justify-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.3 }}
              className="w-16 h-16 mb-6 rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-lg"
            >
              <Sparkles className="w-8 h-8 text-white" />
            </motion.div>
            <h2 className="text-3xl font-bold mb-4 text-gray-900 dark:text-white">
              Join <span className="gradient-text">NyumbaLink</span> Today
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-8">
              Create your free account and start finding your perfect home in Tanzania
            </p>
            <ul className="space-y-4">
              {benefits.map((b, i) => (
                <motion.li
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 + i * 0.1 }}
                  className="flex items-center gap-3"
                >
                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center flex-shrink-0">
                    <CheckCircle2 className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-gray-700 dark:text-gray-300">{b}</span>
                </motion.li>
              ))}
            </ul>

            <div className="mt-10 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
              <ShieldCheck className="w-4 h-4" />
              <span>Your data is encrypted and never shared with third parties</span>
            </div>
          </GlassCard>

          {/* Form panel */}
          <GlassCard padding="lg">
            <AnimatePresence mode="wait">
              {/* STEP 1 — Details */}
              {step === 'details' && (
                <motion.div
                  key="details"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="text-center mb-6">
                    <h2 className="text-3xl font-bold text-gray-900 dark:text-white">
                      Create Account
                    </h2>
                    <p className="mt-2 text-gray-600 dark:text-gray-400">
                      It&apos;s free and takes less than a minute
                    </p>
                  </div>

                  <form
                    onSubmit={registerForm.handleSubmit(onSubmitDetails)}
                    className="space-y-4"
                  >
                    <GlassInput
                      type="text"
                      autoComplete="name"
                      placeholder="Enter your full name"
                      label="Full Name"
                      icon={<UserIcon className="w-5 h-5" />}
                      error={registerForm.formState.errors.fullName?.message}
                      {...registerForm.register('fullName')}
                    />

                    <GlassInput
                      type="tel"
                      autoComplete="tel"
                      placeholder="0712 345 678"
                      label="Phone Number"
                      icon={<Phone className="w-5 h-5" />}
                      error={registerForm.formState.errors.phone?.message}
                      {...registerForm.register('phone')}
                    />

                    <GlassInput
                      type="email"
                      autoComplete="email"
                      placeholder="your@email.com"
                      label="Email"
                      icon={<Mail className="w-5 h-5" />}
                      error={registerForm.formState.errors.email?.message}
                      {...registerForm.register('email')}
                    />

                    <div>
                      <GlassInput
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="Create a strong password"
                        label="Password"
                        icon={<Lock className="w-5 h-5" />}
                        rightIcon={
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="text-gray-400 hover:text-gray-600 transition"
                          >
                            {showPassword ? (
                              <EyeOff className="w-5 h-5" />
                            ) : (
                              <Eye className="w-5 h-5" />
                            )}
                          </button>
                        }
                        error={registerForm.formState.errors.password?.message}
                        {...registerForm.register('password')}
                      />

                      {/* Strength meter */}
                      {livePassword && (
                        <div className="mt-2 flex items-center gap-2">
                          <div className="flex-1 flex gap-1">
                            {[1, 2, 3, 4].map((i) => (
                              <div
                                key={i}
                                className={`h-1 flex-1 rounded-full transition-colors ${
                                  i <= strength
                                    ? STRENGTH_COLORS[strength]
                                    : 'bg-gray-200 dark:bg-gray-700'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-xs text-gray-500 dark:text-gray-400 min-w-[42px] text-right">
                            {STRENGTH_LABELS[strength]}
                          </span>
                        </div>
                      )}

                      {/* Requirements */}
                      <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                        {[
                          { ok: (livePassword ?? '').length >= 8, label: '8+ characters' },
                          { ok: /[a-z]/.test(livePassword ?? ''), label: 'lowercase' },
                          { ok: /[A-Z]/.test(livePassword ?? ''), label: 'uppercase' },
                          { ok: /[0-9]/.test(livePassword ?? ''), label: 'number' },
                        ].map(({ ok, label }) => (
                          <li key={label} className="flex items-center gap-1">
                            <Check
                              className={`w-3 h-3 ${
                                ok ? 'text-emerald-500' : 'text-gray-300 dark:text-gray-600'
                              }`}
                            />
                            <span className={ok ? 'text-emerald-600 dark:text-emerald-400' : ''}>
                              {label}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <GlassInput
                      type={showConfirm ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Re-enter your password"
                      label="Confirm Password"
                      icon={<Lock className="w-5 h-5" />}
                      rightIcon={
                        <button
                          type="button"
                          onClick={() => setShowConfirm(!showConfirm)}
                          className="text-gray-400 hover:text-gray-600 transition"
                        >
                          {showConfirm ? (
                            <EyeOff className="w-5 h-5" />
                          ) : (
                            <Eye className="w-5 h-5" />
                          )}
                        </button>
                      }
                      error={registerForm.formState.errors.confirmPassword?.message}
                      {...registerForm.register('confirmPassword')}
                    />

                    <GlassButton
                      type="submit"
                      variant="gradient"
                      size="lg"
                      fullWidth
                      isLoading={isLoading}
                    >
                      Create Account
                    </GlassButton>
                  </form>

                  <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-white/30 dark:border-white/10" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase tracking-wider">
                      <span className="px-4 bg-white/70 dark:bg-gray-900/70 backdrop-blur-xl text-gray-500 dark:text-gray-400">
                        Or continue with
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onGoogle}
                    className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition shadow-sm"
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                    </svg>
                    <span className="font-medium text-gray-700 dark:text-gray-200">
                      Sign up with Google
                    </span>
                  </button>

                  <p className="mt-6 text-center text-sm text-gray-600 dark:text-gray-400">
                    Already have an account?{' '}
                    <Link
                      href="/login"
                      className="font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                    >
                      Sign in
                    </Link>
                  </p>
                </motion.div>
              )}

              {/* STEP 2 — OTP */}
              {step === 'otp' && (
                <motion.div
                  key="otp"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="text-center mb-6">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-lg">
                      <KeyRound className="w-8 h-8 text-white" />
                    </div>
                    <h2 className="text-3xl font-bold text-gray-900 dark:text-white">
                      Verify Your Phone
                    </h2>
                    <p className="mt-2 text-gray-600 dark:text-gray-400">
                      We sent a 6-digit code to <strong>{phone}</strong>
                    </p>
                  </div>

                  <form
                    onSubmit={otpForm.handleSubmit(onVerifyOtp)}
                    className="space-y-4"
                  >
                    <GlassInput
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      placeholder="• • • • • •"
                      label="Verification Code"
                      icon={<KeyRound className="w-5 h-5" />}
                      error={otpForm.formState.errors.code?.message}
                      className="text-center text-2xl tracking-[0.5em] font-mono"
                      {...otpForm.register('code')}
                    />

                    <GlassButton
                      type="submit"
                      variant="gradient"
                      size="lg"
                      fullWidth
                      isLoading={isLoading}
                    >
                      Verify & Continue
                    </GlassButton>

                    <div className="flex items-center justify-between text-sm pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          otpForm.reset();
                          setStep('details');
                        }}
                        className="flex items-center gap-1 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 transition"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        Change details
                      </button>
                      <button
                        type="button"
                        onClick={onResend}
                        disabled={isLoading}
                        className="text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 font-medium disabled:opacity-50"
                      >
                        Resend code
                      </button>
                    </div>
                  </form>

                  <div className="mt-6 p-3 rounded-lg bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/60 dark:border-blue-800/40">
                    <p className="text-xs text-blue-800 dark:text-blue-300 text-center">
                      🔒 For security, this code expires in 10 minutes.
                      Never share it with anyone.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </GlassCard>
        </div>
      </motion.div>
    </div>
  );
}
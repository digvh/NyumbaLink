// src/components/payment/MpesaModal.tsx
'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Phone,
  Loader2,
  CheckCircle2,
  XCircle,
  Smartphone,
  CreditCard,
  Mail,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { formatPrice } from '@/utils/helpers';
import { apiService } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

export type PaymentProvider = 'AZAMPAY_MPESA' | 'AZAMPAY_TIGO' | 'AZAMPAY_AIRTEL' | 'PESAPAL';

interface MpesaModalProps {
  isOpen: boolean;
  onClose: () => void;
  amount: number;
  currency?: 'TZS' | 'USD';
  bookingRef: string;
  targetType?: 'BOOKING' | 'RENT';
  rentDurationValue?: number;
  rentDurationUnit?: 'DAYS' | 'MONTHS' | 'YEARS';
  recipientOwnerName?: string;
  onSuccess: (reference: string, provider: PaymentProvider) => void;
  onFailure?: (reason: string) => void;
}

type Stage = 'phone' | 'processing' | 'awaiting' | 'success' | 'failed';

const PROVIDERS: {
  value: PaymentProvider;
  label: string;
  sub: string;
  method: string;
  color: string;
}[] = [
  { value: 'AZAMPAY_MPESA', label: 'M-Pesa', sub: 'AzamPay TZ', method: 'Mpesa', color: 'from-red-500 to-red-600' },
  { value: 'AZAMPAY_TIGO', label: 'Mixx by Yas', sub: 'AzamPay TZ', method: 'Tigo', color: 'from-blue-500 to-blue-700' },
  { value: 'AZAMPAY_AIRTEL', label: 'Airtel Money', sub: 'AzamPay TZ', method: 'Airtel', color: 'from-rose-500 to-pink-600' },
  { value: 'PESAPAL', label: 'Pesapal Card', sub: 'Visa / Intl', method: 'PESAPAL', color: 'from-indigo-500 to-purple-600' },
];

export default function MpesaModal({
  isOpen,
  onClose,
  amount,
  currency = 'TZS',
  bookingRef,
  targetType = 'BOOKING',
  rentDurationValue = 1,
  rentDurationUnit = 'MONTHS',
  recipientOwnerName,
  onSuccess,
  onFailure,
}: MpesaModalProps) {
  const { user } = useAuthStore();
  const [provider, setProvider] = useState<PaymentProvider>('AZAMPAY_MPESA');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [stage, setStage] = useState<Stage>('phone');
  const [errorMsg, setErrorMsg] = useState('');
  const [reference, setReference] = useState('');
  const [sandboxMode, setSandboxMode] = useState(false);
  const [sandboxTargetId, setSandboxTargetId] = useState(bookingRef);
  const [redirectUrl, setRedirectUrl] = useState<string | null>(null);
  const [recipientLabel, setRecipientLabel] = useState<string>(recipientOwnerName ?? 'Verified Property Owner');
  const [statusMessage, setStatusMessage] = useState('');
  const [confirmingSandbox, setConfirmingSandbox] = useState(false);
  const pollRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStage('phone');
      setErrorMsg('');
      setReference('');
      setSandboxMode(false);
      setSandboxTargetId(bookingRef);
      setRedirectUrl(null);
      setRecipientLabel(recipientOwnerName ?? 'Verified Property Owner');
      setStatusMessage('');
      setPhone(user?.phone ?? '');
      setEmail(user?.email ?? '');
    }
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [isOpen, bookingRef, recipientOwnerName, user?.phone, user?.email]);

  const normalizePhone = (raw: string): string => {
    const digits = raw.replace(/\D/g, '');
    if (digits.startsWith('0')) return `255${digits.slice(1)}`;
    if (!digits.startsWith('255') && digits.length === 9) return `255${digits}`;
    return digits;
  };

  const isValidPhone = (): boolean => {
    const n = normalizePhone(phone);
    return /^255[67]\d{8}$/.test(n);
  };

  const startLivePolling = (bookingId: string, chosenProvider: PaymentProvider) => {
    if (pollRef.current) clearInterval(pollRef.current);
    let ticks = 0;
    pollRef.current = setInterval(async () => {
      ticks++;
      if (ticks > 36) {
        if (pollRef.current) clearInterval(pollRef.current);
        return;
      }
      try {
        const res = await apiService.getPaymentForBooking(bookingId);
        const payload = res.data as { bookingStatus?: string; payment?: { status?: string; providerRef?: string } };
        if (payload?.bookingStatus === 'PAID' || payload?.payment?.status === 'SUCCESS') {
          if (pollRef.current) clearInterval(pollRef.current);
          const ref = payload.payment?.providerRef ?? bookingId;
          setReference(ref);
          setStage('success');
          toast.success('Payment verified and credited to the property owner!');
          onSuccess(ref, chosenProvider);
        } else if (payload?.payment?.status === 'FAILED') {
          if (pollRef.current) clearInterval(pollRef.current);
          setErrorMsg('Payment failed or was cancelled by the provider.');
          setStage('failed');
          onFailure?.('Payment failed');
        }
      } catch {
        // Ignore transient poll errors
      }
    }, 3000);
  };

  const handlePay = async () => {
    if (provider === 'PESAPAL') {
      if (!email.trim() || !email.includes('@')) {
        toast.error('Enter your email address for Pesapal Visa/Mastercard receipt');
        return;
      }
    } else if (!isValidPhone()) {
      toast.error('Enter a valid Tanzanian phone (e.g. 0712345678)');
      return;
    }

    setStage('processing');
    setErrorMsg('');

    try {
      const selectedMeta = PROVIDERS.find((p) => p.value === provider)!;

      if (targetType === 'RENT') {
        const res = await apiService.initiateRentPayment({
          agreementId: bookingRef,
          durationValue: rentDurationValue,
          durationUnit: rentDurationUnit,
          provider: provider === 'PESAPAL' ? 'PESAPAL' : 'AZAMPAY',
          method: selectedMeta.method,
          phone: phone.trim() || undefined,
          email: email.trim() || undefined,
        });
        const data = res.data as {
          rentPaymentId: string;
          recipientOwner?: string;
          providerRef?: string;
          redirectUrl?: string;
          sandboxMode?: boolean;
          message?: string;
        };
        if (data.recipientOwner) setRecipientLabel(data.recipientOwner);
        setSandboxTargetId(data.rentPaymentId);
        setSandboxMode(Boolean(data.sandboxMode));
        setRedirectUrl(data.redirectUrl ?? null);
        setStatusMessage(
          data.message || 'Confirm payment on your phone or in the Pesapal window.'
        );
        if (data.redirectUrl) {
          window.open(data.redirectUrl, '_blank', 'noopener,noreferrer');
        }
        setStage('awaiting');
        return;
      }

      // BOOKING checkout
      if (provider === 'PESAPAL') {
        const res = await apiService.initiatePesapalPayment({
          targetType: 'BOOKING',
          targetId: bookingRef,
          email: email.trim(),
          phone: phone.trim() || undefined,
        });
        const data = res.data as {
          redirectUrl?: string;
          providerRef?: string;
          sandboxMode?: boolean;
          recipientOwner?: string;
          message?: string;
        };
        if (data.recipientOwner) setRecipientLabel(data.recipientOwner);
        setSandboxTargetId(bookingRef);
        setSandboxMode(Boolean(data.sandboxMode));
        setRedirectUrl(data.redirectUrl ?? null);
        setStatusMessage(data.message || 'Complete Visa/Mastercard checkout in the opened tab.');
        if (data.redirectUrl) {
          window.open(data.redirectUrl, '_blank', 'noopener,noreferrer');
        }
        setStage('awaiting');
        if (!data.sandboxMode) {
          startLivePolling(bookingRef, provider);
        }
      } else {
        const res = await apiService.initiateAzamPay({
          targetType: 'BOOKING',
          targetId: bookingRef,
          phone: normalizePhone(phone),
          method: selectedMeta.method,
        });
        const data = res.data as {
          providerRef?: string;
          sandboxMode?: boolean;
          recipientOwner?: string;
          message?: string;
        };
        if (data.recipientOwner) setRecipientLabel(data.recipientOwner);
        setSandboxTargetId(bookingRef);
        setSandboxMode(Boolean(data.sandboxMode));
        setStatusMessage(
          data.message || `Check your ${selectedMeta.label} phone prompt and enter your PIN.`
        );
        setStage('awaiting');
        if (!data.sandboxMode) {
          startLivePolling(bookingRef, provider);
        }
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Could not initiate secure payment. Please try again.';
      setErrorMsg(msg);
      setStage('failed');
      onFailure?.(msg);
    }
  };

  const handleConfirmSandbox = async () => {
    setConfirmingSandbox(true);
    try {
      const res = await apiService.sandboxConfirmPayment({
        targetType,
        targetId: sandboxTargetId,
      });
      const data = res.data as { receipt?: string };
      const ref = data?.receipt ?? `SBX-${Date.now().toString().slice(-6)}`;
      setReference(ref);
      setStage('success');
      toast.success('Sandbox payment confirmed and credited to the property owner!');
      onSuccess(ref, provider);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Sandbox confirmation rejected by server';
      toast.error(msg);
      setErrorMsg(msg);
      setStage('failed');
    } finally {
      setConfirmingSandbox(false);
    }
  };

  const handleClose = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/55 backdrop-blur-sm z-[9999]"
            onClick={handleClose}
          />

          <div className="fixed inset-0 z-[10000] flex items-end sm:items-center justify-center p-0 sm:p-4 pointer-events-none">
            <motion.div
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 30 }}
              className="w-full max-w-md bg-white dark:bg-gray-900 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden pointer-events-auto"
            >
              {/* Header */}
              <div className="p-5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="font-bold text-gray-900 dark:text-white">
                      {targetType === 'RENT' ? 'Secured Rent Payment' : 'Secured Checkout'}
                    </h2>
                    <p className="text-xs text-gray-500">Recipient: {recipientLabel}</p>
                  </div>
                </div>
                <button
                  onClick={handleClose}
                  className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-800"
                  aria-label="Close"
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>

              {/* Body */}
              <div className="p-5">
                {stage === 'phone' && (
                  <>
                    <div className="rounded-2xl bg-gradient-to-br from-emerald-500/10 to-teal-500/10 border border-emerald-500/20 p-4 mb-5 text-center">
                      <p className="text-xs text-gray-500 mb-1">Verified Total Amount</p>
                      <p className="text-3xl font-bold gradient-text">
                        {formatPrice(amount, currency)}
                      </p>
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-1">
                        Credited directly to {recipientLabel}
                      </p>
                    </div>

                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Choose payment method
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-5">
                      {PROVIDERS.map((p) => {
                        const active = provider === p.value;
                        return (
                          <button
                            key={p.value}
                            type="button"
                            onClick={() => setProvider(p.value)}
                            className={`p-2.5 rounded-2xl text-xs font-semibold transition border ${
                              active
                                ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                                : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-indigo-300'
                            }`}
                          >
                            <div
                              className={`w-7 h-7 mx-auto rounded-lg bg-gradient-to-br ${p.color} mb-1 flex items-center justify-center text-white`}
                            >
                              {p.value === 'PESAPAL' ? (
                                <CreditCard className="w-3.5 h-3.5" />
                              ) : (
                                <Smartphone className="w-3.5 h-3.5" />
                              )}
                            </div>
                            <span className="block truncate">{p.label}</span>
                            <span className="block text-[10px] opacity-70">{p.sub}</span>
                          </button>
                        );
                      })}
                    </div>

                    {provider === 'PESAPAL' ? (
                      <>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Cardholder Email (Visa / Mastercard)
                        </label>
                        <div className="relative mb-2">
                          <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                          <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="visitor@example.com"
                            className="w-full pl-12 pr-4 py-3.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl text-gray-900 dark:text-white outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/20 transition"
                          />
                        </div>
                        <p className="text-xs text-gray-500 mb-5">
                          Opens Pesapal hosted checkout with server-verified IPN confirmation.
                        </p>
                      </>
                    ) : (
                      <>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Mobile Money Number
                        </label>
                        <div className="relative mb-2">
                          <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                          <input
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="0712 345 678"
                            className="w-full pl-12 pr-4 py-3.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl text-gray-900 dark:text-white outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/20 transition"
                          />
                        </div>
                        <p className="text-xs text-gray-500 mb-5">
                          Payment settles only after server verification for {recipientLabel}.
                        </p>
                      </>
                    )}

                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handlePay}
                      className="w-full py-3.5 rounded-2xl font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-500 shadow-lg shadow-emerald-500/30 hover:shadow-xl transition"
                    >
                      Pay {formatPrice(amount, currency)} Securely
                    </motion.button>
                  </>
                )}

                {stage === 'processing' && (
                  <div className="py-10 text-center">
                    <Loader2 className="w-12 h-12 mx-auto text-emerald-500 animate-spin mb-4" />
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">
                      Initializing Secure Checkout...
                    </h3>
                    <p className="text-sm text-gray-500">
                      Locking amount &amp; verifying recipient ({recipientLabel})
                    </p>
                  </div>
                )}

                {stage === 'awaiting' && (
                  <div className="py-6 text-center space-y-4">
                    <div className="w-16 h-16 mx-auto rounded-full bg-indigo-100 dark:bg-indigo-950/40 flex items-center justify-center">
                      <Smartphone className="w-8 h-8 text-indigo-600 animate-pulse" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">
                        {sandboxMode ? 'Sandbox Test Checkout Ready' : 'Awaiting Gateway Confirmation'}
                      </h3>
                      <p className="text-xs text-gray-600 dark:text-gray-400">{statusMessage}</p>
                    </div>

                    {redirectUrl && (
                      <a
                        href={redirectUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold"
                      >
                        Open Pesapal Window <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}

                    {sandboxMode ? (
                      <button
                        type="button"
                        disabled={confirmingSandbox}
                        onClick={handleConfirmSandbox}
                        className="w-full py-3 rounded-2xl font-bold text-white bg-gradient-to-r from-indigo-500 to-purple-600 shadow-lg"
                      >
                        {confirmingSandbox
                          ? 'Verifying & Crediting Owner...'
                          : 'Confirm Sandbox Test Payment Now'}
                      </button>
                    ) : (
                      <p className="text-xs text-gray-500">
                        Checking confirmation automatically — do not close if entering PIN.
                      </p>
                    )}
                  </div>
                )}

                {stage === 'success' && (
                  <div className="py-8 text-center">
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                      className="w-16 h-16 mx-auto mb-4 rounded-full bg-emerald-100 dark:bg-emerald-950/40 flex items-center justify-center"
                    >
                      <CheckCircle2 className="w-9 h-9 text-emerald-500" />
                    </motion.div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">
                      Payment Confirmed!
                    </h3>
                    <p className="text-sm text-gray-500 mb-3">
                      {formatPrice(amount, currency)} credited to <strong>{recipientLabel}</strong>
                    </p>
                    <div className="inline-block px-4 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-xs font-mono text-gray-700 dark:text-gray-300 mb-5">
                      Ref: {reference}
                    </div>
                    <button
                      onClick={handleClose}
                      className="w-full py-3 rounded-2xl font-semibold text-white bg-gradient-to-r from-indigo-500 to-purple-500"
                    >
                      Done
                    </button>
                  </div>
                )}

                {stage === 'failed' && (
                  <div className="py-8 text-center">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 dark:bg-red-950/40 flex items-center justify-center">
                      <XCircle className="w-9 h-9 text-red-500" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">
                      Payment Not Completed
                    </h3>
                    <p className="text-sm text-gray-500 mb-5">{errorMsg}</p>
                    <div className="flex gap-2">
                      <button
                        onClick={handleClose}
                        className="flex-1 py-3 rounded-2xl font-semibold border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => setStage('phone')}
                        className="flex-1 py-3 rounded-2xl font-semibold text-white bg-gradient-to-r from-emerald-500 to-teal-500"
                      >
                        Try Again
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}

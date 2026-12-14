// src/lib/api.ts
import axios, { AxiosError } from 'axios';
import { useAuthStore } from '@/store/authStore';

export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
  timeout: 65000, // Allow Render Free tier cold-start wake-up (~50s)
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().logout();
    }
    return Promise.reject(error);
  }
);

api.interceptors.response.use((response) => {
  if (
    response.data &&
    typeof response.data === 'object' &&
    'success' in response.data &&
    'data' in response.data
  ) {
    response.data = (response.data as { data: unknown }).data;
  }
  return response;
});

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
  errors?: Array<{ path: string; message: string }>;
}

export const googleAuthUrl = (): string => `${API_BASE}/auth/google`;

export const apiService = {
  // ---------- Auth — phone OTP ----------
  register: (data: { phone: string; name: string; email?: string }) =>
    api.post('/auth/register', data),
  verifyOtp: (data: { phone: string; code: string }) =>
    api.post('/auth/verify-otp', data),
  login: (data: { phone: string }) => api.post('/auth/login', data),
  resendOtp: (data: { phone: string }) => api.post('/auth/resend-otp', data),

  // ---------- Auth — password ----------
  exchangeGoogleCode: (code: string) => api.post('/auth/google/exchange', { code }),
  registerPassword: (data: {
    name: string;
    phone: string;
    email: string;
    password: string;
  }) => api.post('/auth/register-password', data),
  loginPassword: (data: { identifier: string; password: string }) =>
    api.post('/auth/login-password', data),
  setPassword: (data: { password: string }) =>
    api.post('/auth/set-password', data),
  linkedMethods: () => api.get('/auth/linked-methods'),
  unlinkGoogle: () => api.post('/auth/google/unlink'),

  // ---------- Owner requests ----------
  requestOwner: (data: {
    fullName: string;
    phone: string;
    idType: 'NIDA' | 'PASSPORT' | 'DRIVER_LICENSE' | 'VOTER_ID';
    idNumber: string;
    businessName?: string;
    reason: string;
  }) => api.post('/auth/request-owner', data),
  getOwnerRequest: () => api.get('/auth/owner-request'),

  // ---------- Common ----------
  refresh: (data: { refreshToken: string }) => api.post('/auth/refresh', data),
  getCurrentUser: () => api.get('/auth/me'),
  updateProfile: (data: {
    name?: string;
    phone?: string;
    email?: string;
    avatarUrl?: string;
    preferredLanguage?: 'en' | 'sw';
    preferredCurrency?: 'TZS' | 'USD';
    preferredAiProvider?: 'AUTO' | 'GEMINI' | 'OPENAI' | 'DEEPSEEK' | 'CLAUDE' | 'BUILTIN';
  }) => api.put('/auth/profile', data),
  changePassword: (data: { currentPassword?: string; newPassword: string }) =>
    api.put('/auth/change-password', data),
  becomeOwner: () => api.post('/auth/become-owner'),

  // ---------- Listings ----------
  getListings: (params?: Record<string, unknown>) =>
    api.get('/listings', { params }),
  getListing: (id: string) => api.get(`/listings/${id}`),
  getMyListings: () => api.get('/listings/my'),
  createListing: (data: Record<string, unknown>) => api.post('/listings', data),
  updateListing: (id: string, data: Record<string, unknown>) =>
    api.put(`/listings/${id}`, data),
  deleteListing: (id: string) => api.delete(`/listings/${id}`),

  // ---------- Photos ----------
  uploadListingPhotos: (listingId: string, files: File[]) => {
    const form = new FormData();
    files.forEach((f) => form.append('photos', f));
    return api.post(`/listings/${listingId}/photos`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  deleteListingPhoto: (listingId: string, photoId: string) =>
    api.delete(`/listings/${listingId}/photos/${photoId}`),

  // ---------- Search ----------
  searchListings: (params?: Record<string, unknown>) =>
    api.get('/search', { params }),
  searchNearby: (params: { lat: number; lng: number; radius?: number }) =>
    api.get('/search/nearby', { params }),
  getRegions: () => api.get('/search/regions'),
  getCategories: () => api.get('/search/categories'),
  getPlatformStats: () => api.get('/search/stats'),

  // ---------- Availability ----------
  getAvailability: (listingId: string, from: string, to: string) =>
    api.get(`/listings/${listingId}/availability`, { params: { from, to } }),

  // ---------- 3D Building Units ----------
  getListingUnits: (listingId: string) => api.get(`/listings/${listingId}/units`),
  createListingUnit: (listingId: string, data: Record<string, unknown>) =>
    api.post(`/listings/${listingId}/units`, data),
  generateBuildingUnits: (
    listingId: string,
    data: { floors: number; unitsPerFloor: number; hasElevator?: boolean }
  ) => api.post(`/listings/${listingId}/units/generate`, data),
  updateListingUnit: (unitId: string, data: Record<string, unknown>) =>
    api.put(`/listings/units/${unitId}`, data),
  deleteListingUnit: (unitId: string) => api.delete(`/listings/units/${unitId}`),

  // ---------- Bookings ----------
  createBooking: (data: {
    listingId: string;
    unitId?: string;
    checkIn: string;
    checkOut: string;
    guests?: number;
    notes?: string;
  }) => api.post('/bookings', data),
  getMyBookings: () => api.get('/bookings'),
  getOwnerBookings: () => api.get('/bookings/owner'),
  getBooking: (id: string) => api.get(`/bookings/${id}`),
  confirmBooking: (id: string) => api.put(`/bookings/${id}/confirm`),
  completeBooking: (id: string) => api.put(`/bookings/${id}/complete`),
  cancelBooking: (id: string) => api.put(`/bookings/${id}/cancel`),

  // ---------- Payments ----------
  initiateMpesa: (data: {
    bookingId: string;
    provider?: string;
    phone?: string;
  }) => api.post('/payments/mpesa/initiate', data),
  simulatePayment: (data: { bookingId: string }) =>
    api.post('/payments/mpesa/simulate', data),
  sandboxConfirmPayment: (data: { targetType: 'BOOKING' | 'RENT'; targetId: string }) =>
    api.post('/payments/sandbox/confirm', data),
  getMyRentLeases: () => api.get('/payments/rent/my-leases'),
  initiateRentPayment: (data: {
    agreementId: string;
    durationValue: number;
    durationUnit: 'DAYS' | 'MONTHS' | 'YEARS';
    provider: 'AZAMPAY' | 'PESAPAL' | 'MPESA';
    phone?: string;
    method?: string;
    email?: string;
  }) => api.post('/payments/rent/initiate', data),
  ownerPaymentLedger: () => api.get('/payments/owner/ledger'),
  ownerGetPayoutProfile: () => api.get('/payments/owner/payout-profile'),
  ownerSavePayoutProfile: (data: {
    payoutMethod: 'MOBILE_MONEY' | 'BANK';
    networkOrBank: string;
    accountName: string;
    accountNumber: string;
  }) => api.put('/payments/owner/payout-profile', data),
  ownerRequestPayout: (data: { amount: number; note?: string }) =>
    api.post('/payments/owner/payouts', data),
  getPaymentForBooking: (bookingId: string) =>
    api.get(`/payments/${bookingId}`),
  getMyPayments: () => api.get('/payments/my'),

  // ---------- Reviews ----------
  createReview: (data: {
    bookingId: string;
    rating: number;
    comment?: string;
  }) => api.post('/reviews', data),
  getMyReviews: () => api.get('/reviews/my'),
  updateReview: (id: string, data: { rating?: number; comment?: string }) =>
    api.put(`/reviews/${id}`, data),
  deleteReview: (id: string) => api.delete(`/reviews/${id}`),
  replyToReview: (id: string, reply: string) =>
    api.post(`/reviews/${id}/reply`, { reply }),
  getListingReviews: (
    listingId: string,
    params?: { page?: number; limit?: number }
  ) => api.get(`/listings/${listingId}/reviews`, { params }),

  // ---------- Notifications ----------
  getNotifications: (params?: {
    page?: number;
    limit?: number;
    unreadOnly?: boolean;
  }) => api.get('/notifications', { params }),
  markNotificationRead: (id: string) => api.put(`/notifications/${id}/read`),
  markAllNotificationsRead: () => api.put('/notifications/read-all'),
  deleteNotification: (id: string) => api.delete(`/notifications/${id}`),
  clearNotifications: () => api.delete('/notifications'),

  // ---------- Messages ----------
  sendMessage: (data: {
    receiverId: string;
    content: string;
    listingId?: string;
  }) => api.post('/messages', data),
  getConversations: () => api.get('/messages/conversations'),
  getUnreadMessageCount: () => api.get('/messages/unread/count'),
  getConversation: (
    userId: string,
    params?: { page?: number; limit?: number }
  ) => api.get(`/messages/${userId}`, { params }),
  markConversationRead: (userId: string) =>
    api.put(`/messages/${userId}/read`),
  getWhatsAppLink: (userId: string) => api.get(`/messages/whatsapp/${userId}`),

  // ---------- Admin ----------
  adminStats: () => api.get('/admin/stats'),
  adminListOwnerRequests: (status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL' = 'PENDING') =>
    api.get('/admin/owner-requests', { params: { status } }),
  adminApproveOwnerRequest: (id: string) =>
    api.post(`/admin/owner-requests/${id}/approve`),
  adminRejectOwnerRequest: (id: string, note: string) =>
    api.post(`/admin/owner-requests/${id}/reject`, { note }),
  adminListUsers: (params?: { q?: string; role?: string }) =>
    api.get('/admin/users', { params }),
  adminUpdateUser: (id: string, data: Record<string, unknown>) =>
    api.put(`/admin/users/${id}`, data),
  adminListListings: (params?: { q?: string; status?: string }) =>
    api.get('/admin/listings', { params }),
  adminModerateListing: (id: string, data: { isActive?: boolean; isVerified?: boolean }) =>
    api.put(`/admin/listings/${id}/moderate`, data),
  adminDeleteListing: (id: string) => api.delete(`/admin/listings/${id}`),
  adminListReports: (status?: string) =>
    api.get('/admin/reports', { params: status ? { status } : undefined }),
  adminUpdateReport: (id: string, data: { status: string; deactivateListing?: boolean }) =>
    api.put(`/admin/reports/${id}`, data),
  adminGetRevenue: () => api.get('/admin/revenue'),

  // ---------- Coming soon ----------
  getFavorites: (): Promise<never> =>
    Promise.reject({
      response: { data: { message: 'Favorites are coming soon!' } },
    }),
  saveFavorite: (_listingId: string): Promise<never> =>
    Promise.reject({
      response: { data: { message: 'Favorites are coming soon!' } },
    }),
  removeFavorite: (_listingId: string): Promise<never> =>
    Promise.reject({
      response: { data: { message: 'Favorites are coming soon!' } },
    }),
  forgotPassword: (_data: unknown): Promise<never> =>
    Promise.reject({
      response: {
        data: {
          message:
            'Password reset is coming soon. Please sign in with Google or contact support.',
        },
      },
    }),

  // ---------- Service status ----------
  getServiceStatus: () => api.get('/services'),

  // ---------- Payment Providers & AzamPay ----------
  getActivePaymentProviders: () => api.get('/payments/providers'),
  initiateAzamPay: (data: {
    targetType: 'BOOKING' | 'RIDE';
    targetId: string;
    phone: string;
    method?: string;
  }) => api.post('/payments/azampay/initiate', data),
  initiatePesapalPayment: (data: {
    targetType: 'BOOKING' | 'RIDE';
    targetId: string;
    email?: string;
    phone?: string;
  }) => api.post('/payments/pesapal/initiate', data),

  // ---------- NyumbaRide (Rider & Driver) ----------
  getVehicleTypes: () => api.get('/rides/vehicle-types'),
  getDriverAvailability: (city = 'Arusha') =>
    api.get('/rides/availability', { params: { city } }),
  estimateRide: (data: {
    pickupLat: number;
    pickupLng: number;
    dropoffLat: number;
    dropoffLng: number;
    city?: string;
  }) => api.post('/rides/estimate', data),
  createRide: (data: {
    vehicleTypeId: string;
    city?: string;
    pickupAddress: string;
    pickupLat: number;
    pickupLng: number;
    dropoffAddress: string;
    dropoffLat: number;
    dropoffLng: number;
    paymentProvider?: string;
    currency?: 'TZS' | 'USD';
    scheduledFor?: string;
    flightNumber?: string;
    notes?: string;
  }) => api.post('/rides', data),
  getMyRides: () => api.get('/rides/my'),
  getAvailableRides: () => api.get('/rides/available'),
  getDriverRides: () => api.get('/rides/driver'),
  getRideDetail: (id: string) => api.get(`/rides/${id}`),
  acceptRide: (id: string) => api.put(`/rides/${id}/accept`),
  updateRideStatus: (id: string, data: { status: string; pin?: string }) =>
    api.put(`/rides/${id}/status`, data),
  payForRide: (
    id: string,
    data: { provider: string; phone?: string; method?: string }
  ) => api.post(`/rides/${id}/pay`, data),
  cancelRide: (id: string, reason?: string) =>
    api.put(`/rides/${id}/cancel`, { reason }),
  rateRide: (id: string, data: { stars: number; comment?: string }) =>
    api.post(`/rides/${id}/rate`, data),

  applyAsDriver: (data: {
    fullName: string;
    phone: string;
    city?: string;
    licenseNumber: string;
    latraPermit?: string;
    vehicleTypeId: string;
    makeModel: string;
    plateNumber: string;
    color: string;
  }) => api.post('/drivers/apply', data),
  getMyDriverProfile: () => api.get('/drivers/me'),
  updateDriverStatus: (data: {
    isOnline?: boolean;
    lat?: number;
    lng?: number;
    activeVehicleId?: string;
  }) => api.put('/drivers/status', data),
  requestDriverPayout: (data: { amount: number; phoneNumber?: string }) =>
    api.post('/drivers/payouts', data),

  // ---------- Ask Nyumba AI Agent ----------
  getAiProviders: () => api.get('/agent/providers'),
  agentChat: (data: {
    conversationId?: string;
    message: string;
    guestSessionId?: string;
    userLat?: number;
    userLng?: number;
    cityHint?: string;
    aiProvider?: string;
    preferredLanguage?: 'en' | 'sw';
  }) => api.post('/agent/chat', data),
  agentConfirm: (data: {
    type: 'CONFIRM_BOOKING' | 'CONFIRM_RIDE';
    payload: Record<string, unknown>;
  }) => api.post('/agent/confirm', data),

  // ---------- Super Admin ----------
  superAdminOverview: () => api.get('/super-admin/overview'),
  superAdminSettings: () => api.get('/super-admin/settings'),
  superAdminUpdateSetting: (key: string, value: unknown) =>
    api.put('/super-admin/settings', { key, value }),
  superAdminCommissions: () => api.get('/super-admin/commissions'),
  superAdminUpsertCommission: (data: {
    id?: string;
    target: 'RIDE' | 'BOOKING';
    city?: string | null;
    vehicleTypeId?: string | null;
    driverId?: string | null;
    ratePercent: number;
    isActive?: boolean;
    confirmPassword?: string;
  }) => api.post('/super-admin/commissions', data),
  superAdminDeleteCommission: (id: string) =>
    api.delete(`/super-admin/commissions/${id}`),
  superAdminVehicleTypes: () => api.get('/super-admin/vehicle-types'),
  superAdminUpsertVehicleType: (data: Record<string, unknown>) =>
    api.post('/super-admin/vehicle-types', data),
  superAdminUpsertFare: (data: Record<string, unknown>) =>
    api.post('/super-admin/fares', data),
  superAdminPaymentProviders: () => api.get('/super-admin/payment-providers'),
  superAdminUpdatePaymentProvider: (
    provider: string,
    data: Record<string, unknown>
  ) => api.put(`/super-admin/payment-providers/${provider}`, data),
  superAdminDrivers: (status?: string) =>
    api.get('/super-admin/drivers', { params: status ? { status } : undefined }),
  superAdminVerifyDriver: (
    id: string,
    data: { status: string; adminNote?: string }
  ) => api.put(`/super-admin/drivers/${id}/verify`, data),
  superAdminPayouts: () => api.get('/super-admin/payouts'),
  superAdminReviewPayout: (
    id: string,
    data: { status: string; note?: string }
  ) => api.put(`/super-admin/payouts/${id}`, data),
  superAdminAuditLogs: () => api.get('/super-admin/audit-logs'),
  superAdminAiProviders: () => api.get('/super-admin/ai-providers'),
  superAdminUpdateAiProvider: (provider: string, data: Record<string, unknown>) =>
    api.put(`/super-admin/ai-providers/${provider}`, data),

  // ---------- Location Geocode / Reverse Geocode ----------
  suggestPlaces: (q: string, city?: string) =>
    api.get('/search/places', { params: { q, ...(city ? { city } : {}) } }),
  geocodeLocation: (q: string, city?: string) =>
    api.get('/search/geocode', { params: { q, ...(city ? { city } : {}) } }),
  reverseGeocodeLocation: (lat: number, lng: number) =>
    api.get('/search/reverse-geocode', { params: { lat, lng } }),

  // ---------- Owner AI Co-Pilot & Social Marketing ----------
  ownerAgentGetConfig: () => api.get('/owner-agent/config'),
  ownerAgentSaveConfig: (data: {
    autoReplyEnabled?: boolean;
    channels?: string[];
    languageMode?: string;
    customInstructions?: string | null;
    autoRemindMissingPhotos?: boolean;
    preferredAiProvider?: string;
    byokProvider?: string | null;
    byokApiKey?: string | null;
    byokModel?: string | null;
    clearByokKey?: boolean;
  }) => api.put('/owner-agent/config', data),
  ownerAgentReplyInquiry: (data: {
    channel: 'IN_APP' | 'EMAIL' | 'SMS' | 'WHATSAPP';
    customerMessage: string;
    customerName?: string;
    listingId?: string;
  }) => api.post('/owner-agent/reply-inquiry', data),
  ownerAgentPhotoAudit: (notify = false) =>
    api.get('/owner-agent/photo-audit', { params: notify ? { notify: 'true' } : undefined }),
  ownerAgentPreviewSocialCopy: (listingId: string) =>
    api.post('/owner-agent/social-copy', { listingId }),
  ownerAgentGetSocialPosts: () => api.get('/owner-agent/social-posts'),
  ownerAgentCreateSocialPost: (data: {
    listingId: string;
    frequency: 'ONCE_WEEKLY' | 'TWICE_WEEKLY' | 'THREE_TIMES_WEEKLY';
    platforms: string[];
    captionEn?: string;
    captionSw?: string;
    posterImageUrl?: string;
  }) => api.post('/owner-agent/social-posts', data),
  ownerAgentRunSocialPost: (id: string) => api.post(`/owner-agent/social-posts/${id}/run`),
  ownerAgentDeleteSocialPost: (id: string) => api.delete(`/owner-agent/social-posts/${id}`),

  // ---------- Automated Rent Reminders & Tenant Comms ----------
  rentReminderDashboard: () => api.get('/rent-reminders/dashboard'),
  rentReminderGetPrefs: () => api.get('/rent-reminders/preferences'),
  rentReminderSavePrefs: (data: {
    mode?: 'AUTO' | 'APPROVAL';
    channels?: Array<'IN_APP' | 'SMS' | 'WHATSAPP' | 'EMAIL'>;
    intervalDaysBefore?: number[];
    tone?: 'FRIENDLY' | 'PROFESSIONAL' | 'FIRM';
    timezone?: string;
    defaultLanguage?: 'EN' | 'SW' | 'BILINGUAL';
    sendHourLocal?: number;
    customTemplateEn?: string | null;
    customTemplateSw?: string | null;
  }) => api.put('/rent-reminders/preferences', data),
  rentReminderCreateTenantLease: (data: {
    listingId: string;
    unitId?: string;
    unitLabel?: string;
    fullName: string;
    phone: string;
    email?: string;
    preferredLanguage?: string;
    preferredChannels?: Array<'IN_APP' | 'SMS' | 'WHATSAPP' | 'EMAIL'>;
    rentAmount: number;
    currency?: 'TZS' | 'USD';
    durationValue: number;
    durationUnit: 'DAYS' | 'MONTHS' | 'YEARS';
    startDate: string;
    timezone?: string;
    initialPaymentStatus?: 'PENDING' | 'PAID' | 'FAILED';
    paymentProvider?: string;
    notes?: string;
  }) => api.post('/rent-reminders/tenants', data),
  rentReminderRecordPayment: (data: {
    agreementId: string;
    amount: number;
    durationValue: number;
    durationUnit: 'DAYS' | 'MONTHS' | 'YEARS';
    provider?: string;
    status?: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
    paidAt?: string;
    notes?: string;
  }) => api.post('/rent-reminders/payments', data),
  rentReminderApprove: (id: string, messageBody?: string) =>
    api.post(`/rent-reminders/reminders/${id}/approve`, messageBody ? { messageBody } : {}),
  rentReminderEditMessage: (id: string, data: { messageBody: string; subject?: string }) =>
    api.put(`/rent-reminders/reminders/${id}/message`, data),
  rentReminderReschedule: (id: string, scheduledFor: string) =>
    api.put(`/rent-reminders/reminders/${id}/reschedule`, { scheduledFor }),
  rentReminderRegenerate: (id: string, data: { language?: string; tone?: 'FRIENDLY' | 'PROFESSIONAL' | 'FIRM' }) =>
    api.post(`/rent-reminders/reminders/${id}/regenerate`, data),
  rentReminderRetry: (id: string) => api.post(`/rent-reminders/reminders/${id}/retry`),
  rentReminderSendManual: (data: {
    agreementId: string;
    channel: 'IN_APP' | 'SMS' | 'WHATSAPP' | 'EMAIL';
    language?: string;
    tone?: 'FRIENDLY' | 'PROFESSIONAL' | 'FIRM';
    customMessage?: string;
    scheduledFor?: string;
  }) => api.post('/rent-reminders/reminders/manual', data),
  rentReminderHistory: (id: string) => api.get(`/rent-reminders/reminders/${id}/history`),
  rentReminderDispatchDue: () => api.post('/rent-reminders/dispatch-due'),
};

export default api;
'use client';

import { Suspense, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Car,
  Plane,
  Clock,
  ShieldAlert,
  Share2,
  Star,
  Loader2,
  CreditCard,
  CheckCircle2,
  LocateFixed,
  BellRing,
  ArrowUpDown,
  Phone,
  MessageCircle,
  Globe,
  Search,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { apiService } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { useNotificationStore } from '@/store/notificationStore';
import { connectSocket } from '@/lib/socket';
import Loading from '@/components/ui/Loading';

const RideMap = dynamic(() => import('@/components/map/RideMap'), {
  ssr: false,
  loading: () => <Loading text="Loading Arusha map..." />,
});

const ARUSHA_SPOTS = [
  { label: 'Arusha Clock Tower (Centre)', lat: -3.3694, lng: 36.6946 },
  { label: 'Sekei, Arusha', lat: -3.3636, lng: 36.6953 },
  { label: 'Mount Meru Hotel, Sekei', lat: -3.3642, lng: 36.6976 },
  { label: 'Kilimanjaro Int. Airport (JRO)', lat: -3.4294, lng: 37.0745 },
  { label: 'Arusha Airport (ARK)', lat: -3.3675, lng: 36.6333 },
  { label: 'Njiro Complex, Arusha', lat: -3.4017, lng: 36.7069 },
  { label: 'Sakina, Arusha', lat: -3.3568, lng: 36.6647 },
  { label: 'Mount Meru View Hotel', lat: -3.365, lng: 36.695 },
];

const DEFAULT_PAYMENT_PROVIDERS = [
  {
    provider: 'AZAMPAY',
    displayName: 'AzamPay (Tanzania: M-Pesa, Mixx by Yas, Airtel, Halopesa)',
    isDefault: true,
  },
  {
    provider: 'PESAPAL',
    displayName: 'Pesapal (International: Visa, Mastercard & Foreign Cards)',
    isDefault: false,
  },
  {
    provider: 'CASH',
    displayName: 'Cash (Pay Driver Directly)',
    isDefault: false,
  },
];

export default function RidesPage() {
  return (
    <Suspense fallback={<Loading text="Loading NyumbaRide..." />}>
      <RidesContent />
    </Suspense>
  );
}

function RidesContent() {
  const { user, token } = useAuthStore();
  const addNotification = useNotificationStore((s) => s.add);
  const searchParams = useSearchParams();
  const rideIdParam = searchParams.get('rideId');

  const [pickTarget, setPickTarget] = useState<'pickup' | 'dropoff'>('dropoff');
  const [pickup, setPickup] = useState({
    label: ARUSHA_SPOTS[0].label,
    lat: ARUSHA_SPOTS[0].lat,
    lng: ARUSHA_SPOTS[0].lng,
  });
  const [dropoff, setDropoff] = useState({
    label: ARUSHA_SPOTS[3].label,
    lat: ARUSHA_SPOTS[3].lat,
    lng: ARUSHA_SPOTS[3].lng,
  });

  const [currency, setCurrency] = useState<'TZS' | 'USD'>('TZS');
  const [options, setOptions] = useState<any[]>([]);
  const [providers, setProviders] = useState<any[]>(DEFAULT_PAYMENT_PROVIDERS);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [selectedProvider, setSelectedProvider] = useState<string>('AZAMPAY');
  const [azamMethod, setAzamMethod] = useState<string>('Mpesa');
  const [payPhone, setPayPhone] = useState<string>(user?.phone ?? '');
  const [payEmail, setPayEmail] = useState<string>(user?.email ?? '');
  const [customSearch, setCustomSearch] = useState('');
  const [searchingPlace, setSearchingPlace] = useState(false);
  const [flightNumber, setFlightNumber] = useState('');
  const [scheduledFor, setScheduledFor] = useState('');
  const [loadingEst, setLoadingEst] = useState(false);
  const [requesting, setRequesting] = useState(false);

  const [activeRide, setActiveRide] = useState<any | null>(null);
  const [driverLoc, setDriverLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [ratingStars, setRatingStars] = useState(5);

  const syncRideIntoView = (r: any) => {
    setActiveRide(r);
    setPickup({ label: r.pickupAddress, lat: r.pickupLat, lng: r.pickupLng });
    setDropoff({ label: r.dropoffAddress, lat: r.dropoffLat, lng: r.dropoffLng });
    const dp = r.driverUser?.driverProfile;
    if (dp?.currentLat != null && dp?.currentLng != null) {
      setDriverLoc({ lat: dp.currentLat, lng: dp.currentLng });
    }
  };

  const fetchEstimate = async () => {
    setLoadingEst(true);
    try {
      const res = await apiService.estimateRide({
        pickupLat: pickup.lat,
        pickupLng: pickup.lng,
        dropoffLat: dropoff.lat,
        dropoffLng: dropoff.lng,
        city: 'Arusha',
      });
      const opts = res.data.options ?? [];
      const apiProvs: any[] = res.data.paymentProviders ?? [];
      // Always guarantee AzamPay (Tanzania) + Pesapal (International Visa/Mastercard) + Cash appear
      const mergedProvs = [...apiProvs];
      for (const fallbackProv of DEFAULT_PAYMENT_PROVIDERS) {
        if (!mergedProvs.some((p) => p.provider === fallbackProv.provider)) {
          mergedProvs.push(fallbackProv);
        }
      }
      setOptions(opts);
      setProviders(mergedProvs);
      if (opts[0] && !opts.some((o: any) => o.vehicleTypeId === selectedVehicleId)) {
        setSelectedVehicleId(opts[1]?.vehicleTypeId ?? opts[0].vehicleTypeId);
      }
      const defProv = mergedProvs.find((p: any) => p.isDefault) ?? mergedProvs[0];
      if (defProv && !selectedProvider) setSelectedProvider(defProv.provider);
    } catch {
      toast.error('Could not calculate ride fare');
    } finally {
      setLoadingEst(false);
    }
  };

  useEffect(() => {
    void fetchEstimate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickup.lat, pickup.lng, dropoff.lat, dropoff.lng]);

  // Load requested ?rideId= or any current active ride
  useEffect(() => {
    if (!user) return;
    if (rideIdParam) {
      apiService
        .getRideDetail(rideIdParam)
        .then((res) => {
          if (res.data.ride) syncRideIntoView(res.data.ride);
        })
        .catch(() => {});
      return;
    }

    apiService
      .getMyRides()
      .then((res) => {
        const list = res.data.rides ?? [];
        const current = list.find(
          (r: any) => !['PAID', 'CANCELLED'].includes(r.status)
        );
        if (current) syncRideIntoView(current);
      })
      .catch(() => {});
  }, [user, rideIdParam]);

  // Socket.io live ride tracking & arrival alert
  useEffect(() => {
    if (!token || !activeRide?.id) return;
    const socket = connectSocket();
    if (!socket) return;
    socket.emit('ride:join', { rideId: activeRide.id });

    const onAccepted = (data: { ride: any }) => {
      syncRideIntoView(data.ride);
      toast.success('Driver accepted your ride!');
    };
    const onStatus = (data: { ride: any }) => {
      setActiveRide(data.ride);
      toast(`Ride status: ${data.ride.status}`);
    };
    const onDriverLoc = (data: { rideId: string; lat: number; lng: number }) => {
      if (data.rideId === activeRide.id) {
        setDriverLoc({ lat: data.lat, lng: data.lng });
      }
    };
    const onArrived = (data: { rideId: string; title: string; message: string }) => {
      if (data.rideId === activeRide.id) {
        toast.success(`🚕 ${data.title} ${data.message}`, { duration: 8000 });
        addNotification({
          type: 'SYSTEM',
          title: data.title,
          body: data.message,
          link: `/rides?rideId=${data.rideId}`,
        });
      }
    };

    socket.on('ride:accepted', onAccepted);
    socket.on('ride:status', onStatus);
    socket.on('ride:driver_location', onDriverLoc);
    socket.on('ride:arrived', onArrived);

    return () => {
      socket.emit('ride:leave', { rideId: activeRide.id });
      socket.off('ride:accepted', onAccepted);
      socket.off('ride:status', onStatus);
      socket.off('ride:driver_location', onDriverLoc);
      socket.off('ride:arrived', onArrived);
    };
  }, [token, activeRide?.id, addNotification]);

  const handleUseMyGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      toast.error('Geolocation is not supported');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPickup({
          label: 'My Current GPS Location',
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        toast.success('Pickup set to your GPS location');
      },
      () => toast.error('Location access denied — tap the map or pick an Arusha spot'),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleRequestRide = async () => {
    if (!user) {
      toast.error('Please log in to request a ride');
      return;
    }
    if (!selectedVehicleId) return;
    setRequesting(true);
    try {
      const res = await apiService.createRide({
        vehicleTypeId: selectedVehicleId,
        city: 'Arusha',
        pickupAddress: pickup.label,
        pickupLat: pickup.lat,
        pickupLng: pickup.lng,
        dropoffAddress: dropoff.label,
        dropoffLat: dropoff.lat,
        dropoffLng: dropoff.lng,
        paymentProvider: selectedProvider,
        currency,
        scheduledFor: scheduledFor || undefined,
        flightNumber: flightNumber || undefined,
      });
      syncRideIntoView(res.data.ride);
      toast.success(res.data.message || 'Ride requested!');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to request ride');
    } finally {
      setRequesting(false);
    }
  };

  const handleFindAnyPlace = async () => {
    const q = customSearch.trim();
    if (!q || q.length < 2) {
      toast.error('Type any hotel, street, or airport (e.g. Sekei, Mount Meru Hotel, JRO)');
      return;
    }
    try {
      setSearchingPlace(true);
      let found: { label: string; lat: number; lng: number } | null = null;
      try {
        const res = await apiService.geocodeLocation(q, 'Arusha');
        const d = res.data as { lat: number; lng: number; displayName?: string };
        found = { label: d.displayName ?? q, lat: d.lat, lng: d.lng };
      } catch {
        const nom = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=tz&q=${encodeURIComponent(
            `${q}, Tanzania`
          )}`
        );
        if (nom.ok) {
          const arr = (await nom.json()) as Array<{ lat: string; lon: string; display_name: string }>;
          if (arr[0]) {
            found = {
              label: arr[0].display_name.split(',').slice(0, 2).join(', '),
              lat: parseFloat(arr[0].lat),
              lng: parseFloat(arr[0].lon),
            };
          }
        }
      }
      if (!found) {
        toast.error('Place not found — tap directly on the map or choose from dropdown');
        return;
      }
      if (pickTarget === 'pickup') setPickup(found);
      else setDropoff(found);
      setCustomSearch('');
      toast.success(`${pickTarget === 'pickup' ? 'Pickup' : 'Dropoff'} set to ${found.label}`);
    } finally {
      setSearchingPlace(false);
    }
  };

  const handlePayRide = async () => {
    if (!activeRide) return;
    try {
      const providerToUse = activeRide.paymentProvider || selectedProvider;
      if (providerToUse === 'PESAPAL') {
        const res = await apiService.initiatePesapalPayment({
          targetType: 'RIDE',
          targetId: activeRide.id,
          email: payEmail || user?.email || undefined,
          phone: payPhone || user?.phone || undefined,
        });
        const data = res.data as { redirectUrl?: string; message?: string };
        if (data?.redirectUrl) {
          window.open(data.redirectUrl, '_blank', 'noopener,noreferrer');
        }
        toast.success(data?.message || 'Pesapal Visa/Mastercard checkout ready!');
        return;
      }

      const res = await apiService.payForRide(activeRide.id, {
        provider: providerToUse,
        phone: payPhone || user?.phone,
        method: azamMethod,
      });
      const rData = res.data as { redirectUrl?: string };
      if (rData?.redirectUrl) {
        window.open(rData.redirectUrl, '_blank', 'noopener,noreferrer');
      }
      toast.success(res.data.message || 'Payment prompt sent!');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Payment initiation failed');
    }
  };

  const handleCancelRide = async () => {
    if (!activeRide) return;
    try {
      await apiService.cancelRide(activeRide.id, 'Cancelled by rider');
      setActiveRide(null);
      setDriverLoc(null);
      toast.success('Ride cancelled');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not cancel');
    }
  };

  const handleRate = async () => {
    if (!activeRide) return;
    try {
      await apiService.rateRide(activeRide.id, { stars: ratingStars });
      toast.success('Thank you for rating your trip!');
      setActiveRide(null);
      setDriverLoc(null);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Rating failed');
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left Sidebar */}
      <div className="w-full lg:w-[460px] bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-white/10 p-5 space-y-5 overflow-y-auto lg:h-[calc(100vh-80px)]">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Car className="w-6 h-6 text-indigo-600" />
              NyumbaRide
            </h1>
            <p className="text-xs text-gray-500">
              Pilot City: <span className="font-semibold text-emerald-600">Arusha</span> • Tap map or pick spots
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrency((c) => (c === 'TZS' ? 'USD' : 'TZS'))}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold"
            >
              {currency}
            </button>
            <Link
              href="/dashboard/driver"
              className="px-3 py-1.5 rounded-xl border text-xs font-semibold hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              Drive
            </Link>
          </div>
        </div>

        {activeRide ? (
          <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 space-y-4">
            {activeRide.status === 'ARRIVED' && (
              <div className="p-3 rounded-xl bg-emerald-600 text-white flex items-center gap-2 text-xs font-bold animate-pulse">
                <BellRing className="w-4 h-4 shrink-0" />
                Your driver has arrived at pickup! Share Start PIN: {activeRide.startPin}
              </div>
            )}

            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                Status: {activeRide.status}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-indigo-600 text-white text-xs font-bold">
                Start PIN: {activeRide.startPin}
              </span>
            </div>

            <div className="text-sm space-y-1">
              <p>
                <strong>From:</strong> {activeRide.pickupAddress}
              </p>
              <p>
                <strong>To:</strong> {activeRide.dropoffAddress}
              </p>
              <p>
                <strong>Vehicle:</strong> {activeRide.vehicleType?.name}{' '}
                {activeRide.vehicle
                  ? `(${activeRide.vehicle.makeModel} • ${activeRide.vehicle.plateNumber})`
                  : ''}
              </p>
              <p>
                <strong>Fare:</strong> {Number(activeRide.estimatedFare).toLocaleString()} TZS
              </p>
            </div>

            {activeRide.driverUser && (
              <div className="p-3 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 text-xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-gray-900 dark:text-white">
                      Driver: {activeRide.driverUser.name}
                    </p>
                    <p className="text-gray-500">{activeRide.driverUser.phone}</p>
                  </div>
                  {activeRide.driverUser.phone && (
                    <div className="flex items-center gap-1.5">
                      <a
                        href={`tel:${activeRide.driverUser.phone}`}
                        className="px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold inline-flex items-center gap-1"
                      >
                        <Phone className="w-3 h-3" /> Call
                      </a>
                      <a
                        href={`https://wa.me/${String(activeRide.driverUser.phone).replace(/[^\d]/g, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold inline-flex items-center gap-1"
                      >
                        <MessageCircle className="w-3 h-3" /> WhatsApp
                      </a>
                    </div>
                  )}
                </div>
                <p className="text-emerald-600 font-semibold">
                  {driverLoc
                    ? `Live GPS visible on map (${driverLoc.lat.toFixed(4)}, ${driverLoc.lng.toFixed(4)})`
                    : 'Waiting for driver GPS signal...'}
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {activeRide.paymentProvider !== 'CASH' &&
                activeRide.paymentStatus !== 'SUCCESS' && (
                  <button
                    onClick={handlePayRide}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                  >
                    <CreditCard className="w-4 h-4" /> Pay via {activeRide.paymentProvider === 'PESAPAL' ? 'Pesapal (Visa/Card)' : activeRide.paymentProvider}
                  </button>
                )}

              <button
                onClick={() => {
                  navigator.clipboard?.writeText(window.location.href);
                  toast.success('Trip link copied for safety sharing');
                }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-xs font-semibold"
              >
                <Share2 className="w-3.5 h-3.5" /> Share Trip
              </button>

              <a
                href="tel:112"
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-100 text-rose-700 text-xs font-semibold"
              >
                <ShieldAlert className="w-3.5 h-3.5" /> SOS
              </a>
            </div>

            {['COMPLETED', 'PAID'].includes(activeRide.status) ? (
              <div className="pt-3 border-t space-y-2">
                <p className="text-xs font-semibold">Rate your driver:</p>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      onClick={() => setRatingStars(s)}
                      className={s <= ratingStars ? 'text-amber-500' : 'text-gray-300'}
                    >
                      <Star className="w-5 h-5 fill-current" />
                    </button>
                  ))}
                  <button
                    onClick={handleRate}
                    className="ml-auto px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
                  >
                    Submit & Done
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={handleCancelRide}
                className="w-full py-2 rounded-xl border border-rose-300 text-rose-600 text-xs font-semibold hover:bg-rose-50"
              >
                Cancel Ride
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="space-y-3">
              <div className="flex gap-2 text-xs">
                <button
                  onClick={() => setPickTarget('pickup')}
                  className={`flex-1 py-1.5 rounded-lg font-semibold ${
                    pickTarget === 'pickup'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gray-100 dark:bg-gray-800'
                  }`}
                >
                  Tap map = Pickup
                </button>
                <button
                  onClick={() => setPickTarget('dropoff')}
                  className={`flex-1 py-1.5 rounded-lg font-semibold ${
                    pickTarget === 'dropoff'
                      ? 'bg-rose-600 text-white'
                      : 'bg-gray-100 dark:bg-gray-800'
                  }`}
                >
                  Tap map = Dropoff
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const prev = pickup;
                    setPickup(dropoff);
                    setDropoff(prev);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 font-semibold inline-flex items-center gap-1"
                  title="Swap Pickup and Dropoff"
                >
                  <ArrowUpDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleUseMyGps}
                  className="px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300 font-semibold inline-flex items-center gap-1"
                >
                  <LocateFixed className="w-3.5 h-3.5" /> GPS
                </button>
              </div>

              <div className="flex gap-1.5">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={customSearch}
                    onChange={(e) => setCustomSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void handleFindAnyPlace();
                      }
                    }}
                    placeholder={`Search any ${pickTarget} (e.g. Sekei, Mount Meru Hotel)`}
                    className="w-full pl-8 pr-2.5 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs text-gray-900 dark:text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void handleFindAnyPlace()}
                  disabled={searchingPlace}
                  className="px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500 disabled:opacity-60"
                >
                  {searchingPlace ? '...' : 'Set'}
                </button>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-500 block mb-1">
                  Pickup (Arusha / JRO)
                </label>
                <select
                  value={pickup.label}
                  onChange={(e) => {
                    const spot = ARUSHA_SPOTS.find((s) => s.label === e.target.value);
                    if (spot) setPickup(spot);
                  }}
                  className="w-full rounded-xl border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                >
                  {ARUSHA_SPOTS.map((s) => (
                    <option
                      key={s.label}
                      value={s.label}
                      className="bg-white text-gray-900 dark:bg-gray-800 dark:text-white"
                    >
                      {s.label}
                    </option>
                  ))}
                  {!ARUSHA_SPOTS.some((s) => s.label === pickup.label) && (
                    <option
                      value={pickup.label}
                      className="bg-white text-gray-900 dark:bg-gray-800 dark:text-white"
                    >
                      {pickup.label}
                    </option>
                  )}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-500 block mb-1">
                  Dropoff Destination
                </label>
                <select
                  value={dropoff.label}
                  onChange={(e) => {
                    const spot = ARUSHA_SPOTS.find((s) => s.label === e.target.value);
                    if (spot) setDropoff(spot);
                  }}
                  className="w-full rounded-xl border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                >
                  {ARUSHA_SPOTS.map((s) => (
                    <option
                      key={s.label}
                      value={s.label}
                      className="bg-white text-gray-900 dark:bg-gray-800 dark:text-white"
                    >
                      {s.label}
                    </option>
                  ))}
                  {!ARUSHA_SPOTS.some((s) => s.label === dropoff.label) && (
                    <option
                      value={dropoff.label}
                      className="bg-white text-gray-900 dark:bg-gray-800 dark:text-white"
                    >
                      {dropoff.label}
                    </option>
                  )}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5">
                  <Plane className="w-3.5 h-3.5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Flight # (e.g. KQ426)"
                    value={flightNumber}
                    onChange={(e) => setFlightNumber(e.target.value)}
                    className="w-full text-xs bg-transparent outline-none"
                  />
                </div>
                <div className="flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5">
                  <Clock className="w-3.5 h-3.5 text-gray-400" />
                  <input
                    type="datetime-local"
                    value={scheduledFor}
                    onChange={(e) => setScheduledFor(e.target.value)}
                    className="w-full text-xs bg-transparent outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-xs font-bold uppercase text-gray-500">
                Choose Any Ride
              </h2>
              {loadingEst ? (
                <div className="py-6 flex justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                </div>
              ) : (
                <div className="space-y-2">
                  {options.map((o) => {
                    const selected = o.vehicleTypeId === selectedVehicleId;
                    return (
                      <button
                        key={o.vehicleTypeId}
                        type="button"
                        onClick={() => setSelectedVehicleId(o.vehicleTypeId)}
                        className={`w-full text-left p-3 rounded-2xl border transition flex items-center justify-between ${
                          selected
                            ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/30 shadow-sm'
                            : 'border-gray-200 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}
                      >
                        <div>
                          <p className="font-bold text-sm flex items-center gap-1.5">
                            {o.name}
                            {selected && <CheckCircle2 className="w-4 h-4 text-indigo-600" />}
                          </p>
                          <p className="text-xs text-gray-500">
                            {o.capacity} seats • {o.etaMinutes} min away •{' '}
                            {(o.distanceMeters / 1000).toFixed(1)} km
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-sm text-indigo-600">
                            {currency === 'USD'
                              ? `$${o.estimatedFareUsd}`
                              : `${o.estimatedFareTzs.toLocaleString()} TZS`}
                          </p>
                          <p className="text-[11px] text-gray-400">
                            {Math.max(1, Math.round(o.durationSeconds / 60))} min trip
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase text-gray-500 block">
                Payment Method
              </label>
              <select
                value={selectedProvider}
                onChange={(e) => setSelectedProvider(e.target.value)}
                className="w-full rounded-xl border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              >
                {providers.map((p) => (
                  <option
                    key={p.provider}
                    value={p.provider}
                    className="bg-white text-gray-900 dark:bg-gray-800 dark:text-white"
                  >
                    {p.displayName}
                  </option>
                ))}
              </select>

              {selectedProvider === 'AZAMPAY' && (
                <div className="space-y-1.5">
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                    For Tanzania users — M-Pesa, Mixx by Yas, Airtel Money &amp; Halopesa
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={azamMethod}
                      onChange={(e) => setAzamMethod(e.target.value)}
                      className="rounded-xl border border-gray-200 dark:border-gray-700 px-3 py-2 text-xs bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                    >
                      <option value="Mpesa" className="bg-white text-gray-900 dark:bg-gray-800 dark:text-white">M-Pesa</option>
                      <option value="TigoPesa" className="bg-white text-gray-900 dark:bg-gray-800 dark:text-white">Mixx by Yas (Tigo)</option>
                      <option value="AirtelMoney" className="bg-white text-gray-900 dark:bg-gray-800 dark:text-white">Airtel Money</option>
                      <option value="Halopesa" className="bg-white text-gray-900 dark:bg-gray-800 dark:text-white">Halopesa</option>
                    </select>
                    <input
                      type="tel"
                      placeholder="07XXXXXXXX"
                      value={payPhone}
                      onChange={(e) => setPayPhone(e.target.value)}
                      className="rounded-xl border border-gray-200 dark:border-gray-700 px-3 py-2 text-xs bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                    />
                  </div>
                </div>
              )}

              {selectedProvider === 'PESAPAL' && (
                <div className="p-2.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/40 space-y-2">
                  <p className="text-[11px] text-blue-700 dark:text-blue-300 font-medium flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 shrink-0" />
                    For international visitors — Visa, Mastercard &amp; global cards via Pesapal
                  </p>
                  <input
                    type="email"
                    placeholder="Receipt email (e.g. visitor@email.com)"
                    value={payEmail}
                    onChange={(e) => setPayEmail(e.target.value)}
                    className="w-full rounded-xl border border-blue-200 dark:border-blue-800/50 px-3 py-2 text-xs bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  />
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleRequestRide}
              disabled={requesting || !selectedVehicleId}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold shadow-lg hover:opacity-95 disabled:opacity-50"
            >
              {requesting ? 'Requesting...' : 'Request NyumbaRide'}
            </button>
          </>
        )}
      </div>

      {/* Right Map */}
      <div className="flex-1 h-[450px] lg:h-[calc(100vh-80px)] relative">
        <RideMap
          pickup={pickup}
          dropoff={dropoff}
          driverLocation={driverLoc}
          onMapPick={(lat, lng) => {
            const label = `Pinned (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
            if (pickTarget === 'pickup') setPickup({ label, lat, lng });
            else setDropoff({ label, lat, lng });
          }}
        />
      </div>
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  Car,
  Power,
  CheckCircle2,
  Wallet,
  Loader2,
  Navigation,
  Phone,
  MessageCircle,
  MapPin,
  Volume2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { apiService } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { connectSocket } from '@/lib/socket';

const RideMap = dynamic(() => import('@/components/map/RideMap'), {
  ssr: false,
  loading: () => (
    <div className="h-full flex items-center justify-center text-xs text-gray-500">
      Loading driver map...
    </div>
  ),
});

function playRideOfferChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [587.33, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.14, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.36);
    });
  } catch {
    // ignore autoplay block
  }
}

export default function DriverPortalPage() {
  const { user, token } = useAuthStore();
  const [driver, setDriver] = useState<any | null>(null);
  const [vehicleTypes, setVehicleTypes] = useState<any[]>([]);
  const [availableRides, setAvailableRides] = useState<any[]>([]);
  const [myRides, setMyRides] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [pinInputs, setPinInputs] = useState<Record<string, string>>({});
  const [payoutAmount, setPayoutAmount] = useState('10000');
  const [driverGps, setDriverGps] = useState<{ lat: number; lng: number } | null>(null);

  // Application form
  const [form, setForm] = useState({
    fullName: user?.name ?? '',
    phone: user?.phone ?? '',
    city: 'Arusha',
    licenseNumber: '',
    latraPermit: '',
    vehicleTypeId: '',
    makeModel: '',
    plateNumber: '',
    color: '',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [meRes, vtRes] = await Promise.all([
        apiService.getMyDriverProfile(),
        apiService.getVehicleTypes(),
      ]);
      const d = meRes.data.driver;
      const vts = vtRes.data.vehicleTypes ?? [];
      setDriver(d);
      setVehicleTypes(vts);
      if (vts[0] && !form.vehicleTypeId) {
        setForm((prev) => ({ ...prev, vehicleTypeId: vts[0].id }));
      }
      if (d?.status === 'VERIFIED') {
        const [availRes, drvRes] = await Promise.all([
          apiService.getAvailableRides(),
          apiService.getDriverRides(),
        ]);
        setAvailableRides(availRes.data.rides ?? []);
        setMyRides(drvRes.data.rides ?? []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) void loadData();
    else setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Listen for incoming ride offers via Socket.io + send GPS pings when online
  useEffect(() => {
    if (!token || !driver?.isOnline) return;
    const socket = connectSocket();
    if (!socket) return;

    const onOffer = (data: { ride: any }) => {
      playRideOfferChime();
      toast.success(`New ride request: ${data.ride.pickupAddress} → ${data.ride.dropoffAddress}`, {
        duration: 7000,
      });
      setAvailableRides((prev) => [data.ride, ...prev.filter((r) => r.id !== data.ride.id)]);
    };
    socket.on('ride:offer', onOffer);

    const pingLocation = () => {
      if (typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition((pos) => {
          const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setDriverGps(coords);
          const activeRide = myRides.find((r) =>
            ['ACCEPTED', 'DRIVER_ARRIVING', 'ARRIVED', 'IN_PROGRESS'].includes(r.status)
          );
          socket.emit('driver:location', {
            lat: coords.lat,
            lng: coords.lng,
            rideId: activeRide?.id,
          });
        });
      }
    };
    pingLocation();
    const interval = setInterval(pingLocation, 5000);

    return () => {
      socket.off('ride:offer', onOffer);
      clearInterval(interval);
    };
  }, [token, driver?.isOnline, myRides]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiService.applyAsDriver(form);
      toast.success('Driver application submitted!');
      void loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Application failed');
    }
  };

  const handleToggleOnline = async () => {
    if (!driver) return;
    const nextOnline = !driver.isOnline;

    const sendStatus = async (lat: number, lng: number) => {
      try {
        await apiService.updateDriverStatus({
          isOnline: nextOnline,
          lat,
          lng,
        });
        setDriverGps({ lat, lng });
        toast.success(
          nextOnline ? 'You are now ONLINE & receiving rides' : 'You are now OFFLINE'
        );
        void loadData();
      } catch (err: any) {
        toast.error(err?.response?.data?.message || 'Could not change status');
      }
    };

    if (nextOnline && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => void sendStatus(pos.coords.latitude, pos.coords.longitude),
        () => void sendStatus(-3.3636, 36.6953),
        { enableHighAccuracy: true, timeout: 6000 }
      );
      return;
    }

    await sendStatus(driver.currentLat ?? -3.3636, driver.currentLng ?? 36.6953);
  };

  const handleAccept = async (rideId: string) => {
    try {
      await apiService.acceptRide(rideId);
      toast.success('Ride accepted!');
      void loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not accept ride');
    }
  };

  const handleUpdateStatus = async (rideId: string, status: string) => {
    try {
      await apiService.updateRideStatus(rideId, {
        status,
        pin: status === 'IN_PROGRESS' ? pinInputs[rideId] : undefined,
      });
      toast.success(`Trip updated: ${status}`);
      void loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Status update failed');
    }
  };

  const handlePayout = async () => {
    try {
      await apiService.requestDriverPayout({ amount: Number(payoutAmount) });
      toast.success('Payout requested!');
      void loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Payout request failed');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!driver) {
    return (
      <div className="max-w-xl mx-auto p-6 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 space-y-4">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Car className="w-6 h-6 text-indigo-600" /> Become a NyumbaRide Driver (Arusha Pilot)
        </h1>
        <p className="text-sm text-gray-500">
          Drive Boda Boda, Bajaji, Economy/Comfort Car, Safari Van, or Airport Transfers.
        </p>

        <form onSubmit={handleApply} className="space-y-3 text-sm">
          <input
            type="text"
            placeholder="Full Name"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            className="w-full rounded-xl border px-3 py-2 bg-transparent"
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="tel"
              placeholder="Phone (+255...)"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full rounded-xl border px-3 py-2 bg-transparent"
              required
            />
            <input
              type="text"
              placeholder="City (Arusha)"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="w-full rounded-xl border px-3 py-2 bg-transparent"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Driving License #"
              value={form.licenseNumber}
              onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
              className="w-full rounded-xl border px-3 py-2 bg-transparent"
              required
            />
            <input
              type="text"
              placeholder="LATRA Permit # (optional)"
              value={form.latraPermit}
              onChange={(e) => setForm({ ...form, latraPermit: e.target.value })}
              className="w-full rounded-xl border px-3 py-2 bg-transparent"
            />
          </div>
          <select
            value={form.vehicleTypeId}
            onChange={(e) => setForm({ ...form, vehicleTypeId: e.target.value })}
            className="w-full rounded-xl border border-gray-200 dark:border-gray-700 px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            required
          >
            {vehicleTypes.map((vt) => (
              <option
                key={vt.id}
                value={vt.id}
                className="bg-white text-gray-900 dark:bg-gray-800 dark:text-white"
              >
                {vt.name}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              placeholder="Make/Model"
              value={form.makeModel}
              onChange={(e) => setForm({ ...form, makeModel: e.target.value })}
              className="rounded-xl border px-3 py-2 bg-transparent"
              required
            />
            <input
              type="text"
              placeholder="Plate (T 123 ABC)"
              value={form.plateNumber}
              onChange={(e) => setForm({ ...form, plateNumber: e.target.value })}
              className="rounded-xl border px-3 py-2 bg-transparent"
              required
            />
            <input
              type="text"
              placeholder="Color"
              value={form.color}
              onChange={(e) => setForm({ ...form, color: e.target.value })}
              className="rounded-xl border px-3 py-2 bg-transparent"
              required
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-semibold"
          >
            Submit Driver Application
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Online Toggle */}
      <div className="p-5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            {driver.fullName}
            <span className="text-xs px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-700 font-semibold">
              {driver.status}
            </span>
          </h1>
          <p className="text-xs text-gray-500">
            {driver.city} • {driver.vehicles?.[0]?.vehicleType?.name} ({driver.vehicles?.[0]?.plateNumber}) • ★ {driver.ratingAvg}
          </p>
        </div>

        {driver.status === 'VERIFIED' && (
          <button
            onClick={handleToggleOnline}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition ${
              driver.isOnline
                ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30'
                : 'bg-gray-200 dark:bg-gray-800 text-gray-800 dark:text-gray-200'
            }`}
          >
            <Power className="w-4 h-4" />
            {driver.isOnline ? 'ONLINE (Receiving Rides)' : 'GO ONLINE'}
          </button>
        )}
      </div>

      {/* Wallet */}
      {driver.wallet && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-gray-900 border">
            <p className="text-xs text-gray-500">Available Earnings</p>
            <p className="text-xl font-bold text-emerald-600">
              {driver.wallet.balance.toLocaleString()} TZS
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-gray-900 border">
            <p className="text-xs text-gray-500">Cash Commission Debt</p>
            <p className="text-xl font-bold text-amber-600">
              {driver.wallet.debtBalance.toLocaleString()} TZS
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-gray-900 border flex items-center gap-2">
            <input
              type="number"
              value={payoutAmount}
              onChange={(e) => setPayoutAmount(e.target.value)}
              className="w-28 rounded-lg border px-2 py-1.5 text-xs bg-transparent"
            />
            <button
              onClick={handlePayout}
              className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
            >
              <Wallet className="w-3.5 h-3.5" /> Request Payout
            </button>
          </div>
        </div>
      )}

      {/* Live Driver Dispatch Map */}
      {driver.status === 'VERIFIED' && (() => {
        const focusRide =
          myRides.find((r) =>
            ['ACCEPTED', 'DRIVER_ARRIVING', 'ARRIVED', 'IN_PROGRESS'].includes(r.status)
          ) ?? availableRides[0];
        const mapPickup = focusRide
          ? {
              label: focusRide.pickupAddress,
              lat: focusRide.pickupLat,
              lng: focusRide.pickupLng,
            }
          : {
              label: 'Your Driver Location',
              lat: driverGps?.lat ?? driver.currentLat ?? -3.3636,
              lng: driverGps?.lng ?? driver.currentLng ?? 36.6953,
            };
        const mapDropoff = focusRide
          ? {
              label: focusRide.dropoffAddress,
              lat: focusRide.dropoffLat,
              lng: focusRide.dropoffLng,
            }
          : mapPickup;
        return (
          <div className="rounded-2xl overflow-hidden border border-gray-200 dark:border-white/10 bg-white dark:bg-gray-900">
            <div className="px-4 py-2.5 border-b border-gray-100 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold flex items-center gap-1.5 text-gray-900 dark:text-white">
                <MapPin className="w-4 h-4 text-indigo-500" />
                {focusRide ? `Active Route: ${focusRide.pickupAddress} → ${focusRide.dropoffAddress}` : 'Live Dispatch Map'}
              </span>
              <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
                <Volume2 className="w-3.5 h-3.5" />
                {driver.isOnline ? 'Live GPS & Audio Alerts Active' : 'Go Online to receive instant ride chimes'}
              </span>
            </div>
            <div className="h-64 w-full">
              <RideMap
                pickup={mapPickup}
                dropoff={mapDropoff}
                driverLocation={driverGps ?? (driver.currentLat && driver.currentLng ? { lat: driver.currentLat, lng: driver.currentLng } : null)}
              />
            </div>
          </div>
        );
      })()}

      {/* Available Ride Offers */}
      {driver.status === 'VERIFIED' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-5 rounded-2xl bg-white dark:bg-gray-900 border space-y-3">
            <h2 className="font-bold flex items-center gap-2">
              <Navigation className="w-4 h-4 text-indigo-600" /> Available Ride Requests
            </h2>
            {availableRides.length === 0 ? (
              <p className="text-xs text-gray-500">No open requests matching your vehicle right now.</p>
            ) : (
              availableRides.map((r) => {
                const gross = Number(r.estimatedFare ?? 0);
                const rate = Number(r.commissionRate ?? 15);
                const net = Math.round(gross * (1 - rate / 100));
                const distKm = ((r.distanceMeters ?? 0) / 1000).toFixed(1);
                const mins = Math.max(1, Math.round((r.durationSeconds ?? 300) / 60));
                return (
                  <div
                    key={r.id}
                    className="p-4 rounded-xl bg-gray-50 dark:bg-gray-800 space-y-2"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <span className="font-bold text-sm">{r.vehicleType?.name}</span>
                        <p className="text-[11px] text-gray-500">
                          {distKm} km • ~{mins} min trip • {r.paymentProvider}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-indigo-600 dark:text-indigo-400 block">
                          {gross.toLocaleString()} TZS
                        </span>
                        <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          You keep ~{net.toLocaleString()} TZS
                        </span>
                      </div>
                    </div>
                    <p className="text-xs">
                      <strong>Pickup:</strong> {r.pickupAddress}
                    </p>
                    <p className="text-xs">
                      <strong>Dropoff:</strong> {r.dropoffAddress}
                    </p>
                    <button
                      onClick={() => handleAccept(r.id)}
                      className="w-full py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500 transition"
                    >
                      Accept Ride
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Active & Recent Driver Trips */}
          <div className="p-5 rounded-2xl bg-white dark:bg-gray-900 border space-y-3">
            <h2 className="font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> My Assigned Trips
            </h2>
            {myRides.length === 0 ? (
              <p className="text-xs text-gray-500">No trips accepted yet.</p>
            ) : (
              myRides.map((r) => (
                <div
                  key={r.id}
                  className="p-4 rounded-xl bg-gray-50 dark:bg-gray-800 space-y-2.5 text-xs"
                >
                  <div className="flex justify-between font-bold">
                    <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                      {r.status}
                    </span>
                    <span>{Number(r.estimatedFare).toLocaleString()} TZS ({r.paymentProvider})</span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium">Rider: {r.rider?.name} ({r.rider?.phone})</p>
                    {r.rider?.phone && (
                      <div className="flex items-center gap-1.5">
                        <a
                          href={`tel:${r.rider.phone}`}
                          className="px-2 py-1 rounded-lg bg-indigo-600 text-white font-semibold inline-flex items-center gap-1"
                        >
                          <Phone className="w-3 h-3" /> Call
                        </a>
                        <a
                          href={`https://wa.me/${String(r.rider.phone).replace(/[^\d]/g, '')}`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2 py-1 rounded-lg bg-emerald-600 text-white font-semibold inline-flex items-center gap-1"
                        >
                          <MessageCircle className="w-3 h-3" /> WhatsApp
                        </a>
                      </div>
                    )}
                  </div>
                  <p>{r.pickupAddress} → {r.dropoffAddress}</p>

                  {!['COMPLETED', 'PAID', 'CANCELLED'].includes(r.status) && (
                    <div className="flex flex-wrap gap-1.5">
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${r.pickupLat},${r.pickupLng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 font-semibold text-blue-600 dark:text-blue-400"
                      >
                        Navigate to Pickup ↗
                      </a>
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${r.dropoffLat},${r.dropoffLng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 font-semibold text-purple-600 dark:text-purple-400"
                      >
                        Navigate to Dropoff ↗
                      </a>
                    </div>
                  )}

                  {r.status === 'ACCEPTED' && (
                    <button
                      onClick={() => handleUpdateStatus(r.id, 'ARRIVED')}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold"
                    >
                      Mark Arrived at Pickup
                    </button>
                  )}

                  {r.status === 'ARRIVED' && (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="4-digit Rider PIN"
                        value={pinInputs[r.id] ?? ''}
                        onChange={(e) =>
                          setPinInputs((p) => ({ ...p, [r.id]: e.target.value }))
                        }
                        className="rounded-lg border px-2.5 py-1.5 bg-white dark:bg-gray-900"
                      />
                      <button
                        onClick={() => handleUpdateStatus(r.id, 'IN_PROGRESS')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold"
                      >
                        Start Trip
                      </button>
                    </div>
                  )}

                  {r.status === 'IN_PROGRESS' && (
                    <button
                      onClick={() => handleUpdateStatus(r.id, 'COMPLETED')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold"
                    >
                      Complete Trip
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

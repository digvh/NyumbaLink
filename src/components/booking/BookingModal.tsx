// src/components/booking/BookingModal.tsx
'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Calendar, Users, AlertCircle, Box, LayoutGrid, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiService } from '@/lib/api';
import { formatPrice } from '@/utils/helpers';
import GlassButton from '@/components/ui/GlassButton';
import type { BuildingUnitItem } from '@/components/listing/Building3DSelector';

interface BookingModalProps {
  listingId: string;
  listingTitle: string;
  price: number;
  priceType: string;
  maxGuests?: number | null;
  unitId?: string;
  unitLabel?: string;
  units?: BuildingUnitItem[];
  onSelectUnit?: (unit: BuildingUnitItem) => void;
  onClose: () => void;
  onSuccess: () => void;
}

export default function BookingModal({
  listingId,
  listingTitle,
  price,
  priceType,
  maxGuests,
  unitId,
  unitLabel,
  units = [],
  onSelectUnit,
  onClose,
  onSuccess,
}: BookingModalProps) {
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guests, setGuests] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [roomMode, setRoomMode] = useState<'3d' | 'classic'>('3d');
  const [localUnitId, setLocalUnitId] = useState<string | undefined>(unitId);

  const selectedUnit = units.find((u) => u.id === (localUnitId ?? unitId));
  const effectivePrice = selectedUnit ? selectedUnit.price : price;
  const effectiveUnitId = selectedUnit?.id ?? unitId;
  const effectiveUnitLabel = selectedUnit
    ? `${selectedUnit.floorNumber === 0 ? 'Ground Floor' : `Floor ${selectedUnit.floorNumber}`} · Room ${selectedUnit.unitNumber}`
    : unitLabel;

  const floorsMap = new Map<number, BuildingUnitItem[]>();
  for (const u of units) {
    const arr = floorsMap.get(u.floorNumber) ?? [];
    arr.push(u);
    floorsMap.set(u.floorNumber, arr);
  }
  const floors = Array.from(floorsMap.entries()).sort((a, b) => b[0] - a[0]);

  const today = new Date().toISOString().split('T')[0];

  const calculateTotal = () => {
    if (!checkIn || !checkOut) return 0;
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const nights = Math.round((end.getTime() - start.getTime()) / (1000 * 3600 * 24));
    if (nights <= 0) return 0;

    if (priceType === 'PER_NIGHT') return effectivePrice * nights;
    if (priceType === 'PER_MONTH') {
      const months = nights / 30;
      return Math.ceil(months * effectivePrice);
    }
    return effectivePrice;
  };

  const total = calculateTotal();
  const nights = checkIn && checkOut
    ? Math.round((new Date(checkOut).getTime() - new Date(checkIn).getTime()) / (1000 * 3600 * 24))
    : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!checkIn || !checkOut) {
      setError('Please select both check-in and check-out dates');
      return;
    }
    if (nights <= 0) {
      setError('Check-out must be after check-in');
      return;
    }
    if (maxGuests && guests > maxGuests) {
      setError(`This property allows a maximum of ${maxGuests} guests`);
      return;
    }

    try {
      setIsLoading(true);
      await apiService.createBooking({
        listingId,
        unitId: effectiveUnitId,
        checkIn,
        checkOut,
        guests,
      });
      toast.success('Booking requested! Waiting for owner confirmation.');
      onSuccess();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Could not create booking';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const inputClass =
    'w-full px-4 py-3 bg-white/70 dark:bg-gray-900/70 border border-white/30 dark:border-white/10 rounded-xl text-gray-900 dark:text-white outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/20';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl border border-white/40 dark:border-white/10 rounded-3xl shadow-2xl relative"
      >
        <div className="flex items-center justify-between p-5 border-b border-gray-100 dark:border-gray-800">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Book this property</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-800 transition"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-400 truncate">
            {listingTitle}
            {effectiveUnitLabel ? ` · ${effectiveUnitLabel}` : ''}
          </p>

          {units.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-800/60 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-indigo-800 dark:text-indigo-200">
                  Select Floor & Room
                </span>
                <div className="inline-flex rounded-lg bg-white/80 dark:bg-gray-800 p-0.5 border border-indigo-200/50 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setRoomMode('3d')}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold ${
                      roomMode === '3d' ? 'bg-indigo-600 text-white' : 'text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    <Box className="w-3 h-3" /> 3D
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoomMode('classic')}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold ${
                      roomMode === 'classic' ? 'bg-indigo-600 text-white' : 'text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    <LayoutGrid className="w-3 h-3" /> Classic
                  </button>
                </div>
              </div>

              {roomMode === '3d' ? (
                <div
                  className="rounded-xl bg-slate-900 p-3 text-white overflow-hidden"
                  style={{ perspective: '900px' }}
                >
                  <div
                    className="space-y-1.5 mx-auto max-w-[240px]"
                    style={{ transform: 'rotateX(22deg) rotateZ(-6deg)', transformStyle: 'preserve-3d' }}
                  >
                    {floors.map(([floorNum, floorUnits]) => (
                      <div key={floorNum} className="p-1.5 rounded-lg bg-slate-800/90 border border-slate-600/70">
                        <div className="text-[10px] font-bold text-indigo-200 mb-1">
                          {floorNum === 0 ? 'Ground Floor (G)' : `Floor ${floorNum}`}
                        </div>
                        <div className="grid grid-cols-4 gap-1">
                          {floorUnits.map((u) => {
                            const isSel = u.id === effectiveUnitId;
                            const avail = u.status === 'AVAILABLE';
                            return (
                              <button
                                key={u.id}
                                type="button"
                                disabled={!avail}
                                onClick={() => {
                                  setLocalUnitId(u.id);
                                  onSelectUnit?.(u);
                                }}
                                className={`h-7 rounded text-[10px] font-bold transition ${
                                  isSel
                                    ? 'bg-cyan-400 text-slate-950 ring-2 ring-white'
                                    : avail
                                    ? 'bg-emerald-500/85 hover:bg-emerald-400 text-white'
                                    : 'bg-rose-500/50 text-white/60 cursor-not-allowed'
                                }`}
                                title={`${u.unitNumber} · ${u.viewType} · ${u.price.toLocaleString()} ${u.currency}`}
                              >
                                {u.unitNumber}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                  {units.map((u) => {
                    const isSel = u.id === effectiveUnitId;
                    const avail = u.status === 'AVAILABLE';
                    return (
                      <button
                        key={u.id}
                        type="button"
                        disabled={!avail}
                        onClick={() => {
                          setLocalUnitId(u.id);
                          onSelectUnit?.(u);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl border text-xs flex items-center justify-between transition ${
                          isSel
                            ? 'border-indigo-600 bg-white dark:bg-gray-900 font-bold'
                            : avail
                            ? 'border-gray-200 dark:border-white/10 bg-white/70 dark:bg-gray-900/50 hover:border-indigo-300'
                            : 'border-gray-200/50 opacity-50 cursor-not-allowed'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 text-gray-900 dark:text-white">
                          {isSel && <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />}
                          {u.floorNumber === 0 ? 'Ground Floor' : `Floor ${u.floorNumber}`} · Room {u.unitNumber} ({u.viewType})
                        </span>
                        <span className="text-indigo-600 dark:text-indigo-400 font-bold">
                          {avail ? `${u.price.toLocaleString()} ${u.currency}` : u.status}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {selectedUnit && (
                <p className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                  Selected: {effectiveUnitLabel} · {selectedUnit.price.toLocaleString()} {selectedUnit.currency}
                </p>
              )}
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5 flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Check-in
              </label>
              <input
                type="date"
                min={today}
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                className={inputClass}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5 flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Check-out
              </label>
              <input
                type="date"
                min={checkIn || today}
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className={inputClass}
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5 flex items-center gap-1">
              <Users className="w-3 h-3" /> Guests
            </label>
            <input
              type="number"
              min={1}
              max={maxGuests ?? 10}
              value={guests}
              onChange={(e) => setGuests(Number(e.target.value))}
              className={inputClass}
              required
            />
            {maxGuests && (
              <p className="text-[10px] text-gray-500 mt-1">Max {maxGuests} guests</p>
            )}
          </div>

          {nights > 0 && (
            <div className="mt-4 p-4 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/30">
              <div className="flex justify-between text-sm text-gray-700 dark:text-gray-300 mb-1">
                <span>Price × {nights} {priceType === 'PER_NIGHT' ? 'night(s)' : 'period'}</span>
                <span>{formatPrice(effectivePrice, 'TZS')}</span>
              </div>
              <div className="flex justify-between font-bold text-gray-900 dark:text-white mt-2 pt-2 border-t border-indigo-200/50 dark:border-indigo-900/50">
                <span>Total</span>
                <span>{formatPrice(total, 'TZS')}</span>
              </div>
            </div>
          )}

          <GlassButton
            type="submit"
            variant="gradient"
            size="lg"
            fullWidth
            isLoading={isLoading}
          >
            Request Booking
          </GlassButton>
          <p className="text-center text-[10px] text-gray-500">
            You won't be charged yet. The owner will confirm first.
          </p>
        </form>
      </motion.div>
    </div>
  );
}
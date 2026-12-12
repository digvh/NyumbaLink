'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Building2,
  Layers,
  CheckCircle2,
  Wind,
  ArrowUpDown,
  Waves,
  Mountain,
  Trees,
  Plus,
  Sparkles,
  RotateCcw,
  LayoutGrid,
  Box,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { apiService } from '@/lib/api';

export interface BuildingUnitItem {
  id: string;
  floorNumber: number;
  unitNumber: string;
  label?: string | null;
  viewType: string;
  price: number;
  currency: string;
  bedrooms: number;
  bathrooms: number;
  hasElevator: boolean;
  hasBalcony: boolean;
  hasAc: boolean;
  amenities: string[];
  status: 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE';
}

interface Building3DSelectorProps {
  listingId: string;
  listingTitle: string;
  category: string;
  priceType: string;
  units: BuildingUnitItem[];
  selectedUnitId?: string | null;
  canManage?: boolean;
  onSelectUnit?: (unit: BuildingUnitItem) => void;
  onBookUnit?: (unit: BuildingUnitItem) => void;
  onUnitsChanged?: () => void;
}

const VIEW_META: Record<string, { label: string; icon: typeof Waves; color: string }> = {
  SEA: { label: 'Ocean View', icon: Waves, color: 'text-sky-500' },
  MOUNTAIN: { label: 'Mountain View', icon: Mountain, color: 'text-emerald-500' },
  GARDEN: { label: 'Garden View', icon: Trees, color: 'text-lime-600' },
  CITY: { label: 'City View', icon: Building2, color: 'text-indigo-500' },
  STREET: { label: 'Street View', icon: Building2, color: 'text-slate-500' },
};

export default function Building3DSelector({
  listingId,
  listingTitle,
  category,
  priceType,
  units,
  selectedUnitId,
  canManage = false,
  onSelectUnit,
  onBookUnit,
  onUnitsChanged,
}: Building3DSelectorProps) {
  const floors = useMemo(() => {
    const map = new Map<number, BuildingUnitItem[]>();
    for (const u of units) {
      const list = map.get(u.floorNumber) ?? [];
      list.push(u);
      map.set(u.floorNumber, list);
    }
    return Array.from(map.entries()).sort((a, b) => b[0] - a[0]); // Top floor first
  }, [units]);

  const [activeFloor, setActiveFloor] = useState<number>(() => floors[0]?.[0] ?? 0);
  const [viewMode, setViewMode] = useState<'3d' | 'classic'>('3d');
  const [tiltX, setTiltX] = useState(52);
  const [rotateZ, setRotateZ] = useState(-28);

  useEffect(() => {
    if (floors.length > 0 && !floors.some(([f]) => f === activeFloor)) {
      setActiveFloor(floors[0][0]);
    }
  }, [floors, activeFloor]);

  // Owner quick-builder states
  const [showBuilder, setShowBuilder] = useState(false);
  const [genFloors, setGenFloors] = useState('3');
  const [genPerFloor, setGenPerFloor] = useState('4');
  const [newFloor, setNewFloor] = useState('0');
  const [newRoomNum, setNewRoomNum] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [newView, setNewView] = useState('CITY');
  const [newPrice, setNewPrice] = useState('');

  const activeUnits = useMemo(
    () => units.filter((u) => u.floorNumber === activeFloor),
    [units, activeFloor]
  );

  const selectedUnit = useMemo(
    () => units.find((u) => u.id === selectedUnitId) ?? activeUnits.find((u) => u.status === 'AVAILABLE') ?? activeUnits[0],
    [units, selectedUnitId, activeUnits]
  );

  const floorTitle = (f: number) =>
    f === 0 ? 'Ground Floor (G)' : f === 1 ? '1st Floor' : f === 2 ? '2nd Floor' : f === 3 ? '3rd Floor' : `${f}th Floor`;

  const handleGenerate = async () => {
    try {
      await apiService.generateBuildingUnits(listingId, {
        floors: Number(genFloors) || 3,
        unitsPerFloor: Number(genPerFloor) || 4,
        hasElevator: Number(genFloors) >= 3,
      });
      toast.success('3D building layout generated!');
      onUnitsChanged?.();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to generate building');
    }
  };

  const handleAddUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomNum.trim()) return;
    try {
      await apiService.createListingUnit(listingId, {
        floorNumber: Number(newFloor) || 0,
        unitNumber: newRoomNum.trim(),
        label: newLabel.trim() || undefined,
        viewType: newView,
        price: newPrice ? Number(newPrice) : undefined,
      });
      toast.success(`Added ${newRoomNum}`);
      setNewRoomNum('');
      setNewLabel('');
      onUnitsChanged?.();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not add room');
    }
  };

  const handleToggleUnitStatus = async (unit: BuildingUnitItem) => {
    const nextStatus =
      unit.status === 'AVAILABLE'
        ? 'OCCUPIED'
        : unit.status === 'OCCUPIED'
        ? 'MAINTENANCE'
        : 'AVAILABLE';
    try {
      await apiService.updateListingUnit(unit.id, { status: nextStatus });
      toast.success(`${unit.unitNumber} → ${nextStatus}`);
      onUnitsChanged?.();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update room');
    }
  };

  if (units.length === 0 && !canManage) {
    return null;
  }

  return (
    <div className="rounded-3xl bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border border-white/40 dark:border-white/10 shadow-xl p-5 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold mb-1.5">
            <Layers className="w-3.5 h-3.5" />
            Interactive 3D Building & Room Selector
          </span>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            {category === 'SELF_CONTAINED_ROOM'
              ? 'Choose Your Floor & Room (Nyumba ya Kupangisha)'
              : 'Explore Floors & Select Your Room'}
          </h2>
          <p className="text-xs text-gray-500">
            Click any floor in the 3D building to inspect rooms, views, and availability in {listingTitle}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-gray-100 dark:bg-gray-800 p-1 border border-gray-200 dark:border-white/10">
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                viewMode === '3d'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-white/60 dark:hover:bg-gray-700'
              }`}
            >
              <Box className="w-3.5 h-3.5" /> 3D View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('classic')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                viewMode === 'classic'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-white/60 dark:hover:bg-gray-700'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Classic View
            </button>
          </div>
          {viewMode === '3d' && (
            <>
              <button
                type="button"
                onClick={() => {
                  setTiltX(52);
                  setRotateZ(-28);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-semibold hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                <RotateCcw className="w-3.5 h-3.5" /> 3D Iso
              </button>
              <button
                type="button"
                onClick={() => {
                  setTiltX(0);
                  setRotateZ(0);
                }}
                className="px-3 py-1.5 rounded-xl border text-xs font-semibold hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                Top Plan
              </button>
            </>
          )}
          {canManage && (
            <button
              type="button"
              onClick={() => setShowBuilder((s) => !s)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Manage Floors/Rooms
            </button>
          )}
        </div>
      </div>

      {/* Owner 3D Floor Builder */}
      {canManage && showBuilder && (
        <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="text-xs font-semibold block mb-1">Floors</label>
              <input
                type="number"
                min="1"
                max="12"
                value={genFloors}
                onChange={(e) => setGenFloors(e.target.value)}
                className="w-20 rounded-xl border px-2.5 py-1.5 text-xs bg-white dark:bg-gray-900"
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Rooms / Floor</label>
              <input
                type="number"
                min="1"
                max="8"
                value={genPerFloor}
                onChange={(e) => setGenPerFloor(e.target.value)}
                className="w-24 rounded-xl border px-2.5 py-1.5 text-xs bg-white dark:bg-gray-900"
              />
            </div>
            <button
              type="button"
              onClick={handleGenerate}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold"
            >
              <Sparkles className="w-3.5 h-3.5" /> Auto-Generate 3D Building
            </button>
          </div>

          <form onSubmit={handleAddUnit} className="flex flex-wrap items-end gap-2 pt-3 border-t border-indigo-200/60">
            <div>
              <label className="text-[11px] font-semibold block">Floor #</label>
              <input
                type="number"
                min="0"
                value={newFloor}
                onChange={(e) => setNewFloor(e.target.value)}
                className="w-16 rounded-lg border px-2 py-1 text-xs bg-white dark:bg-gray-900"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold block">Room #</label>
              <input
                type="text"
                placeholder="e.g. 205"
                value={newRoomNum}
                onChange={(e) => setNewRoomNum(e.target.value)}
                className="w-24 rounded-lg border px-2 py-1 text-xs bg-white dark:bg-gray-900"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold block">Label</label>
              <input
                type="text"
                placeholder="Ocean Suite"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                className="w-32 rounded-lg border px-2 py-1 text-xs bg-white dark:bg-gray-900"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold block">View</label>
              <select
                value={newView}
                onChange={(e) => setNewView(e.target.value)}
                className="rounded-lg border px-2 py-1 text-xs bg-white dark:bg-gray-900"
              >
                <option value="CITY">City</option>
                <option value="SEA">Ocean/Sea</option>
                <option value="MOUNTAIN">Mountain</option>
                <option value="GARDEN">Garden</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold block">Price (TZS)</label>
              <input
                type="number"
                placeholder="Optional"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                className="w-28 rounded-lg border px-2 py-1 text-xs bg-white dark:bg-gray-900"
              />
            </div>
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
            >
              + Add Room
            </button>
          </form>
        </div>
      )}

      {units.length > 0 && viewMode === 'classic' && (
        <div className="space-y-5">
          {floors.map(([floorNum, floorUnits]) => {
            const availCount = floorUnits.filter((u) => u.status === 'AVAILABLE').length;
            return (
              <div
                key={floorNum}
                className="rounded-2xl border border-gray-200 dark:border-white/10 p-4 bg-white/60 dark:bg-gray-900/40"
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-sm text-gray-900 dark:text-white">
                    {floorTitle(floorNum)}
                  </h3>
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    {availCount} / {floorUnits.length} available
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {floorUnits.map((unit) => {
                    const isSel = selectedUnit?.id === unit.id;
                    const view = VIEW_META[unit.viewType] ?? VIEW_META.CITY;
                    const ViewIcon = view.icon;
                    const available = unit.status === 'AVAILABLE';
                    return (
                      <div
                        key={unit.id}
                        onClick={() => {
                          setActiveFloor(floorNum);
                          if (available) onSelectUnit?.(unit);
                        }}
                        className={`p-3 rounded-xl border-2 transition cursor-pointer ${
                          isSel
                            ? 'border-indigo-600 bg-indigo-50/80 dark:bg-indigo-950/40 shadow'
                            : available
                            ? 'border-gray-200 dark:border-white/10 hover:border-indigo-300'
                            : 'border-gray-200/60 dark:border-white/5 opacity-60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="font-bold text-xs text-gray-900 dark:text-white">
                            Room {unit.unitNumber}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold ${
                              unit.status === 'AVAILABLE'
                                ? 'bg-emerald-100 text-emerald-700'
                                : unit.status === 'OCCUPIED'
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {unit.status}
                          </span>
                        </div>
                        <p className={`text-[11px] flex items-center gap-1 ${view.color}`}>
                          <ViewIcon className="w-3 h-3" /> {view.label}
                        </p>
                        <p className="font-bold text-xs text-indigo-600 dark:text-indigo-400 mt-2">
                          {unit.price.toLocaleString()} {unit.currency}
                          <span className="text-[10px] font-normal text-gray-400 ml-1">
                            /{priceType === 'PER_MONTH' ? 'mo' : 'nt'}
                          </span>
                        </p>
                        {available && onBookUnit && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveFloor(floorNum);
                              onSelectUnit?.(unit);
                              onBookUnit(unit);
                            }}
                            className="mt-2 w-full py-1.5 rounded-lg bg-indigo-600 text-white text-[11px] font-bold hover:bg-indigo-700"
                          >
                            Select & Book
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {units.length > 0 && viewMode === '3d' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Interactive 3D Isometric Building Stack */}
          <div className="lg:col-span-5 rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-5 text-white overflow-hidden">
            <div className="flex items-center justify-between text-[11px] text-indigo-200 mb-3">
              <span>3D Perspective Tilt</span>
              <input
                type="range"
                min="0"
                max="65"
                value={tiltX}
                onChange={(e) => setTiltX(Number(e.target.value))}
                className="w-28 accent-indigo-400"
              />
            </div>

            <div
              className="py-6 flex flex-col items-center justify-center min-h-[290px]"
              style={{ perspective: '1200px' }}
            >
              <div
                className="space-y-3 w-full max-w-[260px] transition-transform duration-500"
                style={{
                  transform: `rotateX(${tiltX}deg) rotateZ(${rotateZ}deg)`,
                  transformStyle: 'preserve-3d',
                }}
              >
                {floors.map(([floorNum, floorUnits]) => {
                  const isActive = floorNum === activeFloor;
                  const availCount = floorUnits.filter((u) => u.status === 'AVAILABLE').length;
                  return (
                    <motion.button
                      key={floorNum}
                      type="button"
                      onClick={() => setActiveFloor(floorNum)}
                      animate={{
                        scale: isActive ? 1.07 : 1,
                        x: isActive ? 14 : 0,
                      }}
                      transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                      className={`w-full p-3 rounded-xl border-2 text-left transition shadow-2xl ${
                        isActive
                          ? 'bg-indigo-600/90 border-cyan-300 shadow-cyan-500/30'
                          : 'bg-slate-800/85 border-slate-600/70 hover:border-indigo-400'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold mb-2">
                        <span>{floorTitle(floorNum)}</span>
                        <span className="text-emerald-300">{availCount} free</span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {floorUnits.map((u) => {
                          const isSel = u.id === selectedUnit?.id;
                          const color = isSel
                            ? 'bg-cyan-400 text-slate-950 ring-2 ring-white'
                            : u.status === 'AVAILABLE'
                            ? 'bg-emerald-500/85 text-white'
                            : u.status === 'OCCUPIED'
                            ? 'bg-rose-500/75 text-white'
                            : 'bg-amber-500/80 text-slate-950';
                          return (
                            <div
                              key={u.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveFloor(floorNum);
                                if (u.status === 'AVAILABLE') {
                                  onSelectUnit?.(u);
                                }
                              }}
                              className={`h-7 rounded-md flex items-center justify-center text-[10px] font-bold shadow cursor-pointer ${color}`}
                            >
                              {u.unitNumber}
                            </div>
                          );
                        })}
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Legend */}
            <div className="flex flex-wrap justify-center gap-3 text-[11px] pt-2 border-t border-white/10">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Available
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Occupied
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" /> Selected
              </span>
            </div>
          </div>

          {/* Right: Floor Plan & Room Cards */}
          <div className="lg:col-span-7 space-y-4">
            {/* Floor Tabs */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {floors.map(([floorNum]) => (
                <button
                  key={floorNum}
                  type="button"
                  onClick={() => setActiveFloor(floorNum)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                    activeFloor === floorNum
                      ? 'bg-indigo-600 text-white shadow'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  {floorTitle(floorNum)}
                </button>
              ))}
            </div>

            {/* Rooms Grid on Selected Floor */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeUnits.map((unit) => {
                const isSel = selectedUnit?.id === unit.id;
                const view = VIEW_META[unit.viewType] ?? VIEW_META.CITY;
                const ViewIcon = view.icon;
                const available = unit.status === 'AVAILABLE';

                return (
                  <div
                    key={unit.id}
                    onClick={() => available && onSelectUnit?.(unit)}
                    className={`p-4 rounded-2xl border-2 transition cursor-pointer ${
                      isSel
                        ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/30 shadow-md'
                        : available
                        ? 'border-gray-200 dark:border-white/10 hover:border-indigo-300'
                        : 'border-gray-200/60 dark:border-white/5 opacity-65'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-1.5">
                          Room {unit.unitNumber}
                          {isSel && <CheckCircle2 className="w-4 h-4 text-indigo-600" />}
                        </p>
                        <p className="text-xs text-gray-500">{unit.label || floorTitle(unit.floorNumber)}</p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          unit.status === 'AVAILABLE'
                            ? 'bg-emerald-100 text-emerald-700'
                            : unit.status === 'OCCUPIED'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {unit.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-gray-600 dark:text-gray-400 mt-2">
                      <span className={`inline-flex items-center gap-1 font-medium ${view.color}`}>
                        <ViewIcon className="w-3.5 h-3.5" /> {view.label}
                      </span>
                      {unit.hasAc && (
                        <span className="inline-flex items-center gap-0.5">
                          <Wind className="w-3 h-3" /> AC
                        </span>
                      )}
                      {unit.hasElevator && (
                        <span className="inline-flex items-center gap-0.5">
                          <ArrowUpDown className="w-3 h-3" /> Lift
                        </span>
                      )}
                      {unit.hasBalcony && <span>• Balcony</span>}
                    </div>

                    <div className="flex items-center justify-between mt-3 pt-2 border-t border-gray-100 dark:border-white/10">
                      <div>
                        <p className="font-bold text-sm text-indigo-600">
                          {unit.price.toLocaleString()} {unit.currency}
                        </p>
                        <p className="text-[10px] text-gray-400">
                          {priceType === 'PER_MONTH' ? 'per month' : 'per night'}
                        </p>
                      </div>

                      <div className="flex gap-1.5">
                        {canManage && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleToggleUnitStatus(unit);
                            }}
                            className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold"
                          >
                            Cycle Status
                          </button>
                        )}
                        {available && onBookUnit && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectUnit?.(unit);
                              onBookUnit(unit);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700"
                          >
                            Book Room
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

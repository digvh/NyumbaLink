'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  X,
  Send,
  Mic,
  Loader2,
  MapPin,
  Car,
  CheckCircle2,
  Navigation,
  BellRing,
  Star,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { apiService } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { useNotificationStore } from '@/store/notificationStore';
import { useSearchStore } from '@/store/searchStore';
import { useLangStore } from '@/store/langStore';
import { acquireSmartPosition } from '@/hooks/useSmartLocation';
import { findNearestCity } from '@/utils/cities';
import { connectSocket } from '@/lib/socket';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  providerUsed?: string;
  listings?: any[];
  rideOptions?: any[];
  rideContext?: {
    city: string;
    pickup: { address: string; lat: number; lng: number };
    dropoff: { address: string; lat: number; lng: number };
  } | null;
  pendingAction?: {
    type: 'CONFIRM_BOOKING' | 'CONFIRM_RIDE';
    summary: string;
    payload: Record<string, unknown>;
  } | null;
}

const QUICK_PROMPTS = [
  'Nina 250,000 TZS, nitafutie lodge Arusha',
  'Find me a cheap room under 600,000 TZS',
  'Request a Bajaji or car to Njiro Arusha',
  'Airport pickup from Kilimanjaro Airport (JRO)',
];

function playArrivalChime() {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      gain.gain.setValueAtTime(0.12, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.36);
    });
  } catch {
    // ignore audio block
  }
}

export default function AskNyumbaWidget() {
  const { user, token } = useAuthStore();
  const addNotification = useNotificationStore((s) => s.add);

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [userGps, setUserGps] = useState<{ lat: number; lng: number } | null>(null);
  const [activeRide, setActiveRide] = useState<any | null>(null);
  const [driverLoc, setDriverLoc] = useState<{ lat: number; lng: number; updatedAt?: string } | null>(null);
  const [selectedAi, setSelectedAi] = useState<string>(user?.preferredAiProvider ?? 'AUTO');
  const [aiProviders, setAiProviders] = useState<
    Array<{ provider: string; displayName: string; available: boolean; isDefault?: boolean }>
  >([]);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Habari! I am Ask Nyumba. Pick your preferred AI model above and ask about rooms, lodges, or NyumbaRide in Tanzania!',
    },
  ]);

  useEffect(() => {
    if (user?.preferredAiProvider) {
      setSelectedAi(user.preferredAiProvider);
    }
  }, [user?.preferredAiProvider]);

  useEffect(() => {
    if (!open) return;
    apiService
      .getAiProviders()
      .then((res) => {
        const list = (res.data as { providers?: any[] })?.providers ?? [];
        setAiProviders(list);
      })
      .catch(() => undefined);
  }, [open]);

  const searchLocation = useSearchStore((s) => s.location);
  const lang = useLangStore((s) => s.lang);

  // Grab user GPS quietly via two-step smart location (only if no search location pinned yet)
  useEffect(() => {
    const cancel = acquireSmartPosition({
      onFix: (pos) => setUserGps({ lat: pos.lat, lng: pos.lng }),
    });
    return () => {
      cancel();
    };
  }, []);

  // Load current active ride if logged in
  useEffect(() => {
    if (!user) return;
    apiService
      .getMyRides()
      .then((res) => {
        const list = res.data.rides ?? [];
        const current = list.find((r: any) => !['PAID', 'CANCELLED'].includes(r.status));
        if (current) {
          setActiveRide(current);
          const dp = current.driverUser?.driverProfile;
          if (dp?.currentLat != null && dp?.currentLng != null) {
            setDriverLoc({ lat: dp.currentLat, lng: dp.currentLng });
          }
        }
      })
      .catch(() => {});
  }, [user]);

  // Global Socket.io listener for live driver location & arrival alerts
  useEffect(() => {
    if (!token) return;
    const socket = connectSocket();
    if (!socket) return;

    if (activeRide?.id) {
      socket.emit('ride:join', { rideId: activeRide.id });
    }

    const onAccepted = (data: { ride: any }) => {
      setActiveRide(data.ride);
      const dp = data.ride?.driverUser?.driverProfile;
      if (dp?.currentLat != null && dp?.currentLng != null) {
        setDriverLoc({ lat: dp.currentLat, lng: dp.currentLng });
      }
      toast.success(`Driver accepted: ${data.ride?.driverUser?.name ?? 'On the way!'}`);
    };

    const onStatus = (data: { ride: any }) => {
      setActiveRide(data.ride);
    };

    const onDriverLoc = (data: { rideId: string; lat: number; lng: number; updatedAt?: string }) => {
      setDriverLoc({ lat: data.lat, lng: data.lng, updatedAt: data.updatedAt });
    };

    const onArrived = (data: { rideId: string; title: string; message: string }) => {
      playArrivalChime();
      toast.success(`🚕 ${data.title} ${data.message}`, { duration: 8000 });
      addNotification({
        type: 'SYSTEM',
        title: data.title,
        body: data.message,
        link: `/rides?rideId=${data.rideId}`,
      });
    };

    const onNotif = (n: { title: string; message: string; link?: string }) => {
      if (n.title && !n.title.toLowerCase().includes('arrived')) {
        addNotification({
          type: 'SYSTEM',
          title: n.title,
          body: n.message,
          link: n.link,
        });
      }
    };

    socket.on('ride:accepted', onAccepted);
    socket.on('ride:status', onStatus);
    socket.on('ride:driver_location', onDriverLoc);
    socket.on('ride:arrived', onArrived);
    socket.on('notification:new', onNotif);

    return () => {
      socket.off('ride:accepted', onAccepted);
      socket.off('ride:status', onStatus);
      socket.off('ride:driver_location', onDriverLoc);
      socket.off('ride:arrived', onArrived);
      socket.off('notification:new', onNotif);
    };
  }, [token, activeRide?.id, addNotification]);

  const sendMessage = async (textToSend?: string) => {
    const text = (textToSend ?? input).trim();
    if (!text || loading) return;

    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      let effectiveLat = searchLocation?.lat ?? userGps?.lat;
      let effectiveLng = searchLocation?.lng ?? userGps?.lng;
      let savedLabel: string | undefined;

      if (typeof window !== 'undefined' && (effectiveLat == null || effectiveLng == null)) {
        const exactRaw = localStorage.getItem('nyumbalink_exact_location');
        if (exactRaw) {
          try {
            const parsed = JSON.parse(exactRaw) as { lat?: number; lng?: number; label?: string };
            if (typeof parsed.lat === 'number' && typeof parsed.lng === 'number') {
              effectiveLat = parsed.lat;
              effectiveLng = parsed.lng;
              savedLabel = parsed.label;
            }
          } catch {
            // ignore
          }
        }
      }

      const cityHint =
        savedLabel ||
        (effectiveLat != null && effectiveLng != null
          ? findNearestCity(effectiveLat, effectiveLng).name
          : typeof window !== 'undefined'
          ? localStorage.getItem('nyumbalink_preferred_city') || 'Arusha'
          : 'Arusha');

      const res = await apiService.agentChat({
        conversationId,
        message: text,
        userLat: effectiveLat,
        userLng: effectiveLng,
        cityHint,
        aiProvider: selectedAi,
        preferredLanguage: lang,
      });

      const d = res.data;
      setConversationId(d.conversationId);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: d.reply,
          providerUsed: d.providerUsed,
          listings: d.listings ?? [],
          rideOptions: d.rideOptions ?? [],
          rideContext: d.rideContext ?? null,
          pendingAction: d.pendingAction ?? null,
        },
      ]);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Ask Nyumba could not respond');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmAction = async (action: {
    type: 'CONFIRM_BOOKING' | 'CONFIRM_RIDE';
    payload: Record<string, unknown>;
  }) => {
    if (!user) {
      toast.error('Please log in first to confirm');
      return;
    }
    try {
      const res = await apiService.agentConfirm(action);
      toast.success(res.data.message || 'Confirmed!');

      if (action.type === 'CONFIRM_RIDE' && res.data.ride) {
        const createdRide = res.data.ride;
        setActiveRide(createdRide);
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: `✅ ${res.data.message} Start PIN: ${createdRide.startPin}. You can track your driver live below and you will be notified as soon as they arrive!`,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: `✅ ${res.data.message}`,
          },
        ]);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Confirmation failed');
    }
  };

  const handleVoice = () => {
    const SR =
      typeof window !== 'undefined'
        ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
        : null;
    if (!SR) {
      toast.error('Voice input is not supported in this browser');
      return;
    }
    const rec = new SR();
    rec.lang = 'en-US';
    rec.onresult = (e: any) => {
      const transcript = e.results?.[0]?.[0]?.transcript;
      if (transcript) void sendMessage(transcript);
    };
    rec.start();
    toast('Listening...');
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-[1100] inline-flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white font-bold shadow-2xl hover:scale-105 transition"
        >
          <Sparkles className="w-5 h-5" />
          Ask Nyumba
          {activeRide && (
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
          )}
        </button>
      )}

      {open && (
        <div className="fixed bottom-4 right-4 z-[1100] w-[calc(100vw-2rem)] sm:w-[420px] h-[600px] max-h-[86vh] rounded-3xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 shadow-2xl flex flex-col overflow-hidden">
          <div className="px-4 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-5 h-5 shrink-0" />
              <div className="min-w-0">
                <p className="font-bold text-sm truncate">Ask Nyumba AI</p>
                <p className="text-[11px] opacity-85 truncate">Rooms, Lodges &amp; Live NyumbaRide</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <select
                value={selectedAi}
                onChange={(e) => setSelectedAi(e.target.value)}
                aria-label="Choose AI model"
                className="rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold px-2 py-1 border border-white/25 outline-none [&>option]:text-gray-900"
              >
                <option value="AUTO">AI: Auto</option>
                {(aiProviders.length > 0
                  ? aiProviders
                  : [
                      { provider: 'GEMINI', displayName: 'Google Gemini', available: true },
                      { provider: 'OPENAI', displayName: 'ChatGPT (OpenAI)', available: false },
                      { provider: 'DEEPSEEK', displayName: 'DeepSeek AI', available: false },
                      { provider: 'CLAUDE', displayName: 'Anthropic Claude', available: false },
                      { provider: 'BUILTIN', displayName: 'NyumbaLink Smart AI', available: true },
                    ]
                ).map((p) => (
                  <option key={p.provider} value={p.provider}>
                    {p.displayName}{!p.available && p.provider !== 'BUILTIN' ? ' (Key needed)' : ''}
                  </option>
                ))}
              </select>
              <button onClick={() => setOpen(false)} className="p-1 hover:bg-white/20 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Live Active Ride Banner inside Chat */}
          {activeRide && (
            <div
              className={`px-3.5 py-2.5 border-b text-xs ${
                activeRide.status === 'ARRIVED'
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 text-emerald-900 dark:text-emerald-200'
                  : 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 text-indigo-900 dark:text-indigo-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold flex items-center gap-1">
                  <BellRing className="w-3.5 h-3.5" />
                  Ride: {activeRide.status} • PIN {activeRide.startPin}
                </span>
                <Link
                  href={`/rides?rideId=${activeRide.id}`}
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-semibold text-[11px]"
                >
                  <Navigation className="w-3 h-3" /> Track Live
                </Link>
              </div>
              {activeRide.driverUser && (
                <p className="text-[11px] mt-1">
                  Driver: <strong>{activeRide.driverUser.name}</strong> ({activeRide.driverUser.phone})
                  {activeRide.vehicle ? ` • ${activeRide.vehicle.plateNumber}` : ''}
                </p>
              )}
              {driverLoc && (
                <p className="text-[11px] opacity-80">
                  Live GPS: {driverLoc.lat.toFixed(4)}, {driverLoc.lng.toFixed(4)}
                </p>
              )}
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-3 space-y-3 text-sm">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100'
                  }`}
                >
                  {m.content}
                  {m.role === 'assistant' && m.providerUsed && (
                    <p className="text-[9px] opacity-60 mt-1 text-right">
                      via {m.providerUsed === 'BUILTIN' ? 'NyumbaLink Smart AI' : m.providerUsed}
                    </p>
                  )}
                </div>

                {/* Accurate Listing Cards */}
                {m.listings && m.listings.length > 0 && (
                  <div className="mt-2 space-y-2 w-full">
                    {m.listings.map((l) => (
                      <div
                        key={l.id}
                        className="p-3 rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-gray-800/70 space-y-2"
                      >
                        <div className="flex gap-2.5 items-start">
                          {l.photoUrl && (
                            <img
                              src={l.photoUrl}
                              alt={l.title}
                              className="w-16 h-16 rounded-lg object-cover shrink-0"
                            />
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-xs flex items-center gap-1 truncate">
                              {l.title}
                              {l.isVerified && (
                                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                              )}
                            </p>
                            <p className="text-[11px] text-gray-500 truncate">
                              {l.address ? `${l.address}, ` : ''}
                              {l.city} ({l.region})
                              {l.distanceKm != null ? ` • ${l.distanceKm} km away` : ''}
                            </p>
                            <p className="text-xs font-bold text-indigo-600 mt-0.5">
                              {l.priceTzs.toLocaleString()} TZS / {l.priceUnit}{' '}
                              <span className="text-[11px] font-normal text-gray-500">
                                (${l.priceUsd})
                              </span>
                            </p>
                            <p className="text-[11px] text-gray-500 flex items-center gap-2 mt-0.5">
                              <span className="inline-flex items-center gap-0.5">
                                <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                                {l.averageRating} ({l.reviewCount})
                              </span>
                              {l.bedrooms != null && <span>• {l.bedrooms} bd</span>}
                              {l.maxGuests != null && <span>• Max {l.maxGuests} guests</span>}
                            </p>
                          </div>
                        </div>

                        {l.amenities?.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {l.amenities.slice(0, 4).map((am: string) => (
                              <span
                                key={am}
                                className="px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700 text-[10px]"
                              >
                                {am}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <Link
                            href={`/listing/${l.id}`}
                            onClick={() => setOpen(false)}
                            className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-semibold"
                          >
                            View & Book
                          </Link>
                          <Link
                            href={`/navigate?to=${l.id}`}
                            onClick={() => setOpen(false)}
                            className="inline-flex items-center gap-0.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold text-emerald-600"
                          >
                            <MapPin className="w-3 h-3" /> Directions
                          </Link>
                          <button
                            type="button"
                            onClick={() => void sendMessage(`Request a ride to ${l.title} in ${l.city}`)}
                            className="inline-flex items-center gap-0.5 px-2.5 py-1 rounded-lg bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 text-[11px] font-semibold"
                          >
                            <Car className="w-3 h-3" /> Get Ride Here
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Accurate Ride Options with One-Tap Request */}
                {m.rideOptions && m.rideOptions.length > 0 && (
                  <div className="mt-2 space-y-1.5 w-full">
                    {m.rideContext && (
                      <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/30 text-[11px] text-gray-700 dark:text-gray-300">
                        <strong>From:</strong> {m.rideContext.pickup.address}
                        <br />
                        <strong>To:</strong> {m.rideContext.dropoff.address}
                      </div>
                    )}
                    {m.rideOptions.map((o) => (
                      <div
                        key={o.vehicleTypeId}
                        className="p-2.5 rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-gray-800/70 flex items-center justify-between text-xs gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Car className="w-4 h-4 text-indigo-600 shrink-0" />
                          <div className="min-w-0">
                            <p className="font-bold truncate">{o.name}</p>
                            <p className="text-[11px] text-gray-500">
                              {o.capacity} seats • {o.etaMinutes} min away •{' '}
                              {(o.distanceMeters / 1000).toFixed(1)} km (
                              {Math.max(1, Math.round(o.durationSeconds / 60))} min trip)
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleConfirmAction({
                              type: 'CONFIRM_RIDE',
                              payload: {
                                vehicleTypeId: o.vehicleTypeId,
                                city: m.rideContext?.city ?? 'Arusha',
                                pickupAddress:
                                  m.rideContext?.pickup.address ?? 'Arusha Clock Tower',
                                pickupLat: m.rideContext?.pickup.lat ?? -3.3694,
                                pickupLng: m.rideContext?.pickup.lng ?? 36.6946,
                                dropoffAddress:
                                  m.rideContext?.dropoff.address ?? 'Njiro, Arusha',
                                dropoffLat: m.rideContext?.dropoff.lat ?? -3.4017,
                                dropoffLng: m.rideContext?.dropoff.lng ?? 36.7069,
                              },
                            })
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white text-[11px] font-semibold shrink-0 hover:bg-indigo-700"
                        >
                          Request {o.estimatedFareTzs.toLocaleString()} TZS (${o.estimatedFareUsd})
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {m.pendingAction && (
                  <button
                    type="button"
                    onClick={() => handleConfirmAction(m.pendingAction!)}
                    className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Confirm: {m.pendingAction.summary}
                  </button>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <Loader2 className="w-4 h-4 animate-spin" /> Thinking...
              </div>
            )}
          </div>

          <div className="px-3 py-1.5 flex gap-1.5 overflow-x-auto border-t border-gray-100 dark:border-white/10">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-[11px] whitespace-nowrap hover:bg-indigo-50 dark:hover:bg-indigo-950/50"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="p-3 border-t border-gray-200 dark:border-white/10 flex items-center gap-2"
          >
            <button
              type="button"
              onClick={handleVoice}
              className="p-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300"
              aria-label="Voice input"
            >
              <Mic className="w-4 h-4" />
            </button>
            <input
              type="text"
              placeholder="Ask in Swahili or English..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 text-xs bg-transparent outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2 rounded-xl bg-indigo-600 text-white disabled:opacity-50"
              aria-label="Send"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}

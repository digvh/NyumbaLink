'use client';

import { useState } from 'react';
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
} from 'lucide-react';
import toast from 'react-hot-toast';
import { apiService } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  listings?: any[];
  rideOptions?: any[];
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

export default function AskNyumbaWidget() {
  const { user } = useAuthStore();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Habari! I am Ask Nyumba (powered by Gemini). Tell me your budget for a room/lodge, or ask me to request any NyumbaRide in Arusha!',
    },
  ]);

  const sendMessage = async (textToSend?: string) => {
    const text = (textToSend ?? input).trim();
    if (!text || loading) return;

    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      const cityHint =
        typeof window !== 'undefined'
          ? localStorage.getItem('nyumbalink_preferred_city') || 'Arusha'
          : 'Arusha';

      const res = await apiService.agentChat({
        conversationId,
        message: text,
        cityHint,
      });

      const d = res.data;
      setConversationId(d.conversationId);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: d.reply,
          listings: d.listings ?? [],
          rideOptions: d.rideOptions ?? [],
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
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `✅ ${res.data.message}`,
        },
      ]);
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
      {/* Floating Button */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-[1100] inline-flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white font-bold shadow-2xl hover:scale-105 transition"
        >
          <Sparkles className="w-5 h-5" />
          Ask Nyumba
        </button>
      )}

      {/* Chat Drawer */}
      {open && (
        <div className="fixed bottom-4 right-4 z-[1100] w-[calc(100vw-2rem)] sm:w-[400px] h-[560px] max-h-[85vh] rounded-3xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 shadow-2xl flex flex-col overflow-hidden">
          <div className="px-4 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5" />
              <div>
                <p className="font-bold text-sm">Ask Nyumba AI</p>
                <p className="text-[11px] opacity-85">Rooms, Lodges & NyumbaRide</p>
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="p-1 hover:bg-white/20 rounded-lg">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3 text-sm">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100'
                  }`}
                >
                  {m.content}
                </div>

                {/* Listing Cards */}
                {m.listings && m.listings.length > 0 && (
                  <div className="mt-2 space-y-2 w-full">
                    {m.listings.map((l) => (
                      <div
                        key={l.id}
                        className="p-2.5 rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-gray-800/70 flex gap-2.5 items-center"
                      >
                        {l.photoUrl && (
                          <img
                            src={l.photoUrl}
                            alt={l.title}
                            className="w-14 h-14 rounded-lg object-cover shrink-0"
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-xs truncate">{l.title}</p>
                          <p className="text-[11px] text-gray-500">
                            {l.city} • {l.priceTzs.toLocaleString()} TZS/{l.priceUnit}
                          </p>
                          <div className="flex gap-2 mt-1">
                            <Link
                              href={`/listing/${l.id}`}
                              onClick={() => setOpen(false)}
                              className="text-[11px] font-semibold text-indigo-600 hover:underline"
                            >
                              View & Book
                            </Link>
                            <Link
                              href={`/navigate?to=${l.id}`}
                              onClick={() => setOpen(false)}
                              className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-emerald-600 hover:underline"
                            >
                              <MapPin className="w-3 h-3" /> Directions
                            </Link>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Ride Option Cards */}
                {m.rideOptions && m.rideOptions.length > 0 && (
                  <div className="mt-2 space-y-1.5 w-full">
                    {m.rideOptions.slice(0, 4).map((o) => (
                      <div
                        key={o.vehicleTypeId}
                        className="p-2.5 rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-gray-800/70 flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <Car className="w-4 h-4 text-indigo-600" />
                          <div>
                            <p className="font-bold">{o.name}</p>
                            <p className="text-[11px] text-gray-500">{o.etaMinutes} min away</p>
                          </div>
                        </div>
                        <Link
                          href="/rides"
                          onClick={() => setOpen(false)}
                          className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-semibold"
                        >
                          {o.estimatedFareTzs.toLocaleString()} TZS
                        </Link>
                      </div>
                    ))}
                  </div>
                )}

                {/* Explicit Confirmation Card */}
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

          {/* Quick Chips */}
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

          {/* Input */}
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

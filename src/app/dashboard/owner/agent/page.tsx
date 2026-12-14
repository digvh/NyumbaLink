// src/app/dashboard/owner/agent/page.tsx
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  MessageSquare,
  Share2,
  Camera,
  Check,
  Copy,
  Send,
  Download,
  Calendar,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  Loader2,
  Mail,
  Smartphone,
  Bot,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { apiService } from '@/lib/api';
import { adaptListing, type BackendListing } from '@/lib/listingAdapter';
import type { Listing } from '@/types/listing';

type Tab = 'auto-reply' | 'social' | 'photos';
type Channel = 'IN_APP' | 'WHATSAPP' | 'SMS' | 'EMAIL';
type Frequency = 'ONCE_WEEKLY' | 'TWICE_WEEKLY' | 'THREE_TIMES_WEEKLY';

interface AgentConfig {
  autoReplyEnabled: boolean;
  channels: string[];
  languageMode: string;
  customInstructions: string | null;
  autoRemindMissingPhotos: boolean;
  preferredAiProvider?: string;
  byokProvider?: string | null;
  byokModel?: string | null;
  hasByokKey?: boolean;
  byokKeyMasked?: string | null;
}

interface PhotoAuditIssue {
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  code: string;
  message: string;
  photoUrl?: string;
}

interface PhotoAuditItem {
  listingId: string;
  title: string;
  category: string;
  city: string;
  photosCount: number;
  unitsCount: number;
  unitsMissingPanorama: number;
  coverPhotoUrl: string | null;
  qualityScore: number;
  issues: PhotoAuditIssue[];
}

interface SocialSchedule {
  id: string;
  listingId: string;
  frequency: Frequency;
  platforms: string[];
  captionEn: string;
  captionSw: string;
  posterImageUrl: string | null;
  isActive: boolean;
  nextRunAt: string;
  lastPostedAt: string | null;
  postsCount: number;
  listing: {
    id: string;
    title: string;
    category: string;
    city: string;
    region: string;
    price: number;
    currency: string;
    priceUnit: string;
    coverPhotoUrl: string | null;
  };
}

const CHANNEL_OPTIONS: { id: Channel; label: string; desc: string }[] = [
  { id: 'IN_APP', label: 'In-App Chat', desc: 'Auto-replies instantly when guests message you on NyumbaLink' },
  { id: 'WHATSAPP', label: 'WhatsApp', desc: 'Generate instant WhatsApp replies + 1-tap open in WhatsApp' },
  { id: 'SMS', label: 'SMS', desc: 'Short SMS-length replies (under 280 chars) with price & phone' },
  { id: 'EMAIL', label: 'Email', desc: 'Structured email replies with subject line & full property details' },
];

const PLATFORM_OPTIONS = ['WHATSAPP', 'INSTAGRAM', 'FACEBOOK', 'TIKTOK'];

const FREQUENCY_LABELS: Record<Frequency, string> = {
  ONCE_WEEKLY: 'Once Every Week (1x / week)',
  TWICE_WEEKLY: 'Twice Every Week (2x / week)',
  THREE_TIMES_WEEKLY: 'Three Times a Week (3x / week)',
};

export default function OwnerAiCopilotPage() {
  const [tab, setTab] = useState<Tab>('auto-reply');
  const [loading, setLoading] = useState(true);
  const [listings, setListings] = useState<Listing[]>([]);

  // Config state
  const [config, setConfig] = useState<AgentConfig>({
    autoReplyEnabled: false,
    channels: ['IN_APP', 'WHATSAPP'],
    languageMode: 'BILINGUAL',
    customInstructions: '',
    autoRemindMissingPhotos: true,
    preferredAiProvider: 'AUTO',
    byokProvider: null,
    byokModel: '',
  });
  const [byokApiKeyInput, setByokApiKeyInput] = useState('');
  const [savingConfig, setSavingConfig] = useState(false);

  // Inquiry responder state
  const [inquiryChannel, setInquiryChannel] = useState<Channel>('WHATSAPP');
  const [inquiryListingId, setInquiryListingId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerMessage, setCustomerMessage] = useState('');
  const [generatingReply, setGeneratingReply] = useState(false);
  const [draftResult, setDraftResult] = useState<{
    reply: string;
    subject: string;
    mode: string;
    whatsappUrl: string | null;
  } | null>(null);

  // Social poster state
  const [selectedSocialListingId, setSelectedSocialListingId] = useState('');
  const [frequency, setFrequency] = useState<Frequency>('TWICE_WEEKLY');
  const [platforms, setPlatforms] = useState<string[]>(['WHATSAPP', 'INSTAGRAM', 'FACEBOOK']);
  const [captionEn, setCaptionEn] = useState('');
  const [captionSw, setCaptionSw] = useState('');
  const [generatingCopy, setGeneratingCopy] = useState(false);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [schedules, setSchedules] = useState<SocialSchedule[]>([]);
  const [lastShareLinks, setLastShareLinks] = useState<{
    whatsapp: string;
    facebook: string;
    x: string;
  } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Photo audit state
  const [auditSummary, setAuditSummary] = useState({
    totalListings: 0,
    listingsNeedingAttention: 0,
    criticalCount: 0,
    warningCount: 0,
  });
  const [auditItems, setAuditItems] = useState<PhotoAuditItem[]>([]);
  const [scanningPhotos, setScanningPhotos] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      const [cfgRes, myRes, socRes, auditRes] = await Promise.all([
        apiService.ownerAgentGetConfig(),
        apiService.getMyListings(),
        apiService.ownerAgentGetSocialPosts(),
        apiService.ownerAgentPhotoAudit(false),
      ]);

      const cfgData = (cfgRes.data as { config: AgentConfig }).config;
      if (cfgData) {
        setConfig({
          ...cfgData,
          customInstructions: cfgData.customInstructions ?? '',
        });
      }

      const rawListings = (myRes.data as { listings?: BackendListing[] }).listings ?? [];
      const adapted = rawListings.map(adaptListing);
      setListings(adapted);
      if (adapted[0]) {
        setSelectedSocialListingId((prev) => prev || adapted[0].id);
        setInquiryListingId((prev) => prev || adapted[0].id);
      }

      const scheds = (socRes.data as { schedules?: SocialSchedule[] }).schedules ?? [];
      setSchedules(scheds);

      const aData = auditRes.data as {
        summary: typeof auditSummary;
        items: PhotoAuditItem[];
      };
      if (aData?.summary) setAuditSummary(aData.summary);
      if (aData?.items) setAuditItems(aData.items);
    } catch {
      toast.error('Could not load AI Co-Pilot dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  // Draw poster preview whenever selectedSocialListingId changes
  const selectedListing = listings.find((l) => l.id === selectedSocialListingId) ?? listings[0];

  const drawPoster = useCallback(async (listing?: Listing) => {
    const canvas = canvasRef.current;
    if (!canvas || !listing) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 800;
    const h = 1000;
    canvas.width = w;
    canvas.height = h;

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(0.55, '#1e1b4b');
    bg.addColorStop(1, '#312e81');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Try drawing property photo
    const photoUrl = listing.photos?.[0]?.photoUrl ?? listing.primaryPhoto;
    let photoDrawn = false;
    if (photoUrl) {
      try {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('Image load error'));
          img.src = photoUrl;
        });
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(40, 110, w - 80, 490, 28);
        ctx.clip();
        const ratio = Math.max((w - 80) / img.width, 490 / img.height);
        const drawW = img.width * ratio;
        const drawH = img.height * ratio;
        ctx.drawImage(img, 40 + (w - 80 - drawW) / 2, 110 + (490 - drawH) / 2, drawW, drawH);
        ctx.restore();
        photoDrawn = true;
      } catch {
        photoDrawn = false;
      }
    }

    if (!photoDrawn) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.roundRect(40, 110, w - 80, 490, 28);
      ctx.fill();
      ctx.fillStyle = '#c7d2fe';
      ctx.font = 'bold 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Upload a listing photo to preview on poster', w / 2, 360);
      ctx.textAlign = 'left';
    }

    // Header badge
    ctx.fillStyle = '#6366f1';
    ctx.beginPath();
    ctx.roundRect(40, 38, 250, 48, 24);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('NYUMBALINK TANZANIA', 62, 70);

    // Category pill
    ctx.fillStyle = 'rgba(16, 185, 129, 0.92)';
    ctx.beginPath();
    ctx.roundRect(w - 280, 38, 240, 48, 24);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(listing.category.replace(/_/g, ' '), w - 160, 69);
    ctx.textAlign = 'left';

    // Title
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px sans-serif';
    const titleText = listing.title.length > 34 ? `${listing.title.slice(0, 34)}...` : listing.title;
    ctx.fillText(titleText, 48, 665);

    // Location
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '26px sans-serif';
    ctx.fillText(`📍 ${listing.city}, ${listing.region}`, 48, 712);

    // Price box
    const priceBox = ctx.createLinearGradient(48, 745, w - 48, 845);
    priceBox.addColorStop(0, '#ec4899');
    priceBox.addColorStop(1, '#8b5cf6');
    ctx.fillStyle = priceBox;
    ctx.beginPath();
    ctx.roundRect(48, 745, w - 96, 98, 22);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 38px sans-serif';
    const unitLabel = listing.priceType.replace('PER_', 'per ').toLowerCase();
    ctx.fillText(`TZS ${listing.priceTzs.toLocaleString()} / ${unitLabel}`, 76, 808);

    // Amenities & footer
    const activeAmen = Object.keys(listing.amenities ?? {})
      .filter((k) => listing.amenities[k])
      .slice(0, 4);
    const amenLine = activeAmen.join('  •  ') || 'Verified Host · Direct Connect';
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '22px sans-serif';
    ctx.fillText(amenLine, 48, 895);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '20px sans-serif';
    ctx.fillText('Book directly with the owner (No broker fees) on NyumbaLink', 48, 950);
  }, []);

  useEffect(() => {
    if (tab === 'social' && selectedListing) {
      void drawPoster(selectedListing);
    }
  }, [tab, selectedListing, drawPoster]);

  // Actions
  const saveConfig = async (clearKey = false) => {
    try {
      setSavingConfig(true);
      const res = await apiService.ownerAgentSaveConfig({
        autoReplyEnabled: config.autoReplyEnabled,
        channels: config.channels,
        languageMode: config.languageMode,
        customInstructions: config.customInstructions,
        autoRemindMissingPhotos: config.autoRemindMissingPhotos,
        preferredAiProvider: config.preferredAiProvider ?? 'AUTO',
        byokProvider: clearKey ? null : config.byokProvider ?? null,
        byokModel: clearKey ? null : config.byokModel || null,
        ...(byokApiKeyInput.trim().length >= 8 ? { byokApiKey: byokApiKeyInput.trim() } : {}),
        ...(clearKey ? { clearByokKey: true } : {}),
      });
      const updated = (res.data as { config: AgentConfig })?.config;
      if (updated) {
        setConfig((prev) => ({
          ...prev,
          ...updated,
          customInstructions: updated.customInstructions ?? '',
        }));
      }
      setByokApiKeyInput('');
      toast.success(clearKey ? 'Custom API key cleared' : 'AI Auto-Reply settings saved');
    } catch {
      toast.error('Could not save settings');
    } finally {
      setSavingConfig(false);
    }
  };

  const toggleChannel = (ch: Channel) => {
    setConfig((prev) => ({
      ...prev,
      channels: prev.channels.includes(ch)
        ? prev.channels.filter((x) => x !== ch)
        : [...prev.channels, ch],
    }));
  };

  const generateCustomerReply = async () => {
    if (!customerMessage.trim()) {
      toast.error('Paste or type the customer question first');
      return;
    }
    try {
      setGeneratingReply(true);
      const res = await apiService.ownerAgentReplyInquiry({
        channel: inquiryChannel,
        customerMessage: customerMessage.trim(),
        customerName: customerName.trim() || undefined,
        listingId: inquiryListingId || undefined,
      });
      const data = res.data as {
        reply: string;
        subject: string;
        mode: string;
        whatsappUrl: string | null;
      };
      setDraftResult(data);
      toast.success('AI drafted an accurate reply');
    } catch {
      toast.error('Could not generate reply');
    } finally {
      setGeneratingReply(false);
    }
  };

  const copyText = async (text: string, label = 'Copied') => {
    await navigator.clipboard.writeText(text);
    toast.success(`${label} to clipboard`);
  };

  const generateSocialCopy = async () => {
    if (!selectedSocialListingId) {
      toast.error('Select one of your properties first');
      return;
    }
    try {
      setGeneratingCopy(true);
      const res = await apiService.ownerAgentPreviewSocialCopy(selectedSocialListingId);
      const data = res.data as { captionEn: string; captionSw: string };
      setCaptionEn(data.captionEn);
      setCaptionSw(data.captionSw);
      toast.success('Bilingual English & Swahili captions ready!');
    } catch {
      toast.error('Could not generate captions');
    } finally {
      setGeneratingCopy(false);
    }
  };

  const downloadPoster = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `nyumbalink-poster-${selectedListing?.id ?? 'property'}.png`;
      a.click();
      toast.success('Poster PNG downloaded!');
    } catch {
      toast.error('Could not export image due to browser cross-origin restriction — re-upload photo directly if needed.');
    }
  };

  const createSocialSchedule = async () => {
    if (!selectedSocialListingId) {
      toast.error('Select a property first');
      return;
    }
    try {
      setSavingSchedule(true);
      await apiService.ownerAgentCreateSocialPost({
        listingId: selectedSocialListingId,
        frequency,
        platforms,
        captionEn: captionEn.trim() || undefined,
        captionSw: captionSw.trim() || undefined,
        posterImageUrl: selectedListing?.photos?.[0]?.photoUrl ?? selectedListing?.primaryPhoto ?? undefined,
      });
      toast.success('Weekly social poster schedule created!');
      const socRes = await apiService.ownerAgentGetSocialPosts();
      setSchedules((socRes.data as { schedules?: SocialSchedule[] }).schedules ?? []);
    } catch {
      toast.error('Could not save schedule');
    } finally {
      setSavingSchedule(false);
    }
  };

  const runScheduleNow = async (id: string) => {
    try {
      const res = await apiService.ownerAgentRunSocialPost(id);
      const data = res.data as {
        shareLinks: { whatsapp: string; facebook: string; x: string };
      };
      setLastShareLinks(data.shareLinks);
      toast.success('Social post prepared! Click WhatsApp or Facebook to publish now.');
      const socRes = await apiService.ownerAgentGetSocialPosts();
      setSchedules((socRes.data as { schedules?: SocialSchedule[] }).schedules ?? []);
    } catch {
      toast.error('Could not trigger post');
    }
  };

  const removeSchedule = async (id: string) => {
    try {
      await apiService.ownerAgentDeleteSocialPost(id);
      setSchedules((prev) => prev.filter((s) => s.id !== id));
      toast.success('Schedule removed');
    } catch {
      toast.error('Could not delete schedule');
    }
  };

  const scanAndNotifyPhotos = async () => {
    try {
      setScanningPhotos(true);
      const res = await apiService.ownerAgentPhotoAudit(true);
      const aData = res.data as {
        summary: typeof auditSummary;
        items: PhotoAuditItem[];
      };
      setAuditSummary(aData.summary);
      setAuditItems(aData.items);
      toast.success(
        aData.summary.listingsNeedingAttention > 0
          ? `Found ${aData.summary.listingsNeedingAttention} property(ies) needing clearer or missing photos`
          : 'All property photos look crisp and complete!'
      );
    } catch {
      toast.error('Could not scan photos');
    } finally {
      setScanningPhotos(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-3xl p-6 bg-gradient-to-br from-indigo-600 via-purple-600 to-fuchsia-600 text-white shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              Owner AI Co-Pilot
            </span>
            <h1 className="text-2xl md:text-3xl font-bold">
              Smart Customer Replies, Weekly Social Posters & Photo Advisor
            </h1>
            <p className="text-sm text-indigo-100 mt-1 max-w-2xl">
              Let your AI agent reply to guests on In-App Chat, WhatsApp, SMS & Email, design weekly promotional posters from your photos, and alert you when room photos are missing or blurry.
            </p>
          </div>
          <Link
            href="/list-property"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-indigo-700 font-semibold text-sm shadow-md hover:bg-indigo-50 shrink-0"
          >
            + Add New Property
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setTab('auto-reply')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
            tab === 'auto-reply'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          Auto-Reply (Chat / WhatsApp / SMS / Email)
        </button>
        <button
          onClick={() => setTab('social')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
            tab === 'social'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300'
          }`}
        >
          <Share2 className="w-4 h-4" />
          Social Poster & Weekly Schedule
        </button>
        <button
          onClick={() => setTab('photos')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
            tab === 'photos'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300'
          }`}
        >
          <Camera className="w-4 h-4" />
          Photo Reminders
          {auditSummary.listingsNeedingAttention > 0 && (
            <span className="px-2 py-0.5 rounded-full text-xs bg-amber-500 text-white">
              {auditSummary.listingsNeedingAttention}
            </span>
          )}
        </button>
      </div>

      {/* TAB 1: Auto-Reply */}
      {tab === 'auto-reply' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl p-6 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot className="w-5 h-5 text-indigo-500" />
                <h2 className="font-bold text-lg text-gray-900 dark:text-white">
                  Agent Channels & Rules
                </h2>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.autoReplyEnabled}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, autoReplyEnabled: e.target.checked }))
                  }
                  className="w-4 h-4 rounded accent-indigo-600"
                />
                <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {config.autoReplyEnabled ? 'Auto-Reply ON' : 'Auto-Reply OFF'}
                </span>
              </label>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Enabled Channels
              </p>
              {CHANNEL_OPTIONS.map((ch) => {
                const active = config.channels.includes(ch.id);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => toggleChannel(ch.id)}
                    className={`w-full text-left p-3 rounded-xl border transition flex items-start gap-3 ${
                      active
                        ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30'
                        : 'border-gray-200 dark:border-gray-800'
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                        active ? 'bg-indigo-600 text-white' : 'bg-gray-200 dark:bg-gray-700'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        {ch.label}
                      </p>
                      <p className="text-xs text-gray-500">{ch.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
                Language Preference
              </label>
              <select
                value={config.languageMode}
                onChange={(e) => setConfig((p) => ({ ...p, languageMode: e.target.value }))}
                className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white"
              >
                <option value="BILINGUAL">Auto-match Swahili & English (Recommended)</option>
                <option value="SW">Always Swahili</option>
                <option value="EN">Always English</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
                Preferred AI Engine (Co-Pilot &amp; Rent Reminders)
              </label>
              <select
                value={config.preferredAiProvider ?? 'AUTO'}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, preferredAiProvider: e.target.value }))
                }
                className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white"
              >
                <option value="AUTO">Auto (Platform Best Available)</option>
                <option value="GEMINI">Google Gemini</option>
                <option value="OPENAI">ChatGPT (OpenAI)</option>
                <option value="DEEPSEEK">DeepSeek AI</option>
                <option value="CLAUDE">Anthropic Claude</option>
                <option value="BUILTIN">NyumbaLink Built-in Smart AI</option>
              </select>
            </div>

            <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-gray-800 dark:text-gray-200">
                  Optional: Bring Your Own AI Key (Encrypted)
                </span>
                {config.hasByokKey && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                    Key Active ({config.byokKeyMasked})
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select
                  value={config.byokProvider ?? ''}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, byokProvider: e.target.value || null }))
                  }
                  className="rounded-lg px-2.5 py-2 text-xs bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700"
                >
                  <option value="">Use Platform AI (No personal key)</option>
                  <option value="GEMINI">My Gemini Key</option>
                  <option value="OPENAI">My OpenAI (ChatGPT) Key</option>
                  <option value="DEEPSEEK">My DeepSeek Key</option>
                  <option value="CLAUDE">My Claude (Anthropic) Key</option>
                </select>
                <input
                  type="password"
                  value={byokApiKeyInput}
                  onChange={(e) => setByokApiKeyInput(e.target.value)}
                  placeholder={config.hasByokKey ? 'Enter new key to replace...' : 'Paste personal API key...'}
                  className="rounded-lg px-2.5 py-2 text-xs bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700"
                />
              </div>
              {config.hasByokKey && (
                <button
                  type="button"
                  onClick={() => void saveConfig(true)}
                  className="text-[11px] font-semibold text-rose-600 hover:underline"
                >
                  Remove saved personal API key
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
                Custom Host Instructions (Check-in rules, discounts, directions)
              </label>
              <textarea
                rows={3}
                value={config.customInstructions ?? ''}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, customInstructions: e.target.value }))
                }
                placeholder="e.g. Check-in is 2:00 PM. Breakfast included. Airport pickup available via NyumbaRide."
                className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white"
              />
            </div>

            <button
              type="button"
              onClick={() => void saveConfig()}
              disabled={savingConfig}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold text-sm hover:opacity-95 disabled:opacity-60"
            >
              {savingConfig ? 'Saving...' : 'Save Agent Settings'}
            </button>
          </div>

          {/* Instant Reply Composer */}
          <div className="rounded-2xl p-6 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 space-y-4">
            <h2 className="font-bold text-lg text-gray-900 dark:text-white">
              Answer Customer Email / SMS / WhatsApp Inquiry
            </h2>
            <p className="text-xs text-gray-500">
              Paste any question from a guest (WhatsApp, SMS, or Email) and your AI Co-Pilot writes an accurate reply using your live listing prices and available rooms.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Channel</label>
                <select
                  value={inquiryChannel}
                  onChange={(e) => setInquiryChannel(e.target.value as Channel)}
                  className="w-full rounded-xl px-3 py-2 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
                >
                  <option value="WHATSAPP">WhatsApp</option>
                  <option value="SMS">SMS (Short)</option>
                  <option value="EMAIL">Email</option>
                  <option value="IN_APP">In-App Chat</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Property</label>
                <select
                  value={inquiryListingId}
                  onChange={(e) => setInquiryListingId(e.target.value)}
                  className="w-full rounded-xl px-3 py-2 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
                >
                  {listings.length === 0 ? (
                    <option value="">No listings yet</option>
                  ) : (
                    listings.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.title} ({l.city})
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Customer name (optional, e.g. Asha)"
              className="w-full rounded-xl px-3.5 py-2 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
            />

            <textarea
              rows={3}
              value={customerMessage}
              onChange={(e) => setCustomerMessage(e.target.value)}
              placeholder='Paste customer inquiry, e.g. "Habari, chumba cha kujitegemea kinapatikana leo? Bei gani na kuna WiFi?"'
              className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
            />

            <button
              type="button"
              onClick={() => void generateCustomerReply()}
              disabled={generatingReply}
              className="w-full py-2.5 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 font-semibold text-sm flex items-center justify-center gap-2"
            >
              {generatingReply ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              {generatingReply ? 'Drafting Reply...' : 'Draft Smart AI Reply'}
            </button>

            {draftResult && (
              <div className="rounded-xl p-4 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-700/40 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    Ready ({draftResult.mode})
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyText(draftResult.reply, 'Reply')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </button>
                </div>
                {inquiryChannel === 'EMAIL' && (
                  <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    Subject: {draftResult.subject}
                  </p>
                )}
                <p className="text-sm whitespace-pre-line text-gray-900 dark:text-gray-100">
                  {draftResult.reply}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(draftResult.reply)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open in WhatsApp
                  </a>
                  <a
                    href={`sms:?body=${encodeURIComponent(draftResult.reply)}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    Open SMS App
                  </a>
                  <a
                    href={`mailto:?subject=${encodeURIComponent(draftResult.subject)}&body=${encodeURIComponent(draftResult.reply)}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 text-white text-xs font-semibold"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Open Email App
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Social Poster & Weekly Schedule */}
      {tab === 'social' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl p-6 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 space-y-4">
              <h2 className="font-bold text-lg text-gray-900 dark:text-white">
                Create Poster & Weekly Social Schedule
              </h2>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">
                  1. Choose Property
                </label>
                <select
                  value={selectedSocialListingId}
                  onChange={(e) => setSelectedSocialListingId(e.target.value)}
                  className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
                >
                  {listings.length === 0 ? (
                    <option value="">Create a listing first</option>
                  ) : (
                    listings.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.title} — TZS {l.priceTzs.toLocaleString()} ({l.city})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">
                    2. Agent Posting Frequency
                  </label>
                  <select
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value as Frequency)}
                    className="w-full rounded-xl px-3 py-2.5 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
                  >
                    {Object.entries(FREQUENCY_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">
                    3. Target Platforms
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {PLATFORM_OPTIONS.map((p) => {
                      const on = platforms.includes(p);
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() =>
                            setPlatforms((prev) =>
                              on ? prev.filter((x) => x !== p) : [...prev, p]
                            )
                          }
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                            on
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                          }`}
                        >
                          {p}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void generateSocialCopy()}
                disabled={generatingCopy || listings.length === 0}
                className="w-full py-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700/40 text-sm font-semibold flex items-center justify-center gap-2"
              >
                {generatingCopy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                Generate Bilingual English & Swahili Captions
              </button>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-gray-500">Swahili Caption</label>
                  {captionSw && (
                    <button
                      type="button"
                      onClick={() => void copyText(captionSw, 'Swahili caption')}
                      className="text-xs text-indigo-600 font-semibold"
                    >
                      Copy SW
                    </button>
                  )}
                </div>
                <textarea
                  rows={3}
                  value={captionSw}
                  onChange={(e) => setCaptionSw(e.target.value)}
                  placeholder="Click Generate above or customize Swahili caption..."
                  className="w-full rounded-xl px-3.5 py-2 text-xs bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-gray-500">English Caption</label>
                  {captionEn && (
                    <button
                      type="button"
                      onClick={() => void copyText(captionEn, 'English caption')}
                      className="text-xs text-indigo-600 font-semibold"
                    >
                      Copy EN
                    </button>
                  )}
                </div>
                <textarea
                  rows={3}
                  value={captionEn}
                  onChange={(e) => setCaptionEn(e.target.value)}
                  placeholder="Click Generate above or customize English caption..."
                  className="w-full rounded-xl px-3.5 py-2 text-xs bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
                />
              </div>

              <button
                type="button"
                onClick={() => void createSocialSchedule()}
                disabled={savingSchedule || listings.length === 0}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Calendar className="w-4 h-4" />
                {savingSchedule ? 'Saving Schedule...' : 'Activate Weekly Auto-Poster'}
              </button>
            </div>

            {/* Canvas Poster Preview */}
            <div className="rounded-2xl p-6 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-white">
                    Live Promotional Poster
                  </h3>
                  <p className="text-xs text-gray-500">
                    Built automatically from your uploaded property photo & price
                  </p>
                </div>
                <button
                  type="button"
                  onClick={downloadPoster}
                  disabled={!selectedListing}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 disabled:opacity-50"
                >
                  <Download className="w-4 h-4" />
                  Download PNG
                </button>
              </div>
              <div className="flex justify-center bg-gray-100 dark:bg-gray-950 rounded-2xl p-3">
                <canvas
                  ref={canvasRef}
                  className="max-h-[420px] w-auto rounded-xl shadow-lg"
                />
              </div>
            </div>
          </div>

          {lastShareLinks && (
            <div className="rounded-2xl p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-700/40 flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-semibold text-emerald-800 dark:text-emerald-200">
                Post is ready! Share directly to your social accounts:
              </span>
              <div className="flex flex-wrap gap-2">
                <a
                  href={lastShareLinks.whatsapp}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                >
                  Share on WhatsApp
                </a>
                <a
                  href={lastShareLinks.facebook}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                >
                  Share on Facebook
                </a>
                <a
                  href={lastShareLinks.x}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-gray-900 text-white text-xs font-semibold"
                >
                  Share on X
                </a>
              </div>
            </div>
          )}

          {/* Active Schedules */}
          <div className="rounded-2xl p-6 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 space-y-4">
            <h3 className="font-bold text-lg text-gray-900 dark:text-white">
              Scheduled Weekly Campaigns ({schedules.length})
            </h3>
            {schedules.length === 0 ? (
              <p className="text-sm text-gray-500">
                No weekly poster schedules yet. Pick a listing above and click Activate Weekly Auto-Poster!
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {schedules.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-xl p-4 border border-gray-200 dark:border-gray-800 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-gray-900 dark:text-white">
                          {s.listing.title}
                        </p>
                        <p className="text-xs text-gray-500">
                          {FREQUENCY_LABELS[s.frequency] ?? s.frequency} · {s.platforms.join(', ')}
                        </p>
                        <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-1">
                          Next run: {new Date(s.nextRunAt).toLocaleDateString()} · Posts sent: {s.postsCount}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void removeSchedule(s.id)}
                        className="text-red-500 hover:text-red-600 p-1"
                        title="Delete schedule"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void runScheduleNow(s.id)}
                        className="flex-1 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
                      >
                        Post / Share Now
                      </button>
                      <button
                        type="button"
                        onClick={() => void copyText(`${s.captionSw}\n\n${s.captionEn}`, 'Captions')}
                        className="px-3 py-2 rounded-lg bg-gray-100 dark:bg-gray-800 text-xs font-semibold"
                      >
                        Copy Text
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Photo Quality & Missing Room Photos */}
      {tab === 'photos' && (
        <div className="space-y-4">
          <div className="rounded-2xl p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="font-bold text-lg text-gray-900 dark:text-white">
                Missing Photos & Quality Reminders
              </h2>
              <p className="text-xs text-gray-500">
                Audited {auditSummary.totalListings} properties: {auditSummary.listingsNeedingAttention} need photos or sharper quality ({auditSummary.criticalCount} critical, {auditSummary.warningCount} warnings).
              </p>
            </div>
            <button
              type="button"
              onClick={() => void scanAndNotifyPhotos()}
              disabled={scanningPhotos}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500 disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${scanningPhotos ? 'animate-spin' : ''}`} />
              {scanningPhotos ? 'Scanning...' : 'Scan & Send Reminders'}
            </button>
          </div>

          {auditItems.length === 0 ? (
            <div className="rounded-2xl p-8 text-center bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
              <p className="text-sm text-gray-500">You haven&apos;t added any listings yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {auditItems.map((item) => (
                <div
                  key={item.listingId}
                  className="rounded-2xl p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-gray-900 dark:text-white">{item.title}</h3>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                        {item.city} · {item.photosCount} photos
                      </span>
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                          item.qualityScore >= 85
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : item.qualityScore >= 60
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                            : 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300'
                        }`}
                      >
                        Photo Score: {item.qualityScore}%
                      </span>
                    </div>

                    {item.issues.length === 0 ? (
                      <p className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        Great job! Photos and room coverage look clear and complete.
                      </p>
                    ) : (
                      <div className="space-y-1">
                        {item.issues.map((issue, idx) => (
                          <p
                            key={idx}
                            className={`text-xs flex items-start gap-1.5 ${
                              issue.severity === 'CRITICAL'
                                ? 'text-red-600 dark:text-red-400 font-medium'
                                : 'text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>{issue.message}</span>
                          </p>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 shrink-0">
                    <Link
                      href={`/list-property?edit=${item.listingId}`}
                      className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500"
                    >
                      Upload / Fix Photos
                    </Link>
                    <Link
                      href={`/listing/${item.listingId}`}
                      className="px-3.5 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 text-xs font-semibold"
                    >
                      View Listing
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

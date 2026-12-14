// src/app/dashboard/layout.tsx
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import {
  Home,
  Building2,
  Calendar,
  MessageSquare,
  Settings,
  Heart,
  Users,
  FileCheck,
  Flag,
  DollarSign,
  LogOut,
  Menu,
  X,
  Sparkles,
  Car,
  ShieldCheck,
  BellRing,
  Wallet,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';

type NavItem = {
  href: string;
  label: string;
  icon: typeof Home;
};

const navForRole = (role: string): NavItem[] => {
  switch (role) {
    case 'SUPER_ADMIN':
      return [
        { href: '/dashboard/super-admin', label: 'Super Admin', icon: ShieldCheck },
        { href: '/dashboard/admin', label: 'Admin Overview', icon: Home },
        { href: '/dashboard/admin/verifications', label: 'Verifications', icon: FileCheck },
        { href: '/dashboard/driver', label: 'Driver Portal', icon: Car },
        { href: '/dashboard/settings', label: 'Settings', icon: Settings },
      ];
    case 'OWNER':
      return [
        { href: '/dashboard/owner', label: 'Overview', icon: Home },
        { href: '/dashboard/owner/listings', label: 'My Listings', icon: Building2 },
        { href: '/dashboard/owner/bookings', label: 'Bookings', icon: Calendar },
        { href: '/dashboard/owner/payments', label: 'My Payments', icon: Wallet },
        { href: '/dashboard/owner/rent-reminders', label: 'Rent Reminders', icon: BellRing },
        { href: '/dashboard/owner/messages', label: 'Messages', icon: MessageSquare },
        { href: '/dashboard/owner/agent', label: 'AI Co-Pilot & Marketing', icon: Sparkles },
        { href: '/dashboard/driver', label: 'Driver Portal', icon: Car },
        { href: '/dashboard/settings', label: 'Settings', icon: Settings },
      ];
    case 'ADMIN':
      return [
        { href: '/dashboard/admin', label: 'Overview', icon: Home },
        { href: '/dashboard/admin/users', label: 'Users', icon: Users },
        { href: '/dashboard/admin/listings', label: 'Listings', icon: Building2 },
        { href: '/dashboard/admin/verifications', label: 'Verifications', icon: FileCheck },
        { href: '/dashboard/admin/reports', label: 'Reports', icon: Flag },
        { href: '/dashboard/admin/revenue', label: 'Revenue', icon: DollarSign },
        { href: '/dashboard/settings', label: 'Settings', icon: Settings },
      ];
    default:
      return [
        { href: '/dashboard/guest', label: 'Overview', icon: Home },
        { href: '/dashboard/guest/bookings', label: 'My Bookings', icon: Calendar },
        { href: '/dashboard/guest/rent', label: 'My Rent & Pay', icon: Wallet },
        { href: '/dashboard/guest/favorites', label: 'Favorites', icon: Heart },
        { href: '/dashboard/guest/messages', label: 'Messages', icon: MessageSquare },
        { href: '/dashboard/driver', label: 'Driver Portal', icon: Car },
        { href: '/dashboard/settings', label: 'Settings', icon: Settings },
      ];
  }
};

const accentForRole = (role: string) => {
  switch (role) {
    case 'OWNER':
      return {
        from: 'from-indigo-500',
        to: 'to-purple-500',
        shadow: 'shadow-indigo-500/20',
        bg: 'bg-gradient-to-br from-indigo-500/10 to-purple-500/10',
        border: 'border-indigo-500/20',
      };
    case 'ADMIN':
      return {
        from: 'from-slate-600',
        to: 'to-gray-800',
        shadow: 'shadow-slate-600/20',
        bg: 'bg-gradient-to-br from-slate-600/10 to-gray-800/10',
        border: 'border-slate-500/20',
      };
    default:
      return {
        from: 'from-rose-500',
        to: 'to-pink-500',
        shadow: 'shadow-rose-500/20',
        bg: 'bg-gradient-to-br from-rose-500/10 to-pink-500/10',
        border: 'border-rose-500/20',
      };
  }
};

interface SidebarContentProps {
  user: {
    fullName: string;
    phoneNumber: string;
    role: string;
  };
  nav: NavItem[];
  pathname: string;
  accent: ReturnType<typeof accentForRole>;
  onLogout: () => void;
  onClose?: () => void;
}

function SidebarContent({ user, nav, pathname, accent, onLogout, onClose }: SidebarContentProps) {
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <Link href="/" className="flex items-center gap-2 px-2 py-2">
          <div
            className={`w-9 h-9 rounded-xl bg-gradient-to-br ${accent.from} ${accent.to} flex items-center justify-center`}
          >
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="font-bold gradient-text">NyumbaLink</div>
            <div className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              {user.role} dashboard
            </div>
          </div>
        </Link>
        {onClose && (
          <button onClick={onClose} className="lg:hidden p-2" aria-label="Close menu">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className={`px-3 py-3 mb-4 rounded-2xl ${accent.bg} border ${accent.border}`}>
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-full bg-gradient-to-br ${accent.from} ${accent.to} flex items-center justify-center text-white font-bold`}
          >
            {user.fullName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-sm truncate">{user.fullName}</div>
            <div className="text-xs text-gray-500 truncate">{user.phoneNumber}</div>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto">
        {nav.map((item) => {
          const Icon = item.icon;
          const isRootDashboard =
            item.href === '/dashboard/guest' ||
            item.href === '/dashboard/owner' ||
            item.href === '/dashboard/admin';
          const active =
            pathname === item.href ||
            (!isRootDashboard && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                active
                  ? `bg-gradient-to-r ${accent.from} ${accent.to} text-white shadow-lg ${accent.shadow}`
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <button
        onClick={onLogout}
        className="mt-4 flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition w-full"
      >
        <LogOut className="w-4 h-4" />
        Sign out
      </button>
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuthStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!user) router.replace('/login');
  }, [user, router]);

  if (!user) return null;

  const nav = navForRole(user.role);
  const accent = accentForRole(user.role);

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  const sidebarUser = {
    fullName: user.fullName,
    phoneNumber: user.phoneNumber,
    role: user.role,
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 dark:from-gray-950 dark:via-gray-900 dark:to-black">
      <div className="lg:hidden sticky top-0 z-40 flex items-center justify-between px-4 py-3 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-b border-gray-200 dark:border-gray-800">
        <button
          onClick={() => setMobileOpen(true)}
          className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <span className="font-bold gradient-text">NyumbaLink</span>
        <button
          onClick={handleLogout}
          className="p-2 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600"
          aria-label="Sign out"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </div>

      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="w-72 max-w-[80vw] h-full bg-white dark:bg-gray-900 p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <SidebarContent
              user={sidebarUser}
              nav={nav}
              pathname={pathname}
              accent={accent}
              onLogout={handleLogout}
              onClose={() => setMobileOpen(false)}
            />
          </div>
        </div>
      )}

      <div className="flex">
        <aside className="hidden lg:flex lg:flex-col w-64 min-h-screen sticky top-0 bg-white/70 dark:bg-gray-900/70 backdrop-blur-xl border-r border-gray-200 dark:border-gray-800 p-4">
          <SidebarContent
            user={sidebarUser}
            nav={nav}
            pathname={pathname}
            accent={accent}
            onLogout={handleLogout}
          />
        </aside>

        <main className="flex-1 min-h-screen p-4 sm:p-6 lg:p-8 overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}
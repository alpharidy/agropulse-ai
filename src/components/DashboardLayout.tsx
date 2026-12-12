import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Activity,
  BookOpen,
  Camera,
  CloudSun,
  FileWarning,
  History,
  LayoutDashboard,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  Sprout,
  Store,
  UserCheck,
  UserCircle,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { AgroPulseLogo } from './AgroPulseLogo';
import { LanguageBar } from './LanguageBar';
import { PWAInstallButton } from './PWAInstallButton';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: Array<'farmer' | 'extension_officer' | 'admin'>;
}

export const DashboardLayout: React.FC<{
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}> = ({ title, subtitle, children }) => {
  const { user, role, profile, pendingSyncCount, isSyncing, signInWithGoogle, signOut, syncNow } = useAuth();
  const { t } = useLanguage();
  const isOnline = useOnlineStatus();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navItems: NavItem[] = [
    { label: 'Overview', to: '/dashboard', icon: LayoutDashboard },
    { label: 'Diagnose Leaf', to: '/diagnose', icon: Camera },
    { label: 'Scan History', to: '/history', icon: History },
    { label: 'Weather Advisory', to: '/weather', icon: CloudSun },
    { label: 'Crop Library', to: '/crops', icon: Sprout },
    { label: 'Farming Guides', to: '/guides', icon: BookOpen },
    { label: 'Disease Reports', to: '/reports', icon: FileWarning },
    { label: 'Outbreaks Map', to: '/outbreaks', icon: MapPin },
    { label: 'Market Prices', to: '/market-prices', icon: Store },
    { label: 'Community', to: '/community', icon: MessageSquare },
    {
      label: 'Extension Desk',
      to: '/officer',
      icon: UserCheck,
      roles: ['extension_officer', 'admin'],
    },
    {
      label: 'Administration',
      to: '/admin',
      icon: ShieldAlert,
      roles: ['admin'],
    },
    { label: 'Profile & Privacy', to: '/profile', icon: UserCircle },
  ];

  const visibleNavItems = navItems.filter((item) => !item.roles || item.roles.includes(role));

  const bottomNav = [
    { label: 'Home', to: '/dashboard', icon: LayoutDashboard },
    { label: 'Diagnose', to: '/diagnose', icon: Camera },
    { label: 'History', to: '/history', icon: History },
    { label: 'Weather', to: '/weather', icon: CloudSun },
  ];

  return (
    <div className="min-h-screen bg-[#FAFBF8] text-[#111C15] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-stone-200 z-30">
        <div className="h-16 px-5 flex items-center justify-between border-b border-stone-200">
          <Link to="/" className="inline-flex items-center gap-2.5 font-display text-lg font-bold text-[#111C15]">
            <AgroPulseLogo className="w-7 h-7" />
            <span>AgroPulse</span>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active =
              location.pathname === item.to ||
              (item.to === '/history' && location.pathname.startsWith('/diagnosis/'));
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#14532D] text-white'
                    : 'text-stone-600 hover:bg-stone-100 hover:text-[#111C15]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-stone-200 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-stone-700">
              {isOnline ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-[#15803D]" />
                  Online
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-amber-700" />
                  Offline Mode
                </>
              )}
            </span>
            {pendingSyncCount > 0 && (
              <button
                type="button"
                onClick={() => syncNow()}
                disabled={!isOnline || isSyncing}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#14532D] hover:underline cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
                {pendingSyncCount} queued
              </button>
            )}
          </div>

          {user ? (
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-100">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#111C15] truncate">
                  {profile?.displayName || user.displayName || 'Farmer'}
                </p>
                <p className="text-[11px] text-stone-500 capitalize">
                  {role.replace('_', ' ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => signOut()}
                className="p-2 rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-900 cursor-pointer"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => signInWithGoogle()}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-[#14532D] text-white text-xs font-semibold hover:bg-[#166534] transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign in with Google
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-20 bg-[#FAFBF8]/95 backdrop-blur-md border-b border-stone-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-stone-200 bg-white text-[#111C15] cursor-pointer shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold text-[#111C15] truncate">{title}</h1>
              {subtitle && <p className="hidden sm:block text-xs text-stone-500 truncate">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block">
              <LanguageBar />
            </div>
            <PWAInstallButton />
            {!user && (
              <button
                type="button"
                onClick={() => signInWithGoogle()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#14532D] text-white text-xs font-semibold hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </header>

        {/* Offline Banner */}
        {!isOnline && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-4 text-xs text-amber-900">
            <div className="flex items-center gap-2">
              <WifiOff className="w-4 h-4 shrink-0 text-amber-700" />
              <span>{t.offlineNotice}</span>
            </div>
            {pendingSyncCount > 0 && (
              <span className="font-mono font-medium shrink-0 tabular-nums">
                {pendingSyncCount} pending sync
              </span>
            )}
          </div>
        )}

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setDrawerOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col border-r border-stone-200 z-10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-stone-200">
              <Link
                to="/"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex items-center gap-2 font-display text-lg font-bold text-[#111C15]"
              >
                <AgroPulseLogo className="w-7 h-7" />
                <span>AgroPulse</span>
              </Link>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="w-11 h-11 flex items-center justify-center rounded-lg text-stone-600 cursor-pointer"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-4 py-3 border-b border-stone-100">
              <LanguageBar />
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium ${
                      active ? 'bg-[#14532D] text-white' : 'text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="p-4 border-t border-stone-200">
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    signOut();
                    setDrawerOpen(false);
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg border border-stone-200 text-sm font-medium text-stone-700 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Sign out
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    signInWithGoogle();
                    setDrawerOpen(false);
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#14532D] text-white text-sm font-semibold cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  Sign in with Google
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar (Thumb Zone, <= 64px) */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-stone-200 grid grid-cols-5 h-16"
      >
        {bottomNav.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium min-h-[44px] ${
                active ? 'text-[#14532D]' : 'text-stone-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-stone-500 min-h-[44px] cursor-pointer"
        >
          <Activity className="w-5 h-5" />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
};

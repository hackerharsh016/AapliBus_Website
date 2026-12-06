import * as React from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  Bus,
  Compass,
  Home,
  MapPin,
  Settings,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { getTranslations } from '@/i18n/translations';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { language, toggleLanguage, isOnline } = useAppStore();
  const t = getTranslations(language);
  const location = useLocation();

  const navItems = [
    { to: '/', label: t.nav.home, icon: Home, end: true },
    { to: '/find', label: t.nav.find, icon: Bus, end: false },
    { to: '/stops', label: t.nav.stops, icon: MapPin, end: false },
    { to: '/routes', label: t.nav.routes, icon: Compass, end: false },
  ];

  return (
    <div className="min-h-dvh flex flex-col relative">
      {/* Subtle Ambient Glass Background */}
      <div className="ambient-canvas" aria-hidden="true">
        <div className="ambient-orb-indigo" />
        <div className="ambient-orb-cyan" />
        <div className="ambient-orb-soft" />
        <div className="ambient-noise" />
      </div>

      {/* Top Glass Header */}
      <header className="sticky top-0 z-30 px-4 pt-3 sm:px-6 sm:pt-4">
        <div className="mx-auto max-w-5xl glass-nav rounded-[20px] px-3.5 py-2.5 sm:px-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="flex items-center gap-2.5 shrink-0 focus:outline-none"
            >
              <img
                src="/icons/favicon.svg"
                alt="AapliBus logo"
                className="h-9 w-9 rounded-xl object-cover shadow-[0_4px_12px_rgba(78,63,224,0.12)] border border-[#E2E8F0] bg-white"
              />
              <div className="leading-tight">
                <span className="font-semibold text-base tracking-tight text-[#0F172A] block">
                  {t.appName}
                </span>
                <span className="text-[11px] text-[#64748B] flex items-center gap-1">
                  <MapPin className="h-2.5 w-2.5 text-[#0CB8F2]" />
                  {t.cityTag}
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop 4-Item Top Navigation */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-1 bg-white/55 border border-[#E2E8F0]/80 rounded-full p-1"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium transition-all duration-150',
                      isActive
                        ? 'bg-[#EEECFF] text-[#4E3FE0] shadow-[0_2px_10px_rgba(78,63,224,0.12)]'
                        : 'text-[#64748B] hover:text-[#0F172A] hover:bg-white/70',
                    )
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Header Controls: Offline Indicator, Language Toggle, Settings */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div
              title={isOnline ? t.status.online : t.status.offlineNotice}
              className={cn(
                'hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-medium border',
                isOnline
                  ? 'bg-white/70 border-[#E2E8F0] text-[#64748B]'
                  : 'bg-[#E5F8FF] border-[#0CB8F2]/35 text-[#0F172A]',
              )}
            >
              {isOnline ? (
                <Wifi className="h-3 w-3 text-emerald-600" />
              ) : (
                <WifiOff className="h-3 w-3 text-[#4E3FE0]" />
              )}
              <span>{t.status.offline}</span>
            </div>

            <button
              type="button"
              onClick={toggleLanguage}
              aria-label="Toggle language between English and Marathi"
              className="h-9 px-3 rounded-full bg-white/75 hover:bg-white border border-[#E2E8F0] text-xs font-medium text-[#0F172A] transition-colors cursor-pointer"
            >
              {language === 'en' ? 'मराठी' : 'English'}
            </button>

            <Link
              to="/settings"
              aria-label={t.nav.settings}
              className={cn(
                'h-9 w-9 rounded-full inline-flex items-center justify-center border transition-colors',
                location.pathname === '/settings'
                  ? 'bg-[#4E3FE0] border-[#4E3FE0] text-white shadow-[0_4px_12px_rgba(78,63,224,0.22)]'
                  : 'bg-white/75 hover:bg-white border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A]',
              )}
            >
              <Settings className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full mx-auto max-w-5xl px-4 sm:px-6 pt-5 pb-safe-nav md:pb-12">
        {!isOnline && (
          <div className="mb-4 flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#E5F8FF] border border-[#0CB8F2]/30 text-xs font-medium text-[#0F172A] sm:hidden">
            <WifiOff className="h-3.5 w-3.5 text-[#4E3FE0] shrink-0" />
            <span>{t.status.offlineNotice}</span>
          </div>
        )}
        {children}
      </main>

      {/* Mobile Floating Glass Bottom Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <div className="mx-auto max-w-md glass-nav rounded-[24px] p-1.5 grid grid-cols-4 gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-[18px] text-[11px] font-medium transition-all duration-150 min-h-13',
                    isActive
                      ? 'bg-[#EEECFF] text-[#4E3FE0]'
                      : 'text-[#64748B] hover:text-[#0F172A]',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={cn(
                        'h-4.5 w-4.5 transition-transform duration-150',
                        isActive && 'scale-105 text-[#4E3FE0]',
                      )}
                    />
                    <span className="truncate max-w-full leading-none">
                      {item.label}
                    </span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

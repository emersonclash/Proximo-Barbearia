'use client';

import React from 'react';
import { Calendar, Users, Palette, Scissors, LogIn, LogOut } from 'lucide-react';
import type { AppTab } from '@/lib/types';
import { useFirebase } from './FirebaseProvider';

interface TopNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

const NAV_ITEMS: { id: AppTab; label: string; mobileLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'agendar', label: 'Agendar', mobileLabel: 'Agendar', icon: Calendar },
  { id: 'fila', label: 'Fila Online', mobileLabel: 'Fila', icon: Users },
  { id: 'guia', label: 'Guia de UI', mobileLabel: 'Guia UI', icon: Palette },
  { id: 'barbeiro', label: 'Barbeiro', mobileLabel: 'Barbeiro', icon: Scissors },
];

export function TopNav({ activeTab, onSelectTab }: TopNavProps) {
  const { user, signInGoogle, signOutUser } = useFirebase();

  const firstName = user?.displayName?.split(' ')[0] || 'Conta';

  return (
    <>
      {/* Desktop & Mobile Top Bar (Strict 3-zone contract on desktop, compact 48px on mobile) */}
      <header className="sticky top-0 z-40 h-12 md:h-16 bg-[#060708]/90 backdrop-blur-md border-b border-white/8">
        <div className="max-w-7xl mx-auto h-full px-4 md:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('agendar')}
            className="font-display text-lg md:text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-emerald-400 transition-colors cursor-pointer"
          >
            Proximo
          </button>

          {/* Zone 2: 4 concise single-line nav links (desktop) */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Navegação principal">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active ? 'text-emerald-400' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-[19px] h-0.5 bg-emerald-400" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            {user ? (
              <button
                type="button"
                onClick={signOutUser}
                className="min-h-[38px] md:min-h-[42px] px-3.5 py-1.5 rounded-xl bg-[#111513] border border-white/10 text-xs md:text-sm font-medium text-zinc-200 hover:border-emerald-400/40 hover:text-white transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                title={user.email || undefined}
              >
                <span className="max-w-[96px] truncate">{firstName}</span>
                <LogOut className="w-3.5 h-3.5 text-zinc-400" />
              </button>
            ) : (
              <button
                type="button"
                onClick={signInGoogle}
                className="min-h-[38px] md:min-h-[42px] px-4 py-1.5 rounded-xl bg-emerald-400 text-[#04140B] text-xs md:text-sm font-semibold hover:bg-emerald-300 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Entrar</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Thumb-Zone Navigation Bar (56px, keeps total sticky height <= 15% of mobile viewport) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-[#0A0C0B]/95 backdrop-blur-md border-t border-white/10 grid grid-cols-4 items-center"
        aria-label="Navegação inferior"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                active ? 'text-emerald-400' : 'text-zinc-500 hover:text-zinc-200'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-medium whitespace-nowrap">{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}

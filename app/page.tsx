'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { TopNav } from '@/components/TopNav';
import { BookingView } from '@/components/BookingView';
import { QueueView } from '@/components/QueueView';
import { StyleGuideView } from '@/components/StyleGuideView';
import { BarberAdminView } from '@/components/BarberAdminView';
import type { AppTab } from '@/lib/types';

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<AppTab>('agendar');

  return (
    <div className="min-h-screen bg-[#060708] text-zinc-100 flex flex-col">
      <TopNav activeTab={activeTab} onSelectTab={setActiveTab} />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-8 pt-6 md:pt-10 pb-20 md:pb-12">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeTab === 'agendar' && <BookingView onNavigateTab={setActiveTab} />}
            {activeTab === 'fila' && <QueueView />}
            {activeTab === 'guia' && <StyleGuideView />}
            {activeTab === 'barbeiro' && <BarberAdminView />}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="hidden md:block border-t border-white/8 py-6">
        <div className="max-w-7xl mx-auto px-8 flex items-center justify-between text-xs text-zinc-500">
          <span>Proximo — Agendamento &amp; Fila Online</span>
          <span>Atendimento padrão de Terça a Sábado</span>
        </div>
      </footer>
    </div>
  );
}

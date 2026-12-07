'use client';

import React, { useMemo, useState } from 'react';
import {
  CalendarOff,
  CalendarPlus,
  Check,
  Clock,
  LogIn,
  Megaphone,
  Plus,
  Scissors,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import { useFirebase } from './FirebaseProvider';
import {
  DAY_KEYS,
  formatCurrencyBrl,
  formatDateLongPt,
  toDateId,
  WEEKDAY_FULL_PT,
} from '@/lib/availability';
import {
  joinOnlineQueue,
  removeDateOverride,
  saveAvailabilityConfig,
  saveServiceItem,
  seedInitialShopData,
  updateAppointmentStatus,
  updateQueueTicketStatus,
  upsertDateOverride,
} from '@/lib/firestore-actions';
import { CATEGORY_LABELS_PT } from '@/lib/defaults';
import type { AvailabilityConfig, DateOverrideMode, ServiceCategory, ServiceItem } from '@/lib/types';

export function BarberAdminView() {
  const {
    user,
    isAdmin,
    isCatalogSeeded,
    allServicesAdmin,
    availability,
    overridesList,
    overridesMap,
    appointments,
    queueTickets,
    signInGoogle,
  } = useFirebase();

  const [localDraftConfig, setLocalDraftConfig] = useState<AvailabilityConfig | null>(null);
  const draftConfig = localDraftConfig ?? availability;
  const setDraftConfig = (
    updater: AvailabilityConfig | ((prev: AvailabilityConfig) => AvailabilityConfig)
  ) => {
    setLocalDraftConfig((prev) => {
      const current = prev ?? availability;
      return typeof updater === 'function' ? updater(current) : updater;
    });
  };
  const [savingConfig, setSavingConfig] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Date override form state
  const [overrideDate, setOverrideDate] = useState(toDateId(new Date()));
  const [overrideMode, setOverrideMode] = useState<DateOverrideMode>('blocked');
  const [overrideReason, setOverrideReason] = useState('');
  const [customOpen, setCustomOpen] = useState('09:00');
  const [customClose, setCustomClose] = useState('16:00');
  const [savingOverride, setSavingOverride] = useState(false);

  // Walk-in queue form
  const [walkInName, setWalkInName] = useState('');
  const [walkInServiceId, setWalkInServiceId] = useState('');

  // New service form
  const [newSrvName, setNewSrvName] = useState('');
  const [newSrvDesc, setNewSrvDesc] = useState('');
  const [newSrvCategory, setNewSrvCategory] = useState<ServiceCategory>('corte');
  const [newSrvPrice, setNewSrvPrice] = useState('45');
  const [newSrvDuration, setNewSrvDuration] = useState('30');

  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const activeQueue = useMemo(
    () => queueTickets.filter((t) => ['waiting', 'called', 'in_service'].includes(t.status)),
    [queueTickets]
  );

  const handleSeed = async () => {
    setFeedback(null);
    setSeeding(true);
    try {
      await seedInitialShopData();
      setFeedback({
        type: 'ok',
        text: 'Catálogo inicial (6 serviços) e escala padrão Terça–Sábado gravados no Firestore.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao inicializar dados.',
      });
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveWeeklyConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSavingConfig(true);
    try {
      await saveAvailabilityConfig(draftConfig);
      setLocalDraftConfig(null);
      setFeedback({ type: 'ok', text: 'Disponibilidade semanal e horários salvos.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao salvar configuração.',
      });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleSaveOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSavingOverride(true);
    try {
      await upsertDateOverride({
        date: overrideDate,
        mode: overrideMode,
        reason:
          overrideReason.trim() ||
          (overrideMode === 'blocked' ? 'Feriado / Dia bloqueado' : 'Abertura especial'),
        customOpenTime: customOpen,
        customCloseTime: customClose,
        existingOverride: overridesMap[overrideDate],
      });
      setOverrideReason('');
      setFeedback({
        type: 'ok',
        text:
          overrideMode === 'blocked'
            ? `Data ${overrideDate} bloqueada no calendário.`
            : `Exceção liberada para ${overrideDate} (${customOpen}–${customClose}).`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao salvar exceção de data.',
      });
    } finally {
      setSavingOverride(false);
    }
  };

  const handleCallNext = async () => {
    setFeedback(null);
    const nextWaiting = activeQueue.find((t) => t.status === 'waiting');
    if (!nextWaiting) {
      setFeedback({ type: 'err', text: 'Não há clientes aguardando na fila.' });
      return;
    }
    try {
      await updateQueueTicketStatus(nextWaiting, 'called');
      setFeedback({
        type: 'ok',
        text: `Senha ${nextWaiting.ticketCode} (${nextWaiting.clientAlias}) chamada.`,
      });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Erro ao chamar.' });
    }
  };

  const handleAddWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const srv =
      allServicesAdmin.find((s) => s.id === walkInServiceId) || allServicesAdmin[0];
    if (!srv || !walkInName.trim()) return;
    const ticketCode = `P-${String(activeQueue.length + 1).padStart(2, '0')}`;
    try {
      await joinOnlineQueue({
        service: srv,
        clientAlias: walkInName.trim(),
        ticketCode,
        isWalkIn: true,
      });
      setWalkInName('');
      setFeedback({ type: 'ok', text: `Cliente presencial adicionado com senha ${ticketCode}.` });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Erro na fila.' });
    }
  };

  const handleCreateService = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!newSrvName.trim()) return;
    const slug = newSrvName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 40);
    const id = `${slug || 'servico'}_${Date.now().toString().slice(-4)}`;

    const newItem: ServiceItem = {
      id,
      name: newSrvName.trim(),
      description: newSrvDesc.trim() || 'Serviço personalizado da barbearia.',
      category: newSrvCategory,
      priceBrl: Number(newSrvPrice) || 40,
      durationMinutes: Number(newSrvDuration) || 30,
      active: true,
      sortOrder: allServicesAdmin.length + 1,
    };

    try {
      await saveServiceItem(newItem);
      setNewSrvName('');
      setNewSrvDesc('');
      setFeedback({ type: 'ok', text: `Serviço "${newItem.name}" adicionado ao catálogo.` });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Erro ao salvar.' });
    }
  };

  if (!user) {
    return (
      <div className="bg-[#101312] border border-white/8 rounded-2xl p-8 max-w-xl mx-auto text-center space-y-4">
        <Scissors className="w-8 h-8 text-emerald-400 mx-auto" />
        <h1 className="font-display text-2xl font-bold text-white">Painel do Barbeiro</h1>
        <p className="text-sm text-zinc-400">
          Faça login com a conta Google administradora para liberar domingos ou segundas, bloquear
          feriados, chamar a fila online e gerenciar agendamentos.
        </p>
        <button
          type="button"
          onClick={signInGoogle}
          className="min-h-[48px] px-6 rounded-xl bg-emerald-400 text-[#04140B] font-semibold text-sm hover:bg-emerald-300 inline-flex items-center gap-2 cursor-pointer"
        >
          <LogIn className="w-4 h-4" />
          Entrar como Barbeiro (Google)
        </button>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="bg-[#101312] border border-white/8 rounded-2xl p-8 max-w-xl mx-auto space-y-4">
        <div className="flex items-center gap-3 text-amber-400">
          <ShieldAlert className="w-6 h-6 shrink-0" />
          <h1 className="font-display text-xl font-bold text-white">Acesso Restrito ao Barbeiro</h1>
        </div>
        <p className="text-sm text-zinc-400 leading-relaxed">
          Você está conectado como <strong className="text-zinc-200">{user.email}</strong>. Apenas a
          conta proprietária configurada nas regras de segurança pode alterar disponibilidade,
          feriados, serviços e fila de outros clientes.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-10 pb-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/8 pb-6">
        <div className="space-y-1">
          <h1 className="font-display text-2xl md:text-3xl font-bold text-white">
            Painel do Barbeiro — Gestão &amp; Disponibilidade
          </h1>
          <p className="text-sm text-zinc-400">
            Controle dias da semana, exceções para domingos/segundas, feriados, fila online e agenda.
          </p>
        </div>
        {!isCatalogSeeded && (
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeed}
            className="min-h-[44px] px-5 rounded-xl bg-emerald-400 text-[#04140B] font-semibold text-sm hover:bg-emerald-300 disabled:opacity-50 cursor-pointer shrink-0"
          >
            {seeding ? 'Ativando...' : 'Ativar Catálogo & Agenda no Banco'}
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`rounded-xl px-4 py-3 border text-sm ${
            feedback.type === 'ok'
              ? 'bg-emerald-950/50 border-emerald-400/30 text-emerald-300'
              : 'bg-red-950/50 border-red-400/30 text-red-300'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Row 1: Weekly Availability + Date Exceptions / Holiday Blocks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Weekly Schedule */}
        <form
          onSubmit={handleSaveWeeklyConfig}
          className="lg:col-span-6 bg-[#101312] border border-white/8 rounded-2xl p-6 space-y-5"
        >
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-emerald-400" />
              Escala Semanal Padrão
            </h2>
            <p className="text-xs text-zinc-400">
              Por padrão, Domingo e Segunda ficam fechados. Ative-os aqui se quiser abrir toda semana
              ou use as exceções por data ao lado.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {DAY_KEYS.map((key, idx) => {
              const isOpen = draftConfig[key];
              const isDefaultClosed = idx === 0 || idx === 1;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setDraftConfig((prev) => ({ ...prev, [key]: !prev[key] }))}
                  className={`min-h-[46px] px-3.5 py-2 rounded-xl border flex items-center justify-between gap-2 text-sm transition-colors cursor-pointer ${
                    isOpen
                      ? 'bg-[#121D17] border-emerald-400/60 text-white'
                      : 'bg-[#161B18] border-white/8 text-zinc-400'
                  }`}
                >
                  <span className="truncate">
                    {WEEKDAY_FULL_PT[idx]}
                    {isDefaultClosed ? ' (Padrão off)' : ''}
                  </span>
                  <span
                    className={`text-xs font-semibold shrink-0 ${
                      isOpen ? 'text-emerald-400' : 'text-zinc-500'
                    }`}
                  >
                    {isOpen ? 'Aberto' : 'Fechado'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="block text-xs text-zinc-400">Abertura</label>
              <input
                type="time"
                value={draftConfig.openTime}
                onChange={(e) => setDraftConfig((p) => ({ ...p, openTime: e.target.value }))}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#161B18] border border-white/10 font-mono-tabular text-sm text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs text-zinc-400">Fechamento</label>
              <input
                type="time"
                value={draftConfig.closeTime}
                onChange={(e) => setDraftConfig((p) => ({ ...p, closeTime: e.target.value }))}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#161B18] border border-white/10 font-mono-tabular text-sm text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs text-zinc-400">Almoço início</label>
              <input
                type="time"
                value={draftConfig.lunchStart}
                onChange={(e) => setDraftConfig((p) => ({ ...p, lunchStart: e.target.value }))}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#161B18] border border-white/10 font-mono-tabular text-sm text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs text-zinc-400">Almoço fim</label>
              <input
                type="time"
                value={draftConfig.lunchEnd}
                onChange={(e) => setDraftConfig((p) => ({ ...p, lunchEnd: e.target.value }))}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#161B18] border border-white/10 font-mono-tabular text-sm text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <label className="flex items-center gap-2.5 text-sm text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={draftConfig.hasLunchBreak}
                onChange={(e) =>
                  setDraftConfig((p) => ({ ...p, hasLunchBreak: e.target.checked }))
                }
                className="w-4 h-4 accent-emerald-400"
              />
              Bloquear intervalo de almoço
            </label>

            <label className="flex items-center gap-2.5 text-sm text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={draftConfig.queueOpen}
                onChange={(e) => setDraftConfig((p) => ({ ...p, queueOpen: e.target.checked }))}
                className="w-4 h-4 accent-emerald-400"
              />
              Fila online aberta
            </label>
          </div>

          <button
            type="submit"
            disabled={savingConfig}
            className="w-full min-h-[46px] rounded-xl bg-emerald-400 text-[#04140B] font-semibold text-sm hover:bg-emerald-300 disabled:opacity-50 cursor-pointer"
          >
            {savingConfig ? 'Salvando...' : 'Salvar Escala Semanal'}
          </button>
        </form>

        {/* Date Overrides: Open Sunday/Monday exception OR Block Holiday */}
        <div className="lg:col-span-6 bg-[#101312] border border-white/8 rounded-2xl p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-white flex items-center gap-2">
              <CalendarPlus className="w-5 h-5 text-emerald-400" />
              Exceções de Calendário (Feriados &amp; Dom/Seg)
            </h2>
            <p className="text-xs text-zinc-400">
              Libere um domingo ou segunda específico para atendimento extra, ou bloqueie qualquer
              dia da semana em caso de feriado ou folga.
            </p>
          </div>

          <form onSubmit={handleSaveOverride} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs text-zinc-400">Data específica</label>
                <input
                  type="date"
                  required
                  value={overrideDate}
                  onChange={(e) => setOverrideDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#161B18] border border-white/10 font-mono-tabular text-sm text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs text-zinc-400">Ação no calendário</label>
                <select
                  value={overrideMode}
                  onChange={(e) => setOverrideMode(e.target.value as DateOverrideMode)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#161B18] border border-white/10 text-sm text-white"
                >
                  <option value="blocked">Bloquear dia (Feriado / Folga)</option>
                  <option value="open_exception">Liberar dia (Abrir Dom/Seg)</option>
                </select>
              </div>
            </div>

            {overrideMode === 'open_exception' && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs text-zinc-400">Abertura especial</label>
                  <input
                    type="time"
                    value={customOpen}
                    onChange={(e) => setCustomOpen(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#161B18] border border-white/10 font-mono-tabular text-sm text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs text-zinc-400">Fechamento especial</label>
                  <input
                    type="time"
                    value={customClose}
                    onChange={(e) => setCustomClose(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#161B18] border border-white/10 font-mono-tabular text-sm text-white"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="block text-xs text-zinc-400">Motivo exibido aos clientes</label>
              <input
                type="text"
                maxLength={120}
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                placeholder={
                  overrideMode === 'blocked'
                    ? 'Ex: Feriado de Natal'
                    : 'Ex: Plantão especial de Domingo'
                }
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#161B18] border border-white/10 text-sm text-white placeholder:text-zinc-500"
              />
            </div>

            <button
              type="submit"
              disabled={savingOverride}
              className="w-full min-h-[46px] rounded-xl bg-[#161B18] border border-emerald-400/50 text-emerald-300 font-semibold text-sm hover:bg-emerald-400/10 cursor-pointer"
            >
              {savingOverride
                ? 'Aplicando...'
                : overrideMode === 'blocked'
                ? 'Bloquear Data no Calendário'
                : 'Liberar Data para Agendamento'}
            </button>
          </form>

          <div className="space-y-2 pt-2 border-t border-white/8">
            <p className="text-xs font-medium text-zinc-400">
              Exceções cadastradas ({overridesList.length})
            </p>
            {overridesList.length === 0 ? (
              <p className="text-xs text-zinc-500">Nenhuma data bloqueada ou liberada ainda.</p>
            ) : (
              <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                {overridesList.map((ov) => (
                  <div
                    key={ov.id}
                    className="px-3.5 py-2.5 rounded-xl bg-[#161B18] border border-white/8 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                        {ov.mode === 'blocked' ? (
                          <CalendarOff className="w-3.5 h-3.5 text-red-400 shrink-0" />
                        ) : (
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        )}
                        <span className="font-mono-tabular">{ov.date}</span>
                        <span className="text-zinc-400 font-normal truncate">
                          ({formatDateLongPt(ov.date)})
                        </span>
                      </p>
                      <p className="text-xs text-zinc-400 truncate">
                        {ov.mode === 'blocked' ? 'Bloqueado: ' : `Liberado ${ov.customOpenTime}–${ov.customCloseTime}: `}
                        {ov.reason}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeDateOverride(ov.id)}
                      className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-zinc-400 hover:text-red-400 cursor-pointer"
                      aria-label={`Remover exceção de ${ov.date}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 2: Queue Control + Appointments */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Queue Control */}
        <div className="lg:col-span-5 bg-[#101312] border border-white/8 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-semibold text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-400" />
              Controle da Fila
            </h2>
            <button
              type="button"
              onClick={handleCallNext}
              className="min-h-[40px] px-4 rounded-xl bg-emerald-400 text-[#04140B] font-semibold text-xs hover:bg-emerald-300 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Megaphone className="w-4 h-4" />
              Chamar próximo
            </button>
          </div>

          <form onSubmit={handleAddWalkIn} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={walkInName}
              onChange={(e) => setWalkInName(e.target.value)}
              placeholder="Cliente presencial (balcão)"
              className="sm:col-span-5 min-h-[42px] px-3 rounded-xl bg-[#161B18] border border-white/10 text-xs text-white"
            />
            <select
              value={walkInServiceId}
              onChange={(e) => setWalkInServiceId(e.target.value)}
              className="sm:col-span-5 min-h-[42px] px-3 rounded-xl bg-[#161B18] border border-white/10 text-xs text-white"
            >
              {allServicesAdmin.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="sm:col-span-2 min-h-[42px] rounded-xl bg-[#161B18] border border-emerald-400/40 text-emerald-300 text-xs font-semibold flex items-center justify-center cursor-pointer"
              title="Adicionar à fila"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>

          <div className="divide-y divide-white/8">
            {activeQueue.length === 0 ? (
              <p className="text-xs text-zinc-500 py-4">Nenhum cliente ativo na fila.</p>
            ) : (
              activeQueue.map((ticket) => (
                <div key={ticket.id} className="py-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      <span className="font-mono-tabular text-emerald-400 mr-2">
                        {ticket.ticketCode}
                      </span>
                      {ticket.clientAlias}
                    </p>
                    <p className="text-xs text-zinc-400">
                      {ticket.serviceName} · {ticket.status}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {ticket.status === 'called' && (
                      <button
                        type="button"
                        onClick={() => updateQueueTicketStatus(ticket, 'in_service')}
                        className="min-h-[34px] px-2.5 rounded-lg bg-emerald-400 text-[#04140B] text-xs font-semibold cursor-pointer"
                      >
                        Atender
                      </button>
                    )}
                    {ticket.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => updateQueueTicketStatus(ticket, 'completed')}
                        className="min-h-[34px] px-2.5 rounded-lg bg-[#161B18] border border-white/10 text-xs text-zinc-200 cursor-pointer"
                      >
                        Concluir
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => updateQueueTicketStatus(ticket, 'cancelled')}
                      className="min-h-[34px] px-2.5 rounded-lg bg-[#161B18] border border-white/10 text-xs text-red-300 cursor-pointer"
                    >
                      Remover
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Appointments List */}
        <div className="lg:col-span-7 bg-[#101312] border border-white/8 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-white">
              Agendamentos Recebidos
            </h2>
            <span className="font-mono-tabular text-xs text-zinc-400">
              {appointments.length} total
            </span>
          </div>

          {appointments.length === 0 ? (
            <p className="text-sm text-zinc-400 py-6">Nenhum agendamento encontrado ainda.</p>
          ) : (
            <div className="divide-y divide-white/8 max-h-[420px] overflow-y-auto pr-1">
              {appointments.map((appt) => (
                <div
                  key={appt.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-sm font-semibold text-white truncate">
                      <span className="font-mono-tabular text-emerald-400 mr-2">
                        {appt.date} {appt.time}
                      </span>
                      {appt.clientName}
                    </p>
                    <p className="text-xs text-zinc-400 truncate">
                      {appt.serviceName} · {appt.clientPhone} · Status: {appt.status}
                    </p>
                    {appt.notes && <p className="text-xs text-zinc-500 truncate">{appt.notes}</p>}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {appt.status === 'confirmed' && (
                      <button
                        type="button"
                        onClick={() => updateAppointmentStatus(appt, 'in_progress')}
                        className="min-h-[34px] px-3 rounded-lg bg-emerald-400 text-[#04140B] text-xs font-semibold cursor-pointer"
                      >
                        Iniciar
                      </button>
                    )}
                    {appt.status !== 'completed' && appt.status !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={() => updateAppointmentStatus(appt, 'completed')}
                        className="min-h-[34px] px-3 rounded-lg bg-[#161B18] border border-white/10 text-xs text-zinc-200 cursor-pointer"
                      >
                        Concluir
                      </button>
                    )}
                    {appt.status !== 'cancelled' && appt.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => updateAppointmentStatus(appt, 'cancelled')}
                        className="min-h-[34px] px-3 rounded-lg bg-[#161B18] border border-white/10 text-xs text-red-300 cursor-pointer"
                      >
                        Cancelar
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Row 3: Manage Services */}
      <div className="bg-[#101312] border border-white/8 rounded-2xl p-6 space-y-5">
        <h2 className="font-display text-xl font-semibold text-white">
          Catálogo de Cortes &amp; Serviços
        </h2>

        <form onSubmit={handleCreateService} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            type="text"
            required
            maxLength={60}
            value={newSrvName}
            onChange={(e) => setNewSrvName(e.target.value)}
            placeholder="Nome (ex: Navalhado + Pigmentação)"
            className="sm:col-span-3 min-h-[44px] px-3 rounded-xl bg-[#161B18] border border-white/10 text-sm text-white"
          />
          <input
            type="text"
            maxLength={200}
            value={newSrvDesc}
            onChange={(e) => setNewSrvDesc(e.target.value)}
            placeholder="Descrição curta"
            className="sm:col-span-3 min-h-[44px] px-3 rounded-xl bg-[#161B18] border border-white/10 text-sm text-white"
          />
          <select
            value={newSrvCategory}
            onChange={(e) => setNewSrvCategory(e.target.value as ServiceCategory)}
            className="sm:col-span-2 min-h-[44px] px-3 rounded-xl bg-[#161B18] border border-white/10 text-sm text-white"
          >
            {Object.entries(CATEGORY_LABELS_PT).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={0}
            max={5000}
            value={newSrvPrice}
            onChange={(e) => setNewSrvPrice(e.target.value)}
            placeholder="R$"
            className="sm:col-span-1 min-h-[44px] px-3 rounded-xl bg-[#161B18] border border-white/10 font-mono-tabular text-sm text-white"
          />
          <input
            type="number"
            min={5}
            max={360}
            step={5}
            value={newSrvDuration}
            onChange={(e) => setNewSrvDuration(e.target.value)}
            placeholder="Min"
            className="sm:col-span-1 min-h-[44px] px-3 rounded-xl bg-[#161B18] border border-white/10 font-mono-tabular text-sm text-white"
          />
          <button
            type="submit"
            className="sm:col-span-2 min-h-[44px] rounded-xl bg-emerald-400 text-[#04140B] font-semibold text-sm hover:bg-emerald-300 cursor-pointer"
          >
            Adicionar
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {allServicesAdmin.map((srv) => (
            <div
              key={srv.id}
              className="p-4 rounded-xl bg-[#161B18] border border-white/8 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">{srv.name}</p>
                <p className="text-xs text-zinc-400 font-mono-tabular">
                  {formatCurrencyBrl(srv.priceBrl)} · {srv.durationMinutes} min
                </p>
              </div>
              <button
                type="button"
                onClick={() => saveServiceItem({ ...srv, active: !srv.active })}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold border cursor-pointer shrink-0 ${
                  srv.active
                    ? 'bg-[#121D17] border-emerald-400/40 text-emerald-300'
                    : 'bg-[#0C0E0D] border-white/10 text-zinc-500'
                }`}
              >
                {srv.active ? 'Ativo' : 'Pausado'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

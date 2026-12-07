'use client';

import React, { useMemo, useState } from 'react';
import { Clock, Users, CheckCircle2, XCircle, LogIn, UserCheck } from 'lucide-react';
import { useFirebase } from './FirebaseProvider';
import { joinOnlineQueue, updateQueueTicketStatus, formatTimestampTime } from '@/lib/firestore-actions';
import { formatCurrencyBrl } from '@/lib/availability';
import type { QueueTicket, ServiceItem } from '@/lib/types';

export function QueueView() {
  const { user, services, availability, queueTickets, signInGoogle, isCatalogSeeded } = useFirebase();

  const [selectedServiceId, setSelectedServiceId] = useState<string>('');
  const [clientAlias, setClientAlias] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const selectedService: ServiceItem | undefined = useMemo(() => {
    if (selectedServiceId) {
      return services.find((s) => s.id === selectedServiceId) || services[0];
    }
    return services[0];
  }, [services, selectedServiceId]);

  const activeTickets = useMemo(
    () => queueTickets.filter((t) => ['waiting', 'called', 'in_service'].includes(t.status)),
    [queueTickets]
  );

  const servingNow = useMemo(
    () => activeTickets.filter((t) => t.status === 'in_service' || t.status === 'called'),
    [activeTickets]
  );

  const waitingList = useMemo(
    () => activeTickets.filter((t) => t.status === 'waiting'),
    [activeTickets]
  );

  const myActiveTicket = useMemo(() => {
    if (!user) return null;
    return activeTickets.find((t) => t.userId === user.uid) || null;
  }, [activeTickets, user]);

  const totalWaitMinutes = useMemo(() => {
    return waitingList.reduce((acc, t) => acc + (t.durationMinutes || 30), 0);
  }, [waitingList]);

  const handleJoinQueue = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!user) {
      await signInGoogle();
      return;
    }
    if (!selectedService) {
      setFeedback({ type: 'err', text: 'Selecione um tipo de corte antes de entrar na fila.' });
      return;
    }
    if (!availability.queueOpen) {
      setFeedback({ type: 'err', text: 'A fila online está pausada pelo barbeiro no momento.' });
      return;
    }
    if (!isCatalogSeeded) {
      setFeedback({
        type: 'err',
        text: 'O catálogo de serviços ainda precisa ser ativado pelo barbeiro no painel Barbeiro.',
      });
      return;
    }

    const alias = (clientAlias || user.displayName?.split(' ')[0] || '').trim();
    if (alias.length < 2) {
      setFeedback({ type: 'err', text: 'Informe seu nome ou apelido para ser chamado.' });
      return;
    }

    const nextNum = activeTickets.length + 1;
    const ticketCode = `F-${String(nextNum).padStart(2, '0')}`;

    setSubmitting(true);
    try {
      await joinOnlineQueue({
        service: selectedService,
        clientAlias: alias,
        ticketCode,
        isWalkIn: false,
      });
      setClientAlias('');
      setFeedback({ type: 'ok', text: `Você entrou na fila com a senha ${ticketCode}.` });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Não foi possível entrar na fila.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelTicket = async (ticket: QueueTicket) => {
    setFeedback(null);
    try {
      await updateQueueTicketStatus(ticket, 'cancelled');
      setFeedback({ type: 'ok', text: `Senha ${ticket.ticketCode} removida da fila.` });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao sair da fila.',
      });
    }
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Header & Live Metrics */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/8 pb-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl md:text-3xl font-bold text-white tracking-tight">
            Fila Online em Tempo Real
          </h1>
          <p className="text-sm text-zinc-400">
            Acompanhe quem está na cadeira e garanta sua senha sem esperar na barbearia.
          </p>
        </div>
        <div className="text-sm font-medium">
          {availability.queueOpen ? (
            <span className="text-emerald-400 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              Fila aberta para entradas
            </span>
          ) : (
            <span className="text-amber-400 flex items-center gap-2">
              <XCircle className="w-4 h-4" />
              Fila pausada pelo barbeiro
            </span>
          )}
        </div>
      </div>

      {/* 3 Metric Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#101312] border border-white/8 rounded-2xl p-5 space-y-1">
          <span className="text-xs text-zinc-400">Pessoas aguardando</span>
          <p className="font-mono-tabular text-3xl font-bold text-white">{waitingList.length}</p>
        </div>
        <div className="bg-[#101312] border border-white/8 rounded-2xl p-5 space-y-1">
          <span className="text-xs text-zinc-400">Espera estimada total</span>
          <p className="font-mono-tabular text-3xl font-bold text-emerald-400">
            {totalWaitMinutes} min
          </p>
        </div>
        <div className="bg-[#101312] border border-white/8 rounded-2xl p-5 space-y-1">
          <span className="text-xs text-zinc-400">Em chamada / cadeira</span>
          <p className="font-mono-tabular text-3xl font-bold text-white">{servingNow.length}</p>
        </div>
      </div>

      {/* Main 2-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Live Board */}
        <div className="lg:col-span-7 space-y-6">
          {/* Now Serving */}
          <div className="bg-[#101312] border border-white/8 rounded-2xl p-5 space-y-4">
            <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-emerald-400" />
              Na Cadeira &amp; Próxima Chamada
            </h2>

            {servingNow.length === 0 ? (
              <p className="text-sm text-zinc-400 py-4">
                Nenhum cliente na cadeira neste instante. A próxima senha será chamada em breve.
              </p>
            ) : (
              <div className="space-y-3">
                {servingNow.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="bg-[#121D17] border border-emerald-400/40 rounded-xl p-4 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="font-mono-tabular text-xl font-bold text-emerald-400 shrink-0">
                        {ticket.ticketCode}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-white truncate">{ticket.clientAlias}</p>
                        <p className="text-xs text-zinc-400 truncate">
                          {ticket.serviceName} · {ticket.durationMinutes} min
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-emerald-400 whitespace-nowrap shrink-0">
                      {ticket.status === 'called' ? 'Chamado agora' : 'Em atendimento'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Waiting Queue List */}
          <div className="bg-[#101312] border border-white/8 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-400" />
                Ordem de Espera
              </h2>
              <span className="font-mono-tabular text-xs text-zinc-400">
                {waitingList.length} na fila
              </span>
            </div>

            {waitingList.length === 0 ? (
              <div className="py-8 text-center space-y-1">
                <p className="text-sm text-zinc-300">Fila vazia no momento.</p>
                <p className="text-xs text-zinc-500">
                  Entre agora para ser atendido sem espera.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/8">
                {waitingList.map((ticket, index) => {
                  const estimatedAhead = waitingList
                    .slice(0, index)
                    .reduce((sum, prev) => sum + (prev.durationMinutes || 30), 0);
                  const isMine = user?.uid === ticket.userId;

                  return (
                    <div
                      key={ticket.id}
                      className="py-3.5 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <span className="font-mono-tabular text-sm font-semibold text-zinc-400 w-6 shrink-0">
                          {index + 1}º
                        </span>
                        <span className="font-mono-tabular text-base font-bold text-white shrink-0">
                          {ticket.ticketCode}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">
                            {ticket.clientAlias}
                            {isMine ? ' (Você)' : ''}
                          </p>
                          <p className="text-xs text-zinc-400 truncate">
                            {ticket.serviceName} · Entrada {formatTimestampTime(ticket.createdAt)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono-tabular text-xs text-zinc-400 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          ~{estimatedAhead}m
                        </span>
                        {isMine && (
                          <button
                            type="button"
                            onClick={() => handleCancelTicket(ticket)}
                            className="min-h-[36px] px-3 rounded-lg bg-[#161B18] border border-white/10 text-xs text-zinc-300 hover:text-red-400 hover:border-red-400/40 transition-colors cursor-pointer"
                          >
                            Sair
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Join Queue Form */}
        <div className="lg:col-span-5 bg-[#101312] border border-white/8 rounded-2xl p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-white">Pegar Senha Online</h2>
            <p className="text-xs text-zinc-400">
              Escolha o tipo de corte para calcular o tempo médio na fila.
            </p>
          </div>

          {myActiveTicket ? (
            <div className="bg-[#121D17] border border-emerald-400/50 rounded-xl p-5 space-y-3">
              <p className="text-xs font-medium text-emerald-400">Sua senha ativa</p>
              <div className="flex items-baseline justify-between">
                <span className="font-mono-tabular text-3xl font-bold text-white">
                  {myActiveTicket.ticketCode}
                </span>
                <span className="text-xs font-semibold text-emerald-300">
                  {myActiveTicket.status === 'waiting'
                    ? 'Aguardando chamada'
                    : myActiveTicket.status === 'called'
                    ? 'Sua vez! Dirija-se à cadeira'
                    : 'Em atendimento'}
                </span>
              </div>
              <p className="text-sm text-zinc-300">
                {myActiveTicket.serviceName} · {myActiveTicket.durationMinutes} min
              </p>
              {myActiveTicket.status !== 'in_service' && (
                <button
                  type="button"
                  onClick={() => handleCancelTicket(myActiveTicket)}
                  className="w-full min-h-[44px] rounded-xl bg-[#161B18] border border-white/10 text-sm font-medium text-zinc-200 hover:border-red-400/40 hover:text-red-300 transition-colors cursor-pointer"
                >
                  Sair da fila
                </button>
              )}
            </div>
          ) : (
            <form onSubmit={handleJoinQueue} className="space-y-4">
              <div className="space-y-2">
                <label className="block text-xs font-medium text-zinc-300">Tipo de serviço</label>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {services.map((srv) => {
                    const active = selectedService?.id === srv.id;
                    return (
                      <button
                        key={srv.id}
                        type="button"
                        onClick={() => setSelectedServiceId(srv.id)}
                        className={`w-full min-h-[48px] px-4 py-2.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#121D17] border-emerald-400 text-white'
                            : 'bg-[#161B18] border-white/8 text-zinc-300 hover:border-white/20'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{srv.name}</p>
                          <p className="text-xs text-zinc-400 font-mono-tabular">
                            {srv.durationMinutes} min
                          </p>
                        </div>
                        <span className="font-mono-tabular text-sm font-semibold text-emerald-400 shrink-0">
                          {formatCurrencyBrl(srv.priceBrl)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="queue-alias" className="block text-xs font-medium text-zinc-300">
                  Nome ou apelido para chamada
                </label>
                <input
                  id="queue-alias"
                  type="text"
                  maxLength={40}
                  value={clientAlias}
                  onChange={(e) => setClientAlias(e.target.value)}
                  placeholder={user?.displayName?.split(' ')[0] || 'Ex: Lucas M.'}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#161B18] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-emerald-400"
                />
              </div>

              {feedback && (
                <p
                  className={`text-xs rounded-xl px-3.5 py-2.5 border ${
                    feedback.type === 'ok'
                      ? 'bg-emerald-950/50 border-emerald-400/30 text-emerald-300'
                      : 'bg-red-950/50 border-red-400/30 text-red-300'
                  }`}
                >
                  {feedback.text}
                </p>
              )}

              {user ? (
                <button
                  type="submit"
                  disabled={submitting || !availability.queueOpen}
                  className="w-full min-h-[48px] px-5 rounded-xl bg-emerald-400 text-[#04140B] font-semibold text-sm hover:bg-emerald-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  {submitting ? 'Gerando senha...' : 'Entrar na Fila Online'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={signInGoogle}
                  className="w-full min-h-[48px] px-5 rounded-xl bg-emerald-400 text-[#04140B] font-semibold text-sm hover:bg-emerald-300 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Entrar com Google para pegar senha</span>
                </button>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

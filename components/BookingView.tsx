'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import {
  Calendar,
  Check,
  Clock,
  Lock,
  LogIn,
  Scissors,
  Unlock,
  X,
} from 'lucide-react';
import heroStudioImg from '@/src/assets/images/barber_hero_studio_1796615651592.jpg';
import fadeServiceImg from '@/src/assets/images/service_haircut_fade_1796615652228.jpg';
import beardServiceImg from '@/src/assets/images/service_beard_razor_1796615652571.jpg';
import { useFirebase } from './FirebaseProvider';
import { CATEGORY_LABELS_PT } from '@/lib/defaults';
import {
  evaluateDayAvailability,
  formatCurrencyBrl,
  formatDateLongPt,
  generateTimeSlotsForDay,
  getUpcomingDates,
} from '@/lib/availability';
import { createAppointmentWithSlot, updateAppointmentStatus } from '@/lib/firestore-actions';
import { PWAInstallButton } from './PWAInstallButton';
import type { AppTab, Appointment, ServiceCategory, ServiceItem } from '@/lib/types';

interface BookingViewProps {
  onNavigateTab: (tab: AppTab) => void;
}

const CATEGORY_FILTERS: Array<{ id: 'all' | ServiceCategory; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'corte', label: 'Corte' },
  { id: 'barba', label: 'Barba' },
  { id: 'combo', label: 'Combos' },
  { id: 'quimica', label: 'Pintura' },
  { id: 'acabamento', label: 'Acabamento' },
];

const STATUS_LABELS_PT: Record<Appointment['status'], string> = {
  confirmed: 'Confirmado',
  in_progress: 'Em atendimento',
  completed: 'Concluído',
  cancelled: 'Cancelado',
};

export function BookingView({ onNavigateTab }: BookingViewProps) {
  const {
    user,
    services,
    availability,
    overridesMap,
    bookedSlots,
    appointments,
    signInGoogle,
    isCatalogSeeded,
  } = useFirebase();

  const [categoryFilter, setCategoryFilter] = useState<'all' | ServiceCategory>('all');
  const [selectedServiceId, setSelectedServiceId] = useState<string>('');
  const [selectedDateId, setSelectedDateId] = useState<string>('');
  const [selectedTimeState, setSelectedTimeState] = useState<string>('');

  const [clientNameOverride, setClientNameOverride] = useState<string | null>(null);
  const [clientPhone, setClientPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const clientName = clientNameOverride ?? user?.displayName ?? '';

  const filteredServices = useMemo(() => {
    if (categoryFilter === 'all') return services;
    return services.filter((s) => s.category === categoryFilter);
  }, [services, categoryFilter]);

  const selectedService: ServiceItem | undefined = useMemo(() => {
    if (selectedServiceId) {
      return services.find((s) => s.id === selectedServiceId) || services[0];
    }
    return services[0];
  }, [services, selectedServiceId]);

  const upcomingDays = useMemo(() => {
    return getUpcomingDates(21).map((dateId) =>
      evaluateDayAvailability(dateId, availability, overridesMap)
    );
  }, [availability, overridesMap]);

  const selectedDayInfo = useMemo(() => {
    if (selectedDateId) {
      const explicit = upcomingDays.find((d) => d.dateId === selectedDateId);
      if (explicit) return explicit;
    }
    return upcomingDays.find((d) => d.isOpen) || upcomingDays[0];
  }, [upcomingDays, selectedDateId]);

  const slotsForSelectedDay = useMemo(() => {
    if (!selectedDayInfo || !selectedService) return [];
    const dayBooked = bookedSlots.filter((b) => b.date === selectedDayInfo.dateId);
    return generateTimeSlotsForDay(
      selectedDayInfo,
      availability,
      dayBooked,
      selectedService.durationMinutes
    );
  }, [selectedDayInfo, selectedService, bookedSlots, availability]);

  const selectedTime = useMemo(() => {
    if (!selectedTimeState) return '';
    return slotsForSelectedDay.some((s) => s.time === selectedTimeState && s.available)
      ? selectedTimeState
      : '';
  }, [slotsForSelectedDay, selectedTimeState]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!user) {
      await signInGoogle();
      return;
    }
    if (!isCatalogSeeded) {
      setFeedback({
        type: 'err',
        text: 'O barbeiro administrador precisa ativar o catálogo no painel Barbeiro antes do primeiro agendamento.',
      });
      return;
    }
    if (!selectedService || !selectedDayInfo?.isOpen || !selectedTime) {
      setFeedback({
        type: 'err',
        text: 'Selecione um serviço, um dia disponível e um horário livre.',
      });
      return;
    }

    setSubmitting(true);
    try {
      await createAppointmentWithSlot({
        service: selectedService,
        date: selectedDayInfo.dateId,
        time: selectedTime,
        clientName: clientName || user.displayName || 'Cliente',
        clientPhone,
        clientEmail: user.email || '',
        notes,
      });
      setFeedback({
        type: 'ok',
        text: `Agendamento confirmado para ${formatDateLongPt(selectedDayInfo.dateId)} às ${selectedTime}.`,
      });
      setSelectedTimeState('');
      setNotes('');
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Não foi possível concluir o agendamento.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelAppointment = async (appt: Appointment) => {
    setFeedback(null);
    try {
      await updateAppointmentStatus(appt, 'cancelled');
      setFeedback({
        type: 'ok',
        text: `Horário de ${appt.time} em ${formatDateLongPt(appt.date)} cancelado e liberado.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao cancelar agendamento.',
      });
    }
  };

  const myBookings = useMemo(() => {
    if (!user) return [];
    return appointments.filter((a) => a.userId === user.uid);
  }, [appointments, user]);

  return (
    <div className="space-y-12 pb-16">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        <div className="lg:col-span-7 bg-[#101312] border border-white/8 rounded-2xl p-6 md:p-10 flex flex-col justify-between gap-8">
          <div className="space-y-4">
            <p className="text-xs font-medium text-emerald-400">
              Terça a Sábado · {availability.openTime} às {availability.closeTime}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight leading-[1.1] text-balance">
              Corte preciso, horário reservado sem espera.
            </h1>
            <p className="text-sm md:text-base text-zinc-400 max-w-xl leading-relaxed">
              Escolha o tipo de corte, selecione o dia da semana disponível e reserve seu horário
              ou acompanhe a fila online em tempo real direto do celular.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <a
              href="#booking-flow"
              className="min-h-[48px] px-6 py-3 rounded-xl bg-emerald-400 text-[#04140B] font-semibold text-sm hover:bg-emerald-300 transition-colors inline-flex items-center justify-center whitespace-nowrap"
            >
              Escolher corte e horário
            </a>
            <button
              type="button"
              onClick={() => onNavigateTab('fila')}
              className="min-h-[48px] px-5 py-3 rounded-xl bg-[#161B18] border border-white/10 text-zinc-200 font-medium text-sm hover:border-emerald-400/40 hover:text-white transition-colors inline-flex items-center justify-center whitespace-nowrap cursor-pointer"
            >
              Ver fila online
            </button>
            <PWAInstallButton />
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-[340px] rounded-2xl overflow-hidden border border-white/8 bg-[#101312]">
          <Image
            src={heroStudioImg}
            alt="Interior da barbearia Proximo com cadeiras pretas e iluminação verde esmeralda"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 42vw"
            className="object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
          <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
            <div>
              <p className="font-display text-lg font-semibold text-white">Studio Dark &amp; Mint</p>
              <p className="text-xs text-zinc-300">
                Domingo e Segunda fechados por padrão · Sujeito a liberação
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Step 1: Service Catalog */}
      <section id="booking-flow" className="space-y-5 scroll-mt-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-white">
              01. Escolha o tipo de corte ou serviço
            </h2>
            <p className="text-sm text-zinc-400 mt-1">
              O tempo de duração do serviço ajusta automaticamente os horários livres na agenda.
            </p>
          </div>

          <div className="flex items-center gap-1.5 p-1 bg-[#101312] border border-white/8 rounded-xl overflow-x-auto max-w-full">
            {CATEGORY_FILTERS.map((cat) => {
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-400 text-[#04140B] font-semibold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredServices.map((srv) => {
            const isSelected = selectedService?.id === srv.id;
            const cardImage =
              srv.id === 'corte_simples'
                ? fadeServiceImg
                : srv.id === 'barba_apenas'
                ? beardServiceImg
                : null;

            return (
              <button
                key={srv.id}
                type="button"
                onClick={() => setSelectedServiceId(srv.id)}
                className={`text-left rounded-2xl border overflow-hidden transition-colors flex flex-col justify-between cursor-pointer ${
                  isSelected
                    ? 'bg-[#121D17] border-emerald-400'
                    : 'bg-[#101312] border-white/8 hover:border-white/25'
                }`}
              >
                {cardImage && (
                  <div className="relative w-full h-36 bg-[#161B18]">
                    <Image
                      src={cardImage}
                      alt={srv.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#101312] via-transparent to-transparent" />
                  </div>
                )}

                <div className="p-5 flex-1 flex flex-col justify-between gap-4 w-full">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-zinc-400">
                        {CATEGORY_LABELS_PT[srv.category]} ·{' '}
                        <span className="font-mono-tabular">{srv.durationMinutes} min</span>
                      </span>
                      {!cardImage && (
                        <Scissors
                          className={`w-4 h-4 shrink-0 ${
                            isSelected ? 'text-emerald-400' : 'text-zinc-500'
                          }`}
                        />
                      )}
                    </div>
                    <h3 className="font-display text-lg font-semibold text-white">{srv.name}</h3>
                    <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">
                      {srv.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-white/8 flex items-center justify-between w-full">
                    <span className="font-mono-tabular text-lg font-semibold text-white">
                      {formatCurrencyBrl(srv.priceBrl)}
                    </span>
                    <span
                      className={`text-xs font-semibold flex items-center gap-1 ${
                        isSelected ? 'text-emerald-400' : 'text-zinc-400'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-4 h-4" />
                          Selecionado
                        </>
                      ) : (
                        'Selecionar'
                      )}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Step 2 & 3: Day of Week & Time Slot Selection */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Day of Week Selector */}
          <div className="bg-[#101312] border border-white/8 rounded-2xl p-5 md:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-semibold text-white flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-emerald-400" />
                  02. Dia da semana e data
                </h2>
                <p className="text-xs text-zinc-400 mt-1">
                  Atendimento padrão de Terça a Sábado. Domingos, Segundas e Feriados só abrem se
                  liberados pelo barbeiro.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
              {upcomingDays.map((day) => {
                const isSelected = selectedDayInfo?.dateId === day.dateId;
                const isExceptionOpen = day.source === 'override_open';
                const isBlocked = day.source === 'override_blocked';

                return (
                  <button
                    key={day.dateId}
                    type="button"
                    onClick={() => {
                      setSelectedDateId(day.dateId);
                      setSelectedTimeState('');
                    }}
                    className={`min-h-[76px] p-2.5 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                      isSelected
                        ? day.isOpen
                          ? 'bg-emerald-400 border-emerald-400 text-[#04140B]'
                          : 'bg-[#1A1616] border-red-400/60 text-white'
                        : day.isOpen
                        ? 'bg-[#161B18] border-white/10 text-zinc-100 hover:border-emerald-400/50'
                        : 'bg-[#0B0D0C] border-white/5 text-zinc-500 hover:border-white/15'
                    }`}
                  >
                    <span className="text-[11px] font-medium">{day.weekdayShort}</span>
                    <span className="font-mono-tabular text-lg font-bold leading-tight">
                      {day.dayNumber}
                    </span>
                    <span className="text-[10px] leading-tight">
                      {isBlocked
                        ? 'Bloqueado'
                        : !day.isOpen
                        ? 'Fechado'
                        : isExceptionOpen
                        ? 'Liberado'
                        : day.monthShort}
                    </span>
                  </button>
                );
              })}
            </div>

            {selectedDayInfo && (
              <div
                className={`rounded-xl px-4 py-3 border text-xs flex items-center justify-between gap-3 ${
                  selectedDayInfo.isOpen
                    ? 'bg-[#121D17] border-emerald-400/30 text-emerald-300'
                    : 'bg-[#171212] border-red-400/30 text-red-300'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {selectedDayInfo.isOpen ? (
                    <Unlock className="w-4 h-4 shrink-0" />
                  ) : (
                    <Lock className="w-4 h-4 shrink-0" />
                  )}
                  <span className="truncate">
                    <strong>{formatDateLongPt(selectedDayInfo.dateId)}:</strong>{' '}
                    {selectedDayInfo.statusReason}
                  </span>
                </div>
                {selectedDayInfo.isOpen && (
                  <span className="font-mono-tabular shrink-0 text-emerald-400">
                    {selectedDayInfo.openTime}–{selectedDayInfo.closeTime}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Time Slot Selector */}
          <div className="bg-[#101312] border border-white/8 rounded-2xl p-5 md:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-emerald-400" />
                03. Horário de preferência
              </h2>
              {selectedDayInfo?.isOpen && (
                <span className="font-mono-tabular text-xs text-zinc-400">
                  {slotsForSelectedDay.filter((s) => s.available).length} livres
                </span>
              )}
            </div>

            {!selectedDayInfo?.isOpen ? (
              <div className="py-8 text-center space-y-1.5 border border-dashed border-white/10 rounded-xl">
                <p className="text-sm font-medium text-zinc-200">
                  Não há horários disponíveis neste dia
                </p>
                <p className="text-xs text-zinc-400">
                  {selectedDayInfo?.statusReason}. Selecione outro dia da semana aberto acima.
                </p>
              </div>
            ) : slotsForSelectedDay.length === 0 ? (
              <p className="text-sm text-zinc-400 py-6 text-center">
                Nenhum horário restante disponível para a data selecionada.
              </p>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                {slotsForSelectedDay.map((slot) => {
                  const active = selectedTime === slot.time;
                  return (
                    <button
                      key={slot.time}
                      type="button"
                      disabled={!slot.available}
                      onClick={() => setSelectedTimeState(slot.time)}
                      className={`min-h-[48px] px-2 py-2 rounded-xl border font-mono-tabular text-sm font-medium flex flex-col items-center justify-center transition-colors ${
                        !slot.available
                          ? 'bg-[#0B0D0C] border-white/5 text-zinc-600 cursor-not-allowed'
                          : active
                          ? 'bg-emerald-400 border-emerald-400 text-[#04140B] font-bold cursor-pointer'
                          : 'bg-[#161B18] border-white/10 text-zinc-100 hover:border-emerald-400/50 cursor-pointer'
                      }`}
                    >
                      <span>{slot.time}</span>
                      {!slot.available && (
                        <span className="text-[10px] font-sans text-zinc-600">
                          {slot.unavailableReason === 'ocupado'
                            ? 'Ocupado'
                            : slot.unavailableReason === 'intervalo'
                            ? 'Almoço'
                            : slot.unavailableReason === 'passado'
                            ? 'Encerrado'
                            : 'Curto'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Booking Confirmation Panel */}
        <div className="lg:col-span-5 bg-[#101312] border border-white/8 rounded-2xl p-6 space-y-5">
          <div className="space-y-1 border-b border-white/8 pb-4">
            <h2 className="font-display text-xl font-semibold text-white">Resumo da Reserva</h2>
            <p className="text-xs text-zinc-400">
              Confira os detalhes e preencha seus dados de contato.
            </p>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-zinc-400">Serviço</span>
              <span className="font-medium text-white">{selectedService?.name || '—'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-400">Data</span>
              <span className="font-medium text-white">
                {selectedDayInfo ? formatDateLongPt(selectedDayInfo.dateId) : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-400">Horário</span>
              <span className="font-mono-tabular font-semibold text-emerald-400">
                {selectedTime || 'Selecione um horário'}
              </span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-white/8">
              <span className="text-zinc-400">Valor estimado</span>
              <span className="font-mono-tabular text-lg font-bold text-white">
                {selectedService ? formatCurrencyBrl(selectedService.priceBrl) : '—'}
              </span>
            </div>
          </div>

          <form onSubmit={handleBook} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label htmlFor="client-name" className="block text-xs font-medium text-zinc-300">
                Nome completo
              </label>
              <input
                id="client-name"
                type="text"
                required
                maxLength={80}
                value={clientName}
                onChange={(e) => setClientNameOverride(e.target.value)}
                placeholder="Ex: João Pedro Silva"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#161B18] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="client-phone" className="block text-xs font-medium text-zinc-300">
                WhatsApp / Telefone
              </label>
              <input
                id="client-phone"
                type="tel"
                required
                maxLength={24}
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder="(11) 99999-9999"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#161B18] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="client-notes" className="block text-xs font-medium text-zinc-300">
                Observação (opcional)
              </label>
              <input
                id="client-notes"
                type="text"
                maxLength={240}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex: Degradê baixo, barba alinhada"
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
                disabled={submitting || !selectedDayInfo?.isOpen || !selectedTime}
                className="w-full min-h-[48px] px-5 rounded-xl bg-emerald-400 text-[#04140B] font-semibold text-sm hover:bg-emerald-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {submitting ? 'Confirmando...' : 'Confirmar Agendamento'}
              </button>
            ) : (
              <button
                type="button"
                onClick={signInGoogle}
                className="w-full min-h-[48px] px-5 rounded-xl bg-emerald-400 text-[#04140B] font-semibold text-sm hover:bg-emerald-300 flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Entrar com Google para agendar</span>
              </button>
            )}
          </form>
        </div>
      </section>

      {/* Client's Own Bookings */}
      {user && (
        <section className="bg-[#101312] border border-white/8 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-white">Meus Agendamentos</h2>
            <span className="font-mono-tabular text-xs text-zinc-400">
              {myBookings.length} registro(s)
            </span>
          </div>

          {myBookings.length === 0 ? (
            <p className="text-sm text-zinc-400">
              Você ainda não possui agendamentos registrados nesta conta.
            </p>
          ) : (
            <div className="divide-y divide-white/8">
              {myBookings.map((appt) => (
                <div
                  key={appt.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                      <span className="font-mono-tabular text-emerald-400 font-semibold">
                        {appt.date} · {appt.time}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{STATUS_LABELS_PT[appt.status]}</span>
                    </div>
                    <p className="text-sm font-semibold text-white">
                      {appt.serviceName} — {formatCurrencyBrl(appt.priceBrl)}
                    </p>
                    {appt.notes && <p className="text-xs text-zinc-400">{appt.notes}</p>}
                  </div>

                  {appt.status === 'confirmed' && (
                    <button
                      type="button"
                      onClick={() => handleCancelAppointment(appt)}
                      className="min-h-[40px] px-4 rounded-xl bg-[#161B18] border border-white/10 text-xs font-medium text-zinc-300 hover:border-red-400/40 hover:text-red-300 inline-flex items-center gap-1.5 self-start sm:self-center cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      Cancelar horário
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

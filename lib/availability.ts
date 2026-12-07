import type { AvailabilityConfig, BookedSlot, DateOverride } from './types';

export const DAY_KEYS: Array<keyof Pick<
  AvailabilityConfig,
  'sunOpen' | 'monOpen' | 'tueOpen' | 'wedOpen' | 'thuOpen' | 'friOpen' | 'satOpen'
>> = ['sunOpen', 'monOpen', 'tueOpen', 'wedOpen', 'thuOpen', 'friOpen', 'satOpen'];

export const WEEKDAY_SHORT_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;
export const WEEKDAY_FULL_PT = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
] as const;

export const MONTH_SHORT_PT = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
] as const;

export function toDateId(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateId(dateId: string): Date {
  const [y, m, d] = dateId.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function formatSlotId(dateId: string, time: string): string {
  return `${dateId}_${time.replace(':', '-')}`;
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

export function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatCurrencyBrl(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function formatDateLongPt(dateId: string): string {
  const date = parseDateId(dateId);
  const weekday = WEEKDAY_FULL_PT[date.getDay()];
  const day = date.getDate();
  const month = MONTH_SHORT_PT[date.getMonth()];
  return `${weekday}, ${day} de ${month}`;
}

export interface DayAvailabilityResult {
  dateId: string;
  dayOfWeek: number;
  weekdayShort: string;
  weekdayFull: string;
  dayNumber: number;
  monthShort: string;
  isOpen: boolean;
  statusReason: string;
  source: 'weekly_open' | 'weekly_closed' | 'override_blocked' | 'override_open';
  openTime: string;
  closeTime: string;
}

export function evaluateDayAvailability(
  dateId: string,
  config: AvailabilityConfig,
  overridesMap: Record<string, DateOverride>
): DayAvailabilityResult {
  const date = parseDateId(dateId);
  const dayOfWeek = date.getDay();
  const weekdayKey = DAY_KEYS[dayOfWeek];
  const weeklyOpen = config[weekdayKey];
  const override = overridesMap[dateId];

  const baseInfo = {
    dateId,
    dayOfWeek,
    weekdayShort: WEEKDAY_SHORT_PT[dayOfWeek],
    weekdayFull: WEEKDAY_FULL_PT[dayOfWeek],
    dayNumber: date.getDate(),
    monthShort: MONTH_SHORT_PT[date.getMonth()],
  };

  if (override) {
    if (override.mode === 'blocked') {
      return {
        ...baseInfo,
        isOpen: false,
        statusReason: override.reason || 'Dia bloqueado pelo barbeiro',
        source: 'override_blocked',
        openTime: config.openTime,
        closeTime: config.closeTime,
      };
    }

    return {
      ...baseInfo,
      isOpen: true,
      statusReason: override.reason || 'Exceção liberada pelo barbeiro',
      source: 'override_open',
      openTime: override.customOpenTime || config.openTime,
      closeTime: override.customCloseTime || config.closeTime,
    };
  }

  if (!weeklyOpen) {
    const defaultClosedNote =
      dayOfWeek === 0 || dayOfWeek === 1
        ? 'Fechado por padrão (Domingo/Segunda)'
        : 'Fechado na escala semanal';
    return {
      ...baseInfo,
      isOpen: false,
      statusReason: defaultClosedNote,
      source: 'weekly_closed',
      openTime: config.openTime,
      closeTime: config.closeTime,
    };
  }

  return {
    ...baseInfo,
    isOpen: true,
    statusReason: 'Expediente normal',
    source: 'weekly_open',
    openTime: config.openTime,
    closeTime: config.closeTime,
  };
}

export interface TimeSlotOption {
  time: string;
  slotId: string;
  available: boolean;
  unavailableReason?: 'ocupado' | 'intervalo' | 'passado' | 'duracao';
}

export function generateTimeSlotsForDay(
  dayInfo: DayAvailabilityResult,
  config: AvailabilityConfig,
  bookedSlotsForDay: BookedSlot[],
  serviceDurationMinutes: number,
  nowDate: Date = new Date()
): TimeSlotOption[] {
  if (!dayInfo.isOpen) return [];

  const startMin = timeToMinutes(dayInfo.openTime);
  const endMin = timeToMinutes(dayInfo.closeTime);
  const interval = config.slotIntervalMinutes || 30;
  const lunchStartMin = config.hasLunchBreak ? timeToMinutes(config.lunchStart) : -1;
  const lunchEndMin = config.hasLunchBreak ? timeToMinutes(config.lunchEnd) : -1;

  if (endMin <= startMin) return [];

  const todayId = toDateId(nowDate);
  const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();

  // Build occupied intervals from active bookedSlots
  const occupiedRanges = bookedSlotsForDay
    .filter((s) => s.status === 'active')
    .map((s) => {
      const sStart = timeToMinutes(s.time);
      const sDur = Math.max(s.durationMinutes || interval, interval);
      return { start: sStart, end: sStart + sDur };
    });

  const slots: TimeSlotOption[] = [];

  for (let current = startMin; current + interval <= endMin; current += interval) {
    const timeStr = minutesToTime(current);
    const slotId = formatSlotId(dayInfo.dateId, timeStr);
    const serviceEnd = current + serviceDurationMinutes;

    // Past check for today (require at least 10 min lead time)
    if (dayInfo.dateId === todayId && current <= nowMinutes + 10) {
      slots.push({ time: timeStr, slotId, available: false, unavailableReason: 'passado' });
      continue;
    }

    // Lunch break overlap check
    if (
      config.hasLunchBreak &&
      lunchEndMin > lunchStartMin &&
      current < lunchEndMin &&
      serviceEnd > lunchStartMin
    ) {
      slots.push({ time: timeStr, slotId, available: false, unavailableReason: 'intervalo' });
      continue;
    }

    // Exceeds closing time check
    if (serviceEnd > endMin) {
      slots.push({ time: timeStr, slotId, available: false, unavailableReason: 'duracao' });
      continue;
    }

    // Check overlap with existing bookings
    const hasCollision = occupiedRanges.some(
      (range) => current < range.end && serviceEnd > range.start
    );

    if (hasCollision) {
      slots.push({ time: timeStr, slotId, available: false, unavailableReason: 'ocupado' });
      continue;
    }

    slots.push({ time: timeStr, slotId, available: true });
  }

  return slots;
}

export function getUpcomingDates(daysCount: number = 21, fromDate: Date = new Date()): string[] {
  const result: string[] = [];
  const base = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate(), 12, 0, 0, 0);
  for (let i = 0; i < daysCount; i++) {
    const next = new Date(base);
    next.setDate(base.getDate() + i);
    result.push(toDateId(next));
  }
  return result;
}

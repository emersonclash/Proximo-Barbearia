import type { Timestamp } from 'firebase/firestore';

export type ServiceCategory = 'corte' | 'barba' | 'combo' | 'quimica' | 'acabamento';

export type AppointmentStatus = 'confirmed' | 'in_progress' | 'completed' | 'cancelled';

export type QueueStatus = 'waiting' | 'called' | 'in_service' | 'completed' | 'cancelled';

export type DateOverrideMode = 'blocked' | 'open_exception';

export const SCHEMA_LIMITS = {
  SERVICE_NAME_MIN: 2,
  SERVICE_NAME_MAX: 60,
  SERVICE_DESC_MIN: 2,
  SERVICE_DESC_MAX: 200,
  REASON_MIN: 1,
  REASON_MAX: 120,
  CLIENT_NAME_MIN: 2,
  CLIENT_NAME_MAX: 80,
  CLIENT_PHONE_MIN: 8,
  CLIENT_PHONE_MAX: 24,
  CLIENT_EMAIL_MAX: 120,
  CLIENT_ALIAS_MIN: 2,
  CLIENT_ALIAS_MAX: 40,
  NOTES_MAX: 240,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  DATE_PATTERN: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  TIME_PATTERN: /^([01][0-9]|2[0-3]):[0-5][0-9]$/,
} as const;

export interface ServiceItem {
  id: string;
  name: string;
  description: string;
  category: ServiceCategory;
  priceBrl: number;
  durationMinutes: number;
  active: boolean;
  sortOrder: number;
  updatedAt?: Timestamp | null;
}

export interface AvailabilityConfig {
  sunOpen: boolean;
  monOpen: boolean;
  tueOpen: boolean;
  wedOpen: boolean;
  thuOpen: boolean;
  friOpen: boolean;
  satOpen: boolean;
  openTime: string;
  closeTime: string;
  hasLunchBreak: boolean;
  lunchStart: string;
  lunchEnd: string;
  slotIntervalMinutes: 15 | 20 | 30 | 45 | 60;
  queueOpen: boolean;
  updatedBy?: string;
  updatedAt?: Timestamp | null;
}

export interface DateOverride {
  id: string;
  date: string;
  mode: DateOverrideMode;
  reason: string;
  customOpenTime: string;
  customCloseTime: string;
  createdBy?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Appointment {
  id: string;
  userId: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  serviceId: string;
  serviceName: string;
  priceBrl: number;
  durationMinutes: number;
  date: string;
  time: string;
  slotId: string;
  notes: string;
  status: AppointmentStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface BookedSlot {
  id: string;
  date: string;
  time: string;
  appointmentId: string;
  userId: string;
  durationMinutes: number;
  status: 'active';
  createdAt?: Timestamp | null;
}

export interface QueueTicket {
  id: string;
  ticketCode: string;
  clientAlias: string;
  userId: string;
  serviceId: string;
  serviceName: string;
  durationMinutes: number;
  status: QueueStatus;
  isWalkIn: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type AppTab = 'agendar' | 'fila' | 'guia' | 'barbeiro';

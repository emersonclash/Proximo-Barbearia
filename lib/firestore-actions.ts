import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from './firebase';
import { DEFAULT_AVAILABILITY_CONFIG, DEFAULT_SERVICES } from './defaults';
import { formatSlotId } from './availability';
import {
  SCHEMA_LIMITS,
  type Appointment,
  type AvailabilityConfig,
  type DateOverride,
  type QueueStatus,
  type QueueTicket,
  type ServiceItem,
} from './types';

function clampStr(value: string, max: number): string {
  return value.trim().slice(0, max);
}

export async function seedInitialShopData(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Faça login como administrador para inicializar o banco.');

  const batch = writeBatch(db);

  const availRef = doc(db, 'shopConfig', 'availability');
  batch.set(availRef, {
    ...DEFAULT_AVAILABILITY_CONFIG,
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  });

  for (const service of DEFAULT_SERVICES) {
    const ref = doc(db, 'services', service.id);
    batch.set(ref, {
      name: clampStr(service.name, SCHEMA_LIMITS.SERVICE_NAME_MAX),
      description: clampStr(service.description, SCHEMA_LIMITS.SERVICE_DESC_MAX),
      category: service.category,
      priceBrl: service.priceBrl,
      durationMinutes: service.durationMinutes,
      active: service.active,
      sortOrder: service.sortOrder,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'shopConfig/availability');
  }
}

export async function saveAvailabilityConfig(config: AvailabilityConfig): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Usuário não autenticado.');

  const path = 'shopConfig/availability';
  try {
    await setDoc(doc(db, 'shopConfig', 'availability'), {
      sunOpen: Boolean(config.sunOpen),
      monOpen: Boolean(config.monOpen),
      tueOpen: Boolean(config.tueOpen),
      wedOpen: Boolean(config.wedOpen),
      thuOpen: Boolean(config.thuOpen),
      friOpen: Boolean(config.friOpen),
      satOpen: Boolean(config.satOpen),
      openTime: config.openTime,
      closeTime: config.closeTime,
      hasLunchBreak: Boolean(config.hasLunchBreak),
      lunchStart: config.lunchStart,
      lunchEnd: config.lunchEnd,
      slotIntervalMinutes: config.slotIntervalMinutes,
      queueOpen: Boolean(config.queueOpen),
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertDateOverride(params: {
  date: string;
  mode: DateOverride['mode'];
  reason: string;
  customOpenTime: string;
  customCloseTime: string;
  existingOverride?: DateOverride | null;
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Usuário não autenticado.');

  const cleanReason = clampStr(params.reason, SCHEMA_LIMITS.REASON_MAX);
  if (cleanReason.length < SCHEMA_LIMITS.REASON_MIN) {
    throw new Error('Informe um motivo para a exceção ou bloqueio.');
  }

  const path = `dateOverrides/${params.date}`;
  try {
    const existing = params.existingOverride;
    await setDoc(doc(db, 'dateOverrides', params.date), {
      date: params.date,
      mode: params.mode,
      reason: cleanReason,
      customOpenTime: params.customOpenTime,
      customCloseTime: params.customCloseTime,
      createdBy: existing?.createdBy || uid,
      createdAt: existing?.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeDateOverride(dateId: string): Promise<void> {
  const path = `dateOverrides/${dateId}`;
  try {
    await deleteDoc(doc(db, 'dateOverrides', dateId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveServiceItem(service: ServiceItem): Promise<void> {
  const cleanName = clampStr(service.name, SCHEMA_LIMITS.SERVICE_NAME_MAX);
  const cleanDesc = clampStr(service.description, SCHEMA_LIMITS.SERVICE_DESC_MAX);
  if (cleanName.length < SCHEMA_LIMITS.SERVICE_NAME_MIN) {
    throw new Error('Nome do serviço muito curto.');
  }
  const path = `services/${service.id}`;
  try {
    await setDoc(doc(db, 'services', service.id), {
      name: cleanName,
      description: cleanDesc.length >= 2 ? cleanDesc : 'Serviço de barbearia.',
      category: service.category,
      priceBrl: Math.max(0, Math.min(5000, Number(service.priceBrl) || 0)),
      durationMinutes: Math.max(5, Math.min(360, Number(service.durationMinutes) || 30)),
      active: Boolean(service.active),
      sortOrder: Math.max(0, Math.min(1000, Number(service.sortOrder) || 1)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createAppointmentWithSlot(params: {
  service: ServiceItem;
  date: string;
  time: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  notes: string;
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Faça login com Google para confirmar seu agendamento.');

  const cleanName = clampStr(params.clientName, SCHEMA_LIMITS.CLIENT_NAME_MAX);
  const cleanPhone = clampStr(params.clientPhone, SCHEMA_LIMITS.CLIENT_PHONE_MAX);
  const cleanEmail = clampStr(params.clientEmail, SCHEMA_LIMITS.CLIENT_EMAIL_MAX);
  const cleanNotes = clampStr(params.notes, SCHEMA_LIMITS.NOTES_MAX);

  if (cleanName.length < SCHEMA_LIMITS.CLIENT_NAME_MIN) {
    throw new Error('Informe seu nome completo.');
  }
  if (cleanPhone.length < SCHEMA_LIMITS.CLIENT_PHONE_MIN) {
    throw new Error('Informe um telefone/WhatsApp válido com DDD.');
  }

  const slotId = formatSlotId(params.date, params.time);
  const appointmentRef = doc(collection(db, 'appointments'));
  const slotRef = doc(db, 'bookedSlots', slotId);

  const batch = writeBatch(db);
  batch.set(appointmentRef, {
    userId: uid,
    clientName: cleanName,
    clientPhone: cleanPhone,
    clientEmail: cleanEmail,
    serviceId: params.service.id,
    serviceName: clampStr(params.service.name, SCHEMA_LIMITS.SERVICE_NAME_MAX),
    priceBrl: params.service.priceBrl,
    durationMinutes: params.service.durationMinutes,
    date: params.date,
    time: params.time,
    slotId,
    notes: cleanNotes,
    status: 'confirmed',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(slotRef, {
    date: params.date,
    time: params.time,
    appointmentId: appointmentRef.id,
    userId: uid,
    durationMinutes: params.service.durationMinutes,
    status: 'active',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return appointmentRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `appointments/${appointmentRef.id}`);
  }
}

export async function updateAppointmentStatus(
  appointment: Appointment,
  newStatus: Appointment['status']
): Promise<void> {
  const path = `appointments/${appointment.id}`;
  const batch = writeBatch(db);

  batch.update(doc(db, 'appointments', appointment.id), {
    status: newStatus,
    updatedAt: serverTimestamp(),
  });

  if (newStatus === 'cancelled') {
    batch.delete(doc(db, 'bookedSlots', appointment.slotId));
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function joinOnlineQueue(params: {
  service: ServiceItem;
  clientAlias: string;
  ticketCode: string;
  isWalkIn?: boolean;
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Faça login com Google para entrar na fila online.');

  const cleanAlias = clampStr(params.clientAlias, SCHEMA_LIMITS.CLIENT_ALIAS_MAX);
  if (cleanAlias.length < SCHEMA_LIMITS.CLIENT_ALIAS_MIN) {
    throw new Error('Informe seu nome ou apelido para chamada na fila.');
  }

  const ref = doc(collection(db, 'queueTickets'));
  const path = `queueTickets/${ref.id}`;

  try {
    await setDoc(ref, {
      ticketCode: clampStr(params.ticketCode, 12),
      clientAlias: cleanAlias,
      userId: uid,
      serviceId: params.service.id,
      serviceName: clampStr(params.service.name, SCHEMA_LIMITS.SERVICE_NAME_MAX),
      durationMinutes: params.service.durationMinutes,
      status: 'waiting',
      isWalkIn: Boolean(params.isWalkIn),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateQueueTicketStatus(
  ticket: QueueTicket,
  newStatus: QueueStatus
): Promise<void> {
  const path = `queueTickets/${ticket.id}`;
  try {
    await updateDoc(doc(db, 'queueTickets', ticket.id), {
      status: newStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function formatTimestampTime(ts?: Timestamp | null): string {
  if (!ts) return '--:--';
  const date = ts.toDate();
  return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

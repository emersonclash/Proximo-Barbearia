'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  PRIMARY_ADMIN_EMAIL,
  testConnection,
} from '@/lib/firebase';
import { DEFAULT_AVAILABILITY_CONFIG, DEFAULT_SERVICES } from '@/lib/defaults';
import type {
  Appointment,
  AvailabilityConfig,
  BookedSlot,
  DateOverride,
  QueueTicket,
  ServiceItem,
} from '@/lib/types';

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  isCatalogSeeded: boolean;
  services: ServiceItem[];
  allServicesAdmin: ServiceItem[];
  availability: AvailabilityConfig;
  overridesMap: Record<string, DateOverride>;
  overridesList: DateOverride[];
  bookedSlots: BookedSlot[];
  appointments: Appointment[];
  queueTickets: QueueTicket[];
  signInGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  authError: string | null;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [hasAdminDoc, setHasAdminDoc] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [servicesFromDb, setServicesFromDb] = useState<ServiceItem[]>([]);
  const [hasCheckedServices, setHasCheckedServices] = useState(false);
  const [availability, setAvailability] = useState<AvailabilityConfig>(DEFAULT_AVAILABILITY_CONFIG);
  const [overridesList, setOverridesList] = useState<DateOverride[]>([]);
  const [bookedSlots, setBookedSlots] = useState<BookedSlot[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [queueTickets, setQueueTickets] = useState<QueueTicket[]>([]);

  const isAdmin = useMemo(() => {
    if (!user || !user.emailVerified) return false;
    return user.email === PRIMARY_ADMIN_EMAIL || hasAdminDoc;
  }, [user, hasAdminDoc]);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setHasAdminDoc(false);
        setAppointments([]);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Check optional /admins/{uid} document when user changes
  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;
    getDoc(doc(db, 'admins', user.uid))
      .then((snap) => {
        if (active) setHasAdminDoc(snap.exists());
      })
      .catch(() => {
        if (active) setHasAdminDoc(false);
      });
    return () => {
      active = false;
    };
  }, [authReady, user]);

  // Public non-PII subscriptions: services, shopConfig/availability, dateOverrides, bookedSlots, active queueTickets
  useEffect(() => {
    const servicesQuery = isAdmin
      ? query(collection(db, 'services'), limit(30))
      : query(
          collection(db, 'services'),
          where('active', '==', true),
          limit(30)
        );

    const unsubServices = onSnapshot(
      servicesQuery,
      (snap) => {
        const items: ServiceItem[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              name: data.name,
              description: data.description,
              category: data.category,
              priceBrl: data.priceBrl,
              durationMinutes: data.durationMinutes,
              active: data.active,
              sortOrder: data.sortOrder,
              updatedAt: data.updatedAt ?? null,
            };
          })
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
        setServicesFromDb(items);
        setHasCheckedServices(true);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'services');
      }
    );

    const unsubAvail = onSnapshot(
      doc(db, 'shopConfig', 'availability'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setAvailability({
            sunOpen: Boolean(data.sunOpen),
            monOpen: Boolean(data.monOpen),
            tueOpen: Boolean(data.tueOpen),
            wedOpen: Boolean(data.wedOpen),
            thuOpen: Boolean(data.thuOpen),
            friOpen: Boolean(data.friOpen),
            satOpen: Boolean(data.satOpen),
            openTime: data.openTime || '09:00',
            closeTime: data.closeTime || '19:00',
            hasLunchBreak: Boolean(data.hasLunchBreak),
            lunchStart: data.lunchStart || '12:00',
            lunchEnd: data.lunchEnd || '13:00',
            slotIntervalMinutes: data.slotIntervalMinutes || 30,
            queueOpen: data.queueOpen !== undefined ? Boolean(data.queueOpen) : true,
            updatedBy: data.updatedBy,
            updatedAt: data.updatedAt ?? null,
          });
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'shopConfig/availability');
      }
    );

    const overridesQuery = query(
      collection(db, 'dateOverrides'),
      where('mode', 'in', ['blocked', 'open_exception']),
      limit(120)
    );
    const unsubOverrides = onSnapshot(
      overridesQuery,
      (snap) => {
        const list: DateOverride[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              date: data.date,
              mode: data.mode,
              reason: data.reason,
              customOpenTime: data.customOpenTime,
              customCloseTime: data.customCloseTime,
              createdBy: data.createdBy,
              createdAt: data.createdAt ?? null,
              updatedAt: data.updatedAt ?? null,
            };
          })
          .sort((a, b) => a.date.localeCompare(b.date));
        setOverridesList(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'dateOverrides');
      }
    );

    const slotsQuery = query(
      collection(db, 'bookedSlots'),
      where('status', '==', 'active'),
      limit(200)
    );
    const unsubSlots = onSnapshot(
      slotsQuery,
      (snap) => {
        const list: BookedSlot[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            date: data.date,
            time: data.time,
            appointmentId: data.appointmentId,
            userId: data.userId,
            durationMinutes: data.durationMinutes,
            status: data.status,
            createdAt: data.createdAt ?? null,
          };
        });
        setBookedSlots(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'bookedSlots');
      }
    );

    return () => {
      unsubServices();
      unsubAvail();
      unsubOverrides();
      unsubSlots();
    };
  }, [isAdmin]);

  // Queue tickets subscription: active board publicly OR full board for admin
  useEffect(() => {
    const queueQuery = isAdmin
      ? query(collection(db, 'queueTickets'), orderBy('createdAt', 'asc'), limit(80))
      : query(
          collection(db, 'queueTickets'),
          where('status', 'in', ['waiting', 'called', 'in_service']),
          limit(50)
        );

    const unsubQueue = onSnapshot(
      queueQuery,
      (snap) => {
        const list: QueueTicket[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ticketCode: data.ticketCode,
              clientAlias: data.clientAlias,
              userId: data.userId,
              serviceId: data.serviceId,
              serviceName: data.serviceName,
              durationMinutes: data.durationMinutes,
              status: data.status,
              isWalkIn: Boolean(data.isWalkIn),
              createdAt: data.createdAt ?? null,
              updatedAt: data.updatedAt ?? null,
            };
          })
          .sort((a, b) => {
            const aMs = a.createdAt ? a.createdAt.toMillis() : 0;
            const bMs = b.createdAt ? b.createdAt.toMillis() : 0;
            return aMs - bMs;
          });
        setQueueTickets(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'queueTickets');
      }
    );

    return unsubQueue;
  }, [isAdmin]);

  // Appointments subscription: strictly authenticated user's own bookings or admin's full view
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      return;
    }

    const apptsQuery = isAdmin
      ? query(collection(db, 'appointments'), limit(120))
      : query(
          collection(db, 'appointments'),
          where('userId', '==', user.uid),
          limit(50)
        );

    const unsubAppts = onSnapshot(
      apptsQuery,
      (snap) => {
        const list: Appointment[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: data.userId,
              clientName: data.clientName,
              clientPhone: data.clientPhone,
              clientEmail: data.clientEmail,
              serviceId: data.serviceId,
              serviceName: data.serviceName,
              priceBrl: data.priceBrl,
              durationMinutes: data.durationMinutes,
              date: data.date,
              time: data.time,
              slotId: data.slotId,
              notes: data.notes,
              status: data.status,
              createdAt: data.createdAt ?? null,
              updatedAt: data.updatedAt ?? null,
            };
          })
          .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
        setAppointments(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'appointments');
      }
    );

    return unsubAppts;
  }, [authReady, user, isAdmin]);

  const signInGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Falha ao entrar com Google.';
      setAuthError(msg);
    }
  };

  const signOutUser = async () => {
    setAuthError(null);
    await signOut(auth);
  };

  const overridesMap = useMemo(() => {
    const map: Record<string, DateOverride> = {};
    for (const item of overridesList) {
      map[item.date] = item;
    }
    return map;
  }, [overridesList]);

  const isCatalogSeeded = hasCheckedServices && servicesFromDb.length > 0;
  const activeServices = useMemo(() => {
    if (servicesFromDb.length > 0) {
      return servicesFromDb.filter((s) => s.active);
    }
    return DEFAULT_SERVICES;
  }, [servicesFromDb]);

  const allServicesAdmin = useMemo(() => {
    return servicesFromDb.length > 0 ? servicesFromDb : DEFAULT_SERVICES;
  }, [servicesFromDb]);

  const value: FirebaseContextValue = {
    user,
    authReady,
    isAdmin,
    isCatalogSeeded,
    services: activeServices,
    allServicesAdmin,
    availability,
    overridesMap,
    overridesList,
    bookedSlots,
    appointments,
    queueTickets,
    signInGoogle,
    signOutUser,
    authError,
  };

  return <FirebaseContext.Provider value={value}>{children}</FirebaseContext.Provider>;
}

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) throw new Error('useFirebase deve ser usado dentro de FirebaseProvider.');
  return ctx;
}

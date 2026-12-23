import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  Unsubscribe,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  FirestoreOperationType,
  buildFirestoreErrorInfo,
  firebaseAuth,
  firestoreDb,
} from '../config/firebase';
import { Booking, BookingStatus, CustomerSummary, Service, ServiceInput, User } from '../types';

const SERVICES_COL = 'services';
const USERS_COL = 'users';
const BOOKINGS_COL = 'bookings';

function logAndThrow(
  err: unknown,
  op: FirestoreOperationType,
  path: string
): never {
  const info = buildFirestoreErrorInfo(err, op, path);
  console.warn('[FirestoreError]', JSON.stringify(info));
  throw new Error(info.error);
}

export function isFirebaseSignedIn(): boolean {
  return !!firebaseAuth.currentUser;
}

export function isFirebaseAdmin(): boolean {
  const u = firebaseAuth.currentUser;
  return !!u && u.email === ADMIN_EMAIL && u.emailVerified === true;
}

export async function syncUserProfileToCloud(user: User): Promise<void> {
  const fbUser = firebaseAuth.currentUser;
  if (!fbUser) return;
  const path = `${USERS_COL}/${fbUser.uid}`;
  try {
    await setDoc(
      doc(firestoreDb, USERS_COL, fbUser.uid),
      {
        uid: fbUser.uid,
        name: user.name.slice(0, 80),
        mobile: (user.mobile || '').slice(0, 20),
        email: (fbUser.email || user.email || '').slice(0, 254),
        role: isFirebaseAdmin() ? 'admin' : 'customer',
        defaultAddress: (user.defaultAddress || '').slice(0, 400),
        createdAt: user.createdAt || new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (err) {
    logAndThrow(err, FirestoreOperationType.WRITE, path);
  }
}

export async function fetchCloudServices(): Promise<Service[]> {
  if (!firebaseAuth.currentUser) return [];
  try {
    const q = query(collection(firestoreDb, SERVICES_COL), orderBy('sortOrder', 'asc'));
    const snap = await getDocs(q);
    return snap.docs.map((d, idx) => {
      const data = d.data();
      return {
        id: Number(data.numericId ?? idx + 1),
        slug: String(data.slug ?? d.id),
        name: String(data.name ?? ''),
        description: String(data.description ?? ''),
        icon: String(data.icon ?? 'car-wash'),
        durationMins: Number(data.durationMins ?? 30),
        priceHatchback: Number(data.priceHatchback ?? 0),
        priceSedan: Number(data.priceSedan ?? 0),
        priceSuv: Number(data.priceSuv ?? 0),
        isActive: Boolean(data.isActive),
        sortOrder: Number(data.sortOrder ?? idx + 1),
        updatedAt: String(data.updatedAt ?? new Date().toISOString()),
      };
    });
  } catch (err) {
    logAndThrow(err, FirestoreOperationType.LIST, SERVICES_COL);
  }
}

export function subscribeCloudServices(
  onUpdate: (services: Service[]) => void,
  onError?: (msg: string) => void
): Unsubscribe {
  if (!firebaseAuth.currentUser) return () => {};
  const q = query(collection(firestoreDb, SERVICES_COL), orderBy('sortOrder', 'asc'));
  return onSnapshot(
    q,
    (snap) => {
      const list: Service[] = snap.docs.map((d, idx) => {
        const data = d.data();
        return {
          id: Number(data.numericId ?? idx + 1),
          slug: String(data.slug ?? d.id),
          name: String(data.name ?? ''),
          description: String(data.description ?? ''),
          icon: String(data.icon ?? 'car-wash'),
          durationMins: Number(data.durationMins ?? 30),
          priceHatchback: Number(data.priceHatchback ?? 0),
          priceSedan: Number(data.priceSedan ?? 0),
          priceSuv: Number(data.priceSuv ?? 0),
          isActive: Boolean(data.isActive),
          sortOrder: Number(data.sortOrder ?? idx + 1),
          updatedAt: String(data.updatedAt ?? new Date().toISOString()),
        };
      });
      onUpdate(list);
    },
    (err) => {
      const info = buildFirestoreErrorInfo(err, FirestoreOperationType.LIST, SERVICES_COL);
      onError?.(info.error);
    }
  );
}

export async function saveServiceToCloud(
  slug: string,
  input: ServiceInput,
  sortOrder = 1
): Promise<void> {
  if (!isFirebaseAdmin()) return;
  const path = `${SERVICES_COL}/${slug}`;
  try {
    await setDoc(doc(firestoreDb, SERVICES_COL, slug), {
      slug: slug.slice(0, 100),
      name: input.name.trim().slice(0, 100),
      description: input.description.trim().slice(0, 500),
      icon: (input.icon || 'car-wash').slice(0, 60),
      durationMins: Math.round(input.durationMins),
      priceHatchback: Math.round(input.priceHatchback),
      priceSedan: Math.round(input.priceSedan),
      priceSuv: Math.round(input.priceSuv),
      isActive: input.isActive !== false,
      sortOrder,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    logAndThrow(err, FirestoreOperationType.WRITE, path);
  }
}

export async function createBookingInCloud(booking: Booking): Promise<void> {
  const fbUser = firebaseAuth.currentUser;
  if (!fbUser) return;
  const path = `${BOOKINGS_COL}/${booking.bookingCode}`;
  try {
    await setDoc(doc(firestoreDb, BOOKINGS_COL, booking.bookingCode), {
      bookingCode: booking.bookingCode,
      customerId: fbUser.uid,
      customerName: booking.customerName.slice(0, 80),
      customerMobile: booking.customerMobile.slice(0, 20),
      address: booking.address.slice(0, 400),
      vehicleType: booking.vehicleType,
      vehicleModel: (booking.vehicleModel || '').slice(0, 80),
      scheduledDate: booking.scheduledDate,
      scheduledTime: booking.scheduledTime,
      status: 'Pending',
      notes: (booking.notes || '').slice(0, 400),
      adminNote: '',
      totalPrice: booking.totalPrice,
      totalDurationMins: booking.totalDurationMins,
      items: booking.items.map((item) => ({
        serviceId: item.serviceId ?? 0,
        serviceName: item.serviceName,
        unitPrice: item.unitPrice,
        durationMins: item.durationMins,
      })),
      createdAt: booking.createdAt,
      updatedAt: booking.updatedAt,
    });
  } catch (err) {
    logAndThrow(err, FirestoreOperationType.CREATE, path);
  }
}

export async function updateBookingStatusInCloud(
  bookingCode: string,
  status: BookingStatus,
  adminNote?: string
): Promise<void> {
  if (!isFirebaseAdmin()) return;
  const path = `${BOOKINGS_COL}/${bookingCode}`;
  try {
    const payload: Record<string, string> = {
      status,
      updatedAt: new Date().toISOString(),
    };
    if (typeof adminNote === 'string') {
      payload.adminNote = adminNote.trim().slice(0, 400);
    }
    await updateDoc(doc(firestoreDb, BOOKINGS_COL, bookingCode), payload);
  } catch (err) {
    logAndThrow(err, FirestoreOperationType.UPDATE, path);
  }
}

export async function cancelBookingInCloud(bookingCode: string): Promise<void> {
  if (!firebaseAuth.currentUser) return;
  const path = `${BOOKINGS_COL}/${bookingCode}`;
  try {
    await updateDoc(doc(firestoreDb, BOOKINGS_COL, bookingCode), {
      status: 'Cancelled',
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    logAndThrow(err, FirestoreOperationType.UPDATE, path);
  }
}

export function subscribeCustomerCloudBookings(
  onUpdate: (bookings: Booking[]) => void,
  onError?: (msg: string) => void
): Unsubscribe {
  const fbUser = firebaseAuth.currentUser;
  if (!fbUser) return () => {};
  const q = query(
    collection(firestoreDb, BOOKINGS_COL),
    where('customerId', '==', fbUser.uid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d, idx) => mapCloudBooking(d.data(), idx));
      onUpdate(list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    },
    (err) => {
      const info = buildFirestoreErrorInfo(err, FirestoreOperationType.LIST, BOOKINGS_COL);
      onError?.(info.error);
    }
  );
}

export function subscribeAllCloudBookings(
  onUpdate: (bookings: Booking[]) => void,
  onError?: (msg: string) => void
): Unsubscribe {
  if (!isFirebaseAdmin()) return () => {};
  return onSnapshot(
    collection(firestoreDb, BOOKINGS_COL),
    (snap) => {
      const list = snap.docs.map((d, idx) => mapCloudBooking(d.data(), idx));
      onUpdate(list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    },
    (err) => {
      const info = buildFirestoreErrorInfo(err, FirestoreOperationType.LIST, BOOKINGS_COL);
      onError?.(info.error);
    }
  );
}

export async function fetchAllCloudCustomers(): Promise<CustomerSummary[]> {
  if (!isFirebaseAdmin()) return [];
  try {
    const snap = await getDocs(collection(firestoreDb, USERS_COL));
    return snap.docs
      .map((d, idx) => ({ id: idx + 1, data: d.data() }))
      .filter(({ data }) => data.role === 'customer')
      .map(({ id, data }) => ({
        id,
        name: String(data.name ?? ''),
        mobile: String(data.mobile ?? ''),
        email: data.email ? String(data.email) : null,
        defaultAddress: String(data.defaultAddress ?? ''),
        createdAt: String(data.createdAt ?? ''),
        totalBookings: 0,
        completedBookings: 0,
        totalSpend: 0,
        lastBookingDate: null,
      }));
  } catch (err) {
    logAndThrow(err, FirestoreOperationType.LIST, USERS_COL);
  }
}

function mapCloudBooking(data: Record<string, unknown>, fallbackId: number): Booking {
  const rawItems = Array.isArray(data.items) ? data.items : [];
  return {
    id: fallbackId + 1,
    bookingCode: String(data.bookingCode ?? ''),
    customerId: fallbackId + 1,
    customerName: String(data.customerName ?? ''),
    customerMobile: String(data.customerMobile ?? ''),
    address: String(data.address ?? ''),
    vehicleType: (data.vehicleType as Booking['vehicleType']) ?? 'Sedan',
    vehicleModel: String(data.vehicleModel ?? ''),
    scheduledDate: String(data.scheduledDate ?? ''),
    scheduledTime: String(data.scheduledTime ?? ''),
    status: (data.status as BookingStatus) ?? 'Pending',
    notes: String(data.notes ?? ''),
    adminNote: String(data.adminNote ?? ''),
    totalPrice: Number(data.totalPrice ?? 0),
    totalDurationMins: Number(data.totalDurationMins ?? 30),
    createdAt: String(data.createdAt ?? ''),
    updatedAt: String(data.updatedAt ?? ''),
    items: rawItems.map((it: Record<string, unknown>, idx: number) => ({
      id: idx + 1,
      bookingId: fallbackId + 1,
      serviceId: Number(it.serviceId ?? 0) || null,
      serviceName: String(it.serviceName ?? ''),
      unitPrice: Number(it.unitPrice ?? 0),
      durationMins: Number(it.durationMins ?? 0),
    })),
  };
}

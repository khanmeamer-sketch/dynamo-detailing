import {
  collection,
  doc,
  getDoc,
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
import {
  Booking,
  BookingItem,
  BookingStatus,
  CreateBookingInput,
  CustomerSummary,
  DashboardStats,
  Service,
  ServiceInput,
  User,
  VehicleType,
  getServicePrice,
} from '../types';
import { normalizeMobile } from '../utils/validation';

const SERVICES_COL = 'services';
const USERS_COL = 'users';
const BOOKINGS_COL = 'bookings';

export const DEFAULT_SERVICES: Service[] = [
  {
    id: 'exterior-car-wash',
    slug: 'exterior-car-wash',
    name: 'Exterior Car Wash',
    description:
      'pH-neutral snow foam wash, microfiber hand dry & glass wipe for a showroom shine.',
    icon: 'car-wash',
    durationMins: 35,
    priceHatchback: 349,
    priceSedan: 449,
    priceSuv: 549,
    isActive: true,
    sortOrder: 1,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'interior-dust-cleaning',
    slug: 'interior-dust-cleaning',
    name: 'Interior Dust Cleaning',
    description:
      'Deep vacuuming of seats, carpets, mats & cabin crevices to remove dust and debris.',
    icon: 'vacuum',
    durationMins: 25,
    priceHatchback: 249,
    priceSedan: 329,
    priceSuv: 399,
    isActive: true,
    sortOrder: 2,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'dashboard-cleaning',
    slug: 'dashboard-cleaning',
    name: 'Dashboard Cleaning',
    description:
      'Careful cleaning & UV-safe matte dressing for dashboard, console & door trims.',
    icon: 'speedometer',
    durationMins: 20,
    priceHatchback: 199,
    priceSedan: 249,
    priceSuv: 299,
    isActive: true,
    sortOrder: 3,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'ac-vent-cleaning',
    slug: 'ac-vent-cleaning',
    name: 'AC Vent Cleaning',
    description:
      'Soft-brush detailing and gentle sanitization of all cabin AC vents and louvers.',
    icon: 'air-conditioner',
    durationMins: 20,
    priceHatchback: 229,
    priceSedan: 279,
    priceSuv: 349,
    isActive: true,
    sortOrder: 4,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'door-jamb-cleaning',
    slug: 'door-jamb-cleaning',
    name: 'Door Jamb Cleaning',
    description:
      'Degreasing and spotless wipe-down of door edges, hinges, sills & boot channels.',
    icon: 'car-door',
    durationMins: 15,
    priceHatchback: 179,
    priceSedan: 229,
    priceSuv: 279,
    isActive: true,
    sortOrder: 5,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'hand-wax-protection',
    slug: 'hand-wax-protection',
    name: 'Hand Wax Protection',
    description:
      'Premium carnauba hand wax coat delivering deep gloss and hydrophobic protection.',
    icon: 'shimmer',
    durationMins: 40,
    priceHatchback: 499,
    priceSedan: 649,
    priceSuv: 799,
    isActive: true,
    sortOrder: 6,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'tyre-dressing',
    slug: 'tyre-dressing',
    name: 'Tyre Dressing',
    description:
      'Wheel rim rinse and rich satin-black UV tyre dressing that resists sling.',
    icon: 'tire',
    durationMins: 15,
    priceHatchback: 149,
    priceSedan: 179,
    priceSuv: 219,
    isActive: true,
    sortOrder: 7,
    updatedAt: new Date().toISOString(),
  },
];

function throwFirestoreError(
  err: unknown,
  op: FirestoreOperationType,
  path: string
): never {
  const info = buildFirestoreErrorInfo(err, op, path);
  console.error('Firestore Error:', JSON.stringify(info));
  throw new Error(JSON.stringify(info));
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function isCurrentUserAdmin(): boolean {
  const u = firebaseAuth.currentUser;
  return !!u && u.email === ADMIN_EMAIL && u.emailVerified === true;
}

function mapServiceDoc(id: string, data: Record<string, unknown>): Service {
  return {
    id,
    slug: String(data.slug ?? id),
    name: String(data.name ?? ''),
    description: String(data.description ?? ''),
    icon: String(data.icon ?? 'car-wash'),
    durationMins: Number(data.durationMins ?? 30),
    priceHatchback: Number(data.priceHatchback ?? 0),
    priceSedan: Number(data.priceSedan ?? 0),
    priceSuv: Number(data.priceSuv ?? 0),
    isActive: Boolean(data.isActive),
    sortOrder: Number(data.sortOrder ?? 1),
    updatedAt: String(data.updatedAt ?? new Date().toISOString()),
  };
}

function mapBookingDoc(id: string, data: Record<string, unknown>): Booking {
  const rawItems = Array.isArray(data.items) ? data.items : [];
  const items: BookingItem[] = rawItems.map(
    (item: Record<string, unknown>, idx: number) => ({
      id: `${id}-${idx}`,
      bookingId: id,
      serviceId: item.serviceId ? String(item.serviceId) : null,
      serviceName: String(item.serviceName ?? ''),
      unitPrice: Number(item.unitPrice ?? 0),
      durationMins: Number(item.durationMins ?? 0),
    })
  );

  return {
    id,
    bookingCode: String(data.bookingCode ?? id),
    customerId: String(data.customerId ?? ''),
    customerName: String(data.customerName ?? ''),
    customerMobile: String(data.customerMobile ?? ''),
    address: String(data.address ?? ''),
    vehicleType: (data.vehicleType as VehicleType) ?? 'Sedan',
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
    items,
  };
}

function mapUserDoc(uid: string, data: Record<string, unknown>): User {
  return {
    id: uid,
    name: String(data.name ?? 'Customer'),
    mobile: String(data.mobile ?? ''),
    email: data.email ? String(data.email) : null,
    role: data.role === 'admin' ? 'admin' : 'customer',
    defaultAddress: String(data.defaultAddress ?? ''),
    createdAt: String(data.createdAt ?? new Date().toISOString()),
  };
}

// ============================================================================
// Users (Firestore)
// ============================================================================

const ensureUserInFlight = new Map<string, Promise<User | null>>();

export async function ensureUserProfile(initial?: {
  name?: string;
  mobile?: string;
}): Promise<User | null> {
  const fbUser = firebaseAuth.currentUser;
  if (!fbUser) return null;

  const existingPromise = ensureUserInFlight.get(fbUser.uid);
  if (existingPromise) {
    const profile = await existingPromise;
    if (profile && initial && (initial.name || initial.mobile)) {
      return updateUserProfile(fbUser.uid, {
        name: initial.name || profile.name,
        mobile: initial.mobile ?? profile.mobile,
        defaultAddress: profile.defaultAddress,
      });
    }
    return profile;
  }

  const ref = doc(firestoreDb, USERS_COL, fbUser.uid);
  const path = `${USERS_COL}/${fbUser.uid}`;
  const task = (async (): Promise<User | null> => {
    try {
      const snap = await getDoc(ref);
      const admin = isCurrentUserAdmin();
      if (snap.exists()) {
        const existing = mapUserDoc(fbUser.uid, snap.data() as Record<string, unknown>);
        return { ...existing, role: admin ? 'admin' : existing.role };
      }

      const phoneDigits = initial?.mobile
        ? normalizeMobile(initial.mobile)
        : fbUser.phoneNumber
        ? normalizeMobile(fbUser.phoneNumber)
        : '';
      const defaultName =
        initial?.name?.trim() ||
        fbUser.displayName ||
        fbUser.email?.split('@')[0] ||
        (phoneDigits ? `Customer ${phoneDigits.slice(-4)}` : 'Customer');

      const created: User = {
        id: fbUser.uid,
        name: defaultName.slice(0, 80),
        mobile: phoneDigits.slice(0, 20),
        email: (fbUser.email || '').slice(0, 254),
        role: admin ? 'admin' : 'customer',
        defaultAddress: '',
        createdAt: new Date().toISOString(),
      };

      await setDoc(ref, {
        uid: fbUser.uid,
        name: created.name,
        mobile: created.mobile,
        email: created.email || '',
        role: created.role,
        defaultAddress: '',
        createdAt: created.createdAt,
      });

      return created;
    } catch (err) {
      throwFirestoreError(err, FirestoreOperationType.WRITE, path);
    } finally {
      ensureUserInFlight.delete(fbUser.uid);
    }
  })();

  ensureUserInFlight.set(fbUser.uid, task);
  return task;
}

export async function updateUserProfile(
  userId: string,
  updates: { name: string; defaultAddress: string; mobile?: string }
): Promise<User> {
  const fbUser = firebaseAuth.currentUser;
  if (!fbUser) throw new Error('Please sign in first.');
  const path = `${USERS_COL}/${userId}`;
  const ref = doc(firestoreDb, USERS_COL, userId);

  try {
    const payload: Record<string, string> = {
      name: updates.name.trim().slice(0, 80),
      defaultAddress: updates.defaultAddress.trim().slice(0, 400),
    };
    if (typeof updates.mobile === 'string') {
      payload.mobile = normalizeMobile(updates.mobile).slice(0, 20);
    }
    await updateDoc(ref, payload);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error('Profile not found.');
    return mapUserDoc(userId, snap.data() as Record<string, unknown>);
  } catch (err) {
    throwFirestoreError(err, FirestoreOperationType.UPDATE, path);
  }
}

// ============================================================================
// Services & Pricing (Firestore + Default Catalog before Sign-In)
// ============================================================================

export async function seedDefaultServicesIfNeeded(): Promise<void> {
  if (!isCurrentUserAdmin()) return;
  try {
    const snap = await getDocs(collection(firestoreDb, SERVICES_COL));
    if (!snap.empty) return;
    const now = new Date().toISOString();
    for (const svc of DEFAULT_SERVICES) {
      await setDoc(doc(firestoreDb, SERVICES_COL, svc.slug), {
        slug: svc.slug,
        name: svc.name,
        description: svc.description,
        icon: svc.icon,
        durationMins: svc.durationMins,
        priceHatchback: svc.priceHatchback,
        priceSedan: svc.priceSedan,
        priceSuv: svc.priceSuv,
        isActive: svc.isActive,
        sortOrder: svc.sortOrder,
        updatedAt: now,
      });
    }
  } catch (err) {
    console.warn('Service seed skipped:', err);
  }
}

export async function getServices(includeInactive = false): Promise<Service[]> {
  if (!firebaseAuth.currentUser) {
    return includeInactive
      ? DEFAULT_SERVICES
      : DEFAULT_SERVICES.filter((s) => s.isActive);
  }

  try {
    const q = query(collection(firestoreDb, SERVICES_COL), orderBy('sortOrder', 'asc'));
    const snap = await getDocs(q);
    if (snap.empty) {
      return includeInactive
        ? DEFAULT_SERVICES
        : DEFAULT_SERVICES.filter((s) => s.isActive);
    }
    const list = snap.docs.map((d) =>
      mapServiceDoc(d.id, d.data() as Record<string, unknown>)
    );
    return includeInactive ? list : list.filter((s) => s.isActive);
  } catch (err) {
    console.warn('Falling back to default services:', err);
    return includeInactive
      ? DEFAULT_SERVICES
      : DEFAULT_SERVICES.filter((s) => s.isActive);
  }
}

export function subscribeServices(
  includeInactive: boolean,
  onUpdate: (services: Service[]) => void
): Unsubscribe {
  if (!firebaseAuth.currentUser) {
    onUpdate(
      includeInactive
        ? DEFAULT_SERVICES
        : DEFAULT_SERVICES.filter((s) => s.isActive)
    );
    return () => {};
  }

  const q = query(collection(firestoreDb, SERVICES_COL), orderBy('sortOrder', 'asc'));
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        onUpdate(
          includeInactive
            ? DEFAULT_SERVICES
            : DEFAULT_SERVICES.filter((s) => s.isActive)
        );
        return;
      }
      const list = snap.docs.map((d) =>
        mapServiceDoc(d.id, d.data() as Record<string, unknown>)
      );
      onUpdate(includeInactive ? list : list.filter((s) => s.isActive));
    },
    (err) => {
      console.warn('Services subscription error:', err);
    }
  );
}

export async function createService(input: ServiceInput): Promise<Service> {
  if (!isCurrentUserAdmin()) {
    throw new Error('Only the administrator can add services.');
  }
  const now = new Date().toISOString();
  const baseSlug = slugify(input.name) || 'service';
  const slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
  const path = `${SERVICES_COL}/${slug}`;

  try {
    const existing = await getDocs(collection(firestoreDb, SERVICES_COL));
    const sortOrder = existing.size + 1;

    const payload = {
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
      updatedAt: now,
    };

    await setDoc(doc(firestoreDb, SERVICES_COL, slug), payload);
    return { id: slug, ...payload };
  } catch (err) {
    throwFirestoreError(err, FirestoreOperationType.CREATE, path);
  }
}

export async function updateService(id: string, input: ServiceInput): Promise<Service> {
  if (!isCurrentUserAdmin()) {
    throw new Error('Only the administrator can update services and prices.');
  }
  const path = `${SERVICES_COL}/${id}`;
  const ref = doc(firestoreDb, SERVICES_COL, id);
  const now = new Date().toISOString();

  try {
    const snap = await getDoc(ref);
    const sortOrder = snap.exists()
      ? Number((snap.data() as Record<string, unknown>).sortOrder ?? 1)
      : 1;

    const payload = {
      slug: id.slice(0, 100),
      name: input.name.trim().slice(0, 100),
      description: input.description.trim().slice(0, 500),
      icon: (input.icon || 'car-wash').slice(0, 60),
      durationMins: Math.round(input.durationMins),
      priceHatchback: Math.round(input.priceHatchback),
      priceSedan: Math.round(input.priceSedan),
      priceSuv: Math.round(input.priceSuv),
      isActive: input.isActive !== false,
      sortOrder,
      updatedAt: now,
    };

    await setDoc(ref, payload);
    return { id, ...payload };
  } catch (err) {
    throwFirestoreError(err, FirestoreOperationType.UPDATE, path);
  }
}

export async function toggleServiceActive(id: string, isActive: boolean): Promise<void> {
  if (!isCurrentUserAdmin()) {
    throw new Error('Only the administrator can toggle services.');
  }
  const path = `${SERVICES_COL}/${id}`;
  const ref = doc(firestoreDb, SERVICES_COL, id);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const def = DEFAULT_SERVICES.find((s) => s.id === id);
      if (def) {
        await setDoc(ref, { ...def, isActive, updatedAt: new Date().toISOString() });
        return;
      }
    }
    await updateDoc(ref, { isActive, updatedAt: new Date().toISOString() });
  } catch (err) {
    throwFirestoreError(err, FirestoreOperationType.UPDATE, path);
  }
}

// ============================================================================
// Bookings (Live Cloud Firestore)
// ============================================================================

export async function createBooking(input: CreateBookingInput): Promise<Booking> {
  const fbUser = firebaseAuth.currentUser;
  if (!fbUser) {
    throw new Error('Please sign in with Google to confirm your booking.');
  }
  if (input.serviceIds.length === 0) {
    throw new Error('Please select at least one detailing service.');
  }

  const allServices = await getServices(false);
  const selected = allServices.filter((s) => input.serviceIds.includes(s.id));
  if (selected.length === 0) {
    throw new Error('Selected services are not available. Please refresh.');
  }

  const totalPrice = selected.reduce(
    (sum, svc) => sum + getServicePrice(svc, input.vehicleType),
    0
  );
  const totalDurationMins = selected.reduce((sum, svc) => sum + svc.durationMins, 0);
  const now = new Date().toISOString();
  const year = new Date().getFullYear();
  const shortRand = Math.random().toString(36).slice(2, 6).toUpperCase();
  const bookingCode = `DD-${year}-${shortRand}`;
  const path = `${BOOKINGS_COL}/${bookingCode}`;
  const cleanMobile = normalizeMobile(input.customerMobile);

  const items = selected.map((svc) => ({
    serviceId: svc.id,
    serviceName: svc.name,
    unitPrice: getServicePrice(svc, input.vehicleType),
    durationMins: svc.durationMins,
  }));

  const docPayload = {
    bookingCode,
    customerId: fbUser.uid,
    customerName: input.customerName.trim().slice(0, 80),
    customerMobile: cleanMobile.slice(0, 20),
    address: input.address.trim().slice(0, 400),
    vehicleType: input.vehicleType,
    vehicleModel: input.vehicleModel.trim().slice(0, 80),
    scheduledDate: input.scheduledDate,
    scheduledTime: input.scheduledTime,
    status: 'Pending' as BookingStatus,
    notes: input.notes.trim().slice(0, 400),
    adminNote: '',
    totalPrice,
    totalDurationMins,
    items,
    createdAt: now,
    updatedAt: now,
  };

  try {
    await setDoc(doc(firestoreDb, BOOKINGS_COL, bookingCode), docPayload);
    // Update saved customer phone/address conveniently
    await updateDoc(doc(firestoreDb, USERS_COL, fbUser.uid), {
      name: docPayload.customerName,
      mobile: docPayload.customerMobile,
      defaultAddress: docPayload.address,
    }).catch(() => {});

    return mapBookingDoc(bookingCode, docPayload);
  } catch (err) {
    throwFirestoreError(err, FirestoreOperationType.CREATE, path);
  }
}

export async function getBookingById(bookingId: string): Promise<Booking | null> {
  if (!firebaseAuth.currentUser) return null;
  const path = `${BOOKINGS_COL}/${bookingId}`;
  try {
    const snap = await getDoc(doc(firestoreDb, BOOKINGS_COL, bookingId));
    if (!snap.exists()) return null;
    return mapBookingDoc(snap.id, snap.data() as Record<string, unknown>);
  } catch (err) {
    throwFirestoreError(err, FirestoreOperationType.GET, path);
  }
}

export async function getCustomerBookings(customerId: string): Promise<Booking[]> {
  const fbUser = firebaseAuth.currentUser;
  if (!fbUser) return [];
  try {
    const q = query(
      collection(firestoreDb, BOOKINGS_COL),
      where('customerId', '==', customerId || fbUser.uid)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapBookingDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (err) {
    throwFirestoreError(err, FirestoreOperationType.LIST, BOOKINGS_COL);
  }
}

export function subscribeCustomerBookings(
  customerId: string,
  onUpdate: (bookings: Booking[]) => void
): Unsubscribe {
  if (!firebaseAuth.currentUser) {
    onUpdate([]);
    return () => {};
  }
  const q = query(
    collection(firestoreDb, BOOKINGS_COL),
    where('customerId', '==', customerId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => mapBookingDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onUpdate(list);
    },
    (err) => console.warn('Customer bookings listener error:', err)
  );
}

export function subscribeBookingById(
  bookingId: string,
  onUpdate: (booking: Booking | null) => void
): Unsubscribe {
  if (!firebaseAuth.currentUser) {
    onUpdate(null);
    return () => {};
  }
  return onSnapshot(
    doc(firestoreDb, BOOKINGS_COL, bookingId),
    (snap) => {
      onUpdate(
        snap.exists()
          ? mapBookingDoc(snap.id, snap.data() as Record<string, unknown>)
          : null
      );
    },
    (err) => console.warn('Booking detail listener error:', err)
  );
}

export async function getAllBookings(
  statusFilter?: BookingStatus | 'All'
): Promise<Booking[]> {
  if (!isCurrentUserAdmin()) return [];
  try {
    const snap = await getDocs(collection(firestoreDb, BOOKINGS_COL));
    const list = snap.docs
      .map((d) => mapBookingDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (statusFilter && statusFilter !== 'All') {
      return list.filter((b) => b.status === statusFilter);
    }
    return list;
  } catch (err) {
    throwFirestoreError(err, FirestoreOperationType.LIST, BOOKINGS_COL);
  }
}

export function subscribeAllBookings(
  onUpdate: (bookings: Booking[]) => void
): Unsubscribe {
  if (!isCurrentUserAdmin()) {
    onUpdate([]);
    return () => {};
  }
  return onSnapshot(
    collection(firestoreDb, BOOKINGS_COL),
    (snap) => {
      const list = snap.docs
        .map((d) => mapBookingDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onUpdate(list);
    },
    (err) => console.warn('Admin bookings listener error:', err)
  );
}

export async function updateBookingStatus(
  bookingId: string,
  status: BookingStatus,
  adminNote?: string
): Promise<Booking> {
  if (!isCurrentUserAdmin()) {
    throw new Error('Only the administrator can update booking status.');
  }
  const path = `${BOOKINGS_COL}/${bookingId}`;
  const ref = doc(firestoreDb, BOOKINGS_COL, bookingId);
  try {
    const payload: Record<string, string> = {
      status,
      updatedAt: new Date().toISOString(),
    };
    if (typeof adminNote === 'string') {
      payload.adminNote = adminNote.trim().slice(0, 400);
    }
    await updateDoc(ref, payload);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error('Booking not found.');
    return mapBookingDoc(snap.id, snap.data() as Record<string, unknown>);
  } catch (err) {
    throwFirestoreError(err, FirestoreOperationType.UPDATE, path);
  }
}

export async function cancelBookingByCustomer(
  bookingId: string,
  _customerId: string
): Promise<Booking> {
  const path = `${BOOKINGS_COL}/${bookingId}`;
  const ref = doc(firestoreDb, BOOKINGS_COL, bookingId);
  try {
    await updateDoc(ref, {
      status: 'Cancelled',
      updatedAt: new Date().toISOString(),
    });
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error('Booking not found.');
    return mapBookingDoc(snap.id, snap.data() as Record<string, unknown>);
  } catch (err) {
    throwFirestoreError(err, FirestoreOperationType.UPDATE, path);
  }
}

// ============================================================================
// Admin Analytics & Customer Directory
// ============================================================================

export async function getDashboardStats(): Promise<DashboardStats> {
  if (!isCurrentUserAdmin()) {
    return {
      totalBookings: 0,
      pendingBookings: 0,
      acceptedBookings: 0,
      inProgressBookings: 0,
      completedBookings: 0,
      totalRevenue: 0,
      totalCustomers: 0,
      activeServices: DEFAULT_SERVICES.length,
    };
  }

  const [bookings, customersSnap, services] = await Promise.all([
    getAllBookings('All'),
    getDocs(collection(firestoreDb, USERS_COL)),
    getServices(false),
  ]);

  const totalCustomers = customersSnap.docs.filter(
    (d) => (d.data() as Record<string, unknown>).role === 'customer'
  ).length;

  return {
    totalBookings: bookings.length,
    pendingBookings: bookings.filter((b) => b.status === 'Pending').length,
    acceptedBookings: bookings.filter((b) => b.status === 'Accepted').length,
    inProgressBookings: bookings.filter((b) => b.status === 'In Progress').length,
    completedBookings: bookings.filter((b) => b.status === 'Completed').length,
    totalRevenue: bookings
      .filter((b) => b.status === 'Completed')
      .reduce((sum, b) => sum + b.totalPrice, 0),
    totalCustomers,
    activeServices: services.length,
  };
}

export async function getAllCustomersWithStats(): Promise<CustomerSummary[]> {
  if (!isCurrentUserAdmin()) return [];
  const [usersSnap, bookings] = await Promise.all([
    getDocs(collection(firestoreDb, USERS_COL)),
    getAllBookings('All'),
  ]);

  const customers = usersSnap.docs
    .map((d) => mapUserDoc(d.id, d.data() as Record<string, unknown>))
    .filter((u) => u.role === 'customer');

  return customers.map((u) => {
    const mine = bookings.filter((b) => b.customerId === u.id);
    const completed = mine.filter((b) => b.status === 'Completed').length;
    const totalSpend = mine
      .filter((b) => b.status !== 'Rejected' && b.status !== 'Cancelled')
      .reduce((sum, b) => sum + b.totalPrice, 0);
    const lastBookingDate = mine[0]?.scheduledDate ?? null;

    return {
      id: u.id,
      name: u.name,
      mobile: u.mobile,
      email: u.email,
      defaultAddress: u.defaultAddress,
      createdAt: u.createdAt,
      totalBookings: mine.length,
      completedBookings: completed,
      totalSpend,
      lastBookingDate,
    };
  });
}

import * as Crypto from 'expo-crypto';
import * as SQLite from 'expo-sqlite';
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

const DB_NAME = 'dynamo_detailing.db';

let dbInstance: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<SQLite.SQLiteDatabase> | null = null;

interface RawUserRow {
  id: number;
  name: string;
  mobile: string;
  email: string | null;
  password_hash: string;
  salt: string;
  role: 'customer' | 'admin';
  default_address: string;
  created_at: string;
}

interface RawServiceRow {
  id: number;
  slug: string;
  name: string;
  description: string;
  icon: string;
  duration_mins: number;
  price_hatchback: number;
  price_sedan: number;
  price_suv: number;
  is_active: number;
  sort_order: number;
  updated_at: string;
}

interface RawBookingRow {
  id: number;
  booking_code: string;
  customer_id: number;
  customer_name: string;
  customer_mobile: string;
  address: string;
  vehicle_type: VehicleType;
  vehicle_model: string;
  scheduled_date: string;
  scheduled_time: string;
  status: BookingStatus;
  notes: string;
  admin_note: string;
  total_price: number;
  total_duration_mins: number;
  created_at: string;
  updated_at: string;
}

interface RawBookingItemRow {
  id: number;
  booking_id: number;
  service_id: number | null;
  service_name: string;
  unit_price: number;
  duration_mins: number;
}

const DEFAULT_SERVICES: Array<{
  slug: string;
  name: string;
  description: string;
  icon: string;
  durationMins: number;
  priceHatchback: number;
  priceSedan: number;
  priceSuv: number;
  sortOrder: number;
}> = [
  {
    slug: 'exterior-car-wash',
    name: 'Exterior Car Wash',
    description: 'pH-neutral snow foam wash, microfiber hand dry & glass wipe for a showroom shine.',
    icon: 'car-wash',
    durationMins: 35,
    priceHatchback: 349,
    priceSedan: 449,
    priceSuv: 549,
    sortOrder: 1,
  },
  {
    slug: 'interior-dust-cleaning',
    name: 'Interior Dust Cleaning',
    description: 'Deep vacuuming of seats, carpets, mats & cabin crevices to remove dust and debris.',
    icon: 'vacuum',
    durationMins: 25,
    priceHatchback: 249,
    priceSedan: 329,
    priceSuv: 399,
    sortOrder: 2,
  },
  {
    slug: 'dashboard-cleaning',
    name: 'Dashboard Cleaning',
    description: 'Careful cleaning & UV-safe matte dressing for dashboard, console & door trims.',
    icon: 'speedometer',
    durationMins: 20,
    priceHatchback: 199,
    priceSedan: 249,
    priceSuv: 299,
    sortOrder: 3,
  },
  {
    slug: 'ac-vent-cleaning',
    name: 'AC Vent Cleaning',
    description: 'Soft-brush detailing and gentle sanitization of all cabin AC vents and louvers.',
    icon: 'air-conditioner',
    durationMins: 20,
    priceHatchback: 229,
    priceSedan: 279,
    priceSuv: 349,
    sortOrder: 4,
  },
  {
    slug: 'door-jamb-cleaning',
    name: 'Door Jamb Cleaning',
    description: 'Degreasing and spotless wipe-down of door edges, hinges, sills & boot channels.',
    icon: 'car-door',
    durationMins: 15,
    priceHatchback: 179,
    priceSedan: 229,
    priceSuv: 279,
    sortOrder: 5,
  },
  {
    slug: 'hand-wax-protection',
    name: 'Hand Wax Protection',
    description: 'Premium carnauba hand wax coat delivering deep gloss and hydrophobic protection.',
    icon: 'shimmer',
    durationMins: 40,
    priceHatchback: 499,
    priceSedan: 649,
    priceSuv: 799,
    sortOrder: 6,
  },
  {
    slug: 'tyre-dressing',
    name: 'Tyre Dressing',
    description: 'Wheel rim rinse and rich satin-black UV tyre dressing that resists sling.',
    icon: 'tire',
    durationMins: 15,
    priceHatchback: 149,
    priceSedan: 179,
    priceSuv: 219,
    sortOrder: 7,
  },
];

function mapUser(row: RawUserRow): User {
  return {
    id: row.id,
    name: row.name,
    mobile: row.mobile,
    email: row.email,
    role: row.role,
    defaultAddress: row.default_address || '',
    createdAt: row.created_at,
  };
}

function mapService(row: RawServiceRow): Service {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    icon: row.icon,
    durationMins: row.duration_mins,
    priceHatchback: row.price_hatchback,
    priceSedan: row.price_sedan,
    priceSuv: row.price_suv,
    isActive: row.is_active === 1,
    sortOrder: row.sort_order,
    updatedAt: row.updated_at,
  };
}

function mapBookingItem(row: RawBookingItemRow): BookingItem {
  return {
    id: row.id,
    bookingId: row.booking_id,
    serviceId: row.service_id,
    serviceName: row.service_name,
    unitPrice: row.unit_price,
    durationMins: row.duration_mins,
  };
}

function mapBooking(row: RawBookingRow, items: BookingItem[]): Booking {
  return {
    id: row.id,
    bookingCode: row.booking_code,
    customerId: row.customer_id,
    customerName: row.customer_name,
    customerMobile: row.customer_mobile,
    address: row.address,
    vehicleType: row.vehicle_type,
    vehicleModel: row.vehicle_model || '',
    scheduledDate: row.scheduled_date,
    scheduledTime: row.scheduled_time,
    status: row.status,
    notes: row.notes || '',
    adminNote: row.admin_note || '',
    totalPrice: row.total_price,
    totalDurationMins: row.total_duration_mins,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    items,
  };
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function generateSalt(): Promise<string> {
  const bytes = await Crypto.getRandomBytesAsync(16);
  return bytesToHex(bytes);
}

async function hashPassword(password: string, salt: string): Promise<string> {
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${salt}::dynamo_detailing::${password}`
  );
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) return dbInstance;
  if (!initPromise) {
    initPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await initializeSchemaAndSeed(db);
      dbInstance = db;
      return db;
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

async function initializeSchemaAndSeed(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      mobile TEXT NOT NULL UNIQUE,
      email TEXT UNIQUE,
      password_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('customer', 'admin')) DEFAULT 'customer',
      default_address TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      icon TEXT NOT NULL DEFAULT 'car-wash',
      duration_mins INTEGER NOT NULL DEFAULT 30,
      price_hatchback REAL NOT NULL,
      price_sedan REAL NOT NULL,
      price_suv REAL NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_code TEXT NOT NULL UNIQUE,
      customer_id INTEGER NOT NULL,
      customer_name TEXT NOT NULL,
      customer_mobile TEXT NOT NULL,
      address TEXT NOT NULL,
      vehicle_type TEXT NOT NULL CHECK(vehicle_type IN ('Hatchback', 'Sedan', 'SUV')),
      vehicle_model TEXT NOT NULL DEFAULT '',
      scheduled_date TEXT NOT NULL,
      scheduled_time TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('Pending', 'Accepted', 'In Progress', 'Completed', 'Rejected', 'Cancelled')) DEFAULT 'Pending',
      notes TEXT NOT NULL DEFAULT '',
      admin_note TEXT NOT NULL DEFAULT '',
      total_price REAL NOT NULL,
      total_duration_mins INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS booking_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL,
      service_id INTEGER,
      service_name TEXT NOT NULL,
      unit_price REAL NOT NULL,
      duration_mins INTEGER NOT NULL,
      FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
      FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS app_session (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      user_id INTEGER,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_bookings_customer ON bookings(customer_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
    CREATE INDEX IF NOT EXISTS idx_booking_items_booking ON booking_items(booking_id);
  `);

  const now = new Date().toISOString();

  // Seed default services idempotently
  for (const svc of DEFAULT_SERVICES) {
    await db.runAsync(
      `INSERT OR IGNORE INTO services
        (slug, name, description, icon, duration_mins, price_hatchback, price_sedan, price_suv, is_active, sort_order, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      [
        svc.slug,
        svc.name,
        svc.description,
        svc.icon,
        svc.durationMins,
        svc.priceHatchback,
        svc.priceSedan,
        svc.priceSuv,
        svc.sortOrder,
        now,
      ]
    );
  }

  // Seed default admin account idempotently
  const existingAdmin = await db.getFirstAsync<{ id: number }>(
    `SELECT id FROM users WHERE role = 'admin' LIMIT 1`
  );
  if (!existingAdmin) {
    const salt = await generateSalt();
    const passwordHash = await hashPassword('Admin@123', salt);
    await db.runAsync(
      `INSERT INTO users (name, mobile, email, password_hash, salt, role, default_address, created_at)
       VALUES (?, ?, ?, ?, ?, 'admin', ?, ?)`,
      [
        'Dynamo Admin',
        '9999999999',
        'admin@dynamodetailing.com',
        passwordHash,
        salt,
        'DYNAMO DETAILING HQ',
        now,
      ]
    );
  }
}

// ============================================================================
// Session & Auth
// ============================================================================

async function setSessionUser(userId: number | null): Promise<void> {
  const db = await getDatabase();
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO app_session (id, user_id, updated_at)
     VALUES (1, ?, ?)
     ON CONFLICT(id) DO UPDATE SET user_id = excluded.user_id, updated_at = excluded.updated_at`,
    [userId, now]
  );
}

export async function getPersistedSessionUser(): Promise<User | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<RawUserRow>(
    `SELECT u.* FROM app_session s
     INNER JOIN users u ON u.id = s.user_id
     WHERE s.id = 1`
  );
  return row ? mapUser(row) : null;
}

export async function logoutSession(): Promise<void> {
  await setSessionUser(null);
}

export async function registerCustomer(params: {
  name: string;
  mobile: string;
  email?: string;
  password: string;
  defaultAddress?: string;
}): Promise<User> {
  const db = await getDatabase();
  const cleanMobile = normalizeMobile(params.mobile);
  const cleanEmail = params.email?.trim().toLowerCase() || null;

  const existingMobile = await db.getFirstAsync<{ id: number }>(
    `SELECT id FROM users WHERE mobile = ?`,
    [cleanMobile]
  );
  if (existingMobile) {
    throw new Error('An account with this mobile number already exists.');
  }

  if (cleanEmail) {
    const existingEmail = await db.getFirstAsync<{ id: number }>(
      `SELECT id FROM users WHERE lower(email) = ?`,
      [cleanEmail]
    );
    if (existingEmail) {
      throw new Error('An account with this email address already exists.');
    }
  }

  const salt = await generateSalt();
  const passwordHash = await hashPassword(params.password, salt);
  const now = new Date().toISOString();

  const result = await db.runAsync(
    `INSERT INTO users (name, mobile, email, password_hash, salt, role, default_address, created_at)
     VALUES (?, ?, ?, ?, ?, 'customer', ?, ?)`,
    [
      params.name.trim(),
      cleanMobile,
      cleanEmail,
      passwordHash,
      salt,
      params.defaultAddress?.trim() || '',
      now,
    ]
  );

  const created = await db.getFirstAsync<RawUserRow>(
    `SELECT * FROM users WHERE id = ?`,
    [result.lastInsertRowId]
  );
  if (!created) {
    throw new Error('Failed to create your account. Please try again.');
  }

  await setSessionUser(created.id);
  return mapUser(created);
}

export async function loginCustomer(identifier: string, password: string): Promise<User> {
  const db = await getDatabase();
  const trimmed = identifier.trim();
  const cleanMobile = normalizeMobile(trimmed);
  const cleanEmail = trimmed.toLowerCase();

  const row = await db.getFirstAsync<RawUserRow>(
    `SELECT * FROM users
     WHERE role = 'customer' AND (mobile = ? OR lower(email) = ?)
     LIMIT 1`,
    [cleanMobile, cleanEmail]
  );

  if (!row) {
    throw new Error('No customer account found with those details.');
  }

  const computedHash = await hashPassword(password, row.salt);
  if (computedHash !== row.password_hash) {
    throw new Error('Incorrect password. Please try again.');
  }

  await setSessionUser(row.id);
  return mapUser(row);
}

export async function loginAdmin(identifier: string, password: string): Promise<User> {
  const db = await getDatabase();
  const trimmed = identifier.trim();
  const cleanMobile = normalizeMobile(trimmed);
  const cleanEmail = trimmed.toLowerCase();

  const row = await db.getFirstAsync<RawUserRow>(
    `SELECT * FROM users
     WHERE role = 'admin' AND (mobile = ? OR lower(email) = ?)
     LIMIT 1`,
    [cleanMobile, cleanEmail]
  );

  if (!row) {
    throw new Error('Invalid administrator credentials.');
  }

  const computedHash = await hashPassword(password, row.salt);
  if (computedHash !== row.password_hash) {
    throw new Error('Invalid administrator credentials.');
  }

  await setSessionUser(row.id);
  return mapUser(row);
}

export async function updateUserProfile(
  userId: number,
  updates: { name: string; defaultAddress: string; email?: string }
): Promise<User> {
  const db = await getDatabase();
  const cleanEmail = updates.email?.trim().toLowerCase() || null;

  if (cleanEmail) {
    const existing = await db.getFirstAsync<{ id: number }>(
      `SELECT id FROM users WHERE lower(email) = ? AND id != ?`,
      [cleanEmail, userId]
    );
    if (existing) {
      throw new Error('That email address is already used by another account.');
    }
  }

  await db.runAsync(
    `UPDATE users SET name = ?, default_address = ?, email = ? WHERE id = ?`,
    [updates.name.trim(), updates.defaultAddress.trim(), cleanEmail, userId]
  );

  const updated = await db.getFirstAsync<RawUserRow>(
    `SELECT * FROM users WHERE id = ?`,
    [userId]
  );
  if (!updated) throw new Error('User not found.');
  return mapUser(updated);
}

// ============================================================================
// Services & Pricing
// ============================================================================

export async function getServices(includeInactive = false): Promise<Service[]> {
  const db = await getDatabase();
  const rows = includeInactive
    ? await db.getAllAsync<RawServiceRow>(
        `SELECT * FROM services ORDER BY sort_order ASC, id ASC`
      )
    : await db.getAllAsync<RawServiceRow>(
        `SELECT * FROM services WHERE is_active = 1 ORDER BY sort_order ASC, id ASC`
      );
  return rows.map(mapService);
}

export async function createService(input: ServiceInput): Promise<Service> {
  const db = await getDatabase();
  const now = new Date().toISOString();
  const baseSlug = slugify(input.name) || 'service';
  let slug = baseSlug;
  let counter = 1;

  while (true) {
    const exists = await db.getFirstAsync<{ id: number }>(
      `SELECT id FROM services WHERE slug = ?`,
      [slug]
    );
    if (!exists) break;
    counter += 1;
    slug = `${baseSlug}-${counter}`;
  }

  const maxSortRow = await db.getFirstAsync<{ max_sort: number | null }>(
    `SELECT MAX(sort_order) as max_sort FROM services`
  );
  const sortOrder = (maxSortRow?.max_sort ?? 0) + 1;

  const result = await db.runAsync(
    `INSERT INTO services
      (slug, name, description, icon, duration_mins, price_hatchback, price_sedan, price_suv, is_active, sort_order, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      slug,
      input.name.trim(),
      input.description.trim(),
      input.icon || 'car-wash',
      Math.round(input.durationMins),
      Math.round(input.priceHatchback),
      Math.round(input.priceSedan),
      Math.round(input.priceSuv),
      input.isActive === false ? 0 : 1,
      sortOrder,
      now,
    ]
  );

  const row = await db.getFirstAsync<RawServiceRow>(
    `SELECT * FROM services WHERE id = ?`,
    [result.lastInsertRowId]
  );
  if (!row) throw new Error('Failed to create service.');
  return mapService(row);
}

export async function updateService(id: number, input: ServiceInput): Promise<Service> {
  const db = await getDatabase();
  const now = new Date().toISOString();

  await db.runAsync(
    `UPDATE services
     SET name = ?,
         description = ?,
         icon = ?,
         duration_mins = ?,
         price_hatchback = ?,
         price_sedan = ?,
         price_suv = ?,
         is_active = ?,
         updated_at = ?
     WHERE id = ?`,
    [
      input.name.trim(),
      input.description.trim(),
      input.icon || 'car-wash',
      Math.round(input.durationMins),
      Math.round(input.priceHatchback),
      Math.round(input.priceSedan),
      Math.round(input.priceSuv),
      input.isActive === false ? 0 : 1,
      now,
      id,
    ]
  );

  const row = await db.getFirstAsync<RawServiceRow>(
    `SELECT * FROM services WHERE id = ?`,
    [id]
  );
  if (!row) throw new Error('Service not found.');
  return mapService(row);
}

export async function toggleServiceActive(id: number, isActive: boolean): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE services SET is_active = ?, updated_at = ? WHERE id = ?`,
    [isActive ? 1 : 0, new Date().toISOString(), id]
  );
}

// ============================================================================
// Bookings
// ============================================================================

async function hydrateBookings(
  db: SQLite.SQLiteDatabase,
  rows: RawBookingRow[]
): Promise<Booking[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const placeholders = ids.map(() => '?').join(',');
  const itemRows = await db.getAllAsync<RawBookingItemRow>(
    `SELECT * FROM booking_items WHERE booking_id IN (${placeholders}) ORDER BY id ASC`,
    ids
  );

  const itemsByBooking = new Map<number, BookingItem[]>();
  for (const rawItem of itemRows) {
    const item = mapBookingItem(rawItem);
    const list = itemsByBooking.get(item.bookingId) ?? [];
    list.push(item);
    itemsByBooking.set(item.bookingId, list);
  }

  return rows.map((row) => mapBooking(row, itemsByBooking.get(row.id) ?? []));
}

export async function createBooking(input: CreateBookingInput): Promise<Booking> {
  if (input.serviceIds.length === 0) {
    throw new Error('Please select at least one detailing service.');
  }

  const db = await getDatabase();
  const cleanMobile = normalizeMobile(input.customerMobile);
  const now = new Date().toISOString();
  const year = new Date().getFullYear();

  let createdBookingId = 0;

  await db.withTransactionAsync(async () => {
    // Re-read authoritative prices directly from SQLite inside the transaction
    const uniqueServiceIds = Array.from(new Set(input.serviceIds));
    const placeholders = uniqueServiceIds.map(() => '?').join(',');
    const serviceRows = await db.getAllAsync<RawServiceRow>(
      `SELECT * FROM services WHERE is_active = 1 AND id IN (${placeholders})`,
      uniqueServiceIds
    );

    if (serviceRows.length === 0) {
      throw new Error('Selected services are no longer available. Please refresh.');
    }

    const services = serviceRows.map(mapService);
    const totalPrice = services.reduce(
      (sum, svc) => sum + getServicePrice(svc, input.vehicleType),
      0
    );
    const totalDuration = services.reduce((sum, svc) => sum + svc.durationMins, 0);

    // Create unique booking code using timestamp tail + random fallback if needed
    const countRow = await db.getFirstAsync<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM bookings`
    );
    const seq = String((countRow?.cnt ?? 0) + 1).padStart(4, '0');
    const bookingCode = `DD-${year}-${seq}`;

    const insertResult = await db.runAsync(
      `INSERT INTO bookings (
        booking_code, customer_id, customer_name, customer_mobile, address,
        vehicle_type, vehicle_model, scheduled_date, scheduled_time,
        status, notes, admin_note, total_price, total_duration_mins,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, '', ?, ?, ?, ?)`,
      [
        bookingCode,
        input.customerId,
        input.customerName.trim(),
        cleanMobile,
        input.address.trim(),
        input.vehicleType,
        input.vehicleModel.trim(),
        input.scheduledDate,
        input.scheduledTime,
        input.notes.trim(),
        totalPrice,
        totalDuration,
        now,
        now,
      ]
    );

    createdBookingId = insertResult.lastInsertRowId;

    for (const svc of services) {
      const unitPrice = getServicePrice(svc, input.vehicleType);
      await db.runAsync(
        `INSERT INTO booking_items (booking_id, service_id, service_name, unit_price, duration_mins)
         VALUES (?, ?, ?, ?, ?)`,
        [createdBookingId, svc.id, svc.name, unitPrice, svc.durationMins]
      );
    }

    // Persist customer's latest address for convenience on future bookings
    await db.runAsync(
      `UPDATE users SET default_address = ? WHERE id = ?`,
      [input.address.trim(), input.customerId]
    );
  });

  const saved = await getBookingById(createdBookingId);
  if (!saved) {
    throw new Error('Booking could not be verified in the database.');
  }
  return saved;
}

export async function getBookingById(bookingId: number): Promise<Booking | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<RawBookingRow>(
    `SELECT * FROM bookings WHERE id = ?`,
    [bookingId]
  );
  if (!row) return null;
  const hydrated = await hydrateBookings(db, [row]);
  return hydrated[0] ?? null;
}

export async function getCustomerBookings(customerId: number): Promise<Booking[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<RawBookingRow>(
    `SELECT * FROM bookings WHERE customer_id = ? ORDER BY created_at DESC, id DESC`,
    [customerId]
  );
  return hydrateBookings(db, rows);
}

export async function getAllBookings(statusFilter?: BookingStatus | 'All'): Promise<Booking[]> {
  const db = await getDatabase();
  const rows =
    statusFilter && statusFilter !== 'All'
      ? await db.getAllAsync<RawBookingRow>(
          `SELECT * FROM bookings WHERE status = ? ORDER BY created_at DESC, id DESC`,
          [statusFilter]
        )
      : await db.getAllAsync<RawBookingRow>(
          `SELECT * FROM bookings ORDER BY created_at DESC, id DESC`
        );
  return hydrateBookings(db, rows);
}

export async function updateBookingStatus(
  bookingId: number,
  status: BookingStatus,
  adminNote?: string
): Promise<Booking> {
  const db = await getDatabase();
  const now = new Date().toISOString();

  if (typeof adminNote === 'string') {
    await db.runAsync(
      `UPDATE bookings SET status = ?, admin_note = ?, updated_at = ? WHERE id = ?`,
      [status, adminNote.trim(), now, bookingId]
    );
  } else {
    await db.runAsync(
      `UPDATE bookings SET status = ?, updated_at = ? WHERE id = ?`,
      [status, now, bookingId]
    );
  }

  const updated = await getBookingById(bookingId);
  if (!updated) throw new Error('Booking not found.');
  return updated;
}

export async function cancelBookingByCustomer(
  bookingId: number,
  customerId: number
): Promise<Booking> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ id: number; status: BookingStatus }>(
    `SELECT id, status FROM bookings WHERE id = ? AND customer_id = ?`,
    [bookingId, customerId]
  );
  if (!row) {
    throw new Error('Booking not found.');
  }
  if (row.status !== 'Pending') {
    throw new Error('Only pending bookings can be cancelled.');
  }
  await db.runAsync(
    `UPDATE bookings SET status = 'Cancelled', updated_at = ? WHERE id = ? AND customer_id = ?`,
    [new Date().toISOString(), bookingId, customerId]
  );
  const updated = await getBookingById(bookingId);
  if (!updated) throw new Error('Booking not found.');
  return updated;
}

// ============================================================================
// Admin Dashboard & Customer Directory
// ============================================================================

export async function getDashboardStats(): Promise<DashboardStats> {
  const db = await getDatabase();
  const stats = await db.getFirstAsync<{
    total_bookings: number;
    pending_bookings: number;
    accepted_bookings: number;
    in_progress_bookings: number;
    completed_bookings: number;
    total_revenue: number;
  }>(`
    SELECT
      COUNT(*) as total_bookings,
      SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending_bookings,
      SUM(CASE WHEN status = 'Accepted' THEN 1 ELSE 0 END) as accepted_bookings,
      SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) as in_progress_bookings,
      SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) as completed_bookings,
      COALESCE(SUM(CASE WHEN status = 'Completed' THEN total_price ELSE 0 END), 0) as total_revenue
    FROM bookings
  `);

  const custCount = await db.getFirstAsync<{ cnt: number }>(
    `SELECT COUNT(*) as cnt FROM users WHERE role = 'customer'`
  );
  const svcCount = await db.getFirstAsync<{ cnt: number }>(
    `SELECT COUNT(*) as cnt FROM services WHERE is_active = 1`
  );

  return {
    totalBookings: stats?.total_bookings ?? 0,
    pendingBookings: stats?.pending_bookings ?? 0,
    acceptedBookings: stats?.accepted_bookings ?? 0,
    inProgressBookings: stats?.in_progress_bookings ?? 0,
    completedBookings: stats?.completed_bookings ?? 0,
    totalRevenue: stats?.total_revenue ?? 0,
    totalCustomers: custCount?.cnt ?? 0,
    activeServices: svcCount?.cnt ?? 0,
  };
}

export async function getAllCustomersWithStats(): Promise<CustomerSummary[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    id: number;
    name: string;
    mobile: string;
    email: string | null;
    default_address: string;
    created_at: string;
    total_bookings: number;
    completed_bookings: number;
    total_spend: number;
    last_booking_date: string | null;
  }>(`
    SELECT
      u.id,
      u.name,
      u.mobile,
      u.email,
      u.default_address,
      u.created_at,
      COUNT(b.id) as total_bookings,
      SUM(CASE WHEN b.status = 'Completed' THEN 1 ELSE 0 END) as completed_bookings,
      COALESCE(SUM(CASE WHEN b.status != 'Rejected' AND b.status != 'Cancelled' THEN b.total_price ELSE 0 END), 0) as total_spend,
      MAX(b.scheduled_date) as last_booking_date
    FROM users u
    LEFT JOIN bookings b ON b.customer_id = u.id
    WHERE u.role = 'customer'
    GROUP BY u.id
    ORDER BY u.created_at DESC
  `);

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    mobile: r.mobile,
    email: r.email,
    defaultAddress: r.default_address || '',
    createdAt: r.created_at,
    totalBookings: r.total_bookings ?? 0,
    completedBookings: r.completed_bookings ?? 0,
    totalSpend: r.total_spend ?? 0,
    lastBookingDate: r.last_booking_date,
  }));
}

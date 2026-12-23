# DYNAMO DETAILING

Premium doorstep car wash booking mobile application for **Android** and **iOS** built with **React Native**, **Expo (SDK 58)**, **TypeScript**, and **SQLite (`expo-sqlite`)**.

## Features

### Customer Panel
- **Home Screen**: Black & gold hero branding, live active booking tracker, vehicle selector (Hatchback / Sedan / SUV) that dynamically updates service prices, full-package summary, and all 7 detailing services.
- **Authentication**: Separate customer registration and login with form validation, salted SHA-256 password hashing (`expo-crypto`), and persistent sessions.
- **4-Step Booking Flow**:
  1. Vehicle selection (`Hatchback`, `Sedan`, `SUV`) + optional model/color.
  2. Service selection with live vehicle-specific prices and duration.
  3. Customer name, 10-digit mobile number, full doorstep address, upcoming 14-day date picker, and time slots.
  4. Review & Confirm — commits atomically inside a SQLite transaction using authoritative prices queried from the `services` table (no fake confirmations).
- **Booking History & Tracking**: Filterable history (`All`, `Active`, `Completed`, `Closed`), detailed status timeline (`Pending` → `Accepted` → `In Progress` → `Completed`), admin notes, itemized pricing, and customer cancellation for `Pending` bookings.
- **Profile**: View booking stats, edit name/email/default address, and sign out.

### Admin Panel (Strictly Separated Navigator)
- **Dedicated Admin Login**: Accessible via **Admin Portal** on the Login, Profile, or Home footer. Customer accounts cannot log in to the Admin Portal.
- **Bookings Management**: KPI dashboard (Total, Pending, Active, Completed, Revenue), status filters, quick Accept / Reject actions, status update modal (`Pending`, `Accepted`, `In Progress`, `Completed`, `Rejected`), and customer-visible admin notes.
- **Services & Pricing**: Edit separate **Hatchback**, **Sedan**, and **SUV** prices, edit descriptions/durations, toggle visibility, or add new services. Changes update customer pricing immediately.
- **Customers Directory**: View registered customers, mobile/email/address, booking counts, total value, and full per-customer booking history.
- **System Overview**: Live SQLite database summary and secure sign out.

## Seeded Services & Default Pricing (INR)

| Service | Hatchback | Sedan | SUV | Duration |
|---|---:|---:|---:|---:|
| Exterior Car Wash | ₹349 | ₹449 | ₹549 | 35 min |
| Interior Dust Cleaning | ₹249 | ₹329 | ₹399 | 25 min |
| Dashboard Cleaning | ₹199 | ₹249 | ₹299 | 20 min |
| AC Vent Cleaning | ₹229 | ₹279 | ₹349 | 20 min |
| Door Jamb Cleaning | ₹179 | ₹229 | ₹279 | 15 min |
| Hand Wax Protection | ₹499 | ₹649 | ₹799 | 40 min |
| Tyre Dressing | ₹149 | ₹179 | ₹219 | 15 min |

## Default Admin Account
- **Email**: `admin@dynamodetailing.com` (or Mobile: `9999999999`)
- **Password**: `Admin@123`

## How to Open in Expo Go (Android & iOS)

1. Install **Expo Go** from the Google Play Store (Android) or Apple App Store (iOS).
2. Navigate to the project folder and start the Expo development server:
   ```bash
   cd dynamo-detailing
   npm install
   npx expo start
   ```
   *(If your phone and computer are on different Wi-Fi networks, use `npx expo start --tunnel`.)*
3. Scan the QR code displayed in the terminal:
   - **Android**: Open the **Expo Go** app and tap **Scan QR code**.
   - **iOS**: Open the default **Camera** app and tap the Expo Go banner.

## Verification
- TypeScript check: `npx tsc --noEmit` (0 errors)
- Android Hermes bundle export: `npx expo export --platform android` (passed, 998 modules)
- iOS Hermes bundle export: `npx expo export --platform ios` (passed, 1,003 modules)

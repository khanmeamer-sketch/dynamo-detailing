export type UserRole = 'customer' | 'admin';

export type VehicleType = 'Hatchback' | 'Sedan' | 'SUV';

export type BookingStatus =
  | 'Pending'
  | 'Accepted'
  | 'In Progress'
  | 'Completed'
  | 'Rejected'
  | 'Cancelled';

export const VEHICLE_TYPES: VehicleType[] = ['Hatchback', 'Sedan', 'SUV'];

export const VEHICLE_META: Record<
  VehicleType,
  { subtitle: string; examples: string; icon: string }
> = {
  Hatchback: {
    subtitle: 'Compact & agile',
    examples: 'Swift, i20, Baleno, Polo',
    icon: 'car-hatchback',
  },
  Sedan: {
    subtitle: 'Executive & sleek',
    examples: 'City, Verna, Slavia, Ciaz',
    icon: 'car-estate',
  },
  SUV: {
    subtitle: 'Full-size & bold',
    examples: 'Creta, XUV700, Fortuner, Thar',
    icon: 'car-lifted-pickup',
  },
};

export interface User {
  id: string;
  name: string;
  mobile: string;
  email: string | null;
  role: UserRole;
  defaultAddress: string;
  createdAt: string;
}

export interface Service {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  durationMins: number;
  priceHatchback: number;
  priceSedan: number;
  priceSuv: number;
  isActive: boolean;
  sortOrder: number;
  updatedAt: string;
}

export interface BookingItem {
  id: string;
  bookingId: string;
  serviceId: string | null;
  serviceName: string;
  unitPrice: number;
  durationMins: number;
}

export interface Booking {
  id: string;
  bookingCode: string;
  customerId: string;
  customerName: string;
  customerMobile: string;
  address: string;
  vehicleType: VehicleType;
  vehicleModel: string;
  scheduledDate: string;
  scheduledTime: string;
  status: BookingStatus;
  notes: string;
  adminNote: string;
  totalPrice: number;
  totalDurationMins: number;
  createdAt: string;
  updatedAt: string;
  items: BookingItem[];
}

export interface CreateBookingInput {
  customerId: string;
  customerName: string;
  customerMobile: string;
  address: string;
  vehicleType: VehicleType;
  vehicleModel: string;
  scheduledDate: string;
  scheduledTime: string;
  serviceIds: string[];
  notes: string;
}

export interface ServiceInput {
  name: string;
  description: string;
  icon: string;
  durationMins: number;
  priceHatchback: number;
  priceSedan: number;
  priceSuv: number;
  isActive?: boolean;
}

export interface DashboardStats {
  totalBookings: number;
  pendingBookings: number;
  acceptedBookings: number;
  inProgressBookings: number;
  completedBookings: number;
  totalRevenue: number;
  totalCustomers: number;
  activeServices: number;
}

export interface CustomerSummary {
  id: string;
  name: string;
  mobile: string;
  email: string | null;
  defaultAddress: string;
  createdAt: string;
  totalBookings: number;
  completedBookings: number;
  totalSpend: number;
  lastBookingDate: string | null;
}

export type CustomerTabParamList = {
  Home: undefined;
  Book: { preselectedVehicle?: VehicleType; preselectedServiceId?: string } | undefined;
  Bookings: undefined;
  Profile: undefined;
};

export type CustomerStackParamList = {
  CustomerTabs: undefined;
  BookingDetail: { bookingId: string };
  CustomerAuth: { initialMode?: 'login' | 'register'; redirectTo?: 'Book' | 'Bookings' | 'Profile' } | undefined;
  AdminLogin: undefined;
};

export type AdminTabParamList = {
  AdminBookings: undefined;
  AdminServices: undefined;
  AdminCustomers: undefined;
  AdminSettings: undefined;
};

export function getServicePrice(service: Service, vehicle: VehicleType): number {
  switch (vehicle) {
    case 'Hatchback':
      return service.priceHatchback;
    case 'Sedan':
      return service.priceSedan;
    case 'SUV':
      return service.priceSuv;
  }
}

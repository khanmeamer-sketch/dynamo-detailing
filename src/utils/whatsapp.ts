import { Linking, Platform } from 'react-native';
import { Booking } from '../types';
import { formatCurrency } from '../theme/theme';
import { formatReadableDate } from './schedule';
import { normalizeMobile } from './validation';

export const OWNER_WHATSAPP_NUMBER = '919581779830';
export const OWNER_WHATSAPP_DISPLAY = '+91 9581779830';

export function buildOwnerBookingMessage(booking: Booking): string {
  const servicesList = booking.items
    .map((item) => `• ${item.serviceName} (${formatCurrency(item.unitPrice)})`)
    .join('\n');

  const lines = [
    `*NEW BOOKING - DYNAMO DETAILING*`,
    `Booking ID: *${booking.bookingCode}*`,
    `Status: ${booking.status}`,
    ``,
    `*Customer:* ${booking.customerName}`,
    `*Mobile:* +91 ${booking.customerMobile}`,
    `*Vehicle:* ${booking.vehicleType}${booking.vehicleModel ? ` (${booking.vehicleModel})` : ''}`,
    `*Date & Time:* ${formatReadableDate(booking.scheduledDate)} at ${booking.scheduledTime}`,
    `*Address:* ${booking.address}`,
    ``,
    `*Services:*`,
    servicesList,
    ``,
    `*Total Payable:* ${formatCurrency(booking.totalPrice)}`,
  ];

  if (booking.notes?.trim()) {
    lines.push(`*Notes:* ${booking.notes.trim()}`);
  }

  return lines.join('\n');
}

export function buildCustomerStatusMessage(booking: Booking): string {
  const lines = [
    `Hello ${booking.customerName},`,
    `Update from *DYNAMO DETAILING* for your booking *${booking.bookingCode}*:`,
    ``,
    `*Status:* ${booking.status}`,
    `*Vehicle:* ${booking.vehicleType}${booking.vehicleModel ? ` (${booking.vehicleModel})` : ''}`,
    `*Schedule:* ${formatReadableDate(booking.scheduledDate)} at ${booking.scheduledTime}`,
    `*Total:* ${formatCurrency(booking.totalPrice)}`,
  ];

  if (booking.adminNote?.trim()) {
    lines.push(`*Note:* ${booking.adminNote.trim()}`);
  }

  return lines.join('\n');
}

export function openWhatsApp(rawPhone: string, message: string): void {
  const cleaned = normalizeMobile(rawPhone);
  const fullNumber = cleaned.length === 10 ? `91${cleaned}` : rawPhone.replace(/\D/g, '');
  const url = `https://wa.me/${fullNumber}?text=${encodeURIComponent(message)}`;

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }

  Linking.openURL(url).catch(() => {});
}

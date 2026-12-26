import { Linking, Platform } from 'react-native';

export const OWNER_UPI_ID = 'iamkhansahab@axl';
export const OWNER_UPI_NAME = 'DYNAMO DETAILING';
export const ADVANCE_AMOUNT = 100;

export type PaymentMode = 'advance' | 'cod';

export function buildUpiAdvanceUrl(
  amount: number = ADVANCE_AMOUNT,
  note: string = 'DYNAMO DETAILING Booking Advance'
): string {
  const params = [
    `pa=${encodeURIComponent(OWNER_UPI_ID)}`,
    `pn=${encodeURIComponent(OWNER_UPI_NAME)}`,
    `am=${encodeURIComponent(String(amount))}`,
    `cu=INR`,
    `tn=${encodeURIComponent(note)}`,
  ].join('&');
  return `upi://pay?${params}`;
}

export function openUpiApp(
  amount: number = ADVANCE_AMOUNT,
  note: string = 'DYNAMO DETAILING Booking Advance'
): void {
  const url = buildUpiAdvanceUrl(amount, note);
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.location.href = url;
    return;
  }
  Linking.openURL(url).catch(() => {});
}

export async function notifyOwnerSilent(message: string): Promise<boolean> {
  if (Platform.OS !== 'web' || typeof fetch === 'undefined') {
    return false;
  }
  try {
    const resp = await fetch('/api/notify-owner', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
    });
    if (!resp.ok) return false;
    const data = (await resp.json()) as { sent?: boolean };
    return Boolean(data.sent);
  } catch {
    return false;
  }
}

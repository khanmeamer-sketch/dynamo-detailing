import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Booking } from '../types';
import { formatCurrency } from '../theme/theme';

export function isWebNotificationsSupported(): boolean {
  return (
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    'Notification' in window
  );
}

export function getNotificationPermission(): 'granted' | 'denied' | 'default' | 'unsupported' {
  if (!isWebNotificationsSupported()) return 'unsupported';
  return window.Notification.permission;
}

export async function requestOrderAlertPermission(): Promise<'granted' | 'denied' | 'default' | 'unsupported'> {
  // Always try unlocking audio on user gesture
  playNewOrderChime(true);

  if (!isWebNotificationsSupported()) return 'unsupported';
  try {
    const result = await window.Notification.requestPermission();
    return result;
  } catch {
    return window.Notification.permission;
  }
}

export function playNewOrderChime(silentUnlock = false): void {
  if (Platform.OS !== 'web') {
    if (!silentUnlock) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
    return;
  }

  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    if (silentUnlock) {
      // Very quiet blip to unlock browser audio on tap
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      gain.gain.value = 0.001;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.02);
      return;
    }

    // Crisp two-tone luxury chime (D5 -> A5 -> D6)
    const notes = [587.33, 880, 1174.66];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;

      const start = ctx.currentTime + idx * 0.12;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.22, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.38);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.4);
    });
  } catch {
    // Ignore audio context restrictions
  }
}

export function triggerBrowserOrderNotification(booking: Booking): void {
  if (!isWebNotificationsSupported()) return;
  if (window.Notification.permission !== 'granted') return;

  try {
    new window.Notification(`New Booking: ${booking.bookingCode}`, {
      body: `${booking.customerName} • ${booking.vehicleType} • ${formatCurrency(
        booking.totalPrice
      )} (${booking.scheduledDate} ${booking.scheduledTime})`,
      icon: '/favicon.ico',
      tag: booking.bookingCode,
    });
  } catch {
    // Some mobile browsers require ServiceWorkerRegistration.showNotification
  }
}

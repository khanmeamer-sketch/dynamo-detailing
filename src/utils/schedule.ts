export interface DateOption {
  isoDate: string; // YYYY-MM-DD
  dayShort: string; // Mon
  dayNum: string; // 23
  monthShort: string; // Dec
  isToday: boolean;
  label: string; // Today / Tomorrow / Mon, 23 Dec
}

export interface TimeSlot {
  label: string;
  hour24: number;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const TIME_SLOTS: TimeSlot[] = [
  { label: '07:30 AM', hour24: 7.5 },
  { label: '09:00 AM', hour24: 9 },
  { label: '10:30 AM', hour24: 10.5 },
  { label: '12:00 PM', hour24: 12 },
  { label: '02:00 PM', hour24: 14 },
  { label: '03:30 PM', hour24: 15.5 },
  { label: '05:00 PM', hour24: 17 },
  { label: '06:30 PM', hour24: 18.5 },
];

export function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getUpcomingDates(days = 14): DateOption[] {
  const now = new Date();
  const list: DateOption[] = [];

  for (let i = 0; i < days; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const isoDate = formatIsoDate(d);
    const dayShort = WEEKDAYS[d.getDay()];
    const dayNum = String(d.getDate());
    const monthShort = MONTHS[d.getMonth()];
    const isToday = i === 0;
    const label = isToday ? 'Today' : i === 1 ? 'Tomorrow' : `${dayShort}, ${dayNum} ${monthShort}`;

    list.push({ isoDate, dayShort, dayNum, monthShort, isToday, label });
  }
  return list;
}

export function isSlotAvailable(isoDate: string, slot: TimeSlot): boolean {
  const now = new Date();
  if (isoDate !== formatIsoDate(now)) return true;
  const currentDecimalHour = now.getHours() + now.getMinutes() / 60;
  // Require at least 45 minutes lead time for doorstep dispatch
  return slot.hour24 > currentDecimalHour + 0.75;
}

export function formatReadableDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return isoDate;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const day = d.getDate();
  const month = MONTHS[d.getMonth()];
  let hours = d.getHours();
  const mins = String(d.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${day} ${month}, ${hours}:${mins} ${ampm}`;
}

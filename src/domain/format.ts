const BN = "০১২৩৪৫৬৭৮৯";

export function toBangla(value: number | string): string {
  return String(value).replace(/\d/g, (d) => BN[Number(d)]!);
}

/** Accepts Bangla or English digits. Returns null for anything that is not a whole number. */
export function parseWhole(raw: string): number | null {
  const text = raw.trim().replace(/[০-৯]/g, (d) => String(BN.indexOf(d)));
  // Allow grouped thousands and lakh/crore notation, never arbitrary punctuation.
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})$/.test(text)) return null;
  const digits = text.replace(/,/g, "");
  return digits.length <= 7 ? Number(digits) : null;
}

export function taka(amount: number): string {
  return `${toBangla(amount.toLocaleString("en-IN"))} টাকা`;
}

const ZONE = "Asia/Dhaka";
const HOUR = 3_600_000;
export const DAY = 24 * HOUR;
export const hours = (n: number) => n * HOUR;

/** The calendar day in Dhaka, as YYYY-MM-DD. */
export function dhakaDay(at: Date): string {
  return new Date(at.getTime() + 6 * HOUR).toISOString().slice(0, 10);
}

export function addDays(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
}

/** Reads a datetime-local value as Dhaka time. */
export function fromDhakaInput(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const at = new Date(`${value}:00+06:00`);
  return Number.isNaN(at.getTime()) || toDhakaInput(at) !== value ? null : at;
}

export function toDhakaInput(at: Date): string {
  return new Date(at.getTime() + 6 * HOUR).toISOString().slice(0, 16);
}

export function isDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const at = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(at.getTime()) && at.toISOString().slice(0, 10) === value;
}

const dayFormat = new Intl.DateTimeFormat("bn-BD", { timeZone: ZONE, day: "numeric", month: "long", year: "numeric" });
export function showDay(value: Date | string): string {
  return dayFormat.format(typeof value === "string" ? new Date(`${value}T06:00:00+06:00`) : value);
}

/** The part of day comes first, the way time is said in Bangla: সকাল ১১:৩৮. */
export function showTime(at: Date): string {
  const [h, m] = toDhakaInput(at).slice(11).split(":").map(Number) as [number, number];
  const part = h < 4 ? "রাত" : h < 6 ? "ভোর" : h < 12 ? "সকাল" : h < 15 ? "দুপুর" : h < 18 ? "বিকেল" : h < 20 ? "সন্ধ্যা" : "রাত";
  return `${part} ${toBangla(h % 12 || 12)}:${toBangla(String(m).padStart(2, "0"))}`;
}

const shortDay = new Intl.DateTimeFormat("bn-BD", { timeZone: ZONE, day: "numeric", month: "long" });

export function showDayTime(at: Date): string {
  return `${shortDay.format(at)}, ${showTime(at)}`;
}

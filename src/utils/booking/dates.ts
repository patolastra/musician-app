// Helpers de fecha para Booking. Todas las fechas "de usuario" son yyyy-MM-dd.
import { addDays, differenceInCalendarDays, format, parseISO, isValid } from 'date-fns';

/** Fecha de hoy en formato yyyy-MM-dd. */
export function todayISO(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

/** Suma (o resta) días a una fecha yyyy-MM-dd y devuelve yyyy-MM-dd. */
export function addDaysISO(dateStr: string, n: number): string {
  const d = parseISO(dateStr);
  if (!isValid(d)) return dateStr;
  return format(addDays(d, n), 'yyyy-MM-dd');
}

/** Días calendario desde hoy hasta la fecha dada. Negativo = en el pasado (vencido). */
export function daysFromToday(dateStr: string | null): number | null {
  if (!dateStr) return null;
  const d = parseISO(dateStr);
  if (!isValid(d)) return null;
  return differenceInCalendarDays(d, new Date());
}

/** Días calendario entre dos fechas (b - a). */
export function daysBetween(a: string, b: string): number | null {
  const da = parseISO(a);
  const db = parseISO(b);
  if (!isValid(da) || !isValid(db)) return null;
  return differenceInCalendarDays(db, da);
}

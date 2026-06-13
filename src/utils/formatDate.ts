import { format, parseISO, isValid } from 'date-fns';
import { es } from 'date-fns/locale';

export function formatDate(isoString: string, pattern = "d 'de' MMMM yyyy"): string {
  const d = parseISO(isoString);
  if (!isValid(d)) return isoString;
  return format(d, pattern, { locale: es });
}

export function formatDateTime(isoString: string): string {
  const d = parseISO(isoString);
  if (!isValid(d)) return isoString;
  return format(d, "d MMM yyyy, HH:mm", { locale: es });
}

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

// Seguimiento de mensajes a contactos: saber a quién retomar y cuándo.
// Ligado a Contactos; Booking queda para shows.

export type FollowupStatus =
  | 'esperando'        // 🟡 le escribí, espero respuesta
  | 'respondio'        // 🟢 me respondió
  | 'pausa'            // 💤 en pausa
  | 'cerrado_ok'       // ✓ cerrado bien
  | 'cerrado_sin_exito'; // ✓ quedó en nada

export type TouchKind = 'enviado' | 'recibido';

export interface FollowupTouch {
  id: string;
  kind: TouchKind;
  date: string;   // ISO
  note?: string;
}

export interface Followup {
  id: string;
  contactId: string;
  subject: string;             // de qué se trata (mandar EP, colaboración…)
  status: FollowupStatus;
  nextFollowupDate?: string;   // ISO — cuándo retomar (si está en cola)
  cadenceDays?: number;        // cada cuántos días reagendar al escribir (ritmo elegido)
  touches: FollowupTouch[];    // historial de idas y vueltas (más reciente al final)
  createdAt: string;
  updatedAt: string;
}

/** Días por defecto para agendar el próximo follow-up tras escribir. */
export const FOLLOWUP_DAYS = 7;

/** Plazos ofrecidos con un toque al crear o posponer un seguimiento. */
export const FOLLOWUP_PRESETS: { days: number; label: string }[] = [
  { days: 3, label: '3 días' },
  { days: 7, label: '1 semana' },
  { days: 14, label: '2 semanas' },
  { days: 30, label: '1 mes' },
  { days: 60, label: '2 meses' },
  { days: 90, label: '3 meses' },
  { days: 180, label: '6 meses' },
];

/** Etiqueta en humano de un plazo en días (usa los presets conocidos). */
export function cadenceLabel(days: number): string {
  const preset = FOLLOWUP_PRESETS.find((p) => p.days === days);
  return preset ? preset.label : `${days} días`;
}

export const STATUS_META: Record<FollowupStatus, { label: string; dot: string }> = {
  esperando: { label: 'Esperando respuesta', dot: '🟡' },
  respondio: { label: 'Respondió', dot: '🟢' },
  pausa: { label: 'En pausa', dot: '💤' },
  cerrado_ok: { label: 'Cerrado', dot: '✓' },
  cerrado_sin_exito: { label: 'Sin éxito', dot: '✓' },
};

export function isActive(status: FollowupStatus): boolean {
  return status === 'esperando' || status === 'respondio' || status === 'pausa';
}

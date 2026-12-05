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
  touches: FollowupTouch[];    // historial de idas y vueltas (más reciente al final)
  createdAt: string;
  updatedAt: string;
}

/** Días por defecto para agendar el próximo follow-up tras escribir. */
export const FOLLOWUP_DAYS = 7;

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

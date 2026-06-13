// ─── Booking: Oportunidades ──────────────────────────────────────────────────

export const OPPORTUNITY_TYPES = [
  'municipalidad', 'corporacion_cultural', 'centro_cultural', 'festival',
  'productor', 'manager', 'bar', 'espacio_hibrido', 'ciclo', 'artista',
  'contacto_personal', 'otro',
] as const;
export type OpportunityType = typeof OPPORTUNITY_TYPES[number];

export const OPPORTUNITY_CHANNELS = [
  'referido', 'redes', 'formulario_web', 'email_frio', 'evento_networking',
  'recomendacion_artista', 'convocatoria', 'entrante', 'otro',
] as const;
export type OpportunityChannel = typeof OPPORTUNITY_CHANNELS[number];

// Etapas activas (avanzan el trato) + etapas de cierre (destinos).
export const ACTIVE_STAGES = [
  'prospecto', 'contactada', 'en_conversacion', 'negociacion', 'confirmada',
] as const;
export const CLOSING_STAGES = [
  'realizada', 'en_pausa', 'cerrada_sin_exito',
] as const;
export const OPPORTUNITY_STAGES = [...ACTIVE_STAGES, ...CLOSING_STAGES] as const;
export type OpportunityStage = typeof OPPORTUNITY_STAGES[number];

export type Temperature = 'fria' | 'tibia' | 'caliente';
export type OpportunityPriority = 'alta' | 'media' | 'baja';

export type InteractionType =
  | 'correo' | 'whatsapp' | 'instagram' | 'llamada' | 'reunion' | 'nota' | 'sistema';
export type InteractionDirection = 'enviado' | 'recibido';
export type InteractionOutcome = 'positivo' | 'neutro' | 'negativo' | 'sin_respuesta';

export interface Interaction {
  id: string;
  date: string;                 // cuándo ocurrió (ISO)
  type: InteractionType;
  direction: InteractionDirection | null;
  summary: string;
  outcome: InteractionOutcome | null;
  createdAt: string;
}

export type AttachmentKind = 'link' | 'archivo';

export interface Attachment {
  id: string;
  name: string;
  kind: AttachmentKind;
  url: string;                  // link externo o data-URL (archivos chicos)
  mime?: string;
  size?: number;
  addedAt: string;
}

export interface Opportunity {
  id: string;
  organizationId?: string;                // Etapa 1: aditivo, opcional (compat hacia atrás)
  title?: string;                         // Etapa 1: aditivo, opcional
  name: string;
  type: OpportunityType;
  stage: OpportunityStage;
  temperature: Temperature;
  priority: OpportunityPriority | null;   // pin manual opcional
  channel: OpportunityChannel;
  contactIds: string[];

  nextAction: string;
  nextActionDate: string | null;          // motor del sistema
  firstContactDate: string | null;
  lastContactDate: string | null;
  convocatoriaDate: string | null;

  summary: string;                        // historial resumido (editable)
  notes: string;                          // markdown
  tags: string[];
  potentialValue: number | null;          // cachet estimado (CLP)
  city: string;
  isRecurring: boolean;
  closedReason: string | null;            // requerido si stage = cerrada_sin_exito

  interactions: Interaction[];
  attachments: Attachment[];

  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

// ─── Booking: Organización (Etapa 1, aditivo) ────────────────────────────────
// Representa una relación de largo plazo (municipalidad, centro cultural,
// productor, etc.). En esta etapa la entidad solo se crea/persiste vía backfill;
// ninguna vista la consume todavía.
export interface Organization {
  id: string;
  name: string;
  type: OpportunityType;
  city?: string;
  channel?: OpportunityChannel;
  contactIds: string[];
  isRecurring?: boolean;
  tags?: string[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

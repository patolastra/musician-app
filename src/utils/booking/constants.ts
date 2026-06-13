import type {
  OpportunityType, OpportunityChannel, OpportunityStage, Temperature,
  OpportunityPriority, InteractionType,
} from '../../types/booking';
import {
  OPPORTUNITY_TYPES, OPPORTUNITY_CHANNELS, ACTIVE_STAGES, CLOSING_STAGES,
} from '../../types/booking';

type BadgeColor = 'green' | 'yellow' | 'red' | 'blue' | 'purple' | 'gray' | 'orange';

export const TYPE_LABELS: Record<OpportunityType, string> = {
  municipalidad: 'Municipalidad',
  corporacion_cultural: 'Corporación cultural',
  centro_cultural: 'Centro cultural',
  festival: 'Festival',
  productor: 'Productor/a',
  manager: 'Manager',
  bar: 'Bar',
  espacio_hibrido: 'Espacio híbrido',
  ciclo: 'Ciclo artístico',
  artista: 'Artista',
  contacto_personal: 'Contacto personal',
  otro: 'Otro',
};

export const CHANNEL_LABELS: Record<OpportunityChannel, string> = {
  referido: 'Referido',
  redes: 'Redes sociales',
  formulario_web: 'Formulario web',
  email_frio: 'Email en frío',
  evento_networking: 'Evento / networking',
  recomendacion_artista: 'Recomendación de artista',
  convocatoria: 'Convocatoria',
  entrante: 'Me contactaron',
  otro: 'Otro',
};

export const STAGE_LABELS: Record<OpportunityStage, string> = {
  prospecto: 'Prospecto',
  contactada: 'Contactada',
  en_conversacion: 'En conversación',
  negociacion: 'Negociación',
  confirmada: 'Confirmada',
  realizada: 'Realizada',
  en_pausa: 'En pausa',
  cerrada_sin_exito: 'Cerrada sin éxito',
};

export const STAGE_COLORS: Record<OpportunityStage, BadgeColor> = {
  prospecto: 'gray',
  contactada: 'blue',
  en_conversacion: 'purple',
  negociacion: 'yellow',
  confirmada: 'green',
  realizada: 'green',
  en_pausa: 'orange',
  cerrada_sin_exito: 'red',
};

export const TEMPERATURE_LABELS: Record<Temperature, string> = {
  fria: 'Fría', tibia: 'Tibia', caliente: 'Caliente',
};
export const TEMPERATURE_EMOJI: Record<Temperature, string> = {
  fria: '🧊', tibia: '🌤️', caliente: '🔥',
};
export const TEMPERATURE_COLORS: Record<Temperature, BadgeColor> = {
  fria: 'blue', tibia: 'yellow', caliente: 'red',
};

export const PRIORITY_LABELS: Record<OpportunityPriority, string> = {
  alta: 'Alta', media: 'Media', baja: 'Baja',
};
export const PRIORITY_COLORS: Record<OpportunityPriority, BadgeColor> = {
  alta: 'red', media: 'yellow', baja: 'gray',
};

export const INTERACTION_LABELS: Record<InteractionType, string> = {
  correo: 'Correo', whatsapp: 'WhatsApp', instagram: 'Instagram',
  llamada: 'Llamada', reunion: 'Reunión', nota: 'Nota', sistema: 'Sistema',
};

// Opciones listas para usar en <Select>.
export const TYPE_OPTIONS = OPPORTUNITY_TYPES.map((v) => ({ value: v, label: TYPE_LABELS[v] }));
export const CHANNEL_OPTIONS = OPPORTUNITY_CHANNELS.map((v) => ({ value: v, label: CHANNEL_LABELS[v] }));
export const ACTIVE_STAGE_OPTIONS = ACTIVE_STAGES.map((v) => ({ value: v, label: STAGE_LABELS[v] }));
export const ALL_STAGE_OPTIONS = [...ACTIVE_STAGES, ...CLOSING_STAGES].map((v) => ({ value: v, label: STAGE_LABELS[v] }));
export const TEMPERATURE_OPTIONS = (['fria', 'tibia', 'caliente'] as Temperature[]).map((v) => ({
  value: v, label: `${TEMPERATURE_EMOJI[v]} ${TEMPERATURE_LABELS[v]}`,
}));

// Umbral de estancamiento (días sin interacción) por etapa activa.
export const STAGNATION_DAYS: Partial<Record<OpportunityStage, number>> = {
  contactada: 7,
  en_conversacion: 14,
  negociacion: 10,
};

// Ventana para mostrar convocatorias próximas (días).
export const CONVOCATORIA_WINDOW_DAYS = 21;

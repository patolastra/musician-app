// Motor de atención: lógica derivada (pura) que responde "¿qué hago esta semana?".
import type { Opportunity, OpportunityStage } from '../../types/booking';
import { ACTIVE_STAGES } from '../../types/booking';
import { daysFromToday } from './dates';
import { STAGNATION_DAYS, CONVOCATORIA_WINDOW_DAYS } from './constants';

const WEEK_WINDOW = 7;          // "esta semana" = próximos 7 días
export const MINUTES_PER_ITEM = 5;

const ACTIVE: ReadonlySet<OpportunityStage> = new Set(ACTIVE_STAGES);

export function isArchived(o: Opportunity): boolean {
  return o.archivedAt != null;
}
export function isActive(o: Opportunity): boolean {
  return ACTIVE.has(o.stage) && !isArchived(o);
}
export function isClosed(o: Opportunity): boolean {
  return o.stage === 'cerrada_sin_exito';
}

export function activeOpportunities(list: Opportunity[]): Opportunity[] {
  return list.filter(isActive);
}

/** Días desde el último contacto (o desde la creación si nunca hubo). */
export function daysSinceActivity(o: Opportunity): number {
  const ref = o.lastContactDate ?? o.createdAt.split('T')[0];
  const d = daysFromToday(ref);
  return d == null ? 0 : Math.max(0, -d);
}

export function isOverdue(o: Opportunity): boolean {
  if (!isActive(o) || !o.nextActionDate) return false;
  const d = daysFromToday(o.nextActionDate);
  return d != null && d < 0;
}

export function dueThisWeek(o: Opportunity): boolean {
  if (!isActive(o) || !o.nextActionDate) return false;
  const d = daysFromToday(o.nextActionDate);
  return d != null && d >= 0 && d <= WEEK_WINDOW;
}

export function hasNoNextStep(o: Opportunity): boolean {
  return isActive(o) && !o.nextActionDate;
}

export function isStagnant(o: Opportunity): boolean {
  if (!isActive(o)) return false;
  const threshold = STAGNATION_DAYS[o.stage];
  if (threshold == null) return false;
  return daysSinceActivity(o) >= threshold;
}

export function convocatoriaSoon(o: Opportunity): boolean {
  if (isArchived(o) || isClosed(o) || !o.convocatoriaDate) return false;
  const d = daysFromToday(o.convocatoriaDate);
  return d != null && d >= 0 && d <= CONVOCATORIA_WINDOW_DAYS;
}

const TEMP_WEIGHT = { caliente: 30, tibia: 15, fria: 5 } as const;
const STAGE_WEIGHT: Record<OpportunityStage, number> = {
  negociacion: 25, confirmada: 20, en_conversacion: 15, contactada: 10, prospecto: 5,
  realizada: 0, en_pausa: 0, cerrada_sin_exito: 0,
};
const PRIORITY_BOOST = { alta: 60, media: 30, baja: 10 } as const;

/** Puntaje de atención: ordena la Vista Semanal y "requieren seguimiento". */
export function attentionScore(o: Opportunity): number {
  let score = 0;
  const due = o.nextActionDate ? daysFromToday(o.nextActionDate) : null;
  if (due != null) {
    if (due < 0) score += 100 + Math.min(60, -due);     // vencida (cuanto más vieja, más)
    else if (due <= WEEK_WINDOW) score += 50 + (WEEK_WINDOW - due);
  }
  score += TEMP_WEIGHT[o.temperature];
  score += STAGE_WEIGHT[o.stage];
  if (convocatoriaSoon(o)) {
    const d = daysFromToday(o.convocatoriaDate) ?? CONVOCATORIA_WINDOW_DAYS;
    score += 40 + (CONVOCATORIA_WINDOW_DAYS - d);
  }
  if (isStagnant(o)) score += 20;
  if (hasNoNextStep(o)) score += 15;
  if (o.priority) score += PRIORITY_BOOST[o.priority];
  return score;
}

const byScore = (a: Opportunity, b: Opportunity) => attentionScore(b) - attentionScore(a);

export interface WeekSection {
  key: string;
  title: string;
  hint: string;
  items: Opportunity[];
}

export interface WeekPlan {
  sections: WeekSection[];
  total: number;
  estimatedMinutes: number;
}

/** Construye el plan de "Mi hora": secciones priorizadas, sin duplicar oportunidades. */
export function buildWeekPlan(list: Opportunity[]): WeekPlan {
  const active = activeOpportunities(list);
  const seen = new Set<string>();
  const take = (pred: (o: Opportunity) => boolean): Opportunity[] => {
    const items = active.filter((o) => !seen.has(o.id) && pred(o)).sort(byScore);
    items.forEach((o) => seen.add(o.id));
    return items;
  };

  const sections: WeekSection[] = [
    { key: 'atrasadas', title: '🔴 Atrasadas', hint: 'Acción vencida — hacé esto primero', items: take(isOverdue) },
    { key: 'semana', title: '🟠 Vencen esta semana', hint: 'Próxima acción dentro de 7 días', items: take(dueThisWeek) },
    { key: 'convocatorias', title: '📣 Convocatorias por cerrar', hint: 'Postulaciones con deadline próximo', items: take(convocatoriaSoon) },
    { key: 'calientes', title: '🔥 Calientes sin próximo paso', hint: 'Oportunidades calientes que necesitan que definas el siguiente paso', items: take((o) => o.temperature === 'caliente' && hasNoNextStep(o)) },
    { key: 'estancadas', title: '🧊 Estancadas', hint: 'Sin movimiento hace rato — dales un toque o pausalas', items: take(isStagnant) },
  ].filter((s) => s.items.length > 0);

  const total = sections.reduce((acc, s) => acc + s.items.length, 0);
  return { sections, total, estimatedMinutes: total * MINUTES_PER_ITEM };
}

/** Para el dashboard: lo que requiere seguimiento (vencidas + esta semana), ordenado. */
export function needsAttention(list: Opportunity[]): Opportunity[] {
  return activeOpportunities(list)
    .filter((o) => isOverdue(o) || dueThisWeek(o))
    .sort(byScore);
}

export function hotActive(list: Opportunity[]): Opportunity[] {
  return activeOpportunities(list).filter((o) => o.temperature === 'caliente').sort(byScore);
}

export function stagnant(list: Opportunity[]): Opportunity[] {
  return activeOpportunities(list).filter(isStagnant).sort(byScore);
}

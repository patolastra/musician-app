import type { Opportunity, Organization } from '../../types/booking';
import type { Show } from '../../types/shows';
import type { Task } from '../../types/tasks';
import { todayISO } from './dates';
import { isActive, isArchived, isClosed } from './attentionEngine';
import { resolveIdentity, buildOrgIndex } from './identity';

export type CalendarKind =
  | 'accion' | 'convocatoria' | 'evento_futuro' | 'evento_realizado' | 'tarea';

export interface CalendarEvent {
  id: string;
  date: string;            // yyyy-MM-dd
  kind: CalendarKind;
  title: string;
  oppId?: string;          // si aplica, para navegar al detalle
}

export const CALENDAR_KIND_META: Record<CalendarKind, { label: string; dot: string }> = {
  accion: { label: 'Acciones / follow-ups', dot: 'bg-violet-500' },
  convocatoria: { label: 'Convocatorias', dot: 'bg-orange-500' },
  evento_futuro: { label: 'Eventos futuros', dot: 'bg-green-500' },
  evento_realizado: { label: 'Eventos realizados', dot: 'bg-gray-400' },
  tarea: { label: 'Tareas', dot: 'bg-blue-500' },
};

export function buildCalendarFeed(
  opps: Opportunity[],
  shows: Show[],
  tasks: Task[],
  organizations: Organization[],
): CalendarEvent[] {
  const today = todayISO();
  const index = buildOrgIndex(organizations);
  const events: CalendarEvent[] = [];

  opps.forEach((o) => {
    const name = resolveIdentity(o, index).name;
    if (isActive(o) && o.nextActionDate) {
      events.push({ id: `act-${o.id}`, date: o.nextActionDate, kind: 'accion', title: `${name}: ${o.nextAction || 'Próxima acción'}`, oppId: o.id });
    }
    if (!isArchived(o) && !isClosed(o) && o.convocatoriaDate) {
      events.push({ id: `conv-${o.id}`, date: o.convocatoriaDate, kind: 'convocatoria', title: `Convocatoria: ${name}`, oppId: o.id });
    }
  });

  shows.forEach((s) => {
    if (s.status === 'cancelado' || !s.date) return;
    const future = s.date >= today;
    events.push({
      id: `show-${s.id}`,
      date: s.date,
      kind: future ? 'evento_futuro' : 'evento_realizado',
      title: `${s.title}${s.venue ? ` @ ${s.venue}` : ''}`,
      oppId: s.opportunityId,
    });
  });

  tasks.forEach((t) => {
    if (!t.dueDate || t.status === 'completada') return;
    events.push({ id: `task-${t.id}`, date: t.dueDate, kind: 'tarea', title: t.title, oppId: t.opportunityId });
  });

  return events.sort((a, b) => a.date.localeCompare(b.date));
}

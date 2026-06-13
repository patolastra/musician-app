import type { Opportunity, OpportunityType, OpportunityChannel, Organization } from '../../types/booking';
import { ACTIVE_STAGES } from '../../types/booking';
import type { Show } from '../../types/shows';
import type { Transaction } from '../../types/finances';
import { daysBetween } from './dates';
import { resolveIdentity, buildOrgIndex } from './identity';

const inRange = (date: string | null | undefined, from: string, to: string) =>
  !!date && date >= from && date <= to;

const reachedDeal = (o: Opportunity) =>
  o.stage === 'confirmada' || o.stage === 'realizada';
const wasContacted = (o: Opportunity) =>
  o.firstContactDate != null || o.stage !== 'prospecto';
const gotReply = (o: Opportunity) =>
  o.interactions.some((i) => i.direction === 'recibido');

export interface FunnelRow { stage: string; count: number; }
export interface ConversionRow { key: string; total: number; confirmadas: number; rate: number; }

export interface MetricsResult {
  contactadas: number;             // primer contacto dentro del rango
  fechasObtenidas: number;         // shows confirmados (ligados a oportunidad) en el rango
  ingresosBooking: number;         // ingresos de shows nacidos de booking, en el rango
  interaccionesRango: number;      // actividad (interacciones no-sistema) en el rango
  tasaConversion: number;          // contactadas → confirmadas (histórico)
  tasaRespuesta: number;           // contactadas → respondieron (histórico)
  diasPromedioAFecha: number | null;
  activasTotal: number;
  valorPipeline: number;           // Σ potentialValue × peso(temperatura), activas
  funnel: FunnelRow[];
  porTipo: ConversionRow[];
  porCanal: ConversionRow[];
  motivosCierre: { reason: string; count: number }[];
}

const TEMP_WEIGHT = { caliente: 1, tibia: 0.5, fria: 0.2 } as const;

const STAGE_LABEL: Record<string, string> = {
  prospecto: 'Prospecto', contactada: 'Contactada', en_conversacion: 'En conversación',
  negociacion: 'Negociación', confirmada: 'Confirmada',
};

export function computeMetrics(
  opps: Opportunity[],
  shows: Show[],
  transactions: Transaction[],
  organizations: Organization[],
  from: string,
  to: string,
  typeLabel: (t: OpportunityType) => string,
  channelLabel: (c: OpportunityChannel) => string,
): MetricsResult {
  const orgIndex = buildOrgIndex(organizations);
  const bookingShowIds = new Set(shows.filter((s) => s.opportunityId).map((s) => s.id));

  const contactadas = opps.filter((o) => inRange(o.firstContactDate, from, to)).length;

  const fechasObtenidas = shows.filter(
    (s) => s.opportunityId && s.status !== 'cancelado' && inRange(s.date, from, to)
  ).length;

  const ingresosBooking = transactions
    .filter((t) => t.type === 'ingreso' && t.showId && bookingShowIds.has(t.showId) && inRange(t.date, from, to))
    .reduce((acc, t) => acc + t.amount, 0);

  const interaccionesRango = opps.reduce(
    (acc, o) => acc + o.interactions.filter((i) => i.type !== 'sistema' && inRange(i.date, from, to)).length,
    0
  );

  const contactadasHist = opps.filter(wasContacted);
  const confirmadasHist = contactadasHist.filter(reachedDeal);
  const respondieron = contactadasHist.filter(gotReply);
  const tasaConversion = contactadasHist.length ? confirmadasHist.length / contactadasHist.length : 0;
  const tasaRespuesta = contactadasHist.length ? respondieron.length / contactadasHist.length : 0;

  // Tiempo primer contacto → primera fecha confirmada ligada.
  const showByOpp = new Map<string, Show[]>();
  shows.forEach((s) => {
    if (!s.opportunityId) return;
    const arr = showByOpp.get(s.opportunityId) ?? [];
    arr.push(s);
    showByOpp.set(s.opportunityId, arr);
  });
  const spans: number[] = [];
  opps.forEach((o) => {
    if (!o.firstContactDate) return;
    const linked = (showByOpp.get(o.id) ?? []).filter((s) => s.status !== 'cancelado');
    if (!linked.length) return;
    const earliest = linked.map((s) => s.date).sort()[0];
    const d = daysBetween(o.firstContactDate, earliest);
    if (d != null && d >= 0) spans.push(d);
  });
  const diasPromedioAFecha = spans.length
    ? Math.round(spans.reduce((a, b) => a + b, 0) / spans.length)
    : null;

  const activas = opps.filter((o) => !o.archivedAt && (ACTIVE_STAGES as readonly string[]).includes(o.stage));

  const funnel: FunnelRow[] = ACTIVE_STAGES.map((stage) => ({
    stage: STAGE_LABEL[stage] ?? stage,
    count: activas.filter((o) => o.stage === stage).length,
  }));

  const groupConversion = <K extends string>(
    keyOf: (o: Opportunity) => K, labelOf: (k: K) => string
  ): ConversionRow[] => {
    const map = new Map<K, { total: number; confirmadas: number }>();
    contactadasHist.forEach((o) => {
      const k = keyOf(o);
      const cur = map.get(k) ?? { total: 0, confirmadas: 0 };
      cur.total += 1;
      if (reachedDeal(o)) cur.confirmadas += 1;
      map.set(k, cur);
    });
    return [...map.entries()]
      .map(([k, v]) => ({ key: labelOf(k), total: v.total, confirmadas: v.confirmadas, rate: v.total ? v.confirmadas / v.total : 0 }))
      .sort((a, b) => b.confirmadas - a.confirmadas || b.total - a.total);
  };

  const motivosMap = new Map<string, number>();
  opps.filter((o) => o.stage === 'cerrada_sin_exito' && o.closedReason)
    .forEach((o) => motivosMap.set(o.closedReason!, (motivosMap.get(o.closedReason!) ?? 0) + 1));

  return {
    contactadas,
    fechasObtenidas,
    ingresosBooking,
    interaccionesRango,
    tasaConversion,
    tasaRespuesta,
    diasPromedioAFecha,
    activasTotal: activas.length,
    valorPipeline: activas.reduce((acc, o) => acc + (o.potentialValue ?? 0) * TEMP_WEIGHT[o.temperature], 0),
    funnel,
    porTipo: groupConversion((o) => resolveIdentity(o, orgIndex).type, typeLabel),
    porCanal: groupConversion((o) => resolveIdentity(o, orgIndex).channel, channelLabel),
    motivosCierre: [...motivosMap.entries()].map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count),
  };
}

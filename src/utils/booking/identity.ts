// ─── 2B · Capa de lectura de identidad ───────────────────────────────────────
// Fuente de verdad para name/type/city/channel al MOSTRAR (y al generar Shows).
// Regla: si la oportunidad tiene organizationId y esa organización existe, usar
// los datos de la Organization; si no, fallback a los campos legacy del Opportunity.
//
// LIMITACIÓN TEMPORAL ACEPTADA (deuda técnica de 2B, decisión D1 opción a):
// si una oportunidad enlazada a una Organization existente modifica
// name/type/city/channel, el cambio queda solo en el Opportunity y NO será
// visible en las vistas que ya leen desde Organization. Se resolverá al
// introducir la edición de organizaciones / cortar la escritura legacy.
import type {
  Opportunity, Organization, OpportunityType, OpportunityChannel,
} from '../../types/booking';

export interface ResolvedIdentity {
  name: string;
  type: OpportunityType;
  city: string;
  channel: OpportunityChannel;
}

export type OrgIndex = Map<string, Organization>;

export function buildOrgIndex(organizations: Organization[]): OrgIndex {
  return new Map(organizations.map((o) => [o.id, o]));
}

export function resolveIdentity(opp: Opportunity, index: OrgIndex): ResolvedIdentity {
  const org = opp.organizationId ? index.get(opp.organizationId) : undefined;
  return {
    name: org?.name ?? opp.name,
    type: org?.type ?? opp.type,
    city: org?.city ?? opp.city,
    channel: org?.channel ?? opp.channel,
  };
}

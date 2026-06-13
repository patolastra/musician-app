import { useOpportunitiesStore } from '../../stores/useOpportunitiesStore';
import { useOrganizationsStore } from '../../stores/useOrganizationsStore';

// ─── Etapa 1 · Backfill de Organización ──────────────────────────────────────
// Por cada Opportunity existente que aún no tenga `organizationId`, crea una
// Organization derivada de sus campos actuales y la enlaza.
//
// Idempotente: solo procesa oportunidades sin `organizationId`. Si ya fueron
// migradas (o no hay oportunidades), no hace nada y no crea duplicados al
// ejecutarse de nuevo. Seguro ante datos previos: nunca elimina ni reescribe
// campos existentes, solo agrega el enlace. Tolerante a fallos: cualquier error
// se captura para no afectar el arranque de la app.
export function runOrganizationBackfill(): void {
  try {
    const opp = useOpportunitiesStore.getState();
    const org = useOrganizationsStore.getState();

    const pending = opp.opportunities.filter((o) => !o.organizationId);
    if (pending.length === 0) return;

    for (const o of pending) {
      const organizationId = org.addOrganization({
        name: o.name,
        type: o.type,
        city: o.city,
        channel: o.channel,
        contactIds: o.contactIds,
        isRecurring: o.isRecurring,
      });
      opp.updateOpportunity(o.id, { organizationId });
    }
  } catch {
    // No interrumpir el arranque si la migración falla.
  }
}

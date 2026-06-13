import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { useOpportunitiesStore } from '../../stores/useOpportunitiesStore';
import { useOrganizationsStore } from '../../stores/useOrganizationsStore';
import type { Opportunity, OpportunityStage } from '../../types/booking';
import { ACTIVE_STAGES } from '../../types/booking';
import Badge from '../../components/ui/Badge';
import { STAGE_LABELS, TYPE_LABELS, TEMPERATURE_EMOJI } from '../../utils/booking/constants';
import { daysSinceActivity, isStagnant, hasNoNextStep } from '../../utils/booking/attentionEngine';
import { resolveIdentity, buildOrgIndex, type OrgIndex } from '../../utils/booking/identity';

const MOVE_STAGES: OpportunityStage[] = [...ACTIVE_STAGES, 'realizada', 'en_pausa'];

function BoardCard({ opp, onOpen, index }: { opp: Opportunity; onOpen: () => void; index: OrgIndex }) {
  const setStage = useOpportunitiesStore((s) => s.setStage);
  const ident = resolveIdentity(opp, index);
  const dias = daysSinceActivity(opp);

  return (
    <div onClick={onOpen}
      className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 shadow-sm cursor-pointer hover:shadow-md transition-shadow flex flex-col gap-2">
      <div className="flex items-start justify-between gap-2">
        <span className="text-sm font-medium text-gray-900 dark:text-gray-100 leading-snug">{ident.name}</span>
        <span title="temperatura" className="shrink-0">{TEMPERATURE_EMOJI[opp.temperature]}</span>
      </div>
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-xs text-gray-400 dark:text-gray-500">{TYPE_LABELS[ident.type]}</span>
        {isStagnant(opp) && <Badge color="orange">estancada</Badge>}
        {hasNoNextStep(opp) && <Badge color="gray">sin paso</Badge>}
      </div>
      {opp.nextAction && <p className="text-xs text-gray-500 dark:text-gray-400 truncate">→ {opp.nextAction}</p>}
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-gray-400 dark:text-gray-500">{dias}d sin mover</span>
        <select
          value={opp.stage}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => setStage(opp.id, e.target.value as OpportunityStage)}
          className="text-xs border border-gray-200 dark:border-gray-700 rounded px-1.5 py-1 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 focus:outline-none"
        >
          {MOVE_STAGES.map((s) => <option key={s} value={s}>{STAGE_LABELS[s]}</option>)}
        </select>
      </div>
    </div>
  );
}

export default function BoardView() {
  const navigate = useNavigate();
  const opportunities = useOpportunitiesStore((s) => s.opportunities);
  const organizations = useOrganizationsStore((s) => s.organizations);
  const orgIndex = buildOrgIndex(organizations);
  const [showClosed, setShowClosed] = useState(false);

  const active = opportunities.filter((o) => !o.archivedAt);
  const columns: OpportunityStage[] = showClosed
    ? [...ACTIVE_STAGES, 'realizada', 'en_pausa', 'cerrada_sin_exito']
    : [...ACTIVE_STAGES];

  return (
    <div className="flex flex-col gap-3">
      <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300 cursor-pointer w-fit">
        <input type="checkbox" checked={showClosed} onChange={(e) => setShowClosed(e.target.checked)} className="rounded" />
        Mostrar etapas de cierre
      </label>

      <div className="flex gap-3 overflow-x-auto pb-2">
        {columns.map((stage) => {
          const items = active.filter((o) => o.stage === stage);
          return (
            <div key={stage} className="bg-gray-50 dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-3 w-64 shrink-0">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200">{STAGE_LABELS[stage]}</h2>
                <span className="text-xs bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-full px-2 py-0.5">{items.length}</span>
              </div>
              <div className="flex flex-col gap-2">
                {items.length === 0 ? (
                  <p className="text-xs text-gray-400 dark:text-gray-500 italic">—</p>
                ) : (
                  items.map((opp) => <BoardCard key={opp.id} opp={opp} onOpen={() => navigate(`/booking/op/${opp.id}`)} index={orgIndex} />)
                )}
              </div>
            </div>
          );
        })}
      </div>

      {opportunities.length === 0 && (
        <div className="flex items-center gap-2 text-sm text-gray-400 dark:text-gray-500 mt-2">
          <AlertTriangle size={16} /> Aún no hay oportunidades. Creá la primera con "Nueva oportunidad".
        </div>
      )}
    </div>
  );
}

import { useNavigate } from 'react-router-dom';
import { Send, Reply, Clock, CheckCircle2 } from 'lucide-react';
import { useOpportunitiesStore } from '../../stores/useOpportunitiesStore';
import { useShowsStore } from '../../stores/useShowsStore';
import { useOrganizationsStore } from '../../stores/useOrganizationsStore';
import type { Opportunity } from '../../types/booking';
import Badge from '../../components/ui/Badge';
import { buildWeekPlan, hotActive, needsAttention } from '../../utils/booking/attentionEngine';
import { addDaysISO, daysFromToday, todayISO } from '../../utils/booking/dates';
import { TYPE_LABELS, STAGE_LABELS, STAGE_COLORS, TEMPERATURE_EMOJI } from '../../utils/booking/constants';
import { resolveIdentity, buildOrgIndex, type OrgIndex } from '../../utils/booking/identity';

function dueLabel(date: string | null): string {
  const d = daysFromToday(date);
  if (d == null) return 'Sin fecha';
  if (d < 0) return `Atrasada ${-d}d`;
  if (d === 0) return 'Hoy';
  if (d === 1) return 'Mañana';
  return `En ${d}d`;
}

function Kpi({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4">
      <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{value}</p>
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{label}</p>
    </div>
  );
}

function ActionRow({ opp, onOpen, index }: { opp: Opportunity; onOpen: () => void; index: OrgIndex }) {
  const { logSent, logReply, setNextAction } = useOpportunitiesStore();
  const ident = resolveIdentity(opp, index);
  const overdue = (daysFromToday(opp.nextActionDate) ?? 0) < 0;

  const stop = (fn: () => void) => (e: React.MouseEvent) => { e.stopPropagation(); fn(); };

  return (
    <div
      onClick={onOpen}
      className="flex items-center gap-3 px-4 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-sm cursor-pointer hover:shadow-md transition-shadow"
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-gray-900 dark:text-gray-100 truncate">{ident.name}</span>
          <span className="text-xs text-gray-400 dark:text-gray-500">{TYPE_LABELS[ident.type]}</span>
          <span title="temperatura">{TEMPERATURE_EMOJI[opp.temperature]}</span>
          <Badge color={STAGE_COLORS[opp.stage]}>{STAGE_LABELS[opp.stage]}</Badge>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-300 truncate mt-0.5">
          {opp.nextAction || <span className="italic text-gray-400 dark:text-gray-500">Definir próximo paso</span>}
        </p>
      </div>
      {opp.nextActionDate && (
        <span className={`text-xs whitespace-nowrap ${overdue ? 'text-red-600 dark:text-red-400 font-semibold' : 'text-gray-400 dark:text-gray-500'}`}>
          {dueLabel(opp.nextActionDate)}
        </span>
      )}
      <div className="flex gap-1 shrink-0">
        <button title="Registré un toque (envío)" onClick={stop(() => logSent(opp.id, ''))}
          className="p-1.5 text-gray-400 dark:text-gray-500 hover:text-violet-600 dark:hover:text-violet-400 transition-colors"><Send size={15} /></button>
        <button title="Respondió" onClick={stop(() => logReply(opp.id, ''))}
          className="p-1.5 text-gray-400 dark:text-gray-500 hover:text-green-600 dark:hover:text-green-400 transition-colors"><Reply size={15} /></button>
        <button title="Posponer 7 días" onClick={stop(() => setNextAction(opp.id, opp.nextAction || 'Seguimiento', addDaysISO(todayISO(), 7)))}
          className="p-1.5 text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"><Clock size={15} /></button>
      </div>
    </div>
  );
}

export default function WeekView() {
  const navigate = useNavigate();
  const opportunities = useOpportunitiesStore((s) => s.opportunities);
  const shows = useShowsStore((s) => s.shows);
  const organizations = useOrganizationsStore((s) => s.organizations);
  const orgIndex = buildOrgIndex(organizations);

  const plan = buildWeekPlan(opportunities);
  const today = todayISO();
  const proximasFechas = shows.filter((s) => s.opportunityId && s.status !== 'cancelado' && s.date >= today).length;
  const calientes = hotActive(opportunities).length;
  const seguimiento = needsAttention(opportunities).length;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi value={plan.total} label={`acciones esta semana · ~${plan.estimatedMinutes} min`} />
        <Kpi value={seguimiento} label="requieren seguimiento" />
        <Kpi value={calientes} label="oportunidades calientes" />
        <Kpi value={proximasFechas} label="fechas próximas confirmadas" />
      </div>

      {plan.total === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <CheckCircle2 size={40} className="text-green-500 mb-3" />
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Todo al día por esta semana ✅</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 max-w-xs">No hay acciones pendientes. Buen momento para sumar nuevas oportunidades.</p>
        </div>
      ) : (
        plan.sections.map((section) => (
          <div key={section.key}>
            <div className="flex items-baseline gap-2 mb-2">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{section.title}</h2>
              <span className="text-xs text-gray-400 dark:text-gray-500">{section.items.length}</span>
            </div>
            <p className="text-xs text-gray-400 dark:text-gray-500 mb-2">{section.hint}</p>
            <div className="flex flex-col gap-2">
              {section.items.map((opp) => (
                <ActionRow key={opp.id} opp={opp} onOpen={() => navigate(`/booking/op/${opp.id}`)} index={orgIndex} />
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

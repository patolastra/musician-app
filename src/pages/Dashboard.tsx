import { useNavigate } from 'react-router-dom';
import { parseISO, startOfDay, differenceInCalendarDays } from 'date-fns';
import { CalendarDays, DollarSign, CheckSquare, Music2, Disc3, TrendingUp, TrendingDown, Bell, ChevronRight } from 'lucide-react';
import { useShowsStore } from '../stores/useShowsStore';
import { useFinancesStore } from '../stores/useFinancesStore';
import { useTasksStore } from '../stores/useTasksStore';
import { useRepertoireStore } from '../stores/useRepertoireStore';
import { useProjectsStore } from '../stores/useProjectsStore';
import { useFollowupsStore } from '../stores/useFollowupsStore';
import Badge from '../components/ui/Badge';
import { formatDate } from '../utils/formatDate';
import { formatCurrency } from '../utils/formatCurrency';

export default function Dashboard() {
  const { shows } = useShowsStore();
  const { getTotalIngresos, getTotalGastos, getBalance } = useFinancesStore();
  const { tasks } = useTasksStore();
  const { songs } = useRepertoireStore();
  const { projects } = useProjectsStore();
  const followups = useFollowupsStore((s) => s.followups);
  const navigate = useNavigate();

  // Follow-ups por retomar: vencidos + los que caen dentro de los próximos 7 días.
  const hoy0 = startOfDay(new Date());
  const activos = followups.filter((f) => f.status === 'esperando' || f.status === 'pausa');
  const fuVencidos = activos.filter((f) => f.nextFollowupDate && startOfDay(parseISO(f.nextFollowupDate)) < hoy0).length;
  const fuEstaSemana = activos.filter((f) => {
    if (!f.nextFollowupDate) return false;
    const d = differenceInCalendarDays(startOfDay(parseISO(f.nextFollowupDate)), hoy0);
    return d >= 0 && d <= 7;
  }).length;
  const fuPorRetomar = fuVencidos + fuEstaSemana;

  const today = new Date().toISOString().split('T')[0];
  const upcomingShows = shows
    .filter((s) => s.date >= today && s.status !== 'cancelado')
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);

  const pendingTasks = tasks
    .filter((t) => t.status !== 'completada')
    .sort((a, b) => ({ alta: 0, media: 1, baja: 2 }[a.priority] - { alta: 0, media: 1, baja: 2 }[b.priority]))
    .slice(0, 5);

  const balance = getBalance();
  const ingresos = getTotalIngresos();
  const gastos = getTotalGastos();

  const showStatusColor = { confirmado: 'green', pendiente: 'yellow', cancelado: 'red' } as const;
  const taskPriorityColor = { alta: 'red', media: 'yellow', baja: 'gray' } as const;

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Dashboard</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">{new Date().toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
      </div>

      {/* Aviso de follow-ups por retomar */}
      {fuPorRetomar > 0 && (
        <button
          onClick={() => navigate('/contactos', { state: { tab: 'followups' } })}
          className={`w-full mb-6 flex items-center justify-between gap-3 rounded-xl border p-4 text-left transition-colors ${
            fuVencidos > 0
              ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900/50 hover:bg-red-100 dark:hover:bg-red-950/60'
              : 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/30'
          }`}
        >
          <span className="flex items-center gap-2 text-sm font-medium text-gray-800 dark:text-gray-100">
            <Bell size={18} className={fuVencidos > 0 ? 'text-red-600 dark:text-red-400' : 'text-amber-600 dark:text-amber-400'} />
            Tenés <b>{fuPorRetomar}</b> follow-up{fuPorRetomar !== 1 ? 's' : ''} por retomar esta semana
            {fuVencidos > 0 && <span className="text-red-600 dark:text-red-400 font-semibold">· {fuVencidos} vencido{fuVencidos !== 1 ? 's' : ''}</span>}
          </span>
          <span className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 shrink-0">ver <ChevronRight size={14} /></span>
        </button>
      )}

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KPICard icon={<CalendarDays size={20} className="text-violet-600 dark:text-violet-400" />} label="Próximos shows" value={upcomingShows.length} sub="confirmados o pendientes" />
        <KPICard icon={<CheckSquare size={20} className="text-blue-600 dark:text-blue-400" />} label="Tareas activas" value={pendingTasks.length} sub="sin completar" />
        <KPICard icon={<Music2 size={20} className="text-green-600 dark:text-green-400" />} label="Canciones" value={songs.length} sub="en repertorio" />
        <KPICard icon={<Disc3 size={20} className="text-orange-600 dark:text-orange-400" />} label="Proyectos" value={projects.length} sub="en total" />
      </div>

      {/* Finance snapshot */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4 flex items-center gap-3">
          <div className="p-2 bg-green-50 dark:bg-green-900/20 rounded-lg"><TrendingUp size={18} className="text-green-600 dark:text-green-400" /></div>
          <div><p className="text-xs text-gray-500 dark:text-gray-400">Ingresos totales</p><p className="font-bold text-green-700 dark:text-green-400">{formatCurrency(ingresos)}</p></div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4 flex items-center gap-3">
          <div className="p-2 bg-red-50 dark:bg-red-900/20 rounded-lg"><TrendingDown size={18} className="text-red-600 dark:text-red-400" /></div>
          <div><p className="text-xs text-gray-500 dark:text-gray-400">Gastos totales</p><p className="font-bold text-red-700 dark:text-red-400">{formatCurrency(gastos)}</p></div>
        </div>
        <div className={`rounded-xl border shadow-sm p-4 flex items-center gap-3 ${balance >= 0 ? 'bg-violet-50 dark:bg-violet-900/20 border-violet-200 dark:border-violet-800' : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900/50'}`}>
          <div className={`p-2 rounded-lg ${balance >= 0 ? 'bg-violet-100 dark:bg-violet-900/40' : 'bg-red-100 dark:bg-red-900/20'}`}><DollarSign size={18} className={balance >= 0 ? 'text-violet-700 dark:text-violet-300' : 'text-red-700 dark:text-red-400'} /></div>
          <div><p className="text-xs text-gray-500 dark:text-gray-400">Balance</p><p className={`font-bold ${balance >= 0 ? 'text-violet-700 dark:text-violet-300' : 'text-red-700 dark:text-red-400'}`}>{formatCurrency(balance)}</p></div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Upcoming shows */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4">
          <h2 className="font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2"><CalendarDays size={16} className="text-violet-600 dark:text-violet-400" /> Próximos shows</h2>
          {upcomingShows.length === 0 ? (
            <p className="text-sm text-gray-400 dark:text-gray-500">No hay shows próximos.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {upcomingShows.map((s) => (
                <div key={s.id} className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-700 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{s.title}</p>
                    <p className="text-xs text-gray-400 dark:text-gray-500">{s.venue} • {formatDate(s.date, 'd MMM')}</p>
                  </div>
                  <Badge color={showStatusColor[s.status]}>{s.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pending tasks */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4">
          <h2 className="font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2"><CheckSquare size={16} className="text-blue-600 dark:text-blue-400" /> Tareas prioritarias</h2>
          {pendingTasks.length === 0 ? (
            <p className="text-sm text-gray-400 dark:text-gray-500">Sin tareas pendientes. ¡Todo al día!</p>
          ) : (
            <div className="flex flex-col gap-2">
              {pendingTasks.map((t) => (
                <div key={t.id} className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-700 last:border-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{t.title}</p>
                  <Badge color={taskPriorityColor[t.priority]}>{t.priority}</Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function KPICard({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: number; sub: string }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4">
      <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-xs mb-2">{icon} {label}</div>
      <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{value}</p>
      <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{sub}</p>
    </div>
  );
}

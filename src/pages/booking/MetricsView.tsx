import { useMemo, useState } from 'react';
import { startOfMonth, endOfMonth, format } from 'date-fns';
import { useOpportunitiesStore } from '../../stores/useOpportunitiesStore';
import { useShowsStore } from '../../stores/useShowsStore';
import { useFinancesStore } from '../../stores/useFinancesStore';
import { useOrganizationsStore } from '../../stores/useOrganizationsStore';
import { computeMetrics, type ConversionRow } from '../../utils/booking/metrics';
import { TYPE_LABELS, CHANNEL_LABELS } from '../../utils/booking/constants';
import { formatCurrency } from '../../utils/formatCurrency';

type Period = 'mes' | 'anio' | 'todo';

function pct(n: number) { return `${Math.round(n * 100)}%`; }

function Kpi({ value, label, accent }: { value: string | number; label: string; accent?: string }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4">
      <p className={`text-2xl font-bold ${accent ?? 'text-gray-900 dark:text-gray-100'}`}>{value}</p>
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{label}</p>
    </div>
  );
}

function ConversionTable({ title, rows }: { title: string; rows: ConversionRow[] }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4">
      <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-gray-400 dark:text-gray-500 italic">Sin datos.</p>
      ) : (
        <table className="w-full text-sm">
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-b border-gray-100 dark:border-gray-700 last:border-0">
                <td className="py-1.5 text-gray-700 dark:text-gray-200">{r.key}</td>
                <td className="py-1.5 text-gray-400 dark:text-gray-500 text-right">{r.confirmadas}/{r.total}</td>
                <td className="py-1.5 text-right font-medium text-violet-700 dark:text-violet-300 w-14">{pct(r.rate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default function MetricsView() {
  const opportunities = useOpportunitiesStore((s) => s.opportunities);
  const shows = useShowsStore((s) => s.shows);
  const transactions = useFinancesStore((s) => s.transactions);
  const organizations = useOrganizationsStore((s) => s.organizations);
  const [period, setPeriod] = useState<Period>('anio');

  const [from, to] = useMemo<[string, string]>(() => {
    const now = new Date();
    if (period === 'mes') return [format(startOfMonth(now), 'yyyy-MM-dd'), format(endOfMonth(now), 'yyyy-MM-dd')];
    if (period === 'anio') return [`${now.getFullYear()}-01-01`, `${now.getFullYear()}-12-31`];
    return ['1900-01-01', '2999-12-31'];
  }, [period]);

  const m = useMemo(
    () => computeMetrics(opportunities, shows, transactions, organizations, from, to, (t) => TYPE_LABELS[t], (c) => CHANNEL_LABELS[c]),
    [opportunities, shows, transactions, organizations, from, to]
  );

  const maxFunnel = Math.max(1, ...m.funnel.map((f) => f.count));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        {([['mes', 'Este mes'], ['anio', 'Este año'], ['todo', 'Histórico']] as [Period, string][]).map(([v, l]) => (
          <button key={v} onClick={() => setPeriod(v)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${period === v ? 'bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
            {l}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi value={m.contactadas} label="lugares contactados (período)" />
        <Kpi value={m.fechasObtenidas} label="fechas obtenidas (período)" accent="text-green-700 dark:text-green-400" />
        <Kpi value={pct(m.tasaConversion)} label="conversión contacto → fecha" />
        <Kpi value={pct(m.tasaRespuesta)} label="tasa de respuesta" />
        <Kpi value={m.diasPromedioAFecha != null ? `${m.diasPromedioAFecha}d` : '—'} label="promedio contacto → fecha" />
        <Kpi value={m.activasTotal} label="oportunidades activas" />
        <Kpi value={formatCurrency(m.ingresosBooking)} label="ingresos por booking (período)" accent="text-green-700 dark:text-green-400" />
        <Kpi value={formatCurrency(m.valorPipeline)} label="valor de pipeline (ponderado)" />
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">Embudo (oportunidades activas)</h2>
        <div className="flex flex-col gap-2">
          {m.funnel.map((f) => (
            <div key={f.stage} className="flex items-center gap-3">
              <span className="text-xs text-gray-500 dark:text-gray-400 w-28 shrink-0">{f.stage}</span>
              <div className="flex-1 bg-gray-100 dark:bg-gray-700 rounded h-5 overflow-hidden">
                <div className="bg-violet-500 dark:bg-violet-600 h-full rounded" style={{ width: `${(f.count / maxFunnel) * 100}%` }} />
              </div>
              <span className="text-xs text-gray-600 dark:text-gray-300 w-6 text-right">{f.count}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ConversionTable title="Conversión por tipo" rows={m.porTipo} />
        <ConversionTable title="Conversión por canal" rows={m.porCanal} />
      </div>

      {m.motivosCierre.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">Motivos de cierre sin éxito</h2>
          <ul className="flex flex-col gap-1 text-sm">
            {m.motivosCierre.map((mo) => (
              <li key={mo.reason} className="flex justify-between text-gray-700 dark:text-gray-200">
                <span>{mo.reason}</span><span className="text-gray-400 dark:text-gray-500">{mo.count}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

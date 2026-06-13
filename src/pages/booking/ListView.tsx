import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOpportunitiesStore } from '../../stores/useOpportunitiesStore';
import type { Opportunity } from '../../types/booking';
import Badge from '../../components/ui/Badge';
import EmptyState from '../../components/ui/EmptyState';
import { BookOpen } from 'lucide-react';
import {
  TYPE_LABELS, STAGE_LABELS, STAGE_COLORS, TEMPERATURE_EMOJI, TEMPERATURE_LABELS, TYPE_OPTIONS,
} from '../../utils/booking/constants';
import { isActive } from '../../utils/booking/attentionEngine';
import { formatDate } from '../../utils/formatDate';

type Bucket = 'activas' | 'realizadas' | 'en_pausa' | 'cerradas' | 'archivadas' | 'todas';

const BUCKET_OPTIONS = [
  { value: 'activas', label: 'Activas' },
  { value: 'realizadas', label: 'Realizadas' },
  { value: 'en_pausa', label: 'En pausa' },
  { value: 'cerradas', label: 'Cerradas sin éxito' },
  { value: 'archivadas', label: 'Archivadas' },
  { value: 'todas', label: 'Todas' },
];

function inBucket(o: Opportunity, b: Bucket): boolean {
  if (b === 'todas') return true;
  if (b === 'archivadas') return o.archivedAt != null;
  if (o.archivedAt) return false;
  if (b === 'activas') return isActive(o);
  if (b === 'realizadas') return o.stage === 'realizada';
  if (b === 'en_pausa') return o.stage === 'en_pausa';
  if (b === 'cerradas') return o.stage === 'cerrada_sin_exito';
  return false;
}

export default function ListView() {
  const navigate = useNavigate();
  const opportunities = useOpportunitiesStore((s) => s.opportunities);
  const [bucket, setBucket] = useState<Bucket>('activas');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('todos');

  const filtered = opportunities
    .filter((o) => inBucket(o, bucket))
    .filter((o) => typeFilter === 'todos' || o.type === typeFilter)
    .filter((o) =>
      !search ||
      o.name.toLowerCase().includes(search.toLowerCase()) ||
      o.city.toLowerCase().includes(search.toLowerCase()) ||
      o.tags.some((t) => t.toLowerCase().includes(search.toLowerCase()))
    )
    .sort((a, b) => (b.lastContactDate ?? b.createdAt).localeCompare(a.lastContactDate ?? a.createdAt));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-3">
        <input
          type="text" placeholder="Buscar por nombre, ciudad o tag..." value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-violet-500 w-72"
        />
        <select value={bucket} onChange={(e) => setBucket(e.target.value as Bucket)}
          className="border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none">
          {BUCKET_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}
          className="border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none">
          <option value="todos">Todos los tipos</option>
          {TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<BookOpen size={40} />} title="Sin oportunidades" description="No hay oportunidades en esta vista." />
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
              <tr>
                {['Nombre', 'Tipo', 'Etapa', 'Temp.', 'Ciudad', 'Próxima acción', 'Última actividad'].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <tr key={o.id} onClick={() => navigate(`/booking/op/${o.id}`)}
                  className="border-b border-gray-100 dark:border-gray-700 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-700/40 cursor-pointer">
                  <td className="px-4 py-3 font-medium text-gray-900 dark:text-gray-100">{o.name}</td>
                  <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{TYPE_LABELS[o.type]}</td>
                  <td className="px-4 py-3"><Badge color={STAGE_COLORS[o.stage]}>{STAGE_LABELS[o.stage]}</Badge></td>
                  <td className="px-4 py-3" title={TEMPERATURE_LABELS[o.temperature]}>{TEMPERATURE_EMOJI[o.temperature]}</td>
                  <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{o.city || '—'}</td>
                  <td className="px-4 py-3 text-gray-500 dark:text-gray-400">
                    {o.nextAction ? `${o.nextAction}${o.nextActionDate ? ` · ${formatDate(o.nextActionDate, 'd MMM')}` : ''}` : '—'}
                  </td>
                  <td className="px-4 py-3 text-gray-400 dark:text-gray-500 whitespace-nowrap">
                    {o.lastContactDate ? formatDate(o.lastContactDate, 'd MMM yyyy') : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

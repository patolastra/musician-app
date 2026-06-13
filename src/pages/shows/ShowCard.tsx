import { MapPin, Clock, DollarSign, Pencil, Trash2 } from 'lucide-react';
import type { Show } from '../../types/shows';
import Badge from '../../components/ui/Badge';
import { formatDate, } from '../../utils/formatDate';
import { formatCurrency } from '../../utils/formatCurrency';

const statusColor = {
  confirmado: 'green',
  pendiente: 'yellow',
  cancelado: 'red',
} as const;

const statusLabel = {
  confirmado: 'Confirmado',
  pendiente: 'Pendiente',
  cancelado: 'Cancelado',
};

interface ShowCardProps {
  show: Show;
  onEdit: () => void;
  onDelete: () => void;
}

export default function ShowCard({ show, onEdit, onDelete }: ShowCardProps) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-gray-900 dark:text-gray-100">{show.title}</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">{formatDate(show.date)}</p>
        </div>
        <div className="flex items-center gap-1">
          <Badge color={statusColor[show.status]}>{statusLabel[show.status]}</Badge>
        </div>
      </div>
      <div className="flex flex-wrap gap-3 text-sm text-gray-600 dark:text-gray-300">
        {show.venue && (
          <span className="flex items-center gap-1">
            <MapPin size={14} />
            {show.venue}{show.city ? `, ${show.city}` : ''}
          </span>
        )}
        {show.showTime && (
          <span className="flex items-center gap-1">
            <Clock size={14} />
            {show.showTime}
          </span>
        )}
        {show.cachet > 0 && (
          <span className="flex items-center gap-1">
            <DollarSign size={14} />
            {formatCurrency(show.cachet, show.currency)}
            {show.paid ? <span className="text-green-600 dark:text-green-400 text-xs">(cobrado)</span> : <span className="text-yellow-600 dark:text-yellow-400 text-xs">(pendiente)</span>}
          </span>
        )}
      </div>
      {show.notes && <p className="text-xs text-gray-400 dark:text-gray-500 line-clamp-2">{show.notes}</p>}
      <div className="flex gap-2 justify-end">
        <button onClick={onEdit} className="text-gray-400 dark:text-gray-500 hover:text-violet-600 transition-colors p-1">
          <Pencil size={15} />
        </button>
        <button onClick={onDelete} className="text-gray-400 dark:text-gray-500 hover:text-red-600 transition-colors p-1">
          <Trash2 size={15} />
        </button>
      </div>
    </div>
  );
}

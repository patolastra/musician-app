import { useState } from 'react';
import { Plus, CalendarDays } from 'lucide-react';
import { useShowsStore } from '../../stores/useShowsStore';
import type { Show } from '../../types/shows';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import ShowCard from './ShowCard';
import ShowForm from './ShowForm';

type FilterStatus = 'todos' | 'confirmado' | 'pendiente' | 'cancelado';

export default function ShowsPage() {
  const { shows, addShow, updateShow, deleteShow } = useShowsStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Show | null>(null);
  const [filter, setFilter] = useState<FilterStatus>('todos');

  const filtered = shows
    .filter((s) => filter === 'todos' || s.status === filter)
    .sort((a, b) => a.date.localeCompare(b.date));

  const openNew = () => { setEditing(null); setModalOpen(true); };
  const openEdit = (show: Show) => { setEditing(show); setModalOpen(true); };
  const closeModal = () => { setModalOpen(false); setEditing(null); };

  const handleSubmit = (data: Omit<Show, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (editing) {
      updateShow(editing.id, data);
    } else {
      addShow(data);
    }
    closeModal();
  };

  const handleDelete = (id: string) => {
    if (confirm('¿Eliminar este show?')) deleteShow(id);
  };

  const FILTERS: { value: FilterStatus; label: string }[] = [
    { value: 'todos', label: 'Todos' },
    { value: 'confirmado', label: 'Confirmados' },
    { value: 'pendiente', label: 'Pendientes' },
    { value: 'cancelado', label: 'Cancelados' },
  ];

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Shows</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">{shows.length} show{shows.length !== 1 ? 's' : ''} registrado{shows.length !== 1 ? 's' : ''}</p>
        </div>
        <Button onClick={openNew}><Plus size={16} /> Nuevo show</Button>
      </div>

      <div className="flex gap-2 mb-6">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              filter === f.value ? 'bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<CalendarDays size={40} />}
          title="No hay shows"
          description="Agregá tu primer show para empezar a gestionar tu agenda."
          action={<Button onClick={openNew}><Plus size={16} /> Agregar show</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((show) => (
            <ShowCard
              key={show.id}
              show={show}
              onEdit={() => openEdit(show)}
              onDelete={() => handleDelete(show.id)}
            />
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={closeModal}
        title={editing ? 'Editar show' : 'Nuevo show'}
        size="lg"
      >
        <ShowForm
          initial={editing ?? undefined}
          onSubmit={handleSubmit}
          onCancel={closeModal}
        />
      </Modal>
    </div>
  );
}

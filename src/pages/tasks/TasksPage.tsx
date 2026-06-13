import { useState } from 'react';
import { Plus, CheckSquare, Pencil, Trash2 } from 'lucide-react';
import { useTasksStore } from '../../stores/useTasksStore';
import type { Task, TaskStatus, TaskPriority } from '../../types/tasks';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Textarea from '../../components/ui/Textarea';
import { formatDate } from '../../utils/formatDate';

type FormData = Omit<Task, 'id' | 'createdAt' | 'updatedAt'>;

const EMPTY: FormData = {
  title: '', description: '', priority: 'media', status: 'pendiente', tags: [],
};

const priorityColor: Record<TaskPriority, 'red' | 'yellow' | 'gray'> = {
  alta: 'red', media: 'yellow', baja: 'gray',
};
const priorityLabel: Record<TaskPriority, string> = {
  alta: 'Alta', media: 'Media', baja: 'Baja',
};

function TaskForm({ initial = {}, onSubmit, onCancel }: {
  initial?: Partial<FormData>;
  onSubmit: (d: FormData) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<FormData>({ ...EMPTY, ...initial });
  const set = (f: keyof FormData, v: unknown) => setForm((p) => ({ ...p, [f]: v }));

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(form); }} className="flex flex-col gap-4">
      <Input label="Título" value={form.title} onChange={(e) => set('title', e.target.value)} required />
      <Textarea label="Descripción" value={form.description} onChange={(e) => set('description', e.target.value)} rows={2} />
      <div className="grid grid-cols-2 gap-3">
        <Select label="Prioridad" options={[{ value: 'alta', label: 'Alta' }, { value: 'media', label: 'Media' }, { value: 'baja', label: 'Baja' }]}
          value={form.priority} onChange={(e) => set('priority', e.target.value as TaskPriority)} />
        <Select label="Estado" options={[{ value: 'pendiente', label: 'Pendiente' }, { value: 'en_progreso', label: 'En progreso' }, { value: 'completada', label: 'Completada' }]}
          value={form.status} onChange={(e) => set('status', e.target.value as TaskStatus)} />
      </div>
      <Input label="Fecha límite (opcional)" type="date" value={form.dueDate ?? ''} onChange={(e) => set('dueDate', e.target.value || undefined)} />
      <div className="flex gap-2 justify-end pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancelar</Button>
        <Button type="submit">Guardar</Button>
      </div>
    </form>
  );
}

const COLUMNS: { status: TaskStatus; label: string; color: string }[] = [
  { status: 'pendiente', label: 'Pendiente', color: 'border-gray-200 dark:border-gray-700' },
  { status: 'en_progreso', label: 'En progreso', color: 'border-blue-200 dark:border-blue-800' },
  { status: 'completada', label: 'Completada', color: 'border-green-200 dark:border-green-800' },
];

export default function TasksPage() {
  const { tasks, addTask, updateTask, deleteTask, moveTask } = useTasksStore();
  // Guard A2: el kanban general muestra solo tareas sin projectId (oculta las migradas por el backfill).
  const visibleTasks = tasks.filter((t) => !t.projectId);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);

  const handleSubmit = (data: FormData) => {
    if (editing) updateTask(editing.id, data);
    else addTask(data);
    setModalOpen(false); setEditing(null);
  };

  const tasksByStatus = (status: TaskStatus) =>
    visibleTasks.filter((t) => t.status === status).sort((a, b) => {
      const p = { alta: 0, media: 1, baja: 2 };
      return p[a.priority] - p[b.priority];
    });

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Tareas</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">{visibleTasks.filter((t) => t.status !== 'completada').length} pendiente{visibleTasks.filter((t) => t.status !== 'completada').length !== 1 ? 's' : ''}</p>
        </div>
        <Button onClick={() => { setEditing(null); setModalOpen(true); }}><Plus size={16} /> Nueva tarea</Button>
      </div>

      {visibleTasks.length === 0 ? (
        <EmptyState icon={<CheckSquare size={40} />} title="Sin tareas" description="Organizá tus pendientes del negocio musical." action={<Button onClick={() => setModalOpen(true)}><Plus size={16} /> Agregar tarea</Button>} />
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {COLUMNS.map(({ status, label, color }) => {
            const colTasks = tasksByStatus(status);
            return (
              <div key={status} className={`bg-gray-50 dark:bg-gray-900 rounded-xl border-2 ${color} p-3`}>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200">{label}</h2>
                  <span className="text-xs bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-full px-2 py-0.5">{colTasks.length}</span>
                </div>
                <div className="flex flex-col gap-2">
                  {colTasks.map((task) => (
                    <div key={task.id} className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 shadow-sm">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100 leading-snug">{task.title}</p>
                        <Badge color={priorityColor[task.priority]}>{priorityLabel[task.priority]}</Badge>
                      </div>
                      {task.description && <p className="text-xs text-gray-500 dark:text-gray-400 mb-2 line-clamp-2">{task.description}</p>}
                      {task.dueDate && <p className="text-xs text-gray-400 dark:text-gray-500 mb-2">Vence: {formatDate(task.dueDate, 'd MMM')}</p>}
                      <div className="flex items-center justify-between">
                        <select
                          value={task.status}
                          onChange={(e) => moveTask(task.id, e.target.value as TaskStatus)}
                          className="text-xs border border-gray-200 dark:border-gray-700 rounded px-1.5 py-1 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 focus:outline-none"
                        >
                          <option value="pendiente">Pendiente</option>
                          <option value="en_progreso">En progreso</option>
                          <option value="completada">Completada</option>
                        </select>
                        <div className="flex gap-1">
                          <button onClick={() => { setEditing(task); setModalOpen(true); }} className="text-gray-300 dark:text-gray-600 hover:text-violet-500 transition-colors p-0.5"><Pencil size={13} /></button>
                          <button onClick={() => { if (confirm('¿Eliminar?')) deleteTask(task.id); }} className="text-gray-300 dark:text-gray-600 hover:text-red-500 transition-colors p-0.5"><Trash2 size={13} /></button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => { setModalOpen(false); setEditing(null); }} title={editing ? 'Editar tarea' : 'Nueva tarea'}>
        <TaskForm initial={editing ?? undefined} onSubmit={handleSubmit} onCancel={() => { setModalOpen(false); setEditing(null); }} />
      </Modal>
    </div>
  );
}

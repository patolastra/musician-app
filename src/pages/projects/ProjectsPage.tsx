import { useState, useRef, useEffect, useCallback, type ReactNode } from 'react';
import { Plus, Disc3, Pencil, Trash2, ChevronDown, ChevronUp, ChevronRight, X, ListTodo, FileText, Eye, SquarePen, GripVertical } from 'lucide-react';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import ReactMarkdown from 'react-markdown';
import TurndownService from 'turndown';
import { useProjectsStore } from '../../stores/useProjectsStore';
import { useTasksStore } from '../../stores/useTasksStore';
import { useRepertoireStore } from '../../stores/useRepertoireStore';
import { resolveTrackIdentity, buildSongIndex } from '../../utils/projects/trackIdentity';

// ─── HTML → Markdown en paste ─────────────────────────────────────────────────
const td = new TurndownService({
  headingStyle: 'atx',
  bulletListMarker: '-',
  codeBlockStyle: 'fenced',
});

function useSmartPaste(onChange: (val: string) => void, currentValue: string) {
  return useCallback((e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const html = e.clipboardData.getData('text/html');
    if (!html) return; // no hay HTML, dejar comportamiento por defecto
    e.preventDefault();
    const markdown = td.turndown(html);
    const ta = e.currentTarget;
    const start = ta.selectionStart ?? currentValue.length;
    const end = ta.selectionEnd ?? currentValue.length;
    const next = currentValue.slice(0, start) + markdown + currentValue.slice(end);
    onChange(next);
    // restaurar cursor después del texto pegado
    requestAnimationFrame(() => {
      ta.selectionStart = ta.selectionEnd = start + markdown.length;
    });
  }, [onChange, currentValue]);
}
import type { Project, ProjectType, ProjectStatus, TrackStatus } from '../../types/projects';
import type { Task } from '../../types/tasks';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Textarea from '../../components/ui/Textarea';
import { formatDate } from '../../utils/formatDate';

type ProjectFormData = Omit<Project, 'id' | 'createdAt' | 'updatedAt'>;

const EMPTY: ProjectFormData = { title: '', type: 'album', status: 'idea', tracks: [], pages: [], notes: '' };

const TYPE_OPTIONS: { value: ProjectType; label: string }[] = [
  { value: 'album', label: 'Álbum' }, { value: 'ep', label: 'EP' },
  { value: 'single', label: 'Single' }, { value: 'banda_sonora', label: 'Banda sonora' }, { value: 'otro', label: 'Otro' },
];
const STATUS_OPTIONS: { value: ProjectStatus; label: string }[] = [
  { value: 'idea', label: 'Idea' }, { value: 'en_progreso', label: 'En progreso' },
  { value: 'mezcla', label: 'Mezcla' }, { value: 'masterizado', label: 'Masterizado' }, { value: 'publicado', label: 'Publicado' },
];
const STATUS_COLOR: Record<ProjectStatus, 'gray' | 'blue' | 'yellow' | 'orange' | 'green'> = {
  idea: 'gray', en_progreso: 'blue', mezcla: 'yellow', masterizado: 'orange', publicado: 'green',
};
const STATUS_LABEL: Record<ProjectStatus, string> = {
  idea: 'Idea', en_progreso: 'En progreso', mezcla: 'Mezcla', masterizado: 'Masterizado', publicado: 'Publicado',
};

// UX Songs v2 · Estado de trabajo binario de un track, derivado del status
// existente (sin cambiar el tipo TrackStatus). "Cerrada" = trabajo terminado.
// Responde "¿sigo trabajando esta canción?", no la etapa musical.
const isTrackClosed = (status: TrackStatus) => status === 'masterizado';
const toggledTrackStatus = (status: TrackStatus): TrackStatus =>
  isTrackClosed(status) ? 'idea' : 'masterizado';

// ─── Inline Add Input ────────────────────────────────────────────────────────
function InlineAdd({
  placeholder,
  onAdd,
  label = '+ Agregar',
  hoverOnly = false,
}: {
  placeholder: string;
  onAdd: (text: string) => void;
  label?: ReactNode;
  hoverOnly?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);

  const commit = () => {
    if (value.trim()) { onAdd(value.trim()); setValue(''); }
    setOpen(false);
  };

  if (!open) {
    return (
      <div className={hoverOnly ? 'group/add' : ''}>
        <button
          onClick={() => setOpen(true)}
          className={`text-xs transition-colors ${hoverOnly ? 'text-transparent group-hover/add:text-gray-400 hover:!text-gray-600 dark:text-gray-300' : 'text-gray-400 dark:text-gray-500 hover:text-violet-500'} mt-1`}
        >
          {label}
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5 mt-1">
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { e.preventDefault(); commit(); }
          if (e.key === 'Escape') { setValue(''); setOpen(false); }
        }}
        onBlur={commit}
        placeholder={placeholder}
        className="flex-1 text-xs border-b border-violet-300 bg-transparent focus:outline-none py-0.5 text-gray-700 dark:text-gray-200 placeholder-gray-400"
      />
    </div>
  );
}

// ─── Inline Note ─────────────────────────────────────────────────────────────
// Si hay nota: la muestra en gris con lápiz para editar. Si no hay: link "+ nota".
function InlineNote({ value, onChange, placeholder = 'Añadir nota...' }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [editing, setEditing] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { if (editing) ref.current?.focus(); }, [editing]);

  if (!editing && !value) {
    return (
      <button onClick={() => setEditing(true)} className="text-xs text-gray-300 dark:text-gray-600 hover:text-gray-400 transition-colors">
        + nota
      </button>
    );
  }

  if (!editing) {
    return (
      <button
        onClick={() => setEditing(true)}
        className="text-left text-xs text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors group flex items-start gap-1"
      >
        <span className="flex-1 line-clamp-2">{value}</span>
        <Pencil size={10} className="shrink-0 opacity-0 group-hover:opacity-100 mt-0.5" />
      </button>
    );
  }

  return (
    <textarea
      ref={ref}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={() => setEditing(false)}
      onKeyDown={(e) => { if (e.key === 'Escape') setEditing(false); }}
      placeholder={placeholder}
      rows={2}
      className="w-full text-xs border border-violet-200 dark:border-violet-800 rounded px-2 py-1 text-gray-700 dark:text-gray-200 placeholder-gray-400 focus:outline-none focus:border-violet-400 resize-none bg-white dark:bg-gray-800"
    />
  );
}

// ─── Project Form ────────────────────────────────────────────────────────────
function ProjectForm({ initial = {}, onSubmit, onCancel }: { initial?: Partial<ProjectFormData>; onSubmit: (d: ProjectFormData) => void; onCancel: () => void; }) {
  const [form, setForm] = useState<ProjectFormData>({ ...EMPTY, ...initial });
  const set = (f: keyof ProjectFormData, v: unknown) => setForm((p) => ({ ...p, [f]: v }));
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(form); }} className="flex flex-col gap-4">
      <Input label="Título" value={form.title} onChange={(e) => set('title', e.target.value)} required />
      <div className="grid grid-cols-2 gap-3">
        <Select label="Tipo" options={TYPE_OPTIONS} value={form.type} onChange={(e) => set('type', e.target.value as ProjectType)} />
        <Select label="Estado" options={STATUS_OPTIONS} value={form.status} onChange={(e) => set('status', e.target.value as ProjectStatus)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Fecha de lanzamiento" type="date" value={form.releaseDate ?? ''} onChange={(e) => set('releaseDate', e.target.value || undefined)} />
        <Input label="Estudio" value={form.studio ?? ''} onChange={(e) => set('studio', e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Sello" value={form.label ?? ''} onChange={(e) => set('label', e.target.value)} />
        <Input label="Presupuesto (CLP)" type="number" min={0} value={form.budget ?? ''} onChange={(e) => set('budget', e.target.value ? Number(e.target.value) : undefined)} />
      </div>
      <Textarea label="Notas" value={form.notes} onChange={(e) => set('notes', e.target.value)} rows={2} />
      <div className="flex gap-2 justify-end pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancelar</Button>
        <Button type="submit">Guardar</Button>
      </div>
    </form>
  );
}

// ─── Project-level Todo List ─────────────────────────────────────────────────
function ProjectTodoList({ project }: { project: Project }) {
  // A5: useTasksStore es la ÚNICA fuente de verdad (lectura y escritura). Sin legacy.
  const { tasks, addTask, updateTask, deleteTask } = useTasksStore();
  const [expandedTodo, setExpandedTodo] = useState<string | null>(null);

  const projectTasks = tasks.filter((t) => t.projectId === project.id);

  type VSub = { id: string; text: string; done: boolean; note: string };
  type VTodo = { id: string; text: string; done: boolean; note: string; subtasks: VSub[] };

  const todos: VTodo[] = projectTasks
    .filter((t) => !t.parentTaskId)
    .map((t) => ({
      id: t.id, text: t.title, done: t.status === 'completada', note: t.description,
      subtasks: projectTasks
        .filter((c) => c.parentTaskId === t.id)
        .map((c) => ({ id: c.id, text: c.title, done: c.status === 'completada', note: c.description })),
    }));

  // Handlers A4: TODA escritura va a useTasksStore. Sin ruta de escritura legacy.
  const addTodo = (text: string) => {
    addTask({ title: text, description: '', priority: 'media', status: 'pendiente', tags: [], projectId: project.id });
  };
  const toggleTodo = (id: string, done: boolean) => {
    updateTask(id, { status: done ? 'pendiente' : 'completada' });
  };
  const setTodoNote = (id: string, v: string) => {
    updateTask(id, { description: v });
  };
  const removeTodo = (id: string) => {
    projectTasks.filter((c) => c.parentTaskId === id).forEach((c) => deleteTask(c.id));
    deleteTask(id);
  };
  const addSub = (parentId: string, text: string) => {
    addTask({ title: text, description: '', priority: 'media', status: 'pendiente', tags: [], projectId: project.id, parentTaskId: parentId });
  };
  const toggleSub = (_parentId: string, subId: string, done: boolean) => {
    updateTask(subId, { status: done ? 'pendiente' : 'completada' });
  };
  const setSubNote = (_parentId: string, subId: string, v: string) => {
    updateTask(subId, { description: v });
  };
  const removeSub = (_parentId: string, subId: string) => {
    deleteTask(subId);
  };

  return (
    <div className="mt-4 border-t border-gray-100 dark:border-gray-700 pt-4">
      <div className="flex items-center gap-2 mb-3">
        <ListTodo size={14} className="text-violet-500" />
        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Tareas del proyecto</span>
        {todos.length > 0 && (
          <span className="text-xs text-gray-400 dark:text-gray-500 ml-auto">
            {todos.filter((t) => t.done).length}/{todos.length}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1">
        {todos.map((td) => {
          const isOpen = expandedTodo === td.id;
          const subtasksDone = td.subtasks.filter((s) => s.done).length;
          return (
            <div key={td.id} className={`rounded-lg transition-colors ${isOpen ? 'bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-700' : ''}`}>
              {/* Fila principal */}
              <div className="flex items-center gap-2 px-2 py-1.5 group">
                <input
                  type="checkbox"
                  checked={td.done}
                  onChange={() => toggleTodo(td.id, td.done)}
                  className="accent-violet-500 w-3.5 h-3.5 cursor-pointer shrink-0"
                />
                <button
                  onClick={() => setExpandedTodo(isOpen ? null : td.id)}
                  className={`flex-1 text-left text-sm ${td.done ? 'line-through text-gray-400 dark:text-gray-500' : 'text-gray-800 dark:text-gray-100 hover:text-violet-700'} transition-colors`}
                >
                  {td.text}
                </button>
                {td.subtasks.length > 0 && !isOpen && (
                  <span className="text-xs text-gray-400 dark:text-gray-500">{subtasksDone}/{td.subtasks.length}</span>
                )}
                <button
                  onClick={() => removeTodo(td.id)}
                  className="text-gray-300 dark:text-gray-600 hover:text-red-400 transition-colors shrink-0 opacity-0 group-hover:opacity-100"
                >
                  <X size={12} />
                </button>
              </div>

              {/* Panel expandido */}
              {isOpen && (
                <div className="px-3 pb-3 flex flex-col gap-3">
                  {/* Nota de la tarea */}
                  <div className="pl-5">
                    <InlineNote
                      value={td.note}
                      onChange={(v) => setTodoNote(td.id, v)}
                      placeholder="Descripción o nota..."
                    />
                  </div>

                  {/* Subtareas */}
                  {(td.subtasks.length > 0 || true) && (
                    <div className="pl-5 flex flex-col gap-1">
                      {td.subtasks.map((st) => (
                        <div key={st.id} className="group/sub flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={st.done}
                            onChange={() => toggleSub(td.id, st.id, st.done)}
                            className="accent-violet-400 w-3 h-3 cursor-pointer shrink-0"
                          />
                          <span className={`flex-1 text-xs ${st.done ? 'line-through text-gray-400 dark:text-gray-500' : 'text-gray-700 dark:text-gray-200'}`}>{st.text}</span>
                          {/* Nota inline: aparece en hover */}
                          <div className="opacity-0 group-hover/sub:opacity-100 transition-opacity">
                            <InlineNote
                              value={st.note}
                              onChange={(v) => setSubNote(td.id, st.id, v)}
                            />
                          </div>
                          <button
                            onClick={() => removeSub(td.id, st.id)}
                            className="text-gray-300 dark:text-gray-600 hover:text-red-400 transition-colors opacity-0 group-hover/sub:opacity-100"
                          >
                            <X size={10} />
                          </button>
                        </div>
                      ))}
                      <div className="ml-0">
                        <InlineAdd
                          placeholder="Nueva subtarea..."
                          label="+ subtarea"
                          onAdd={(text) => addSub(td.id, text)}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Agregar tarea principal */}
        <div className="px-2">
          <InlineAdd
            placeholder="Nueva tarea..."
            label="+ Nueva tarea"
            onAdd={(text) => addTodo(text)}
          />
        </div>
      </div>
    </div>
  );
}

// ─── Fase C3 · Tareas de Track desde useTasksStore ───────────────────────────
// useTasksStore es la única fuente de verdad: las tareas de Track son Tasks con
// `trackId`. La MISMA lista alimenta la vista y el contador.
interface TrackTaskItem { id: string; text: string; done: boolean; order?: number; }

function resolveTrackTasks(trackId: string, tasks: Task[]): TrackTaskItem[] {
  return tasks
    .filter((t) => t.trackId === trackId)
    .map((t) => ({ id: t.id, text: t.title, done: t.status === 'completada', order: t.order }));
}

// ─── UX Songs v2 · Fila de tarea ordenable (dnd-kit) ─────────────────────────
function SortableTaskRow({
  item,
  onToggle,
  onDelete,
}: {
  item: TrackTaskItem;
  onToggle: (item: TrackTaskItem) => void;
  onDelete: (item: TrackTaskItem) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-center gap-2 group rounded ${isDragging ? 'opacity-50 bg-violet-50 dark:bg-violet-900/20' : ''}`}
    >
      <button
        {...attributes}
        {...listeners}
        className="shrink-0 text-gray-300 dark:text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
        aria-label="Reordenar"
      >
        <GripVertical size={12} />
      </button>
      <input
        type="checkbox"
        checked={item.done}
        onChange={() => onToggle(item)}
        className="accent-violet-500 w-3.5 h-3.5 cursor-pointer shrink-0"
      />
      <span className="flex-1 text-sm text-gray-700 dark:text-gray-200">{item.text}</span>
      <button
        onClick={() => onDelete(item)}
        className="text-gray-300 dark:text-gray-600 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
      >
        <X size={12} />
      </button>
    </div>
  );
}

// ─── UX Songs v2 · Tareas de Track ───────────────────────────────────────────
// Activas primero, ordenables por drag&drop (dnd-kit, mismo patrón que Repertorio).
// El orden persiste en el campo `order` de cada Task (reorderTasks). Completadas
// en sección colapsable, cerrada por defecto.
function TrackTasks({
  items,
  onToggle,
  onDelete,
  onAdd,
}: {
  items: TrackTaskItem[];
  onToggle: (item: TrackTaskItem) => void;
  onDelete: (item: TrackTaskItem) => void;
  onAdd: (text: string) => void;
}) {
  const reorderTasks = useTasksStore((s) => s.reorderTasks);
  const [showDone, setShowDone] = useState(false);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  // Activas ordenadas por `order` (las sin order van al final, estables por
  // su posición original). Esto hace el orden visible determinista.
  const active = items
    .filter((i) => !i.done)
    .map((it, i) => ({ it, i }))
    .sort((a, b) => {
      const oa = a.it.order ?? Number.MAX_SAFE_INTEGER;
      const ob = b.it.order ?? Number.MAX_SAFE_INTEGER;
      return oa !== ob ? oa - ob : a.i - b.i;
    })
    .map((x) => x.it);
  const done = items.filter((i) => i.done);

  const handleDragEnd = ({ active: a, over }: DragEndEvent) => {
    if (!over || a.id === over.id) return;
    const ids = active.map((i) => i.id);
    const from = ids.indexOf(a.id as string);
    const to = ids.indexOf(over.id as string);
    if (from === -1 || to === -1) return;
    reorderTasks(arrayMove(ids, from, to));
  };

  return (
    <div>
      <div className="flex flex-col gap-1">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={active.map((i) => i.id)} strategy={verticalListSortingStrategy}>
            {active.map((item) => (
              <SortableTaskRow key={item.id} item={item} onToggle={onToggle} onDelete={onDelete} />
            ))}
          </SortableContext>
        </DndContext>

        {/* "+ tarea" alineado como ítem, sin checkbox, hover only */}
        <InlineAdd
          placeholder="Nueva tarea..."
          label={<span className="text-xs text-gray-300 dark:text-gray-600 hover:text-gray-500 transition-colors pl-[22px]">+ tarea</span>}
          onAdd={(text) => onAdd(text)}
          hoverOnly
        />
      </div>

      {/* Completadas — colapsadas, cerradas por defecto */}
      {done.length > 0 && (
        <div className="mt-2">
          <button
            onClick={() => setShowDone((v) => !v)}
            className="flex items-center gap-1 text-xs text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          >
            <ChevronRight size={12} className={`transition-transform ${showDone ? 'rotate-90' : ''}`} />
            Completadas ({done.length})
          </button>
          {showDone && (
            <div className="flex flex-col gap-1 mt-1">
              {done.map((item) => (
                <div key={item.id} className="flex items-center gap-2 group pl-[18px]">
                  <input
                    type="checkbox"
                    checked={item.done}
                    onChange={() => onToggle(item)}
                    className="accent-violet-500 w-3.5 h-3.5 cursor-pointer shrink-0"
                  />
                  <span className="flex-1 text-sm line-through text-gray-400 dark:text-gray-500">{item.text}</span>
                  <button
                    onClick={() => onDelete(item)}
                    className="text-gray-300 dark:text-gray-600 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Track Detail ─────────────────────────────────────────────────────────────
function TrackDetail({ project, trackId }: { project: Project; trackId: string }) {
  const { updateTrack } = useProjectsStore();
  const tasks = useTasksStore((s) => s.tasks);
  const addTask = useTasksStore((s) => s.addTask);
  const updateTask = useTasksStore((s) => s.updateTask);
  const deleteTask = useTasksStore((s) => s.deleteTask);
  const track = project.tracks.find((t) => t.id === trackId);
  const [editingBitacora, setEditingBitacora] = useState(false);
  const bitacoraRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { if (editingBitacora) bitacoraRef.current?.focus(); }, [editingBitacora]);

  if (!track) return null;

  // C3: tareas de Track = Tasks con trackId. Lectura y escritura exclusivamente
  // por useTasksStore.
  const items = resolveTrackTasks(track.id, tasks);
  const handleAddTask = (text: string) =>
    addTask({ title: text, description: '', priority: 'media', status: 'pendiente', tags: [], projectId: project.id, trackId: track.id });
  const handleToggleTask = (item: TrackTaskItem) =>
    updateTask(item.id, { status: item.done ? 'pendiente' : 'completada' });
  const handleDeleteTask = (item: TrackTaskItem) => deleteTask(item.id);

  // v2: el detalle es solo trabajo de la canción — tareas + bitácora. Los datos
  // musicales (duración, tonalidad, BPM, etapa) viven en Repertorio.
  return (
    <div className="mt-2 ml-7 flex flex-col gap-3">
      {/* Tareas: activas primero (con drag&drop) + completadas colapsadas */}
      <TrackTasks
        items={items}
        onToggle={handleToggleTask}
        onDelete={handleDeleteTask}
        onAdd={handleAddTask}
      />

      {/* Bitácora */}
      <div>
        <button
          onClick={() => setEditingBitacora(true)}
          className="text-xs font-semibold uppercase tracking-wide mb-1.5 text-gray-400 dark:text-gray-500 hover:text-gray-800 transition-colors cursor-pointer"
        >
          Bitácora
        </button>
        {editingBitacora ? (
          <textarea
            ref={bitacoraRef}
            value={track.bitacora ?? ''}
            onChange={(e) => updateTrack(project.id, track.id, { bitacora: e.target.value })}
            onBlur={() => setEditingBitacora(false)}
            onKeyDown={(e) => { if (e.key === 'Escape') setEditingBitacora(false); }}
            placeholder="Anotá ideas, decisiones, avances..."
            rows={4}
            className="w-full border border-violet-200 dark:border-violet-800 rounded-lg px-3 py-2 text-xs text-gray-700 dark:text-gray-200 placeholder-gray-400 focus:outline-none focus:border-violet-400 resize-y"
          />
        ) : track.bitacora ? (
          <button
            onClick={() => setEditingBitacora(true)}
            className="text-left text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors group flex items-start gap-1 w-full"
          >
            <span className="flex-1 whitespace-pre-wrap line-clamp-3">{track.bitacora}</span>
            <Pencil size={10} className="shrink-0 opacity-0 group-hover:opacity-100 mt-0.5" />
          </button>
        ) : null}
      </div>
    </div>
  );
}

// ─── Track List ───────────────────────────────────────────────────────────────
function TrackList({ project }: { project: Project }) {
  const { addTrack, updateTrack, deleteTrack } = useProjectsStore();
  const songs = useRepertoireStore((s) => s.songs);
  const addSong = useRepertoireStore((s) => s.addSong);
  const updateSong = useRepertoireStore((s) => s.updateSong);
  const tasks = useTasksStore((s) => s.tasks);
  const songIndex = buildSongIndex(songs);
  const [expandedTrack, setExpandedTrack] = useState<string | null>(null);
  // UX Songs v1 · renombrar in-place (doble click). Escribe en la Song (B4/B5).
  const [renamingTrack, setRenamingTrack] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const renameRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (renamingTrack) renameRef.current?.select(); }, [renamingTrack]);

  const startRename = (trackId: string, current: string) => {
    setDraftName(current);
    setRenamingTrack(trackId);
  };
  const commitRename = (songId: string) => {
    const title = draftName.trim();
    if (title) updateSong(songId, { title });
    setRenamingTrack(null);
  };

  // B1: alta creando una canción nueva en el Repertorio y enlazándola.
  const addTrackFromNewSong = (title: string) => {
    const songId = addSong({ title, artist: 'propio', isOriginal: true, key: 'C', durationSeconds: 0, genre: '', notes: '', tags: [] });
    addTrack(project.id, { order: project.tracks.length, status: 'idea', notes: '', bitacora: '', songId });
  };
  // B1: alta desde una canción existente del Repertorio.
  const addTrackFromSong = (songId: string) => {
    const song = songs.find((s) => s.id === songId);
    if (!song) return;
    addTrack(project.id, { order: project.tracks.length, status: 'idea', notes: '', bitacora: '', songId: song.id });
  };
  const linkedSongIds = new Set(project.tracks.map((t) => t.songId));
  const availableSongs = songs.filter((s) => !linkedSongIds.has(s.id));

  return (
    <div className="mt-4">
      {/* Lista de canciones como tabla de registros (estética Repertorio) */}
      {project.tracks.length > 0 && (
        <div className="rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden divide-y divide-gray-100 dark:divide-gray-700">
        {project.tracks.map((t) => {
          const taskItems = resolveTrackTasks(t.id, tasks);
          const isOpen = expandedTrack === t.id;
          return (
          <div key={t.id} className={isOpen ? 'bg-violet-50/40 dark:bg-violet-900/10' : ''}>
            <div
              className={`flex items-center gap-2 text-sm group px-3 py-2.5 transition-colors ${
                isOpen ? '' : 'hover:bg-gray-50 dark:hover:bg-gray-700/40'
              }`}
            >
              <button
                onClick={() => setExpandedTrack(expandedTrack === t.id ? null : t.id)}
                className={`shrink-0 text-gray-300 dark:text-gray-600 hover:text-violet-500 transition-all ${
                  expandedTrack === t.id ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                }`}
                aria-label={expandedTrack === t.id ? 'Cerrar' : 'Abrir'}
              >
                <ChevronRight size={14} className={`transition-transform ${expandedTrack === t.id ? 'rotate-90' : ''}`} />
              </button>
              <span className="text-gray-400 dark:text-gray-500 text-xs w-5 shrink-0 text-right tabular-nums">{t.order + 1}.</span>
              {renamingTrack === t.id ? (
                <input
                  ref={renameRef}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  onBlur={() => commitRename(t.songId)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') { e.preventDefault(); commitRename(t.songId); }
                    if (e.key === 'Escape') { e.preventDefault(); setRenamingTrack(null); }
                  }}
                  className="flex-1 text-sm border border-violet-300 dark:border-violet-700 rounded px-1.5 py-0.5 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 focus:outline-none focus:border-violet-400"
                />
              ) : (
                <span
                  className={`flex-1 truncate cursor-pointer font-medium transition-colors ${
                    expandedTrack === t.id
                      ? 'text-violet-700 dark:text-violet-400'
                      : 'text-gray-800 dark:text-gray-100 hover:text-violet-700'
                  }`}
                  onClick={(e) => { if (e.detail > 1) return; setExpandedTrack(expandedTrack === t.id ? null : t.id); }}
                  onDoubleClick={() => startRename(t.id, resolveTrackIdentity(t, songIndex).title)}
                  title="Doble click para renombrar"
                >
                  {resolveTrackIdentity(t, songIndex).title}
                </span>
              )}
              {taskItems.length > 0 && (
                <span className="shrink-0 text-xs text-gray-400 dark:text-gray-500 tabular-nums">
                  {taskItems.filter((it) => it.done).length}/{taskItems.length}
                </span>
              )}
              {/* Estado de trabajo: Abierta (amarillo) · Cerrada (verde) */}
              <button
                onClick={() => updateTrack(project.id, t.id, { status: toggledTrackStatus(t.status) })}
                className="shrink-0 p-0.5 rounded-full transition-transform hover:scale-125"
                title={isTrackClosed(t.status) ? 'Cerrada — clic para reabrir' : 'Abierta — clic para cerrar'}
                aria-label={isTrackClosed(t.status) ? 'Cerrada' : 'Abierta'}
              >
                <span className={`block w-2.5 h-2.5 rounded-full ${isTrackClosed(t.status) ? 'bg-green-500' : 'bg-yellow-400'}`} />
              </button>
              <button
                onClick={() => { if (confirm('¿Eliminar track?')) deleteTrack(project.id, t.id); }}
                className="shrink-0 text-gray-300 dark:text-gray-600 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
              >
                <Trash2 size={12} />
              </button>
            </div>
            {isOpen && (
              <div className="px-3 pb-3">
                <TrackDetail project={project} trackId={t.id} />
              </div>
            )}
          </div>
          );
        })}
        </div>
      )}

      {/* Agregar track */}
      <div className="mt-2 flex flex-col gap-1">
        <InlineAdd
          placeholder="Nuevo track (crea canción)..."
          label="+ Nuevo track"
          onAdd={(title) => addTrackFromNewSong(title)}
        />
        {availableSongs.length > 0 && (
          <select
            value=""
            onChange={(e) => { if (e.target.value) addTrackFromSong(e.target.value); }}
            className="w-fit text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 focus:outline-none"
          >
            <option value="">+ desde repertorio…</option>
            {availableSongs.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
        )}
      </div>
    </div>
  );
}

// ─── Markdown render reutilizable ────────────────────────────────────────────
const MD_COMPONENTS: React.ComponentProps<typeof ReactMarkdown>['components'] = {
  h1: ({ children }) => <h1 className="text-lg font-bold text-gray-900 dark:text-gray-100 mt-3 mb-1">{children}</h1>,
  h2: ({ children }) => <h2 className="text-base font-semibold text-gray-800 dark:text-gray-100 mt-3 mb-1">{children}</h2>,
  h3: ({ children }) => <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200 mt-2 mb-0.5">{children}</h3>,
  p:  ({ children }) => <p className="text-sm text-gray-700 dark:text-gray-200 leading-relaxed mb-2">{children}</p>,
  strong: ({ children }) => <strong className="font-semibold text-gray-900 dark:text-gray-100">{children}</strong>,
  em: ({ children }) => <em className="italic text-gray-700 dark:text-gray-200">{children}</em>,
  ul: ({ children }) => <ul className="mb-2 pl-5" style={{ listStyleType: 'disc' }}>{children}</ul>,
  ol: ({ children }) => <ol className="mb-2 pl-5" style={{ listStyleType: 'decimal' }}>{children}</ol>,
  li: ({ children }) => <li className="text-sm text-gray-700 dark:text-gray-200 mb-0.5 leading-relaxed">{children}</li>,
};

function MarkdownPreview({ content }: { content: string }) {
  if (!content) return <p className="text-sm text-gray-400 dark:text-gray-500 italic">Sin contenido aún</p>;
  return <ReactMarkdown components={MD_COMPONENTS}>{content}</ReactMarkdown>;
}

// ─── Page Editor (con smart paste) ───────────────────────────────────────────
function PageEditor({ content, onChange, split }: { content: string; onChange: (v: string) => void; split: boolean }) {
  const handlePaste = useSmartPaste(onChange, content);
  const taClass = "flex-1 text-sm text-gray-700 dark:text-gray-200 placeholder-gray-300 bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:border-violet-300 resize-none font-mono leading-relaxed";

  if (!split) {
    return (
      <textarea
        value={content}
        onChange={(e) => onChange(e.target.value)}
        onPaste={handlePaste}
        placeholder={"Escribí en markdown:\n\n1. lista numerada\n2. segundo ítem\n\n- viñeta\n- **negrita**, *itálica*\n\n# Título\n## Subtítulo"}
        className={taClass}
        style={{ minHeight: 240 }}
      />
    );
  }

  return (
    <div className="flex gap-3 flex-1" style={{ minHeight: 240 }}>
      <textarea
        value={content}
        onChange={(e) => onChange(e.target.value)}
        onPaste={handlePaste}
        placeholder={"1. lista numerada\n- viñeta\n**negrita**, *itálica*"}
        className={taClass}
      />
      <div className="flex-1 overflow-y-auto border-l border-gray-100 dark:border-gray-700 pl-3">
        <MarkdownPreview content={content} />
      </div>
    </div>
  );
}

// ─── Notes Tab ───────────────────────────────────────────────────────────────
type NoteViewMode = 'preview' | 'edit';

function NotesTab({ project }: { project: Project }) {
  const { addPage, updatePage, deletePage } = useProjectsStore();
  const pages = project.pages ?? [];
  const [selectedId, setSelectedId] = useState<string | null>(pages[0]?.id ?? null);
  const [mode, setMode] = useState<NoteViewMode>('preview');
  const [addingPage, setAddingPage] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const newTitleRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (addingPage) newTitleRef.current?.focus(); }, [addingPage]);

  const selectedPage = pages.find((p) => p.id === selectedId) ?? null;

  const handleAddPage = () => {
    const title = newTitle.trim() || 'Sin título';
    addPage(project.id, title);
    setNewTitle('');
    setAddingPage(false);
  };

  // Al agregar página, seleccionarla y abrir en edit
  const prevLen = useRef(pages.length);
  useEffect(() => {
    if (pages.length > prevLen.current) {
      setSelectedId(pages[pages.length - 1].id);
      setMode('edit');
    }
    prevLen.current = pages.length;
  }, [pages]);

  return (
    <div className="mt-4 border-t border-gray-100 dark:border-gray-700 pt-4 flex gap-4" style={{ minHeight: 300 }}>
      {/* Sidebar de páginas */}
      <div className="w-36 shrink-0 flex flex-col gap-0.5">
        {pages.map((pg) => (
          <div key={pg.id} className="group flex items-center gap-1">
            <button
              onClick={() => { setSelectedId(pg.id); setMode('preview'); }}
              className={`flex-1 text-left text-xs px-2 py-1.5 rounded-md truncate transition-colors ${
                selectedId === pg.id
                  ? 'bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300 font-medium'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/40 hover:text-gray-900 dark:hover:text-gray-100'
              }`}
            >
              <FileText size={11} className="inline mr-1.5 opacity-60" />
              {pg.title || 'Sin título'}
            </button>
            <button
              onClick={() => {
                if (confirm('¿Eliminar página?')) {
                  deletePage(project.id, pg.id);
                  setSelectedId((id) => id === pg.id ? (pages.find((p) => p.id !== pg.id)?.id ?? null) : id);
                }
              }}
              className="opacity-0 group-hover:opacity-100 text-gray-300 dark:text-gray-600 hover:text-red-400 transition-all"
            >
              <X size={11} />
            </button>
          </div>
        ))}

        {addingPage ? (
          <input
            ref={newTitleRef}
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAddPage();
              if (e.key === 'Escape') { setAddingPage(false); setNewTitle(''); }
            }}
            onBlur={handleAddPage}
            placeholder="Nombre..."
            className="text-xs border-b border-violet-300 bg-transparent focus:outline-none px-2 py-1 text-gray-700 dark:text-gray-200"
          />
        ) : (
          <button
            onClick={() => setAddingPage(true)}
            className="text-xs text-gray-300 dark:text-gray-600 hover:text-violet-500 transition-colors px-2 py-1 text-left mt-1"
          >
            + Nueva página
          </button>
        )}
      </div>

      {/* Área principal */}
      <div className="flex-1 flex flex-col min-w-0">
        {selectedPage ? (
          <>
            {/* Cabecera */}
            <div className="flex items-start justify-between gap-2 mb-3">
              <input
                value={selectedPage.title}
                onChange={(e) => updatePage(project.id, selectedPage.id, { title: e.target.value })}
                className="flex-1 text-xl font-bold text-gray-900 dark:text-gray-100 bg-transparent border-b border-transparent hover:border-gray-200 focus:border-violet-300 focus:outline-none py-0.5 leading-tight"
              />
              <button
                onClick={() => setMode((m) => m === 'preview' ? 'edit' : 'preview')}
                className="shrink-0 text-xs flex items-center gap-1.5 text-gray-400 dark:text-gray-500 hover:text-violet-600 transition-colors mt-1"
              >
                {mode === 'preview' ? <SquarePen size={13} /> : <Eye size={13} />}
                {mode === 'preview' ? 'Editar' : 'Vista'}
              </button>
            </div>

            {mode === 'preview' ? (
              <div className="flex-1 overflow-y-auto">
                <MarkdownPreview content={selectedPage.content} />
              </div>
            ) : (
              <PageEditor
                content={selectedPage.content}
                onChange={(val) => updatePage(project.id, selectedPage.id, { content: val })}
                split={false}
              />
            )}
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-xs text-gray-400 dark:text-gray-500">Creá una página para empezar</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Proyecto expandido: tabs ─────────────────────────────────────────────────
type ProjectTab = 'tracks' | 'tareas' | 'notas';

function ProjectExpanded({ project }: { project: Project }) {
  const [tab, setTab] = useState<ProjectTab>('tracks');
  const TAB_LABELS: Record<ProjectTab, string> = { tracks: 'Tracks', tareas: 'Tareas', notas: 'Notas' };
  return (
    <div>
      <div className="flex gap-1 mt-4 border-b border-gray-100 dark:border-gray-700">
        {(['tracks', 'tareas', 'notas'] as ProjectTab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-1.5 text-xs font-medium transition-colors rounded-t-md ${
              tab === t ? 'text-violet-600 dark:text-violet-400 border-b-2 border-violet-500 -mb-px' : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300'
            }`}
          >
            {TAB_LABELS[t]}
          </button>
        ))}
      </div>
      {tab === 'tracks' && <TrackList project={project} />}
      {tab === 'tareas' && <ProjectTodoList project={project} />}
      {tab === 'notas' && <NotesTab project={project} />}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function ProjectsPage() {
  const { projects, addProject, updateProject, deleteProject } = useProjectsStore();
  const tasks = useTasksStore((s) => s.tasks);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const handleSubmit = (data: ProjectFormData) => {
    if (editing) updateProject(editing.id, data);
    else addProject(data);
    setModalOpen(false); setEditing(null);
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Proyectos</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">{projects.length} proyecto{projects.length !== 1 ? 's' : ''}</p>
        </div>
        <Button onClick={() => { setEditing(null); setModalOpen(true); }}><Plus size={16} /> Nuevo proyecto</Button>
      </div>

      {projects.length === 0 ? (
        <EmptyState icon={<Disc3 size={40} />} title="Sin proyectos" description="Creá tu primer álbum, EP o single para seguir su progreso." action={<Button onClick={() => setModalOpen(true)}><Plus size={16} /> Crear proyecto</Button>} />
      ) : (
        <div className="flex flex-col gap-4">
          {projects.map((p) => {
            const done = p.tracks.filter((t) => t.status === 'masterizado').length;
            const pct = p.tracks.length ? Math.round((done / p.tracks.length) * 100) : 0;
            const isExpanded = expanded === p.id;
            // Contador de tareas: cuenta Tasks del proyecto (padres) desde useTasksStore.
            const parentTasks = tasks.filter((t) => t.projectId === p.id && !t.parentTaskId);
            const todoTotal = parentTasks.length;
            const todoDone = parentTasks.filter((t) => t.status === 'completada').length;
            return (
              <div
                key={p.id}
                onClick={(e) => {
                  const el = e.target as HTMLElement;
                  // No togglear desde el contenido expandido ni desde controles interactivos.
                  if (el.closest('[data-project-body]')) return;
                  if (el.closest('button, a, input, select, textarea, label')) return;
                  setExpanded(isExpanded ? null : p.id);
                }}
                className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4 transition-colors hover:border-gray-300 dark:hover:border-gray-600"
              >
                <div className="flex items-start justify-between cursor-pointer select-none">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-gray-900 dark:text-gray-100">{p.title}</h3>
                      <Badge color="gray">{TYPE_OPTIONS.find((t) => t.value === p.type)?.label}</Badge>
                      <Badge color={STATUS_COLOR[p.status]}>{STATUS_LABEL[p.status]}</Badge>
                    </div>
                    <div className="flex gap-4 text-xs text-gray-400 dark:text-gray-500">
                      {p.studio && <span>Estudio: {p.studio}</span>}
                      {p.releaseDate && <span>Lanzamiento: {formatDate(p.releaseDate, 'd MMM yyyy')}</span>}
                      <span>{p.tracks.length} track{p.tracks.length !== 1 ? 's' : ''}</span>
                      {todoTotal > 0 && (
                        <span>{todoDone}/{todoTotal} tareas</span>
                      )}
                    </div>
                    {p.tracks.length > 0 && (
                      <div className="mt-2">
                        <div className="flex justify-between text-xs text-gray-400 dark:text-gray-500 mb-1">
                          <span>Progreso</span><span>{pct}%</span>
                        </div>
                        <div className="h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                          <div className="h-full bg-violet-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 ml-4">
                    <button onClick={() => { setEditing(p); setModalOpen(true); }} className="text-gray-400 dark:text-gray-500 hover:text-violet-600 p-1 transition-colors"><Pencil size={15} /></button>
                    <button onClick={() => { if (confirm('¿Eliminar proyecto?')) deleteProject(p.id); }} className="text-gray-400 dark:text-gray-500 hover:text-red-600 p-1 transition-colors"><Trash2 size={15} /></button>
                    <button onClick={() => setExpanded(isExpanded ? null : p.id)} className="text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-200 p-1 transition-colors">
                      {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                    </button>
                  </div>
                </div>
                {isExpanded && (
                  <div data-project-body onClick={(e) => e.stopPropagation()}>
                    <ProjectExpanded project={p} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => { setModalOpen(false); setEditing(null); }} title={editing ? 'Editar proyecto' : 'Nuevo proyecto'} size="lg">
        <ProjectForm initial={editing ?? undefined} onSubmit={handleSubmit} onCancel={() => { setModalOpen(false); setEditing(null); }} />
      </Modal>
    </div>
  );
}

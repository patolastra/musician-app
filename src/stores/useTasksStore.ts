import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import type { Task, TaskStatus } from '../types/tasks';

interface TasksState {
  tasks: Task[];
  addTask: (t: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateTask: (id: string, updates: Partial<Omit<Task, 'id' | 'createdAt'>>) => void;
  deleteTask: (id: string) => void;
  moveTask: (id: string, status: TaskStatus) => void;
  /**
   * Asigna `order = índice` a cada id de `orderedIds` (escribe en el campo `order`
   * de cada Task). Robusto: el orden vive en la Task, no en la posición del array
   * global, por lo que es estable frente a los múltiples contextos de Task
   * (projectId/trackId/parentTaskId). Usado por el drag&drop de tareas de Track.
   */
  reorderTasks: (orderedIds: string[]) => void;
  /** Inserción idempotente por id (usada por backfills; no sobrescribe existentes). */
  importTask: (task: Task) => void;
}

export const useTasksStore = create<TasksState>()(
  persist(
    (set) => ({
      tasks: [],
      addTask: (data) => {
        const now = new Date().toISOString();
        set((s) => ({ tasks: [...s.tasks, { ...data, id: nanoid(), createdAt: now, updatedAt: now }] }));
      },
      updateTask: (id, updates) => {
        set((s) => ({
          tasks: s.tasks.map((t) =>
            t.id === id ? { ...t, ...updates, updatedAt: new Date().toISOString() } : t
          ),
        }));
      },
      deleteTask: (id) => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),
      reorderTasks: (orderedIds) => {
        set((s) => {
          const now = new Date().toISOString();
          return {
            tasks: s.tasks.map((t) => {
              const i = orderedIds.indexOf(t.id);
              return i === -1 ? t : { ...t, order: i, updatedAt: now };
            }),
          };
        });
      },
      importTask: (task) =>
        set((s) => (s.tasks.some((t) => t.id === task.id) ? s : { tasks: [...s.tasks, task] })),
      moveTask: (id, status) => {
        set((s) => ({
          tasks: s.tasks.map((t) =>
            t.id === id ? { ...t, status, updatedAt: new Date().toISOString() } : t
          ),
        }));
      },
    }),
    { name: 'musician-tasks' }
  )
);

/**
 * Fase C · Selector de tareas por Track. Aditivo: no consumido aún por ninguna
 * vista. Uso: `useTasksStore(tasksByTrack(trackId))`.
 */
export const tasksByTrack = (trackId: string) => (s: TasksState) =>
  s.tasks.filter((t) => t.trackId === trackId);

import type { Task } from '../../types/tasks';
import { useProjectsStore } from '../../stores/useProjectsStore';
import { useTasksStore } from '../../stores/useTasksStore';

// ─── Fase A · A2 · Snapshot único ProjectTodo/Subtask → Task ──────────────────
// Copia paralela (NO sincronización) del estado inicial de las tareas embebidas
// de proyectos hacia el sistema único `useTasksStore`. Se ejecuta UNA sola vez:
//
//   - Marcador run-once: clave nueva `musician-projects-tasks-backfill`. Si existe,
//     el backfill es no-op (cambios/altas/bajas posteriores NO se re-migran).
//   - Anti-duplicado (defensa): ids deterministas `pt:<todoId>` / `pst:<subId>` +
//     `importTask` (inserta solo si el id no existe).
//
// La fuente de verdad sigue siendo `project.todos`. Ninguna vista consume estas
// tasks (TasksPage las oculta con el guard `!projectId`).
const MARKER_KEY = 'musician-projects-tasks-backfill';
const MARKER_VERSION = 1;

export function runProjectTasksBackfill(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    if (localStorage.getItem(MARKER_KEY)) return; // ya corrió: no-op

    const { projects } = useProjectsStore.getState();
    const { importTask } = useTasksStore.getState();
    const now = new Date().toISOString();

    for (const p of projects) {
      for (const todo of p.todos ?? []) {
        const parentId = `pt:${todo.id}`;
        const parent: Task = {
          id: parentId,
          title: todo.text,
          description: todo.note ?? '',
          priority: 'media',
          status: todo.done ? 'completada' : 'pendiente',
          tags: [],
          projectId: p.id,
          createdAt: now,
          updatedAt: now,
        };
        importTask(parent);

        for (const sub of todo.subtasks ?? []) {
          const child: Task = {
            id: `pst:${sub.id}`,
            title: sub.text,
            description: sub.note ?? '',
            priority: 'media',
            status: sub.done ? 'completada' : 'pendiente',
            tags: [],
            projectId: p.id,
            parentTaskId: parentId,
            createdAt: now,
            updatedAt: now,
          };
          importTask(child);
        }
      }
    }

    localStorage.setItem(MARKER_KEY, JSON.stringify({ version: MARKER_VERSION, ranAt: now }));
  } catch {
    // No interrumpir el arranque si la migración falla.
  }
}

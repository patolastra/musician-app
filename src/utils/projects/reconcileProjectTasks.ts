import type { Task } from '../../types/tasks';
import { useProjectsStore } from '../../stores/useProjectsStore';
import { useTasksStore } from '../../stores/useTasksStore';

// ─── Fase A · A3 · Top-up de reconciliación (run-once, idempotente) ────────────
// Completa el snapshot de A2: importa a `useTasksStore` cualquier ProjectTodo /
// ProjectSubtask que aún no tenga su Task (p. ej. creados por la UI legacy entre
// A2 y A3, que el backfill run-once de A2 no alcanzó). Garantiza que, al pasar la
// lectura de la pestaña Tareas a Tasks, no se pierda ningún dato existente.
//
// No es sincronización: corre UNA sola vez (marcador propio, independiente del de
// A2). Idempotente: ids deterministas `pt:`/`pst:` + `importTask` (inserta solo si
// el id no existe). No toca `project.todos` (sigue siendo legacy intacto).
const MARKER_KEY = 'musician-projects-tasks-reconcile';
const MARKER_VERSION = 1;

export function runProjectTasksReconcile(): void {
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
    // No interrumpir el arranque si la reconciliación falla.
  }
}

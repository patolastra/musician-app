export type TaskPriority = 'alta' | 'media' | 'baja';
export type TaskStatus = 'pendiente' | 'en_progreso' | 'completada';

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate?: string;
  tags: string[];
  showId?: string;
  projectId?: string;
  trackId?: string;
  opportunityId?: string;
  parentTaskId?: string;
  /**
   * Orden manual dentro de su contexto (hoy: tareas de un Track). Opcional y
   * aditivo. Se asigna vía reorderTasks; las tareas sin `order` se ordenan al
   * final por orden de creación. No afecta otras vistas (proyecto, subtareas).
   */
  order?: number;
  createdAt: string;
  updatedAt: string;
}

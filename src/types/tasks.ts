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
  opportunityId?: string;
  createdAt: string;
  updatedAt: string;
}

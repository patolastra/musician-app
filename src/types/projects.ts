export type ProjectType = 'album' | 'ep' | 'single' | 'banda_sonora' | 'otro';
export type ProjectStatus = 'idea' | 'en_progreso' | 'mezcla' | 'masterizado' | 'publicado';
export type TrackStatus = 'idea' | 'demograbado' | 'grabado' | 'mezclado' | 'masterizado';

export interface TodoItem {
  id: string;
  text: string;
  done: boolean;
}

export interface ProjectSubtask {
  id: string;
  text: string;
  done: boolean;
  note: string;
}

export interface ProjectTodo {
  id: string;
  text: string;
  done: boolean;
  note: string;
  subtasks: ProjectSubtask[];
}

export interface Track {
  id: string;
  title: string;
  order: number;
  status: TrackStatus;
  songId?: string;
  durationSeconds?: number;
  notes: string;
  todos: TodoItem[];
  bitacora: string;
}

export interface ProjectPage {
  id: string;
  title: string;
  content: string;
  createdAt: string;
}

export interface Project {
  id: string;
  title: string;
  type: ProjectType;
  status: ProjectStatus;
  releaseDate?: string;
  label?: string;
  studio?: string;
  budget?: number;
  tracks: Track[];
  todos: ProjectTodo[];
  pages: ProjectPage[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

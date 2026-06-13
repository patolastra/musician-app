export type ProjectType = 'album' | 'ep' | 'single' | 'banda_sonora' | 'otro';
export type ProjectStatus = 'idea' | 'en_progreso' | 'mezcla' | 'masterizado' | 'publicado';
export type TrackStatus = 'idea' | 'demograbado' | 'grabado' | 'mezclado' | 'masterizado';

export interface Track {
  id: string;
  order: number;
  status: TrackStatus;
  songId: string;
  notes: string;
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
  pages: ProjectPage[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

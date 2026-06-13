import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import type { Project, Track, TodoItem, ProjectTodo, ProjectSubtask, ProjectPage } from '../types/projects';

interface ProjectsState {
  projects: Project[];
  addProject: (p: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateProject: (id: string, updates: Partial<Omit<Project, 'id' | 'createdAt'>>) => void;
  deleteProject: (id: string) => void;

  // Tracks
  addTrack: (projectId: string, track: Omit<Track, 'id'>) => void;
  updateTrack: (projectId: string, trackId: string, updates: Partial<Track>) => void;
  deleteTrack: (projectId: string, trackId: string) => void;

  // Track todos
  addTodo: (projectId: string, trackId: string, text: string) => void;
  toggleTodo: (projectId: string, trackId: string, todoId: string) => void;
  deleteTodo: (projectId: string, trackId: string, todoId: string) => void;

  // Project-level todos
  addProjectTodo: (projectId: string, text: string) => void;
  updateProjectTodo: (projectId: string, todoId: string, updates: Partial<Omit<ProjectTodo, 'id' | 'subtasks'>>) => void;
  toggleProjectTodo: (projectId: string, todoId: string) => void;
  deleteProjectTodo: (projectId: string, todoId: string) => void;

  // Project-level subtasks
  addSubtask: (projectId: string, todoId: string, text: string) => void;
  updateSubtask: (projectId: string, todoId: string, subtaskId: string, updates: Partial<Omit<ProjectSubtask, 'id'>>) => void;
  toggleSubtask: (projectId: string, todoId: string, subtaskId: string) => void;
  deleteSubtask: (projectId: string, todoId: string, subtaskId: string) => void;

  // Pages (Notas)
  addPage: (projectId: string, title: string) => void;
  updatePage: (projectId: string, pageId: string, updates: Partial<Omit<ProjectPage, 'id' | 'createdAt'>>) => void;
  deletePage: (projectId: string, pageId: string) => void;
}

function touchProject(p: Project): Project {
  return { ...p, updatedAt: new Date().toISOString() };
}

export const useProjectsStore = create<ProjectsState>()(
  persist(
    (set) => ({
      projects: [],

      addProject: (data) => {
        const now = new Date().toISOString();
        set((s) => ({
          projects: [...s.projects, { ...data, todos: data.todos ?? [], pages: data.pages ?? [], id: nanoid(), createdAt: now, updatedAt: now }],
        }));
      },

      updateProject: (id, updates) => {
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === id ? touchProject({ ...p, ...updates }) : p
          ),
        }));
      },

      deleteProject: (id) => set((s) => ({ projects: s.projects.filter((p) => p.id !== id) })),

      // --- Tracks ---
      addTrack: (projectId, trackData) => {
        const track: Track = { ...trackData, id: nanoid(), todos: [], bitacora: '' };
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === projectId ? touchProject({ ...p, tracks: [...p.tracks, track] }) : p
          ),
        }));
      },

      updateTrack: (projectId, trackId, updates) => {
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === projectId
              ? touchProject({ ...p, tracks: p.tracks.map((t) => (t.id === trackId ? { ...t, ...updates } : t)) })
              : p
          ),
        }));
      },

      deleteTrack: (projectId, trackId) => {
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === projectId ? touchProject({ ...p, tracks: p.tracks.filter((t) => t.id !== trackId) }) : p
          ),
        }));
      },

      // --- Track todos ---
      addTodo: (projectId, trackId, text) => {
        const todo: TodoItem = { id: nanoid(), text, done: false };
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === projectId
              ? touchProject({
                  ...p,
                  tracks: p.tracks.map((t) =>
                    t.id === trackId ? { ...t, todos: [...(t.todos ?? []), todo] } : t
                  ),
                })
              : p
          ),
        }));
      },

      toggleTodo: (projectId, trackId, todoId) => {
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === projectId
              ? touchProject({
                  ...p,
                  tracks: p.tracks.map((t) =>
                    t.id === trackId
                      ? { ...t, todos: (t.todos ?? []).map((td) => td.id === todoId ? { ...td, done: !td.done } : td) }
                      : t
                  ),
                })
              : p
          ),
        }));
      },

      deleteTodo: (projectId, trackId, todoId) => {
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === projectId
              ? touchProject({
                  ...p,
                  tracks: p.tracks.map((t) =>
                    t.id === trackId ? { ...t, todos: (t.todos ?? []).filter((td) => td.id !== todoId) } : t
                  ),
                })
              : p
          ),
        }));
      },

      // --- Project-level todos ---
      addProjectTodo: (projectId, text) => {
        const todo: ProjectTodo = { id: nanoid(), text, done: false, note: '', subtasks: [] };
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === projectId ? touchProject({ ...p, todos: [...(p.todos ?? []), todo] }) : p
          ),
        }));
      },

      updateProjectTodo: (projectId, todoId, updates) => {
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === projectId
              ? touchProject({
                  ...p,
                  todos: (p.todos ?? []).map((td) => td.id === todoId ? { ...td, ...updates } : td),
                })
              : p
          ),
        }));
      },

      toggleProjectTodo: (projectId, todoId) => {
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === projectId
              ? touchProject({
                  ...p,
                  todos: (p.todos ?? []).map((td) => td.id === todoId ? { ...td, done: !td.done } : td),
                })
              : p
          ),
        }));
      },

      deleteProjectTodo: (projectId, todoId) => {
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === projectId
              ? touchProject({ ...p, todos: (p.todos ?? []).filter((td) => td.id !== todoId) })
              : p
          ),
        }));
      },

      // --- Subtasks ---
      addSubtask: (projectId, todoId, text) => {
        const sub: ProjectSubtask = { id: nanoid(), text, done: false, note: '' };
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === projectId
              ? touchProject({
                  ...p,
                  todos: (p.todos ?? []).map((td) =>
                    td.id === todoId ? { ...td, subtasks: [...td.subtasks, sub] } : td
                  ),
                })
              : p
          ),
        }));
      },

      updateSubtask: (projectId, todoId, subtaskId, updates) => {
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === projectId
              ? touchProject({
                  ...p,
                  todos: (p.todos ?? []).map((td) =>
                    td.id === todoId
                      ? { ...td, subtasks: td.subtasks.map((st) => st.id === subtaskId ? { ...st, ...updates } : st) }
                      : td
                  ),
                })
              : p
          ),
        }));
      },

      toggleSubtask: (projectId, todoId, subtaskId) => {
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === projectId
              ? touchProject({
                  ...p,
                  todos: (p.todos ?? []).map((td) =>
                    td.id === todoId
                      ? { ...td, subtasks: td.subtasks.map((st) => st.id === subtaskId ? { ...st, done: !st.done } : st) }
                      : td
                  ),
                })
              : p
          ),
        }));
      },

      deleteSubtask: (projectId, todoId, subtaskId) => {
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === projectId
              ? touchProject({
                  ...p,
                  todos: (p.todos ?? []).map((td) =>
                    td.id === todoId
                      ? { ...td, subtasks: td.subtasks.filter((st) => st.id !== subtaskId) }
                      : td
                  ),
                })
              : p
          ),
        }));
      },

      // --- Pages ---
      addPage: (projectId, title) => {
        const page: ProjectPage = { id: nanoid(), title, content: '', createdAt: new Date().toISOString() };
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === projectId ? touchProject({ ...p, pages: [...(p.pages ?? []), page] }) : p
          ),
        }));
      },

      updatePage: (projectId, pageId, updates) => {
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === projectId
              ? touchProject({ ...p, pages: (p.pages ?? []).map((pg) => pg.id === pageId ? { ...pg, ...updates } : pg) })
              : p
          ),
        }));
      },

      deletePage: (projectId, pageId) => {
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === projectId
              ? touchProject({ ...p, pages: (p.pages ?? []).filter((pg) => pg.id !== pageId) })
              : p
          ),
        }));
      },
    }),
    { name: 'musician-projects' }
  )
);

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import type { DevNote } from '../types/devNotes';

interface DevNotesState {
  notes: DevNote[];
  addNote: (data: Pick<DevNote, 'kind' | 'text' | 'route' | 'routeLabel' | 'target'>) => void;
  toggleResolved: (id: string) => void;
  deleteNote: (id: string) => void;
  clearResolved: () => void;
}

export const useDevNotesStore = create<DevNotesState>()(
  persist(
    (set) => ({
      notes: [],
      addNote: (data) => {
        const now = new Date().toISOString();
        set((s) => ({
          notes: [{ ...data, id: nanoid(), createdAt: now, resolved: false }, ...s.notes],
        }));
      },
      toggleResolved: (id) =>
        set((s) => ({
          notes: s.notes.map((n) =>
            n.id === id
              ? { ...n, resolved: !n.resolved, resolvedAt: !n.resolved ? new Date().toISOString() : undefined }
              : n
          ),
        })),
      deleteNote: (id) => set((s) => ({ notes: s.notes.filter((n) => n.id !== id) })),
      clearResolved: () => set((s) => ({ notes: s.notes.filter((n) => !n.resolved) })),
    }),
    { name: 'musician-devnotes' }
  )
);

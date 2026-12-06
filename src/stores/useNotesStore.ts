import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import type { Note } from '../types/notes';

interface NotesState {
  notes: Note[];
  /** Crea una página vacía y devuelve su id. */
  createNote: () => string;
  updateNote: (id: string, patch: Partial<Pick<Note, 'title' | 'text'>>) => void;
  deleteNote: (id: string) => void;
  /** Borra las páginas que quedaron sin título ni texto. */
  purgeEmpty: () => void;
}

const isEmpty = (n: Note) => !n.title?.trim() && !n.text.trim();

export const useNotesStore = create<NotesState>()(
  persist(
    (set) => ({
      notes: [],
      createNote: () => {
        const id = nanoid();
        const now = new Date().toISOString();
        set((s) => ({ notes: [{ id, title: '', text: '', createdAt: now }, ...s.notes] }));
        return id;
      },
      updateNote: (id, patch) =>
        set((s) => ({
          notes: s.notes.map((n) =>
            n.id === id ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n
          ),
        })),
      deleteNote: (id) => set((s) => ({ notes: s.notes.filter((n) => n.id !== id) })),
      purgeEmpty: () =>
        set((s) => (s.notes.some(isEmpty) ? { notes: s.notes.filter((n) => !isEmpty(n)) } : s)),
    }),
    { name: 'musician-notes' }
  )
);

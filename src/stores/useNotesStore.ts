import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import type { Note } from '../types/notes';

interface NotesState {
  notes: Note[];
  addNote: (text: string) => void;
  updateNote: (id: string, text: string) => void;
  deleteNote: (id: string) => void;
}

export const useNotesStore = create<NotesState>()(
  persist(
    (set) => ({
      notes: [],
      addNote: (text) => {
        const t = text.trim();
        if (!t) return;
        const now = new Date().toISOString();
        set((s) => ({ notes: [{ id: nanoid(), text: t, createdAt: now }, ...s.notes] }));
      },
      updateNote: (id, text) => {
        const t = text.trim();
        if (!t) return;
        set((s) => ({
          notes: s.notes.map((n) =>
            n.id === id ? { ...n, text: t, updatedAt: new Date().toISOString() } : n
          ),
        }));
      },
      deleteNote: (id) => set((s) => ({ notes: s.notes.filter((n) => n.id !== id) })),
    }),
    { name: 'musician-notes' }
  )
);

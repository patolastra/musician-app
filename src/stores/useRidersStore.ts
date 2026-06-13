import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import type { RiderDocument } from '../types/riders';

interface RidersState {
  documents: RiderDocument[];
  addDocument: (d: Omit<RiderDocument, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateDocument: (id: string, updates: Partial<Omit<RiderDocument, 'id' | 'createdAt'>>) => void;
  deleteDocument: (id: string) => void;
  duplicateDocument: (id: string) => void;
}

export const useRidersStore = create<RidersState>()(
  persist(
    (set, get) => ({
      documents: [],
      addDocument: (data) => {
        const now = new Date().toISOString();
        set((s) => ({ documents: [...s.documents, { ...data, id: nanoid(), createdAt: now, updatedAt: now }] }));
      },
      updateDocument: (id, updates) => {
        set((s) => ({
          documents: s.documents.map((d) =>
            d.id === id ? { ...d, ...updates, updatedAt: new Date().toISOString() } : d
          ),
        }));
      },
      deleteDocument: (id) => set((s) => ({ documents: s.documents.filter((d) => d.id !== id) })),
      duplicateDocument: (id) => {
        const original = get().documents.find((d) => d.id === id);
        if (!original) return;
        const now = new Date().toISOString();
        const copy: RiderDocument = {
          ...original,
          id: nanoid(),
          title: `${original.title} (copia)`,
          isTemplate: false,
          version: 1,
          createdAt: now,
          updatedAt: now,
        };
        set((s) => ({ documents: [...s.documents, copy] }));
      },
    }),
    { name: 'musician-riders' }
  )
);

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import type { Show } from '../types/shows';

interface ShowsState {
  shows: Show[];
  addShow: (show: Omit<Show, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateShow: (id: string, updates: Partial<Omit<Show, 'id' | 'createdAt'>>) => void;
  deleteShow: (id: string) => void;
  getShowById: (id: string) => Show | undefined;
}

export const useShowsStore = create<ShowsState>()(
  persist(
    (set, get) => ({
      shows: [],
      addShow: (data) => {
        const now = new Date().toISOString();
        set((s) => ({ shows: [...s.shows, { ...data, id: nanoid(), createdAt: now, updatedAt: now }] }));
      },
      updateShow: (id, updates) => {
        set((s) => ({
          shows: s.shows.map((show) =>
            show.id === id ? { ...show, ...updates, updatedAt: new Date().toISOString() } : show
          ),
        }));
      },
      deleteShow: (id) => set((s) => ({ shows: s.shows.filter((show) => show.id !== id) })),
      getShowById: (id) => get().shows.find((s) => s.id === id),
    }),
    { name: 'musician-shows' }
  )
);

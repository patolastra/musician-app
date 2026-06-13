import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import type { SocialLink, PressNote, MetricEntry } from '../types/press';

interface PressState {
  bio: string;
  socialLinks: SocialLink[];
  pressNotes: PressNote[];
  metrics: MetricEntry[];
  setBio: (bio: string) => void;
  setSocialLinks: (links: SocialLink[]) => void;
  addPressNote: (n: Omit<PressNote, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updatePressNote: (id: string, updates: Partial<Omit<PressNote, 'id' | 'createdAt'>>) => void;
  deletePressNote: (id: string) => void;
  addMetric: (m: Omit<MetricEntry, 'id'>) => void;
  deleteMetric: (id: string) => void;
}

export const usePressStore = create<PressState>()(
  persist(
    (set) => ({
      bio: '',
      socialLinks: [],
      pressNotes: [],
      metrics: [],
      setBio: (bio) => set({ bio }),
      setSocialLinks: (socialLinks) => set({ socialLinks }),
      addPressNote: (data) => {
        const now = new Date().toISOString();
        set((s) => ({ pressNotes: [...s.pressNotes, { ...data, id: nanoid(), createdAt: now, updatedAt: now }] }));
      },
      updatePressNote: (id, updates) => {
        set((s) => ({
          pressNotes: s.pressNotes.map((n) =>
            n.id === id ? { ...n, ...updates, updatedAt: new Date().toISOString() } : n
          ),
        }));
      },
      deletePressNote: (id) => set((s) => ({ pressNotes: s.pressNotes.filter((n) => n.id !== id) })),
      addMetric: (data) => set((s) => ({ metrics: [...s.metrics, { ...data, id: nanoid() }] })),
      deleteMetric: (id) => set((s) => ({ metrics: s.metrics.filter((m) => m.id !== id) })),
    }),
    { name: 'musician-press' }
  )
);

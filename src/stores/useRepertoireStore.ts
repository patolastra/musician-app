import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import type { Song, Setlist, SetlistEntry } from '../types/repertoire';

interface RepertoireState {
  songs: Song[];
  setlists: Setlist[];
  addSong: (s: Omit<Song, 'id' | 'createdAt' | 'updatedAt'>) => string;
  updateSong: (id: string, updates: Partial<Omit<Song, 'id' | 'createdAt'>>) => void;
  deleteSong: (id: string) => void;
  getSongById: (id: string) => Song | undefined;
  addSetlist: (s: Omit<Setlist, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateSetlist: (id: string, updates: Partial<Omit<Setlist, 'id' | 'createdAt'>>) => void;
  deleteSetlist: (id: string) => void;
  reorderSetlistSongs: (setlistId: string, songs: SetlistEntry[]) => void;
}

export const useRepertoireStore = create<RepertoireState>()(
  persist(
    (set, get) => ({
      songs: [],
      setlists: [],
      addSong: (data) => {
        const id = nanoid();
        const now = new Date().toISOString();
        set((s) => ({ songs: [...s.songs, { ...data, id, createdAt: now, updatedAt: now }] }));
        return id;
      },
      updateSong: (id, updates) => {
        set((s) => ({
          songs: s.songs.map((song) =>
            song.id === id ? { ...song, ...updates, updatedAt: new Date().toISOString() } : song
          ),
        }));
      },
      deleteSong: (id) => set((s) => ({ songs: s.songs.filter((song) => song.id !== id) })),
      getSongById: (id) => get().songs.find((s) => s.id === id),
      addSetlist: (data) => {
        const now = new Date().toISOString();
        set((s) => ({ setlists: [...s.setlists, { ...data, id: nanoid(), createdAt: now, updatedAt: now }] }));
      },
      updateSetlist: (id, updates) => {
        set((s) => ({
          setlists: s.setlists.map((sl) =>
            sl.id === id ? { ...sl, ...updates, updatedAt: new Date().toISOString() } : sl
          ),
        }));
      },
      deleteSetlist: (id) => set((s) => ({ setlists: s.setlists.filter((sl) => sl.id !== id) })),
      reorderSetlistSongs: (setlistId, songs) => {
        set((s) => ({
          setlists: s.setlists.map((sl) =>
            sl.id === setlistId ? { ...sl, songs, updatedAt: new Date().toISOString() } : sl
          ),
        }));
      },
    }),
    { name: 'musician-repertoire' }
  )
);

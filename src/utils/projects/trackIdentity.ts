import type { Track } from '../../types/projects';
import type { Song } from '../../types/repertoire';

// ─── Fase B3 · Resolver de identidad de Track ─────────────────────────────────
// Fuente de verdad para title/durationSeconds al MOSTRAR: si el track tiene
// `songId` y la Song existe, usa los datos de la Song; si no, fallback a los
// campos legacy del track. No cambia ninguna escritura.
export interface TrackIdentity {
  title: string;
  durationSeconds: number;
}

export type SongIndex = Map<string, Song>;

export function buildSongIndex(songs: Song[]): SongIndex {
  return new Map(songs.map((s) => [s.id, s]));
}

export function resolveTrackIdentity(track: Track, index: SongIndex): TrackIdentity {
  const song = track.songId ? index.get(track.songId) : undefined;
  return {
    title: song?.title ?? track.title,
    durationSeconds: song?.durationSeconds ?? track.durationSeconds ?? 0,
  };
}

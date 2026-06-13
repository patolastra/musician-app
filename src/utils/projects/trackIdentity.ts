import type { Track } from '../../types/projects';
import type { Song } from '../../types/repertoire';

// ─── Fase B5 · Resolver de identidad de Track ─────────────────────────────────
// Song es la única dueña de title/durationSeconds. La identidad se resuelve
// exclusivamente desde la Song enlazada (`songId`); si no hay Song, valores
// vacíos (sin fallback a campos legacy del track, ya eliminados).
export interface TrackIdentity {
  title: string;
  durationSeconds: number;
}

export type SongIndex = Map<string, Song>;

export function buildSongIndex(songs: Song[]): SongIndex {
  return new Map(songs.map((s) => [s.id, s]));
}

export function resolveTrackIdentity(track: Track, index: SongIndex): TrackIdentity {
  const song = index.get(track.songId);
  return {
    title: song?.title ?? '',
    durationSeconds: song?.durationSeconds ?? 0,
  };
}

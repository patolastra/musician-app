export type SongKey =
  | 'C' | 'C#' | 'Db' | 'D' | 'D#' | 'Eb' | 'E' | 'F'
  | 'F#' | 'Gb' | 'G' | 'G#' | 'Ab' | 'A' | 'A#' | 'Bb' | 'B';

export interface Song {
  id: string;
  title: string;
  artist: string;
  isOriginal: boolean;
  key: SongKey;
  bpm?: number;
  durationSeconds: number;
  genre: string;
  notes: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface SetlistEntry {
  songId: string;
  order: number;
  notes: string;
}

export interface Setlist {
  id: string;
  name: string;
  showId?: string;
  songs: SetlistEntry[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

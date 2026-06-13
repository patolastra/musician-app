import { useProjectsStore } from '../../stores/useProjectsStore';
import { useRepertoireStore } from '../../stores/useRepertoireStore';

// ─── Fase B2 · Backfill Track → Song (run-once, idempotente) ───────────────────
// Asegura que todo track existente tenga `songId`:
//   - si ya tiene songId → no hace nada
//   - si existe una Song con el mismo título → reutiliza su id (no duplica)
//   - si no → crea una Song nueva desde los datos del track y enlaza
//
// Idempotente por triple guarda: marcador run-once + chequeo `track.songId` +
// índice título→id (evita crear canciones duplicadas dentro de la misma corrida).
// No es sincronización: corre una sola vez. No toca `Track.title` ni
// `Track.durationSeconds` (compatibilidad total; las vistas siguen leyendo title).
const MARKER_KEY = 'musician-projects-track-songs-backfill';
const MARKER_VERSION = 1;

export function runTrackSongsBackfill(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    if (localStorage.getItem(MARKER_KEY)) return; // ya corrió: no-op

    const projectsStore = useProjectsStore.getState();
    const repertoire = useRepertoireStore.getState();

    // Índice título(normalizado) → songId de las canciones existentes.
    const byTitle = new Map<string, string>();
    for (const s of repertoire.songs) {
      const k = s.title.trim().toLowerCase();
      if (k && !byTitle.has(k)) byTitle.set(k, s.id);
    }

    for (const p of projectsStore.projects) {
      for (const t of p.tracks) {
        if (t.songId) continue; // ya enlazado

        const key = (t.title ?? '').trim().toLowerCase();
        let songId = key ? byTitle.get(key) : undefined;

        if (!songId) {
          songId = repertoire.addSong({
            title: t.title ?? 'Sin título',
            artist: 'propio',
            isOriginal: true,
            key: 'C',
            durationSeconds: t.durationSeconds ?? 0,
            genre: '',
            notes: '',
            tags: [],
          });
          if (key) byTitle.set(key, songId);
        }

        projectsStore.updateTrack(p.id, t.id, { songId });
      }
    }

    localStorage.setItem(MARKER_KEY, JSON.stringify({ version: MARKER_VERSION, ranAt: new Date().toISOString() }));
  } catch {
    // No interrumpir el arranque si el backfill falla.
  }
}

import { useState } from 'react';
import { Plus, Music2, List, Pencil, Trash2, GripVertical } from 'lucide-react';
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import {
  SortableContext, useSortable, verticalListSortingStrategy, arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useRepertoireStore } from '../../stores/useRepertoireStore';
import type { Song, Setlist, SongKey, SetlistEntry } from '../../types/repertoire';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Textarea from '../../components/ui/Textarea';
import { formatDuration } from '../../utils/formatDate';

const KEYS: SongKey[] = ['C', 'C#', 'Db', 'D', 'D#', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'G#', 'Ab', 'A', 'A#', 'Bb', 'B'];

type SongFormData = Omit<Song, 'id' | 'createdAt' | 'updatedAt'>;
const SONG_EMPTY: SongFormData = { title: '', artist: 'propio', isOriginal: true, key: 'C', durationSeconds: 0, genre: '', notes: '', tags: [] };

function SongForm({ initial = {}, onSubmit, onCancel }: { initial?: Partial<SongFormData>; onSubmit: (d: SongFormData) => void; onCancel: () => void; }) {
  const [form, setForm] = useState<SongFormData>({ ...SONG_EMPTY, ...initial });
  const set = (f: keyof SongFormData, v: unknown) => setForm((p) => ({ ...p, [f]: v }));
  const [durMin, setDurMin] = useState(Math.floor((form.durationSeconds ?? 0) / 60));
  const [durSec, setDurSec] = useState((form.durationSeconds ?? 0) % 60);

  const updateDur = (min: number, sec: number) => {
    setDurMin(min); setDurSec(sec);
    set('durationSeconds', min * 60 + sec);
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(form); }} className="flex flex-col gap-4">
      <Input label="Título" value={form.title} onChange={(e) => set('title', e.target.value)} required />
      <div className="grid grid-cols-2 gap-3">
        <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200 cursor-pointer col-span-2">
          <input type="checkbox" checked={form.isOriginal} onChange={(e) => { set('isOriginal', e.target.checked); if (e.target.checked) set('artist', 'propio'); }} className="rounded" />
          Es canción propia
        </label>
        {!form.isOriginal && <Input label="Artista original" value={form.artist} onChange={(e) => set('artist', e.target.value)} />}
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Select label="Tonalidad" options={KEYS.map((k) => ({ value: k, label: k }))} value={form.key} onChange={(e) => set('key', e.target.value as SongKey)} />
        <Input label="BPM" type="number" min={0} value={form.bpm ?? ''} onChange={(e) => set('bpm', e.target.value ? Number(e.target.value) : undefined)} />
        <Input label="Género" value={form.genre} onChange={(e) => set('genre', e.target.value)} />
      </div>
      <div className="flex items-end gap-2">
        <Input label="Duración (min)" type="number" min={0} max={60} value={durMin} onChange={(e) => updateDur(Number(e.target.value), durSec)} className="w-24" />
        <span className="pb-2 text-gray-500 dark:text-gray-400">:</span>
        <Input label="(seg)" type="number" min={0} max={59} value={durSec} onChange={(e) => updateDur(durMin, Number(e.target.value))} className="w-24" />
      </div>
      <Textarea label="Notas" value={form.notes} onChange={(e) => set('notes', e.target.value)} rows={2} />
      <div className="flex gap-2 justify-end pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancelar</Button>
        <Button type="submit">Guardar</Button>
      </div>
    </form>
  );
}

function SortableSongItem({ entry, songs, onRemove }: { entry: SetlistEntry; songs: Song[]; onRemove: () => void; }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: entry.songId });
  const song = songs.find((s) => s.id === entry.songId);
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className="flex items-center gap-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 shadow-sm">
      <button {...attributes} {...listeners} className="text-gray-300 dark:text-gray-600 cursor-grab active:cursor-grabbing"><GripVertical size={16} /></button>
      <span className="text-xs text-gray-400 dark:text-gray-500 w-5">{entry.order + 1}</span>
      <span className="flex-1 text-sm font-medium text-gray-900 dark:text-gray-100">{song?.title ?? 'Canción eliminada'}</span>
      {song && <span className="text-xs text-gray-400 dark:text-gray-500">{song.key} • {formatDuration(song.durationSeconds)}</span>}
      <button onClick={onRemove} className="text-gray-300 dark:text-gray-600 hover:text-red-500 transition-colors"><Trash2 size={13} /></button>
    </div>
  );
}

function SetlistEditor({ setlist, songs, onSave, onCancel }: {
  setlist: Partial<Setlist> & { name: string };
  songs: Song[];
  onSave: (name: string, entries: SetlistEntry[], notes: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(setlist.name);
  const [notes, setNotes] = useState(setlist.notes ?? '');
  const [entries, setEntries] = useState<SetlistEntry[]>(setlist.songs ?? []);
  const sensors = useSensors(useSensor(PointerSensor));

  const addSong = (songId: string) => {
    if (entries.find((e) => e.songId === songId)) return;
    setEntries((prev) => [...prev, { songId, order: prev.length, notes: '' }]);
  };

  const removeSong = (songId: string) => {
    setEntries((prev) => prev.filter((e) => e.songId !== songId).map((e, i) => ({ ...e, order: i })));
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const oldIndex = entries.findIndex((e) => e.songId === active.id);
    const newIndex = entries.findIndex((e) => e.songId === over.id);
    setEntries(arrayMove(entries, oldIndex, newIndex).map((e, i) => ({ ...e, order: i })));
  };

  const available = songs.filter((s) => !entries.find((e) => e.songId === s.id));
  const totalDur = entries.reduce((acc, e) => acc + (songs.find((s) => s.id === e.songId)?.durationSeconds ?? 0), 0);

  return (
    <div className="flex flex-col gap-4">
      <Input label="Nombre del setlist" value={name} onChange={(e) => setName(e.target.value)} required />
      <div>
        <p className="text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">Canciones ({entries.length}) — {formatDuration(totalDur)} total</p>
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={entries.map((e) => e.songId)} strategy={verticalListSortingStrategy}>
            <div className="flex flex-col gap-1.5 mb-3">
              {entries.map((entry) => (
                <SortableSongItem key={entry.songId} entry={entry} songs={songs} onRemove={() => removeSong(entry.songId)} />
              ))}
            </div>
          </SortableContext>
        </DndContext>
        {available.length > 0 && (
          <select onChange={(e) => { if (e.target.value) { addSong(e.target.value); e.target.value = ''; } }}
            className="border border-dashed border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm text-gray-500 dark:text-gray-400 w-full focus:outline-none bg-white dark:bg-gray-800">
            <option value="">+ Agregar canción...</option>
            {available.map((s) => <option key={s.id} value={s.id}>{s.title} ({s.key})</option>)}
          </select>
        )}
      </div>
      <Textarea label="Notas" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
      <div className="flex gap-2 justify-end">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancelar</Button>
        <Button onClick={() => onSave(name, entries, notes)}>Guardar setlist</Button>
      </div>
    </div>
  );
}

export default function RepertoirePage() {
  const { songs, setlists, addSong, updateSong, deleteSong, addSetlist, updateSetlist, deleteSetlist } = useRepertoireStore();
  const [tab, setTab] = useState<'canciones' | 'setlists'>('canciones');
  const [songModal, setSongModal] = useState(false);
  const [editingSong, setEditingSong] = useState<Song | null>(null);
  const [setlistModal, setSetlistModal] = useState(false);
  const [editingSetlist, setEditingSetlist] = useState<Setlist | null>(null);
  const [search, setSearch] = useState('');

  const filteredSongs = songs.filter((s) => s.title.toLowerCase().includes(search.toLowerCase()) || s.artist.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Repertorio</h1>
        <Button onClick={() => { if (tab === 'canciones') { setEditingSong(null); setSongModal(true); } else { setEditingSetlist(null); setSetlistModal(true); } }}>
          <Plus size={16} /> {tab === 'canciones' ? 'Nueva canción' : 'Nuevo setlist'}
        </Button>
      </div>

      <div className="flex gap-1 mb-6 bg-gray-100 dark:bg-gray-700 rounded-lg p-1 w-fit">
        {(['canciones', 'setlists'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors capitalize ${tab === t ? 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 shadow-sm' : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100'}`}>
            {t} ({t === 'canciones' ? songs.length : setlists.length})
          </button>
        ))}
      </div>

      {tab === 'canciones' && (
        <>
          <input type="text" placeholder="Buscar canción..." value={search} onChange={(e) => setSearch(e.target.value)}
            className="border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-violet-500 w-64" />
          {filteredSongs.length === 0 ? (
            <EmptyState icon={<Music2 size={40} />} title="Sin canciones" description="Agregá tu repertorio para armar setlists." action={<Button onClick={() => setSongModal(true)}><Plus size={16} /> Agregar canción</Button>} />
          ) : (
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
                  <tr>{['Título', 'Artista', 'Tonalidad', 'BPM', 'Duración', 'Género', ''].map((h) => <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {filteredSongs.map((s) => (
                    <tr key={s.id} className="border-b border-gray-100 dark:border-gray-700 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-700/40">
                      <td className="px-4 py-3 font-medium text-gray-900 dark:text-gray-100">{s.title}</td>
                      <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{s.isOriginal ? <Badge color="purple">Propia</Badge> : s.artist}</td>
                      <td className="px-4 py-3"><Badge color="blue">{s.key}</Badge></td>
                      <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{s.bpm ?? '—'}</td>
                      <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{s.durationSeconds ? formatDuration(s.durationSeconds) : '—'}</td>
                      <td className="px-4 py-3 text-gray-500 dark:text-gray-400 capitalize">{s.genre || '—'}</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          <button onClick={() => { setEditingSong(s); setSongModal(true); }} className="text-gray-400 dark:text-gray-500 hover:text-violet-600 p-1"><Pencil size={14} /></button>
                          <button onClick={() => { if (confirm('¿Eliminar canción?')) deleteSong(s.id); }} className="text-gray-400 dark:text-gray-500 hover:text-red-600 p-1"><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {tab === 'setlists' && (
        <>
          {setlists.length === 0 ? (
            <EmptyState icon={<List size={40} />} title="Sin setlists" description="Armá setlists para tus shows arrastrando canciones." action={<Button onClick={() => setSetlistModal(true)}><Plus size={16} /> Crear setlist</Button>} />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {setlists.map((sl) => {
                const dur = sl.songs.reduce((acc, e) => acc + (songs.find((s) => s.id === e.songId)?.durationSeconds ?? 0), 0);
                return (
                  <div key={sl.id} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-gray-100">{sl.name}</h3>
                        <p className="text-xs text-gray-400 dark:text-gray-500">{sl.songs.length} canciones • {formatDuration(dur)}</p>
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => { setEditingSetlist(sl); setSetlistModal(true); }} className="text-gray-400 dark:text-gray-500 hover:text-violet-600 p-1"><Pencil size={14} /></button>
                        <button onClick={() => { if (confirm('¿Eliminar setlist?')) deleteSetlist(sl.id); }} className="text-gray-400 dark:text-gray-500 hover:text-red-600 p-1"><Trash2 size={14} /></button>
                      </div>
                    </div>
                    <ol className="text-sm text-gray-600 dark:text-gray-300 space-y-1">
                      {sl.songs.slice(0, 5).map((e, i) => {
                        const song = songs.find((s) => s.id === e.songId);
                        return <li key={e.songId} className="flex items-center gap-2"><span className="text-xs text-gray-400 dark:text-gray-500">{i + 1}.</span>{song?.title ?? 'Eliminada'}</li>;
                      })}
                      {sl.songs.length > 5 && <li className="text-xs text-gray-400 dark:text-gray-500">+{sl.songs.length - 5} más...</li>}
                    </ol>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      <Modal isOpen={songModal} onClose={() => { setSongModal(false); setEditingSong(null); }} title={editingSong ? 'Editar canción' : 'Nueva canción'}>
        <SongForm initial={editingSong ?? undefined} onSubmit={(data) => { if (editingSong) updateSong(editingSong.id, data); else addSong(data); setSongModal(false); setEditingSong(null); }} onCancel={() => { setSongModal(false); setEditingSong(null); }} />
      </Modal>

      <Modal isOpen={setlistModal} onClose={() => { setSetlistModal(false); setEditingSetlist(null); }} title={editingSetlist ? 'Editar setlist' : 'Nuevo setlist'} size="lg">
        <SetlistEditor
          setlist={editingSetlist ?? { name: '', songs: [], notes: '' }}
          songs={songs}
          onSave={(name, entries, notes) => {
            if (editingSetlist) updateSetlist(editingSetlist.id, { name, songs: entries, notes });
            else addSetlist({ name, songs: entries, notes });
            setSetlistModal(false); setEditingSetlist(null);
          }}
          onCancel={() => { setSetlistModal(false); setEditingSetlist(null); }}
        />
      </Modal>
    </div>
  );
}

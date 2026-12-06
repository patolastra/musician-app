import { useMemo, useState } from 'react';
import { StickyNote, Plus, Pencil, Trash2, Check, X } from 'lucide-react';
import { format, parseISO, isToday, isYesterday, isValid } from 'date-fns';
import { es } from 'date-fns/locale';
import { useNotesStore } from '../../stores/useNotesStore';
import type { Note } from '../../types/notes';

function dayKey(iso: string): string {
  const d = parseISO(iso);
  return isValid(d) ? format(d, 'yyyy-MM-dd') : iso;
}

function dayLabel(iso: string): string {
  const d = parseISO(iso);
  if (!isValid(d)) return iso;
  if (isToday(d)) return 'Hoy';
  if (isYesterday(d)) return 'Ayer';
  const l = format(d, "EEEE d 'de' MMMM yyyy", { locale: es });
  return l.charAt(0).toUpperCase() + l.slice(1);
}

function timeLabel(iso: string): string {
  const d = parseISO(iso);
  return isValid(d) ? format(d, 'HH:mm') : '';
}

export default function NotesPage() {
  const notes = useNotesStore((s) => s.notes);
  const addNote = useNotesStore((s) => s.addNote);
  const updateNote = useNotesStore((s) => s.updateNote);
  const deleteNote = useNotesStore((s) => s.deleteNote);

  const [draft, setDraft] = useState('');

  const groups = useMemo(() => {
    const sorted = [...notes].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    const map = new Map<string, { label: string; items: Note[] }>();
    for (const n of sorted) {
      const key = dayKey(n.createdAt);
      if (!map.has(key)) map.set(key, { label: dayLabel(n.createdAt), items: [] });
      map.get(key)!.items.push(n);
    }
    return [...map.entries()].map(([key, v]) => ({ key, ...v }));
  }, [notes]);

  const submit = () => {
    if (!draft.trim()) return;
    addNote(draft);
    setDraft('');
  };

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-2 mb-5">
        <StickyNote size={22} className="text-violet-600 dark:text-violet-400" />
        <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Notas</h1>
      </div>

      <div className="mb-8">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
              e.preventDefault();
              submit();
            }
          }}
          rows={3}
          placeholder="Escribe una nota…  (Ctrl + Enter para guardar)"
          className="w-full resize-y rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2.5 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500"
        />
        <div className="mt-2 flex justify-end">
          <button
            onClick={submit}
            disabled={!draft.trim()}
            className="flex items-center gap-1.5 px-4 py-2 text-sm rounded-lg bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Plus size={16} /> Agregar nota
          </button>
        </div>
      </div>

      {groups.length === 0 ? (
        <div className="text-center text-gray-400 dark:text-gray-500 py-16 text-sm">
          Todavía no hay notas. Escribe la primera arriba.
        </div>
      ) : (
        <div className="flex flex-col gap-7">
          {groups.map((g) => (
            <section key={g.key}>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500 mb-2">
                {g.label}
              </h2>
              <ul className="flex flex-col gap-2">
                {g.items.map((n) => (
                  <NoteItem key={n.id} note={n} onSave={updateNote} onDelete={deleteNote} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function NoteItem({
  note,
  onSave,
  onDelete,
}: {
  note: Note;
  onSave: (id: string, text: string) => void;
  onDelete: (id: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(note.text);

  const save = () => {
    if (!text.trim()) return;
    onSave(note.id, text);
    setEditing(false);
  };
  const cancel = () => {
    setText(note.text);
    setEditing(false);
  };

  return (
    <li className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3.5 py-3">
      {editing ? (
        <div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                save();
              }
              if (e.key === 'Escape') {
                e.preventDefault();
                cancel();
              }
            }}
            autoFocus
            rows={3}
            className="w-full resize-y rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-2.5 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
          <div className="mt-2 flex items-center gap-2">
            <button
              onClick={save}
              className="flex items-center gap-1 px-2.5 py-1 text-xs rounded-md bg-violet-600 text-white hover:bg-violet-700 transition-colors"
            >
              <Check size={13} /> Guardar
            </button>
            <button
              onClick={cancel}
              className="flex items-center gap-1 px-2.5 py-1 text-xs rounded-md text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700/40 transition-colors"
            >
              <X size={13} /> Cancelar
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-3">
          <p className="flex-1 min-w-0 whitespace-pre-wrap break-words text-sm text-gray-900 dark:text-gray-100">
            {note.text}
          </p>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span className="text-xs text-gray-400 dark:text-gray-500 tabular-nums">
              {timeLabel(note.createdAt)}
              {note.updatedAt ? ' · editada' : ''}
            </span>
            <div className="flex items-center gap-0.5">
              <button
                onClick={() => setEditing(true)}
                title="Editar"
                className="p-1.5 rounded-md text-gray-400 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-violet-900/30 transition-colors"
              >
                <Pencil size={14} />
              </button>
              <button
                onClick={() => {
                  if (window.confirm('¿Borrar esta nota?')) onDelete(note.id);
                }}
                title="Borrar"
                className="p-1.5 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        </div>
      )}
    </li>
  );
}

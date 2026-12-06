import { useCallback, useEffect, useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Trash2 } from 'lucide-react';
import type { Editor } from '@tiptap/react';
import { useNotesStore } from '../../stores/useNotesStore';
import NoteEditor from '../../components/ui/NoteEditor';
import { formatDateTime } from '../../utils/formatDate';

export default function NotePage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const note = useNotesStore((s) => s.notes.find((n) => n.id === id));
  const updateNote = useNotesStore((s) => s.updateNote);
  const deleteNote = useNotesStore((s) => s.deleteNote);

  const titleRef = useRef<HTMLInputElement>(null);
  const editorRef = useRef<Editor | null>(null);

  const setText = useCallback((v: string) => updateNote(id, { text: v }), [id, updateNote]);

  // Página nueva: el cursor va al título.
  useEffect(() => {
    const n = useNotesStore.getState().notes.find((x) => x.id === id);
    if (n && !n.title?.trim() && !n.text.trim()) titleRef.current?.focus();
  }, [id]);

  if (!note) {
    return (
      <div className="px-6 py-8 max-w-3xl mx-auto">
        <p className="text-gray-500 dark:text-gray-400 text-sm mb-3">Esta nota ya no existe.</p>
        <Link to="/notas" className="text-sm text-violet-600 dark:text-violet-400 hover:underline">← Volver a Notas</Link>
      </div>
    );
  }

  const borrar = () => {
    if (!note.title?.trim() && !note.text.trim()) { deleteNote(note.id); navigate('/notas'); return; }
    if (window.confirm('¿Borrar esta nota?')) { deleteNote(note.id); navigate('/notas'); }
  };

  return (
    <div className="px-6 py-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <Link
          to="/notas"
          className="flex items-center gap-1 text-sm text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
        >
          <ChevronLeft size={16} /> Notas
        </Link>
        <button
          onClick={borrar}
          title="Borrar nota"
          className="p-1.5 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
        >
          <Trash2 size={16} />
        </button>
      </div>

      <input
        ref={titleRef}
        value={note.title ?? ''}
        onChange={(e) => updateNote(note.id, { title: e.target.value })}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === 'ArrowDown') {
            e.preventDefault();
            editorRef.current?.commands.focus('start');
          }
        }}
        placeholder="Sin título"
        className="w-full bg-transparent border-0 p-0 text-3xl sm:text-4xl font-bold leading-tight text-gray-900 dark:text-gray-100 placeholder-gray-300 dark:placeholder-gray-600 focus:outline-none focus:ring-0"
      />
      <p className="mt-2 mb-6 text-xs text-gray-400 dark:text-gray-500">
        {formatDateTime(note.createdAt)}
        {note.updatedAt && note.updatedAt !== note.createdAt ? ` · editada ${formatDateTime(note.updatedAt)}` : ''}
      </p>

      <div
        className="cursor-text pb-24"
        onMouseDown={(e) => {
          // Clic en el espacio libre bajo el texto → escribir al final, como en Notion.
          if (e.target === e.currentTarget) {
            e.preventDefault();
            editorRef.current?.commands.focus('end');
          }
        }}
      >
        <NoteEditor
          key={note.id}
          content={note.text}
          onChange={setText}
          editorRef={editorRef}
          placeholder="Escribe algo…  «- » viñetas · «1. » lista numerada · «# » título"
        />
      </div>
    </div>
  );
}

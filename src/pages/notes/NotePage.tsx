import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Trash2 } from 'lucide-react';
import { useNotesStore } from '../../stores/useNotesStore';
import { MarkdownPreview } from '../../components/ui/Markdown';
import { useSmartPaste } from '../../components/ui/useSmartPaste';
import { formatDateTime } from '../../utils/formatDate';

export default function NotePage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const note = useNotesStore((s) => s.notes.find((n) => n.id === id));
  const updateNote = useNotesStore((s) => s.updateNote);
  const deleteNote = useNotesStore((s) => s.deleteNote);

  const text = note?.text ?? '';
  // Una página vacía arranca lista para escribir; una con contenido se lee con formato.
  const [editing, setEditing] = useState(() => !text.trim());
  const titleRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const focusBody = useRef(false);

  const setText = useCallback((v: string) => updateNote(id, { text: v }), [id, updateNote]);
  const handlePaste = useSmartPaste(setText, text);

  // Página nueva: el cursor va al título.
  useEffect(() => {
    if (note && !note.title?.trim() && !note.text.trim()) titleRef.current?.focus();
    // solo al abrir la página
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // El área de texto crece con el contenido (sin barra de scroll propia).
  useLayoutEffect(() => {
    const ta = bodyRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${ta.scrollHeight}px`;
  }, [text, editing]);

  // Al pasar a escribir desde la vista, cursor al final del texto.
  useEffect(() => {
    if (editing && focusBody.current) {
      focusBody.current = false;
      const ta = bodyRef.current;
      if (ta) {
        ta.focus();
        ta.selectionStart = ta.selectionEnd = ta.value.length;
      }
    }
  }, [editing]);

  const startEditing = () => {
    focusBody.current = true;
    setEditing(true);
    if (editing) bodyRef.current?.focus();
  };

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
          if (e.key === 'Enter') { e.preventDefault(); startEditing(); }
        }}
        placeholder="Sin título"
        className="w-full bg-transparent border-0 p-0 text-3xl sm:text-4xl font-bold leading-tight text-gray-900 dark:text-gray-100 placeholder-gray-300 dark:placeholder-gray-600 focus:outline-none focus:ring-0"
      />
      <p className="mt-2 mb-6 text-xs text-gray-400 dark:text-gray-500">
        {formatDateTime(note.createdAt)}
        {note.updatedAt && note.updatedAt !== note.createdAt ? ` · editada ${formatDateTime(note.updatedAt)}` : ''}
      </p>

      {editing ? (
        <textarea
          ref={bodyRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onPaste={handlePaste}
          onBlur={() => { if (text.trim()) setEditing(false); }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' || ((e.metaKey || e.ctrlKey) && e.key === 'Enter')) {
              e.preventDefault();
              e.currentTarget.blur();
            }
          }}
          rows={1}
          placeholder="Escribe aquí… Se puede usar markdown: # título, **negrita**, - lista"
          className="w-full min-h-[50vh] resize-none overflow-hidden bg-transparent border-0 p-0 text-base leading-7 text-gray-700 dark:text-gray-200 placeholder-gray-300 dark:placeholder-gray-600 focus:outline-none focus:ring-0"
        />
      ) : (
        <div onClick={startEditing} className="min-h-[50vh] cursor-text" title="Clic para editar">
          <MarkdownPreview content={text} size="base" />
        </div>
      )}
    </div>
  );
}

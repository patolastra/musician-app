import { useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FileText, Plus } from 'lucide-react';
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

/** Líneas con contenido, sin los símbolos de markdown del comienzo ni de énfasis. */
function plainLines(text: string): string[] {
  return text
    .split('\n')
    .map((l) =>
      l
        .replace(/&nbsp;/g, ' ')
        .replace(/^\s*(#{1,6}\s+|>\s*|[-*+]\s+(\[[ xX]\]\s+)?|\d+\.\s+)/, '')
        .replace(/[*_`~]/g, '')
        .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
        .trim()
    )
    .filter((l) => l && !/^[-|:\s]+$/.test(l));
}

function titleAndSnippet(n: Note): { title: string; snippet: string } {
  const lines = plainLines(n.text);
  const own = n.title?.trim();
  if (own) return { title: own, snippet: lines[0] ?? '' };
  return { title: lines[0] ?? 'Sin título', snippet: lines[1] ?? '' };
}

export default function NotesPage() {
  const notes = useNotesStore((s) => s.notes);
  const createNote = useNotesStore((s) => s.createNote);
  const purgeEmpty = useNotesStore((s) => s.purgeEmpty);
  const navigate = useNavigate();

  // Las páginas creadas y abandonadas sin escribir nada no ensucian la lista.
  useEffect(() => { purgeEmpty(); }, [purgeEmpty]);

  const groups = useMemo(() => {
    const sorted = [...notes]
      .filter((n) => n.title?.trim() || n.text.trim())
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    const map = new Map<string, { label: string; items: Note[] }>();
    for (const n of sorted) {
      const key = dayKey(n.createdAt);
      if (!map.has(key)) map.set(key, { label: dayLabel(n.createdAt), items: [] });
      map.get(key)!.items.push(n);
    }
    return [...map.entries()].map(([key, v]) => ({ key, ...v }));
  }, [notes]);

  const nueva = () => navigate(`/notas/${createNote()}`);

  return (
    <div className="px-6 py-8 max-w-3xl mx-auto">
      <div className="flex items-center justify-between gap-3 mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Notas</h1>
        <button
          onClick={nueva}
          className="flex items-center gap-1.5 px-3.5 py-2 text-sm rounded-lg bg-violet-600 text-white hover:bg-violet-700 transition-colors"
        >
          <Plus size={16} /> Nueva nota
        </button>
      </div>

      {groups.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-gray-400 dark:text-gray-500 text-sm mb-4">Todavía no hay notas.</p>
          <button
            onClick={nueva}
            className="inline-flex items-center gap-1.5 text-sm text-violet-600 dark:text-violet-400 hover:underline"
          >
            <Plus size={15} /> Escribir la primera
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-7">
          {groups.map((g) => (
            <section key={g.key}>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500 mb-1.5 px-2">
                {g.label}
              </h2>
              <ul className="flex flex-col">
                {g.items.map((n) => {
                  const { title, snippet } = titleAndSnippet(n);
                  return (
                    <li key={n.id}>
                      <Link
                        to={`/notas/${n.id}`}
                        className="flex items-start gap-3 px-2 py-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800/70 transition-colors"
                      >
                        <FileText size={17} className="mt-0.5 shrink-0 text-gray-400 dark:text-gray-500" />
                        <div className="flex-1 min-w-0">
                          <div className="text-[0.95rem] font-medium text-gray-900 dark:text-gray-100 truncate">{title}</div>
                          {snippet && (
                            <div className="text-sm text-gray-500 dark:text-gray-400 truncate">{snippet}</div>
                          )}
                        </div>
                        <span className="text-xs text-gray-400 dark:text-gray-500 tabular-nums mt-1 shrink-0">
                          {timeLabel(n.createdAt)}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bug, Sparkles, Lightbulb, X } from 'lucide-react';
import { useDevNotesStore } from '../../stores/useDevNotesStore';
import { routeLabel } from '../../utils/routeLabel';
import type { DevNoteKind } from '../../types/devNotes';

const CMD_RE = /^\s*\/(bug|mejora|idea)\b\s*/i;

const KIND_META: Record<DevNoteKind, { label: string; icon: typeof Bug }> = {
  bug: { label: '🐞 Bug', icon: Bug },
  mejora: { label: '✨ Mejora', icon: Sparkles },
  idea: { label: '💡 Idea', icon: Lightbulb },
};

function parse(value: string): { kind: DevNoteKind; text: string } {
  const m = value.match(CMD_RE);
  const kind = (m ? m[1].toLowerCase() : 'idea') as DevNoteKind;
  const text = (m ? value.slice(m[0].length) : value).trim();
  return { kind, text };
}

export default function QuickCapture() {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [toast, setToast] = useState<{ label: string; where: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const addNote = useDevNotesStore((s) => s.addNote);

  // Atajo global: Ctrl + Shift + Ñ (en teclado español la Ñ es e.code "Semicolon")
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.ctrlKey || !e.shiftKey || e.altKey || e.metaKey) return;
      const k = (e.key || '').toLowerCase();
      if (k !== 'ñ' && e.code !== 'Semicolon') return;
      e.preventDefault();
      setOpen((v) => !v);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  useEffect(() => {
    if (open) {
      setValue('');
      setError('');
      // foco tras pintar
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); }, []);

  const { kind, text } = parse(value);

  const save = () => {
    if (!text) { setError('Escribe algo para anotar.'); return; }
    const where = routeLabel(location.pathname);
    addNote({ kind, text, route: location.pathname, routeLabel: where });
    setOpen(false);
    setToast({ label: KIND_META[kind].label, where });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 5000);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); setOpen(false); }
    else if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); save(); }
  };

  return (
    <>
      {open && (
        <div className="fixed right-4 bottom-4 z-[9000] w-[min(460px,calc(100vw-2rem))] rounded-xl border border-violet-500 bg-white dark:bg-gray-800 shadow-2xl p-3">
          <div className="flex items-center gap-2">
            <span className="shrink-0 text-xs font-semibold text-violet-700 dark:text-violet-300 w-20">
              {KIND_META[kind].label}
            </span>
            <input
              ref={inputRef}
              type="text"
              value={value}
              onChange={(e) => { setValue(e.target.value); setError(''); }}
              onKeyDown={onKeyDown}
              autoComplete="off"
              placeholder="Anota… o /bug, /mejora, /idea"
              className="flex-1 min-w-0 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 px-3 py-2 text-sm outline-none focus:border-violet-500"
            />
            <button
              type="button"
              onClick={() => setOpen(false)}
              title="Cerrar (Esc)"
              className="shrink-0 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 p-1"
            >
              <X size={16} />
            </button>
          </div>
          <div className={`mt-1.5 text-xs ${error ? 'text-red-600 dark:text-red-400' : 'text-gray-500 dark:text-gray-400'}`}>
            {error || `En ${routeLabel(location.pathname)} · Enter para guardar`}
          </div>
        </div>
      )}

      {toast && (
        <button
          type="button"
          onClick={() => { setToast(null); navigate('/dev'); }}
          className="fixed right-4 bottom-4 z-[9001] max-w-[min(460px,calc(100vw-2rem))] rounded-xl border border-green-500 bg-green-700 text-green-50 shadow-2xl px-4 py-2.5 text-sm font-semibold hover:bg-green-600"
          title="Ver notas de desarrollo"
        >
          Anotado: {toast.label} en {toast.where}
          <span className="opacity-80 font-medium ml-1.5">· ver ›</span>
        </button>
      )}
    </>
  );
}

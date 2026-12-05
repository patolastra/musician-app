import { useState } from 'react';
import { Bug, Sparkles, Lightbulb, Check, Trash2, Copy, Eraser, Keyboard, MapPin } from 'lucide-react';
import { useDevNotesStore } from '../../stores/useDevNotesStore';
import type { DevNote, DevNoteKind } from '../../types/devNotes';
import { formatDateTime } from '../../utils/formatDate';

const KIND_META: Record<DevNoteKind, { label: string; emoji: string; icon: typeof Bug; color: string }> = {
  bug: { label: 'Bug', emoji: '🐞', icon: Bug, color: 'text-red-600 dark:text-red-400' },
  mejora: { label: 'Mejora', emoji: '✨', icon: Sparkles, color: 'text-violet-600 dark:text-violet-400' },
  idea: { label: 'Idea', emoji: '💡', icon: Lightbulb, color: 'text-amber-600 dark:text-amber-400' },
};

type Filter = 'all' | DevNoteKind;

function buildMarkdown(notes: DevNote[]): string {
  const order: DevNoteKind[] = ['bug', 'mejora', 'idea'];
  const lines: string[] = [];
  for (const kind of order) {
    const items = notes.filter((n) => n.kind === kind && !n.resolved);
    if (!items.length) continue;
    lines.push(`## ${KIND_META[kind].emoji} ${KIND_META[kind].label}`);
    for (const n of items) {
      const loc = n.target
        ? `${n.routeLabel} → ${n.target.label}${n.target.context ? ` (${n.target.context})` : ''}`
        : n.routeLabel;
      lines.push(`- [${loc}] ${n.text}`);
    }
    lines.push('');
  }
  return lines.join('\n').trim();
}

export default function DevNotesPage() {
  const notes = useDevNotesStore((s) => s.notes);
  const toggleResolved = useDevNotesStore((s) => s.toggleResolved);
  const deleteNote = useDevNotesStore((s) => s.deleteNote);
  const clearResolved = useDevNotesStore((s) => s.clearResolved);

  const [filter, setFilter] = useState<Filter>('all');
  const [showResolved, setShowResolved] = useState(false);
  const [copied, setCopied] = useState(false);

  const pending = notes.filter((n) => !n.resolved);
  const visible = notes
    .filter((n) => (showResolved ? true : !n.resolved))
    .filter((n) => (filter === 'all' ? true : n.kind === filter));

  const counts: Record<Filter, number> = {
    all: pending.length,
    bug: pending.filter((n) => n.kind === 'bug').length,
    mejora: pending.filter((n) => n.kind === 'mejora').length,
    idea: pending.filter((n) => n.kind === 'idea').length,
  };

  const copyAll = async () => {
    const md = buildMarkdown(notes);
    if (!md) return;
    try {
      await navigator.clipboard.writeText(md);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard no disponible */ }
  };

  const FILTERS: Array<{ key: Filter; label: string }> = [
    { key: 'all', label: 'Todo' },
    { key: 'bug', label: '🐞 Bugs' },
    { key: 'mejora', label: '✨ Mejoras' },
    { key: 'idea', label: '💡 Ideas' },
  ];

  return (
    <div className="p-6">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-1">
        <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Notas de desarrollo</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={copyAll}
            disabled={!pending.length}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Copy size={15} /> {copied ? '¡Copiado!' : 'Copiar todo'}
          </button>
          <button
            onClick={clearResolved}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700/40 transition-colors"
          >
            <Eraser size={15} /> Limpiar resueltas
          </button>
        </div>
      </div>

      <p className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 mb-5">
        <Keyboard size={13} /> Ctrl + Shift + Ñ en cualquier parte para anotar un bug, mejora o idea.
      </p>

      <div className="flex items-center gap-2 flex-wrap mb-4">
        {FILTERS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`px-3 py-1.5 text-sm rounded-full border transition-colors ${
              filter === key
                ? 'bg-violet-50 dark:bg-violet-900/30 border-violet-500 text-violet-700 dark:text-violet-300'
                : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/40'
            }`}
          >
            {label} <span className="opacity-60">{counts[key]}</span>
          </button>
        ))}
        <label className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 ml-1 cursor-pointer select-none">
          <input type="checkbox" checked={showResolved} onChange={(e) => setShowResolved(e.target.checked)} />
          Ver resueltas
        </label>
      </div>

      {visible.length === 0 ? (
        <div className="text-center text-gray-400 dark:text-gray-500 py-16 text-sm">
          Nada por aquí. Anota algo con Ctrl + Shift + Ñ.
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {visible.map((n) => {
            const meta = KIND_META[n.kind];
            const Icon = meta.icon;
            return (
              <li
                key={n.id}
                className={`flex items-start gap-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2.5 ${
                  n.resolved ? 'opacity-55' : ''
                }`}
              >
                <Icon size={18} className={`mt-0.5 shrink-0 ${meta.color}`} />
                <div className="flex-1 min-w-0">
                  <p className={`text-sm text-gray-900 dark:text-gray-100 ${n.resolved ? 'line-through' : ''}`}>
                    {n.text}
                  </p>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-gray-400 dark:text-gray-500">
                    <span className="font-medium text-gray-500 dark:text-gray-400">{n.routeLabel}</span>
                    <span>·</span>
                    <span>{formatDateTime(n.createdAt)}</span>
                  </div>
                  {n.target && (
                    <div className="mt-1 flex items-start gap-1 text-xs text-violet-600 dark:text-violet-400">
                      <MapPin size={12} className="mt-0.5 shrink-0" />
                      <span className="min-w-0">
                        {n.target.label}
                        {n.target.context ? (
                          <span className="text-gray-400 dark:text-gray-500"> · {n.target.context}</span>
                        ) : null}
                      </span>
                    </div>
                  )}
                </div>
                <button
                  onClick={() => toggleResolved(n.id)}
                  title={n.resolved ? 'Marcar pendiente' : 'Marcar resuelta'}
                  className={`shrink-0 p-1.5 rounded-md transition-colors ${
                    n.resolved
                      ? 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/30'
                      : 'text-gray-400 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-900/30'
                  }`}
                >
                  <Check size={16} />
                </button>
                <button
                  onClick={() => deleteNote(n.id)}
                  title="Borrar"
                  className="shrink-0 p-1.5 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

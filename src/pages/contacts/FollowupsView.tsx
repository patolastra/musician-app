import { useEffect, useMemo, useState } from 'react';
import { parseISO, isToday, startOfDay, differenceInCalendarDays } from 'date-fns';
import { Plus, Send, MessageSquare, Clock, ChevronDown, ChevronRight, Check, X, Trash2, Inbox } from 'lucide-react';
import { useFollowupsStore } from '../../stores/useFollowupsStore';
import { useContactsStore } from '../../stores/useContactsStore';
import type { Followup } from '../../types/followups';
import { STATUS_META, isActive, FOLLOWUP_PRESETS, FOLLOWUP_DAYS, cadenceLabel } from '../../types/followups';
import { formatDateTime } from '../../utils/formatDate';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';

// ── Helpers de fechas (en humano) ──────────────────────────────────────────
function diasHace(iso: string): string {
  const n = differenceInCalendarDays(startOfDay(new Date()), startOfDay(parseISO(iso)));
  if (n <= 0) return 'hoy';
  if (n === 1) return 'ayer';
  return `hace ${n} días`;
}
function urgencia(iso?: string): { label: string; cls: string; orden: number } {
  if (!iso) return { label: 'sin fecha', cls: 'text-gray-400 dark:text-gray-500', orden: 3 };
  const next = startOfDay(parseISO(iso));
  const hoy = startOfDay(new Date());
  const n = differenceInCalendarDays(next, hoy);
  if (n < 0) return { label: `vencido (${-n}d)`, cls: 'text-red-600 dark:text-red-400 font-semibold', orden: 0 };
  if (isToday(next)) return { label: 'hoy', cls: 'text-amber-600 dark:text-amber-400 font-semibold', orden: 1 };
  if (n === 1) return { label: 'mañana', cls: 'text-gray-500 dark:text-gray-400', orden: 2 };
  return { label: `en ${n} días`, cls: 'text-gray-500 dark:text-gray-400', orden: 2 };
}

export default function FollowupsView({ newFor, onNewHandled }: { newFor?: string | null; onNewHandled?: () => void } = {}) {
  const followups = useFollowupsStore((s) => s.followups);
  const addFollowup = useFollowupsStore((s) => s.addFollowup);
  const logSent = useFollowupsStore((s) => s.logSent);
  const logReply = useFollowupsStore((s) => s.logReply);
  const snooze = useFollowupsStore((s) => s.snooze);
  const close = useFollowupsStore((s) => s.close);
  const reopen = useFollowupsStore((s) => s.reopen);
  const deleteFollowup = useFollowupsStore((s) => s.deleteFollowup);
  const contacts = useContactsStore((s) => s.contacts);

  const [modalOpen, setModalOpen] = useState(false);
  const [preselect, setPreselect] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [snoozeFor, setSnoozeFor] = useState<string | null>(null);
  const [showClosed, setShowClosed] = useState(false);

  // Abrir el formulario ya apuntando a un contacto (botón "Seguir" de la Libreta).
  useEffect(() => {
    if (newFor) { setPreselect(newFor); setModalOpen(true); onNewHandled?.(); }
  }, [newFor, onNewHandled]);

  const nombre = (id: string) => contacts.find((c) => c.id === id)?.name ?? '(contacto borrado)';
  const ultimo = (f: Followup) => f.touches.length ? f.touches[f.touches.length - 1] : null;

  // Cola por retomar (esperando / pausa), ordenada por urgencia.
  const cola = useMemo(() =>
    followups
      .filter((f) => f.status === 'esperando' || f.status === 'pausa')
      .sort((a, b) => urgencia(a.nextFollowupDate).orden - urgencia(b.nextFollowupDate).orden
        || (a.nextFollowupDate ?? '').localeCompare(b.nextFollowupDate ?? '')),
    [followups]);
  const respondieron = followups.filter((f) => f.status === 'respondio');
  const cerrados = followups.filter((f) => !isActive(f.status));

  const vencidos = cola.filter((f) => urgencia(f.nextFollowupDate).orden === 0).length;

  const fila = (f: Followup) => {
    const u = urgencia(f.nextFollowupDate);
    const last = ultimo(f);
    const isOpen = expanded === f.id;
    const snoozeOpen = snoozeFor === f.id;
    return (
      <li key={f.id} className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        <div className="flex items-start gap-3 px-3 py-2.5">
          <button onClick={() => setExpanded(isOpen ? null : f.id)} className="mt-0.5 shrink-0 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-gray-900 dark:text-gray-100">{nombre(f.contactId)}</span>
              <span className="text-gray-400 dark:text-gray-500">·</span>
              <span className="text-sm text-gray-700 dark:text-gray-300 truncate">{f.subject}</span>
            </div>
            <div className="mt-0.5 flex items-center gap-2 text-xs text-gray-400 dark:text-gray-500">
              <span>{STATUS_META[f.status].dot} {STATUS_META[f.status].label}</span>
              <span>·</span>
              <span>{last ? `último ${last.kind === 'enviado' ? 'enviado' : 'recibido'} ${diasHace(last.date)}` : 'sin mensajes'}</span>
              {(f.status === 'esperando' || f.status === 'pausa') && (
                <>
                  <span>·</span>
                  <span className={u.cls}>{u.label}</span>
                </>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {f.status !== 'respondio' && (
              <button onClick={() => logSent(f.id)} title="Le escribí (agenda el próximo follow-up)" className="p-1.5 rounded-md text-gray-400 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-violet-900/30">
                <Send size={15} />
              </button>
            )}
            <button onClick={() => logReply(f.id)} title="Me respondió" className="p-1.5 rounded-md text-gray-400 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-900/30">
              <MessageSquare size={15} />
            </button>
            {(f.status === 'esperando' || f.status === 'pausa') && (
              <button onClick={() => setSnoozeFor(snoozeOpen ? null : f.id)} title="Posponer: elegir cuándo" className={`p-1.5 rounded-md hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/30 ${snoozeOpen ? 'text-amber-600 bg-amber-50 dark:bg-amber-900/30' : 'text-gray-400'}`}>
                <Clock size={15} />
              </button>
            )}
          </div>
        </div>

        {snoozeOpen && (
          <div className="flex items-center gap-2 flex-wrap border-t border-gray-100 dark:border-gray-700/60 pl-10 pr-3 py-2 bg-amber-50/40 dark:bg-amber-900/10">
            <span className="text-xs text-gray-500 dark:text-gray-400">Retomar en</span>
            {FOLLOWUP_PRESETS.map((p) => (
              <button
                key={p.days}
                onClick={() => { snooze(f.id, p.days); setSnoozeFor(null); }}
                className="px-2 py-1 rounded-md text-xs font-medium text-amber-700 dark:text-amber-300 bg-white dark:bg-gray-800 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/40"
              >
                {p.label}
              </button>
            ))}
          </div>
        )}

        {isOpen && (
          <div className="border-t border-gray-100 dark:border-gray-700/60 pl-10 pr-3 py-2.5 bg-gray-50/60 dark:bg-gray-900/30">
            {f.touches.length > 0 && (
              <ul className="mb-3 flex flex-col gap-2.5 border-l-2 border-gray-200 dark:border-gray-700 pl-3">
                {[...f.touches].reverse().map((t) => (
                  <li key={t.id}>
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-gray-700 dark:text-gray-200">
                        {t.kind === 'enviado' ? '📤 Escribí' : '📥 Respondió'}
                      </span>
                      <span className="text-[11px] text-gray-400 dark:text-gray-500">{formatDateTime(t.date)}</span>
                    </div>
                    {t.note && (
                      <p className="mt-0.5 text-xs text-gray-600 dark:text-gray-300 whitespace-pre-wrap break-words">{t.note}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {(f.status === 'esperando' || f.status === 'pausa') && (
              <p className="text-[11px] text-gray-400 dark:text-gray-500 mb-2">
                Ritmo: si le escribís, el próximo recordatorio queda en <b className="font-semibold text-gray-500 dark:text-gray-400">{cadenceLabel(f.cadenceDays ?? FOLLOWUP_DAYS)}</b>. Cambialo con el reloj ⏰.
              </p>
            )}
            <div className="-ml-2 flex items-center gap-2 flex-wrap text-xs">
              {isActive(f.status) ? (
                <>
                  <button onClick={() => close(f.id, true)} className="flex items-center gap-1 px-2 py-1 rounded-md text-green-700 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/30">
                    <Check size={13} /> Cerrar (bien)
                  </button>
                  <button onClick={() => close(f.id, false)} className="flex items-center gap-1 px-2 py-1 rounded-md text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700/40">
                    <X size={13} /> Quedó en nada
                  </button>
                </>
              ) : (
                <button onClick={() => reopen(f.id)} className="flex items-center gap-1 px-2 py-1 rounded-md text-violet-700 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-900/30">
                  <Send size={13} /> Reabrir
                </button>
              )}
              <button onClick={() => { if (confirm('¿Borrar este seguimiento?')) deleteFollowup(f.id); }} className="flex items-center gap-1 px-2 py-1 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 ml-auto">
                <Trash2 size={13} /> Borrar
              </button>
            </div>
          </div>
        )}
      </li>
    );
  };

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {vencidos > 0
            ? <span><span className="text-red-600 dark:text-red-400 font-semibold">{vencidos}</span> por retomar hoy o antes</span>
            : cola.length > 0 ? `${cola.length} en seguimiento` : 'Ningún seguimiento abierto'}
        </p>
        <Button onClick={() => setModalOpen(true)} disabled={contacts.length === 0}>
          <Plus size={16} /> Nuevo seguimiento
        </Button>
      </div>

      {followups.length === 0 ? (
        <EmptyState
          icon={<Inbox size={40} />}
          title="Sin seguimientos todavía"
          description={contacts.length === 0 ? 'Primero agregá un contacto en la Libreta.' : 'Anotá a quién le escribiste para que no se te enfríe el contacto.'}
          action={contacts.length > 0 ? <Button onClick={() => setModalOpen(true)}><Plus size={16} /> Nuevo seguimiento</Button> : undefined}
        />
      ) : (
        <div className="flex flex-col gap-5">
          {cola.length > 0 && (
            <section>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500 mb-2">Por retomar</h2>
              <ul className="flex flex-col gap-2">{cola.map(fila)}</ul>
            </section>
          )}
          {respondieron.length > 0 && (
            <section>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500 mb-2">Respondieron</h2>
              <ul className="flex flex-col gap-2">{respondieron.map(fila)}</ul>
            </section>
          )}
          {cerrados.length > 0 && (
            <section>
              <button onClick={() => setShowClosed((v) => !v)} className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500 mb-2 hover:text-gray-600 dark:hover:text-gray-300">
                {showClosed ? <ChevronDown size={13} /> : <ChevronRight size={13} />} Cerrados ({cerrados.length})
              </button>
              {showClosed && <ul className="flex flex-col gap-2 opacity-70">{cerrados.map(fila)}</ul>}
            </section>
          )}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => { setModalOpen(false); setPreselect(null); }} title="Nuevo seguimiento">
        <NewFollowupForm
          contacts={contacts.map((c) => ({ id: c.id, name: c.name }))}
          initialContactId={preselect}
          onSubmit={(data) => { addFollowup(data); setModalOpen(false); setPreselect(null); }}
          onCancel={() => { setModalOpen(false); setPreselect(null); }}
        />
      </Modal>
    </div>
  );
}

// ── Formulario de nuevo seguimiento ─────────────────────────────────────────
function NewFollowupForm({
  contacts,
  initialContactId,
  onSubmit,
  onCancel,
}: {
  contacts: { id: string; name: string }[];
  initialContactId?: string | null;
  onSubmit: (data: { contactId: string; subject: string; note?: string; logFirstSent?: boolean; cadenceDays?: number }) => void;
  onCancel: () => void;
}) {
  const ordenados = [...contacts].sort((a, b) => a.name.localeCompare(b.name));
  const [contactId, setContactId] = useState(initialContactId ?? ordenados[0]?.id ?? '');
  const [subject, setSubject] = useState('');
  const [note, setNote] = useState('');
  const [logFirstSent, setLogFirstSent] = useState(true);
  const [cadenceDays, setCadenceDays] = useState(FOLLOWUP_DAYS);

  const input = 'w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100';

  const submit = () => {
    if (!contactId || !subject.trim()) return;
    onSubmit({ contactId, subject, note, logFirstSent, cadenceDays });
  };

  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        <span className="text-sm text-gray-600 dark:text-gray-300">Contacto</span>
        <select value={contactId} onChange={(e) => setContactId(e.target.value)} className={input}>
          {ordenados.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm text-gray-600 dark:text-gray-300">De qué se trata</span>
        <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Mandar el EP, proponer colaboración…" className={input} autoFocus />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm text-gray-600 dark:text-gray-300">Nota del primer mensaje (opcional)</span>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Qué le dijiste / por dónde" className={input} />
      </label>
      <div className="flex flex-col gap-1.5">
        <span className="text-sm text-gray-600 dark:text-gray-300">¿Cuándo retomar si no responde?</span>
        <div className="flex gap-1.5 flex-wrap">
          {FOLLOWUP_PRESETS.map((p) => (
            <button
              key={p.days}
              type="button"
              onClick={() => setCadenceDays(p.days)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                cadenceDays === p.days
                  ? 'bg-violet-600 border-violet-600 text-white'
                  : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:border-violet-400'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300 cursor-pointer select-none">
        <input type="checkbox" checked={logFirstSent} onChange={(e) => setLogFirstSent(e.target.checked)} />
        Ya le escribí hoy (agenda el follow-up en {cadenceLabel(cadenceDays)})
      </label>
      <div className="flex justify-end gap-2 pt-1">
        <button onClick={onCancel} className="px-3 py-2 text-sm rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700/40">Cancelar</button>
        <Button onClick={submit} disabled={!contactId || !subject.trim()}>Crear seguimiento</Button>
      </div>
    </div>
  );
}

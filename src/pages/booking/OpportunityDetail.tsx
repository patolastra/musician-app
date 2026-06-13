import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import {
  ArrowLeft, Pencil, Trash2, Send, Reply, CalendarPlus, Pause, XCircle,
  Archive, ArchiveRestore, RotateCcw, Phone, Mail, Copy, Plus, ExternalLink, CheckCircle2, DollarSign,
} from 'lucide-react';
import { useOpportunitiesStore } from '../../stores/useOpportunitiesStore';
import { useContactsStore } from '../../stores/useContactsStore';
import { useShowsStore } from '../../stores/useShowsStore';
import { useFinancesStore } from '../../stores/useFinancesStore';
import { useOrganizationsStore } from '../../stores/useOrganizationsStore';
import type {
  InteractionType, InteractionDirection, InteractionOutcome, OpportunityStage,
} from '../../types/booking';
import { ACTIVE_STAGES } from '../../types/booking';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Textarea from '../../components/ui/Textarea';
import OpportunityForm, { type OpportunityFormData, toFormData } from './OpportunityForm';
import {
  TYPE_LABELS, CHANNEL_LABELS, STAGE_LABELS, STAGE_COLORS, TEMPERATURE_EMOJI,
  TEMPERATURE_LABELS, PRIORITY_LABELS, PRIORITY_COLORS, INTERACTION_LABELS,
} from '../../utils/booking/constants';
import { isActive, isStagnant } from '../../utils/booking/attentionEngine';
import { resolveIdentity, buildOrgIndex } from '../../utils/booking/identity';
import { todayISO } from '../../utils/booking/dates';
import { formatDate } from '../../utils/formatDate';
import { formatCurrency } from '../../utils/formatCurrency';

const MOVE_STAGES: OpportunityStage[] = [...ACTIVE_STAGES, 'realizada', 'en_pausa'];
const INTERACTION_TYPES: InteractionType[] = ['correo', 'whatsapp', 'instagram', 'llamada', 'reunion', 'nota'];

function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{title}</h2>
        {action}
      </div>
      {children}
    </div>
  );
}

export default function OpportunityDetail() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const store = useOpportunitiesStore();
  const opp = useOpportunitiesStore((s) => s.opportunities.find((o) => o.id === id));
  const { contacts } = useContactsStore();
  const { shows, addShow } = useShowsStore();
  const { transactions, addTransaction } = useFinancesStore();
  const addOrganization = useOrganizationsStore((s) => s.addOrganization);
  const organizations = useOrganizationsStore((s) => s.organizations);

  const [editModal, setEditModal] = useState(false);
  const [confirmModal, setConfirmModal] = useState(false);
  const [closeModal, setCloseModal] = useState(false);
  const [closeReason, setCloseReason] = useState('');

  // Próxima acción inline
  const [actText, setActText] = useState('');
  const [actDate, setActDate] = useState('');

  // Form de interacción
  const [iType, setIType] = useState<InteractionType>('correo');
  const [iDir, setIDir] = useState<'enviado' | 'recibido' | ''>('enviado');
  const [iSummary, setISummary] = useState('');
  const [iDate, setIDate] = useState(todayISO());

  // Adjuntos
  const [attName, setAttName] = useState('');
  const [attUrl, setAttUrl] = useState('');

  // Confirmar fecha
  const [confDate, setConfDate] = useState(todayISO());
  const [confCachet, setConfCachet] = useState<number>(0);

  // Vincular contacto
  const [linkId, setLinkId] = useState('');

  if (!opp) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-500 dark:text-gray-400">Oportunidad no encontrada.</p>
        <button onClick={() => navigate('/booking/lista')} className="text-violet-600 dark:text-violet-400 text-sm mt-2">Volver a la lista</button>
      </div>
    );
  }

  const ident = resolveIdentity(opp, buildOrgIndex(organizations));
  const linkedContacts = opp.contactIds.map((cid) => contacts.find((c) => c.id === cid)).filter(Boolean);
  const availableContacts = contacts.filter((c) => !opp.contactIds.includes(c.id));
  const linkedShows = shows.filter((s) => s.opportunityId === opp.id).sort((a, b) => b.date.localeCompare(a.date));
  const interactions = [...opp.interactions].sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt));
  const copy = (t: string) => navigator.clipboard.writeText(t);

  const saveNextAction = () => {
    store.setNextAction(opp.id, actText || opp.nextAction, actDate || opp.nextActionDate);
    setActText(''); setActDate('');
  };

  const addInteraction = () => {
    if (!iSummary.trim()) return;
    store.addInteraction(opp.id, {
      date: iDate, type: iType,
      direction: iType === 'nota' ? null : (iDir || null) as InteractionDirection | null,
      summary: iSummary.trim(), outcome: null as InteractionOutcome | null,
    });
    setISummary('');
  };

  const confirmDate = () => {
    addShow({
      title: ident.name, venue: ident.name, city: ident.city, date: confDate,
      callTime: '', showTime: '', status: 'confirmado', cachet: confCachet,
      currency: 'CLP', paid: false, notes: '', contactIds: opp.contactIds, opportunityId: opp.id,
    });
    store.updateOpportunity(opp.id, { stage: 'confirmada' });
    store.addInteraction(opp.id, { date: todayISO(), type: 'sistema', direction: null, summary: `Fecha confirmada: ${formatDate(confDate, 'd MMM yyyy')}`, outcome: null });
    setConfirmModal(false);
  };

  const doClose = () => {
    if (!closeReason.trim()) return;
    store.close(opp.id, closeReason.trim());
    setCloseModal(false); setCloseReason('');
  };

  const registrarIngreso = (showId: string, amount: number, date: string, title: string) => {
    addTransaction({
      type: 'ingreso', amount, currency: 'CLP', description: `Show: ${title}`,
      category: 'show', date, paymentStatus: 'pendiente', showId, notes: '',
    });
  };
  const hasIncome = (showId: string) => transactions.some((t) => t.showId === showId && t.type === 'ingreso');

  return (
    <div className="flex flex-col gap-4">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 w-fit">
        <ArrowLeft size={15} /> Volver
      </button>

      {/* Encabezado */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-bold text-gray-900 dark:text-gray-100">{ident.name}</h1>
              <span title={TEMPERATURE_LABELS[opp.temperature]}>{TEMPERATURE_EMOJI[opp.temperature]}</span>
              <Badge color={STAGE_COLORS[opp.stage]}>{STAGE_LABELS[opp.stage]}</Badge>
              {opp.priority && <Badge color={PRIORITY_COLORS[opp.priority]}>{PRIORITY_LABELS[opp.priority]}</Badge>}
              {opp.isRecurring && <Badge color="purple">recurrente</Badge>}
              {isStagnant(opp) && <Badge color="orange">estancada</Badge>}
              {opp.archivedAt && <Badge color="gray">archivada</Badge>}
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {TYPE_LABELS[ident.type]} · {CHANNEL_LABELS[ident.channel]}{ident.city ? ` · ${ident.city}` : ''}
              {opp.potentialValue ? ` · ${formatCurrency(opp.potentialValue)} est.` : ''}
            </p>
            {opp.tags.length > 0 && (
              <div className="flex gap-1 flex-wrap mt-2">
                {opp.tags.map((t) => <Badge key={t} color="gray">#{t}</Badge>)}
              </div>
            )}
          </div>
          <div className="flex gap-1 shrink-0">
            <button onClick={() => setEditModal(true)} title="Editar" className="p-2 text-gray-400 dark:text-gray-500 hover:text-violet-600 dark:hover:text-violet-400 transition-colors"><Pencil size={16} /></button>
            <button onClick={() => { if (confirm('¿Eliminar esta oportunidad y su historial?')) { store.deleteOpportunity(opp.id); navigate('/booking/lista'); } }} title="Eliminar" className="p-2 text-gray-400 dark:text-gray-500 hover:text-red-600 dark:hover:text-red-400 transition-colors"><Trash2 size={16} /></button>
          </div>
        </div>

        {/* Acciones rápidas */}
        <div className="flex flex-wrap gap-2 mt-4">
          <Button size="sm" variant="secondary" onClick={() => store.logSent(opp.id, '')}><Send size={14} /> Registré envío</Button>
          <Button size="sm" variant="secondary" onClick={() => store.logReply(opp.id, '')}><Reply size={14} /> Respondió</Button>
          <Button size="sm" variant="secondary" onClick={() => { setConfCachet(opp.potentialValue ?? 0); setConfirmModal(true); }}><CalendarPlus size={14} /> Confirmar fecha</Button>
          {opp.stage !== 'realizada' && <Button size="sm" variant="secondary" onClick={() => store.setStage(opp.id, 'realizada')}><CheckCircle2 size={14} /> Marcar realizada</Button>}
          <Button size="sm" variant="ghost" onClick={() => store.pause(opp.id)}><Pause size={14} /> Pausar</Button>
          <Button size="sm" variant="ghost" onClick={() => setCloseModal(true)}><XCircle size={14} /> Cerrar</Button>
          {(opp.stage === 'cerrada_sin_exito' || opp.stage === 'en_pausa' || opp.stage === 'realizada') && (
            <Button size="sm" variant="ghost" onClick={() => store.reactivate(opp.id)}><RotateCcw size={14} /> Reactivar</Button>
          )}
          {opp.archivedAt
            ? <Button size="sm" variant="ghost" onClick={() => store.unarchive(opp.id)}><ArchiveRestore size={14} /> Desarchivar</Button>
            : <Button size="sm" variant="ghost" onClick={() => store.archive(opp.id)}><Archive size={14} /> Archivar</Button>}
        </div>

        {/* Cambio de etapa */}
        <div className="flex items-center gap-2 mt-3">
          <span className="text-xs text-gray-400 dark:text-gray-500">Etapa:</span>
          <select value={isActive(opp) || opp.stage === 'realizada' || opp.stage === 'en_pausa' ? opp.stage : opp.stage}
            onChange={(e) => store.setStage(opp.id, e.target.value as OpportunityStage)}
            className="text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 focus:outline-none">
            {MOVE_STAGES.map((s) => <option key={s} value={s}>{STAGE_LABELS[s]}</option>)}
            {opp.stage === 'cerrada_sin_exito' && <option value="cerrada_sin_exito">{STAGE_LABELS.cerrada_sin_exito}</option>}
          </select>
        </div>
      </div>

      {/* Próxima acción */}
      <Section title="Próxima acción">
        {opp.nextAction || opp.nextActionDate ? (
          <p className="text-sm text-gray-700 dark:text-gray-200 mb-3">
            {opp.nextAction || '—'}{opp.nextActionDate ? <span className="text-gray-400 dark:text-gray-500"> · {formatDate(opp.nextActionDate, 'd MMM yyyy')}</span> : ''}
          </p>
        ) : (
          <p className="text-sm italic text-gray-400 dark:text-gray-500 mb-3">Sin próximo paso definido.</p>
        )}
        <div className="flex flex-wrap gap-2 items-end">
          <Input label="Definir / cambiar acción" value={actText} onChange={(e) => setActText(e.target.value)} placeholder={opp.nextAction || 'Ej: mandar propuesta + EPK'} className="flex-1 min-w-48" />
          <Input label="Fecha" type="date" value={actDate} onChange={(e) => setActDate(e.target.value)} />
          <Button size="sm" onClick={saveNextAction}>Guardar</Button>
        </div>
      </Section>

      {/* Contactos */}
      <Section title="Contactos" action={
        availableContacts.length > 0 ? (
          <select value={linkId} onChange={(e) => { if (e.target.value) { store.updateOpportunity(opp.id, { contactIds: [...opp.contactIds, e.target.value] }); setLinkId(''); } }}
            className="text-xs border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 focus:outline-none">
            <option value="">+ Vincular contacto…</option>
            {availableContacts.map((c) => <option key={c!.id} value={c!.id}>{c!.name}</option>)}
          </select>
        ) : undefined
      }>
        {linkedContacts.length === 0 ? (
          <p className="text-sm text-gray-400 dark:text-gray-500 italic">Sin contactos vinculados. Creá contactos en el módulo Contactos y vinculalos aquí.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {linkedContacts.map((c) => (
              <div key={c!.id} className="flex items-center justify-between gap-2 text-sm">
                <div className="text-gray-700 dark:text-gray-200">
                  <span className="font-medium">{c!.name}</span>
                  <div className="flex gap-3 text-gray-500 dark:text-gray-400 text-xs mt-0.5">
                    {c!.phone && <button onClick={() => copy(c!.phone)} className="flex items-center gap-1 hover:text-violet-600 dark:hover:text-violet-400"><Phone size={12} />{c!.phone}<Copy size={10} className="opacity-40" /></button>}
                    {c!.phone && <a href={`https://wa.me/${c!.phone.replace(/[^\d]/g, '')}`} target="_blank" rel="noreferrer" className="hover:text-green-600 dark:hover:text-green-400">WhatsApp</a>}
                    {c!.email && <button onClick={() => copy(c!.email)} className="flex items-center gap-1 hover:text-violet-600 dark:hover:text-violet-400"><Mail size={12} />{c!.email}<Copy size={10} className="opacity-40" /></button>}
                  </div>
                </div>
                <button onClick={() => store.updateOpportunity(opp.id, { contactIds: opp.contactIds.filter((x) => x !== c!.id) })} className="text-gray-300 dark:text-gray-600 hover:text-red-500 transition-colors text-xs">Quitar</button>
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* Fechas clave */}
      <Section title="Fechas clave">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
          {[
            ['Primer contacto', opp.firstContactDate],
            ['Último contacto', opp.lastContactDate],
            ['Próxima acción', opp.nextActionDate],
            ['Convocatoria', opp.convocatoriaDate],
          ].map(([label, val]) => (
            <div key={label as string}>
              <p className="text-xs text-gray-400 dark:text-gray-500">{label}</p>
              <p className="text-gray-700 dark:text-gray-200">{val ? formatDate(val as string, 'd MMM yyyy') : '—'}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Shows enlazados */}
      <Section title={`Fechas (${linkedShows.length})`}>
        {linkedShows.length === 0 ? (
          <p className="text-sm text-gray-400 dark:text-gray-500 italic">Sin fechas confirmadas. Usá "Confirmar fecha" para crear un show enlazado.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {linkedShows.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-2 text-sm border-b border-gray-100 dark:border-gray-700 last:border-0 pb-2 last:pb-0">
                <div className="text-gray-700 dark:text-gray-200">
                  <span className="font-medium">{formatDate(s.date, 'd MMM yyyy')}</span>
                  <span className="text-gray-400 dark:text-gray-500"> · {s.venue}{s.cachet ? ` · ${formatCurrency(s.cachet, s.currency)}` : ''}</span>
                </div>
                {s.cachet > 0 && !hasIncome(s.id) && s.date <= todayISO() && (
                  <button onClick={() => registrarIngreso(s.id, s.cachet, s.date, s.title)} className="flex items-center gap-1 text-xs text-green-600 dark:text-green-400 hover:underline"><DollarSign size={12} /> Registrar ingreso</button>
                )}
                {hasIncome(s.id) && <span className="text-xs text-gray-400 dark:text-gray-500">ingreso registrado</span>}
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* Historial / Timeline */}
      <Section title={`Historial (${interactions.length})`}>
        <div className="flex flex-col gap-2 mb-4 p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
          <div className="flex flex-wrap gap-2">
            <select value={iType} onChange={(e) => setIType(e.target.value as InteractionType)}
              className="text-sm border border-gray-300 dark:border-gray-600 rounded-lg px-2 py-1.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none">
              {INTERACTION_TYPES.map((t) => <option key={t} value={t}>{INTERACTION_LABELS[t]}</option>)}
            </select>
            {iType !== 'nota' && (
              <select value={iDir} onChange={(e) => setIDir(e.target.value as 'enviado' | 'recibido' | '')}
                className="text-sm border border-gray-300 dark:border-gray-600 rounded-lg px-2 py-1.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none">
                <option value="enviado">Enviado</option>
                <option value="recibido">Recibido</option>
              </select>
            )}
            <input type="date" value={iDate} onChange={(e) => setIDate(e.target.value)}
              className="text-sm border border-gray-300 dark:border-gray-600 rounded-lg px-2 py-1.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none" />
          </div>
          <div className="flex gap-2">
            <input value={iSummary} onChange={(e) => setISummary(e.target.value)} placeholder="¿Qué pasó? Ej: mandé propuesta con 3 fechas"
              className="flex-1 text-sm border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-1.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500" />
            <Button size="sm" onClick={addInteraction}><Plus size={14} /> Registrar</Button>
          </div>
        </div>
        {interactions.length === 0 ? (
          <p className="text-sm text-gray-400 dark:text-gray-500 italic">Sin interacciones aún.</p>
        ) : (
          <ol className="flex flex-col gap-3">
            {interactions.map((it) => (
              <li key={it.id} className="flex gap-3">
                <div className="text-xs text-gray-400 dark:text-gray-500 w-20 shrink-0 pt-0.5">{formatDate(it.date, 'd MMM')}</div>
                <div className="flex-1 border-l-2 border-gray-200 dark:border-gray-700 pl-3">
                  <p className="text-sm text-gray-700 dark:text-gray-200">{it.summary}</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500">
                    {INTERACTION_LABELS[it.type]}{it.direction ? ` · ${it.direction}` : ''}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </Section>

      {/* Notas */}
      {opp.notes && (
        <Section title="Notas">
          <div className="prose prose-sm dark:prose-invert max-w-none text-sm text-gray-700 dark:text-gray-200">
            <ReactMarkdown>{opp.notes}</ReactMarkdown>
          </div>
        </Section>
      )}

      {/* Adjuntos */}
      <Section title="Adjuntos">
        {opp.attachments.length > 0 && (
          <div className="flex flex-col gap-2 mb-3">
            {opp.attachments.map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-2 text-sm">
                <a href={a.url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-violet-600 dark:text-violet-400 hover:underline truncate">
                  <ExternalLink size={13} /> {a.name}
                </a>
                <button onClick={() => store.removeAttachment(opp.id, a.id)} className="text-gray-300 dark:text-gray-600 hover:text-red-500 transition-colors text-xs">Quitar</button>
              </div>
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-2 items-end">
          <Input label="Nombre" value={attName} onChange={(e) => setAttName(e.target.value)} placeholder="Rider técnico" />
          <Input label="Enlace (Drive, Dropbox…)" value={attUrl} onChange={(e) => setAttUrl(e.target.value)} placeholder="https://…" className="flex-1 min-w-48" />
          <Button size="sm" onClick={() => { if (attName.trim() && attUrl.trim()) { store.addAttachment(opp.id, { name: attName.trim(), url: attUrl.trim(), kind: 'link' }); setAttName(''); setAttUrl(''); } }}>Agregar</Button>
        </div>
      </Section>

      {/* Modales */}
      <Modal isOpen={editModal} onClose={() => setEditModal(false)} title="Editar oportunidad" size="lg">
        <OpportunityForm initial={toFormData(opp)} onSubmit={(d: OpportunityFormData) => {
          const organizationId = d.organizationId ?? addOrganization({
            name: d.name, type: d.type, city: d.city, channel: d.channel,
            contactIds: [], isRecurring: d.isRecurring,
          });
          store.updateOpportunity(opp.id, { ...d, organizationId });
          setEditModal(false);
        }} onCancel={() => setEditModal(false)} />
      </Modal>

      <Modal isOpen={confirmModal} onClose={() => setConfirmModal(false)} title="Confirmar fecha">
        <div className="flex flex-col gap-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Se creará un show enlazado a esta oportunidad y pasará a etapa "Confirmada".</p>
          <Input label="Fecha del evento" type="date" value={confDate} onChange={(e) => setConfDate(e.target.value)} />
          <Input label="Cachet (CLP)" type="number" min={0} value={confCachet} onChange={(e) => setConfCachet(Number(e.target.value))} />
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => setConfirmModal(false)}>Cancelar</Button>
            <Button onClick={confirmDate}>Confirmar fecha</Button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={closeModal} onClose={() => setCloseModal(false)} title="Cerrar sin éxito">
        <div className="flex flex-col gap-4">
          <Textarea label="Motivo (para aprender qué falló)" value={closeReason} onChange={(e) => setCloseReason(e.target.value)} rows={3} placeholder="Ej: no había presupuesto este año" />
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => setCloseModal(false)}>Cancelar</Button>
            <Button variant="danger" onClick={doClose}>Cerrar oportunidad</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

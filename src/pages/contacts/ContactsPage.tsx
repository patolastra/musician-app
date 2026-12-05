import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { parseISO, startOfDay, isToday } from 'date-fns';
import { Plus, BookUser, Phone, Mail, Copy, Send } from 'lucide-react';
import { useContactsStore } from '../../stores/useContactsStore';
import { useFollowupsStore } from '../../stores/useFollowupsStore';
import type { Contact, ContactRole } from '../../types/contacts';
import type { Followup } from '../../types/followups';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import ContactForm from './ContactForm';
import FollowupsView from './FollowupsView';

type Tab = 'libreta' | 'followups';

/** Chip corto del seguimiento activo de un contacto (para la tarjeta de la Libreta). */
function followupChip(f: Followup): { text: string; cls: string } {
  if (f.status === 'respondio') return { text: '🟢 respondió', cls: 'bg-green-100 text-green-800' };
  if (f.nextFollowupDate) {
    const next = startOfDay(parseISO(f.nextFollowupDate));
    const hoy = startOfDay(new Date());
    if (next < hoy) return { text: '🔴 por retomar', cls: 'bg-red-100 text-red-800' };
    if (isToday(next)) return { text: '🟡 retomar hoy', cls: 'bg-amber-100 text-amber-800' };
  }
  return { text: '🟡 en seguimiento', cls: 'bg-amber-100 text-amber-800' };
}

const ROLE_LABELS: Record<ContactRole, string> = {
  productor: 'Productor', manager: 'Manager', venue: 'Venue',
  periodista: 'Prensa', tecnico: 'Técnico', musico: 'Músico',
  sello: 'Sello', programador: 'Programador', gestor_cultural: 'Gestor cultural',
  dueno_local: 'Dueño de local', supervisor_musical: 'Supervisor musical', otro: 'Otro',
};

const ROLE_COLORS: Record<ContactRole, 'purple' | 'blue' | 'green' | 'orange' | 'gray' | 'yellow' | 'red'> = {
  productor: 'purple', manager: 'blue', venue: 'green', periodista: 'orange',
  tecnico: 'gray', musico: 'yellow', sello: 'red', programador: 'blue',
  gestor_cultural: 'purple', dueno_local: 'orange', supervisor_musical: 'red', otro: 'gray',
};

export default function ContactsPage() {
  const { contacts, addContact, updateContact, deleteContact } = useContactsStore();
  const activeByContact = useFollowupsStore((s) => s.activeByContact);
  const followups = useFollowupsStore((s) => s.followups); // suscribe: re-render al cambiar seguimientos
  const location = useLocation();
  const [tab, setTab] = useState<Tab>((location.state as { tab?: Tab } | null)?.tab === 'followups' ? 'followups' : 'libreta');
  const [newFollowupFor, setNewFollowupFor] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<ContactRole | 'todos'>('todos');

  const filtered = contacts.filter((c) => {
    const matchSearch = c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase());
    const matchRole = roleFilter === 'todos' || c.role === roleFilter;
    return matchSearch && matchRole;
  });

  const handleSubmit = (data: Omit<Contact, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (editing) updateContact(editing.id, data);
    else addContact(data);
    setModalOpen(false); setEditing(null);
  };

  const copy = (text: string) => navigator.clipboard.writeText(text);

  const vencidos = followups.filter((f) =>
    (f.status === 'esperando' || f.status === 'pausa') && f.nextFollowupDate &&
    startOfDay(parseISO(f.nextFollowupDate)) < startOfDay(new Date())
  ).length;
  const tabCls = (t: Tab) =>
    `px-3 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
      tab === t
        ? 'border-violet-500 text-violet-700 dark:text-violet-300'
        : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
    }`;

  return (
    <div className="p-6">
      <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-4">Contactos</h1>

      <div className="flex items-center gap-1 border-b border-gray-200 dark:border-gray-700 mb-5">
        <button onClick={() => setTab('libreta')} className={tabCls('libreta')}>Libreta</button>
        <button onClick={() => setTab('followups')} className={tabCls('followups')}>
          Follow-ups
          {vencidos > 0 && (
            <span className="ml-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[11px] font-semibold align-middle">{vencidos}</span>
          )}
        </button>
      </div>

      {tab === 'followups' ? (
        <FollowupsView newFor={newFollowupFor} onNewHandled={() => setNewFollowupFor(null)} />
      ) : (
      <>
      <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
        <div className="flex gap-3 flex-wrap">
          <input
            type="text"
            placeholder="Buscar contacto..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 w-64"
          />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as ContactRole | 'todos')}
            className="border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white dark:bg-gray-800"
          >
            <option value="todos">Todos los roles</option>
            {Object.entries(ROLE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <Button onClick={() => { setEditing(null); setModalOpen(true); }}><Plus size={16} /> Nuevo contacto</Button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<BookUser size={40} />}
          title="No hay contactos"
          description="Agregá productores, venues, músicos y más."
          action={<Button onClick={() => setModalOpen(true)}><Plus size={16} /> Agregar contacto</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((c) => {
            const f = activeByContact(c.id);
            const chip = f ? followupChip(f) : null;
            return (
            <div key={c.id} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4 flex flex-col gap-2">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100">{c.name}</h3>
                  {c.city && <p className="text-xs text-gray-400 dark:text-gray-500">{c.city}</p>}
                </div>
                <Badge color={ROLE_COLORS[c.role]}>{ROLE_LABELS[c.role]}</Badge>
              </div>
              {chip && <span className={`self-start inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${chip.cls}`}>{chip.text}</span>}
              <div className="flex flex-col gap-1 text-sm text-gray-600 dark:text-gray-300">
                {c.phone && (
                  <button onClick={() => copy(c.phone)} className="flex items-center gap-1.5 hover:text-violet-600 transition-colors text-left">
                    <Phone size={13} /> {c.phone} <Copy size={11} className="opacity-40" />
                  </button>
                )}
                {c.email && (
                  <button onClick={() => copy(c.email)} className="flex items-center gap-1.5 hover:text-violet-600 transition-colors text-left">
                    <Mail size={13} /> {c.email} <Copy size={11} className="opacity-40" />
                  </button>
                )}
                {c.instagram && <span className="text-xs text-gray-400 dark:text-gray-500">{c.instagram}</span>}
              </div>
              {c.notes && <p className="text-xs text-gray-400 dark:text-gray-500 line-clamp-2">{c.notes}</p>}
              <div className="flex gap-2 justify-end pt-1 items-center">
                <button
                  onClick={() => { setTab('followups'); if (!f) setNewFollowupFor(c.id); }}
                  className="mr-auto flex items-center gap-1 text-xs text-violet-600 hover:text-violet-700 transition-colors"
                >
                  <Send size={12} /> {f ? 'Ver seguimiento' : 'Seguir'}
                </button>
                <button onClick={() => { setEditing(c); setModalOpen(true); }} className="text-xs text-gray-400 dark:text-gray-500 hover:text-violet-600 transition-colors">Editar</button>
                <button onClick={() => { if (confirm('¿Eliminar contacto?')) deleteContact(c.id); }} className="text-xs text-gray-400 dark:text-gray-500 hover:text-red-600 transition-colors">Eliminar</button>
              </div>
            </div>
            );
          })}
        </div>
      )}
      </>
      )}

      <Modal isOpen={modalOpen} onClose={() => { setModalOpen(false); setEditing(null); }} title={editing ? 'Editar contacto' : 'Nuevo contacto'}>
        <ContactForm initial={editing ?? undefined} onSubmit={handleSubmit} onCancel={() => { setModalOpen(false); setEditing(null); }} />
      </Modal>
    </div>
  );
}

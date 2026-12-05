import { useState } from 'react';
import { Plus, BookUser, Phone, Mail, Copy } from 'lucide-react';
import { useContactsStore } from '../../stores/useContactsStore';
import type { Contact, ContactRole } from '../../types/contacts';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import ContactForm from './ContactForm';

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

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Contactos</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">{contacts.length} contacto{contacts.length !== 1 ? 's' : ''}</p>
        </div>
        <Button onClick={() => { setEditing(null); setModalOpen(true); }}><Plus size={16} /> Nuevo contacto</Button>
      </div>

      <div className="flex gap-3 mb-6">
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

      {filtered.length === 0 ? (
        <EmptyState
          icon={<BookUser size={40} />}
          title="No hay contactos"
          description="Agregá productores, venues, músicos y más."
          action={<Button onClick={() => setModalOpen(true)}><Plus size={16} /> Agregar contacto</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((c) => (
            <div key={c.id} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4 flex flex-col gap-2">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100">{c.name}</h3>
                  {c.city && <p className="text-xs text-gray-400 dark:text-gray-500">{c.city}</p>}
                </div>
                <Badge color={ROLE_COLORS[c.role]}>{ROLE_LABELS[c.role]}</Badge>
              </div>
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
              <div className="flex gap-2 justify-end pt-1">
                <button onClick={() => { setEditing(c); setModalOpen(true); }} className="text-xs text-gray-400 dark:text-gray-500 hover:text-violet-600 transition-colors">Editar</button>
                <button onClick={() => { if (confirm('¿Eliminar contacto?')) deleteContact(c.id); }} className="text-xs text-gray-400 dark:text-gray-500 hover:text-red-600 transition-colors">Eliminar</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => { setModalOpen(false); setEditing(null); }} title={editing ? 'Editar contacto' : 'Nuevo contacto'}>
        <ContactForm initial={editing ?? undefined} onSubmit={handleSubmit} onCancel={() => { setModalOpen(false); setEditing(null); }} />
      </Modal>
    </div>
  );
}

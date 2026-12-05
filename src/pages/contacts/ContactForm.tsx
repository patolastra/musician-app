import { useState } from 'react';
import type { Contact, ContactRole } from '../../types/contacts';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Textarea from '../../components/ui/Textarea';

type ContactFormData = Omit<Contact, 'id' | 'createdAt' | 'updatedAt'>;

interface ContactFormProps {
  initial?: Partial<ContactFormData>;
  onSubmit: (data: ContactFormData) => void;
  onCancel: () => void;
}

const ROLE_OPTIONS: { value: ContactRole; label: string }[] = [
  { value: 'productor', label: 'Productor' },
  { value: 'manager', label: 'Manager' },
  { value: 'venue', label: 'Venue / Sala' },
  { value: 'periodista', label: 'Periodista / Prensa' },
  { value: 'tecnico', label: 'Técnico de sonido' },
  { value: 'musico', label: 'Músico' },
  { value: 'sello', label: 'Sello discográfico' },
  { value: 'supervisor_musical', label: 'Supervisor/a musical' },
  { value: 'programador', label: 'Programador/a' },
  { value: 'gestor_cultural', label: 'Gestor/a cultural' },
  { value: 'dueno_local', label: 'Dueño/a de local' },
  { value: 'otro', label: 'Otro' },
];

const EMPTY: ContactFormData = {
  name: '', role: 'otro', phone: '', email: '', instagram: '', city: '', notes: '',
};

export default function ContactForm({ initial = {}, onSubmit, onCancel }: ContactFormProps) {
  const [form, setForm] = useState<ContactFormData>({ ...EMPTY, ...initial });
  const set = (field: keyof ContactFormData, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(form); }} className="flex flex-col gap-4">
      <Input label="Nombre" value={form.name} onChange={(e) => set('name', e.target.value)} required />
      <Select label="Rol" options={ROLE_OPTIONS} value={form.role} onChange={(e) => set('role', e.target.value as ContactRole)} />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Teléfono" type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
        <Input label="Email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Instagram" value={form.instagram ?? ''} onChange={(e) => set('instagram', e.target.value)} placeholder="@usuario" />
        <Input label="Ciudad" value={form.city} onChange={(e) => set('city', e.target.value)} />
      </div>
      <Textarea label="Notas" value={form.notes} onChange={(e) => set('notes', e.target.value)} rows={3} />
      <div className="flex gap-2 justify-end pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancelar</Button>
        <Button type="submit">Guardar</Button>
      </div>
    </form>
  );
}

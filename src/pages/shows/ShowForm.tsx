import { useState } from 'react';
import type { Show, ShowStatus } from '../../types/shows';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Textarea from '../../components/ui/Textarea';

type ShowFormData = Omit<Show, 'id' | 'createdAt' | 'updatedAt'>;

interface ShowFormProps {
  initial?: Partial<ShowFormData>;
  onSubmit: (data: ShowFormData) => void;
  onCancel: () => void;
}

const STATUS_OPTIONS = [
  { value: 'pendiente', label: 'Pendiente' },
  { value: 'confirmado', label: 'Confirmado' },
  { value: 'cancelado', label: 'Cancelado' },
];

const CURRENCY_OPTIONS = [
  { value: 'CLP', label: 'CLP ($)' },
  { value: 'USD', label: 'USD (U$S)' },
];

const EMPTY: ShowFormData = {
  title: '',
  venue: '',
  city: '',
  date: '',
  callTime: '',
  showTime: '',
  status: 'pendiente',
  cachet: 0,
  currency: 'CLP',
  paid: false,
  notes: '',
  contactIds: [],
};

export default function ShowForm({ initial = {}, onSubmit, onCancel }: ShowFormProps) {
  const [form, setForm] = useState<ShowFormData>({ ...EMPTY, ...initial });

  const set = (field: keyof ShowFormData, value: unknown) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(form);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Input label="Nombre / Evento" value={form.title} onChange={(e) => set('title', e.target.value)} required />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Venue" value={form.venue} onChange={(e) => set('venue', e.target.value)} required />
        <Input label="Ciudad" value={form.city} onChange={(e) => set('city', e.target.value)} />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Input label="Fecha" type="date" value={form.date} onChange={(e) => set('date', e.target.value)} required />
        <Input label="Llamada" type="time" value={form.callTime} onChange={(e) => set('callTime', e.target.value)} />
        <Input label="Show" type="time" value={form.showTime} onChange={(e) => set('showTime', e.target.value)} />
      </div>
      <Select
        label="Estado"
        options={STATUS_OPTIONS}
        value={form.status}
        onChange={(e) => set('status', e.target.value as ShowStatus)}
      />
      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Cachet"
          type="number"
          min={0}
          value={form.cachet}
          onChange={(e) => set('cachet', Number(e.target.value))}
        />
        <Select label="Moneda" options={CURRENCY_OPTIONS} value={form.currency} onChange={(e) => set('currency', e.target.value)} />
      </div>
      <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200 cursor-pointer">
        <input type="checkbox" checked={form.paid} onChange={(e) => set('paid', e.target.checked)} className="rounded" />
        Cachet cobrado
      </label>
      <Textarea label="Notas" value={form.notes} onChange={(e) => set('notes', e.target.value)} rows={3} />
      <div className="flex gap-2 justify-end pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancelar</Button>
        <Button type="submit">Guardar</Button>
      </div>
    </form>
  );
}

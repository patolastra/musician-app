import { useState } from 'react';
import type {
  Opportunity, OpportunityType, OpportunityChannel, Temperature, OpportunityPriority,
} from '../../types/booking';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Textarea from '../../components/ui/Textarea';
import { TYPE_OPTIONS, CHANNEL_OPTIONS, TEMPERATURE_OPTIONS } from '../../utils/booking/constants';
import { useOrganizationsStore } from '../../stores/useOrganizationsStore';

export interface OpportunityFormData {
  organizationId: string | null;          // 2A: null = crear nueva org con los datos de abajo
  name: string;
  type: OpportunityType;
  channel: OpportunityChannel;
  temperature: Temperature;
  priority: OpportunityPriority | null;
  city: string;
  potentialValue: number | null;
  convocatoriaDate: string | null;
  isRecurring: boolean;
  tags: string[];
  notes: string;
}

const EMPTY: OpportunityFormData = {
  organizationId: null,
  name: '', type: 'centro_cultural', channel: 'email_frio', temperature: 'tibia',
  priority: null, city: '', potentialValue: null, convocatoriaDate: null,
  isRecurring: false, tags: [], notes: '',
};

const PRIORITY_OPTIONS = [
  { value: '', label: 'Sin prioridad' },
  { value: 'alta', label: 'Alta' },
  { value: 'media', label: 'Media' },
  { value: 'baja', label: 'Baja' },
];

export function toFormData(o: Opportunity): OpportunityFormData {
  return {
    organizationId: o.organizationId ?? null,
    name: o.name, type: o.type, channel: o.channel, temperature: o.temperature,
    priority: o.priority, city: o.city, potentialValue: o.potentialValue,
    convocatoriaDate: o.convocatoriaDate, isRecurring: o.isRecurring, tags: o.tags, notes: o.notes,
  };
}

interface Props {
  initial?: Partial<OpportunityFormData>;
  onSubmit: (data: OpportunityFormData) => void;
  onCancel: () => void;
}

export default function OpportunityForm({ initial = {}, onSubmit, onCancel }: Props) {
  const [form, setForm] = useState<OpportunityFormData>({ ...EMPTY, ...initial });
  const set = <K extends keyof OpportunityFormData>(k: K, v: OpportunityFormData[K]) =>
    setForm((p) => ({ ...p, [k]: v }));

  const organizations = useOrganizationsStore((s) => s.organizations);
  const ORG_OPTIONS = [
    { value: '', label: '➕ Nueva organización (definir abajo)' },
    ...organizations.map((o) => ({ value: o.id, label: o.name })),
  ];
  const pickOrg = (id: string) => {
    if (!id) { set('organizationId', null); return; }
    const org = organizations.find((o) => o.id === id);
    if (!org) return;
    setForm((p) => ({
      ...p,
      organizationId: org.id,
      name: org.name,
      type: org.type,
      city: org.city ?? '',
      channel: org.channel ?? p.channel,
      isRecurring: org.isRecurring ?? false,
    }));
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(form); }} className="flex flex-col gap-4">
      <Select label="Organización" options={ORG_OPTIONS} value={form.organizationId ?? ''} onChange={(e) => pickOrg(e.target.value)} />
      <Input label="Nombre" value={form.name} onChange={(e) => set('name', e.target.value)} required placeholder="Centro Cultural GAM" />
      <div className="grid grid-cols-2 gap-3">
        <Select label="Tipo" options={TYPE_OPTIONS} value={form.type} onChange={(e) => set('type', e.target.value as OpportunityType)} />
        <Select label="Canal de ingreso" options={CHANNEL_OPTIONS} value={form.channel} onChange={(e) => set('channel', e.target.value as OpportunityChannel)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Select label="Temperatura" options={TEMPERATURE_OPTIONS} value={form.temperature} onChange={(e) => set('temperature', e.target.value as Temperature)} />
        <Select label="Prioridad" options={PRIORITY_OPTIONS} value={form.priority ?? ''} onChange={(e) => set('priority', (e.target.value || null) as OpportunityPriority | null)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Ciudad" value={form.city} onChange={(e) => set('city', e.target.value)} />
        <Input label="Cachet estimado (CLP)" type="number" min={0} value={form.potentialValue ?? ''} onChange={(e) => set('potentialValue', e.target.value ? Number(e.target.value) : null)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Convocatoria (deadline)" type="date" value={form.convocatoriaDate ?? ''} onChange={(e) => set('convocatoriaDate', e.target.value || null)} />
        <Input label="Tags (separados por coma)" value={form.tags.join(', ')} onChange={(e) => set('tags', e.target.value.split(',').map((t) => t.trim()).filter(Boolean))} />
      </div>
      <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200 cursor-pointer">
        <input type="checkbox" checked={form.isRecurring} onChange={(e) => set('isRecurring', e.target.checked)} className="rounded" />
        Relación recurrente (se repite por temporada)
      </label>
      <Textarea label="Notas" value={form.notes} onChange={(e) => set('notes', e.target.value)} rows={3} />
      <div className="flex gap-2 justify-end pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancelar</Button>
        <Button type="submit">Guardar</Button>
      </div>
    </form>
  );
}

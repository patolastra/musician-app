import { useState } from 'react';
import { Plus, Newspaper, Link, BarChart2, Pencil, Trash2, Save } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { usePressStore } from '../../stores/usePressStore';
import type { SocialPlatform, SocialLink, PressNote, MetricEntry } from '../../types/press';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Textarea from '../../components/ui/Textarea';
import { formatDate } from '../../utils/formatDate';

const PLATFORMS: SocialPlatform[] = ['instagram', 'spotify', 'youtube', 'tiktok', 'facebook', 'twitter', 'bandcamp', 'soundcloud'];

type PressNoteFormData = Omit<PressNote, 'id' | 'createdAt' | 'updatedAt'>;
const NOTE_EMPTY: PressNoteFormData = { title: '', content: '', publication: '', date: new Date().toISOString().split('T')[0], url: '' };

function PressNoteForm({ initial = {}, onSubmit, onCancel }: { initial?: Partial<PressNoteFormData>; onSubmit: (d: PressNoteFormData) => void; onCancel: () => void; }) {
  const [form, setForm] = useState<PressNoteFormData>({ ...NOTE_EMPTY, ...initial });
  const set = (f: keyof PressNoteFormData, v: string) => setForm((p) => ({ ...p, [f]: v }));
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(form); }} className="flex flex-col gap-4">
      <Input label="Título" value={form.title} onChange={(e) => set('title', e.target.value)} required />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Publicación / Medio" value={form.publication} onChange={(e) => set('publication', e.target.value)} />
        <Input label="Fecha" type="date" value={form.date} onChange={(e) => set('date', e.target.value)} />
      </div>
      <Input label="URL (opcional)" type="url" value={form.url ?? ''} onChange={(e) => set('url', e.target.value)} />
      <Textarea label="Contenido / Extracto" value={form.content} onChange={(e) => set('content', e.target.value)} rows={4} />
      <div className="flex gap-2 justify-end pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancelar</Button>
        <Button type="submit">Guardar</Button>
      </div>
    </form>
  );
}

type MetricFormData = Omit<MetricEntry, 'id'>;
const METRIC_EMPTY: MetricFormData = { platform: 'instagram', metric: 'seguidores', value: 0, date: new Date().toISOString().split('T')[0], notes: '' };

function MetricForm({ onSubmit, onCancel }: { onSubmit: (d: MetricFormData) => void; onCancel: () => void; }) {
  const [form, setForm] = useState<MetricFormData>(METRIC_EMPTY);
  const set = (f: keyof MetricFormData, v: unknown) => setForm((p) => ({ ...p, [f]: v }));
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(form); }} className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <Select label="Plataforma" options={PLATFORMS.map((p) => ({ value: p, label: p.charAt(0).toUpperCase() + p.slice(1) }))}
          value={form.platform} onChange={(e) => set('platform', e.target.value as SocialPlatform)} />
        <Input label="Métrica" value={form.metric} onChange={(e) => set('metric', e.target.value)} placeholder="seguidores, streams..." />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Valor" type="number" min={0} value={form.value} onChange={(e) => set('value', Number(e.target.value))} />
        <Input label="Fecha" type="date" value={form.date} onChange={(e) => set('date', e.target.value)} />
      </div>
      <Input label="Notas" value={form.notes} onChange={(e) => set('notes', e.target.value)} />
      <div className="flex gap-2 justify-end pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancelar</Button>
        <Button type="submit">Registrar</Button>
      </div>
    </form>
  );
}

type Tab = 'bio' | 'redes' | 'notas' | 'metricas';

export default function PressPage() {
  const { bio, socialLinks, pressNotes, metrics, setBio, setSocialLinks, addPressNote, updatePressNote, deletePressNote, addMetric, deleteMetric } = usePressStore();
  const [tab, setTab] = useState<Tab>('bio');
  const [bioEdit, setBioEdit] = useState(bio);
  const [bioPrev, setBioPrev] = useState(false);
  const [noteModal, setNoteModal] = useState(false);
  const [editingNote, setEditingNote] = useState<PressNote | null>(null);
  const [metricModal, setMetricModal] = useState(false);
  const [links, setLinks] = useState<SocialLink[]>(socialLinks);

  const TABS: { key: Tab; label: string }[] = [
    { key: 'bio', label: 'Bio' },
    { key: 'redes', label: 'Redes sociales' },
    { key: 'notas', label: 'Notas de prensa' },
    { key: 'metricas', label: 'Métricas' },
  ];

  const addLink = () => setLinks((prev) => [...prev, { platform: 'instagram', url: '', username: '' }]);
  const updateLink = (i: number, f: keyof SocialLink, v: string) =>
    setLinks((prev) => prev.map((l, idx) => idx === i ? { ...l, [f]: v } : l));
  const removeLink = (i: number) => setLinks((prev) => prev.filter((_, idx) => idx !== i));

  return (
    <div className="p-6">
      <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-6">Prensa y Redes</h1>

      <div className="flex gap-1 mb-6 bg-gray-100 dark:bg-gray-700 rounded-lg p-1 w-fit">
        {TABS.map(({ key, label }) => (
          <button key={key} onClick={() => setTab(key)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === key ? 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 shadow-sm' : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'bio' && (
        <div className="flex flex-col gap-4 max-w-2xl">
          <div className="flex gap-2 items-center">
            <button onClick={() => setBioPrev(!bioPrev)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${bioPrev ? 'bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
              {bioPrev ? 'Editar' : 'Preview'}
            </button>
            <Button size="sm" onClick={() => setBio(bioEdit)}><Save size={14} /> Guardar bio</Button>
          </div>
          {bioPrev ? (
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 prose prose-sm max-w-none min-h-48">
              {bioEdit ? <ReactMarkdown>{bioEdit}</ReactMarkdown> : <p className="text-gray-400 dark:text-gray-500 italic">Sin bio todavía.</p>}
            </div>
          ) : (
            <textarea value={bioEdit} onChange={(e) => setBioEdit(e.target.value)}
              placeholder="Escribí tu bio artística en Markdown..."
              className="border border-gray-300 dark:border-gray-600 rounded-xl p-4 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-violet-500 min-h-48" />
          )}
        </div>
      )}

      {tab === 'redes' && (
        <div className="max-w-lg flex flex-col gap-4">
          {links.map((link, i) => (
            <div key={i} className="flex items-end gap-2 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-3">
              <Select label={i === 0 ? 'Plataforma' : undefined} options={PLATFORMS.map((p) => ({ value: p, label: p.charAt(0).toUpperCase() + p.slice(1) }))}
                value={link.platform} onChange={(e) => updateLink(i, 'platform', e.target.value as SocialPlatform)} className="w-36" />
              <Input label={i === 0 ? 'Usuario' : undefined} value={link.username} onChange={(e) => updateLink(i, 'username', e.target.value)} placeholder="@usuario" />
              <Input label={i === 0 ? 'URL' : undefined} value={link.url} onChange={(e) => updateLink(i, 'url', e.target.value)} placeholder="https://..." className="flex-1" />
              <button onClick={() => removeLink(i)} className="text-gray-300 dark:text-gray-600 hover:text-red-500 pb-2 transition-colors"><Trash2 size={15} /></button>
            </div>
          ))}
          <div className="flex gap-2">
            <Button variant="secondary" onClick={addLink}><Plus size={14} /> Agregar red</Button>
            <Button onClick={() => setSocialLinks(links)}><Save size={14} /> Guardar</Button>
          </div>
        </div>
      )}

      {tab === 'notas' && (
        <>
          <div className="flex justify-end mb-4">
            <Button onClick={() => { setEditingNote(null); setNoteModal(true); }}><Plus size={16} /> Nueva nota</Button>
          </div>
          {pressNotes.length === 0 ? (
            <div className="text-center py-12 text-gray-400 dark:text-gray-500"><Newspaper size={36} className="mx-auto mb-3" /><p>Sin notas de prensa aún.</p></div>
          ) : (
            <div className="flex flex-col gap-3">
              {pressNotes.sort((a, b) => b.date.localeCompare(a.date)).map((n) => (
                <div key={n.id} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-gray-100">{n.title}</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">{n.publication} • {formatDate(n.date, 'd MMM yyyy')}</p>
                    </div>
                    <div className="flex gap-1">
                      {n.url && <a href={n.url} target="_blank" rel="noreferrer" className="text-gray-400 dark:text-gray-500 hover:text-violet-600 p-1"><Link size={14} /></a>}
                      <button onClick={() => { setEditingNote(n); setNoteModal(true); }} className="text-gray-400 dark:text-gray-500 hover:text-violet-600 p-1"><Pencil size={14} /></button>
                      <button onClick={() => { if (confirm('¿Eliminar nota?')) deletePressNote(n.id); }} className="text-gray-400 dark:text-gray-500 hover:text-red-600 p-1"><Trash2 size={14} /></button>
                    </div>
                  </div>
                  {n.content && <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 line-clamp-2">{n.content}</p>}
                </div>
              ))}
            </div>
          )}
          <Modal isOpen={noteModal} onClose={() => { setNoteModal(false); setEditingNote(null); }} title={editingNote ? 'Editar nota' : 'Nueva nota de prensa'} size="lg">
            <PressNoteForm initial={editingNote ?? undefined} onSubmit={(data) => { if (editingNote) updatePressNote(editingNote.id, data); else addPressNote(data); setNoteModal(false); setEditingNote(null); }} onCancel={() => { setNoteModal(false); setEditingNote(null); }} />
          </Modal>
        </>
      )}

      {tab === 'metricas' && (
        <>
          <div className="flex justify-end mb-4">
            <Button onClick={() => setMetricModal(true)}><Plus size={16} /> Registrar métrica</Button>
          </div>
          {metrics.length === 0 ? (
            <div className="text-center py-12 text-gray-400 dark:text-gray-500"><BarChart2 size={36} className="mx-auto mb-3" /><p>Sin métricas registradas.</p></div>
          ) : (
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
                  <tr>{['Fecha', 'Plataforma', 'Métrica', 'Valor', ''].map((h) => <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {metrics.sort((a, b) => b.date.localeCompare(a.date)).map((m) => (
                    <tr key={m.id} className="border-b border-gray-100 dark:border-gray-700 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-700/40">
                      <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{formatDate(m.date, 'd MMM yyyy')}</td>
                      <td className="px-4 py-3 capitalize text-gray-700 dark:text-gray-200">{m.platform}</td>
                      <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{m.metric}</td>
                      <td className="px-4 py-3 font-semibold text-gray-900 dark:text-gray-100">{m.value.toLocaleString('es-CL')}</td>
                      <td className="px-4 py-3"><button onClick={() => deleteMetric(m.id)} className="text-gray-300 dark:text-gray-600 hover:text-red-500 transition-colors"><Trash2 size={14} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Modal isOpen={metricModal} onClose={() => setMetricModal(false)} title="Registrar métrica">
            <MetricForm onSubmit={(data) => { addMetric(data); setMetricModal(false); }} onCancel={() => setMetricModal(false)} />
          </Modal>
        </>
      )}
    </div>
  );
}

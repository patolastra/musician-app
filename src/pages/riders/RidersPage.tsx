import { useState } from 'react';
import { Plus, FileText, Copy, Pencil, Trash2, ArrowLeft } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { useRidersStore } from '../../stores/useRidersStore';
import type { RiderDocument, DocumentType } from '../../types/riders';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import { formatDateTime } from '../../utils/formatDate';

const TYPE_OPTIONS: { value: DocumentType; label: string }[] = [
  { value: 'rider_tecnico', label: 'Rider técnico' },
  { value: 'rider_hospitalidad', label: 'Rider hospitalidad' },
  { value: 'contrato', label: 'Contrato' },
  { value: 'otro', label: 'Otro' },
];

const TYPE_LABEL: Record<DocumentType, string> = {
  rider_tecnico: 'Rider técnico', rider_hospitalidad: 'Rider hospitalidad',
  contrato: 'Contrato', otro: 'Otro',
};

const TYPE_COLOR: Record<DocumentType, 'blue' | 'green' | 'purple' | 'gray'> = {
  rider_tecnico: 'blue', rider_hospitalidad: 'green', contrato: 'purple', otro: 'gray',
};

const RIDER_TECNICO_TEMPLATE = `# Rider Técnico

## Datos del artista
- **Nombre artístico:**
- **Contacto técnico:**

## Sistema de PA
- PA profesional para [X] personas

## Monitoreo
- [X] monitores en escenario
- Mix personal en cuña

## Backline necesario
- Batería: [especificar]
- Bajo: Amplificador de bajo [W]
- Guitarra: Amplificador de guitarra [W]

## Canal de input
| Canal | Instrumento | Micrófono sugerido |
|-------|-------------|-------------------|
| 1 | Voz principal | SM58 |
| 2 | Guitarra | DI / SM57 |

## Notas adicionales
- Soundcheck: [X] horas antes del show
- Contacto de producción: `;

function NewDocForm({ onSubmit, onCancel }: { onSubmit: (d: Omit<RiderDocument, 'id' | 'createdAt' | 'updatedAt'>) => void; onCancel: () => void; }) {
  const [title, setTitle] = useState('');
  const [type, setType] = useState<DocumentType>('rider_tecnico');
  const [isTemplate, setIsTemplate] = useState(false);
  const [useTemplate, setUseTemplate] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ title, type, isTemplate, content: useTemplate && type === 'rider_tecnico' ? RIDER_TECNICO_TEMPLATE : '', version: 1 });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Input label="Título" value={title} onChange={(e) => setTitle(e.target.value)} required />
      <Select label="Tipo" options={TYPE_OPTIONS} value={type} onChange={(e) => setType(e.target.value as DocumentType)} />
      <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200 cursor-pointer">
        <input type="checkbox" checked={isTemplate} onChange={(e) => setIsTemplate(e.target.checked)} className="rounded" />
        Guardar como template reutilizable
      </label>
      {type === 'rider_tecnico' && (
        <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200 cursor-pointer">
          <input type="checkbox" checked={useTemplate} onChange={(e) => setUseTemplate(e.target.checked)} className="rounded" />
          Iniciar con template de rider técnico
        </label>
      )}
      <div className="flex gap-2 justify-end pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancelar</Button>
        <Button type="submit">Crear documento</Button>
      </div>
    </form>
  );
}

function RiderEditor({ doc, onBack }: { doc: RiderDocument; onBack: () => void; }) {
  const { updateDocument } = useRidersStore();
  const [content, setContent] = useState(doc.content);
  const [preview, setPreview] = useState(false);

  const save = () => updateDocument(doc.id, { content });

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center gap-3 mb-4">
        <button onClick={onBack} className="text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"><ArrowLeft size={18} /></button>
        <div className="flex-1">
          <h2 className="font-semibold text-gray-900 dark:text-gray-100">{doc.title}</h2>
          <p className="text-xs text-gray-400 dark:text-gray-500">{TYPE_LABEL[doc.type]} • Editado {formatDateTime(doc.updatedAt)}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setPreview(!preview)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${preview ? 'bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
            {preview ? 'Editar' : 'Preview'}
          </button>
          <Button size="sm" onClick={save}>Guardar</Button>
        </div>
      </div>

      {preview ? (
        <div className="flex-1 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 overflow-auto prose prose-sm max-w-none">
          <ReactMarkdown>{content}</ReactMarkdown>
        </div>
      ) : (
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onBlur={save}
          className="flex-1 border border-gray-300 dark:border-gray-600 rounded-xl p-4 text-sm font-mono resize-none focus:outline-none focus:ring-2 focus:ring-violet-500 min-h-96"
          placeholder="Escribí en Markdown..."
        />
      )}
    </div>
  );
}

export default function RidersPage() {
  const { documents, addDocument, deleteDocument, duplicateDocument } = useRidersStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RiderDocument | null>(null);

  if (editing) {
    return (
      <div className="p-6 h-full">
        <RiderEditor doc={editing} onBack={() => setEditing(null)} />
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Riders y Contratos</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">{documents.length} documento{documents.length !== 1 ? 's' : ''}</p>
        </div>
        <Button onClick={() => setModalOpen(true)}><Plus size={16} /> Nuevo documento</Button>
      </div>

      {documents.length === 0 ? (
        <EmptyState icon={<FileText size={40} />} title="Sin documentos" description="Creá riders técnicos, hospitalidad y contratos en formato Markdown." action={<Button onClick={() => setModalOpen(true)}><Plus size={16} /> Crear documento</Button>} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {documents.map((doc) => (
            <div key={doc.id} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4 flex flex-col gap-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100">{doc.title}</h3>
                  <div className="flex gap-1.5 mt-1">
                    <Badge color={TYPE_COLOR[doc.type]}>{TYPE_LABEL[doc.type]}</Badge>
                    {doc.isTemplate && <Badge color="purple">Template</Badge>}
                  </div>
                </div>
              </div>
              <p className="text-xs text-gray-400 dark:text-gray-500">v{doc.version} • {formatDateTime(doc.updatedAt)}</p>
              {doc.content && <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-3 font-mono">{doc.content.substring(0, 120)}...</p>}
              <div className="flex gap-2 justify-end border-t border-gray-100 dark:border-gray-700 pt-2">
                <button onClick={() => duplicateDocument(doc.id)} className="flex items-center gap-1 text-xs text-gray-400 dark:text-gray-500 hover:text-violet-600 transition-colors">
                  <Copy size={12} /> Duplicar
                </button>
                <button onClick={() => setEditing(doc)} className="flex items-center gap-1 text-xs text-gray-400 dark:text-gray-500 hover:text-violet-600 transition-colors">
                  <Pencil size={12} /> Editar
                </button>
                <button onClick={() => { if (confirm('¿Eliminar documento?')) deleteDocument(doc.id); }} className="flex items-center gap-1 text-xs text-gray-400 dark:text-gray-500 hover:text-red-600 transition-colors">
                  <Trash2 size={12} /> Eliminar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Nuevo documento">
        <NewDocForm
          onSubmit={(data) => { addDocument(data); setModalOpen(false); }}
          onCancel={() => setModalOpen(false)}
        />
      </Modal>
    </div>
  );
}
